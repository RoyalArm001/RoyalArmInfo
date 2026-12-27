/* assets/js/tree.js
   Desktop SVG Family Tree Renderer — 3 Purpose-Built Layouts:
   - "radial" (default for large trees >= 40): 360° circular botanical tree with weighted sectors,
     concentric generation rings, tapered organic Bézier branches, auto-flipped outward labels
     (never upside down!), and full portrait cards on zoom.
   - "fan": 190° upward botanical fan matching traditional Armenian family-tree posters.
   - "scheme": Collapsible top-down org chart (auto-collapsed past gen 2 for huge trees) with
     interactive +N / − branch toggles directly on nodes.
   Preserves full API compatibility: window.FT.renderTree, FT_NODE_POS, FT_TREE_SHIFT, FT_UNLINKED_PEOPLE.
*/
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const el = (t) => document.createElementNS(NS, t);
  const tr = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

  const LAYOUT_KEY = "ft_tree_layout_v2";
  const HALF_CARD = 78, CARD_BOTTOM = 58;
  const GAP_X = 172, GAP_Y = 196, SPOUSE_GAP = 176;
  const SHIFT = { x: 340, y: 520 };
  window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y };

  const collapsedSet = new Set();
  let autoCollapsedForRoot = null;
  let activeBranchFilter = null; // founderId or null
  let userSelectedLayout = null;
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved === "radial" || saved === "fan" || saved === "scheme") userSelectedLayout = saved;
  } catch {}

  const pickPhoto = (p) => String((p && (p.photoUrl || p.photo || p.avatar || p.image || p.img)) || "").trim();
  const resolvePhotoUrl = (url) => {
    const u = String(url || "").trim();
    if (!u) return "";
    try { return new URL(u, window.location.href).href; } catch { return u; }
  };

  const splitName2 = (name) => {
    const s = String(name || "").trim();
    if (!s) return ["", ""];
    const parts = s.split(/\s+/).filter(Boolean);
    return [parts[0] || "", parts.slice(1).join(" ")];
  };

  const measureCtx = document.createElement("canvas").getContext("2d");
  function fitName(value, type, maxW = HALF_CARD * 2 - 18) {
    measureCtx.font = (type === "given-name" ? "700 15px" : "500 13px") + " system-ui, sans-serif";
    const fits = (s) => measureCtx.measureText(s).width <= maxW;
    if (fits(value)) return value;
    let short = value;
    while (short && !fits(short + "…")) short = short.slice(0, -1);
    return short + "…";
  }

  function addText(parent, cls, y, value, x = 0, anchor = "middle") {
    const text = el("text");
    text.setAttribute("class", cls);
    text.setAttribute("text-anchor", anchor);
    text.setAttribute("dominant-baseline", "central");
    if (x) text.setAttribute("x", String(x));
    text.setAttribute("y", String(y));
    text.textContent = value;
    parent.appendChild(text);
    return text;
  }

  function getLayoutMode(totalPlaced) {
    if (userSelectedLayout) return userSelectedLayout;
    return totalPlaced >= 40 ? "radial" : "scheme";
  }

  function setLayoutMode(mode) {
    if (mode !== "radial" && mode !== "fan" && mode !== "scheme") return;
    userSelectedLayout = mode;
    try { localStorage.setItem(LAYOUT_KEY, mode); } catch {}
    syncLayoutUi();
    window.FTApp?.redraw?.();
    if (mode === "radial" || mode === "fan") window.FTApp?.pz?.autoFitBottom?.();
    else window.FTApp?.pz?.layout?.("fit");
  }

  function syncLayoutUi(totalPlaced = window.FT_LAST_COUNT || 0) {
    const mode = getLayoutMode(totalPlaced);
    const bar = document.getElementById("tree-layout-bar");
    if (!bar) return;
    bar.querySelectorAll("[data-layout]").forEach((btn) => {
      const on = btn.getAttribute("data-layout") === mode;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    const expBtn = document.getElementById("btn-expand-toggle");
    if (expBtn) {
      const showExp = mode === "scheme" && totalPlaced > 18;
      expBtn.hidden = !showExp;
      if (showExp) {
        const isAllOpen = collapsedSet.size === 0;
        expBtn.textContent = tr(isAllOpen ? "collapseAll" : "expandAll");
      }
    }
  }

  function updateUnlinkedUi(unlinked, state) {
    window.FT_UNLINKED_PEOPLE = unlinked;
    const panel = document.getElementById("unlinked-panel");
    const countEl = document.getElementById("unlinked-count");
    const listEl = document.getElementById("unlinked-list");
    if (!panel || !countEl || !listEl) return;
    if (!unlinked.length) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    countEl.textContent = String(unlinked.length);
    listEl.replaceChildren();
    for (const p of unlinked) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "unlinked-item";
      btn.textContent = window.FTKinship.getFullName(p) + (p.birthYear ? ` (${p.birthYear})` : "");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const canQuick = typeof state?.canQuickEdit === "function" ? !!state.canQuickEdit(p) : false;
        if (canQuick) state?.onSelect?.(p);
        else state?.onInfo?.(p);
      });
      listEl.appendChild(btn);
    }
  }

  function quickActions(person, isPatriarch, state) {
    const actions = el("g");
    actions.setAttribute("class", "person-quick-actions");
    actions.setAttribute("transform", "translate(0,-29)");
    function button(x, label, path, handler, disabled) {
      const btn = el("g");
      btn.setAttribute("transform", `translate(${x},0)`);
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", disabled ? "-1" : "0");
      btn.setAttribute("aria-label", label + "՝ " + (person.name || ""));
      if (disabled) btn.style.opacity = "0.35";
      const title = el("title");
      title.textContent = label;
      const hit = el("rect");
      hit.setAttribute("x", "-12");
      hit.setAttribute("y", "-12");
      hit.setAttribute("width", "24");
      hit.setAttribute("height", "24");
      hit.setAttribute("rx", "9");
      const icon = el("path");
      icon.setAttribute("d", path);
      btn.append(title, hit, icon);
      if (!disabled) {
        btn.addEventListener("click", (e) => { e.stopPropagation(); handler?.(person); });
        btn.addEventListener("keydown", (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (!e.repeat) handler?.(person);
        });
      }
      actions.appendChild(btn);
    }
    button(-53, tr("quickAdd"), "M-5 0H5 M0 -5V5", state.onQuickAdd, false);
    button(53, isPatriarch ? tr("cannotDeletePatriarch") : tr("quickDelete"), "M-5 0H5", state.onQuickDelete, isPatriarch);
    return actions;
  }

  function formatDates(p, deceased) {
    const years = [p.birthYear, p.deathYear].filter(Boolean).join(" – ");
    if (deceased && !p.deathYear && p.birthYear) return p.birthYear + " – †";
    return (deceased ? "† " : "") + years;
  }

  function buildFullCardNode(ctx, id, x, y, options = {}) {
    const { graph, K, chosenPatriarchId, colorOf, descCount, state, defs, onToggleCollapse } = ctx;
    const { isHighlighted = true, dimActive = false, showCollapse = false, isCollapsed = false } = options;
    const p = graph.byId.get(id);
    if (!p) return null;
    const isPatriarch = id === chosenPatriarchId;
    const deceased = K.isDeceased(p);
    const color = colorOf(id);
    const pt = options.pt || {};
    const dCount = descCount.get(id) || 0;

    const g = el("g");
    g.setAttribute(
      "class",
      "node" +
        (deceased ? " deceased" : "") +
        (isPatriarch ? " is-patriarch" : "") +
        (pt.isSpouse ? " is-spouse" : "") +
        (pt.isCoParent ? " is-coparent" : "") +
        (options.isBranchHead ? " is-branch-head" : "") +
        (isHighlighted ? " is-highlighted" : "") +
        (isCollapsed ? " is-collapsed" : ""),
    );
    g.setAttribute("data-person-id", id);
    g.setAttribute("data-depth", String(options.depth ?? 0));
    g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);

    const fullName = K.getFullName(p);
    const [first, last] = splitName2(fullName);
    const dates = formatDates(p, deceased);
    const label = [fullName, dates, isPatriarch ? tr("patriarch") : "", dCount ? `${dCount} ժառանգ` : ""].filter(Boolean).join(" · ");
    g.style.setProperty("--branch", color);
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", label);
    const title = el("title");
    title.textContent = label;
    g.appendChild(title);

    if (isPatriarch) {
      const halo = el("circle");
      halo.setAttribute("class", "patriarch-halo");
      halo.setAttribute("cy", "8");
      halo.setAttribute("r", "96");
      g.appendChild(halo);
    }

    const surface = el("rect");
    surface.setAttribute("class", "person-surface");
    surface.setAttribute("x", String(-HALF_CARD));
    surface.setAttribute("y", "-35");
    surface.setAttribute("width", String(HALF_CARD * 2));
    surface.setAttribute("height", String(CARD_BOTTOM + 35));
    surface.setAttribute("rx", "17");
    g.appendChild(surface);

    const accent = el("rect");
    accent.setAttribute("class", "person-accent-bar");
    accent.setAttribute("x", String(-HALF_CARD + 14));
    accent.setAttribute("y", "-35");
    accent.setAttribute("width", String((HALF_CARD - 14) * 2));
    accent.setAttribute("height", "3.5");
    accent.setAttribute("rx", "2");
    accent.setAttribute("fill", isPatriarch ? "#f5c96a" : color);
    g.appendChild(accent);

    const circle = el("circle");
    circle.setAttribute("class", "portrait");
    circle.setAttribute("cy", "-34");
    circle.setAttribute("r", "24");
    g.appendChild(circle);

    const initials = [first, last].filter(Boolean).map((s) => Array.from(s)[0]).join("").toUpperCase();
    addText(g, "monogram", -33, initials);

    const photo = resolvePhotoUrl(pickPhoto(p));
    if (photo) {
      const cid = "portrait-" + ctx.nodeIdx;
      const cp = el("clipPath");
      cp.id = cid;
      const mask = el("circle");
      mask.setAttribute("cy", "-34");
      mask.setAttribute("r", "22");
      cp.appendChild(mask);
      defs.appendChild(cp);
      const img = el("image");
      img.setAttribute("href", photo);
      img.setAttribute("x", "-22");
      img.setAttribute("y", "-56");
      img.setAttribute("width", "44");
      img.setAttribute("height", "44");
      img.setAttribute("preserveAspectRatio", "xMidYMid slice");
      img.setAttribute("clip-path", `url(#${cid})`);
      img.addEventListener("error", () => img.remove());
      g.appendChild(img);
    }
    ctx.nodeIdx++;

    const lines = [first, last, dates].filter(Boolean);
    lines.forEach((line, index) => {
      const type = !index ? "given-name" : line === dates ? "life-dates" : "family-name";
      const ly = (isPatriarch ? 19 : 21) + (index - (lines.length - 1) / 2) * 18;
      addText(g, type, ly, fitName(line, type));
    });

    if (isPatriarch) {
      const badge = el("g");
      badge.setAttribute("class", "patriarch-badge");
      badge.setAttribute("transform", `translate(0,${CARD_BOTTOM})`);
      const rect = el("rect");
      rect.setAttribute("x", "-53");
      rect.setAttribute("y", "-10");
      rect.setAttribute("width", "106");
      rect.setAttribute("height", "20");
      rect.setAttribute("rx", "10");
      badge.appendChild(rect);
      addText(badge, "head-label", 1, tr("patriarch"));
      g.appendChild(badge);
    } else if (showCollapse && dCount > 0) {
      const btn = el("g");
      btn.setAttribute("class", "collapse-badge" + (isCollapsed ? " is-collapsed" : ""));
      btn.setAttribute("transform", `translate(0,${CARD_BOTTOM})`);
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");
      btn.setAttribute("aria-label", isCollapsed ? `Բացել ${dCount} ժառանգ` : "Ծալել ճյուղը");
      const txt = isCollapsed ? `+ ${dCount}` : "−";
      const w = isCollapsed ? Math.max(46, 22 + String(dCount).length * 9) : 28;
      const rect = el("rect");
      rect.setAttribute("x", String(-w / 2));
      rect.setAttribute("y", "-11");
      rect.setAttribute("width", String(w));
      rect.setAttribute("height", "22");
      rect.setAttribute("rx", "11");
      btn.appendChild(rect);
      addText(btn, "collapse-label", 0.5, txt);
      const toggle = (e) => {
        e.stopPropagation();
        onToggleCollapse?.(id);
      };
      btn.addEventListener("click", toggle);
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toggle(e);
      });
      g.appendChild(btn);
    } else if (dCount >= 5 && options.isBranchHead) {
      const chip = el("g");
      chip.setAttribute("class", "desc-chip");
      chip.setAttribute("transform", `translate(0,${CARD_BOTTOM})`);
      const w = Math.max(42, 18 + String(dCount).length * 8.5);
      const rect = el("rect");
      rect.setAttribute("x", String(-w / 2));
      rect.setAttribute("y", "-10");
      rect.setAttribute("width", String(w));
      rect.setAttribute("height", "20");
      rect.setAttribute("rx", "10");
      chip.appendChild(rect);
      addText(chip, "desc-chip-label", 0.5, `${dCount}`);
      g.appendChild(chip);
    }

    const canQuick = typeof state?.canQuickEdit === "function" && state.canQuickEdit(p);
    if (canQuick) g.appendChild(quickActions(p, isPatriarch, state));

    function select() {
      if (!canQuick) state?.onInfo?.(p, g);
      else state?.onSelect?.(p);
    }
    g.addEventListener("click", (e) => { e.stopPropagation(); select(); });
    g.addEventListener("keydown", (e) => {
      if (e.target !== g || !["Enter", " "].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat) select();
    });

    if (dimActive && !isHighlighted) g.classList.add("is-dimmed");
    return g;
  }

  // Sleek circular / medallion node with auto-flipped outward Armenian label for Radial & Fan modes
  function buildRadialNode(ctx, id, x, y, angleRad, depth, isHighlighted, dimActive) {
    const { graph, K, chosenPatriarchId, colorOf, descCount, state } = ctx;
    const p = graph.byId.get(id);
    if (!p) return null;
    const isPatriarch = id === chosenPatriarchId;
    const deceased = K.isDeceased(p);
    const color = colorOf(id);
    const dCount = descCount.get(id) || 0;
    const fullName = K.getFullName(p);
    const [first] = splitName2(fullName);
    const dates = formatDates(p, deceased);
    const labelStr = [fullName, dates, dCount ? `${dCount} ժառանգ` : ""].filter(Boolean).join(" · ");

    const g = el("g");
    g.setAttribute(
      "class",
      "r-node" +
        (isPatriarch ? " is-patriarch" : "") +
        (depth === 1 ? " is-founder-son" : "") +
        (depth === 2 ? " is-subfounder" : "") +
        (deceased ? " deceased" : "") +
        (isHighlighted ? " is-highlighted" : "") +
        (dimActive && !isHighlighted ? " is-dimmed" : ""),
    );
    g.setAttribute("data-person-id", id);
    g.setAttribute("data-depth", String(depth));
    g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    g.style.setProperty("--branch", color);
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", labelStr);
    const title = el("title");
    title.textContent = labelStr;
    g.appendChild(title);

    if (isPatriarch) {
      // Grand royal founder medallion at center/root
      const halo2 = el("circle");
      halo2.setAttribute("class", "r-patriarch-halo-outer");
      halo2.setAttribute("r", "96");
      const halo1 = el("circle");
      halo1.setAttribute("class", "r-patriarch-halo");
      halo1.setAttribute("r", "76");
      const disk = el("circle");
      disk.setAttribute("class", "r-patriarch-disk");
      disk.setAttribute("r", "64");
      g.append(halo2, halo1, disk);

      addText(g, "r-patriarch-name", -6, fitName(fullName, "given-name", 112));
      if (dates) addText(g, "r-patriarch-dates", 16, dates);
      const pill = el("g");
      pill.setAttribute("class", "patriarch-badge");
      pill.setAttribute("transform", "translate(0,44)");
      const prect = el("rect");
      prect.setAttribute("x", "-44");
      prect.setAttribute("y", "-9.5");
      prect.setAttribute("width", "88");
      prect.setAttribute("height", "19");
      prect.setAttribute("rx", "9.5");
      pill.appendChild(prect);
      addText(pill, "head-label", 0.5, tr("patriarch"));
      g.appendChild(pill);
    } else if (depth === 1) {
      // Main branch founder badge (horizontal upright!)
      const pillW = Math.max(122, Math.min(182, (first.length + (dCount ? 5 : 1)) * 10 + 28));
      const pillH = p.birthYear ? 48 : 38;
      const rect = el("rect");
      rect.setAttribute("class", "r-founder-pill");
      rect.setAttribute("x", String(-pillW / 2));
      rect.setAttribute("y", String(-pillH / 2));
      rect.setAttribute("width", String(pillW));
      rect.setAttribute("height", String(pillH));
      rect.setAttribute("rx", String(pillH / 2));
      g.appendChild(rect);

      const dot = el("circle");
      dot.setAttribute("class", "r-founder-dot");
      dot.setAttribute("cx", String(-pillW / 2 + 16));
      dot.setAttribute("cy", "0");
      dot.setAttribute("r", "6");
      dot.setAttribute("fill", color);
      g.appendChild(dot);

      const textX = 6;
      const nameY = p.birthYear ? -7 : 0;
      const lbl = first + (dCount > 0 ? ` · ${dCount}` : "");
      addText(g, "r-founder-label", nameY, lbl, textX);
      if (p.birthYear) {
        addText(g, "r-founder-year", 11, (deceased ? "† " : "") + String(p.birthYear), textX);
      }
    } else {
      // Sleek dot node + auto-flipped outward Armenian label (NEVER upside down!)
      const r = depth === 2 ? 11 : dCount > 0 ? 7.5 : 5.6;
      const hit = el("circle");
      hit.setAttribute("class", "r-hit");
      hit.setAttribute("r", String(Math.max(16, r + 8)));
      const ring = el("circle");
      ring.setAttribute("class", "r-dot");
      ring.setAttribute("r", String(r));
      g.append(hit, ring);

      // Compute outward radial angle in degrees normalized to (-180, 180]
      let deg = (angleRad * 180) / Math.PI;
      while (deg > 180) deg -= 360;
      while (deg <= -180) deg += 360;
      const flip = deg > 90 || deg < -90;
      const rot = flip ? deg + 180 : deg;
      const anchor = flip ? "end" : "start";
      const offset = flip ? -(r + 6) : r + 6;
      const display = (first || fullName) + (depth === 2 && dCount > 0 ? ` (${dCount})` : "");

      const txtG = el("g");
      txtG.setAttribute("transform", `rotate(${rot.toFixed(1)})`);
      const txt = el("text");
      txt.setAttribute("class", depth === 2 ? "r-label-mid" : dCount > 0 ? "r-label-parent" : "r-label");
      txt.setAttribute("x", String(offset));
      txt.setAttribute("dominant-baseline", "central");
      txt.setAttribute("text-anchor", anchor);
      txt.textContent = display;
      txtG.appendChild(txt);
      g.appendChild(txtG);
    }

    const canQuick = typeof state?.canQuickEdit === "function" && state.canQuickEdit(p);
    function select() {
      if (!canQuick) state?.onInfo?.(p, g);
      else state?.onSelect?.(p);
    }
    g.addEventListener("click", (e) => { e.stopPropagation(); select(); });
    g.addEventListener("keydown", (e) => {
      if (e.target !== g || !["Enter", " "].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat) select();
    });

    return g;
  }

  function renderRadialOrFan(mode, group, defs, layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state) {
    const isFan = mode === "fan";
    const depths = new Map([[layoutRootId, 0]]);
    let maxDepth = 0;
    const nodesByDepth = new Map();
    const descCount = new Map();
    const leafWeight = new Map();

    function dfsCount(id, d) {
      depths.set(id, d);
      if (d > maxDepth) maxDepth = d;
      if (!nodesByDepth.has(d)) nodesByDepth.set(d, []);
      nodesByDepth.get(d).push(id);
      const kids = treeChildren.get(id) || [];
      if (!kids.length) {
        descCount.set(id, 0);
        leafWeight.set(id, 1);
        return { desc: 0, w: 1 };
      }
      let desc = 0, w = 0;
      for (const k of kids) {
        const res = dfsCount(String(k.id), d + 1);
        desc += 1 + res.desc;
        w += res.w;
      }
      descCount.set(id, desc);
      // Slight minimum cushion so small branches stay clearly visible
      const finalW = Math.max(w, d === 1 ? 6 : 1);
      leafWeight.set(id, finalW);
      return { desc, w: finalW };
    }
    dfsCount(layoutRootId, 0);

    // Angular range: 360° for radial, 174° upward arch for botanical fan (clean lifted tips)
    const startTotal = isFan ? -Math.PI * 0.965 : -Math.PI / 2;
    const spanTotal = isFan ? Math.PI * 0.93 : Math.PI * 2;
    const majorGap = isFan ? 0.022 : 0.032; // clean visual slice between main branches!

    const rootKids = treeChildren.get(layoutRootId) || [];
    const branchAngles = new Map();
    const totalWeight = rootKids.reduce((s, c) => s + (leafWeight.get(String(c.id)) || 1), 0) || 1;
    const usableSpan = spanTotal - majorGap * (isFan ? Math.max(0, rootKids.length - 1) : rootKids.length);

    function assignAngles(id, aStart, aEnd) {
      const mid = (aStart + aEnd) / 2;
      branchAngles.set(id, mid);
      const kids = treeChildren.get(id) || [];
      if (!kids.length) return;
      const sumW = kids.reduce((s, k) => s + (leafWeight.get(String(k.id)) || 1), 0) || 1;
      let cursor = aStart;
      for (const k of kids) {
        const kidId = String(k.id);
        const frac = (leafWeight.get(kidId) || 1) / sumW;
        const next = cursor + (aEnd - aStart) * frac;
        assignAngles(kidId, cursor, next);
        cursor = next;
      }
    }

    branchAngles.set(layoutRootId, isFan ? -Math.PI / 2 : 0);
    let cursor = startTotal + (isFan ? 0 : majorGap / 2);
    for (const son of rootKids) {
      const sid = String(son.id);
      const slice = usableSpan * ((leafWeight.get(sid) || 1) / totalWeight);
      assignAngles(sid, cursor, cursor + slice);
      cursor += slice + majorGap;
    }

    // Adaptive ring radii with smart stagger so zero nodes overlap and text labels breathe!
    const R = [0];
    const minChordByDepth = (d) => {
      if (d === 1) return isFan ? 168 : 192;
      if (d === 2) return 76;
      return 31;
    };
    const minStepByDepth = (d) => {
      if (d === 1) return isFan ? 340 : 285;
      if (d === 2) return 245;
      if (d === 3) return 220;
      return 205;
    };
    for (let d = 1; d <= maxDepth; d++) {
      const list = nodesByDepth.get(d) || [];
      const neededByCount = (list.length * minChordByDepth(d)) / (spanTotal * 0.86);
      const r = Math.max(R[d - 1] + minStepByDepth(d), neededByCount);
      R.push(r);
    }

    // Assign coordinates; on outer dense rings apply a subtle radial stagger to double effective label room!
    const pos = new Map();
    const angleOf = new Map();
    const ringOrder = new Map();
    for (let d = 1; d <= maxDepth; d++) {
      const list = [...(nodesByDepth.get(d) || [])].sort((a, b) => branchAngles.get(a) - branchAngles.get(b));
      list.forEach((id, idx) => ringOrder.set(id, idx));
    }

    for (const [id, d] of depths.entries()) {
      const a = branchAngles.get(id) ?? 0;
      const baseR = R[d] || 0;
      let r = baseR;
      if (d >= 3 && (nodesByDepth.get(d)?.length || 0) > 28) {
        const idx = ringOrder.get(id) || 0;
        r += (idx % 2 === 0 ? -24 : 24);
      }
      const x = r * Math.cos(a);
      const y = r * Math.sin(a);
      pos.set(id, { x, y, r, angle: a, depth: d });
      angleOf.set(id, a);
    }

    const cx = 0, cy = 0;
    const colorOf = (id) => {
      if (id === chosenPatriarchId || id === layoutRootId) return "#f5c96a";
      return branchOfPerson.get(id)?.color || "#55C9A5";
    };

    const dimActive = Boolean(activeBranchFilter);
    const belongsToHighlight = (id) => {
      if (!activeBranchFilter) return true;
      if (id === layoutRootId || id === activeBranchFilter) return true;
      const br = branchOfPerson.get(id);
      return br && String(br.founderId) === String(activeBranchFilter);
    };

    // Build SVG layer order
    const gRings = el("g"); gRings.setAttribute("class", "gen-rings");
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gLabels = el("g"); gLabels.setAttribute("class", "branch-banners");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gRings, gLinks, gLabels, gNodes);

    // Subtle botanical rings / arcs + generation labels
    for (let d = 1; d <= maxDepth; d++) {
      const r = R[d];
      if (!isFan) {
        const c = el("circle");
        c.setAttribute("class", "gen-ring" + (d === 1 ? " is-primary" : ""));
        c.setAttribute("cx", String(cx));
        c.setAttribute("cy", String(cy));
        c.setAttribute("r", String(r));
        gRings.appendChild(c);
        const lbl = el("text");
        lbl.setAttribute("class", "gen-ring-label");
        lbl.setAttribute("x", "0");
        lbl.setAttribute("y", String(-r - 8));
        lbl.setAttribute("text-anchor", "middle");
        lbl.textContent = tr("generationFmt", d + 1);
        gRings.appendChild(lbl);
      } else {
        const a1 = -Math.PI * 0.98, a2 = -Math.PI * 0.02;
        const x1 = r * Math.cos(a1), y1 = r * Math.sin(a1);
        const x2 = r * Math.cos(a2), y2 = r * Math.sin(a2);
        const path = el("path");
        path.setAttribute("class", "gen-ring" + (d === 1 ? " is-primary" : ""));
        path.setAttribute("d", `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`);
        gRings.appendChild(path);
        const lbl = el("text");
        lbl.setAttribute("class", "gen-ring-label");
        lbl.setAttribute("x", "0");
        lbl.setAttribute("y", String(-r - 10));
        lbl.setAttribute("text-anchor", "middle");
        lbl.textContent = tr("generationFmt", d + 1);
        gRings.appendChild(lbl);
      }
    }

    // Botanical root trunk pedestal for Fan mode
    if (isFan) {
      const trunk = el("path");
      trunk.setAttribute("class", "fan-trunk");
      trunk.setAttribute("d", "M -36 160 Q -26 70 -16 0 L 16 0 Q 26 70 36 160 Q 0 142 -36 160 Z");
      gRings.appendChild(trunk);
    }

    // Tapered organic Bézier curves along radial rays!
    const drawnPairs = new Set();
    for (const [parentId, kids] of treeChildren) {
      const a = pos.get(parentId);
      if (!a) continue;
      for (const kid of kids) {
        const childId = String(kid.id);
        const b = pos.get(childId);
        if (!b) continue;
        drawnPairs.add(`${parentId}->${childId}`);
        const col = colorOf(childId);
        const d = b.depth;
        const rMid = (a.r + b.r) / 2;
        const cp1x = rMid * Math.cos(a.angle);
        const cp1y = rMid * Math.sin(a.angle);
        const cp2x = (a.r + (b.r - a.r) * 0.56) * Math.cos(b.angle);
        const cp2y = (a.r + (b.r - a.r) * 0.56) * Math.sin(b.angle);
        const path = el("path");
        const hi = belongsToHighlight(childId);
        path.setAttribute(
          "class",
          `link r-link r-depth-${Math.min(d, 5)}` + (dimActive && !hi ? " is-dimmed" : ""),
        );
        path.setAttribute("stroke", col);
        path.setAttribute("d", `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)} ${cp2x.toFixed(1)} ${cp2y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
        gLinks.appendChild(path);
      }
    }

    // Draw nodes (outer rings first, main founder sons & patriarch on top so badges pop!)
    const ctx = { graph, K, chosenPatriarchId, colorOf, descCount, state, defs, nodeIdx: 0 };
    const extraPos = [];
    const orderedIds = [...depths.entries()].sort((a, b) => b[1] - a[1]);
    for (const [id, d] of orderedIds) {
      const pt = pos.get(id);
      if (!pt) continue;
      const hi = belongsToHighlight(id);
      const nodeEl = buildRadialNode(ctx, id, pt.x, pt.y, pt.angle, d, hi, dimActive);
      if (nodeEl) gNodes.appendChild(nodeEl);

      // Render companion spouses/co-parents as subtle linked dots so zero placed people vanish
      const ptList = attachedPartners.get(id) || [];
      ptList.forEach((entry, idx) => {
        const spId = String(entry.person.id);
        const tang = pt.angle + Math.PI / 2;
        const dist = (d === 0 ? 92 : d === 1 ? 82 : 24) + idx * 18;
        const sx = pt.x + dist * Math.cos(tang);
        const sy = pt.y + dist * Math.sin(tang);
        const link = el("path");
        link.setAttribute("class", "r-union-link" + (dimActive && !hi ? " is-dimmed" : ""));
        link.setAttribute("d", `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        gLinks.appendChild(link);
        const spEl = buildRadialNode(ctx, spId, sx, sy, pt.angle, Math.max(2, d + 1), hi, dimActive);
        if (spEl) {
          spEl.classList.add(entry.isUnion ? "is-spouse" : "is-coparent");
          gNodes.appendChild(spEl);
        }
        extraPos.push([spId, { x: sx, y: sy }]);
      });
    }

    // Update global coordinates so Search / Legend focusPerson works seamlessly!
    window.FT_TREE_SHIFT = { x: 0, y: 0, rowHeight: 210, mode };
    window.FT_NODE_POS = new Map([
      ...[...pos.entries()].map(([id, pt]) => [id, { x: pt.x, y: pt.y }]),
      ...extraPos,
    ]);
    window.FT_LAST_COUNT = pos.size + extraPos.length;
    syncLayoutUi(window.FT_LAST_COUNT);
  }

  function renderScheme(group, defs, layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state, totalCount) {
    // Auto-collapse deeper than gen 2 ONCE when loading a huge tree (> 50 people) so it opens cleanly!
    if (autoCollapsedForRoot !== layoutRootId) {
      collapsedSet.clear();
      if (totalCount > 50) {
        const dMap = new Map([[layoutRootId, 0]]);
        const q = [layoutRootId];
        while (q.length) {
          const id = q.shift();
          const d = dMap.get(id);
          const kids = treeChildren.get(id) || [];
          if (d >= 1 && kids.length > 0) collapsedSet.add(id);
          for (const k of kids) {
            const kidId = String(k.id);
            if (!dMap.has(kidId)) { dMap.set(kidId, d + 1); q.push(kidId); }
          }
        }
      }
      autoCollapsedForRoot = layoutRootId;
    }

    // Precompute total descendant counts (full tree, not just visible!)
    const descCount = new Map();
    function countDesc(id) {
      const kids = treeChildren.get(id) || [];
      let sum = 0;
      for (const k of kids) sum += 1 + countDesc(String(k.id));
      descCount.set(id, sum);
      return sum;
    }
    countDesc(layoutRootId);

    // Filter visible children according to collapsedSet
    const visChildren = new Map();
    const visible = new Set();
    const depths = new Map();
    function collectVis(id, d) {
      visible.add(id);
      depths.set(id, d);
      const kids = treeChildren.get(id) || [];
      if (collapsedSet.has(id)) {
        visChildren.set(id, []);
        return;
      }
      visChildren.set(id, kids);
      for (const k of kids) collectVis(String(k.id), d + 1);
    }
    collectVis(layoutRootId, 0);

    // Reingold-Tilford contour packing (TOP-DOWN: founder at TOP, generations flowing cleanly DOWN!)
    const pos = new Map();
    const childOffsets = new Map();
    function measure(id) {
      const siblings = visChildren.get(id) || [];
      const half = (attachedPartners.get(id)?.length || 0) * SPOUSE_GAP / 2;
      const contours = [];
      const offsets = [];
      for (const child of siblings) {
        const rows = measure(String(child.id));
        let dx = 0;
        rows.forEach(([left], level) => {
          if (contours[level]) dx = Math.max(dx, contours[level][1] + GAP_X - left);
        });
        offsets.push(dx);
        rows.forEach(([left, right], level) => {
          contours[level] = [contours[level]?.[0] ?? left + dx, right + dx];
        });
      }
      const center = (offsets.at(-1) || 0) / 2;
      childOffsets.set(id, offsets.map((x) => x - center));
      return [[-half, half], ...contours.map(([left, right]) => [left - center, right - center])];
    }
    measure(layoutRootId);

    function assignCoords(id, centerSlotX) {
      const d = depths.get(id) || 0;
      const y = d * GAP_Y; // Top-down flow!
      const ptList = attachedPartners.get(id) || [];
      const x = centerSlotX - (ptList.length * SPOUSE_GAP) / 2;
      pos.set(id, { x, y, isSpouse: false, isCoParent: false, depth: d });
      ptList.forEach((pt, idx) => {
        visible.add(String(pt.person.id));
        pos.set(String(pt.person.id), {
          x: x + (idx + 1) * SPOUSE_GAP, y,
          isSpouse: pt.isUnion, isCoParent: !pt.isUnion,
          partnerId: id, union: pt.union, depth: d,
        });
      });
      (visChildren.get(id) || []).forEach((child, idx) => {
        assignCoords(String(child.id), centerSlotX + childOffsets.get(id)[idx]);
      });
    }
    assignCoords(layoutRootId, 0);

    const origin = pos.get(layoutRootId);
    const ox = origin.x, oy = origin.y;
    for (const pt of pos.values()) { pt.x -= ox; pt.y -= oy; }

    let minTreeX = Infinity;
    const genY = new Map();
    for (const [id, pt] of pos.entries()) {
      minTreeX = Math.min(minTreeX, pt.x - HALF_CARD);
      const g = gens.get(id);
      if (g && !genY.has(g)) genY.set(g, pt.y);
    }

    const gAxis = el("g"); gAxis.setAttribute("class", "gen-axis");
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gUnions = el("g"); gUnions.setAttribute("class", "unions");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gAxis, gLinks, gUnions, gNodes);

    if (genY.size > 0 && Number.isFinite(minTreeX)) {
      const axisX = SHIFT.x + minTreeX - 30;
      for (const [gNum, yVal] of [...genY.entries()].sort((a, b) => a[0] - b[0])) {
        const lbl = el("text");
        lbl.setAttribute("class", "gen-axis-label");
        lbl.setAttribute("x", String(axisX));
        lbl.setAttribute("y", String(SHIFT.y + yVal + 4));
        lbl.setAttribute("text-anchor", "end");
        lbl.textContent = tr("generationFmt", gNum);
        gAxis.appendChild(lbl);
      }
    }

    const colorOf = (id) => {
      if (id === chosenPatriarchId || id === layoutRootId) return "#f5c96a";
      return branchOfPerson.get(id)?.color || "#55C9A5";
    };

    const dimActive = Boolean(activeBranchFilter);
    const belongsToHighlight = (id) => {
      if (!activeBranchFilter) return true;
      if (id === layoutRootId || id === activeBranchFilter) return true;
      const br = branchOfPerson.get(id);
      return br && String(br.founderId) === String(activeBranchFilter);
    };

    // Marriage junction detection
    const joined = new Map();
    for (const { parentId, childId } of extraParentLinks) {
      const partner = pos.get(parentId);
      if (!partner?.isSpouse) continue;
      const main = pos.get(partner.partnerId);
      if (main && partner.x - main.x === SPOUSE_GAP && graph.parentsOf.get(childId)?.all.includes(partner.partnerId)) {
        joined.set(childId, (main.x + partner.x) / 2);
      }
    }

    function connect(parent, child, secondary = false) {
      const a = pos.get(parent), b = pos.get(child);
      if (!a || !b) return;
      const joint = joined.get(child);
      if (joint !== undefined && secondary) return;
      const x1 = SHIFT.x + (joint ?? a.x), y1 = SHIFT.y + a.y + CARD_BOTTOM;
      const x2 = SHIFT.x + b.x, y2 = SHIFT.y + b.y - 58;
      const midY = (y1 + y2) / 2 + (secondary ? 8 : 0);
      const hi = belongsToHighlight(child);
      const path = el("path");
      path.setAttribute("class", (secondary ? "coparent-link" : "link s-link") + (dimActive && !hi ? " is-dimmed" : ""));
      path.setAttribute("stroke", colorOf(child));
      // Smooth balanced organic S-curve connectors (FamilySearch / MyHeritage aesthetic!)
      path.setAttribute("d", `M ${x1} ${y1} C ${x1} ${midY} ${x2} ${midY} ${x2} ${y2}`);
      gLinks.appendChild(path);
    }

    const drawnPairs = new Set();
    for (const [parentId, kids] of visChildren) {
      for (const kid of kids) {
        const childId = String(kid.id);
        drawnPairs.add(`${parentId}->${childId}`);
        connect(parentId, childId);
      }
    }
    for (const { parentId, childId } of extraParentLinks) {
      if (visible.has(parentId) && visible.has(childId) && !drawnPairs.has(`${parentId}->${childId}`)) {
        connect(parentId, childId, true);
      }
    }

    for (const [id, pt] of pos.entries()) {
      if (!pt.isSpouse || !pt.partnerId) continue;
      const partnerPt = pos.get(pt.partnerId);
      if (!partnerPt) continue;
      const line = el("path");
      const status = pt.union?.status || "married";
      line.setAttribute("class", "union-link" + (status !== "married" ? " is-ended" : ""));
      line.setAttribute("d", `M ${SHIFT.x + partnerPt.x} ${SHIFT.y + partnerPt.y} L ${SHIFT.x + pt.x} ${SHIFT.y + pt.y}`);
      gUnions.appendChild(line);
    }

    const ctx = {
      graph, K, chosenPatriarchId, colorOf, descCount, state, defs, nodeIdx: 0,
      onToggleCollapse: (toggleId) => {
        if (collapsedSet.has(toggleId)) collapsedSet.delete(toggleId);
        else collapsedSet.add(toggleId);
        window.FTApp?.redraw?.();
        window.FTApp?.pz?.layout?.("fit");
      },
    };

    for (const [id, pt] of pos.entries()) {
      const hasKids = (treeChildren.get(id)?.length || 0) > 0;
      const nodeEl = buildFullCardNode(ctx, id, SHIFT.x + pt.x, SHIFT.y + pt.y, {
        pt,
        depth: pt.depth,
        isBranchHead: pt.depth === 1,
        isHighlighted: belongsToHighlight(id),
        dimActive,
        showCollapse: hasKids,
        isCollapsed: collapsedSet.has(id),
        onToggleCollapse: ctx.onToggleCollapse,
      });
      if (nodeEl) gNodes.appendChild(nodeEl);
    }

    window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y, mode: "scheme" };
    window.FT_NODE_POS = new Map([...pos.entries()].map(([id, pt]) => [id, { x: SHIFT.x + pt.x, y: SHIFT.y + pt.y }]));
    window.FT_LAST_COUNT = totalCount;
    syncLayoutUi(totalCount);
  }

  function render(group, peopleArg, branchesArg, state) {
    if (!group) return;
    group.replaceChildren();
    const K = window.FTKinship;
    if (!K) return;

    const defs = el("defs");
    group.appendChild(defs);

    const people = Array.isArray(peopleArg) ? peopleArg : [];
    const branches = Array.isArray(branchesArg) ? branchesArg : [];
    const savedRoot = window.FTAppState?.getRootId?.() || null;

    const graph = K.buildGraph(people);
    const chosenPatriarch = K.pickPatriarch(graph, savedRoot);
    if (!chosenPatriarch) {
      updateUnlinkedUi([], state);
      return;
    }
    const chosenPatriarchId = String(chosenPatriarch.id);

    let layoutRootId = chosenPatriarchId;
    const seenAnc = new Set([chosenPatriarchId]);
    let hasAncestorsAbove = false;
    while (true) {
      const pInfo = graph.parentsOf.get(layoutRootId);
      const up = pInfo?.fatherId || pInfo?.legacyParentId || pInfo?.motherId || null;
      if (!up || seenAnc.has(up) || !graph.byId.has(up)) break;
      seenAnc.add(up);
      layoutRootId = up;
      hasAncestorsAbove = true;
    }

    const fullTreeBtn = document.getElementById("btn-full-tree");
    if (fullTreeBtn) fullTreeBtn.hidden = !hasAncestorsAbove;

    const gens = K.computeGenerations(graph, layoutRootId);
    const { branchOfPerson } = K.computeBranchMap(graph, layoutRootId, branches);

    // Build visual spanning tree
    const placed = new Set();
    const attachedAsSpouse = new Set();
    const attachedAsCoParent = new Set();
    const treeChildren = new Map();
    const attachedPartners = new Map();
    const extraParentLinks = [];

    const queue = [layoutRootId];
    placed.add(layoutRootId);
    while (queue.length) {
      const curId = queue.shift();
      const partnerList = [];
      for (const u of graph.unionsOf.get(curId) || []) {
        const spId = String(u.partnerId);
        if (!placed.has(spId) && graph.byId.has(spId)) {
          placed.add(spId);
          attachedAsSpouse.add(spId);
          partnerList.push({ person: graph.byId.get(spId), union: u, isUnion: true });
        }
      }
      const kids = [];
      const addKid = (kid) => {
        const kidId = String(kid.id);
        if (placed.has(kidId)) return;
        placed.add(kidId);
        kids.push(kid);
        queue.push(kidId);
        const pInfo = graph.parentsOf.get(kidId);
        if (pInfo) {
          for (const otherId of [pInfo.fatherId, pInfo.motherId]) {
            if (!otherId || otherId === curId || !graph.byId.has(otherId)) continue;
            if (!placed.has(otherId)) {
              placed.add(otherId);
              attachedAsCoParent.add(otherId);
              partnerList.push({ person: graph.byId.get(otherId), union: null, isUnion: false });
            }
            extraParentLinks.push({ parentId: otherId, childId: kidId });
          }
        }
      };
      for (const kid of graph.paternalChildrenOf.get(curId) || []) addKid(kid);
      for (const kid of graph.childrenOf.get(curId) || []) {
        const pInfo = graph.parentsOf.get(String(kid.id));
        if (!pInfo?.fatherId || attachedAsSpouse.has(pInfo.fatherId) || attachedAsCoParent.has(pInfo.fatherId)) addKid(kid);
      }
      for (const pt of partnerList) {
        const ptId = String(pt.person.id);
        for (const kid of graph.childrenOf.get(ptId) || []) {
          const pInfo = graph.parentsOf.get(String(kid.id));
          if (!pInfo?.fatherId || pInfo.fatherId === ptId || pInfo.fatherId === curId) addKid(kid);
        }
      }
      attachedPartners.set(
        curId,
        partnerList.filter(({ person, isUnion }) => !isUnion || K.normSex(person) !== "F" || String(person.id) === chosenPatriarchId),
      );
      treeChildren.set(curId, kids);
    }

    const unlinkedPeople = graph.list.filter((p) => !placed.has(String(p.id)));
    updateUnlinkedUi(unlinkedPeople, state);

    const mode = getLayoutMode(placed.size);
    const svg = document.getElementById("tree-svg");
    if (svg) svg.setAttribute("data-layout-mode", mode);

    if (mode === "radial" || mode === "fan") {
      renderRadialOrFan(mode, group, defs, layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state);
    } else {
      renderScheme(group, defs, layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state, placed.size);
    }
  }

  function expandBranchPath(personId) {
    const people = window.FTAppState?.getPeople?.() || [];
    const K = window.FTKinship;
    if (!K || !people.length) return;
    const graph = K.buildGraph(people);
    const seen = new Set();
    let cur = String(personId);
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      collapsedSet.delete(cur);
      const pInfo = graph.parentsOf.get(cur);
      cur = pInfo?.fatherId || pInfo?.legacyParentId || pInfo?.motherId || null;
    }
  }

  window.FT = window.FT || {};
  window.FT.renderTree = render;
  window.FTLayout = {
    getMode: () => getLayoutMode(window.FT_LAST_COUNT || 0),
    setMode: setLayoutMode,
    getActiveBranch: () => activeBranchFilter,
    highlightBranch: (founderId) => {
      activeBranchFilter = activeBranchFilter === founderId ? null : founderId || null;
      if (activeBranchFilter) collapsedSet.delete(String(activeBranchFilter));
      window.FTApp?.redraw?.();
      return activeBranchFilter;
    },
    clearHighlight: () => {
      activeBranchFilter = null;
      window.FTApp?.redraw?.();
    },
    expandBranchPath,
    toggleExpandAll: () => {
      if (collapsedSet.size > 0) {
        collapsedSet.clear();
      } else {
        autoCollapsedForRoot = null; // triggers fresh smart collapse
      }
      window.FTApp?.redraw?.();
      window.FTApp?.pz?.layout?.("fit");
    },
  };
})();
