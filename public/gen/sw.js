/* RoyalArm GEN isolated Service Worker (scope: /gen/)
   - Never caches HTML, API calls, or private family JSON data.
   - Uses network-first for JS/CSS so repairs deploy immediately (no stale UI).
   - Cleans up legacy v1-v3 and tohmatsar-* caches on activation.
*/
const STATIC_CACHE = "royalarm-gen-static-v4";

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => (k.startsWith("royalarm-gen-") || k.startsWith("tohmatsar-") || k.startsWith("ft-")) && k !== STATIC_CACHE)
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

  // Strictly never cache API responses, private data files, or authenticated HTML pages
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/gen/data/")) return;
  if (req.mode === "navigate" || req.headers.get("accept")?.includes("text/html")) return;
  if (!url.pathname.startsWith("/gen/assets/") && !url.pathname.startsWith("/gen/img/")) return;

  // Images: cache-first
  if (url.pathname.startsWith("/gen/img/")) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) await cache.put(req, fresh.clone());
        return fresh;
      } catch {
        return new Response("", { status: 503 });
      }
    })());
    return;
  }

  // JS/CSS assets: network-first so fixes always reach users immediately
  event.respondWith((async () => {
    const cache = await caches.open(STATIC_CACHE);
    try {
      const fresh = await fetch(req, { cache: "no-cache" });
      if (fresh && fresh.ok) await cache.put(req, fresh.clone());
      return fresh;
    } catch {
      const cached = await cache.match(req);
      return cached || new Response("", { status: 503 });
    }
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
