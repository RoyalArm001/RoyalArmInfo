const CACHE = "royalarm-pwa-v4";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("royalarm-pwa-") && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache admin control center pages or any API responses.
  if (
    url.hostname.startsWith("sysadmin.") ||
    url.pathname === "/admin" ||
    url.pathname.startsWith("/admin/") ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  // Network-first for HTML pages with cached offline shell fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  // Cache-first for icons and static Next.js build assets.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/icon-") ||
    url.pathname.startsWith("/assets/armeng/") ||
    url.pathname === "/icon" ||
    url.pathname === "/apple-icon"
  ) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          }),
      ),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {
    title: "IT Support",
    body: "You have a new update.",
    url: "https://it.royalarm.uk/",
  };

  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_) {}

  event.waitUntil(
    self.registration.showNotification(data.title || "IT Support", {
      body: data.body || "You have a new update.",
      icon: "/assets/royalarm-logo-192.png",
      data: { url: data.url || "https://it.royalarm.uk/" },
    }),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (data.type === "SHOW_NOTIFICATION") {
    event.waitUntil(
      self.registration.showNotification(data.title || "HayLingo", {
        body: data.body || "Այսօր ունես նոր առաջադրանք։",
        icon: "/assets/armeng/icon-192.svg",
        badge: "/assets/armeng/icon-192.svg",
        tag: data.tag || "haylingo-reminder",
        renotify: true,
        data: { url: data.url || "/?tab=daily-words" },
      }),
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data?.url || "/";
  const targetUrl = rawUrl.startsWith("http") ? rawUrl : new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url.startsWith(self.location.origin));
      if (existing) {
        existing.focus();
        if (rawUrl.includes("tab=")) {
          existing.postMessage({ type: "NAVIGATE_TAB", url: rawUrl });
        }
        if ("navigate" in existing) {
          return existing.navigate(targetUrl);
        }
        return undefined;
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
