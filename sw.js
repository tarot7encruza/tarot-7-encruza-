const CACHE = "tarot-7-encruza-v4";
const OCR_HOSTS = new Set(["cdn.jsdelivr.net", "tessdata.projectnaptha.com"]);
const ASSETS = ["/", "/manifest.json", "/tarot-7-encruza-icon-branco-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("tarot-7-encruza-") && key !== CACHE).map(key => caches.delete(key))
  )));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Guarda no aparelho os arquivos do leitor OCR e o idioma português.
  // A imagem escolhida nunca é enviada nem armazenada pelo service worker.
  if (OCR_HOSTS.has(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok || response.type === "opaque") {
        await cache.put(event.request, response.clone());
      }
      return response;
    })().catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      throw new Error("Arquivo do leitor OCR indisponível. Conecte-se à internet na primeira utilização.");
    }));
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put("/", copy));
      return response;
    }).catch(() => caches.match("/")));
    return;
  }

  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && url.origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});