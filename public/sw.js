const CACHE_NAME = "dyson-spatial-v3";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const scopePath = new URL(self.registration.scope).pathname;

  const isProductWebp =
    url.origin === self.location.origin && url.pathname.startsWith(scopePath + "products/");
  const isRemoteAsset =
    url.hostname === "images.higgs.ai" ||
    url.hostname === "fonts.gstatic.com" ||
    url.hostname === "fonts.googleapis.com";

  if (isProductWebp || isRemoteAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && (res.status === 200 || res.type === "opaque")) {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      })
    );
  }
});
