(() => {
  // Move a composited copy of the outer SVG during a gesture. Commit the
  // exact vector transform once idle, so text remains sharp at every zoom.
  function camera(viewport, update) {
    const svg = viewport.ownerSVGElement;
    let frame, idle, base;
    function commit(x, y, s) {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      frame = 0;
      base = {x, y, s};
      viewport.classList.toggle("wood-compact", s < .38 && viewport.querySelector(".wood-art") !== null);
      svg.style.removeProperty("transform");
      viewport.setAttribute("transform", `translate(${x},${y}) scale(${s})`);
    }
    function move() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update(true);
        clearTimeout(idle);
        idle = setTimeout(() => update(false), 160);
      });
    }
    function preview(x, y, s) {
      if (!base) return commit(x, y, s);
      const k = s / base.s;
      svg.style.transform = `translate3d(${x - base.x * k}px,${y - base.y * k}px,0) scale(${k})`;
    }
    return {commit, move, preview};
  }
  window.FTTreeView = { camera };

  const key = "ft_hide_controls_v1";
  const root = document.documentElement;
  const eye = document.createElement("button");
  eye.type = "button";
  eye.id = "gen-eye";
  eye.setAttribute("aria-keyshortcuts", "H Escape");
  eye.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="m3 3 18 18"/></svg>';
  document.body.append(eye);
  const hidden = () => root.classList.contains("gen-controls-hidden");
  function label() {
    const labels = {
      en: ["Hide controls", "Show controls"],
      ru: ["Скрыть управление", "Показать управление"],
      hy: ["Թաքցնել գործիքները", "Ցույց տալ գործիքները"]
    };
    const lang = window.FTI18N?.getLang?.() || root.lang;
    eye.title = (labels[lang] || labels.hy)[Number(hidden())] + " (H)";
    eye.setAttribute("aria-label", eye.title);
  }
  function setHidden(value, persist = true) {
    if (value) {
      const profile = document.getElementById("profile-tools");
      if (profile?.hidePopover && profile.matches(":popover-open")) profile.hidePopover();
      window.FTAppUI?.panel?.closeContextMenu?.();
    }
    root.classList.toggle("gen-controls-hidden", value);
    label();
    if (persist) {
      try { localStorage.setItem(key, value ? "1" : "0"); } catch {}
      document.dispatchEvent(new Event("ft:controls"));
    }
  }
  let initial = false;
  try { initial = localStorage.getItem(key) === "1"; } catch {}
  setHidden(initial, false);
  document.addEventListener("change", e => {
    if (e.target.matches?.("#lang-select,#mLangSelect")) label();
  });
  new MutationObserver(label).observe(root, {attributes:true, attributeFilter:["lang"]});
  eye.addEventListener("click", () => setHidden(!hidden()));
  window.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const restore = e.key === "Escape" && hidden();
    const shortcut = e.code === "KeyH" || e.key?.toLowerCase() === "h";
    if (!restore && (!shortcut || e.target.isContentEditable ||
        e.target.closest?.("input,textarea,select") ||
        document.querySelector(".m-sheet.is-open,.modal:not(.hidden):not([hidden]),dialog[open]"))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    setHidden(!hidden());
  }, true);
})();
