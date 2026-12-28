(function () {
  const host = location.hostname;
  if (host !== "gen.royalarm.uk" || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/gen/sw.js", { scope: "/gen/" }).catch(() => {});
  });
})();
