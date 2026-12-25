/* RoyalArm GEN isolated Service Worker (scope: /gen/) */
const VERSION = "gen-v1";
const STATIC_CACHE = "royalarm-gen-static-" + VERSION;
const HTML_CACHE = "royalarm-gen-html-" + VERSION;
const CORE = ["/gen/index.html", "/gen/manifest.webmanifest"];

async function safePrecache() {
  const cache = await caches.open(STATIC_CACHE);
  for (const url of CORE) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res && res.ok) await cache.put(url, res.clone());
    } catch {}
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(safePrecache());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith("royalarm-gen-") && k !== STATIC_CACHE && k !== HTML_CACHE)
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

  const isHTML = req.mode === "navigate" || req.headers.get("accept")?.includes("text/html");
  if (isHTML) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: "no-store" });
        const cache = await caches.open(HTML_CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(req)) || (await caches.match("/gen/index.html")) || new Response("Offline", { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const cache = await caches.open(STATIC_CACHE);
        cache.put(req, fresh.clone());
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
