const name = "message-scam-checker-v1",
  assets = ["/", "/index.html", "/script.js", "/style.css", "/manifest.json", "/192.png", "/512.png"];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(assets);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (
          (key.startsWith("message-scam-checker-") ||
            key.startsWith("scam-pakro-")) &&
          key !== name
        )
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const request = e.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== location.origin ||
    !assets.includes(url.pathname) ||
    url.search
  )
    return;
  e.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          try {
            await (await caches.open(name)).put(request, response.clone());
          } catch {}
          return response;
        }
        return (await caches.match(request)) || response;
      } catch {
        return (
          (await caches.match(request)) ||
          new Response("Offline. Reconnect to load Message Scam Checker App.", {
            status: 503,
          })
        );
      }
    })(),
  );
});
