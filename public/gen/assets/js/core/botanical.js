/* The tree view uses the same kinship model on both devices. The view state
   contains only ids. Folded descendants have no SVG nodes or event handlers. */
(function (root) {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  function svg(type, attrs, text) {
    const element = document.createElementNS(ns, type);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    if (text != null) element.textContent = text;
    return element;
  }
  const tr = (key, ...args) => root.FTI18N.t(key, ...args);
  const point = (x, y) => Math.round(x * 10) / 10 + "," + Math.round(y * 10) / 10;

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
      // The spanning model is breadth-first. Count from leaves to root.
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

  function crown(tips, lower, limbs, isRoot, narrow) {
    const limit = narrow ? 4 : 9;
    let base = 0;
    for (let i = 0; i < tips.length;) {
      const size = narrow && tips.length - i === 5 ? 3 : limit;
      const row = tips.slice(i, i + size);
      i += row.length;
      const split = limbs > 0 || i < tips.length;
      const odd = !split && row.length % 2 === 1;
      const half = Math.floor((row.length + 1) / 2);
      let highest = 0;
      row.forEach((kid, index) => {
        const side = index < half ? -1 : 1;
        const rank = index < half ? half - 1 - index : index - half + (odd ? 1 : 0);
        const central = odd && !rank;
        const pitch = narrow ? 94 : Math.max(106, 172 - 8 * row.length);
        const start = odd ? 0 : narrow ? 98 : split ? 116 : Math.max(95, pitch - 25);
        const x = central ? 0 : side * (start + rank * pitch);
        const tier = (half - rank - 1) % 2;
        const outer = Math.max(1, start + (half - 1) * pitch);
        const shoulder = Math.sqrt(Math.max(0, 1 - (x / outer) ** 2));
        const reach = narrow ? 69 : isRoot ? 116 : 75;
        const rise = (isRoot && !base ? 219 : 133) + shoulder * reach
          + (tier ? (narrow ? 97 : 113) : 0) + side * (rank % 2 ? 9 : -8);
        highest = Math.max(highest, rise);
        lower.push({ kid, x, rise: base + rise, base });
      });
      base += highest + (narrow ? 12 : 22);
    }
    return base;
  }

  function layout(model, state, narrow, full = false) {
    const visible = new Map();
    const queue = [model.layoutRootId];
    for (const id of queue) {
      const kids = !full && state.collapsed(id) ? [] : model.treeChildren.get(id) || [];
      visible.set(id, kids);
      for (const kid of kids) queue.push(String(kid.id));
    }
    const positions = root.FTScheme.roots(model.layoutRootId, visible, model.attachedPartners,
      (tips, lower, limbs, first) => crown(tips, lower, limbs, first, narrow));
    return { visible, positions };
  }

  // Stable variation from the branch id keeps twigs still across redraws.
  function randomFor(id) {
    let seed = 17;
    for (let i = 0; i < id.length; i++) seed = Math.imul(seed, 31) + id.charCodeAt(i) | 0;
    return () => {
      seed = Math.imul(1664525, seed) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }

  // Each limb has two curved edges which taper along its local normal.
  function limb(points, widths) {
    const sides = [[], []];
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      const a = points[Math.max(0, i - 1)], b = points[Math.min(i + 1, points.length - 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const w = widths[i] / (Math.hypot(dx, dy) || 1);
      sides[0].push([x + dy * w, y - dx * w]);
      sides[1].push([x - dy * w, y + dx * w]);
    }
    function edge(list) {
      let d = point(...list[0]);
      if (list.length === 3) return d + "Q" + point(...list[1]) + " " + point(...list[2]);
      const clampHandle = (hx, hy, seg) => {
        const len = Math.hypot(hx, hy);
        const cap = seg * 0.42;
        return len > cap && len > 0 ? [hx * cap / len, hy * cap / len] : [hx, hy];
      };
      for (let i = 1; i < list.length; i++) {
        // Interpolate through fork points while clamping tangents across skewed segment lengths.
        const p = list[i-1], q = list[i], a = list[i-2] || p, b = list[i+1] || q;
        const seg = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const [h1x, h1y] = clampHandle((q[0] - a[0]) / 6, (q[1] - a[1]) / 6, seg);
        const [h2x, h2y] = clampHandle((b[0] - p[0]) / 6, (b[1] - p[1]) / 6, seg);
        d += "C" + point(p[0] + h1x, p[1] + h1y) + " " +
          point(q[0] - h2x, q[1] - h2y) + " " + point(...q);
      }
      return d;
    }
    return "M" + edge(sides[0]) + "L" + edge(sides[1].reverse()) + "Z";
  }

  // Batch the small forks into a single silhouette per branch.
  function twig(x, y, angle, length, depth, rnd) {
    const bend = (rnd() - 0.5) * 0.92;
    const mid = angle + bend;
    const mx = x + Math.sin(mid) * length * 0.47, my = y - Math.cos(mid) * length * 0.47;
    const ex = mx + Math.sin(angle) * length * 0.55, ey = my - Math.cos(angle) * length * 0.55;
    const w = Math.max(0.68, length * 0.044);
    let d = limb([[x,y], [mx,my], [ex,ey]], [w, w*0.6, 0.18]);
    if (depth) {
      const side = rnd() > 0.5 ? 1 : -1;
      d += twig(ex, ey, angle - side * (0.08 + rnd()*0.43), length * (0.6+rnd()*0.22), depth-1, rnd);
      d += twig(mx, my, angle + side * (0.49 + rnd()*0.62), length * (0.48+rnd()*0.27), depth-1, rnd);
    }
    return d;
  }

  function trunk(parent, x, y, narrow) {
    const base = svg("g", { class:"wood-base", transform:"translate(" + point(x,y) + ") scale(" + (narrow ? 0.72 : 1) + " 1)" });
    base.append(
      svg("ellipse", { cx:0, cy:126, rx:164, ry:10, class:"wood-earth" }),
      svg("path", { class:"wood-log", "fill-rule":"evenodd", d:
        "M-155 128 Q-99 112 -77 102 L-54 88 Q-39 61 -32 16 C-24 -26 -38 -46 -55 -73 " +
        "C-87 -124 -45 -195 -1 -149 C28 -189 93 -152 59 -84 Q25 -40 27 -17 " +
        "C34 30 28 71 70 101 Q98 110 150 126 L78 121 L107 136 Q48 119 30 125 " +
        "L40 133 Q8 125 -26 130 L-19 120 L-84 133 L-71 122Z " +
        "M-4 -66 C-18 -85 -46 -99 -43 -124 C-42 -147 -15 -154 0 -130 " +
        "C19 -163 54 -138 43 -113 C38 -96 14 -86 -4 -66Z" }),
      svg("path", { class:"wood-grain", d:
        "M-117 122 Q-62 111 -37 71 C-19 33 -17 -11 -27 -47 Q-5 5 -29 82 L-11 56 " +
        "Q-32 102 -67 116 L-45 108Z M-8 117 C13 63 -6 39 13 -30 Q4 8 15 61 Q20 103 -8 117Z " +
        "M24 39 Q31 103 96 119 L50 111 L59 118 Q22 103 24 39Z" }),
      svg("path", { class:"wood-ridge", d:
        "M-106 125 Q-56 103 -45 87 M-74 124 Q-23 90 -21 42 M-40 117 Q-16 95 -12 71 " +
        "M12 116 Q25 101 19 49 M-3 87 Q9 64 3 22 M74 115 Q39 100 34 81" })
    );
    parent.append(base);
  }

  function branch(a, b, id, large, detail, narrow, terminal) {
    const rnd = randomFor(id);
    const trunkY = a.y - (b.fork || 0);
    const offset = b.x - a.x;
    const side = Math.sign(offset) || (rnd() > 0.5 ? 1 : -1);
    const reach = Math.abs(offset);
    const first = large && !b.fork;
    const central = reach < 75;
    const start = trunkY - (first ? (central ? 147 : reach > 315 ? 57 : 112) : 12);
    const x = b.fork ? b.stem : a.x + (first && !central ? side*(reach > 315 ? 25 : 52)*(narrow ? 0.72 : 1) : 0);
    const dx = b.x - x;
    const top = b.y;
    const rise = start - top;
    const w = large ? 13.5 : 8.5;
    let d = "";
    if (b.fork) {
      const baseY = large ? a.y-147 : a.y;
      d += limb([[a.x,baseY], [x-5,(baseY+start)*.5], [x,start-6]], [w, w*0.8, w*0.56]);
    }
    if (b.via != null) {
      const v = b.via;
      const room = Math.max(48, rise - 34);
      const lift1 = Math.min(48, room * 0.34);
      const lift2 = Math.min(92, room * 0.62);
      const lift3 = Math.min(148, room * 0.88);
      const midX = x + (v - x) * 0.52;
      const pts = [[x,start], [x, start - lift1], [midX, start - lift2], [v, start - lift3]];
      const ws = [w, w*.72, w*.52, 4.6];
      if (top + 42 < start - lift3 - 6) {
        pts.push([v, top + 42]);
        ws.push(4);
      }
      pts.push([v + 12, top + 9], [b.x, top]);
      ws.push(3, 2);
      d += limb(pts, ws);
    } else {
      const sway = (rnd() - 0.5) * Math.min(28, rise*0.15);
      const knee = [x + dx * 0.32 + side*5, start - rise * (0.34 + rnd()*.12)];
      const elbow = [x + dx * 0.61 + sway, start - rise * (0.55 + rnd()*0.09)];
      const wrist = [b.x - dx * 0.17 - sway, top + rise * 0.21];
      d += limb([[x, start+10], [x + dx*0.11 - side*6, start - rise*0.21],
        knee, elbow, wrist, [b.x, top]], [w, w*.94, w*.7, w*.48, w*.31, 2.6]);
      if (detail && reach > 65) {
        const n = narrow ? 0.64 : 1;
        d += twig(...elbow, side*(0.1+rnd()*0.4), n*(32 + rnd()*23), detail, rnd);
        d += twig(...wrist, side*(1.05+rnd()*0.6), n*(26 + rnd()*19), detail, rnd);
        if (reach > 160) d += twig(...knee, side*0.46, n*(36+rnd()*25), detail, rnd);
        if (reach > 240) d += twig(...elbow, side*(0.6+rnd()*0.4), n*89, detail+1, rnd);
        if (reach > 315) d += twig(...wrist, side*0.7, n*70, detail+1, rnd);
      }
    }
    if (detail && terminal) {
      const scale = (large ? 1.14 : 0.82) * (narrow ? 0.66 : 1);
      const angle = side * Math.min(0.8, reach/500);
      d += twig(b.x, top, angle - 0.3, (54+rnd()*16)*scale, detail+1, rnd);
      d += twig(b.x, top, angle + 0.62, (43+rnd()*18)*scale, detail, rnd);
    }
    return d;
  }

  let labelMeasure;
  function personTag(person, pt, opts) {
    const { K, state, color, main, id, canFold, toggle, select, printing, narrow } = opts;
    const name = K.getFullName(person);
    const first = name.split(/\s+/)[0] || name;
    const count = state.count(id);
    const dead = K.isDeceased(person);
    const full = [name, root.FTRadial.formatDates(person, dead), tr("generationFmt", pt.depth+1),
      main && tr("patriarch"), count && tr("descendants") + " " + count].filter(Boolean).join(" · ");
    const photo = String(person.photoUrl || person.photo || "").trim();
    const toggleWidth = canFold && !printing ? (narrow ? 54 : 48) : 0;
    const inset = photo ? 40 : 25;
    const right = toggleWidth ? 9 : 14;
    const budget = (main ? 203 : narrow ? 182 : 186) - inset - right - toggleWidth;
    labelMeasure ||= document.createElement("canvas").getContext("2d");
    labelMeasure.font = (main ? "750 " : "650 ") + (narrow ? "17px" : "16px") + " system-ui, sans-serif";
    const measure = str => Math.ceil(labelMeasure.measureText(str).width);
    let text = first;
    if (measure(text) > budget) {
      while (text.length > 1 && measure(text + "…") > budget) text = text.slice(0, -1);
      text += "…";
    }
    const nameWidth = Math.max(48, measure(text) + 3);
    const w = nameWidth + inset + right + toggleWidth;
    const h = main ? 46 : narrow ? 46 : 38;
    const g = svg("g", {
      class: "wood-person" + (main ? " wood-founder" : "") + (dead ? " deceased" : ""),
      "data-person-id": id, "data-depth": pt.depth, transform: "translate(" + point(pt.x, pt.y) + ")",
      "aria-label": full, role:"group",
    });
    g.style.setProperty("--branch", color);
    const left = -w/2;
    const tag = svg("rect", { x:left, y:-h/2, width:w, height:h, rx:h/2, class:"wood-tag" });
    g.append(tag);
    if (photo) {
      // A nested viewport clips square and landscape portraits alike.
      const viewport = svg("svg", { x:left+4, y:-15, width:30, height:30, class:"wood-photo" });
      const image = svg("image", { width:30, height:30, href:photo, preserveAspectRatio:"xMidYMid slice" });
      image.addEventListener("error", () => image.remove(), { once:true });
      viewport.append(svg("circle", { cx:15, cy:15, r:12, class:"wood-dot" }), image);
      g.append(viewport);
    } else {
      g.append(svg("circle", { cx:left+14, cy:0, r:4.7, class:"wood-dot" }));
    }
    const label = svg("text", { class:"wood-name", x:(inset - right - toggleWidth)/2, y:0,
      "text-anchor":"middle", "dominant-baseline":"central" }, text);
    g.append(label);
    if (!printing) {
      g.setAttribute("tabindex", "0");
      const click = e => { e.stopPropagation(); select(person, g); };
      g.addEventListener("click", click);
      g.addEventListener("keydown", e => {
        if (e.target === g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e); }
      });
      if (canFold) {
        const closed = state.collapsed(id);
        const btn = svg("g", { class:"wood-fold", role:"button", tabindex:0,
          "aria-expanded": !closed, "aria-label": tr(closed ? "expandBranch" : "collapseBranch") + " · " + name,
          transform:"translate(" + (w/2-toggleWidth-2) + ",0)" });
        btn.append(svg("rect", { x:0, y:2-h/2, width:toggleWidth, height:h-4, rx:(h-4)/2 }),
          svg("path", { d: closed ? "M6 0h10 M11 -5v10" : "M6 0h10" }),
          svg("text", { x:(toggleWidth+16)/2, y:0, "text-anchor":"middle", "dominant-baseline":"central" }, count));
        const fold = e => {
          e.stopPropagation();
          toggle(id, e.type === "keydown");
        };
        btn.addEventListener("click", fold);
        btn.addEventListener("keydown", e => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fold(e); }
        });
        g.append(btn);
      }
    }
    return g;
  }

  function render(group, model, state, options) {
    const { K, narrow = false, printing = false, highlight, selected } = options;
    const { layoutRootId, chosenPatriarchId, branchOfPerson, graph } = model;
    const { visible, positions } = layout(model, state, narrow, printing);
    const wood = svg("g", { class:"wood-art", "aria-hidden":"true" });
    const tags = svg("g", { class:"wood-tags" });
    const detail = positions.size <= 24 ? 3 : positions.size <= 65 ? 2 : positions.size <= 120 ? 1 : 0;
    const origin = positions.get(layoutRootId);
    trunk(wood, origin.x, origin.y, narrow);
    const dim = id => highlight && id !== layoutRootId && id !== highlight && String(branchOfPerson.get(id)?.founderId) !== highlight;
    const stroke = (d, id) => svg("path", { class:"wood-branch" + (dim(id) ? " is-dimmed" : ""), d });
    for (const [id, kids] of visible) {
      const a = positions.get(id);
      for (const kid of kids) {
        const key = String(kid.id);
        const b = positions.get(key);
        wood.append(stroke(branch(a, b, key, id === layoutRootId, detail, narrow, !visible.get(key)?.length), key));
      }
    }
    // A new or very small tree should still have a crown above the founder.
    const n = visible.get(layoutRootId).length;
    if (n < 5) {
      const rnd = randomFor(layoutRootId);
      for (const side of [-1, 1]) {
        const size = narrow ? 84 : 144;
        wood.append(stroke(twig(origin.x, origin.y-60, side*0.94, size, 5, rnd), layoutRootId));
        if (!n) wood.append(stroke(twig(origin.x, origin.y-148, side*0.3, size, 5, rnd), layoutRootId));
      }
    }
    for (const [id, pt] of positions) {
      if (pt.partnerId) {
        const partner = positions.get(pt.partnerId);
        wood.append(svg("path", { class:"wood-union", d:"M"+point(partner.x, partner.y)+"H"+pt.x }));
      }
      const person = graph.byId.get(id);
      const tag = personTag(person, pt, {
        ...options, state, id, main:id === chosenPatriarchId,
        canFold: id !== layoutRootId && state.count(id) > 0,
        color: branchOfPerson.get(id)?.color || "#e4bb70",
      });
      if (dim(id)) tag.classList.add("is-dimmed");
      if (selected === id) tag.classList.add("wood-selected");
      tags.append(tag);
    }
    group.append(wood, tags);
    return positions;
  }
  const api = { createState, layout, render };
  if (typeof module !== "undefined") module.exports = api;
  else root.FTBotanical = api;
})(globalThis);
