// assets/js/modules/title.banner.js
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);

  function update() {
    const el = $("#title-banner .subtitle");
    if (!el) return;
    const K = window.FTKinship;
    const people = window.FTAppState?.getPeople?.() || [];
    if (!K || !people.length) return;
    const savedRoot = window.FTAppState?.getRootId?.() || null;
    const stats = K.computeTreeStats(people, window.FTAppState?.getBranches?.() || [], savedRoot);
    const pat = stats.patriarch;
    if (!pat) return;
    const parts = [K.getFullName(pat)];
    if (pat.birthYear) parts.push(`(${pat.birthYear})`);
    if (stats.generationsCount > 1 && window.FTI18N) {
      parts.push(`· ${window.FTI18N.t("generationsCountFmt", stats.generationsCount)}`);
    }
    el.textContent = parts.join(" ");
  }

  const onReady = (fn) => (document.readyState !== "loading" ? fn() : document.addEventListener("DOMContentLoaded", fn, { once: true }));
  onReady(() => {
    update();
    setTimeout(update, 250);
  });
  window.addEventListener("ft:people", update);
  window.addEventListener("storage", (e) => { if (e?.key === "ft_people_v1") update(); });
})();
