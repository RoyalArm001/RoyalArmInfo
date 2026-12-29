(function () {
  const host = location.hostname;
  if (host !== "gen.royalarm.uk" || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/gen/sw.js", { scope: "/gen/" }).then((reg) => {
      const notify = (worker) => {
        window.dispatchEvent(new CustomEvent("ft:sw-update", { detail: { registration: reg, worker } }));
      };
      if (reg.waiting && navigator.serviceWorker.controller) notify(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener("statechange", () => {
          if (next.state === "installed" && navigator.serviceWorker.controller) notify(next);
        });
      });
    }).catch(() => {});
  });
})();
