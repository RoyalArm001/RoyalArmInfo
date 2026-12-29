(function () {
  window.FT = window.FT || {};

  window.FT.attachPanZoom = function (container, viewport) {
    const key = "FT_PZ_STATE_V2";
    const toggle = document.getElementById("tree-view-toggle");
    let scale = 1, tx = 0, ty = 0, fit = 1;
    let mode = "fit", dragging = false, last = { x: 0, y: 0 };
    let lastLayout;
    const currentLayout = () => window.FT_TREE_SHIFT?.mode || window.FTLayout?.getMode?.() || "radial";
    const isFan = () => currentLayout() === "fan";
    const upright = () => ["roots", "radial"].includes(currentLayout());
    const isOverview = () => !isFan() && scale < 0.42;
    // At 0.77 the 17px given names still render at 13px on smaller laptops.
    const minReadable = 0.77;
    const map = document.getElementById("scheme-map");
    const atlas = document.createElement("canvas");
    let mapView, space, mappedLayer;
    const camera = window.FTTreeView.camera(viewport, apply);
    document.addEventListener("ft:controls", drawMap);

    // Cache one miniature per layout. Panning only moves the viewport rectangle.
    function buildMap(bb) {
      if (!map || isFan()) { mapView = null; mappedLayer = null; return; }
      const layer = viewport.querySelector(".wood-art");
      const hint = window.FTI18N.t("schemeMap");
      map.title = hint;
      map.setAttribute("aria-label", hint);
      const oak = currentLayout() === "radial";
      const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1));
      const widthPx = Math.round(parseFloat(getComputedStyle(map).width) || 200);
      if (layer && layer === mappedLayer && mapView?.dpr === dpr && map.width === Math.round(widthPx * dpr)) return;
      mappedLayer = layer;
      map.width = Math.round(widthPx * dpr);
      map.height = Math.round(map.width * .66);
      const pad = 9 * dpr;
      const ratio = Math.min((map.width - pad * 2) / bb.width, (map.height - pad * 2) / bb.height);
      const x = map.width / 2 - (bb.x + bb.width / 2) * ratio;
      const y = map.height / 2 - (bb.y + bb.height / 2) * ratio;
      atlas.width = map.width;
      atlas.height = map.height;
      const ctx = atlas.getContext("2d");
      if (oak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(ratio, ratio);
        ctx.fillStyle = "#94c8ae";
        ctx.strokeStyle = "#94c8ae";
        ctx.lineWidth = .75 * dpr / ratio;
        for (const path of viewport.querySelectorAll("path.wood-branch, path.wood-log")) {
          const shape = new Path2D(path.getAttribute("d"));
          ctx.fill(shape);
          ctx.stroke(shape);
        }
        ctx.restore();
      }
      const { width, height } = window.FTScheme;
      for (const node of viewport.querySelectorAll(".node,.wood-person")) {
        const pt = window.FT_NODE_POS.get(node.dataset.personId);
        if (!pt) continue;
        ctx.fillStyle = node.style.getPropertyValue("--branch") || "#ffda94";
        if (oak) {
          ctx.beginPath();
          ctx.arc(x + pt.x * ratio, y + pt.y * ratio, dpr * (ratio < .06 ? .85 : 1.65), 0, 2 * Math.PI);
          ctx.fill();
          continue;
        }
        ctx.fillRect(x + (pt.x - width / 2) * ratio, y + (pt.y - height / 2) * ratio,
          width * ratio, Math.max(2, height * ratio));
      }
      mapView = { ratio, x, y, dpr };
    }

    function drawMap() {
      if (!map || document.documentElement.classList.contains("gen-controls-hidden")) return;
      const hide = !mapView || scale <= fit * 1.1;
      if (map.hidden !== hide) map.hidden = hide;
      if (map.hidden) return;
      const ctx = map.getContext("2d");
      const { ratio, x, y } = mapView;
      ctx.clearRect(0, 0, map.width, map.height);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(atlas, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#9bfce62e";
      ctx.strokeStyle = "#edfffc";
      ctx.lineWidth = 1.4 * mapView.dpr;
      ctx.beginPath();
      ctx.rect(x + (space.left - tx) / scale * ratio, y + (space.top - ty) / scale * ratio,
        space.w / scale * ratio, space.h / scale * ratio);
      ctx.fill();
      ctx.stroke();
    }

    function jump(e) {
      if (!mapView) return;
      const rect = map.getBoundingClientRect();
      const { x, y, ratio } = mapView;
      mode = "manual";
      const px = ((e.clientX - rect.left - map.clientLeft) / map.clientWidth * map.width - x) / ratio;
      const py = ((e.clientY - rect.top - map.clientTop) / map.clientHeight * map.height - y) / ratio;
      tx = space.cx - px * scale;
      ty = space.cy - py * scale;
      // Clicking empty space lands on the nearest family. Dragging stays smooth.
      if (e.type === "pointerdown") {
        let distance = Infinity, nearest;
        for (const pt of window.FT_NODE_POS.values()) {
          const d = (pt.x - px) ** 2 + (pt.y - py) ** 2;
          if (d < distance) { distance = d; nearest = pt; }
        }
        if (nearest) {
          tx = space.cx - nearest.x * scale;
          ty = space.cy - nearest.y * scale;
        }
      }
      camera.move();
    }
    map?.addEventListener("pointerdown", e => {
      map.setPointerCapture(e.pointerId);
      jump(e);
    });
    map?.addEventListener("pointermove", e => { if (map.hasPointerCapture(e.pointerId)) jump(e); });
    // Pointer capture ends on release. Keep the final drag position without snapping twice.
    map?.addEventListener("keydown", e => {
      const offset = {ArrowLeft:[1,0], ArrowRight:[-1,0], ArrowUp:[0,1], ArrowDown:[0,-1]}[e.key];
      if (!offset) return;
      e.preventDefault();
      mode = "manual";
      tx += space.w * offset[0] / 2;
      ty += space.h * offset[1] / 2;
      apply();
    });

    // One fixed-size nameplate for all zoom levels, including tucked daughters.
    const reader = document.createElement("div");
    reader.id = "gen-reader";
    reader.hidden = true;
    reader.setAttribute("aria-hidden", "true");
    container.append(reader);
    const hideReader = () => { reader.hidden = true; };
    function preview(event) {
      if (dragging || (!isFan() && currentLayout() !== "radial") || event.pointerType === "touch") return;
      const node = event.target.closest("[data-person-id]");
      if (!node || node.contains(event.relatedTarget)) return;
      const [name, ...details] = (node.getAttribute("aria-label") || "").split(" · ");
      if (!name) return;
      reader.textContent = name;
      if (details.length) {
        const line = document.createElement("small");
        line.textContent = details.join(" · ");
        reader.append(line);
      }
      reader.style.setProperty("--branch", node.style.getPropertyValue("--branch"));
      reader.hidden = false;
      const box = node.getBoundingClientRect();
      const x = event.clientX ?? box.left + box.width / 2;
      const y = event.clientY ?? box.top;
      reader.style.left = Math.max(8, Math.min(x + 16, innerWidth - reader.offsetWidth - 12)) + "px";
      reader.style.top = Math.max(8, y > reader.offsetHeight + 20
        ? y - reader.offsetHeight - 12 : y + 18) + "px";
    }
    viewport.addEventListener("pointerover", preview);
    viewport.addEventListener("focusin", preview);
    viewport.addEventListener("pointerout", e => {
      if (!e.target.closest("[data-person-id]")?.contains(e.relatedTarget)) hideReader();
    });
    viewport.addEventListener("focusout", hideReader);
    container.addEventListener("pointerdown", hideReader);
    viewport.addEventListener("keydown", e => { if (e.key === "Escape") hideReader(); });

    function apply(moving = false) {
      hideReader();
      if (moving && currentLayout() === "radial") camera.preview(tx, ty, scale);
      else camera.commit(tx, ty, scale);
      viewport.classList.toggle("tree-overview", isOverview());
      viewport.classList.toggle("radial-far", isFan() && scale < 0.30);
      drawMap();
      if (toggle) {
        const hide = mode !== "manual" && fit >= (isFan() ? 0.92 : minReadable);
        if (toggle.hidden !== hide) toggle.hidden = hide;
        const action = mode === "fit" ? "treeReadable" : "backToFullTree";
        const span = toggle.querySelector("span");
        const out = toggle.querySelector("output");
        const title = window.FTI18N.t(action);
        const percent = Math.max(1, Math.round(scale * 100)) + "%";
        if (span && span.textContent !== title) span.textContent = title;
        if (out && out.textContent !== percent) out.textContent = percent;
        toggle.classList.toggle("is-fit", mode === "fit");
      }
      if (moving) return;
      try { sessionStorage.setItem(key, JSON.stringify({ scale, tx, ty, mode, layout: currentLayout() })); } catch {}
    }

    function focus(pt, minScale) {
      if (!pt) return;
      mode = "manual";
      const targetScale = minScale ?? (isFan() ? 1.12 : 1.0);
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
      const chart = !isFan();
      const home = chart && lm !== "radial" ? "home" : "fit";
      const changedLayout = lastLayout !== lm && (lastLayout !== undefined || mode !== "manual");
      const resolved = nextMode ?? (changedLayout ? home : mode);
      viewport.classList.remove("tree-overview", "radial-far");
      let bb;
      try { bb = viewport.getBBox(); } catch { return; }
      const w = container.clientWidth, h = container.clientHeight;
      if (!bb.width || !bb.height || !w || !h) {
        if (map) map.hidden = true;
        return;
      }
      mode = resolved;
      lastLayout = lm;

      const header = document.getElementById("title-banner")?.getBoundingClientRect();
      const legend = document.getElementById("legend")?.getBoundingClientRect();
      const dock = document.getElementById("tree-layout-bar")?.getBoundingClientRect();
      const top = Math.max(28, header?.bottom && chart ? header.bottom + 14 : 28);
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

      const pickAbove = chart && aboveFit >= sideFit * 0.96;
      const chosenFit = pickAbove ? aboveFit : sideFit;
      fit = Math.max(0.001, Math.min(1.14, chosenFit * (chart ? 0.97 : 0.93)));
      const centerX = pickAbove ? w / 2 : sideLeft + sideW / 2;
      const centerY = pickAbove ? aboveTop + aboveH / 2 : top + sideH / 2;
      space = {left:sideLeft, top, w:sideW, h:sideH, cx:sideLeft + sideW / 2, cy:top + sideH / 2};
      buildMap(bb);

      // Fit a compact family on smaller displays, retaining a readable
      // starting point when the full chart spans many screens.
      if (mode === "home") mode = lm === "radial" || fit >= 0.56 ? "fit" : "read";
      if (mode === "fit" || (chart && mode === "read" && fit >= minReadable)) {
        scale = fit;
        tx = centerX - (bb.x + bb.width / 2) * scale;
        ty = centerY - (bb.y + bb.height / 2) * scale;
      } else if (mode === "read") {
        // "read" mode: zoom nicely near the founder/center so names are immediately readable
        if (lm === "fan") {
          scale = Math.max(fit, 1.08);
          tx = space.cx;
          ty = lm === "fan" ? h * 0.77 : space.cy;
        } else {
          scale = 1;
          const root = window.FT_TREE_SHIFT;
          tx = space.cx - root.x * scale;
          ty = (upright() ? top + sideH - 148 : top + 98) - root.y * scale;
        }
      }
      apply();
    }

    function getAnchor(id) {
      const pt = window.FT_NODE_POS?.get(String(id));
      if (!pt) return null;
      return { x: tx + pt.x * scale, y: ty + pt.y * scale };
    }
    function restoreAnchor(id, anchor) {
      const pt = window.FT_NODE_POS?.get(String(id));
      if (!pt || !anchor) return false;
      mode = "manual";
      tx = anchor.x - pt.x * scale;
      ty = anchor.y - pt.y * scale;
      apply();
      return true;
    }
    function showBranch(id, opening) {
      const pt = window.FT_NODE_POS?.get(String(id));
      if (!pt || !space || isFan()) return;
      if (upright() && fit >= 0.46) return layout("fit");
      if (!opening && fit >= minReadable) return reset();
      mode = "manual";
      scale = Math.max(0.94, Math.min(scale, 1.15));
      tx = space.cx - pt.x * scale;
      const anchor = upright() ? space.top + space.h - 92 : space.top + 94;
      ty = (opening ? anchor : space.cy) - pt.y * scale;
      apply();
    }
    function reset() { layout(isFan() ? "fit" : "home"); }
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
      camera.move();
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
      camera.move();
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
        camera.move();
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
      getAnchor,
      restoreAnchor,
      showBranch,
      focus,
      isOverview,
      zoomIn() { zoomAt(1.18, container.clientWidth / 2, container.clientHeight / 2); },
      zoomOut() { zoomAt(0.85, container.clientWidth / 2, container.clientHeight / 2); },
    };
  };
})();
