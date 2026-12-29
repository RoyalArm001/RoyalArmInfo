/* 2.5D Illustrated Armenian Oak Family Tree renderer (strictly planar).
   - Mighty bell-skirted sculpted oak trunk with unified sinuous roots, bark furrows & sunlit ridges.
   - Sweeping S-curved cubic Bezier boughs with staggered organic flank forks & graceful twig tips.
   - 4-layer detailed veined oak-leaf canopy (airy sage rim, deep shadow mass, olive mid, sunlit tips).
   - Engraved cream uppercase <textPath> names (always upright L->R) + compact +N / −N counters.
   - Delicate cream oval daughter pills hugging their father's branch on short curved woody twigs.
   - Zero hardcoded family names. Shared by desktop, mobile, and print preview. */
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const THETA_MIN = (-166 * Math.PI) / 180;
  const THETA_MAX = (-14 * Math.PI) / 180;
  const TOTAL_SPAN = THETA_MAX - THETA_MIN;

  function svg(type, attrs, text) {
    const el = document.createElementNS(NS, type);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    return el;
  }

  const tr = (key, ...args) => root.FTI18N?.t ? root.FTI18N.t(key, ...args) : key;
  const r1 = (n) => Math.round(n * 10) / 10;
  const pt = (x, y) => r1(x) + "," + r1(y);

  function randomFor(seedStr) {
    let seed = 2166136261 | 0;
    const s = String(seedStr || "oak");
    for (let i = 0; i < s.length; i++) {
      seed ^= s.charCodeAt(i);
      seed = Math.imul(seed, 16777619) | 0;
    }
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0;
      return (seed >>> 0) / 4294967296;
    };
  }

  function createState() {
    let key, parents, counts, foldable;
    const closed = new Set();
    function sync(model) {
      const { layoutRootId, treeChildren, attachedPartners, placed } = model;
      const reset = key !== layoutRootId;
      if (reset) closed.clear();
      key = layoutRootId;
      parents = new Map();
      counts = new Map();
      const previous = foldable;
      foldable = new Set();
      for (const [id, children] of [...treeChildren].reverse()) {
        let count = 0;
        for (const kid of children) {
          const child = String(kid.id);
          parents.set(child, id);
          count += 1 + (counts.get(child) || 0);
        }
        for (const p of attachedPartners.get(id) || []) parents.set(String(p.person.id), id);
        counts.set(id, count);
        if (children.length && id !== key) {
          foldable.add(id);
          if (placed.size > 18 && (reset || !previous?.has(id))) closed.add(id);
        }
      }
      for (const id of closed) if (!foldable.has(id)) closed.delete(id);

      if (reset && placed.size > 100) {
        const rootKids = treeChildren.get(key) || [];
        let vis = 1 + rootKids.length;
        const ranked = rootKids
          .map((k) => ({ id: String(k.id), kids: (treeChildren.get(String(k.id)) || []).length, cnt: counts.get(String(k.id)) || 0 }))
          .filter((it) => it.kids > 0)
          .sort((a, b) => b.cnt - a.cnt);
        let opened = 0;
        for (const it of ranked) {
          if (opened >= 2) break;
          if (vis + it.kids <= 36 || opened === 0) {
            closed.delete(it.id);
            vis += it.kids;
            opened++;
          }
        }
      }
    }
    return {
      sync,
      reset() { key = undefined; closed.clear(); },
      count(id) { return counts.get(id) || 0; },
      collapsed(id) { return closed.has(id); },
      get hasBranches() { return Boolean(foldable?.size); },
      get allOpen() { return !closed.size; },
      toggle(id) {
        if (closed.delete(id)) return true;
        if (foldable.has(id)) closed.add(id);
        return false;
      },
      toggleAll() {
        if (closed.size) closed.clear();
        else for (const id of foldable) closed.add(id);
      },
      reveal(id, includeSelf = false) {
        let cur = includeSelf ? String(id) : parents?.get(String(id));
        while (cur) { closed.delete(cur); cur = parents?.get(cur); }
      },
    };
  }

  let measureCtx = null;
  function measureText(str, font, fallbackPx) {
    const s = String(str || "");
    if (!s) return 0;
    if (typeof document !== "undefined") {
      try {
        if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
        if (measureCtx) {
          measureCtx.font = font;
          return Math.ceil(measureCtx.measureText(s).width);
        }
      } catch {}
    }
    return Math.ceil(s.length * fallbackPx) + 6;
  }

  function displayFirstName(person, id) {
    if (!person) return String(id || "");
    const raw = String(person.name || [person.firstName, person.lastName].filter(Boolean).join(" ") || id || "").trim();
    return raw.split(/\s+/)[0] || raw;
  }

  function toUpperHy(str) {
    try { return String(str || "").toLocaleUpperCase("hy-AM"); }
    catch { return String(str || "").toUpperCase(); }
  }

  function normSex(person, K) {
    if (!person) return "M";
    if (K?.normSex) return K.normSex(person);
    const s = String(person.sex || person.gender || "").trim().toUpperCase();
    return s.startsWith("F") ? "F" : "M";
  }

  function isDaughterLeaf(id, model, state, full, K) {
    if (id === model.layoutRootId) return false;
    const person = model.graph?.byId?.get?.(id);
    if (!person) return false;
    const visKids = !full && state.collapsed(id) ? [] : model.treeChildren.get(id) || [];
    return normSex(person, K) === "F" && state.count(id) === 0 && visKids.length === 0;
  }

  function measurePerson(id, model, state, narrow, printing, isDaughter, isRoot, depth, K) {
    const person = model.graph?.byId?.get?.(id);
    const first = displayFirstName(person, id);
    const canFold = !isRoot && state.count(id) > 0 && !printing;
    const closed = canFold ? state.collapsed(id) : false;
    const count = canFold ? state.count(id) : 0;
    const counterText = canFold ? (closed ? "+" : "\u2212") + count : "";

    if (isDaughter) {
      const photo = person ? String(person.photoUrl || person.photo || "").trim() : "";
      const fs = 14;
      const nameFont = `650 ${fs}px system-ui, "Segoe UI", "Noto Sans Armenian", sans-serif`;
      const nameW = Math.max(32, Math.ceil(measureText(first, nameFont, fs * 0.68) * 1.04) + 4);
      const leftInset = photo ? 29 : 20;
      const rightPad = 12;
      const w = Math.ceil(leftInset + nameW + rightPad);
      const h = narrow ? 30 : 29;
      return { isDaughter: true, isRoot: false, first, label: first, canFold: false, closed: false, count: 0, counterText: "", counterW: 0, counterH: 0, photo, leftInset, rightPad, nameW, fs, w, h };
    }

    const label = toUpperHy(first);
    const fs = isRoot
      ? (narrow ? 23 : 27)
      : depth <= 1
        ? (narrow ? 16 : 18)
        : depth <= 2
          ? (narrow ? 14 : 15)
          : depth <= 4
            ? (narrow ? 12.5 : 13.5)
            : 12;
    const nameFont = `800 ${fs}px system-ui, "Segoe UI", "Noto Sans Armenian", sans-serif`;
    const counterFs = depth <= 1 ? 12.5 : (depth <= 2 ? 11.5 : 10.5);
    const counterFont = `700 ${counterFs}px system-ui, "Segoe UI", sans-serif`;
    const nameW = Math.max(42, Math.ceil(measureText(label, nameFont, fs * 0.72) * 1.07) + 8);
    const counterW = canFold ? Math.max(32, measureText(counterText, counterFont, counterFs * 0.68) + 14) : 0;
    const counterH = canFold ? (depth <= 1 ? 23 : depth <= 2 ? 21 : 19) : 0;
    const gap = canFold ? 8 : 0;
    const w = Math.ceil(nameW + gap + counterW + 20);
    const h = Math.max(fs + 14, counterH + 8);
    return { isDaughter: false, isRoot, first, label, canFold, closed, count, counterText, counterW, counterH, counterFs, gap, photo: "", leftInset: 0, rightPad: 0, nameW, fs, w, h };
  }

  // Adaptive branch widths: thick organic boughs at trunk, gracefully slender toward outer canopy!
  function branchWidths(depth, fs, childContCount) {
    const minTextW = fs + 11;
    let w0, w1;
    if (depth === 1) {
      w0 = Math.max(minTextW + 12, 42);
      w1 = childContCount >= 3 ? Math.max(minTextW + 5, 32) : childContCount >= 1 ? Math.max(minTextW, 25) : Math.max(fs * 0.78, 12.5);
    } else if (depth === 2) {
      w0 = Math.max(minTextW + 4, 30);
      w1 = childContCount >= 3 ? Math.max(minTextW, 24) : childContCount >= 1 ? Math.max(fs + 6, 19) : Math.max(fs * 0.72, 10.5);
    } else if (depth <= 4) {
      w0 = Math.max(fs + 10, depth === 3 ? 22 : 19);
      w1 = childContCount >= 1 ? Math.max(fs + 4, 14) : Math.max(fs * 0.68, 8.8);
    } else {
      w0 = Math.max(fs + 8, 15.5);
      w1 = childContCount >= 1 ? Math.max(fs + 2, 11.5) : 7.5;
    }
    return [w0, w1];
  }

  function cubicPoint(p0, c1, c2, p3, t) {
    const u = 1 - t, uu = u * u, tt = t * t;
    return [
      uu * u * p0[0] + 3 * uu * t * c1[0] + 3 * u * tt * c2[0] + tt * t * p3[0],
      uu * u * p0[1] + 3 * uu * t * c1[1] + 3 * u * tt * c2[1] + tt * t * p3[1],
    ];
  }

  function cubicTangent(p0, c1, c2, p3, t) {
    const u = 1 - t;
    return [
      3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]),
      3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]),
    ];
  }

  function sampleCubic(p0, c1, c2, p3, steps = 26) {
    const pts = [];
    let total = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = cubicPoint(p0, c1, c2, p3, t);
      if (i > 0) total += Math.hypot(p[0] - pts[i - 1].x, p[1] - pts[i - 1].y);
      pts.push({ t, x: p[0], y: p[1], s: total });
    }
    return { pts, length: total };
  }

  function pointAtArc(sampled, targetS) {
    const s = Math.max(0, Math.min(sampled.length, targetS));
    const { pts } = sampled;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].s >= s) {
        const a = pts[i - 1], b = pts[i];
        const f = b.s - a.s > 0.001 ? (s - a.s) / (b.s - a.s) : 0;
        return {
          x: a.x + (b.x - a.x) * f,
          y: a.y + (b.y - a.y) * f,
          ang: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
    }
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    return { x: last.x, y: last.y, ang: Math.atan2(last.y - prev.y, last.x - prev.x) };
  }

  // Smooth filled tapered cubic Bezier limb.
  // For terminal limbs (`keepTextBand=true`), holds comfortable width across the inscribed text
  // zone (0..0.68) and then gracefully narrows down into organic twig thickness over (0.68..1.0)!
  function taperedCubicPath(p0, c1, c2, p3, startFullW, endFullW, steps = 22, flareAmp = 0.24, keepTextBand = false) {
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [x, y] = cubicPoint(p0, c1, c2, p3, t);
      const [tx, ty] = cubicTangent(p0, c1, c2, p3, t);
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len, ny = tx / len;
      let baseW;
      if (keepTextBand) {
        // Hold cozy readable channel through t=0.68, then gracefully taper to slim twig base!
        const holdW = Math.max(endFullW + 9, startFullW * 0.64);
        if (t <= 0.66) baseW = startFullW + (holdW - startFullW) * (t / 0.66);
        else {
          const u = (t - 0.66) / 0.34;
          baseW = holdW + (endFullW - holdW) * Math.pow(u, 0.85);
        }
      } else {
        baseW = startFullW + (endFullW - startFullW) * Math.pow(t, 0.82);
      }
      const collar = flareAmp > 0 ? 1 + flareAmp * Math.pow(1 - t, 3.8) : 1;
      const half = Math.max(0.45, baseW * 0.5 * collar);
      left.push([x + nx * half, y + ny * half]);
      right.push([x - nx * half, y - ny * half]);
    }
    const [tx0, ty0] = cubicTangent(p0, c1, c2, p3, 0);
    const l0 = Math.hypot(tx0, ty0) || 1;
    const ux0 = tx0 / l0, uy0 = ty0 / l0;
    const capBack = Math.max(3, startFullW * 0.30);

    const [tx1, ty1] = cubicTangent(p0, c1, c2, p3, 1);
    const l1 = Math.hypot(tx1, ty1) || 1;
    const ux1 = tx1 / l1, uy1 = ty1 / l1;
    const tipExt = Math.max(1.5, endFullW * 0.25);

    let d = "M" + pt(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) d += "L" + pt(left[i][0], left[i][1]);
    d += `Q${pt(p3[0] + ux1 * tipExt, p3[1] + uy1 * tipExt)} ${pt(right[right.length - 1][0], right[right.length - 1][1])}`;
    for (let i = right.length - 2; i >= 0; i--) d += "L" + pt(right[i][0], right[i][1]);
    d += `Q${pt(p0[0] - ux0 * capBack, p0[1] - uy0 * capBack)} ${pt(left[0][0], left[0][1])}Z`;
    return d;
  }

  function barkGrainPath(p0, c1, c2, p3, startFullW, endFullW, sideFrac, wobbleAmp = 0, seedStr = "", keepTextBand = false) {
    const rnd = seedStr ? randomFor(seedStr) : null;
    let d = "";
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = 0.05 + (i / steps) * 0.88;
      const [x, y] = cubicPoint(p0, c1, c2, p3, t);
      const [tx, ty] = cubicTangent(p0, c1, c2, p3, t);
      const len = Math.hypot(tx, ty) || 1;
      const holdW = Math.max(endFullW + 9, startFullW * 0.64);
      const wHere = keepTextBand
        ? (t <= 0.66 ? startFullW + (holdW - startFullW) * (t / 0.66) : holdW + (endFullW - holdW) * ((t - 0.66) / 0.34))
        : (startFullW + (endFullW - startFullW) * t);
      const wob = wobbleAmp ? Math.sin(t * Math.PI * 2.5) * wobbleAmp + (rnd ? (rnd() - 0.5) * wobbleAmp * 0.7 : 0) : 0;
      const off = wHere * 0.5 * sideFrac + wob;
      const gx = x + (-ty / len) * off, gy = y + (tx / len) * off;
      d += (i === 0 ? "M" : "L") + pt(gx, gy);
    }
    return d;
  }

  function centerlinePath(p0, c1, c2, p3) {
    const reverse = p3[0] < p0[0] - 0.5;
    if (reverse) {
      return {
        reverse: true,
        d: `M${pt(p3[0], p3[1])}C${pt(c2[0], c2[1])} ${pt(c1[0], c1[1])} ${pt(p0[0], p0[1])}`,
        sampled: sampleCubic(p3, c2, c1, p0, 28),
      };
    }
    return {
      reverse: false,
      d: `M${pt(p0[0], p0[1])}C${pt(c1[0], c1[1])} ${pt(c2[0], c2[1])} ${pt(p3[0], p3[1])}`,
      sampled: sampleCubic(p0, c1, c2, p3, 28),
    };
  }

  function segIntersect(a, b, c, d) {
    const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = cross(a, b, c), d2 = cross(a, b, d);
    const d3 = cross(c, d, a), d4 = cross(c, d, b);
    return ((d1 > 1e-4 && d2 < -1e-4) || (d1 < -1e-4 && d2 > 1e-4)) &&
           ((d3 > 1e-4 && d4 < -1e-4) || (d3 < -1e-4 && d4 > 1e-4));
  }

  function checkCrossings(curvesMap) {
    const entries = [...curvesMap.entries()].map(([id, info]) => {
      const { p0, c1, c2, p3 } = info.curve;
      const pts = sampleCubic(p0, c1, c2, p3, 14).pts.map((p) => [p.x, p.y]);
      return { id, parentId: info.parentId, pts };
    });
    const hits = [];
    for (let i = 0; i < entries.length; i++) {
      const A = entries[i];
      for (let j = i + 1; j < entries.length; j++) {
        const B = entries[j];
        if (A.parentId === B.parentId || A.parentId === B.id || B.parentId === A.id) continue;
        let hit = false;
        for (let si = 0; si < A.pts.length - 1 && !hit; si++) {
          for (let sj = 0; sj < B.pts.length - 1 && !hit; sj++) {
            if (segIntersect(A.pts[si], A.pts[si + 1], B.pts[sj], B.pts[sj + 1])) hit = true;
          }
        }
        if (hit) hits.push([A.id, B.id]);
      }
    }
    return hits;
  }

  // Six immutable SVG templates, independent of account, theme and geometry.
  const leafTemplates = [];
  function createOakDefs(defs, uid) {
    const mkWood = (id, x1, y1, x2, y2, mode) => {
      const g = svg("linearGradient", { id, x1, y1, x2, y2 });
      const stops = mode === "trunk"
        ? [["0%", "#492A1B"], ["20%", "#663A22"], ["48%", "#78472B"], ["76%", "#A16B42"], ["92%", "#855233"], ["100%", "#492A1B"]]
        : mode === "left"
          ? [["0%", "#492A1B"], ["28%", "#683D24"], ["62%", "#78472B"], ["86%", "#A16B42"], ["100%", "#603821"]]
          : [["0%", "#5D351E"], ["20%", "#A16B42"], ["54%", "#78472B"], ["84%", "#5D351F"], ["100%", "#492A1B"]];
      for (const [offset, color] of stops) g.append(svg("stop", { offset, "stop-color": color }));
      defs.append(g);
    };
    mkWood(uid + "-trunk", "0%", "0%", "100%", "0%", "trunk");
    mkWood(uid + "-limb-l", "0%", "100%", "100%", "0%", "left");
    mkWood(uid + "-limb-r", "0%", "0%", "100%", "100%", "right");

    if (leafTemplates.length) {
      leafTemplates.forEach((template, idx) => {
        const sym = template.cloneNode(true);
        sym.id = `${uid}-oak-${idx}`;
        defs.append(sym);
      });
      return;
    }
    const oakLeafD = (x, y, angDeg, len, wid, asym = 0) => {
      const rad = (angDeg * Math.PI) / 180;
      const ux = Math.sin(rad), uy = -Math.cos(rad);
      const nx = -uy, ny = ux;
      const P = (a, s) => pt(x + ux * len * a + nx * wid * (s + asym * a * (1 - a)), y + uy * len * a + ny * wid * (s + asym * a * (1 - a)));
      return (
        "M" + P(0, 0) +
        "C" + P(0.08, 0.25) + " " + P(0.16, 0.50) + " " + P(0.24, 0.44) +
        "C" + P(0.30, 0.40) + " " + P(0.30, 0.22) + " " + P(0.35, 0.26) +
        "C" + P(0.41, 0.32) + " " + P(0.46, 0.72) + " " + P(0.56, 0.64) +
        "C" + P(0.62, 0.58) + " " + P(0.60, 0.30) + " " + P(0.66, 0.36) +
        "C" + P(0.72, 0.42) + " " + P(0.75, 0.68) + " " + P(0.84, 0.54) +
        "C" + P(0.92, 0.42) + " " + P(0.96, 0.22) + " " + P(1.0, 0) +
        "C" + P(0.95, -0.22) + " " + P(0.91, -0.44) + " " + P(0.83, -0.54) +
        "C" + P(0.74, -0.68) + " " + P(0.71, -0.40) + " " + P(0.65, -0.34) +
        "C" + P(0.59, -0.28) + " " + P(0.61, -0.58) + " " + P(0.54, -0.65) +
        "C" + P(0.45, -0.73) + " " + P(0.40, -0.30) + " " + P(0.34, -0.24) +
        "C" + P(0.29, -0.20) + " " + P(0.29, -0.40) + " " + P(0.23, -0.46) +
        "C" + P(0.15, -0.52) + " " + P(0.08, -0.25) + " " + P(0, 0) + "Z"
      );
    };
    const oakVeinD = (x, y, angDeg, len, wid, asym = 0) => {
      const rad = (angDeg * Math.PI) / 180;
      const ux = Math.sin(rad), uy = -Math.cos(rad);
      const nx = -uy, ny = ux;
      const P = (a, s) => pt(x + ux * len * a + nx * wid * (s + asym * a * (1 - a)), y + uy * len * a + ny * wid * (s + asym * a * (1 - a)));
      return (
        "M" + P(0.04, 0) + "Q" + P(0.50, asym * 0.1) + " " + P(0.92, 0) +
        "M" + P(0.20, 0) + "L" + P(0.28, 0.28) + "M" + P(0.20, 0) + "L" + P(0.28, -0.28) +
        "M" + P(0.42, 0) + "L" + P(0.53, 0.48) + "M" + P(0.42, 0) + "L" + P(0.53, -0.48) +
        "M" + P(0.65, 0) + "L" + P(0.77, 0.40) + "M" + P(0.65, 0) + "L" + P(0.77, -0.40)
      );
    };

    const specs = [
      { stem: "M0,26 Q-2,2 0,-22 M-1,8 L-16,-6 M1,4 L16,-8", leaves: [[0, -18, 0, 36, 16, 0.08], [-15, -5, -50, 31, 14, -0.1], [15, -7, 48, 32, 14.5, 0.1], [-10, 10, -78, 26, 12.5, 0.05], [10, 10, 76, 26, 12.5, -0.05]] },
      { stem: "M0,28 Q4,4 0,-24 M2,6 L-13,-4 M1,-6 L14,-14", leaves: [[0, -20, -5, 38, 16.5, -0.08], [-13, -3, -44, 32, 14.5, 0.08], [13, -12, 42, 33, 14.5, -0.08], [0, 8, 66, 28, 13, 0.05]] },
      { stem: "M0,26 L0,-18 M0,4 L-19,-4 M0,4 L19,-4 M0,-8 L-12,-18 M0,-8 L12,-18", leaves: [[0, -16, 4, 35, 16, 0.05], [-17, -4, -64, 32, 15, -0.08], [17, -4, 62, 32, 15, 0.08], [-11, -16, -30, 30, 13.5, 0.06], [11, -16, 32, 30, 13.5, -0.06], [-8, 12, -108, 27, 12.5, 0], [8, 12, 108, 27, 12.5, 0]] },
      { stem: "M-4,26 Q6,4 10,-22 M2,8 L-16,-2 M6,-4 L22,-8", leaves: [[9, -19, 16, 37, 16, 0.1], [-15, -1, -56, 33, 15, -0.06], [20, -7, 56, 30, 13.5, 0.08], [-4, -12, -26, 31, 14, 0.06], [4, 12, 86, 27, 12.5, -0.05]] },
      { stem: "M0,22 L0,-12", leaves: [[0, -10, -6, 35, 16.5, 0], [-10, 0, -52, 32, 15, 0.08], [10, 0, 52, 32, 15, -0.08], [-12, 10, -96, 29, 13.5, 0], [12, 10, 96, 29, 13.5, 0], [0, 12, 172, 26, 12.5, 0]] },
      { stem: "M0,24 Q0,2 0,-18 M0,4 L-12,-4 M0,4 L12,-4", leaves: [[0, -16, 2, 34, 15, 0.05], [-11, -3, -44, 28, 13, -0.06], [11, -3, 46, 28, 13, 0.06]] },
    ];

    specs.forEach((sp, idx) => {
      const sym = svg("symbol", { id: `${uid}-oak-${idx}`, viewBox: "-60 -68 120 112", overflow: "visible" });
      let leavesD = "", veinsD = "";
      for (const [lx, ly, a, l, w, asym] of sp.leaves) {
        leavesD += oakLeafD(lx, ly, a, l, w, asym);
        veinsD += oakVeinD(lx, ly, a, l, w, asym);
      }
      sym.append(
        svg("path", { d: leavesD, class: "oak-sym-leaf" }),
        svg("path", { d: veinsD, class: "oak-sym-vein" }),
        svg("path", { d: sp.stem, class: "oak-sym-stem" }),
      );
      leafTemplates.push(sym.cloneNode(true));
      defs.append(sym);
    });
  }

  // Unified bell-skirted sculpted 2.5D oak trunk + sinuous undulating roots (ZERO stick legs!).
  function drawTrunk(woodGroup, x, rootY, forkY, botHalfW, topHalfW, uid) {
    const gY = rootY + 108;
    const g = svg("g", { class: "wood-trunk-group" });
    const grad = `${uid}-trunk`;
    const bw = botHalfW;
    const tw = topHalfW;

    // Whisper-soft contact ground shadow under rippling roots.
    g.append(svg("ellipse", {
      cx: r1(x), cy: r1(gY + 12), rx: r1(bw * 2.55), ry: 12,
      class: "wood-ground-shadow",
    }));

    // Single continuous organic silhouette: curved crown shoulders -> sturdy waist ->
    // wide sinuous bell-skirted buttress roots rippling naturally left & right!
    const trunkD =
      // Outer far-left sweeping root toe (rounded!)
      `M${pt(x - bw * 2.42, gY + 8)}` +
      `C${pt(x - bw * 2.08, gY - 2)} ${pt(x - bw * 1.78, gY - 2)} ${pt(x - bw * 1.48, gY - 14)}` +
      `C${pt(x - bw * 1.18, gY - 26)} ${pt(x - bw * 0.98, gY - 58)} ${pt(x - tw - 14, rootY - 22)}` +
      // Left waist up into flared crown shoulder
      `C${pt(x - tw - 10, (rootY + forkY) * 0.56)} ${pt(x - tw - 26, forkY + 34)} ${pt(x - tw - 18, forkY + 12)}` +
      `Q${pt(x - tw * 0.5, forkY - 18)} ${pt(x, forkY - 20)}` +
      `Q${pt(x + tw * 0.5, forkY - 18)} ${pt(x + tw + 18, forkY + 12)}` +
      // Right waist flaring down into right sweeping root
      `C${pt(x + tw + 26, forkY + 34)} ${pt(x + tw + 10, (rootY + forkY) * 0.56)} ${pt(x + tw + 14, rootY - 22)}` +
      `C${pt(x + bw * 0.98, gY - 58)} ${pt(x + bw * 1.18, gY - 26)} ${pt(x + bw * 1.48, gY - 14)}` +
      `C${pt(x + bw * 1.78, gY - 2)} ${pt(x + bw * 2.08, gY - 2)} ${pt(x + bw * 2.42, gY + 8)}` +
      // Undulating sculpted bottom root edge with deep organic arch hollows!
      `C${pt(x + bw * 2.24, gY + 18)} ${pt(x + bw * 1.88, gY + 8)} ${pt(x + bw * 1.54, gY + 12)}` +
      `C${pt(x + bw * 1.32, gY + 14)} ${pt(x + bw * 1.16, gY - 2)} ${pt(x + bw * 1.02, gY + 10)}` +
      `C${pt(x + bw * 0.90, gY + 22)} ${pt(x + bw * 0.66, gY + 28)} ${pt(x + bw * 0.44, gY + 18)}` +
      `C${pt(x + bw * 0.28, gY + 10)} ${pt(x + bw * 0.16, gY - 2)} ${pt(x + 2, gY + 10)}` +
      `C${pt(x - 14, gY + 22)} ${pt(x - bw * 0.30, gY + 24)} ${pt(x - bw * 0.48, gY + 12)}` +
      `C${pt(x - bw * 0.64, gY)} ${pt(x - bw * 0.78, gY + 18)} ${pt(x - bw * 1.04, gY + 24)}` +
      `C${pt(x - bw * 1.24, gY + 28)} ${pt(x - bw * 1.38, gY + 4)} ${pt(x - bw * 1.62, gY + 10)}` +
      `C${pt(x - bw * 1.92, gY + 16)} ${pt(x - bw * 2.24, gY + 18)} ${pt(x - bw * 2.42, gY + 8)}Z`;

    // Clip ALL interior shading, bark furrows, sunlit ridges & knots strictly inside the trunk silhouette!
    const clipId = `${uid}-trunk-clip`;
    const clip = svg("clipPath", { id: clipId });
    clip.append(svg("path", { d: trunkD }));
    g.append(clip);

    g.append(svg("path", { class: "wood-log", d: trunkD, fill: `url(#${grad})` }));

    const detail = svg("g", { "clip-path": `url(#${clipId})` });
    // Soft sculpted 2.5D shading: cool left shadow + warm right sunlit flank.
    detail.append(
      svg("path", {
        class: "wood-trunk-shade",
        d: `M${pt(x - bw * 1.48, gY - 2)}C${pt(x - bw * 0.92, gY - 38)} ${pt(x - tw - 12, forkY + 26)} ${pt(x - tw * 0.64, forkY)}L${pt(x - tw * 0.18, forkY)}C${pt(x - tw * 0.38, rootY)} ${pt(x - bw * 0.36, gY - 18)} ${pt(x - bw * 0.42, gY + 10)}Z`,
      }),
      svg("path", {
        class: "wood-trunk-sun",
        d: `M${pt(x + bw * 0.24, gY + 10)}C${pt(x + bw * 0.34, gY - 22)} ${pt(x + tw * 0.30, rootY)} ${pt(x + tw * 0.26, forkY - 4)}L${pt(x + tw * 0.86, forkY + 8)}C${pt(x + tw + 10, rootY)} ${pt(x + bw * 0.94, gY - 34)} ${pt(x + bw * 1.50, gY - 2)}Z`,
      }),
    );

    // Rich S-flowing 2.5D bark furrows curving naturally down into the wide wavy roots!
    const rootFurrows = [
      // Left sweeping root flow
      `M${pt(x - tw * 0.82, forkY + 18)}C${pt(x - tw * 0.86, rootY - 16)} ${pt(x - bw * 0.96, gY - 36)} ${pt(x - bw * 2.02, gY + 6)}`,
      `M${pt(x - tw * 0.58, forkY + 10)}C${pt(x - tw * 0.64, rootY - 12)} ${pt(x - bw * 0.72, gY - 28)} ${pt(x - bw * 1.24, gY + 16)}`,
      `M${pt(x - tw * 0.36, forkY + 8)}C${pt(x - tw * 0.38, rootY + 4)} ${pt(x - bw * 0.42, gY - 20)} ${pt(x - bw * 0.56, gY + 10)}`,
      // Soft center bark lines behind trunk name
      `M${pt(x - tw * 0.14, forkY + 6)}C${pt(x - tw * 0.16, rootY)} ${pt(x - bw * 0.14, gY - 22)} ${pt(x - bw * 0.08, gY + 6)}`,
      `M${pt(x + tw * 0.14, forkY + 6)}C${pt(x + tw * 0.18, rootY)} ${pt(x + bw * 0.18, gY - 24)} ${pt(x + bw * 0.34, gY + 10)}`,
      // Right sweeping root flow
      `M${pt(x + tw * 0.36, forkY + 8)}C${pt(x + tw * 0.42, rootY)} ${pt(x + bw * 0.54, gY - 22)} ${pt(x + bw * 0.88, gY + 16)}`,
      `M${pt(x + tw * 0.60, forkY + 10)}C${pt(x + tw * 0.68, rootY - 12)} ${pt(x + bw * 0.82, gY - 28)} ${pt(x + bw * 1.48, gY + 6)}`,
      `M${pt(x + tw * 0.82, forkY + 18)}C${pt(x + tw * 0.86, rootY - 16)} ${pt(x + bw * 1.02, gY - 36)} ${pt(x + bw * 2.04, gY + 6)}`,
    ];
    rootFurrows.forEach((d, idx) => {
      const sw = idx === 0 || idx === 7 ? 2.6 : (idx === 3 || idx === 4 ? 1.25 : 2.1);
      detail.append(svg("path", { class: "wood-bark-furrow", d, "stroke-width": String(sw) }));
    });

    // Paired warm sunlit bark crest ridges!
    const rootRidges = [
      `M${pt(x - tw * 0.72, forkY + 20)}C${pt(x - tw * 0.74, rootY - 14)} ${pt(x - bw * 0.82, gY - 32)} ${pt(x - bw * 1.76, gY + 2)}`,
      `M${pt(x - tw * 0.46, forkY + 12)}C${pt(x - tw * 0.48, rootY - 4)} ${pt(x - bw * 0.52, gY - 24)} ${pt(x - bw * 0.92, gY + 14)}`,
      `M${pt(x + tw * 0.46, forkY + 12)}C${pt(x + tw * 0.52, rootY - 4)} ${pt(x + bw * 0.64, gY - 24)} ${pt(x + bw * 1.12, gY + 14)}`,
      `M${pt(x + tw * 0.70, forkY + 20)}C${pt(x + tw * 0.74, rootY - 14)} ${pt(x + bw * 0.90, gY - 32)} ${pt(x + bw * 1.78, gY + 2)}`,
    ];
    for (const d of rootRidges) detail.append(svg("path", { class: "wood-bark-ridge", d, "stroke-width": "1.6" }));

    // Subtle dark root-arch crevice shadows & sculpted wood knots.
    detail.append(
      svg("ellipse", { cx: r1(x - bw * 0.72), cy: r1(gY + 10), rx: 14, ry: 5, class: "wood-knot" }),
      svg("ellipse", { cx: r1(x + bw * 0.62), cy: r1(gY + 11), rx: 13, ry: 4.5, class: "wood-knot" }),
      svg("ellipse", { cx: r1(x - bw * 0.36), cy: r1(gY - 18), rx: 5, ry: 8.5, class: "wood-knot" }),
      svg("path", { class: "wood-knot-ring", d: `M${pt(x - bw * 0.48, gY - 18)}Q${pt(x - bw * 0.36, gY - 32)} ${pt(x - bw * 0.24, gY - 16)}` }),
    );
    g.append(detail);

    woodGroup.append(g);
    return { groundY: gY, forkY, botHalfW: bw, topHalfW: tw };
  }

  function layout(model, state, narrow, full = false, K = root.FTKinship) {
    const visible = new Map();
    const parents = new Map();
    const depths = new Map();
    const daughtersOf = new Map();
    const continuersOf = new Map();
    const isDaughterSet = new Set();
    const visited = new Set([model.layoutRootId]);

    const queue = [model.layoutRootId];
    depths.set(model.layoutRootId, 0);
    for (const id of queue) {
      const rawKids = !full && state.collapsed(id) ? [] : model.treeChildren.get(id) || [];
      const kids = [];
      const dList = [], cList = [];
      const d = depths.get(id);
      for (const kid of rawKids) {
        const kidId = String(kid.id);
        if (visited.has(kidId)) continue;
        visited.add(kidId);
        kids.push(kid);
        parents.set(kidId, id);
        depths.set(kidId, d + 1);
        queue.push(kidId);
        if (isDaughterLeaf(kidId, model, state, full, K)) {
          isDaughterSet.add(kidId);
          dList.push(kid);
        } else {
          cList.push(kid);
        }
      }
      visible.set(id, kids);
      daughtersOf.set(id, dList);
      continuersOf.set(id, cList);
    }

    const totalNodes = queue.length;
    const metrics = new Map();
    const partnerIds = [];
    for (const id of queue) {
      const d = depths.get(id) || 0;
      const isD = isDaughterSet.has(id);
      metrics.set(id, measurePerson(id, model, state, narrow, full, isD, id === model.layoutRootId, d, K));
      for (const p of model.attachedPartners.get(id) || []) {
        const pid = String(p.person.id);
        if (visited.has(pid)) continue;
        visited.add(pid);
        metrics.set(pid, measurePerson(pid, model, state, narrow, full, true, false, d, K));
        partnerIds.push({ id: pid, hostId: id, info: p });
      }
    }

    const daughterPad = (id) => {
      const ds = daughtersOf.get(id) || [];
      if (!ds.length) return 0;
      const maxW = Math.max(...ds.map((k) => metrics.get(String(k.id))?.w || 64));
      return Math.min(230, maxW * 1.15 + ds.length * 16);
    };

    const branchLenBase = new Map();
    const branchW = new Map();
    const subtreeWeight = new Map();
    for (let i = queue.length - 1; i >= 0; i--) {
      const id = queue[i];
      if (isDaughterSet.has(id)) continue;
      const d = depths.get(id) || 0;
      const m = metrics.get(id);
      const conts = continuersOf.get(id) || [];
      const ds = daughtersOf.get(id) || [];
      const [w0, w1] = branchWidths(d, m.fs, conts.length);
      branchW.set(id, [w0, w1]);
      // Extra breathing length when peeling >=3 children off the upper flank!
      const forkExtra = conts.length >= 4 ? 46 : conts.length === 3 ? 26 : 0;
      const minLen = (d === 1 ? 196 : d === 2 ? 168 : d === 3 ? 142 : 120) + forkExtra;
      const daughterLen = ds.length ? Math.ceil(ds.length / 2) * 44 + 84 + m.nameW * 0.35 : 0;
      branchLenBase.set(id, Math.max(minLen, m.nameW + m.counterW + 64 + forkExtra, daughterLen));

      let w = w0 + 30 + daughterPad(id);
      for (const c of conts) w += subtreeWeight.get(String(c.id)) || 62;
      subtreeWeight.set(id, w);
    }

    const rootConts = continuersOf.get(model.layoutRootId) || [];
    const rootM = metrics.get(model.layoutRootId);

    let hubId = null;
    if (rootConts.length >= 1 && totalNodes <= 52) {
      const ranked = rootConts
        .map((k) => ({ id: String(k.id), w: subtreeWeight.get(String(k.id)) || 1, kc: (continuersOf.get(String(k.id)) || []).length }))
        .sort((a, b) => b.w - a.w);
      const top = ranked[0], second = ranked[1];
      if (top.kc >= 2 && (!second || (top.w >= (subtreeWeight.get(model.layoutRootId) || 1) * 0.42 && top.w >= second.w * 2.0))) {
        hubId = top.id;
      }
    }

    const hubM = hubId ? metrics.get(hubId) : null;
    const trunkTopHalfW = hubM
      ? Math.max(46, Math.min(68, hubM.w * 0.56))
      : Math.max(44, Math.min(62, rootM.w * 0.50));
    const trunkBotHalfW = Math.max(66, Math.min(88, Math.max(trunkTopHalfW + 18, rootM.w * 0.64)));
    const hubY = hubId ? -(narrow ? 94 : 104) : 0;
    const trunkForkY = hubId ? hubY - 34 : -(narrow ? 104 : 118);

    const crownRoots = [];
    for (const k of rootConts) {
      const kidId = String(k.id);
      if (kidId === hubId) {
        for (const hk of continuersOf.get(hubId) || []) crownRoots.push(String(hk.id));
      } else {
        crownRoots.push(kidId);
      }
    }

    const radiusAt = new Map();
    const needRad = new Map();
    const computeRadiiAndNeeds = (rScale, rBase) => {
      radiusAt.clear();
      needRad.clear();
      const setR = (id, rParent, sibIdx, sibCount) => {
        const baseL = branchLenBase.get(id) * (id === model.layoutRootId || id === hubId ? 1 : rScale);
        const stagger = sibCount >= 3 && rScale <= 1.6 ? (sibIdx % 2 === 1 ? 20 : -10) : 0;
        const r = rParent + Math.max(108, baseL + stagger);
        radiusAt.set(id, r);
        const kids = continuersOf.get(id) || [];
        kids.forEach((c, idx) => setR(String(c.id), r, idx, kids.length));
      };
      radiusAt.set(model.layoutRootId, 0);
      if (hubId) radiusAt.set(hubId, 0);
      crownRoots.forEach((cid, idx) => setR(cid, rBase, idx, crownRoots.length));

      const calcNeed = (id, rParent) => {
        const r = radiusAt.get(id);
        const rMid = Math.max(92, (rParent + r) * 0.54);
        const [w0] = branchW.get(id) || [22];
        const ds = daughtersOf.get(id) || [];
        const sidePad = ds.length ? Math.min(188, 60 + Math.ceil(ds.length / 2) * 32) : 0;
        const selfPx = w0 + 24 + sidePad;
        const selfRad = selfPx / rMid;
        let childSum = 0;
        for (const c of continuersOf.get(id) || []) childSum += calcNeed(String(c.id), r);
        const req = Math.max(selfRad, childSum);
        needRad.set(id, req);
        return req;
      };
      let total = 0;
      for (const cid of crownRoots) total += calcNeed(cid, rBase);
      return total;
    };

    const usableSpan = TOTAL_SPAN - 0.04;
    let rScale = 1.0;
    let totalNeed = computeRadiiAndNeeds(rScale, 0);
    if (totalNeed > usableSpan) {
      let lo = 1.0, hi = Math.max(2.0, (totalNeed / usableSpan) * 1.6);
      while (computeRadiiAndNeeds(hi, 0) > usableSpan && hi < 24) hi *= 1.5;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) * 0.5;
        if (computeRadiiAndNeeds(mid, 0) <= usableSpan) hi = mid;
        else lo = mid;
      }
      rScale = hi;
      totalNeed = computeRadiiAndNeeds(rScale, 0);
    }

    const fanSpan = Math.min(usableSpan, Math.max(totalNeed * 1.18, crownRoots.length <= 3 ? 1.62 : usableSpan));
    const fanCenter = -Math.PI / 2;
    const fanStart = Math.max(THETA_MIN, fanCenter - fanSpan * 0.5);
    const fanEnd = Math.min(THETA_MAX, fanCenter + fanSpan * 0.5);

    const positions = new Map();
    const wedgeOf = new Map();
    const curves = new Map();
    const forkHubs = [];

    positions.set(model.layoutRootId, { x: 0, y: 0, depth: 0, weight: subtreeWeight.get(model.layoutRootId) || 1, isContinuer: true });
    if (hubId) {
      positions.set(hubId, { x: 0, y: hubY, depth: 1, weight: subtreeWeight.get(hubId) || 1, parentId: model.layoutRootId, isHub: true, isContinuer: true });
    }
    forkHubs.push({ x: 0, y: trunkForkY, r: trunkTopHalfW * 0.85 });

    // Strictly monotonic angular wedge allocation with organic STAGGERED FLANK FORKS!
    // When a parent has >= 3 children, outer siblings peel gracefully off the parent's upper flank
    // (t = 0.78..0.98) instead of exploding like rigid rake spokes from a single pixel!
    const allocate = (kidIds, a0, a1, pCurve, pPos, rParent, parentId, isPrimary, parentAng, parentW1) => {
      if (!kidIds.length) return;
      const sumNeed = kidIds.reduce((s, id) => s + (needRad.get(id) || 0.08), 0) || 1;
      const avail = a1 - a0;
      const slack = Math.max(0, avail - sumNeed);
      if (!isPrimary && kidIds.length >= 2) forkHubs.push({ x: pPos[0], y: pPos[1], r: Math.max(26, parentW1 * 1.15) });

      let cursor = a0;
      const nKids = kidIds.length;
      const midIdx = (nKids - 1) * 0.5;

      kidIds.forEach((kidId, idx) => {
        const nr = needRad.get(kidId) || 0.08;
        const share = nr + slack * (nr / sumNeed);
        const w0Ang = cursor;
        const w1Ang = cursor + share;
        cursor = w1Ang;
        wedgeOf.set(kidId, [w0Ang, w1Ang]);

        let theta = (w0Ang + w1Ang) * 0.5;
        const vert = -Math.PI / 2;
        if (Math.abs(theta - vert) < 0.11 && share > 0.25) {
          theta = theta <= vert ? vert - 0.12 : vert + 0.12;
        }
        const r = radiusAt.get(kidId);
        const ex = r * Math.cos(theta);
        const ey = trunkForkY + r * Math.sin(theta);
        positions.set(kidId, {
          x: ex, y: ey,
          depth: depths.get(kidId) || 1,
          weight: subtreeWeight.get(kidId) || 1,
          parentId,
          isContinuer: true,
          theta,
          r,
        });

        let sx, sy, localRStart;
        if (isPrimary) {
          const u = Math.cos(theta);
          sx = u * Math.min(trunkTopHalfW * 0.72, 42);
          sy = trunkForkY + 28 * (u * u) + 6;
          localRStart = Math.min(36, Math.hypot(sx, sy - trunkForkY));
        } else if (nKids >= 3 && pCurve) {
          // Staggered organic peel along parent's upper flank (strictly past parent text zone!).
          const dist = Math.abs(idx - midIdx) / Math.max(1, midIdx);
          const tFork = 1.0 - dist * 0.20;
          const fp = cubicPoint(pCurve.p0, pCurve.c1, pCurve.c2, pCurve.p3, tFork);
          const ft = cubicTangent(pCurve.p0, pCurve.c1, pCurve.c2, pCurve.p3, tFork);
          const fl = Math.hypot(ft[0], ft[1]) || 1;
          const rnx = -ft[1] / fl, rny = ft[0] / fl;
          const sideFrac = (idx - midIdx) / Math.max(1, midIdx);
          const latOff = sideFrac * Math.min(parentW1 * 0.42, 12);
          sx = fp[0] + rnx * latOff;
          sy = fp[1] + rny * latOff;
          localRStart = Math.hypot(sx, sy - trunkForkY);
        } else if (nKids === 2) {
          const frac = idx === 0 ? -0.32 : 0.32;
          const rnx = -Math.sin(parentAng), rny = Math.cos(parentAng);
          sx = pPos[0] + rnx * frac * Math.min(parentW1 * 0.6, 14);
          sy = pPos[1] + rny * frac * Math.min(parentW1 * 0.6, 14);
          localRStart = rParent;
        } else {
          sx = pPos[0];
          sy = pPos[1];
          localRStart = rParent;
        }

        // Flowing organic S-curves strictly inside child's wedge [w0Ang, w1Ang].
        const pTheta = isPrimary ? theta : Math.atan2(sy - trunkForkY, sx);
        const rnd = randomFor(parentId + ">" + kidId);
        const lowSweep = isPrimary ? Math.pow(Math.abs(Math.cos(theta)), 1.5) : 0;
        const sAmp = Math.min(share * 0.25, 0.075) * (idx % 2 === 0 ? 1 : -1) * (0.80 + rnd() * 0.32);
        const clampW = (a) => Math.max(w0Ang + 0.003, Math.min(w1Ang - 0.003, a));

        const blendP = isPrimary ? theta - lowSweep * 0.09 * Math.sign(Math.cos(theta)) : pTheta + (theta - pTheta) * 0.28;
        const c1R = localRStart + (r - localRStart) * 0.34;
        const c2R = localRStart + (r - localRStart) * 0.68;
        const c1A = clampW(blendP + sAmp);
        const c2A = clampW(theta - sAmp * 0.62);

        const p0 = [sx, sy];
        const c1 = [c1R * Math.cos(c1A), trunkForkY + c1R * Math.sin(c1A)];
        const c2 = [c2R * Math.cos(c2A), trunkForkY + c2R * Math.sin(c2A)];
        const p3 = [ex, ey];

        const center = centerlinePath(p0, c1, c2, p3);
        const m = metrics.get(kidId);
        const [bw0, bw1] = branchW.get(kidId) || [22, 16];
        const kids = (continuersOf.get(kidId) || []).map((k) => String(k.id));

        const totalL = center.sampled.length;
        const halfTextBlock = (m.nameW + (m.canFold ? m.gap + m.counterW : 0)) * 0.5;
        // Reserve clear upper flank when >=3 children peel off at t = 0.80..1.0!
        const frac = kids.length >= 3 ? 0.45 : isPrimary ? 0.52 : 0.48;
        const maxS = kids.length >= 3 ? totalL * 0.72 - halfTextBlock : totalL - halfTextBlock - 18;
        let sCenter = totalL * frac;
        sCenter = Math.max(halfTextBlock + 14, Math.min(Math.max(halfTextBlock + 14, maxS), sCenter));
        const sName = sCenter - (m.canFold ? (m.gap + m.counterW) * 0.5 : 0);
        const namePt = pointAtArc(center.sampled, sName);
        const sBtn = sName + m.nameW * 0.5 + m.gap + m.counterW * 0.5;
        const btnPt = m.canFold ? pointAtArc(center.sampled, Math.min(totalL - 12, sBtn)) : null;

        const outAng = Math.atan2(p3[1] - c2[1], p3[0] - c2[0]);
        const myCurve = { p0, c1, c2, p3 };
        curves.set(kidId, {
          curve: myCurve,
          center,
          w0: bw0,
          w1: bw1,
          sName,
          namePt,
          btnPt,
          isPrimary,
          parentId,
          theta,
          r,
          outAng,
          childCount: kids.length,
          wedge: [w0Ang, w1Ang],
          hasMore: kids.length > 0,
        });

        allocate(kids, w0Ang, w1Ang, myCurve, p3, r, kidId, false, outAng, bw1);
      });
    };

    allocate(crownRoots, fanStart, fanEnd, null, [0, trunkForkY], 0, hubId || model.layoutRootId, true, -Math.PI / 2, trunkTopHalfW * 2);

    // Place every DAUGHTER pill hugging her own father's branch segment.
    const daughterMeta = new Map();
    const trunkDaughters = [];
    for (const dKid of daughtersOf.get(model.layoutRootId) || []) trunkDaughters.push({ kid: dKid, fatherId: model.layoutRootId });
    if (hubId) for (const dKid of daughtersOf.get(hubId) || []) trunkDaughters.push({ kid: dKid, fatherId: hubId });

    trunkDaughters.forEach((it, idx) => {
      const id = String(it.kid.id);
      const m = metrics.get(id);
      const side = idx % 2 === 0 ? -1 : 1;
      const tier = Math.floor(idx / 2);
      const y = (hubId ? hubY * 0.44 : -34) - tier * (m.h + 11);
      const ax = side * (trunkBotHalfW * 0.88);
      const ay = y + 5;
      const px = side * (trunkBotHalfW + 14 + m.w * 0.5 + (tier % 2) * 8);
      positions.set(id, { x: px, y, depth: depths.get(id) || 1, parentId: it.fatherId, isDaughter: true });
      daughterMeta.set(id, { fatherId: it.fatherId, ax, ay, side, isTrunk: true });
    });

    for (const [fatherId, dKids] of daughtersOf) {
      if (!dKids.length || fatherId === model.layoutRootId || fatherId === hubId) continue;
      const fc = curves.get(fatherId);
      if (!fc) continue;
      const n = dKids.length;
      const [bw0] = branchW.get(fatherId) || [24];
      dKids.forEach((kid, idx) => {
        const id = String(kid.id);
        const m = metrics.get(id);
        const frac = n === 1 ? 0.48 : 0.22 + (idx / (n - 1)) * 0.50;
        const ap = pointAtArc(fc.center.sampled, fc.center.sampled.length * frac);
        let nx = -Math.sin(ap.ang), ny = Math.cos(ap.ang);
        if (ny > 0) { nx = -nx; ny = -ny; }
        const sideSign = idx % 2 === 0 ? 1 : -1;
        const off = bw0 * 0.5 + m.h * 0.5 + 22 + Math.floor(idx / 2) * 10;
        const px = ap.x + nx * sideSign * off;
        const py = ap.y + ny * sideSign * off;
        positions.set(id, { x: px, y: py, depth: depths.get(id) || 2, parentId: fatherId, isDaughter: true });
        daughterMeta.set(id, { fatherId, ax: ap.x, ay: ap.y, side: Math.sign(px - ap.x) || 1, isTrunk: false });
      });
    }

    const hostSide = new Map();
    for (const pr of partnerIds) {
      if (!hostSide.has(pr.hostId)) hostSide.set(pr.hostId, (positions.get(pr.hostId)?.x || 0) < 0 ? -1 : 1);
    }
    const syncPartners = () => {
      const offMap = new Map();
      for (const pr of partnerIds) {
        const host = positions.get(pr.hostId);
        const hm = metrics.get(pr.hostId);
        const pm = metrics.get(pr.id);
        const cur = offMap.get(pr.hostId) || hm.w * 0.5;
        const dist = cur + 14 + pm.w * 0.5;
        offMap.set(pr.hostId, dist + pm.w * 0.5);
        const side = hostSide.get(pr.hostId) || 1;
        positions.set(pr.id, {
          x: host.x + side * dist, y: host.y, depth: host.depth,
          partnerId: pr.hostId, isDaughter: true, isSpouse: pr.info.isUnion,
          isCoParent: !pr.info.isUnion, union: pr.info.union,
        });
      }
    };
    syncPartners();

    // Multi-segment curved-branch OBBs with generous text-channel clearance!
    const makeOBB = (cx, cy, ang, hl, ht) => ({
      cx, cy, ux: Math.cos(ang), uy: Math.sin(ang), nx: -Math.sin(ang), ny: Math.cos(ang), hl, ht,
    });
    const obbHit = (a, b) => {
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      for (const [ax, ay] of [[a.ux, a.uy], [a.nx, a.ny], [b.ux, b.uy], [b.nx, b.ny]]) {
        const d = Math.abs(dx * ax + dy * ay);
        if (d >= a.hl * Math.abs(a.ux * ax + a.uy * ay) + a.ht * Math.abs(a.nx * ax + a.ny * ay) +
                 b.hl * Math.abs(b.ux * ax + b.uy * ay) + b.ht * Math.abs(b.nx * ax + b.ny * ay)) return false;
      }
      return true;
    };
    const branchOBBs = [
      makeOBB(0, 0, 0, trunkBotHalfW + 8, rootM.h * 0.5 + 12),
    ];
    if (hubId && hubM) branchOBBs.push(makeOBB(0, hubY, 0, trunkTopHalfW + 8, hubM.h * 0.5 + 12));
    for (const [, info] of curves) {
      const len = info.center.sampled.length;
      const segs = 4;
      const segL = len / segs;
      for (let s = 0; s < segs; s++) {
        const f = (s + 0.5) / segs;
        const mPt = pointAtArc(info.center.sampled, len * f);
        const wHere = info.w0 + (info.w1 - info.w0) * f;
        branchOBBs.push(makeOBB(mPt.x, mPt.y, mPt.ang, segL * 0.56, wHere * 0.5 + 11));
      }
    }

    // Keep collision resolution order, but only examine branches in the
    // same horizontal strip as the label. Labels are always axis-aligned.
    const rows = new Map();
    const strip = y => Math.floor(y / 128);
    let labelPad = 0;
    for (const m of metrics.values()) labelPad = Math.max(labelPad, m.h / 2 + 6);
    for (const bo of branchOBBs) {
      bo.ex = Math.abs(bo.ux) * bo.hl + Math.abs(bo.nx) * bo.ht;
      bo.ey = Math.abs(bo.uy) * bo.hl + Math.abs(bo.ny) * bo.ht;
      const last = strip(bo.cy + bo.ey + labelPad);
      for (let row = strip(bo.cy - bo.ey - labelPad); row <= last; row++) {
        if (!rows.has(row)) rows.set(row, []);
        rows.get(row).push(bo);
      }
    }
    const daughterIds = [...positions.keys()].filter((id) => positions.get(id).isDaughter && !positions.get(id).partnerId);
    const pushFromBranches = (id) => {
      const p = positions.get(id), m = metrics.get(id);
      const dm = daughterMeta.get(id);
      if (dm?.isTrunk) return false;
      let hit = false;
      for (const fh of forkHubs) {
        const vx = p.x - fh.x, vy = p.y - fh.y;
        const need = fh.r + m.h * 0.5 + 16;
        if (vx * vx + vy * vy >= need * need) continue;
        const dist = Math.hypot(vx, vy) || 1;
        if (dist < need) {
          const push = (need - dist) * 0.5;
          p.x += (vx / dist) * push;
          p.y += (vy / dist) * push;
          hit = true;
        }
      }
      const dObb = makeOBB(p.x, p.y, 0, m.w * 0.5 + 6, m.h * 0.5 + 6);
      for (const bo of rows.get(strip(dObb.cy)) || []) {
        if (Math.abs(bo.cx - dObb.cx) > bo.ex + dObb.hl ||
            Math.abs(bo.cy - dObb.cy) > bo.ey + dObb.ht) continue;
        if (!obbHit(dObb, bo)) continue;
        // Escape cleanly perpendicular to the branch so pills pop into open green space!
        const dx = p.x - bo.cx, dy = p.y - bo.cy;
        const sideDot = dx * bo.nx + dy * bo.ny;
        const sign = sideDot === 0 ? (dm?.side || 1) : Math.sign(sideDot);
        p.x += bo.nx * sign * 8;
        p.y += bo.ny * sign * 8;
        hit = true;
      }
      return hit;
    };

    for (let pass = 0; pass < 100; pass++) {
      let moved = false;
      for (const id of daughterIds) if (pushFromBranches(id)) moved = true;
      daughterIds.sort((a, b) => positions.get(a).x - positions.get(b).x);
      for (let i = 0; i < daughterIds.length; i++) {
        const idA = daughterIds[i], pA = positions.get(idA), mA = metrics.get(idA);
        for (let j = i + 1; j < daughterIds.length; j++) {
          const idB = daughterIds[j], pB = positions.get(idB), mB = metrics.get(idB);
          const reqX = (mA.w + mB.w) * 0.5 + 11;
          const dx = pB.x - pA.x;
          if (dx >= reqX + 120) break;
          if (dx >= reqX) continue;
          const reqY = (mA.h + mB.h) * 0.5 + 10;
          const dy = pB.y - pA.y;
          if (Math.abs(dy) >= reqY) continue;
          const ox = reqX - Math.abs(dx), oy = reqY - Math.abs(dy);
          const aT = daughterMeta.get(idA)?.isTrunk, bT = daughterMeta.get(idB)?.isTrunk;
          if (ox / reqX < oy / reqY && !aT && !bT) {
            const s = dx === 0 ? (i < j ? 1 : -1) : Math.sign(dx);
            pA.x -= s * ox * 0.5; pB.x += s * ox * 0.5;
          } else {
            const s = dy === 0 ? (pA.y <= pB.y ? 1 : -1) : Math.sign(dy);
            if (!aT) pA.y -= s * oy * (bT ? 1 : 0.5);
            if (!bT) pB.y += s * oy * (aT ? 1 : 0.5);
          }
          moved = true;
        }
      }
      syncPartners();
      if (!moved) break;
    }

    for (const id of daughterIds) {
      const dm = daughterMeta.get(id);
      if (dm && !dm.isTrunk) {
        const p = positions.get(id);
        if (p.y > trunkForkY + 2) p.y = trunkForkY + 2;
      }
    }

    // Final joint separation keeping pills clear of BOTH neighbor pills AND branch names!
    for (let pass = 0; pass < 75; pass++) {
      let moved = false;
      for (const id of daughterIds) if (pushFromBranches(id)) moved = true;
      daughterIds.sort((a, b) => positions.get(a).x - positions.get(b).x);
      for (let i = 0; i < daughterIds.length; i++) {
        const idA = daughterIds[i], pA = positions.get(idA), mA = metrics.get(idA);
        for (let j = i + 1; j < daughterIds.length; j++) {
          const idB = daughterIds[j], pB = positions.get(idB), mB = metrics.get(idB);
          const reqX = (mA.w + mB.w) * 0.5 + 11;
          const dx = pB.x - pA.x;
          if (dx >= reqX + 120) break;
          if (dx >= reqX) continue;
          const reqY = (mA.h + mB.h) * 0.5 + 10;
          const dy = pB.y - pA.y;
          if (Math.abs(dy) >= reqY) continue;
          const ox = reqX - Math.abs(dx), oy = reqY - Math.abs(dy);
          const s = dy === 0 ? (pA.y <= pB.y ? 1 : -1) : Math.sign(dy);
          if (Math.abs(pA.x) < 160 || ox / reqX >= oy / reqY) {
            pA.y -= s * oy * 0.52; pB.y += s * oy * 0.52;
          } else {
            const sx = dx === 0 ? (i < j ? 1 : -1) : Math.sign(dx);
            pA.x -= sx * ox * 0.52; pB.x += sx * ox * 0.52;
          }
          moved = true;
        }
      }
      syncPartners();
      if (!moved) break;
    }

    for (const [id, dm] of daughterMeta) {
      if (dm.isTrunk) continue;
      const fc = curves.get(dm.fatherId);
      if (!fc) continue;
      const p = positions.get(id);
      let bestD = Infinity, bestPt = null;
      const pts = fc.center.sampled.pts;
      for (let i = 2; i < pts.length - 2; i++) {
        const sp = pts[i];
        const d = (sp.x - p.x) ** 2 + (sp.y - p.y) ** 2;
        if (d < bestD) { bestD = d; bestPt = sp; }
      }
      if (bestPt) { dm.ax = bestPt.x; dm.ay = bestPt.y; dm.side = Math.sign(p.x - bestPt.x) || dm.side; }
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [id, p] of positions) {
      if (id === model.layoutRootId || id === hubId) continue;
      const dm = daughterMeta.get(id);
      if (dm?.isTrunk) continue;
      const m = metrics.get(id);
      minX = Math.min(minX, p.x - (m.isDaughter ? m.w * 0.5 : 54));
      maxX = Math.max(maxX, p.x + (m.isDaughter ? m.w * 0.5 : 54));
      minY = Math.min(minY, p.y - (m.isDaughter ? m.h * 0.5 : 58));
      maxY = Math.max(maxY, p.y + (m.isDaughter ? m.h * 0.5 : 42));
    }
    const padX = Math.max(114, Math.round(rScale * 68));
    const padTop = Math.max(106, Math.round(rScale * 62));
    const padBot = 58;
    const canopy = Number.isFinite(minX)
      ? {
          cx: (minX + maxX) * 0.5,
          cy: (minY - padTop + maxY + padBot) * 0.5,
          rx: Math.max(310, (maxX - minX) * 0.5 + padX),
          ry: Math.max(240, (maxY + padBot - (minY - padTop)) * 0.5),
          minX: minX - padX, maxX: maxX + padX, minY: minY - padTop, maxY: maxY + padBot,
        }
      : { cx: 0, cy: -270, rx: 330, ry: 240, minX: -330, maxX: 330, minY: -510, maxY: -30 };

    const meta = {
      hubId, hubY, trunkForkY, trunkBotHalfW, trunkTopHalfW,
      rootM, hubM, totalNodes, rScale, canopy,
      metrics, parents, curves, daughterMeta, continuersOf, daughtersOf,
      isDaughterSet, narrow,
    };
    return { visible, positions, meta };
  }

  function renderFoldPill(parent, x, y, angleDeg, m, name, printing, isTrunk) {
    if (!m.canFold || printing) return;
    const cw = m.counterW, ch = m.counterH;
    const transform = isTrunk ? `translate(${r1(x)},${r1(y)})` : `translate(${r1(x)},${r1(y)}) rotate(${r1(angleDeg)})`;
    const btn = svg("g", {
      class: "wood-fold" + (isTrunk ? " wood-fold-trunk" : " wood-fold-branch"),
      role: "button",
      tabindex: 0,
      "aria-expanded": !m.closed,
      "aria-label": tr(m.closed ? "expandBranch" : "collapseBranch") + " \u00b7 " + name,
      transform,
    });
    btn.append(
      svg("rect", { x: r1(-cw * 0.5), y: r1(-ch * 0.5), width: cw, height: ch, rx: r1(ch * 0.5) }),
      svg("text", { x: 0, y: 0.5, "text-anchor": "middle", "dominant-baseline": "central", style: `font-size:${m.counterFs}px` }, m.counterText),
    );
    parent.append(btn);
  }

  function daughterTag(person, pPos, m, opts) {
    const { K, color, id, printing } = opts;
    const name = person ? K.getFullName(person) : m.first;
    const dead = person ? K.isDeceased(person) : false;
    const dates = person && root.FTRadial?.formatDates ? root.FTRadial.formatDates(person, dead) : "";
    const full = [name, dates, tr("generationFmt", (pPos.depth || 0) + 1)].filter(Boolean).join(" \u00b7 ");
    const g = svg("g", {
      class: "wood-person wood-daughter" + (dead ? " deceased" : ""),
      "data-person-id": id,
      "data-depth": pPos.depth || 0,
      transform: `translate(${pt(pPos.x, pPos.y)})`,
      "aria-label": full,
      role: "group",
    });
    g.style.setProperty("--branch", color);
    const { w, h, leftInset, nameW, photo, first, fs } = m;
    const left = -w * 0.5;
    g.append(svg("rect", { x: r1(left), y: r1(-h * 0.5), width: w, height: h, rx: r1(h * 0.5), class: "wood-tag" }));
    if (photo) {
      const vp = svg("svg", { x: r1(left + 4), y: -11, width: 22, height: 22, class: "wood-photo" });
      const image = svg("image", { width: 22, height: 22, href: photo, preserveAspectRatio: "xMidYMid slice" });
      image.addEventListener("error", () => image.remove(), { once: true });
      vp.append(svg("circle", { cx: 11, cy: 11, r: 9, class: "wood-dot" }), image);
      g.append(vp);
    } else {
      g.append(svg("circle", { cx: r1(left + 10.5), cy: 0, r: 3.8, class: "wood-dot" }));
    }
    g.append(svg("text", {
      class: "wood-name",
      x: r1(left + leftInset + nameW * 0.5 - 2),
      y: 0.5,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      style: `font-size:${fs}px`,
    }, first));
    if (!printing && person) {
      g.setAttribute("tabindex", "0");
    }
    return g;
  }

  // 4-layer lush illustrated oak-leaf canopy (zero ellipses/circles, zero oval haze halo!).
  function buildLayeredFoliage(uid, curves, canopy, totalNodes, rnd, airLayer, deepLayer, midLayer, frontLayer) {
    const placeUse = (layer, variant, x, y, rotDeg, scale, cls, opacity) => {
      const attrs = {
        href: `#${uid}-oak-${variant}`,
        x: -60,
        y: -68,
        width: 120,
        height: 112,
        class: cls,
        transform: `translate(${pt(x, y)}) rotate(${Math.round(rotDeg)}) scale(${Math.round(scale * 100) / 100})`,
      };
      if (opacity != null) attrs.opacity = String(Math.round(opacity * 100) / 100);
      layer.append(svg("use", attrs));
    };

    const { cx, cy, rx, ry } = canopy;
    const isSunlit = (x, y) => (x - cx) / Math.max(1, rx) * 0.65 - (y - cy) / Math.max(1, ry) * 0.45 > 0.04;
    const sprayScale = totalNodes > 250 ? 2.55 : totalNodes > 80 ? 1.98 : 1.24;
    const stride = totalNodes > 380 ? 2 : 1;

    const fillCount = totalNodes > 250 ? 400 : totalNodes > 80 ? 320 : 290;
    const golden = 2.399963229728653;
    const volScale = Math.max(sprayScale * 1.16, Math.min(totalNodes > 250 ? 7.4 : 3.7, Math.sqrt((rx * ry) / (fillCount * 1400))));

    for (let i = 0; i < fillCount; i++) {
      const f = (i + 0.5) / fillCount;
      const rNorm = Math.sqrt(f) * 0.96;
      const th = i * golden + (rnd() - 0.5) * 0.14;
      const wave = 1 + 0.06 * Math.sin(th * 5.0) + 0.04 * Math.cos(th * 9.0);
      const x = cx + Math.cos(th) * rx * rNorm * wave;
      const y = cy + Math.sin(th) * ry * rNorm * (Math.sin(th) > 0.25 ? 0.88 : 1.0);
      const outDeg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90 + (rnd() - 0.5) * 44;
      const sun = isSunlit(x, y);

      if (rNorm > 0.77) {
        placeUse(airLayer, i % 6, x + (rnd() - 0.5) * 24, y + (rnd() - 0.5) * 20, outDeg, volScale * (1.04 + rnd() * 0.34), "oak-l-air", 0.50 + rnd() * 0.20);
        if (i % 2 === 0) {
          placeUse(midLayer, (i + 2) % 6, x, y, outDeg, volScale * (1.0 + rnd() * 0.26), sun ? "oak-l-sun" : (i % 4 === 0 ? "oak-l-mid" : "oak-l-mid2"));
        }
      } else {
        placeUse(deepLayer, (i % 2 === 0 ? 2 : 4), x, y, outDeg, volScale * (1.62 + rnd() * 0.34), i % 3 === 0 ? "oak-l-deep2" : "oak-l-deep");
        if (i % 3 !== 0) {
          placeUse(midLayer, i % 5, x + (rnd() - 0.5) * 20, y + (rnd() - 0.5) * 18, outDeg + (rnd() - 0.5) * 32, volScale * (1.06 + rnd() * 0.28), sun && rnd() > 0.42 ? "oak-l-sun" : (i % 2 === 0 ? "oak-l-mid" : "oak-l-mid2"));
        }
      }
    }

    let idx = 0;
    for (const [, info] of curves) {
      idx++;
      const { curve, hasMore, outAng } = info;
      const outDeg = (outAng * 180) / Math.PI + 90;
      const sun = isSunlit(curve.p3[0], curve.p3[1]);

      if (idx % stride === 0) {
        const mPt = cubicPoint(curve.p0, curve.c1, curve.c2, curve.p3, 0.50);
        placeUse(deepLayer, 2, mPt[0] + (rnd() - 0.5) * 30, mPt[1] + (rnd() - 0.5) * 26, outDeg + (rnd() - 0.5) * 60, sprayScale * (1.42 + rnd() * 0.34), "oak-l-deep");
        placeUse(midLayer, idx % 5, mPt[0] + (rnd() - 0.5) * 42, mPt[1] + (rnd() - 0.5) * 34, outDeg + (rnd() - 0.5) * 76, sprayScale * (1.12 + rnd() * 0.30), sun ? "oak-l-mid" : "oak-l-mid2");
      }

      if (!hasMore) {
        const [ex, ey] = curve.p3;
        const ux = Math.cos(outAng), uy = Math.sin(outAng);
        const nx = -uy, ny = ux;
        for (let k = -1; k <= 1; k++) {
          const ang = outDeg + k * (24 + rnd() * 14);
          const rad = ((ang - 90) * Math.PI) / 180;
          const dist = (82 + rnd() * 46) * (totalNodes > 200 ? 1.35 : 1.0);
          placeUse(airLayer, (idx + k + 6) % 6, ex + Math.cos(rad) * dist, ey + Math.sin(rad) * dist, ang, sprayScale * (1.06 + rnd() * 0.32), "oak-l-air", 0.52 + rnd() * 0.22);
        }
        // Tuck foreground sunlit sprigs slightly OUT past the organic Y-twig forks so graceful
        // brown branching twigs remain clearly visible weaving into lush green leaves!
        const tipDist = totalNodes > 250 ? 44 : 84;
        placeUse(frontLayer, 1, ex + ux * tipDist + nx * (rnd() - 0.5) * 16, ey + uy * tipDist + ny * (rnd() - 0.5) * 16, outDeg + (rnd() - 0.5) * 20, sprayScale * (1.06 + rnd() * 0.24), sun ? "oak-l-sun-hi" : "oak-l-sun");
        placeUse(frontLayer, 0, ex + ux * (tipDist * 0.62) - nx * 44, ey + uy * (tipDist * 0.62) - ny * 44, outDeg - 40 + (rnd() - 0.5) * 16, sprayScale * (0.94 + rnd() * 0.20), "oak-l-mid");
        placeUse(frontLayer, 5, ex + ux * (tipDist * 0.62) + nx * 44, ey + uy * (tipDist * 0.62) + ny * 44, outDeg + 40 + (rnd() - 0.5) * 16, sprayScale * (0.94 + rnd() * 0.20), sun ? "oak-l-sun-hi" : "oak-l-sun");
        placeUse(deepLayer, 4, ex + ux * 24, ey + uy * 24, outDeg + (rnd() - 0.5) * 32, sprayScale * 1.28, "oak-l-deep2");
      }
    }
  }

  let seq = 0;
  let lastBloomRoot = null;
  let lastBloomIds = new Set();

  function render(group, model, state, options) {
    const { K, narrow = false, printing = false, highlight, selected } = options;
    const { layoutRootId, branchOfPerson, graph } = model;
    const { positions, meta } = layout(model, state, narrow, printing, K);
    const {
      hubId, hubY, trunkForkY, trunkBotHalfW, trunkTopHalfW,
      rootM, hubM, totalNodes, canopy, metrics, curves, daughterMeta,
    } = meta;

    const canBloom = !printing && positions.size - lastBloomIds.size < 70 && lastBloomRoot === layoutRootId && lastBloomIds.size > 0 && positions.size !== lastBloomIds.size;
    const prevIds = lastBloomIds;
    if (!printing) {
      lastBloomRoot = layoutRootId;
      lastBloomIds = new Set(positions.keys());
    }

    const uid = "oak-" + (++seq);
    const origin = positions.get(layoutRootId);

    const art = svg("g", { class: "wood-art", "aria-hidden": "true" });
    const defs = svg("defs", {});
    createOakDefs(defs, uid);
    art.append(defs);

    const foliageAir = svg("g", { class: "wood-foliage wood-foliage-air" });
    const foliageDeep = svg("g", { class: "wood-foliage wood-foliage-deep" });
    const foliageMid = svg("g", { class: "wood-foliage wood-foliage-mid" });
    const foliageFront = svg("g", { class: "wood-foliage wood-foliage-front" });
    const woodSkeleton = svg("g", { class: "wood-skeleton" });
    const daughterTwigs = svg("g", { class: "wood-daughter-twigs" });
    const labelsLayer = svg("g", { class: "wood-tags" });

    const dim = (id) => highlight && id !== layoutRootId && id !== highlight && String(branchOfPerson.get(id)?.founderId) !== highlight;
    const bloomCls = (id) => (canBloom && !prevIds.has(id) ? " wood-bloom" : "");

    const branchEls = [];
    const grainEls = [];
    const tipTwigEls = [];
    const tipTwigHighlights = [];

    for (const [kidId, info] of curves) {
      const { curve, w0, w1, hasMore, theta, outAng } = info;
      const isDim = dim(kidId);
      const grad = Math.cos(theta) < 0 ? `${uid}-limb-l` : `${uid}-limb-r`;
      const pEl = svg("path", {
        class: "wood-branch" + (isDim ? " is-dimmed" : "") + bloomCls(kidId),
        d: taperedCubicPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, 22, 0.24, !hasMore),
        fill: `url(#${grad})`,
      });
      branchEls.push({ el: pEl, w: w0 });

      if (w0 >= 14) {
        const dimCls = isDim ? " is-dimmed" : "";
        const litSide = Math.cos(theta) < 0 ? 0.62 : -0.62;
        grainEls.push(
          svg("path", { class: "wood-bark-furrow" + dimCls, d: barkGrainPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, -litSide, 0.85, kidId + "f", !hasMore), "stroke-width": String(w0 >= 28 ? 2.1 : 1.4) }),
          svg("path", { class: "wood-bark-ridge" + dimCls, d: barkGrainPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, litSide, 0.55, kidId + "r", !hasMore), "stroke-width": String(w0 >= 28 ? 1.5 : 1.0) }),
        );
      }

      // Graceful undulating multi-forked oak twig extensions visible weaving into the sunlit leaf canopy!
      if (!hasMore && totalNodes <= 280) {
        const rndT = randomFor(kidId + ":twig");
        const ux = Math.cos(outAng), uy = Math.sin(outAng);
        const nx = -uy, ny = ux;
        const startX = curve.p3[0] - ux * 6, startY = curve.p3[1] - uy * 6;
        const mainL = 94 + rndT() * 34;
        const curveSign = rndT() > 0.5 ? 1 : -1;
        const c1p = [startX + ux * mainL * 0.36 + nx * curveSign * 16, startY + uy * mainL * 0.36 + ny * curveSign * 16];
        const c2p = [startX + ux * mainL * 0.72 - nx * curveSign * 12, startY + uy * mainL * 0.72 - ny * curveSign * 12];
        const endP = [startX + ux * mainL + nx * curveSign * 8, startY + uy * mainL + ny * curveSign * 8];
        const startTW = Math.max(6.2, w1 * 0.94);
        tipTwigEls.push(svg("path", {
          class: "wood-twigs" + (isDim ? " is-dimmed" : ""),
          d: taperedCubicPath([startX, startY], c1p, c2p, endP, startTW, 1.5, 16, 0.14, false),
          fill: `url(#${grad})`,
        }));
        tipTwigHighlights.push(barkGrainPath([startX, startY], c1p, c2p, endP, startTW, 1.5, 0.28));

        for (const [tFork, angOff, lenMul, wMul] of [[0.18, -0.60, 0.70, 0.62], [0.42, 0.56, 0.64, 0.50], [0.68, -0.46, 0.44, 0.34]]) {
          const bp = cubicPoint([startX, startY], c1p, c2p, endP, tFork);
          const bt = cubicTangent([startX, startY], c1p, c2p, endP, tFork);
          const ba = Math.atan2(bt[1], bt[0]) + angOff + (rndT() - 0.5) * 0.16;
          const sl = mainL * lenMul;
          const snx = -Math.sin(ba), sny = Math.cos(ba);
          const bend = (angOff > 0 ? -1 : 1) * 12;
          const sc1 = [bp[0] + Math.cos(ba) * sl * 0.42 + snx * bend, bp[1] + Math.sin(ba) * sl * 0.42 + sny * bend];
          const sc2 = [bp[0] + Math.cos(ba) * sl * 0.76 - snx * bend * 0.5, bp[1] + Math.sin(ba) * sl * 0.76 - sny * bend * 0.5];
          const se = [bp[0] + Math.cos(ba) * sl, bp[1] + Math.sin(ba) * sl];
          tipTwigEls.push(svg("path", {
            class: "wood-twigs" + (isDim ? " is-dimmed" : ""),
            d: taperedCubicPath(bp, sc1, sc2, se, Math.max(3.4, startTW * wMul), 1.2, 10, 0.16, false),
            fill: `url(#${grad})`,
          }));
        }
      }
    }

    drawTrunk(woodSkeleton, origin.x, origin.y, trunkForkY, trunkBotHalfW, trunkTopHalfW, uid);
    branchEls.sort((a, b) => b.w - a.w);
    const trunkGroup = woodSkeleton.firstChild;
    for (const te of tipTwigEls) woodSkeleton.insertBefore(te, trunkGroup);
    for (const item of branchEls) woodSkeleton.insertBefore(item.el, trunkGroup);
    if (tipTwigHighlights.length) {
      woodSkeleton.append(svg("path", { class: "wood-bark-ridge wood-twig-lit", d: tipTwigHighlights.join("") }));
    }
    for (const ge of grainEls) woodSkeleton.append(ge);

    for (const [id, dm] of daughterMeta) {
      const p = positions.get(id);
      const m = metrics.get(id);
      const side = Math.sign(p.x - dm.ax) || dm.side || 1;
      const ex = p.x - side * (m.w * 0.44);
      const ey = p.y;
      const c1 = [dm.ax + (ex - dm.ax) * 0.42, dm.ay + (ey - dm.ay) * 0.12 - 3];
      const c2 = [dm.ax + (ex - dm.ax) * 0.72, ey + 2];
      const dCls = (dim(id) ? " is-dimmed" : "") + bloomCls(id);
      daughterTwigs.append(
        svg("path", { class: "wood-daughter-twig" + dCls, d: `M${pt(dm.ax, dm.ay)}C${pt(c1[0], c1[1])} ${pt(c2[0], c2[1])} ${pt(ex, ey)}` }),
        svg("circle", { class: "wood-twig-collar" + dCls, cx: r1(dm.ax), cy: r1(dm.ay), r: dm.isTrunk ? 2.6 : 2.1 }),
      );
    }

    buildLayeredFoliage(uid, curves, canopy, totalNodes, randomFor(layoutRootId + ":fol"), foliageAir, foliageDeep, foliageMid, foliageFront);
    art.append(foliageAir, foliageDeep, foliageMid, woodSkeleton, daughterTwigs, foliageFront);

    const rootPerson = graph.byId.get(layoutRootId);
    const rootName = rootPerson ? K.getFullName(rootPerson) : rootM.first;
    const rootG = svg("g", {
      class: "wood-person wood-founder wood-inscribed" + (selected === layoutRootId ? " wood-selected" : ""),
      "data-person-id": layoutRootId,
      "data-depth": 0,
      transform: `translate(${pt(origin.x, origin.y + 4)})`,
      "aria-label": [rootName, tr("generationFmt", 1), tr("patriarch")].filter(Boolean).join(" \u00b7 "),
      role: "group",
    });
    rootG.style.setProperty("--branch", branchOfPerson.get(layoutRootId)?.color || "#5aa069");
    rootG.append(svg("text", {
      class: "wood-trunk-name",
      x: 0, y: 1,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      style: `font-size:${rootM.fs}px`,
    }, rootM.label));
    if (!printing && rootPerson) {
      rootG.setAttribute("tabindex", "0");
    }
    labelsLayer.append(rootG);

    if (hubId && hubM) {
      const hp = graph.byId.get(hubId);
      const hName = hp ? K.getFullName(hp) : hubM.first;
      const dead = hp ? K.isDeceased(hp) : false;
      const hG = svg("g", {
        class: "wood-person wood-inscribed" + (dead ? " deceased" : "") + (dim(hubId) ? " is-dimmed" : "") + (selected === hubId ? " wood-selected" : "") + bloomCls(hubId),
        "data-person-id": hubId,
        "data-depth": 1,
        transform: `translate(${pt(0, hubY)})`,
        "aria-label": [hName, tr("generationFmt", 2), state.count(hubId) && tr("descendants") + " " + state.count(hubId)].filter(Boolean).join(" \u00b7 "),
        role: "group",
      });
      hG.style.setProperty("--branch", branchOfPerson.get(hubId)?.color || "#5aa069");
      const shift = hubM.canFold && !printing ? -(hubM.counterW * 0.5 + 4) : 0;
      hG.append(svg("text", {
        class: "wood-trunk-name", x: r1(shift), y: 1, "text-anchor": "middle", "dominant-baseline": "central",
        style: `font-size:${hubM.fs}px`,
      }, hubM.label));
      if (!printing && hp) {
        hG.setAttribute("tabindex", "0");
      }
      renderFoldPill(hG, shift + hubM.nameW * 0.5 + hubM.gap + hubM.counterW * 0.5, 0, 0, hubM, hName, printing, true);
      labelsLayer.append(hG);
    }

    for (const [kidId, info] of curves) {
      const person = graph.byId.get(kidId);
      const m = metrics.get(kidId);
      const pPos = positions.get(kidId);
      const name = person ? K.getFullName(person) : m.first;
      const dead = person ? K.isDeceased(person) : false;
      const count = state.count(kidId);
      const dates = person && root.FTRadial?.formatDates ? root.FTRadial.formatDates(person, dead) : "";
      const full = [name, dates, tr("generationFmt", (pPos.depth || 1) + 1), count && tr("descendants") + " " + count].filter(Boolean).join(" \u00b7 ");

      const pathId = uid + "-tp-" + kidId.replace(/[^a-zA-Z0-9_-]/g, "_");
      defs.append(svg("path", { id: pathId, d: info.center.d }));

      const g = svg("g", {
        class: "wood-person wood-branch-person wood-inscribed" + (dead ? " deceased" : "") + (dim(kidId) ? " is-dimmed" : "") + (selected === kidId ? " wood-selected" : "") + bloomCls(kidId),
        "data-person-id": kidId,
        "data-depth": pPos.depth || 1,
        "aria-label": full,
        role: "group",
      });
      g.style.setProperty("--branch", branchOfPerson.get(kidId)?.color || "#5aa069");

      const textEl = svg("text", { class: "wood-branch-name", "dominant-baseline": "central", style: `font-size:${m.fs}px` });
      textEl.append(svg("textPath", { href: "#" + pathId, startOffset: r1(info.sName), "text-anchor": "middle" }, m.label));
      g.append(textEl);

      if (!printing && person) {
        g.setAttribute("tabindex", "0");
      }

      if (info.btnPt) {
        let deg = (info.btnPt.ang * 180) / Math.PI;
        if (deg > 90) deg -= 180;
        else if (deg < -90) deg += 180;
        renderFoldPill(g, info.btnPt.x, info.btnPt.y, deg, m, name, printing, false);
      }
      labelsLayer.append(g);
    }

    for (const [id, pPos] of positions) {
      if (!pPos.isDaughter) continue;
      if (pPos.partnerId) {
        const host = positions.get(pPos.partnerId);
        if (host) art.append(svg("path", { class: "wood-union", d: "M" + pt(host.x, host.y) + "H" + r1(pPos.x) }));
      }
      const person = graph.byId.get(id);
      const m = metrics.get(id);
      const tag = daughterTag(person, pPos, m, { ...options, id, color: branchOfPerson.get(id)?.color || "#5aa069" });
      if (dim(id)) tag.classList.add("is-dimmed");
      if (selected === id) tag.classList.add("wood-selected");
      if (canBloom && !prevIds.has(id)) tag.classList.add("wood-bloom");
      labelsLayer.append(tag);
    }

    const focusPositions = new Map(positions);
    for (const [kidId, info] of curves) {
      const p = focusPositions.get(kidId);
      if (p) focusPositions.set(kidId, { ...p, x: info.namePt.x, y: info.namePt.y });
    }

    if (!printing) {
      // Delegate both input paths once per live layer, including nested
      // counters. A discarded layer has no handlers on persistent targets.
      const activate = e => {
        const keyboard = e.type === "keydown";
        if (keyboard && (e.repeat || (e.key !== "Enter" && e.key !== " "))) return;
        const node = e.target.closest(".wood-person");
        if (!node) return;
        e.stopPropagation();
        if (keyboard) e.preventDefault();
        const id = node.dataset.personId;
        if (e.target.closest(".wood-fold")) return options.toggle(id, keyboard);
        const person = graph.byId.get(id);
        if (person) options.select(person, node);
      };
      labelsLayer.addEventListener("click", activate);
      labelsLayer.addEventListener("keydown", activate);
    }
    group.append(art, labelsLayer);
    return focusPositions;
  }

  const api = { createState, layout, render, checkCrossings };
  if (typeof module !== "undefined") module.exports = api;
  else root.FTBotanical = api;
})(globalThis);
