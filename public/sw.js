// Never persist navigations, RSC payloads, API responses or account data.
const CACHE = "bookmyhour-static-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key !== CACHE &&
              /^(?:static-v|runtime-v|turnia-static-v|bookmyhour-static-v)\d/.test(key),
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => {
        const language = url.pathname.split("/")[1];
        const message =
          language === "en"
            ? "Offline. Reconnect and reload."
            : language === "ca"
              ? "Sense connexió. Torna a connectar-te i recarrega la pàgina."
              : "Sin conexión. Vuelve a conectarte y recarga la página.";
        return new Response(message, {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      }),
    );
    return;
  }
  if (
    !url.pathname.startsWith("/_next/static/") ||
    !["script", "style", "font"].includes(request.destination)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE).catch(() => null);
      const cached = await cache?.match(request).catch(() => null);
      if (cached) return cached;
      const response = await fetch(request);
      const policy = response.headers.get("cache-control") || "";
      if (
        cache &&
        response.ok &&
        !response.redirected &&
        /\bimmutable\b/i.test(policy) &&
        !/private|no-store|no-cache/i.test(policy)
      ) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })(),
  );
});
