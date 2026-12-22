const CACHE = "turnia-static-v6";

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => /^(static|runtime)-v\d+\.\d+\.\d+$/.test(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

const offline = {
  es: ["Sin conexión", "Conéctate para comprobar tus reservas antes de volver a reservar.", "Reintentar"],
  en: ["You're offline", "Reconnect and check your bookings before booking again.", "Retry"],
  ca: ["Sense connexió", "Connecta’t i comprova les teves reserves abans de tornar a reservar.", "Torna-ho a provar"],
};

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => {
      const prefix = url.pathname.split("/")[1];
      const lang = Object.hasOwn(offline, prefix) ? prefix : "es";
      const [title, message, retry] = offline[lang];
      return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${title}</title><main style="font:1.15rem/1.6 system-ui;color:#121735;max-width:30rem;margin:10vh auto;padding:1rem">
        <h1>${title}</h1><p>${message}</p><a href="">${retry}</a></main></html>`, {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }));
    return;
  }

  if (!url.pathname.startsWith("/_next/static/")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE).catch(() => null);
    const cached = await cache?.match(request).catch(() => null);
    if (cached) return cached;
    const response = await fetch(request);
    if (cache && response.ok && !response.redirected &&
        !/private|no-store/i.test(response.headers.get("Cache-Control") || "")) {
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  })());
});
