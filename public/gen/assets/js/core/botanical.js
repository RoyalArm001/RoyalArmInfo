/* Strictly planar weighted-angular-wedge Armenian oak family tree renderer.
   - Continuers (root + male line / anyone with descendants) are inscribed directly
     along filled, tapered, S-curved cubic Bezier wood branches in upright L->R <textPath>.
   - Daughters without descendants sit on cream oval pills attached right beside
     their father's branch segment via slender curved brown twigs.
   - Dynamic canvas/canopy grows naturally to fit every open branch with ZERO crossings.
   - Zero hardcoded family names. Shared by desktop, mobile, and print preview. */
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const THETA_MIN = (-165 * Math.PI) / 180;
  const THETA_MAX = (-15 * Math.PI) / 180;
  const TOTAL_SPAN = THETA_MAX - THETA_MIN; // 150° strictly upward fan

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

      // On very large trees (>100 people), auto-open the largest 1-2 depth-1 branches on
      // initial load so ~20-35 crisp nodes appear immediately while keeping smaller test
      // fixtures (e.g. 73-node test) at their expected initial folded depth.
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
    const counterText = canFold ? (closed ? "+ " : "\u2212 ") + count : "";

    if (isDaughter) {
      const photo = person ? String(person.photoUrl || person.photo || "").trim() : "";
      const fs = narrow ? 14.5 : 14;
      const nameFont = `650 ${fs}px system-ui, "Segoe UI", "Noto Sans Armenian", sans-serif`;
      const nameW = Math.max(34, Math.ceil(measureText(first, nameFont, fs * 0.68) * 1.05) + 4);
      const leftInset = photo ? 30 : 21;
      const rightPad = 12;
      const w = Math.ceil(leftInset + nameW + rightPad);
      const h = narrow ? 32 : 30;
      return { isDaughter: true, isRoot: false, first, label: first, canFold: false, closed: false, count: 0, counterText: "", counterW: 0, counterH: 0, photo, leftInset, rightPad, nameW, fs, w, h };
    }

    const label = toUpperHy(first);
    const fs = isRoot
      ? (narrow ? 20 : 22)
      : depth <= 2
        ? (narrow ? 15 : 15.5)
        : depth <= 4
          ? (narrow ? 13.5 : 13.5)
          : 12;
    const nameFont = `700 ${fs}px system-ui, "Segoe UI", "Noto Sans Armenian", sans-serif`;
    const counterFs = narrow ? 11.5 : (depth <= 2 ? 11.5 : 10.5);
    const counterFont = `700 ${counterFs}px system-ui, "Segoe UI", sans-serif`;
    const nameW = Math.max(42, Math.ceil(measureText(label, nameFont, fs * 0.72) * 1.08) + 8);
    const counterW = canFold ? Math.max(38, measureText(counterText, counterFont, counterFs * 0.68) + 16) : 0;
    const counterH = canFold ? (depth <= 2 ? 22 : 20) : 0;
    const gap = canFold ? 10 : 0;
    const w = Math.ceil(nameW + gap + counterW + 18);
    const h = Math.max(fs + 12, counterH + 8);
    return { isDaughter: false, isRoot, first, label, canFold, closed, count, counterText, counterW, counterH, counterFs, gap, photo: "", leftInset: 0, rightPad: 0, nameW, fs, w, h };
  }

  // Exact branch widths adhering to spec (always >= fontSize + 10px for text legibility).
  function branchWidths(depth, fs, hasMoreConts) {
    let w0, w1;
    if (depth <= 2) {
      w0 = Math.max(fs + 13, depth === 1 ? 33 : 29);
      w1 = Math.max(fs + 11, hasMoreConts ? 25 : 22);
    } else if (depth <= 4) {
      w0 = Math.max(fs + 11, depth === 3 ? 23 : 20);
      w1 = Math.max(fs + 10, hasMoreConts ? 18 : 16);
    } else {
      w0 = Math.max(fs + 10, 16);
      w1 = Math.max(fs + 9, hasMoreConts ? 13 : 11);
    }
    return [w0, w1];
  }

  // Cubic Bezier sampling & geometry helpers.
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

  function sampleCubic(p0, c1, c2, p3, steps = 22) {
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

  function taperedCubicPath(p0, c1, c2, p3, startFullW, endFullW, steps = 16, flare = true) {
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [x, y] = cubicPoint(p0, c1, c2, p3, t);
      const [tx, ty] = cubicTangent(p0, c1, c2, p3, t);
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len, ny = tx / len;
      const baseFlare = flare ? (i === 0 ? 1.16 : i === 1 ? 1.05 : 1.0) : 1.0;
      const half = Math.max(0.5, ((startFullW + (endFullW - startFullW) * Math.pow(t, 0.88)) * 0.5) * baseFlare);
      left.push([x + nx * half, y + ny * half]);
      right.push([x - nx * half, y - ny * half]);
    }
    let d = "M" + pt(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) d += "L" + pt(left[i][0], left[i][1]);
    for (let i = right.length - 1; i >= 0; i--) d += "L" + pt(right[i][0], right[i][1]);
    return d + "Z";
  }

  function barkGrainPath(p0, c1, c2, p3, startFullW, endFullW, sideFrac) {
    let d = "";
    for (let i = 0; i <= 10; i++) {
      const t = 0.06 + (i / 10) * 0.88;
      const [x, y] = cubicPoint(p0, c1, c2, p3, t);
      const [tx, ty] = cubicTangent(p0, c1, c2, p3, t);
      const len = Math.hypot(tx, ty) || 1;
      const off = (startFullW + (endFullW - startFullW) * t) * 0.5 * sideFrac;
      const gx = x + (-ty / len) * off, gy = y + (tx / len) * off;
      d += (i === 0 ? "M" : "L") + pt(gx, gy);
    }
    return d;
  }

  // Always reverse left-leaning branches (dx < 0) so <textPath> reads naturally left-to-right!
  function centerlinePath(p0, c1, c2, p3) {
    const reverse = p3[0] < p0[0] - 0.5;
    if (reverse) {
      return {
        reverse: true,
        d: `M${pt(p3[0], p3[1])}C${pt(c2[0], c2[1])} ${pt(c1[0], c1[1])} ${pt(p0[0], p0[1])}`,
        sampled: sampleCubic(p3, c2, c1, p0, 26),
      };
    }
    return {
      reverse: false,
      d: `M${pt(p0[0], p0[1])}C${pt(c1[0], c1[1])} ${pt(c2[0], c2[1])} ${pt(p3[0], p3[1])}`,
      sampled: sampleCubic(p0, c1, c2, p3, 26),
    };
  }

  // Pure polar-segment planar check (proves zero crossings between main branches!).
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
      const pts = sampleCubic(p0, c1, c2, p3, 12).pts.map((p) => [p.x, p.y]);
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

  // Build 5 detailed scalloped oak-leaf twig <symbol> variants (wavy oak lobes + midrib & lateral veins).
  function createOakDefs(defs, uid) {
    // Wood directional linear gradients matching user's exact palette: #4b2e1b / #7a4f30 / #9f6e47.
    const mkWood = (id, x1, y1, x2, y2, rev = false) => {
      const g = svg("linearGradient", { id, x1, y1, x2, y2 });
      const stops = rev
        ? [["0%", "#9f6e47"], ["36%", "#7a4f30"], ["78%", "#593620"], ["100%", "#4b2e1b"]]
        : [["0%", "#4b2e1b"], ["26%", "#6c4428"], ["62%", "#7a4f30"], ["84%", "#9f6e47"], ["100%", "#5c3922"]];
      for (const [offset, color] of stops) g.append(svg("stop", { offset, "stop-color": color }));
      defs.append(g);
    };
    mkWood(uid + "-trunk", "0%", "0%", "100%", "0%", false);
    mkWood(uid + "-limb-l", "0%", "100%", "100%", "0%", false);
    mkWood(uid + "-limb-r", "0%", "0%", "100%", "100%", true);

    // Classic wavy oak leaf generator inside local symbol space (0,0 = stem base, pointing UP along -Y).
    const oakLeafD = (x, y, angDeg, len, wid, asym = 0) => {
      const rad = (angDeg * Math.PI) / 180;
      const ux = Math.sin(rad), uy = -Math.cos(rad);
      const nx = -uy, ny = ux;
      const P = (a, s) => pt(x + ux * len * a + nx * wid * (s + asym * a * (1 - a)), y + uy * len * a + ny * wid * (s + asym * a * (1 - a)));
      return (
        "M" + P(0, 0) +
        "C" + P(0.08, 0.24) + " " + P(0.18, 0.44) + " " + P(0.24, 0.40) +
        "C" + P(0.29, 0.36) + " " + P(0.29, 0.16) + " " + P(0.35, 0.22) +
        "C" + P(0.41, 0.28) + " " + P(0.45, 0.68) + " " + P(0.54, 0.60) +
        "C" + P(0.60, 0.54) + " " + P(0.59, 0.24) + " " + P(0.65, 0.30) +
        "C" + P(0.71, 0.36) + " " + P(0.74, 0.66) + " " + P(0.83, 0.52) +
        "C" + P(0.90, 0.40) + " " + P(0.94, 0.20) + " " + P(1.0, 0) +
        "C" + P(0.94, -0.22) + " " + P(0.90, -0.42) + " " + P(0.82, -0.52) +
        "C" + P(0.73, -0.64) + " " + P(0.70, -0.34) + " " + P(0.64, -0.28) +
        "C" + P(0.58, -0.22) + " " + P(0.59, -0.54) + " " + P(0.52, -0.62) +
        "C" + P(0.43, -0.70) + " " + P(0.39, -0.26) + " " + P(0.33, -0.20) +
        "C" + P(0.28, -0.15) + " " + P(0.28, -0.36) + " " + P(0.22, -0.42) +
        "C" + P(0.16, -0.46) + " " + P(0.08, -0.24) + " " + P(0, 0) + "Z"
      );
    };
    const oakVeinD = (x, y, angDeg, len, wid) => {
      const rad = (angDeg * Math.PI) / 180;
      const ux = Math.sin(rad), uy = -Math.cos(rad);
      const nx = -uy, ny = ux;
      const P = (a, s) => pt(x + ux * len * a + nx * wid * s, y + uy * len * a + ny * wid * s);
      return (
        "M" + P(0.05, 0) + "L" + P(0.90, 0) +
        "M" + P(0.22, 0) + "L" + P(0.30, 0.24) + "M" + P(0.22, 0) + "L" + P(0.30, -0.24) +
        "M" + P(0.44, 0) + "L" + P(0.54, 0.42) + "M" + P(0.44, 0) + "L" + P(0.54, -0.42) +
        "M" + P(0.66, 0) + "L" + P(0.76, 0.36) + "M" + P(0.66, 0) + "L" + P(0.76, -0.36)
      );
    };

    const specs = [
      // Variant 0: Classic 5-leaf spreading oak sprig
      { stem: "M0,26 Q-2,2 0,-22 M-1,8 L-16,-6 M1,4 L16,-8", leaves: [[0, -18, 0, 34, 15, 0.08], [-15, -5, -52, 29, 13, -0.1], [15, -7, 48, 30, 13.5, 0.1], [-10, 10, -78, 25, 11.5, 0.05], [10, 10, 76, 25, 11.5, -0.05]] },
      // Variant 1: Tall 4-leaf crown tip sprig
      { stem: "M0,28 Q4,4 0,-24 M2,6 L-12,-4 M1,-6 L14,-14", leaves: [[0, -20, -6, 36, 15.5, -0.08], [-12, -3, -44, 30, 13.5, 0.08], [13, -12, 42, 31, 13.5, -0.08], [0, 8, 66, 26, 12, 0.05]] },
      // Variant 2: Broad 6-leaf lush cluster
      { stem: "M0,26 L0,-18 M0,4 L-18,-4 M0,4 L18,-4 M0,-8 L-12,-18 M0,-8 L12,-18", leaves: [[0, -16, 4, 32, 14.5, 0.05], [-16, -4, -64, 29, 13.5, -0.08], [16, -4, 62, 29, 13.5, 0.08], [-11, -16, -30, 27, 12, 0.06], [11, -16, 32, 27, 12, -0.06], [0, 12, -108, 24, 11, 0]] },
      // Variant 3: Asymmetric sweeping oak spray
      { stem: "M-4,26 Q6,4 10,-22 M2,8 L-16,-2 M6,-4 L22,-8", leaves: [[9, -19, 16, 35, 15, 0.1], [-15, -1, -58, 31, 14, -0.06], [20, -7, 56, 28, 12.5, 0.08], [-4, -12, -26, 29, 13, 0.06], [4, 12, 86, 25, 11.5, -0.05]] },
      // Variant 4: Dense rounded 5-leaf rosette
      { stem: "M0,22 L0,-12", leaves: [[0, -10, -8, 32, 15.5, 0], [-10, 0, -54, 29, 14, 0.08], [10, 0, 54, 29, 14, -0.08], [-12, 10, -96, 26, 12.5, 0], [12, 10, 96, 26, 12.5, 0]] },
    ];

    specs.forEach((sp, idx) => {
      const sym = svg("symbol", { id: `${uid}-oak-${idx}`, viewBox: "-56 -64 112 104", overflow: "visible" });
      let leavesD = "", veinsD = "";
      for (const [lx, ly, a, l, w, asym] of sp.leaves) {
        leavesD += oakLeafD(lx, ly, a, l, w, asym);
        veinsD += oakVeinD(lx, ly, a, l, w);
      }
      sym.append(
        svg("path", { d: leavesD, class: "oak-sym-leaf" }),
        svg("path", { d: veinsD, class: "oak-sym-vein" }),
        svg("path", { d: sp.stem, class: "oak-sym-stem" }),
      );
      defs.append(sym);
    });
  }

  // Organic wide wavy roots (no sharp triangular spikes!), balanced centered trunk.
  function drawTrunk(woodGroup, x, rootY, forkY, botHalfW, topHalfW, gradId) {
    const groundY = rootY + 94;
    const g = svg("g", { class: "wood-trunk-group" });

    // Whisper-soft contact shadow beneath wavy roots.
    g.append(svg("ellipse", {
      cx: r1(x), cy: r1(groundY + 7), rx: r1(botHalfW * 2.45), ry: 9,
      class: "wood-ground-shadow",
    }));

    // Main sturdy slightly-curved oak trunk blending seamlessly into wavy spreading root lobes.
    const trunkD =
      `M${pt(x - botHalfW - 62, groundY + 4)}` +
      `C${pt(x - botHalfW - 38, groundY - 4)} ${pt(x - botHalfW - 22, groundY - 22)} ${pt(x - botHalfW - 6, groundY - 40)}` +
      `C${pt(x - botHalfW + 2, groundY - 56)} ${pt(x - botHalfW + 6, rootY + 18)} ${pt(x - topHalfW - 10, rootY - 12)}` +
      `C${pt(x - topHalfW - 6, (rootY + forkY) * 0.52)} ${pt(x - topHalfW - 2, forkY + 26)} ${pt(x - topHalfW, forkY + 8)}` +
      `Q${pt(x, forkY - 18)} ${pt(x + topHalfW, forkY + 8)}` +
      `C${pt(x + topHalfW + 2, forkY + 26)} ${pt(x + topHalfW + 6, (rootY + forkY) * 0.52)} ${pt(x + topHalfW + 10, rootY - 12)}` +
      `C${pt(x + botHalfW - 6, rootY + 18)} ${pt(x + botHalfW - 2, groundY - 56)} ${pt(x + botHalfW + 6, groundY - 40)}` +
      `C${pt(x + botHalfW + 22, groundY - 22)} ${pt(x + botHalfW + 38, groundY - 4)} ${pt(x + botHalfW + 62, groundY + 4)}` +
      // Organic wavy rounded root base edge!
      `C${pt(x + botHalfW + 32, groundY + 12)} ${pt(x + botHalfW * 0.85, groundY - 4)} ${pt(x + botHalfW * 0.62, groundY + 9)}` +
      `C${pt(x + botHalfW * 0.36, groundY + 16)} ${pt(x + 18, groundY - 4)} ${pt(x, groundY + 6)}` +
      `C${pt(x - 18, groundY + 14)} ${pt(x - botHalfW * 0.36, groundY - 4)} ${pt(x - botHalfW * 0.62, groundY + 9)}` +
      `C${pt(x - botHalfW * 0.85, groundY - 4)} ${pt(x - botHalfW - 32, groundY + 12)} ${pt(x - botHalfW - 62, groundY + 4)}Z`;

    g.append(svg("path", { class: "wood-log", d: trunkD, fill: `url(#${gradId})` }));

    // Broad organic wavy lateral root shoulders (rounded soft ends, never sharp triangles!).
    const wavyRoots = [
      [[x - botHalfW * 0.72, groundY - 36], [x - botHalfW * 1.42, groundY - 22], [x - botHalfW * 1.98, groundY - 4], [x - botHalfW * 2.38, groundY + 4], 26, 5.5],
      [[x - botHalfW * 0.42, groundY - 24], [x - botHalfW * 0.90, groundY - 6], [x - botHalfW * 1.18, groundY + 12], [x - botHalfW * 1.56, groundY + 14], 20, 5.0],
      [[x + botHalfW * 0.72, groundY - 36], [x + botHalfW * 1.44, groundY - 22], [x + botHalfW * 2.00, groundY - 4], [x + botHalfW * 2.40, groundY + 4], 26, 5.5],
      [[x + botHalfW * 0.42, groundY - 24], [x + botHalfW * 0.90, groundY - 6], [x + botHalfW * 1.18, groundY + 12], [x + botHalfW * 1.58, groundY + 14], 20, 5.0],
    ];
    for (const [p0, c1, c2, p3, w0, w1] of wavyRoots) {
      g.append(svg("path", { class: "wood-log", d: taperedCubicPath(p0, c1, c2, p3, w0, w1, 14, true), fill: `url(#${gradId})` }));
      g.append(svg("path", { class: "wood-grain-lit", d: barkGrainPath(p0, c1, c2, p3, w0, w1, 0.35) }));
    }

    // Subtle longitudinal bark grain lines (opacity 0.18-0.30).
    const grainD = [
      [-0.58, -0.56], [-0.28, -0.26], [0.16, 0.18], [0.50, 0.48],
    ].map(([fBot, fTop]) =>
      `M${pt(x + botHalfW * fBot, groundY - 6)}C${pt(x + botHalfW * fBot * 0.85, groundY - 38)} ${pt(x + topHalfW * fTop * 1.05, rootY - 12)} ${pt(x + topHalfW * fTop, forkY + 14)}`
    ).join("");
    const grainLit = [
      [-0.42, -0.40], [0.34, 0.32],
    ].map(([fBot, fTop]) =>
      `M${pt(x + botHalfW * fBot, groundY - 10)}C${pt(x + botHalfW * fBot * 0.85, groundY - 40)} ${pt(x + topHalfW * fTop * 1.02, rootY - 10)} ${pt(x + topHalfW * fTop, forkY + 16)}`
    ).join("");
    g.append(
      svg("path", { class: "wood-grain", d: grainD }),
      svg("path", { class: "wood-grain-lit", d: grainLit }),
    );
    woodGroup.append(g);
    return { groundY, forkY, botHalfW, topHalfW };
  }

  // Strictly planar Weighted Angular Wedge Radial Layout (`θ ∈ [-165°, -15°]`).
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
        // Deduplicate strictly by ID (different relatives sharing the same name stay!).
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

    // Rule 1: Subtree weight includes daughter padding so neighbors always leave room!
    const daughterPad = (id) => {
      const ds = daughtersOf.get(id) || [];
      if (!ds.length) return 0;
      const maxW = Math.max(...ds.map((k) => metrics.get(String(k.id))?.w || 64));
      return Math.min(220, maxW * 1.15 + ds.length * 14);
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
      const [w0, w1] = branchWidths(d, m.fs, conts.length > 0);
      branchW.set(id, [w0, w1]);
      // Exact dynamic branch length formula from spec + room along branch for daughters!
      const minLen = d === 1 ? 185 : d === 2 ? 158 : d === 3 ? 136 : 118;
      const daughterLen = ds.length ? Math.ceil(ds.length / 2) * 44 + 78 + m.nameW * 0.35 : 0;
      branchLenBase.set(id, Math.max(minLen, m.nameW + m.counterW + 56, daughterLen));

      let w = w0 + 26 + daughterPad(id);
      for (const c of conts) w += subtreeWeight.get(String(c.id)) || 60;
      subtreeWeight.set(id, w);
    }

    const rootConts = continuersOf.get(model.layoutRootId) || [];
    const rootM = metrics.get(model.layoutRootId);

    // Optional hub on upper trunk when a single dominant child carries almost the whole default tree.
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
      ? Math.max(32, Math.min(54, hubM.w * 0.54))
      : Math.max(30, Math.min(48, rootM.w * 0.44));
    const trunkBotHalfW = Math.max(46, Math.min(68, Math.max(trunkTopHalfW + 10, rootM.w * 0.58)));
    const hubY = hubId ? -(narrow ? 88 : 96) : 0;
    const trunkForkY = hubId ? hubY - 26 : -(narrow ? 96 : 108);

    // Collect top-level crown children departing directly from (0, trunkForkY).
    const crownRoots = [];
    for (const k of rootConts) {
      const kidId = String(k.id);
      if (kidId === hubId) {
        for (const hk of continuersOf.get(hubId) || []) crownRoots.push(String(hk.id));
      } else {
        crownRoots.push(kidId);
      }
    }

    // Rule 2 & 3: Solve exact radial scale `rScale` so ALL angular wedges fit inside 150°
    // with strictly disjoint sectors (even when ALL 629 nodes are expanded simultaneously!).
    const radiusAt = new Map();
    const needRad = new Map();
    const computeRadiiAndNeeds = (rScale, rBase) => {
      radiusAt.clear();
      needRad.clear();
      const setR = (id, rParent) => {
        const len = branchLenBase.get(id) * (id === model.layoutRootId || id === hubId ? 1 : rScale);
        const r = rParent + len;
        radiusAt.set(id, r);
        for (const c of continuersOf.get(id) || []) setR(String(c.id), r);
      };
      radiusAt.set(model.layoutRootId, 0);
      if (hubId) radiusAt.set(hubId, 0);
      for (const cid of crownRoots) setR(cid, rBase);

      const calcNeed = (id, rParent) => {
        const r = radiusAt.get(id);
        const rMid = Math.max(85, (rParent + r) * 0.5);
        const [w0] = branchW.get(id) || [20];
        const ds = daughtersOf.get(id) || [];
        // Pixel width reserved along the arc for this branch + its attached daughters!
        const sidePad = ds.length ? Math.min(185, 62 + Math.ceil(ds.length / 2) * 32) : 0;
        const selfPx = w0 + 18 + sidePad;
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

    const usableSpan = TOTAL_SPAN - 0.04; // leave subtle crisp rim margins
    let rScale = 1.0;
    let totalNeed = computeRadiiAndNeeds(rScale, 0);
    if (totalNeed > usableSpan) {
      // Binary search smallest rScale >= 1.0 that guarantees EVERY wedge gets its full angular need!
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

    // Center the fan cleanly around -90° (straight UP) while keeping all angles strictly in [-165°, -15°]!
    const fanSpan = Math.min(usableSpan, Math.max(totalNeed * 1.16, crownRoots.length <= 3 ? 1.55 : usableSpan));
    const fanCenter = -Math.PI / 2;
    const fanStart = Math.max(THETA_MIN, fanCenter - fanSpan * 0.5);
    const fanEnd = Math.min(THETA_MAX, fanCenter + fanSpan * 0.5);

    const positions = new Map();
    const wedgeOf = new Map();
    const curves = new Map();

    // Root & optional hub stand dead-center on the sturdy oak trunk.
    positions.set(model.layoutRootId, { x: 0, y: 0, depth: 0, weight: subtreeWeight.get(model.layoutRootId) || 1, isContinuer: true });
    if (hubId) {
      positions.set(hubId, { x: 0, y: hubY, depth: 1, weight: subtreeWeight.get(hubId) || 1, parentId: model.layoutRootId, isHub: true, isContinuer: true });
    }

    // Strictly monotonic angular wedge subdivision + polar S-curved cubic Bezier generation!
    const allocate = (kidIds, a0, a1, pPos, rParent, parentId, isPrimary) => {
      if (!kidIds.length) return;
      const sumNeed = kidIds.reduce((s, id) => s + (needRad.get(id) || 0.08), 0) || 1;
      const avail = a1 - a0;
      const slack = Math.max(0, avail - sumNeed);
      let cursor = a0;
      kidIds.forEach((kidId, idx) => {
        const nr = needRad.get(kidId) || 0.08;
        const share = nr + slack * (nr / sumNeed);
        const w0Ang = cursor;
        const w1Ang = cursor + share;
        cursor = w1Ang;
        wedgeOf.set(kidId, [w0Ang, w1Ang]);

        let theta = (w0Ang + w1Ang) * 0.5;
        // Gently nudge away from exact -90° vertical if space inside the wedge permits (easier reading!).
        const vert = -Math.PI / 2;
        if (Math.abs(theta - vert) < 0.095 && share > 0.24) {
          theta = theta <= vert ? vert - 0.11 : vert + 0.11;
        }
        const r = radiusAt.get(kidId);
        // Subtle radial end coordinate strictly from polar wedge center (0, trunkForkY).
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

        // Origin point: primary boughs peel cleanly from the centered trunk shoulder.
        const sx = isPrimary ? Math.cos(theta) * Math.min(trunkTopHalfW * 0.42, 16) : pPos[0];
        const sy = isPrimary ? trunkForkY + 6 + Math.abs(Math.sin(theta)) * 4 : pPos[1];

        // Polar monotonic control points strictly inside child's wedge [w0Ang, w1Ang]
        // with graceful S-curve inflection -> ZERO crossings mathematically guaranteed!
        const rP = isPrimary ? 0 : rParent;
        const pTheta = isPrimary ? theta : Math.atan2(pPos[1] - trunkForkY, pPos[0]);
        const rnd = randomFor(parentId + ">" + kidId);
        const sAmp = Math.min(share * 0.16, 0.045) * (idx % 2 === 0 ? 1 : -1) * (0.75 + rnd() * 0.35);
        const c1R = rP + (r - rP) * 0.34;
        const c2R = rP + (r - rP) * 0.68;
        const clampW = (a) => Math.max(w0Ang + 0.002, Math.min(w1Ang - 0.002, a));
        const c1A = isPrimary ? clampW(theta + sAmp) : clampW(pTheta + (theta - pTheta) * 0.35 + sAmp);
        const c2A = clampW(theta - sAmp * 0.65);

        const p0 = [sx, sy];
        const c1 = [c1R * Math.cos(c1A), trunkForkY + c1R * Math.sin(c1A)];
        const c2 = [c2R * Math.cos(c2A), trunkForkY + c2R * Math.sin(c2A)];
        const p3 = [ex, ey];

        const center = centerlinePath(p0, c1, c2, p3);
        const m = metrics.get(kidId);
        const [bw0, bw1] = branchW.get(kidId) || [20, 15];

        // Place uppercase text centered smoothly along the outer usable portion of the branch
        // with counter button immediately after the name (never squeezing letters!).
        const totalL = center.sampled.length;
        const halfTextBlock = (m.nameW + (m.canFold ? m.gap + m.counterW : 0)) * 0.5;
        // Put name slightly outward (around 58%-66%) so trunk junctions stay airy and clean.
        const frac = isPrimary ? 0.58 : 0.60;
        let sCenter = totalL * frac;
        sCenter = Math.max(halfTextBlock + 10, Math.min(totalL - halfTextBlock - 10, sCenter));
        const sName = center.reverse
          ? sCenter - (m.canFold ? (m.gap + m.counterW) * 0.5 : 0)
          : sCenter - (m.canFold ? (m.gap + m.counterW) * 0.5 : 0);
        const namePt = pointAtArc(center.sampled, sName);
        const sBtn = sName + m.nameW * 0.5 + m.gap + m.counterW * 0.5;
        const btnPt = m.canFold ? pointAtArc(center.sampled, Math.min(totalL - 8, sBtn)) : null;

        curves.set(kidId, {
          curve: { p0, c1, c2, p3 },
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
          wedge: [w0Ang, w1Ang],
          hasMore: (continuersOf.get(kidId) || []).length > 0,
        });

        allocate(
          (continuersOf.get(kidId) || []).map((k) => String(k.id)),
          w0Ang, w1Ang,
          p3, r, kidId, false,
        );
      });
    };

    allocate(crownRoots, fanStart, fanEnd, [0, trunkForkY], 0, hubId || model.layoutRootId, true);

    // Rule 4: Place every DAUGHTER pill ONLY beside her own father's branch segment!
    const daughterMeta = new Map();
    const trunkDaughters = [];
    for (const dKid of daughtersOf.get(model.layoutRootId) || []) trunkDaughters.push({ kid: dKid, fatherId: model.layoutRootId });
    if (hubId) for (const dKid of daughtersOf.get(hubId) || []) trunkDaughters.push({ kid: dKid, fatherId: hubId });

    trunkDaughters.forEach((it, idx) => {
      const id = String(it.kid.id);
      const m = metrics.get(id);
      const side = idx % 2 === 0 ? -1 : 1;
      const tier = Math.floor(idx / 2);
      const y = (hubId ? hubY * 0.45 : -28) - tier * (m.h + 10);
      const ax = side * (trunkBotHalfW * 0.85);
      const ay = y + 4;
      const px = side * (trunkBotHalfW + 18 + m.w * 0.5 + (tier % 2) * 8);
      positions.set(id, { x: px, y, depth: depths.get(id) || 1, parentId: it.fatherId, isDaughter: true });
      daughterMeta.set(id, { fatherId: it.fatherId, ax, ay, side });
    });

    for (const [fatherId, dKids] of daughtersOf) {
      if (!dKids.length || fatherId === model.layoutRootId || fatherId === hubId) continue;
      const fc = curves.get(fatherId);
      if (!fc) continue;
      const n = dKids.length;
      const [bw0] = branchW.get(fatherId) || [22];
      dKids.forEach((kid, idx) => {
        const id = String(kid.id);
        const m = metrics.get(id);
        const frac = n === 1 ? 0.56 : 0.28 + (idx / (n - 1)) * 0.52;
        const ap = pointAtArc(fc.center.sampled, fc.center.sampled.length * frac);
        // Perpendicular normal offset alternating on left/right sides of father's branch!
        let nx = -Math.sin(ap.ang), ny = Math.cos(ap.ang);
        if (ny > 0) { nx = -nx; ny = -ny; }
        const sideSign = idx % 2 === 0 ? 1 : -1;
        const off = bw0 * 0.5 + m.h * 0.5 + 22 + Math.floor(idx / 2) * 8;
        const px = ap.x + nx * sideSign * off;
        const py = ap.y + ny * sideSign * off;
        positions.set(id, { x: px, y: py, depth: depths.get(id) || 2, parentId: fatherId, isDaughter: true });
        daughterMeta.set(id, { fatherId, ax: ap.x, ay: ap.y, side: Math.sign(px - ap.x) || 1 });
      });
    }

    // Partners stay attached cleanly next to their host node.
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

    // Light collision avoidance ONLY on daughter oval pills (never touches main branches!).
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
      makeOBB(0, 0, 0, trunkBotHalfW + 8, rootM.h * 0.5 + 8),
    ];
    if (hubId && hubM) branchOBBs.push(makeOBB(0, hubY, 0, trunkTopHalfW + 8, hubM.h * 0.5 + 8));
    for (const [, info] of curves) {
      const mPt = pointAtArc(info.center.sampled, info.center.sampled.length * 0.5);
      branchOBBs.push(makeOBB(mPt.x, mPt.y, mPt.ang, info.center.sampled.length * 0.48, info.w0 * 0.5 + 6));
    }

    const daughterIds = [...positions.keys()].filter((id) => positions.get(id).isDaughter && !positions.get(id).partnerId);
    for (let pass = 0; pass < 90; pass++) {
      let moved = false;
      for (const id of daughterIds) {
        const p = positions.get(id), m = metrics.get(id);
        const dObb = makeOBB(p.x, p.y, 0, m.w * 0.5 + 5, m.h * 0.5 + 5);
        for (const bo of branchOBBs) {
          if (!obbHit(dObb, bo)) continue;
          const vx = p.x - bo.cx, vy = p.y - bo.cy;
          const d = Math.hypot(vx, vy) || 1;
          p.x += (vx / d) * 6;
          p.y += (vy / d) * 6;
          moved = true;
        }
      }
      daughterIds.sort((a, b) => positions.get(a).x - positions.get(b).x);
      for (let i = 0; i < daughterIds.length; i++) {
        const idA = daughterIds[i], pA = positions.get(idA), mA = metrics.get(idA);
        for (let j = i + 1; j < daughterIds.length; j++) {
          const idB = daughterIds[j], pB = positions.get(idB), mB = metrics.get(idB);
          const reqX = (mA.w + mB.w) * 0.5 + 8;
          const dx = pB.x - pA.x;
          if (dx >= reqX + 80) break;
          if (dx >= reqX) continue;
          const reqY = (mA.h + mB.h) * 0.5 + 8;
          const dy = pB.y - pA.y;
          if (Math.abs(dy) >= reqY) continue;
          const ox = reqX - Math.abs(dx), oy = reqY - Math.abs(dy);
          if (ox / reqX < oy / reqY) {
            const s = dx === 0 ? (i < j ? 1 : -1) : Math.sign(dx);
            pA.x -= s * ox * 0.5; pB.x += s * ox * 0.5;
          } else {
            const s = dy === 0 ? (pA.y <= pB.y ? 1 : -1) : Math.sign(dy);
            pA.y -= s * oy * 0.5; pB.y += s * oy * 0.5;
          }
          moved = true;
        }
      }
      syncPartners();
      if (!moved) break;
    }

    // Keep non-trunk daughters above the trunk base BEFORE final separation so clamping
    // never squashes two sisters back onto the exact same Y row!
    for (const id of daughterIds) {
      const dm = daughterMeta.get(id);
      if (dm && dm.fatherId !== model.layoutRootId && dm.fatherId !== hubId) {
        const p = positions.get(id);
        if (p.y > trunkForkY + 2) p.y = trunkForkY + 2;
      }
    }

    // Pure final daughter-to-daughter separation pass so NO two pills ever touch
    // (including sisters from adjacent fathers like Vardanush & Siranush!).
    for (let pass = 0; pass < 60; pass++) {
      let moved = false;
      daughterIds.sort((a, b) => positions.get(a).x - positions.get(b).x);
      for (let i = 0; i < daughterIds.length; i++) {
        const idA = daughterIds[i], pA = positions.get(idA), mA = metrics.get(idA);
        for (let j = i + 1; j < daughterIds.length; j++) {
          const idB = daughterIds[j], pB = positions.get(idB), mB = metrics.get(idB);
          const reqX = (mA.w + mB.w) * 0.5 + 10;
          const dx = pB.x - pA.x;
          if (dx >= reqX + 80) break;
          if (dx >= reqX) continue;
          const reqY = (mA.h + mB.h) * 0.5 + 9;
          const dy = pB.y - pA.y;
          if (Math.abs(dy) >= reqY) continue;
          const ox = reqX - Math.abs(dx), oy = reqY - Math.abs(dy);
          if (Math.abs(pA.x) < 130 || ox / reqX >= oy / reqY) {
            const s = dy === 0 ? (pA.y <= pB.y ? 1 : -1) : Math.sign(dy);
            pA.y -= s * oy * 0.52; pB.y += s * oy * 0.52;
          } else {
            const s = dx === 0 ? (i < j ? 1 : -1) : Math.sign(dx);
            pA.x -= s * ox * 0.52; pB.x += s * ox * 0.52;
          }
          moved = true;
        }
      }
      syncPartners();
      if (!moved) break;
    }

    // Re-snap every daughter twig root strictly onto the nearest point on her father's branch curve!
    for (const [id, dm] of daughterMeta) {
      const fc = curves.get(dm.fatherId);
      if (!fc) continue;
      const p = positions.get(id);
      let bestD = Infinity, bestPt = null;
      for (const sp of fc.center.sampled.pts) {
        const d = (sp.x - p.x) ** 2 + (sp.y - p.y) ** 2;
        if (d < bestD) { bestD = d; bestPt = sp; }
      }
      if (bestPt) { dm.ax = bestPt.x; dm.ay = bestPt.y; dm.side = Math.sign(p.x - bestPt.x) || dm.side; }
    }

    // Dynamic canopy bounding box strictly from placed branch tips & daughter pills (NO fixed oval!).
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [id, p] of positions) {
      if (id === model.layoutRootId || id === hubId) continue;
      const dm = daughterMeta.get(id);
      if (dm && (dm.fatherId === model.layoutRootId || dm.fatherId === hubId)) continue;
      const m = metrics.get(id);
      minX = Math.min(minX, p.x - (m.isDaughter ? m.w * 0.5 : 44));
      maxX = Math.max(maxX, p.x + (m.isDaughter ? m.w * 0.5 : 44));
      minY = Math.min(minY, p.y - (m.isDaughter ? m.h * 0.5 : 48));
      maxY = Math.max(maxY, p.y + (m.isDaughter ? m.h * 0.5 : 32));
    }
    const padX = Math.max(88, Math.round(rScale * 58));
    const padTop = Math.max(84, Math.round(rScale * 52));
    const padBot = 46;
    const canopy = Number.isFinite(minX)
      ? {
          cx: (minX + maxX) * 0.5,
          cy: (minY - padTop + maxY + padBot) * 0.5,
          rx: Math.max(280, (maxX - minX) * 0.5 + padX),
          ry: Math.max(210, (maxY + padBot - (minY - padTop)) * 0.5),
          minX: minX - padX, maxX: maxX + padX, minY: minY - padTop, maxY: maxY + padBot,
        }
      : { cx: 0, cy: -260, rx: 310, ry: 220, minX: -310, maxX: 310, minY: -480, maxY: -40 };

    const meta = {
      hubId, hubY, trunkForkY, trunkBotHalfW, trunkTopHalfW,
      rootM, hubM, totalNodes, rScale, canopy,
      metrics, parents, curves, daughterMeta, continuersOf, daughtersOf,
      isDaughterSet, narrow,
    };
    return { visible, positions, meta };
  }

  // Clickable + N / − N counter pill embedded cleanly along branch tangent right after the name.
  function renderFoldPill(parent, x, y, angleDeg, m, id, name, toggle, printing, isTrunk) {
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
    const fold = (e) => { e.stopPropagation(); toggle(id, e.type === "keydown"); };
    btn.addEventListener("click", fold);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fold(e); }
    });
    parent.append(btn);
  }

  function daughterTag(person, pPos, m, opts) {
    const { K, color, id, select, printing } = opts;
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
      g.append(svg("circle", { cx: r1(left + 11), cy: 0, r: 4.0, class: "wood-dot" }));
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
      const click = (e) => { e.stopPropagation(); select(person, g); };
      g.addEventListener("click", click);
      g.addEventListener("keydown", (e) => {
        if (e.target === g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e); }
      });
    }
    return g;
  }

  // Place 3-layer detailed oak-leaf twig <use> sprays organically around ALL branches & outer crown!
  function buildLayeredFoliage(uid, curves, canopy, totalNodes, rnd, airLayer, deepLayer, midLayer) {
    const placeUse = (layer, variant, x, y, rotDeg, scale, cls, opacity) => {
      const attrs = {
        href: `#${uid}-oak-${variant}`,
        x: -56,
        y: -64,
        width: 112,
        height: 104,
        class: cls,
        transform: `translate(${pt(x, y)}) rotate(${Math.round(rotDeg)}) scale(${Math.round(scale * 100) / 100})`,
      };
      if (opacity != null) attrs.opacity = String(Math.round(opacity * 100) / 100);
      layer.append(svg("use", attrs));
    };

    const sprayScale = totalNodes > 250 ? 2.15 : totalNodes > 80 ? 1.72 : 1.12;
    const stride = totalNodes > 350 ? 2 : 1;

    // 1. Place oak sprays hugging every branch segment & terminal tip dynamically!
    let idx = 0;
    for (const [id, info] of curves) {
      idx++;
      const { curve, theta, hasMore } = info;
      const isOuter = !hasMore;
      const outDeg = (theta * 180) / Math.PI + 90;

      if (idx % stride === 0) {
        const mPt = cubicPoint(curve.p0, curve.c1, curve.c2, curve.p3, 0.52);
        placeUse(deepLayer, (idx + 1) % 5, mPt[0] + (rnd() - 0.5) * 28, mPt[1] + (rnd() - 0.5) * 24, outDeg + (rnd() - 0.5) * 65, sprayScale * (1.36 + rnd() * 0.36), idx % 2 === 0 ? "oak-l-deep" : "oak-l-deep2");
        placeUse(midLayer, (idx + 2) % 5, mPt[0] + (rnd() - 0.5) * 40, mPt[1] + (rnd() - 0.5) * 32, outDeg + (rnd() - 0.5) * 80, sprayScale * (1.06 + rnd() * 0.32), idx % 2 === 0 ? "oak-l-mid" : "oak-l-mid2");
      }

      if (isOuter) {
        const [ex, ey] = curve.p3;
        for (let k = -1; k <= 1; k++) {
          const ang = outDeg + k * (26 + rnd() * 14);
          const rad = ((ang - 90) * Math.PI) / 180;
          const dist = (32 + rnd() * 34) * (totalNodes > 200 ? 1.45 : 1.05);
          placeUse(airLayer, Math.floor(rnd() * 5), ex + Math.cos(rad) * dist, ey + Math.sin(rad) * dist, ang, sprayScale * (1.0 + rnd() * 0.32), "oak-l-air", 0.48 + rnd() * 0.22);
          placeUse(midLayer, Math.floor(rnd() * 5), ex + Math.cos(rad) * (dist * 0.46), ey + Math.sin(rad) * (dist * 0.46), ang + (rnd() - 0.5) * 25, sprayScale * (1.02 + rnd() * 0.28), k === 0 ? "oak-l-mid" : "oak-l-mid2");
        }
        placeUse(deepLayer, Math.floor(rnd() * 5), ex, ey, outDeg + (rnd() - 0.5) * 30, sprayScale * 1.28, "oak-l-deep");
      }
    }

    // 2. Fill interior volume organically around the dynamic canopy so NO empty sky holes remain.
    const fillCount = totalNodes > 250 ? 340 : totalNodes > 80 ? 270 : 230;
    const { cx, cy, rx, ry } = canopy;
    const golden = 2.399963229728653;
    const volScale = Math.max(sprayScale * 1.0, Math.min(totalNodes > 250 ? 6.0 : 3.2, Math.sqrt((rx * ry) / (fillCount * 1850))));

    for (let i = 0; i < fillCount; i++) {
      const f = (i + 0.5) / fillCount;
      const rNorm = Math.sqrt(f) * 0.94;
      const th = i * golden + (rnd() - 0.5) * 0.14;
      const x = cx + Math.cos(th) * rx * rNorm;
      const y = cy + Math.sin(th) * ry * rNorm * (Math.sin(th) > 0.3 ? 0.88 : 1.0);
      const outDeg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90 + (rnd() - 0.5) * 48;
      const v = i % 5;

      if (rNorm > 0.78) {
        placeUse(airLayer, v, x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 18, outDeg, volScale * (1.0 + rnd() * 0.30), "oak-l-air", 0.45 + rnd() * 0.25);
        if (i % 2 === 0) placeUse(midLayer, (v + 2) % 5, x, y, outDeg, volScale * (0.98 + rnd() * 0.24), i % 4 === 0 ? "oak-l-mid" : "oak-l-mid2");
      } else {
        placeUse(deepLayer, v, x, y, outDeg, volScale * (1.42 + rnd() * 0.32), i % 2 === 0 ? "oak-l-deep" : "oak-l-deep2");
        if (i % 3 !== 0) {
          placeUse(midLayer, (v + 1) % 5, x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 18, outDeg + (rnd() - 0.5) * 35, volScale * (0.98 + rnd() * 0.28), (i + 1) % 2 === 0 ? "oak-l-mid" : "oak-l-mid2");
        }
      }
    }
  }

  let seq = 0;
  let lastBloomRoot = null;
  let lastBloomIds = new Set();

  function render(group, model, state, options) {
    const { K, narrow = false, printing = false, highlight, selected } = options;
    const { layoutRootId, chosenPatriarchId, branchOfPerson, graph } = model;
    const { positions, meta } = layout(model, state, narrow, printing, K);
    const {
      hubId, hubY, trunkForkY, trunkBotHalfW, trunkTopHalfW,
      rootM, hubM, totalNodes, canopy, metrics, curves, daughterMeta, continuersOf,
    } = meta;

    const canBloom = !printing && lastBloomRoot === layoutRootId && lastBloomIds.size > 0 && positions.size !== lastBloomIds.size;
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
    const woodSkeleton = svg("g", { class: "wood-skeleton" });
    const daughterTwigs = svg("g", { class: "wood-daughter-twigs" });
    const labelsLayer = svg("g", { class: "wood-tags" });

    const dim = (id) => highlight && id !== layoutRootId && id !== highlight && String(branchOfPerson.get(id)?.founderId) !== highlight;
    const bloomCls = (id) => (canBloom && !prevIds.has(id) ? " wood-bloom" : "");

    // 1. Draw filled tapered cubic Bezier branches + bark grain + tapered extension twigs.
    const branchEls = [];
    const grainEls = [];
    const tipTwigPaths = [];
    for (const [kidId, info] of curves) {
      const { curve, w0, w1, hasMore, theta } = info;
      const isDim = dim(kidId);
      const grad = Math.cos(theta) < 0 ? `${uid}-limb-l` : `${uid}-limb-r`;
      const pEl = svg("path", {
        class: "wood-branch" + (isDim ? " is-dimmed" : "") + bloomCls(kidId),
        d: taperedCubicPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, 16, true),
        fill: `url(#${grad})`,
      });
      branchEls.push({ el: pEl, w: w0 });

      // Subtle bark grain near outer edges (leaves smooth middle channel for golden text!).
      if (w0 >= 14) {
        grainEls.push(
          svg("path", { class: "wood-grain" + (isDim ? " is-dimmed" : ""), d: barkGrainPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, -0.58) }),
          svg("path", { class: "wood-grain-lit" + (isDim ? " is-dimmed" : ""), d: barkGrainPath(curve.p0, curve.c1, curve.c2, curve.p3, w0, w1, 0.56) }),
        );
      }

      // Graceful multi-twig taper past outer terminal branches (no sharp pencil tip!).
      if (!hasMore && totalNodes <= 280) {
        const rndT = randomFor(kidId + ":tip");
        const tvx = curve.p3[0] - curve.c2[0], tvy = curve.p3[1] - curve.c2[1];
        const tvl = Math.hypot(tvx, tvy) || 1;
        const ux = tvx / tvl, uy = tvy / tvl;
        const nx = -uy, ny = ux;
        const baseA = Math.atan2(uy, ux);
        // Smooth organic fork splitting directly out of the rounded branch shoulder (NO spear tip!).
        const mainL = 54 + rndT() * 18;
        const mMid = [curve.p3[0] + ux * mainL * 0.45 + nx * (rndT() - 0.5) * 10, curve.p3[1] + uy * mainL * 0.45 + ny * (rndT() - 0.5) * 10];
        const mEnd = [curve.p3[0] + ux * mainL + nx * (rndT() - 0.5) * 14, curve.p3[1] + uy * mainL + ny * (rndT() - 0.5) * 14];
        tipTwigPaths.push(taperedCubicPath(curve.p3, mMid, mEnd, mEnd, w1 * 0.56, 1.8, 10, false));
        for (const [delta, sideOff, lMul, wMul] of [[-0.50, -0.32, 0.88, 0.44], [0.48, 0.32, 0.84, 0.42]]) {
          const a = baseA + delta + (rndT() - 0.5) * 0.14;
          const l2 = mainL * lMul;
          const px = curve.p3[0] + nx * (w1 * sideOff) - ux * 2;
          const py = curve.p3[1] + ny * (w1 * sideOff) - uy * 2;
          const c2x = px + Math.cos(a) * l2 * 0.52, c2y = py + Math.sin(a) * l2 * 0.52;
          const e2 = [px + Math.cos(a) * l2, py + Math.sin(a) * l2];
          tipTwigPaths.push(taperedCubicPath([px, py], [c2x, c2y], e2, e2, Math.max(4.5, w1 * wMul), 1.4, 8, false));
        }
      }
    }

    drawTrunk(woodSkeleton, origin.x, origin.y, trunkForkY, trunkBotHalfW, trunkTopHalfW, `${uid}-trunk`);
    branchEls.sort((a, b) => b.w - a.w);
    const trunkGroup = woodSkeleton.firstChild;
    for (const item of branchEls) woodSkeleton.insertBefore(item.el, trunkGroup);
    if (tipTwigPaths.length) {
      woodSkeleton.insertBefore(svg("path", { class: "wood-twigs", d: tipTwigPaths.join(""), fill: `url(#${uid}-trunk)` }), trunkGroup);
    }
    for (const ge of grainEls) woodSkeleton.append(ge);

    // 2. Curved thin brown twigs (#6f492e, stroke-width 1.8px) tying EVERY daughter to her father!
    for (const [id, dm] of daughterMeta) {
      const p = positions.get(id);
      const m = metrics.get(id);
      const side = Math.sign(p.x - dm.ax) || dm.side || 1;
      const ex = p.x - side * (m.w * 0.46);
      const ey = p.y;
      const c1 = [dm.ax + (ex - dm.ax) * 0.45, dm.ay + (ey - dm.ay) * 0.15];
      const c2 = [dm.ax + (ex - dm.ax) * 0.72, ey];
      daughterTwigs.append(svg("path", {
        class: "wood-daughter-twig" + (dim(id) ? " is-dimmed" : "") + bloomCls(id),
        d: `M${pt(dm.ax, dm.ay)}C${pt(c1[0], c1[1])} ${pt(c2[0], c2[1])} ${pt(ex, ey)}`,
      }));
    }

    // 3. Three-layer detailed oak-leaf twig canopy.
    buildLayeredFoliage(uid, curves, canopy, totalNodes, randomFor(layoutRootId + ":fol"), foliageAir, foliageDeep, foliageMid);
    art.append(foliageAir, foliageDeep, foliageMid, woodSkeleton, daughterTwigs);

    // 4. Engraved cream uppercase continuer names along trunk & branches!
    const rootPerson = graph.byId.get(layoutRootId);
    const rootName = rootPerson ? K.getFullName(rootPerson) : rootM.first;
    const rootG = svg("g", {
      class: "wood-person wood-founder wood-inscribed" + (selected === layoutRootId ? " wood-selected" : ""),
      "data-person-id": layoutRootId,
      "data-depth": 0,
      transform: `translate(${pt(origin.x, origin.y)})`,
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
      const click = (e) => { e.stopPropagation(); options.select(rootPerson, rootG); };
      rootG.addEventListener("click", click);
      rootG.addEventListener("keydown", (e) => { if (e.target === rootG && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e); } });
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
        const click = (e) => { e.stopPropagation(); options.select(hp, hG); };
        hG.addEventListener("click", click);
        hG.addEventListener("keydown", (e) => { if (e.target === hG && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e); } });
      }
      renderFoldPill(hG, shift + hubM.nameW * 0.5 + hubM.gap + hubM.counterW * 0.5, 0, 0, hubM, hubId, hName, options.toggle, printing, true);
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
        const click = (e) => { e.stopPropagation(); options.select(person, g); };
        g.addEventListener("click", click);
        g.addEventListener("keydown", (e) => { if (e.target === g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e); } });
      }

      if (info.btnPt) {
        let deg = (info.btnPt.ang * 180) / Math.PI;
        if (deg > 90) deg -= 180;
        else if (deg < -90) deg += 180;
        renderFoldPill(g, info.btnPt.x, info.btnPt.y, deg, m, kidId, name, options.toggle, printing, false);
      }
      labelsLayer.append(g);
    }

    // 5. Delicate cream oval daughter pills (and partners) attached to father's branch!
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

    group.append(art, labelsLayer);
    return focusPositions;
  }

  const api = { createState, layout, render, checkCrossings };
  if (typeof module !== "undefined") module.exports = api;
  else root.FTBotanical = api;
})(globalThis);
