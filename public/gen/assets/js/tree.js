/* assets/js/tree.js
   "radial" is the saved value of the Tree tab. Fan uses FTRadial,
   Tree uses FTBotanical, and Scheme and Roots share portrait cards.
*/
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const el = (t) => document.createElementNS(NS, t);
  const tr = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

  const LAYOUT_KEY = "ft_tree_layout_v2";
  const { width, height, step: GAP_Y, partnerStep: SPOUSE_GAP } = window.FTScheme;
  const CARD_BOTTOM = height / 2;
  const SHIFT = { x: 340, y: 520 };
  window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y };

  let repaintOak, switchingPerson;
  const botanical = window.FTBotanical.createState();
  const collapsedSet = new Set();
  let autoCollapsedForRoot = null;
  let foldableIds = [];
  let activeBranchFilter = null; // founderId or null
  let viewOnlyBranchKey = null; // strict view-only lineage key or null
  let pinnedLoadedFor = null; // track which userId's saved pin was restored
  let userSelectedLayout = null;
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved === "radial" || saved === "fan" || saved === "scheme" || saved === "roots") userSelectedLayout = saved;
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
  function fitName(value, type, maxW = width - 18) {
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
    if (mode !== "radial" && mode !== "fan" && mode !== "scheme" && mode !== "roots") return;
    if (mode === getLayoutMode(window.FT_LAST_COUNT)) return;
    const selected = window.FTAppSelectedPerson;
    const showPanel = selected && !document.getElementById("panel")?.classList.contains("hidden");
    window.FTAppUI?.panel?.closeContextMenu?.();
    switchingPerson = selected?.id != null ? String(selected.id) : null;
    userSelectedLayout = mode;
    try { localStorage.setItem(LAYOUT_KEY, mode); } catch {}
    try {
      window.FTApp?.redraw?.();
      if (switchingPerson && window.FT_NODE_POS?.has(switchingPerson)) {
        window.FTApp.focusPerson(switchingPerson);
        if (showPanel) window.FTAppUI.panel.open(selected, window.FTAppState.getPeople());
      } else if (showPanel) {
        window.FTAppUI.panel.close();
      }
    } finally {
      switchingPerson = null;
    }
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
      const showExp = mode === "radial" ? botanical.hasBranches : (mode === "scheme" || mode === "roots") && foldableIds.length > 0;
      expBtn.hidden = !showExp;
      if (showExp) {
        const isAllOpen = mode === "radial" ? botanical.allOpen : collapsedSet.size === 0;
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

    const surface = el("circle");
    surface.setAttribute("class", "person-surface");
    surface.setAttribute("cy", -28);
    surface.setAttribute("r", 45);
    g.appendChild(surface);

    const portrait = el("g");
    portrait.setAttribute("transform", "translate(0,-28)");
    g.appendChild(portrait);
    const circle = el("circle");
    circle.setAttribute("class", "portrait");
    circle.setAttribute("r", "40");
    portrait.appendChild(circle);
    const initials = [first, last].filter(Boolean).map(s => Array.from(s)[0]).join("").toUpperCase();
    addText(portrait, "monogram", 0, initials);
    if (!isPatriarch) {
      const gen = addText(g, "scheme-generation", -57, tr("generationShort", generation), -50, "end");
      gen.setAttribute("aria-hidden", "true");
    }

    const photo = resolvePhotoUrl(pickPhoto(p));
    if (photo) {
      const cid = "portrait-" + ctx.nodeIdx;
      const cp = el("clipPath");
      cp.id = cid;
      const mask = el("circle");
      mask.setAttribute("cy", "0");
      mask.setAttribute("r", "39");
      cp.appendChild(mask);
      defs.appendChild(cp);
      const img = el("image");
      img.setAttribute("href", photo);
      img.setAttribute("x", "-39");
      img.setAttribute("y", "-39");
      img.setAttribute("width", "78");
      img.setAttribute("height", "78");
      img.setAttribute("preserveAspectRatio", "xMidYMid slice");
      img.setAttribute("clip-path", `url(#${cid})`);
      img.addEventListener("error", () => img.remove());
      portrait.appendChild(img);
    }
    ctx.nodeIdx++;

    const lines = [["given-name", first], ["family-name", last], ["life-dates", dates]].filter(([, v]) => v);
    lines.forEach(([type, value], i) => {
      const ly = 33 + i * 19;
      const text = addText(g, type, ly, value);
      const max = width - 12;
      measureCtx.font = (type === "given-name" ? "700 17px" : "500 14px") + " system-ui, sans-serif";
      const len = measureCtx.measureText(value).width;
      if (len > max) {
        text.textContent = fitName(value, type, max * 1.1);
        text.setAttribute("textLength", max);
        text.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    });

    if (deceased) {
      addRipBadge(g, 49, -54, "rip-badge");
    } else if (generation >= 5 && ctx.living.has(id)) {
      g.classList.add("is-living");
      const dot = el("circle");
      dot.setAttribute("class", "living-mark");
      dot.setAttribute("cx", 34);
      dot.setAttribute("cy", -57);
      dot.setAttribute("r", 7);
      g.appendChild(dot);
    }

    if (isPatriarch) {
      const badge = el("g");
      badge.setAttribute("class", "patriarch-badge");
      badge.setAttribute("transform", ctx.roots ? `translate(0,${42 + lines.length * 19})` : "translate(0,-84)");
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
      btn.setAttribute("transform", "translate(55,0)");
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
      arrow.setAttribute("d", isCollapsed !== ctx.roots ? "M-5 -2L0 3L5 -2" : "M-5 2L0 -3L5 2");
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
      actions.setAttribute("transform", "translate(0,-26)");
      actions.firstElementChild.setAttribute("transform", "translate(-66,0)");
      actions.lastElementChild.setAttribute("transform", "translate(66,0)");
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

  function renderScheme(group, defs, layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state, totalCount, printing = false) {
    if (!printing) {
      foldableIds = [...treeChildren].filter(([id, kids]) =>
        id !== layoutRootId && id !== chosenPatriarchId && kids.length).map(([id]) => id);
      if (autoCollapsedForRoot !== layoutRootId) {
        collapsedSet.clear();
        if (totalCount > 24) for (const id of foldableIds) collapsedSet.add(id);
        autoCollapsedForRoot = layoutRootId;
      }
      for (const id of collapsedSet) if (!treeChildren.get(id)?.length) collapsedSet.delete(id);
      if (switchingPerson && collapsedSet.size) expandBranchPath(switchingPerson);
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
    function collectVis(id) {
      const kids = !printing && collapsedSet.has(id) ? [] : treeChildren.get(id) || [];
      visChildren.set(id, kids);
      for (const k of kids) collectVis(String(k.id));
    }
    collectVis(layoutRootId);
    const roots = getLayoutMode(totalCount) === "roots";
    const place = roots ? window.FTScheme.roots : window.FTScheme.layout;
    const pos = place(layoutRootId, visChildren, attachedPartners);
    // Use the entire displayed lineage so folded families can be reached too.
    const living = new Set();
    const levels = new Map([[layoutRootId, 1]]);
    const parentOf = new Map();
    for (const [parent, level] of levels) {
      for (const child of treeChildren.get(parent) || []) {
        const id = String(child.id);
        levels.set(id, level + 1);
        parentOf.set(id, parent);
        if (level >= 4 && !K.isDeceased(child)) living.add(id);
      }
    }
    const nextLiving = document.getElementById("btn-living");
    if (!printing && nextLiving) {
      nextLiving.hidden = roots || !living.size;
      nextLiving.onclick = () => {
        const people = [...living];
        const id = people[(people.indexOf(nextLiving.dataset.current) + 1) % people.length];
        nextLiving.dataset.current = id;
        if (!pos.has(id)) {
          for (let p = parentOf.get(id); p; p = parentOf.get(p)) collapsedSet.delete(p);
          window.FTApp?.redraw?.();
        }
        window.FTApp?.pz?.focus(window.FT_NODE_POS.get(id), 1.15);
        document.querySelector('.node[data-person-id="' + CSS.escape(id) + '"]')?.focus({ preventScroll: true });
      };
    }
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

    function textBottom(id) {
      const p = graph.byId.get(id);
      const surname = splitName2(K.getFullName(p))[1];
      const dates = formatDates(p, K.isDeceased(p));
      return 47 + (surname ? 19 : 0) + (dates ? 19 : 0);
    }

    let sPulseIdx = 0;
    const drawnStems = new Set();
    function connect(parent, child, secondary = false) {
      const a = pos.get(parent), b = pos.get(child);
      if (!a || !b) return;
      const joint = joined.get(child);
      if (joint !== undefined && secondary) return;
      const x1 = SHIFT.x + (joint ?? a.x);
      const y1 = SHIFT.y + a.y + (joint != null ? 0 : roots ? -73 : textBottom(parent));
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
      if (roots) {
        // Only the branches grow upwards. Text and portraits stay upright.
        const fork = secondary ? 0 : b.fork || 0;
        const sx = fork ? SHIFT.x + b.stem : x1;
        const sy = y1 - fork;
        const stemKey = parent + "/" + fork + "/" + x1;
        if (fork && !drawnStems.has(stemKey)) {
          drawnStems.add(stemKey);
          const stem = el("path");
          stem.setAttribute("class", "root-strand");
          stem.style.setProperty("--branch", colorOf(parent));
          stem.setAttribute("d", `M${x1-9} ${y1} Q${sx-18} ${sy+fork/2} ${sx-4} ${sy}
            H${sx+4} Q${sx-3} ${sy+fork/2} ${x1+9} ${y1}Z`);
          gLinks.appendChild(stem);
        }
        const tip = y2 + textBottom(child);
        const dx = x2 - sx, dy = sy - tip;
        const bend = Math.abs(dx) < 35 ? 24 : dx * 0.08;
        const thickness = Math.max(2.5, 10 - a.depth * 1.5);
        const start = sy - Math.min(dy * 0.46, 72);
        const end = tip + dy * 0.52;
        if (secondary) {
          path.setAttribute("d", `M${sx} ${sy} C${sx} ${start} ${x2} ${end} ${x2} ${tip}`);
        } else {
          path.setAttribute("class", "root-strand" + (dimActive && !hi ? " is-dimmed" : ""));
          path.style.setProperty("--branch", col);
          if (b.via != null) {
            const via = SHIFT.x + b.via;
            const forkY = sy - 50, joinY = y2 - 28;
            path.setAttribute("d", `M${sx} ${sy} C${sx} ${forkY} ${via} ${forkY} ${via} ${forkY-36}
              V${joinY+34} Q${via} ${joinY} ${x2-45} ${joinY}`);
            path.classList.add("root-rail");
          } else if (b.longRoot) {
            const elbow = sy - 110;
            path.setAttribute("d", `M${x2} ${elbow-8}
              q-1 -20 -20 -31 t-23 -31 q0 18 19 32 t21 34Z
              M${x2-9} ${tip+58} q25 -10 32 -35 q-3 23 -32 42Z
              M${sx-thickness} ${sy}
              C${sx+bend-thickness} ${start} ${x2-5} ${sy-28} ${x2-5} ${elbow}
              C${x2-5} ${elbow-42} ${x2-28} ${tip+48} ${x2} ${tip}
              C${x2-16} ${tip+48} ${x2+5} ${elbow-42} ${x2+5} ${elbow}
              C${x2+5} ${sy-28} ${sx+bend+thickness} ${start} ${sx+thickness} ${sy}Z`);
          } else {
            path.setAttribute("d", `M${sx-thickness} ${sy}
              C${sx+bend-thickness} ${start} ${x2-bend-2} ${end} ${x2} ${tip}
              C${x2-bend+4} ${end} ${sx+bend+thickness} ${start} ${sx+thickness} ${sy}Z`);
          }
        }
      } else if (secondary) {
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
          const elbow = y2 - 28;
          trunk.setAttribute("d", d + " V" + (elbow - 12));
          gLinks.appendChild(trunk);
          const legD = `M${end} ${elbow - 12} Q${end} ${elbow} ${end + 12} ${elbow} H${x2 - 45}`;
          path.setAttribute("d", legD);
          fullPulseD = d + " V" + (elbow - 12) + legD;
        }
      }
      gLinks.appendChild(path);
      if (!secondary && living.has(child) && fullPulseD && pos.size <= 80) {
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
      graph, K, chosenPatriarchId, colorOf, descCount, state, defs, living, roots, nodeIdx: 0,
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
        showCollapse: !printing && hasKids && id !== layoutRootId,
        isCollapsed: collapsedSet.has(id),
        onToggleCollapse: ctx.onToggleCollapse,
      });
      if (nodeEl) gNodes.appendChild(nodeEl);
    }

    if (printing) return;
    window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y, mode: roots ? "roots" : "scheme", rootId: layoutRootId };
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
    repaintOak = null;
    window.FTLayout.expandedGroup = null;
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

    const model = window.FTRadial?.buildSpanningModel?.(people, branches, effectiveSavedRoot, K);
    if (!model) {
      updateUnlinkedUi([], state);
      return;
    }
    const {
      layoutRootId, chosenPatriarchId, hasAncestorsAbove, graph, gens,
      branchOfPerson, treeChildren, attachedPartners, extraParentLinks, placed, unlinkedPeople,
    } = model;

    const fullTreeBtn = document.getElementById("btn-full-tree");
    if (fullTreeBtn) fullTreeBtn.hidden = !hasAncestorsAbove;

    updateUnlinkedUi(unlinkedPeople, state);

    const mode = getLayoutMode(placed.size);
    const svg = document.getElementById("tree-svg");
    if (svg) svg.setAttribute("data-layout-mode", mode);

    const nextLiving = document.getElementById("btn-living");
    if (nextLiving && mode !== "scheme") nextLiving.hidden = true;
    if (mode === "radial") {
      botanical.sync(model);
      if (switchingPerson) botanical.reveal(switchingPerson);
      const oakOptions = {
        K, highlight:activeBranchFilter,
        select(person, node) {
          if (window.FTApp?.pz?.isOverview?.()) window.FTApp.focusPerson(person.id);
          state?.onInfo?.(person, node);
        },
        toggle(id, keyboard) {
          const anchor = window.FTApp?.pz?.getAnchor?.(id);
          const opening = botanical.toggle(id);
          repaintOak();
          window.FTApp.pz.layout();
          if (!window.FTApp?.pz?.restoreAnchor?.(id, anchor)) {
            window.FTApp.pz.showBranch(id, opening);
          }
          if (keyboard) group.querySelector('[data-person-id="' + CSS.escape(id) + '"] .wood-fold')?.focus({preventScroll:true});
        },
      };
      // A fold changes only visibility. Keep the graph, legend and permissions
      // until the next data, filter or mode change triggers a full render.
      repaintOak = () => {
        const fragment = document.createDocumentFragment();
        oakOptions.selected = String(window.FTAppSelectedPerson?.id ?? "");
        window.FT_NODE_POS = window.FTBotanical.render(fragment, model, botanical, oakOptions);
        group.replaceChildren(defs, fragment);
        syncLayoutUi(placed.size);
      };
      window.FTLayout.expandedGroup = () => {
        const copy = el("g");
        window.FTBotanical.render(copy, model, botanical, { K, printing:true });
        return copy;
      };
      window.FT_TREE_SHIFT = { x:0, y:0, mode, rootId:layoutRootId, rowHeight:GAP_Y };
      window.FT_LAST_COUNT = placed.size;
      repaintOak();
    } else if (mode === "fan") {
      window.FTRadial.renderRadialOrFan({
        mode, group, defs, layoutRootId, chosenPatriarchId, graph, K, gens,
        branchOfPerson, treeChildren, attachedPartners, extraParentLinks, state,
        activeBranchFilter,
        onRendered: (totalPlaced) => syncLayoutUi(totalPlaced),
      });
    } else {
      const args = [layoutRootId, chosenPatriarchId, graph, K, gens, branchOfPerson, treeChildren, attachedPartners, extraParentLinks];
      renderScheme(group, defs, ...args, state, placed.size);
      // Print a detached copy without changing the user's folded branches or zoom.
      window.FTLayout.expandedGroup = () => {
        const copy = el("g"), masks = el("defs");
        copy.append(masks);
        renderScheme(copy, masks, ...args, {}, placed.size, true);
        return copy;
      };
    }
  }

  function expandBranchPath(personId) {
    if (getLayoutMode(window.FT_LAST_COUNT) === "radial") return botanical.reveal(personId);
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
      if (activeBranchFilter) {
        if (getLayoutMode(window.FT_LAST_COUNT) === "radial") botanical.reveal(activeBranchFilter, true);
        else collapsedSet.delete(String(activeBranchFilter));
      }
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
      if (mode === "fan") window.FTApp?.pz?.autoFitBottom?.();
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
      if (mode === "fan") window.FTApp?.pz?.autoFitBottom?.();
      else window.FTApp?.pz?.reset?.();
    },
    expandBranchPath,
    toggleExpandAll: () => {
      if (getLayoutMode(window.FT_LAST_COUNT) === "radial") {
        botanical.toggleAll();
        if (repaintOak) {
          repaintOak();
          window.FTApp.pz.reset();
          return;
        }
      } else {
        const expand = collapsedSet.size > 0;
        collapsedSet.clear();
        if (!expand) for (const id of foldableIds) collapsedSet.add(id);
      }
      window.FTApp?.redraw?.();
      window.FTApp?.pz?.reset?.();
    },
  };
})();
