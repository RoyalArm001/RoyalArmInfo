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
  const { width, height, step: GAP_Y, partnerStep: SPOUSE_GAP } = window.FTScheme;
  const HALF_CARD = width / 2, CARD_BOTTOM = height / 2;
  const SHIFT = { x: 340, y: 520 };
  window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y };

  const collapsedSet = new Set();
  let autoCollapsedForRoot = null;
  let foldableIds = [];
  let activeBranchFilter = null; // founderId or null
  let viewOnlyBranchKey = null; // strict view-only lineage key or null
  let pinnedLoadedFor = null; // track which userId's saved pin was restored
  let userSelectedLayout = null;
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved === "radial" || saved === "fan" || saved === "scheme") userSelectedLayout = saved;
  } catch {}

  function pinnedLineageStorageKey() {
    const sess = window.FTAppState?.getSession?.() || null;
    const uid = sess?.user?.id || sess?.userId || sess?.id || "default";
    return `ft_pinned_lineage_v1_${String(uid)}`;
  }
  function loadPinnedLineage() {
    if (document.body?.dataset?.shareMode) return null;
    try { return localStorage.getItem(pinnedLineageStorageKey()) || null; } catch { return null; }
  }
  function savePinnedLineage(key) {
    if (document.body?.dataset?.shareMode) return;
    try {
      const k = pinnedLineageStorageKey();
      if (key) localStorage.setItem(k, String(key));
      else localStorage.removeItem(k);
    } catch {}
  }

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
    else window.FTApp?.pz?.reset?.();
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
      const showExp = mode === "scheme" && foldableIds.length > 0;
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

  function addRipBadge(parent, x, y, cls = "rip-badge") {
    const g = el("g");
    g.setAttribute("class", cls);
    g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    g.setAttribute("aria-hidden", "true");
    const compact = cls === "r-rip-badge";
    const w = compact ? 33 : 40;
    const h = compact ? 13 : 16;
    const rect = el("rect");
    rect.setAttribute("x", String(-w / 2));
    rect.setAttribute("y", String(-h / 2));
    rect.setAttribute("width", String(w));
    rect.setAttribute("height", String(h));
    rect.setAttribute("rx", String(h / 2));
    const txt = el("text");
    txt.setAttribute("text-anchor", "middle");
    txt.setAttribute("dominant-baseline", "central");
    txt.setAttribute("y", "0.3");
    txt.textContent = "† RIP";
    g.append(rect, txt);
    parent.appendChild(g);
    return g;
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
    const nodeDepth = options.depth ?? 0;
    const isGoldenHeir = !isPatriarch && nodeDepth >= 1 && nodeDepth <= 3 && K.normSex(p) === "M" && dCount > 0;
    g.setAttribute(
      "class",
      "node" +
        (deceased ? " deceased" : "") +
        (isPatriarch ? " is-patriarch" : "") +
        (isGoldenHeir ? " is-golden-heir" : "") +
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
    const generation = (options.depth ?? 0) + 1;
    const headLabel = isPatriarch ? tr(viewOnlyBranchKey ? "branchFounder" : "patriarch") : "";
    const label = [fullName, dates, tr("generationFmt", generation), headLabel, dCount ? tr("descendants") + " · " + dCount : ""].filter(Boolean).join(" · ");
    g.style.setProperty("--branch", color);
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", label);
    const title = el("title");
    title.textContent = label;
    g.appendChild(title);

    const surface = el("rect");
    surface.setAttribute("class", "person-surface");
    surface.setAttribute("x", -HALF_CARD);
    surface.setAttribute("y", -CARD_BOTTOM);
    surface.setAttribute("width", width);
    surface.setAttribute("height", height);
    surface.setAttribute("rx", "18");
    g.appendChild(surface);

    const avatarX = 40 - HALF_CARD;
    const portrait = el("g");
    portrait.setAttribute("transform", "translate(" + avatarX + ",0)");
    g.appendChild(portrait);
    const circle = el("circle");
    circle.setAttribute("class", "portrait");
    circle.setAttribute("r", "25");
    portrait.appendChild(circle);
    const initials = [first, last].filter(Boolean).map(s => Array.from(s)[0]).join("").toUpperCase();
    addText(portrait, "monogram", 0, initials);
    if (!isPatriarch) {
      const gen = addText(g, "scheme-generation", 31, tr("generationShort", generation), HALF_CARD - 12, "end");
      gen.setAttribute("aria-hidden", "true");
    }

    const photo = resolvePhotoUrl(pickPhoto(p));
    if (photo) {
      const cid = "portrait-" + ctx.nodeIdx;
      const cp = el("clipPath");
      cp.id = cid;
      const mask = el("circle");
      mask.setAttribute("cy", "0");
      mask.setAttribute("r", "22");
      cp.appendChild(mask);
      defs.appendChild(cp);
      const img = el("image");
      img.setAttribute("href", photo);
      img.setAttribute("x", "-22");
      img.setAttribute("y", "-22");
      img.setAttribute("width", "44");
      img.setAttribute("height", "44");
      img.setAttribute("preserveAspectRatio", "xMidYMid slice");
      img.setAttribute("clip-path", `url(#${cid})`);
      img.addEventListener("error", () => img.remove());
      portrait.appendChild(img);
    }
    ctx.nodeIdx++;

    const lines = [["given-name", first], ["family-name", last], ["life-dates", dates]].filter(([, v]) => v);
    lines.forEach(([type, value], i) => {
      const ly = (i - (lines.length - 1) / 2) * 21;
      const text = addText(g, type, ly, value, -36, "start");
      const max = HALF_CARD + 22;
      measureCtx.font = (type === "given-name" ? "700 17px" : "500 14px") + " system-ui, sans-serif";
      const len = measureCtx.measureText(value).width;
      if (len > max) {
        text.textContent = fitName(value, type, max * 1.1);
        text.setAttribute("textLength", max);
        text.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    });

    if (deceased) {
      addRipBadge(g, HALF_CARD - 22, -CARD_BOTTOM, "rip-badge");
    }

    if (isPatriarch) {
      const badge = el("g");
      badge.setAttribute("class", "patriarch-badge");
      badge.setAttribute("transform", "translate(0," + -CARD_BOTTOM + ")");
      const rect = el("rect");
      rect.setAttribute("x", "-68");
      rect.setAttribute("y", "-14");
      rect.setAttribute("width", "136");
      rect.setAttribute("height", "28");
      rect.setAttribute("rx", "14");
      const crown = el("path");
      crown.setAttribute("d", "M-51 -4l4 3 4-6 4 6 4-3-2 9h-12z M-48 8h10");
      badge.append(rect, crown);
      addText(badge, "head-label", 0, headLabel, 10);
      g.appendChild(badge);
    } else if (showCollapse && dCount > 0) {
      const btn = el("g");
      btn.setAttribute("class", "collapse-badge" + (isCollapsed ? " is-collapsed" : ""));
      btn.setAttribute("transform", `translate(0,${CARD_BOTTOM})`);
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");
      btn.setAttribute("aria-expanded", String(!isCollapsed));
      const hint = tr(isCollapsed ? "expandBranch" : "collapseBranch") + " · " + fullName + " · " + tr("descendants") + " " + dCount;
      btn.setAttribute("aria-label", hint);
      const tip = el("title");
      tip.textContent = hint;
      const w = Math.max(60, 41 + String(dCount).length * 9);
      const rect = el("rect");
      rect.setAttribute("x", -w / 2);
      rect.setAttribute("y", "-14");
      rect.setAttribute("width", w);
      rect.setAttribute("height", "28");
      rect.setAttribute("rx", "14");
      const arrow = el("path");
      arrow.setAttribute("d", isCollapsed ? "M-5 -2L0 3L5 -2" : "M-5 2L0 -3L5 2");
      arrow.setAttribute("transform", "translate(" + (15 - w / 2) + ",0)");
      btn.append(tip, rect, arrow);
      addText(btn, "collapse-label", 0, String(dCount), 9);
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
    }

    const canQuick = typeof state?.canQuickEdit === "function" && state.canQuickEdit(p);
    if (canQuick) {
      const actions = quickActions(p, isPatriarch, state);
      actions.setAttribute("transform", "translate(12," + -CARD_BOTTOM + ")");
      actions.firstElementChild.setAttribute("transform", "translate(-104,0)");
      actions.lastElementChild.setAttribute("transform", "translate(80,0)");
      g.appendChild(actions);
    }

    function select() {
      if (window.FTApp?.pz?.isOverview?.()) {
        window.FTApp.focusPerson(id);
        return;
      }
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

  // Sleek circular / medallion node with 100% upright horizontal Armenian label for Radial & Fan modes
  function buildRadialNode(ctx, id, x, y, angleRad, depth, isHighlighted, dimActive, isGoldenHeir = false, opts = {}) {
    const { graph, K, chosenPatriarchId, colorOf, descCount, state } = ctx;
    const p = graph.byId.get(id);
    if (!p) return null;
    const isPatriarch = id === chosenPatriarchId;
    const deceased = K.isDeceased(p);
    const color = isGoldenHeir ? "#f5c96a" : colorOf(id);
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
        (isGoldenHeir ? " is-golden-heir" : "") +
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
      if (deceased) addRipBadge(g, 0, -35, "rip-badge");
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
      if (deceased) {
        addRipBadge(g, pillW / 2 - 22, -pillH / 2, "rip-badge");
      }
    } else {
      // Sleek dot node + auto-flipped outward Armenian label (NEVER upside down!)
      const r = depth === 2 ? 11 : dCount > 0 ? 7.5 : 5.6;
      const hit = el("circle");
      hit.setAttribute("class", "r-hit");
      hit.setAttribute("r", String(Math.max(16, r + 8)));
      if (isGoldenHeir) {
        const goldRing = el("circle");
        goldRing.setAttribute("class", "r-gold-ring");
        goldRing.setAttribute("r", String(r + (deceased ? 6.2 : 4.2)));
        g.appendChild(goldRing);
      }
      if (deceased) {
        const memRing = el("circle");
        memRing.setAttribute("class", "r-rip-ring");
        memRing.setAttribute("r", String(r + 3.6));
        g.appendChild(memRing);
      }
      const ring = el("circle");
      ring.setAttribute("class", "r-dot");
      ring.setAttribute("r", String(r));
      g.append(hit, ring);

      // 100% horizontal upright label (zero head-tilting!) aligned left/right of dot
      const dir = opts.labelDir === -1 || opts.labelDir === 1
        ? opts.labelDir
        : (Math.cos(angleRad) < -0.02 ? -1 : 1);
      const flip = dir < 0;
      const anchor = flip ? "end" : "start";
      const ripOffset = deceased ? 36 : 0;
      const offset = flip ? -(r + 6 + ripOffset) : r + 6 + ripOffset;
      const display = (first || fullName) + (depth === 2 && dCount > 0 ? ` (${dCount})` : "");
      const labelY = Number.isFinite(opts.labelY) ? opts.labelY : 0;

      const txtG = el("g");
      if (labelY) txtG.setAttribute("transform", `translate(0,${labelY.toFixed(1)})`);
      if (deceased) {
        const bx = flip ? -(r + 5 + 16.5) : (r + 5 + 16.5);
        addRipBadge(txtG, bx, 0, "r-rip-badge");
      }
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
    const renderChildren = new Map();
    const tuckedDaughters = new Map(); // fatherId -> leaf daughters in Gens 1..5 kept beside father

    function dfsCount(id, d) {
      depths.set(id, d);
      if (d > maxDepth) maxDepth = d;
      if (!nodesByDepth.has(d)) nodesByDepth.set(d, []);
      nodesByDepth.get(d).push(id);
      const allKids = treeChildren.get(id) || [];
      const bKids = [];
      const tDaughters = [];
      let totalDesc = 0;
      for (const k of allKids) {
        const kidId = String(k.id);
        const kidSubKids = treeChildren.get(kidId) || [];
        const isLeafDaughterInGen1to5 = d + 1 <= 4 && K.normSex(k) === "F" && kidSubKids.length === 0;
        if (isLeafDaughterInGen1to5) {
          tDaughters.push(k);
          descCount.set(kidId, 0);
          totalDesc += 1;
        } else {
          bKids.push(k);
        }
      }
      if (tDaughters.length) tuckedDaughters.set(id, tDaughters);
      renderChildren.set(id, bKids);
      if (!bKids.length) {
        descCount.set(id, totalDesc);
        leafWeight.set(id, 1);
        return { desc: totalDesc, w: 1 };
      }
      let w = 0;
      for (const k of bKids) {
        const res = dfsCount(String(k.id), d + 1);
        totalDesc += 1 + res.desc;
        w += res.w;
      }
      descCount.set(id, totalDesc);
      // Slight minimum cushion so small branches stay clearly visible
      const finalW = Math.max(w, d === 1 ? 6 : 1);
      leafWeight.set(id, finalW);
      return { desc: totalDesc, w: finalW };
    }
    dfsCount(layoutRootId, 0);

    // Angular range: 360° for radial, 174° upward arch for botanical fan (clean lifted tips)
    const startTotal = isFan ? -Math.PI * 0.965 : -Math.PI / 2;
    const spanTotal = isFan ? Math.PI * 0.93 : Math.PI * 2;
    const majorGap = isFan ? 0.022 : 0.032; // clean visual slice between main branches!

    const rootKids = renderChildren.get(layoutRootId) || [];
    const branchAngles = new Map();
    const totalWeight = rootKids.reduce((s, c) => s + (leafWeight.get(String(c.id)) || 1), 0) || 1;
    const usableSpan = spanTotal - majorGap * (isFan ? Math.max(0, rootKids.length - 1) : rootKids.length);

    function assignAngles(id, aStart, aEnd) {
      const mid = (aStart + aEnd) / 2;
      branchAngles.set(id, mid);
      const kids = renderChildren.get(id) || [];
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

    // Adaptive ring radii with generous step height so horizontal 0° labels stagger cleanly without overlap!
    const R = [0];
    const minChordByDepth = (d) => {
      if (d === 1) return isFan ? 168 : 196;
      if (d === 2) return 108;
      if (d === 3) return 68;
      return 52;
    };
    const minStepByDepth = (d) => {
      if (d === 1) return Math.max(isFan ? 360 : 320, rootKids.length * (isFan ? 82 : 48));
      if (d === 2) return 300;
      if (d === 3) return 280;
      return 260;
    };
    for (let d = 1; d <= maxDepth; d++) {
      const list = nodesByDepth.get(d) || [];
      const neededByCount = (list.length * minChordByDepth(d)) / (spanTotal * 0.86);
      const r = Math.max(R[d - 1] + minStepByDepth(d), neededByCount);
      R.push(r);
    }

    // Relax Ring 1 horizontal pill angles so skewed subtrees (e.g. 169 vs 3 vs 1)
    // NEVER stack pills on top of each other, while preserving clockwise order & outer slices.
    const ring1PillAngles = new Map();
    if (rootKids.length > 0) {
      const items = rootKids.map((son) => {
        const sid = String(son.id);
        const [first] = splitName2(K.getFullName(son));
        const dCount = descCount.get(sid) || 0;
        const w = Math.max(122, Math.min(182, (first.length + (dCount ? 5 : 1)) * 10 + 28)) + 26;
        const h = (son.birthYear ? 48 : 38) + (K.isDeceased(son) ? 28 : 20);
        return { id: sid, ang: branchAngles.get(sid) ?? startTotal, w, h };
      });
      const fanMin = startTotal + 0.04;
      const fanMax = startTotal + spanTotal - 0.04;
      const boxesOverlap = (a, b, rad) => {
        const ax = rad * Math.cos(a.ang), ay = rad * Math.sin(a.ang);
        const bx = rad * Math.cos(b.ang), by = rad * Math.sin(b.ang);
        return Math.abs(ax - bx) < (a.w + b.w) / 2 && Math.abs(ay - by) < (a.h + b.h) / 2;
      };
      const relaxRing1 = (rad) => {
        // Keep items strictly sorted clockwise so relaxation NEVER crosses branches.
        items.sort((a, b) => a.ang - b.ang);
        const minGapAng = (a, b, r) => {
          const mid = (a.ang + b.ang) / 2;
          const tx = Math.abs(-Math.sin(mid));
          const ty = Math.abs(Math.cos(mid));
          const need = (tx * (a.w + b.w) + ty * (a.h + b.h)) / 2;
          return need / Math.max(120, r);
        };
        for (let pass = 0; pass < 200; pass++) {
          let moved = false;
          const step = pass < 90 ? 0.03 : 0.012;
          const count = isFan ? items.length - 1 : items.length;
          for (let i = 0; i < count; i++) {
            const j = (i + 1) % items.length;
            if (i === j) break;
            if (!boxesOverlap(items[i], items[j], rad)) continue;
            // Push apart strictly in their sorted order (prevents inversion/crossing).
            items[i].ang -= step;
            items[j].ang += step;
            moved = true;
          }
          // Enforce monotonic clockwise ordering (never let sibling i cross sibling i+1)
          for (let i = 0; i < items.length - 1; i++) {
            if (items[i + 1].ang <= items[i].ang + 0.02) {
              const mid = (items[i].ang + items[i + 1].ang) / 2;
              const mg = Math.max(0.03, minGapAng(items[i], items[i + 1], rad) * 0.25);
              items[i].ang = mid - mg / 2;
              items[i + 1].ang = mid + mg / 2;
              moved = true;
            }
          }
          if (isFan) {
            for (const it of items) {
              if (it.ang < fanMin) it.ang = fanMin;
              if (it.ang > fanMax) it.ang = fanMax;
            }
            for (let i = 1; i < items.length; i++) {
              if (items[i].ang < items[i - 1].ang + 0.02) {
                items[i].ang = Math.min(fanMax, items[i - 1].ang + 0.02);
              }
            }
            for (let i = items.length - 2; i >= 0; i--) {
              if (items[i].ang > items[i + 1].ang - 0.02) {
                items[i].ang = Math.max(fanMin, items[i + 1].ang - 0.02);
              }
            }
          }
          if (!moved) {
            // Final verification across ALL pairs (including non-adjacent)
            let anyHit = false;
            for (let i = 0; i < items.length && !anyHit; i++) {
              for (let j = i + 1; j < items.length; j++) {
                if (boxesOverlap(items[i], items[j], rad)) { anyHit = true; break; }
              }
            }
            return !anyHit;
          }
        }
        return false;
      };
      for (let grow = 0; grow < 8; grow++) {
        if (relaxRing1(R[1])) break;
        R[1] += 75;
        for (let d = 2; d <= maxDepth; d++) R[d] += 75;
      }
      for (const it of items) ring1PillAngles.set(it.id, it.ang);
    }

    // Relax outer dot rings (d >= 2) so tight sibling clusters spread comfortably for upright horizontal labels.
    for (let d = 2; d <= maxDepth; d++) {
      const ids = [...(nodesByDepth.get(d) || [])].sort((a, b) => (branchAngles.get(a) ?? 0) - (branchAngles.get(b) ?? 0));
      if (ids.length < 2) continue;
      const minChord = d === 2 ? 56 : d === 3 ? 40 : 34;
      let minArc = minChord / Math.max(120, R[d]);
      const maxArc = (spanTotal - 0.06) / ids.length;
      if (minArc > maxArc) {
        const neededR = (ids.length * minChord) / Math.max(0.5, spanTotal - 0.08);
        const delta = neededR - R[d];
        for (let k = d; k <= maxDepth; k++) R[k] += delta;
        minArc = minChord / Math.max(120, R[d]);
      }
      const arr = ids.map((id) => ({ id, ang: branchAngles.get(id) ?? startTotal }));
      const lo = startTotal + 0.02;
      const hi = startTotal + spanTotal - 0.02;
      for (let pass = 0; pass < 48; pass++) {
        let moved = false;
        const n = arr.length;
        const pairs = isFan ? n - 1 : n;
        for (let i = 0; i < pairs; i++) {
          const j = (i + 1) % n;
          if (i === j) break;
          let diff = arr[j].ang - arr[i].ang;
          if (j === 0) diff += Math.PI * 2;
          if (diff < minArc) {
            const push = (minArc - diff) * 0.52;
            arr[i].ang -= push;
            arr[j].ang += push;
            moved = true;
          }
        }
        if (isFan) {
          for (const it of arr) {
            if (it.ang < lo) it.ang = lo;
            if (it.ang > hi) it.ang = hi;
          }
        }
        if (!moved) break;
      }
      for (const it of arr) branchAngles.set(it.id, it.ang);
    }

    // Measure horizontal label width once via shared offscreen canvas so upright labels NEVER overlap!
    const measureRadialWidth = (text, cls) => {
      if (!measureCtx) return String(text || "").length * 6.5;
      measureCtx.font = cls === "r-label-mid"
        ? '700 13.5px system-ui, "Segoe UI", sans-serif'
        : cls === "r-label-parent"
          ? '650 12px system-ui, "Segoe UI", sans-serif'
          : '500 11px system-ui, "Segoe UI", sans-serif';
      return Math.ceil(measureCtx.measureText(String(text || "")).width);
    };

    const pos = new Map();
    const angleOf = new Map();
    const labelSpec = new Map(); // id -> { dir: 1|-1, labelY: number }
    const placedBoxes = []; // { x1, y1, x2, y2 }
    const boxesHit = (b1, b2) => b1.x1 < b2.x2 && b1.x2 > b2.x1 && b1.y1 < b2.y2 && b1.y2 > b2.y1;
    const calcOverlapArea = (b1, b2) => {
      const ix = Math.min(b1.x2, b2.x2) - Math.max(b1.x1, b2.x1);
      if (ix <= 0) return 0;
      const iy = Math.min(b1.y2, b2.y2) - Math.max(b1.y1, b2.y1);
      return iy > 0 ? ix * iy : 0;
    };

    // Place Patriarch (d=0) and Founder Pills (d=1) first & reserve their bounding boxes
    pos.set(layoutRootId, { x: 0, y: 0, r: 0, angle: branchAngles.get(layoutRootId) ?? 0, depth: 0 });
    angleOf.set(layoutRootId, branchAngles.get(layoutRootId) ?? 0);
    const rootDaughters = tuckedDaughters.get(layoutRootId) || [];
    placedBoxes.push({ x1: -90, y1: -90, x2: 90, y2: rootDaughters.length ? 115 : 90 });

    for (const sid of (nodesByDepth.get(1) || [])) {
      const s = String(sid);
      const a = ring1PillAngles.has(s) ? ring1PillAngles.get(s) : (branchAngles.get(s) ?? 0);
      const r = R[1] || 0;
      const x = r * Math.cos(a), y = r * Math.sin(a);
      pos.set(s, { x, y, r, angle: a, depth: 1 });
      angleOf.set(s, a);
      const sp = graph.byId.get(s);
      const [first] = splitName2(K.getFullName(sp));
      const dCount = descCount.get(s) || 0;
      const pillW = Math.max(122, Math.min(182, (first.length + (dCount ? 5 : 1)) * 10 + 28));
      const pillH = sp?.birthYear ? 48 : 38;
      const td = tuckedDaughters.get(s) || [];
      const extraBottom = td.length ? 42 : 12;
      placedBoxes.push({
        x1: x - Math.max(pillW / 2, td.length * 35) - 6,
        y1: y - pillH / 2 - (K.isDeceased(sp) ? 14 : 6),
        x2: x + Math.max(pillW / 2, td.length * 35) + 6,
        y2: y + pillH / 2 + extraBottom,
      });
    }

    // Reserve approximate ring label boxes at x = 0 so d >= 2 labels stay cleanly off them
    for (let d = 2; d <= maxDepth; d++) {
      placedBoxes.push({ x1: -95, y1: -R[d] - 32, x2: 95, y2: -R[d] + 4 });
    }

    // Place d >= 2 nodes ring-by-ring with collision-aware radial tiers so ALL horizontal labels read cleanly!
    const drCandidates = [0, -24, 24, -48, 48, -72, 72, -96, 96];
    const bandMin = new Map([[0, 0], [1, R[1] || 0]]);
    const bandMax = new Map([[0, 0], [1, R[1] || 0]]);

    for (let d = 2; d <= maxDepth; d++) {
      const ids = [...(nodesByDepth.get(d) || [])];
      // Parents/branch heads first so they anchor closer to the base ring R[d]
      ids.sort((a, b) => {
        const da = (descCount.get(a) || 0) > 0 ? 0 : 1;
        const db = (descCount.get(b) || 0) > 0 ? 0 : 1;
        if (da !== db) return da - db;
        return (branchAngles.get(a) ?? 0) - (branchAngles.get(b) ?? 0);
      });
      const baseR = R[d] || 0;
      const minAllowR = d === 2 ? Math.max((bandMax.get(1) || 0) + 120, baseR - 98) : Math.max((bandMax.get(d - 1) || 0) + 68, baseR - 102);
      let dMin = Infinity, dMax = -Infinity;

      for (const id of ids) {
        const p = graph.byId.get(id);
        const a = branchAngles.get(id) ?? 0;
        const dCount = descCount.get(id) || 0;
        const dead = K.isDeceased(p);
        const dotR = d === 2 ? 11 : dCount > 0 ? 7.5 : 5.6;
        const [first] = splitName2(K.getFullName(p));
        const display = (first || K.getFullName(p)) + (d === 2 && dCount > 0 ? ` (${dCount})` : "");
        const cls = d === 2 ? "r-label-mid" : dCount > 0 ? "r-label-parent" : "r-label";
        const tw = measureRadialWidth(display, cls);
        const ripW = dead ? 36 : 0;
        const naturalDir = Math.cos(a) < -0.02 ? -1 : 1;
        const tdList = tuckedDaughters.get(id) || [];
        const labelY = tdList.length ? -3 : 0;
        const maxDTw = tdList.reduce((mx, dg) => {
          const [df] = splitName2(K.getFullName(dg));
          const lbl = (K.isDeceased(dg) ? "† " : "") + (df || K.getFullName(dg));
          return Math.max(mx, measureRadialWidth(lbl, "r-label") + 16);
        }, 0);
        const extRightOrLeft = Math.max(dotR + 7 + ripW + tw + 4, maxDTw);
        const topPad = Math.max(dotR + 4, 10 - labelY);
        const botPad = tdList.length ? 15 + (tdList.length - 1) * 14 + 10 : Math.max(dotR + 4, 10 + labelY);

        let best = null;
        let bestOverlap = Infinity;
        const dirTries = Math.abs(Math.cos(a)) < 0.35 ? [naturalDir, -naturalDir] : [naturalDir];

        outerTry:
        for (const tryDir of dirTries) {
          for (const dr of drCandidates) {
            const rr = Math.max(minAllowR, baseR + dr);
            const cx = rr * Math.cos(a);
            const cy = rr * Math.sin(a);
            const box = tryDir > 0
              ? { x1: cx - dotR - 4, y1: cy - topPad, x2: cx + extRightOrLeft, y2: cy + botPad }
              : { x1: cx - extRightOrLeft, y1: cy - topPad, x2: cx + dotR + 4, y2: cy + botPad };
            let overlap = 0;
            for (const pb of placedBoxes) {
              if (boxesHit(box, pb)) overlap += calcOverlapArea(box, pb);
              if (overlap >= bestOverlap) break;
            }
            if (overlap === 0) {
              best = { rr, cx, cy, dir: tryDir, box };
              bestOverlap = 0;
              break outerTry;
            }
            if (overlap < bestOverlap) {
              bestOverlap = overlap;
              best = { rr, cx, cy, dir: tryDir, box };
            }
          }
        }
        const chosen = best || { rr: baseR, cx: baseR * Math.cos(a), cy: baseR * Math.sin(a), dir: naturalDir, box: null };
        pos.set(id, { x: chosen.cx, y: chosen.cy, r: chosen.rr, angle: a, depth: d });
        angleOf.set(id, a);
        labelSpec.set(id, { dir: chosen.dir, labelY });
        if (chosen.box) placedBoxes.push(chosen.box);
        if (chosen.rr < dMin) dMin = chosen.rr;
        if (chosen.rr > dMax) dMax = chosen.rr;
      }
      bandMin.set(d, Number.isFinite(dMin) ? dMin : baseR);
      bandMax.set(d, Number.isFinite(dMax) ? dMax : baseR);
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

    // Build SVG layer order (generation color bands at very back)
    const gZones = el("g"); gZones.setAttribute("class", "gen-zones");
    const gRings = el("g"); gRings.setAttribute("class", "gen-rings");
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gLabels = el("g"); gLabels.setAttribute("class", "branch-banners");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gZones, gRings, gLabels, gLinks, gNodes);

    // Compute generation zone boundaries: Zone 1 fills central royal court 0..R[1], outer zones frame staggered Gen 3+ rings
    const zoneBands = [[0, R[1] || 320, 1]];
    let prevOut = R[1] || 320;
    for (let d = 2; d <= maxDepth; d++) {
      const rOut = d < maxDepth
        ? Math.round(((bandMax.get(d) ?? R[d]) + (bandMin.get(d + 1) ?? R[d + 1])) / 2)
        : Math.round((bandMax.get(d) ?? R[d]) + 95);
      zoneBands.push([prevOut, rOut, Math.min(d, 7)]);
      prevOut = rOut;
    }

    // Subtle colored concentric generation zone bands + guides + labels
    for (let i = zoneBands.length - 1; i >= 0; i--) {
      const [rIn, rOut, zoneIdx] = zoneBands[i];
      if (!isFan) {
        const band = el("path");
        band.setAttribute("class", `gen-zone gen-zone-${zoneIdx}`);
        band.setAttribute("fill-rule", "evenodd");
        const outerPath = `M 0 ${-rOut} A ${rOut} ${rOut} 0 1 0 0 ${rOut} A ${rOut} ${rOut} 0 1 0 0 ${-rOut} Z`;
        const innerPath = rIn > 0
          ? ` M 0 ${-rIn} A ${rIn} ${rIn} 0 1 1 0 ${rIn} A ${rIn} ${rIn} 0 1 1 0 ${-rIn} Z`
          : "";
        band.setAttribute("d", outerPath + innerPath);
        gZones.appendChild(band);
      } else {
        const a1 = -Math.PI * 0.985, a2 = -Math.PI * 0.015;
        const ox1 = rOut * Math.cos(a1), oy1 = rOut * Math.sin(a1);
        const ox2 = rOut * Math.cos(a2), oy2 = rOut * Math.sin(a2);
        const band = el("path");
        band.setAttribute("class", `gen-zone gen-zone-${zoneIdx}`);
        if (rIn > 0) {
          const ix1 = rIn * Math.cos(a1), iy1 = rIn * Math.sin(a1);
          const ix2 = rIn * Math.cos(a2), iy2 = rIn * Math.sin(a2);
          band.setAttribute("d", `M ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${rOut} ${rOut} 0 0 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)} L ${ix2.toFixed(1)} ${iy2.toFixed(1)} A ${rIn} ${rIn} 0 0 0 ${ix1.toFixed(1)} ${iy1.toFixed(1)} Z`);
        } else {
          band.setAttribute("d", `M 0 0 L ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${rOut} ${rOut} 0 0 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)} Z`);
        }
        gZones.appendChild(band);
      }
    }
    for (let d = 1; d <= maxDepth; d++) {
      const zoneIdx = Math.min(d, 7);
      if (!isFan) {
        const c = el("circle");
        c.setAttribute("class", `gen-ring gen-ring-${zoneIdx}` + (d === 1 ? " is-primary" : ""));
        c.setAttribute("cx", String(cx));
        c.setAttribute("cy", String(cy));
        c.setAttribute("r", String(R[d]));
        gRings.appendChild(c);
        const lbl = el("text");
        lbl.setAttribute("class", `gen-ring-label gen-ring-label-${zoneIdx}`);
        lbl.setAttribute("x", "0");
        lbl.setAttribute("y", String(d === 1 ? -R[1] - 48 : -(R[d]) - 14));
        lbl.setAttribute("text-anchor", "middle");
        lbl.textContent = tr("generationFmt", d + 1);
        gRings.appendChild(lbl);
      } else {
        const a1 = -Math.PI * 0.985, a2 = -Math.PI * 0.015;
        const x1 = R[d] * Math.cos(a1), y1 = R[d] * Math.sin(a1);
        const x2 = R[d] * Math.cos(a2), y2 = R[d] * Math.sin(a2);
        const path = el("path");
        path.setAttribute("class", `gen-ring gen-ring-${zoneIdx}` + (d === 1 ? " is-primary" : ""));
        path.setAttribute("d", `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R[d]} ${R[d]} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`);
        gRings.appendChild(path);
        const lbl = el("text");
        lbl.setAttribute("class", `gen-ring-label gen-ring-label-${zoneIdx}`);
        lbl.setAttribute("x", "0");
        lbl.setAttribute("y", String(d === 1 ? -R[1] - 48 : -(R[d]) - 16));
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

    // Helper: golden lineage-continuing sons in Generations 1..4 (NOT Gens 5-6+!)
    const isGoldenHeir = (person, d) =>
      Boolean(person) && d >= 1 && d <= 3 && K.normSex(person) === "M" && (descCount.get(String(person.id)) || 0) > 0;

    // Tapered organic Bézier curves along radial rays!
    const drawnPairs = new Set();
    let pulseIdx = 0;
    for (const [parentId, kids] of renderChildren) {
      const a = pos.get(parentId);
      if (!a) continue;
      for (const kid of kids) {
        const childId = String(kid.id);
        const b = pos.get(childId);
        if (!b) continue;
        drawnPairs.add(`${parentId}->${childId}`);
        const childPerson = graph.byId.get(childId);
        const childDeceased = K.isDeceased(childPerson);
        const golden = isGoldenHeir(childPerson, b.depth);
        const col = golden ? "#f5c96a" : colorOf(childId);
        const d = b.depth;
        const rMid = (a.r + b.r) / 2;
        const cp1x = rMid * Math.cos(a.angle);
        const cp1y = rMid * Math.sin(a.angle);
        const cp2x = (a.r + (b.r - a.r) * 0.56) * Math.cos(b.angle);
        const cp2y = (a.r + (b.r - a.r) * 0.56) * Math.sin(b.angle);
        const dAttr = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)} ${cp2x.toFixed(1)} ${cp2y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        const path = el("path");
        const hi = belongsToHighlight(childId);
        path.setAttribute(
          "class",
          `link r-link r-depth-${Math.min(d, 5)}` +
            (golden ? " is-golden-heir-link" : "") +
            (childDeceased ? " is-deceased-link" : " is-living-link") +
            (dimActive && !hi ? " is-dimmed" : ""),
        );
        path.setAttribute("stroke", childDeceased ? "#ffffff" : col);
        path.setAttribute("d", dAttr);
        gLinks.appendChild(path);

        if (!childDeceased) {
          const pulse = el("path");
          pulse.setAttribute(
            "class",
            `link-flow-pulse r-pulse r-depth-${Math.min(d, 5)}` + (dimActive && !hi ? " is-dimmed" : ""),
          );
          pulse.style.setProperty("--pulse-color", col);
          pulse.style.animationDelay = `-${((pulseIdx++ % 12) * 0.24).toFixed(2)}s`;
          pulse.setAttribute("d", dAttr);
          gLinks.appendChild(pulse);
        }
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
      const golden = isGoldenHeir(graph.byId.get(id), d);
      const spec = labelSpec.get(id) || {};
      const nodeEl = buildRadialNode(ctx, id, pt.x, pt.y, pt.angle, d, hi, dimActive, golden, spec);
      if (nodeEl) gNodes.appendChild(nodeEl);

      // Render tucked leaf daughters (Gens 1..5) right beside their father in 100% upright horizontal layout!
      const dList = tuckedDaughters.get(id) || [];
      if (dList.length) {
        const dir = spec.dir || (Math.cos(pt.angle) < -0.02 ? -1 : 1);
        const flip = dir < 0;
        const canQuickCheck = (person) => typeof state?.canQuickEdit === "function" && state.canQuickEdit(person);
        dList.forEach((dg, idx) => {
          const dgId = String(dg.id);
          const dgDead = K.isDeceased(dg);
          const [dfirst] = splitName2(K.getFullName(dg));
          let dx, dy;
          if (d === 0) {
            dx = pt.x + (idx - (dList.length - 1) / 2) * 78;
            dy = pt.y + 84;
          } else if (d === 1) {
            dx = pt.x + (idx - (dList.length - 1) / 2) * 68;
            dy = pt.y + 38;
          } else {
            dx = pt.x + dir * 13;
            dy = pt.y + 15 + idx * 14;
          }
          const chip = el("g");
          chip.setAttribute("class", "r-daughter-chip" + (dgDead ? " deceased" : "") + (dimActive && !hi ? " is-dimmed" : ""));
          chip.setAttribute("data-person-id", dgId);
          chip.setAttribute("transform", `translate(${dx.toFixed(1)},${dy.toFixed(1)})`);
          chip.setAttribute("role", "button");
          chip.setAttribute("tabindex", "0");
          chip.setAttribute("aria-label", K.getFullName(dg) + (dgDead ? " (†)" : ""));
          chip.style.setProperty("--branch", colorOf(dgId));
          const tip = el("title");
          tip.textContent = K.getFullName(dg) + (dgDead ? " · † RIP" : "");
          const tick = el("path");
          tick.setAttribute("class", "r-daughter-tick" + (dgDead ? " is-deceased-link" : ""));
          tick.setAttribute("d", d <= 1
            ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} L ${dx.toFixed(1)} ${dy.toFixed(1)}`
            : `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} L ${pt.x.toFixed(1)} ${dy.toFixed(1)} L ${dx.toFixed(1)} ${dy.toFixed(1)}`);
          gLinks.appendChild(tick);

          const cdot = el("circle");
          cdot.setAttribute("class", "r-daughter-dot");
          cdot.setAttribute("r", d <= 1 ? "4" : "3.2");
          const labelTxt = (dgDead ? "† " : "") + (dfirst || K.getFullName(dg));
          const ctxt = el("text");
          ctxt.setAttribute("class", "r-daughter-label");
          if (d <= 1) {
            ctxt.setAttribute("text-anchor", "middle");
            ctxt.setAttribute("y", "13");
          } else {
            ctxt.setAttribute("x", flip ? "-7" : "7");
            ctxt.setAttribute("text-anchor", flip ? "end" : "start");
            ctxt.setAttribute("dominant-baseline", "central");
          }
          ctxt.textContent = labelTxt;
          chip.append(tip, cdot, ctxt);
          const openDg = (e) => {
            e.stopPropagation();
            if (canQuickCheck(dg)) state?.onSelect?.(dg);
            else state?.onInfo?.(dg, chip);
          };
          chip.addEventListener("click", openDg);
          chip.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDg(e); }
          });
          gNodes.appendChild(chip);
          extraPos.push([dgId, { x: dx, y: dy }]);
        });
      }

      // Render companion spouses/co-parents as subtle linked dots so zero placed people vanish
      const ptList = attachedPartners.get(id) || [];
      ptList.forEach((entry, idx) => {
        const spId = String(entry.person.id);
        const tang = pt.angle + Math.PI / 2;
        const dist = (d === 0 ? 92 : d === 1 ? 82 : 24) + idx * 18;
        const sx = pt.x + dist * Math.cos(tang);
        const sy = pt.y + dist * Math.sin(tang);
        const link = el("path");
        const unionDeceased = K.isDeceased(graph.byId.get(id)) || K.isDeceased(graph.byId.get(spId));
        link.setAttribute("class", "r-union-link" + (unionDeceased ? " is-deceased-union" : "") + (dimActive && !hi ? " is-dimmed" : ""));
        link.setAttribute("d", `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        gLinks.appendChild(link);
        const spEl = buildRadialNode(ctx, spId, sx, sy, pt.angle, Math.max(2, d + 1), hi, dimActive, false, { labelDir: spec.dir });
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
    foldableIds = [...treeChildren].filter(([id, kids]) =>
      id !== layoutRootId && id !== chosenPatriarchId && kids.length).map(([id]) => id);
    if (autoCollapsedForRoot !== layoutRootId) {
      collapsedSet.clear();
      if (totalCount > 24) for (const id of foldableIds) collapsedSet.add(id);
      autoCollapsedForRoot = layoutRootId;
    }
    for (const id of collapsedSet) if (!treeChildren.get(id)?.length) collapsedSet.delete(id);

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
    function collectVis(id) {
      const kids = collapsedSet.has(id) ? [] : treeChildren.get(id) || [];
      visChildren.set(id, kids);
      for (const k of kids) collectVis(String(k.id));
    }
    collectVis(layoutRootId);
    const pos = window.FTScheme.layout(layoutRootId, visChildren, attachedPartners);
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gUnions = el("g"); gUnions.setAttribute("class", "unions");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gLinks, gUnions, gNodes);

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

    let sPulseIdx = 0;
    function connect(parent, child, secondary = false) {
      const a = pos.get(parent), b = pos.get(child);
      if (!a || !b) return;
      const joint = joined.get(child);
      if (joint !== undefined && secondary) return;
      const x1 = SHIFT.x + (joint ?? a.x), y1 = SHIFT.y + a.y + (joint == null ? CARD_BOTTOM : 0);
      const x2 = SHIFT.x + b.x, y2 = SHIFT.y + b.y;
      const hi = belongsToHighlight(child);
      const childDeceased = K.isDeceased(graph.byId.get(child));
      const col = colorOf(child);
      const path = el("path");
      path.setAttribute(
        "class",
        (secondary ? "coparent-link" : "link s-link") +
          (childDeceased ? " is-deceased-link" : " is-living-link") +
          (dimActive && !hi ? " is-dimmed" : ""),
      );
      path.setAttribute("stroke", childDeceased ? "#ffffff" : col);
      let fullPulseD = "";
      if (secondary) {
        const mid = (y1 + y2 - CARD_BOTTOM) / 2;
        path.setAttribute("d", `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2 - CARD_BOTTOM}`);
      } else {
        // Shared horizontal trunk. A stacked sibling group has its own vertical
        // rail outside the entire subtree, never through another person's card.
        const mid = SHIFT.y + a.y + GAP_Y / 2 + 4;
        const end = b.via == null ? x2 : SHIFT.x + b.via;
        const turn = Math.sign(end - x1) * Math.min(12, Math.abs(end - x1) / 2);
        const d = `M${x1} ${y1} V${mid - Math.abs(turn)} Q${x1} ${mid} ${x1 + turn} ${mid} H${end - turn} Q${end} ${mid} ${end} ${mid + Math.abs(turn)}`;
        if (b.via == null) {
          fullPulseD = d + " V" + (y2 - CARD_BOTTOM);
          path.setAttribute("d", fullPulseD);
        } else {
          const trunk = el("path");
          trunk.setAttribute("class", "s-trunk" + (childDeceased ? " is-deceased-link" : "") + (dimActive && !hi ? " is-dimmed" : ""));
          trunk.setAttribute("d", d + " V" + (y2 - 12));
          gLinks.appendChild(trunk);
          const legD = `M${end} ${y2 - 12} Q${end} ${y2} ${end + 12} ${y2} H${x2 - HALF_CARD}`;
          path.setAttribute("d", legD);
          fullPulseD = d + ` V${y2 - 12} Q${end} ${y2} ${end + 12} ${y2} H${x2 - HALF_CARD}`;
        }
      }
      gLinks.appendChild(path);
      if (!secondary && !childDeceased && fullPulseD) {
        const pulse = el("path");
        pulse.setAttribute("class", "link-flow-pulse s-pulse" + (dimActive && !hi ? " is-dimmed" : ""));
        pulse.style.setProperty("--pulse-color", col);
        pulse.style.animationDelay = `-${((sPulseIdx++ % 12) * 0.24).toFixed(2)}s`;
        pulse.setAttribute("d", fullPulseD);
        gLinks.appendChild(pulse);
      }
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
      if (pos.has(parentId) && pos.has(childId) && !drawnPairs.has(`${parentId}->${childId}`)) {
        connect(parentId, childId, true);
      }
    }

    for (const [id, pt] of pos.entries()) {
      if (!pt.isSpouse || !pt.partnerId) continue;
      const partnerPt = pos.get(pt.partnerId);
      if (!partnerPt) continue;
      const line = el("path");
      const status = pt.union?.status || "married";
      const unionDeceased = K.isDeceased(graph.byId.get(id)) || K.isDeceased(graph.byId.get(pt.partnerId));
      line.setAttribute("class", "union-link" + (status !== "married" ? " is-ended" : "") + (unionDeceased ? " is-deceased-union" : ""));
      line.setAttribute("d", `M ${SHIFT.x + partnerPt.x} ${SHIFT.y + partnerPt.y} L ${SHIFT.x + pt.x} ${SHIFT.y + pt.y}`);
      gUnions.appendChild(line);
    }

    const ctx = {
      graph, K, chosenPatriarchId, colorOf, descCount, state, defs, nodeIdx: 0,
      onToggleCollapse: (toggleId) => {
        if (collapsedSet.has(toggleId)) collapsedSet.delete(toggleId);
        else collapsedSet.add(toggleId);
        window.FTApp?.redraw?.();
        window.FTApp?.pz?.showBranch?.(toggleId, !collapsedSet.has(toggleId));
      },
    };

    for (const [id, pt] of pos.entries()) {
      const hasKids = (treeChildren.get(id)?.length || 0) > 0;
      const nodeEl = buildFullCardNode(ctx, id, SHIFT.x + pt.x, SHIFT.y + pt.y, {
        pt,
        depth: pt.depth,
        isBranchHead: pt.depth === 1,
        isHighlighted: dimActive && belongsToHighlight(id),
        dimActive,
        showCollapse: hasKids && id !== layoutRootId,
        isCollapsed: collapsedSet.has(id),
        onToggleCollapse: ctx.onToggleCollapse,
      });
      if (nodeEl) gNodes.appendChild(nodeEl);
    }

    window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y, mode: "scheme", rootId: layoutRootId };
    window.FT_NODE_POS = new Map([...pos.entries()].map(([id, pt]) => [id, { x: SHIFT.x + pt.x, y: SHIFT.y + pt.y }]));
    window.FT_LAST_COUNT = totalCount;
    syncLayoutUi(totalCount);
  }

  function syncFilterChip(scoped, K, branches) {
    let chip = document.getElementById("lineage-filter-chip");
    if (!scoped) {
      if (chip) chip.hidden = true;
      return;
    }
    if (!chip) {
      chip = document.createElement("div");
      chip.id = "lineage-filter-chip";
      chip.setAttribute("role", "status");
      chip.innerHTML = `<span class="lfc-dot"></span><span class="lfc-text"></span><button type="button" class="lfc-clear"></button>`;
      document.body.appendChild(chip);
      chip.querySelector(".lfc-clear").addEventListener("click", () => {
        window.FTLayout?.clearViewOnlyBranch?.();
      });
    }
    const counted = K?.computeTreeStats
      ? K.computeTreeStats(scoped.people, branches, scoped.rootId).total
      : scoped.people.length;
    chip.hidden = false;
    chip.querySelector(".lfc-dot").style.background = scoped.color || "#55C9A5";
    chip.querySelector(".lfc-text").textContent = `${tr("lineageFilterActive")} ${scoped.name} · ${tr("statsPeopleCount", counted)}`;
    chip.querySelector(".lfc-clear").textContent = `× ${tr("lineageShowAll")}`;
  }

  function render(group, peopleArg, branchesArg, state) {
    if (!group) return;
    group.replaceChildren();
    const K = window.FTKinship;
    if (!K) return;

    const defs = el("defs");
    group.appendChild(defs);

    const fullPeople = Array.isArray(peopleArg) ? peopleArg : [];
    const branches = Array.isArray(branchesArg) ? branchesArg : [];
    const savedRoot = window.FTAppState?.getRootId?.() || null;

    // Restore user's pinned "view only my lineage" selection once per account session.
    const sessKey = pinnedLineageStorageKey();
    if (pinnedLoadedFor !== sessKey) {
      pinnedLoadedFor = sessKey;
      const savedPin = loadPinnedLineage();
      if (savedPin) viewOnlyBranchKey = savedPin;
    }

    let people = fullPeople;
    let effectiveSavedRoot = savedRoot;
    let scoped = null;
    if (viewOnlyBranchKey) {
      scoped = K.filterPeopleByLineage(fullPeople, branches, savedRoot, viewOnlyBranchKey);
      if (scoped && scoped.people.length) {
        people = scoped.people;
        effectiveSavedRoot = scoped.rootId;
      } else {
        viewOnlyBranchKey = null;
        savePinnedLineage(null);
        scoped = null;
      }
    }
    syncFilterChip(scoped, K, branches);

    const graph = K.buildGraph(people);
    const chosenPatriarch = K.pickPatriarch(graph, effectiveSavedRoot);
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
    getViewOnlyBranch: () => viewOnlyBranchKey,
    setViewOnlyBranch: (lineageKey) => {
      const next = lineageKey ? String(lineageKey).trim() : null;
      viewOnlyBranchKey = next || null;
      savePinnedLineage(viewOnlyBranchKey);
      activeBranchFilter = null;
      collapsedSet.clear();
      autoCollapsedForRoot = null;
      window.FTApp?.redraw?.();
      const mode = getLayoutMode(window.FT_LAST_COUNT || 0);
      if (mode === "radial" || mode === "fan") window.FTApp?.pz?.autoFitBottom?.();
      else window.FTApp?.pz?.reset?.();
    },
    clearViewOnlyBranch: () => {
      if (!viewOnlyBranchKey) return;
      viewOnlyBranchKey = null;
      savePinnedLineage(null);
      activeBranchFilter = null;
      collapsedSet.clear();
      autoCollapsedForRoot = null;
      window.FTApp?.redraw?.();
      const mode = getLayoutMode(window.FT_LAST_COUNT || 0);
      if (mode === "radial" || mode === "fan") window.FTApp?.pz?.autoFitBottom?.();
      else window.FTApp?.pz?.reset?.();
    },
    expandBranchPath,
    toggleExpandAll: () => {
      const expand = collapsedSet.size > 0;
      collapsedSet.clear();
      if (!expand) for (const id of foldableIds) collapsedSet.add(id);
      window.FTApp?.redraw?.();
      window.FTApp?.pz?.reset?.();
    },
  };
})();
