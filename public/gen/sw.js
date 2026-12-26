/* RoyalArm GEN isolated Service Worker (scope: /gen/) */
// Account HTML depends on the session. Never cache it or serve it offline.
const STATIC_CACHE = "royalarm-gen-static-account3";

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith("royalarm-gen-") && k !== STATIC_CACHE)
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/gen/")) return;

  if (req.mode === "navigate" || req.headers.get("accept")?.includes("text/html")) return;
  if (!url.pathname.startsWith("/gen/assets/") && !url.pathname.startsWith("/gen/img/")) return;

  event.respondWith((async () => {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        await cache.put(req, fresh.clone());
      }
      return fresh;
    } catch {
      return new Response("", { status: 503 });
    }
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
