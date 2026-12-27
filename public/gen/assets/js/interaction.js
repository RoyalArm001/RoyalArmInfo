(function () {
  window.FT = window.FT || {};

  window.FT.attachPanZoom = function (container, viewport) {
    const key = "FT_PZ_STATE_V2";
    const toggle = document.getElementById("tree-view-toggle");
    let scale = 1, tx = 0, ty = 0, fit = 1;
    let mode = "fit", dragging = false, last = { x: 0, y: 0 };
    let lastLayout;
    const currentLayout = () => window.FT_TREE_SHIFT?.mode || window.FTLayout?.getMode?.() || "radial";
    const isRadialLike = () => {
      const lm = currentLayout();
      return lm === "radial" || lm === "fan";
    };
    const isOverview = () => !isRadialLike() && scale < 0.42;

    function apply() {
      viewport.setAttribute("transform", `translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${scale.toFixed(4)})`);
      viewport.classList.toggle("tree-overview", isOverview());
      viewport.classList.toggle("radial-far", isRadialLike() && scale < 0.30);
      if (toggle) {
        toggle.hidden = fit >= 0.92 && mode !== "manual";
        const action = mode === "fit" ? "treeReadable" : "backToFullTree";
        const span = toggle.querySelector("span");
        const out = toggle.querySelector("output");
        if (span) span.textContent = window.FTI18N.t(action);
        if (out) out.textContent = Math.max(1, Math.round(scale * 100)) + "%";
        toggle.classList.toggle("is-fit", mode === "fit");
      }
      try { sessionStorage.setItem(key, JSON.stringify({ scale, tx, ty, mode, layout: currentLayout() })); } catch {}
    }

    function focus(pt, minScale) {
      if (!pt) return;
      mode = "manual";
      const targetScale = minScale ?? (isRadialLike() ? 1.12 : 1.0);
      scale = Math.max(targetScale, scale);
      const panelOpen = !document.getElementById("panel")?.classList.contains("hidden");
      const cx = container.clientWidth * (panelOpen ? 0.38 : 0.5);
      const cy = container.clientHeight * 0.5;
      tx = cx - pt.x * scale;
      ty = cy - pt.y * scale;
      apply();
    }

    function layout(nextMode) {
      const lm = currentLayout();
      // A data redraw must not undo a pan, zoom or search focus.
      const resolved = nextMode ?? (lastLayout && lastLayout !== lm ? "fit" : mode);
      viewport.classList.remove("tree-overview", "radial-far");
      let bb;
      try { bb = viewport.getBBox(); } catch { return; }
      const w = container.clientWidth, h = container.clientHeight;
      if (!bb.width || !bb.height || !w || !h) return;
      mode = resolved;
      lastLayout = lm;

      const header = document.getElementById("title-banner")?.getBoundingClientRect();
      const legend = document.getElementById("legend")?.getBoundingClientRect();
      const dock = document.getElementById("tree-layout-bar")?.getBoundingClientRect();
      const top = Math.max(28, header?.bottom && lm === "scheme" ? header.bottom + 14 : 28);
      const bottom = Math.max(82, dock?.height ? h - dock.top + 20 : 82);

      // Measure free area both beside the legend AND above the legend (never overlap cards!)
      const hasLegend = Boolean(legend?.height && legend.width && legend.right < w * 0.42);
      const rightPad = 32;
      const sideLeft = hasLegend ? legend.right + 22 : 28;
      const sideW = Math.max(120, w - sideLeft - rightPad);
      const sideH = Math.max(120, h - top - bottom);
      const sideFit = Math.min(sideW / bb.width, sideH / bb.height);

      const aboveTop = Math.max(88, (header?.bottom || 0) + 18);
      const aboveBottom = hasLegend ? Math.min(h - bottom, legend.top - 18) : h - bottom;
      const aboveH = Math.max(80, aboveBottom - aboveTop);
      const aboveW = Math.max(120, w - 64);
      const aboveFit = hasLegend ? Math.min(aboveW / bb.width, aboveH / bb.height) : 0;

      const pickAbove = lm === "scheme" && aboveFit >= sideFit * 0.96;
      const chosenFit = pickAbove ? aboveFit : sideFit;
      fit = Math.max(0.02, Math.min(1.14, chosenFit * 0.93));
      const centerX = pickAbove ? w / 2 : sideLeft + sideW / 2;
      const centerY = pickAbove ? aboveTop + aboveH / 2 : top + sideH / 2;

      if (mode === "fit") {
        scale = fit;
        tx = centerX - (bb.x + bb.width / 2) * scale;
        ty = centerY - (bb.y + bb.height / 2) * scale;
      } else if (mode === "read") {
        // "read" mode: zoom nicely near the founder/center so names are immediately readable
        if (lm === "radial" || lm === "fan") {
          scale = Math.max(fit, Math.min(0.95, fit * 2.2));
          tx = w / 2 - 0 * scale;
          ty = (lm === "fan" ? h * 0.72 : h / 2) - 0 * scale;
        } else {
          scale = Math.max(0.82, Math.min(1.06, fit < 0.7 ? 0.92 : fit));
          const root = window.FT_TREE_SHIFT || { x: 0, y: 0 };
          tx = w / 2 - root.x * scale;
          ty = Math.max(top + 80, Math.min(h * 0.34, centerY - (bb.y + 120) * scale)) - root.y * scale;
        }
      }
      apply();
    }

    function reset() { layout("fit"); }
    function autoFitBottom() { layout("fit"); }
    toggle?.addEventListener("click", () => layout(mode === "fit" ? "read" : "fit"));
    window.addEventListener("resize", () => layout(mode === "manual" ? undefined : mode));

    function zoomAt(factor, cx, cy) {
      mode = "manual";
      const old = scale;
      const minScale = Math.min(fit * 0.7, 0.14);
      scale = Math.max(minScale, Math.min(3.8, scale * factor));
      const k = scale / old;
      tx = cx - (cx - tx) * k;
      ty = cy - (cy - ty) * k;
      apply();
    }

    container.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.14 : 0.88, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    let moved = false;
    container.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      moved = false;
      dragging = true;
      last = { x: e.clientX, y: e.clientY };
    });
    container.addEventListener("click", (e) => {
      if (moved && e.detail) e.stopPropagation();
      moved = false;
    }, true);
    window.addEventListener("mouseup", () => { dragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      if (!moved && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 4) return;
      moved = true;
      mode = "manual";
      tx += e.clientX - last.x;
      ty += e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      apply();
    });

    /*__TOUCH_PANZOOM__*/
    let tLast = null;
    let pLast = null;
    function tDist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    function tMid(a, b) { return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; }

    container.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        tLast = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        pLast = null;
      } else if (e.touches.length === 2) {
        const a = e.touches[0], b = e.touches[1];
        pLast = { dist: tDist(a, b), mid: tMid(a, b) };
        tLast = null;
      }
    }, { passive: true });

    container.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && tLast) {
        e.preventDefault();
        const t = e.touches[0];
        mode = "manual";
        tx += t.clientX - tLast.x;
        ty += t.clientY - tLast.y;
        tLast = { x: t.clientX, y: t.clientY };
        apply();
      }
      if (e.touches.length === 2 && pLast) {
        e.preventDefault();
        const a = e.touches[0], b = e.touches[1];
        const distNow = tDist(a, b);
        if (distNow > 0) {
          const factor = distNow / pLast.dist;
          const rect = container.getBoundingClientRect();
          const m = tMid(a, b);
          zoomAt(factor, m.x - rect.left, m.y - rect.top);
          pLast = { dist: distNow, mid: m };
        }
      }
    }, { passive: false });

    container.addEventListener("touchend", () => { tLast = null; pLast = null; }, { passive: true });

    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (
        saved?.mode === "manual" &&
        saved?.layout === currentLayout() &&
        [saved.scale, saved.tx, saved.ty].every(Number.isFinite) &&
        saved.scale > 0
      ) {
        ({ scale, tx, ty, mode } = saved);
      }
    } catch {}

    return {
      reset,
      centerToContent: reset,
      autoFitBottom,
      layout,
      focus,
      isOverview,
      zoomIn() { zoomAt(1.18, container.clientWidth / 2, container.clientHeight / 2); },
      zoomOut() { zoomAt(0.85, container.clientWidth / 2, container.clientHeight / 2); },
    };
  };
})();
