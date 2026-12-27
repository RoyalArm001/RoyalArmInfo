/* assets/js/tree.js
   Desktop SVG Family Tree Renderer (Armenian Patriarchal Lineage + Maternal/Co-Parent Links + Spouse Cards).
   - Uses window.FTKinship & account-scoped FTAppState.getRootId().
   - Renders spouse cards horizontally beside their partner (supports multiple marriages).
   - Renders UNMARRIED co-parents (fatherId + motherId without a union) cleanly with NO marriage line!
   - Renders ancestors above a switched patriarch so ancestors & related branches never disappear.
   - Tracks disconnected/unlinked people in window.FT_UNLINKED_PEOPLE and updates #unlinked-panel.
   - Exposes #btn-full-tree when viewing a subtree centered on a non-top-level head.
*/
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const el = (t) => document.createElementNS(NS, t);
  const safeId = (s) => String(s || "").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const tr = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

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

  const BASE_NODE = 20.4;
  const GAP_X = 140;
  const GAP_Y = 178;
  const SPOUSE_GAP = 86;
  const SHIFT = { x: 340, y: 520 };
  try { window.FT_TREE_SHIFT = { x: SHIFT.x, y: SHIFT.y }; } catch {}

  function pointAlong(x1, y1, x2, y2, dist) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    return { x: x1 + (dx / len) * dist, y: y1 + (dy / len) * dist };
  }

  function linkD(x1, y1, x2, y2, laneA = 0, laneB = 0) {
    const dx = x2 - x1, dy = y2 - y1;
    const sign = dy === 0 ? 1 : Math.sign(dy);
    const v = Math.min(Math.abs(dy) * 0.78, Math.abs(dy) * 0.52 + Math.abs(dx) * 0.16);
    return `M ${x1} ${y1} C ${x1 + laneA} ${y1 + sign * v}, ${x2 + laneB} ${y2 - sign * (v * 0.85)}, ${x2} ${y2}`;
  }

  function radiusFor(depth, kidsCount, isSpouseCard) {
    if (isSpouseCard) return Math.round(BASE_NODE * 0.96 * 10) / 10;
    let mult = 1.08;
    if (depth === 0) mult = 1.48;
    else if (depth === 1) mult = 1.24;
    const kidMult = Math.min(1.45, 1 + kidsCount * 0.04);
    return Math.round(BASE_NODE * mult * kidMult * 10) / 10;
  }

  function quickActions(person, radius, isPatriarch, state) {
    const actions = el("g");
    actions.setAttribute("class", "person-quick-actions");
    actions.setAttribute("transform", `translate(0,${radius + (isPatriarch ? 34 : 17)})`);

    const bridge = el("rect");
    bridge.setAttribute("x", "-30");
    bridge.setAttribute("y", "-26");
    bridge.setAttribute("width", "60");
    bridge.setAttribute("height", "40");
    bridge.setAttribute("fill", "transparent");
    actions.appendChild(bridge);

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

    button(-15, tr("quickAdd"), "M-5 0H5 M0 -5V5", state.onQuickAdd, false);
    button(
      15,
      isPatriarch ? tr("cannotDeletePatriarch") : tr("quickDelete"),
      "M-5 0H5",
      state.onQuickDelete,
      isPatriarch,
    );
    return actions;
  }

  function updateUnlinkedUi(unlinked, people, state) {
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
      updateUnlinkedUi([], people, state);
      return;
    }
    const chosenPatriarchId = String(chosenPatriarch.id);

    // If chosen patriarch has ancestors above them, lay out from the TOP ancestor so NO ancestors
    // or sibling branches vanish when switching patriarch! Keep the gold Patriarch badge on chosenPatriarchId.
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

    // Build visual spanning tree:
    // - Attaches union spouses (with marriage line)
    // - Attaches UNMARRIED co-parents (with NO marriage line, dashed co-parent -> child link!)
    // - Zero person duplication!
    const placed = new Set();
    const attachedAsSpouse = new Set();
    const attachedAsCoParent = new Set();
    const treeChildren = new Map(); // id -> [childPerson]
    const attachedPartners = new Map(); // id -> [{ person, union | null, isUnion }]
    const extraParentLinks = []; // [{ parentId, childId }]

    const queue = [layoutRootId];
    placed.add(layoutRootId);
    const depths = new Map([[layoutRootId, 0]]);

    while (queue.length) {
      const curId = queue.shift();
      const d = depths.get(curId);

      const partnerList = [];
      for (const u of graph.unionsOf.get(curId) || []) {
        const spId = String(u.partnerId);
        if (!placed.has(spId) && graph.byId.has(spId)) {
          placed.add(spId);
          attachedAsSpouse.add(spId);
          depths.set(spId, d);
          partnerList.push({ person: graph.byId.get(spId), union: u, isUnion: true });
        }
      }

      // Collect children belonging to this node (paternal, maternal if father absent/partner, or via partner)
      const kids = [];
      const addKid = (kid) => {
        const kidId = String(kid.id);
        if (placed.has(kidId)) return;
        placed.add(kidId);
        depths.set(kidId, d + 1);
        kids.push(kid);
        queue.push(kidId);

        // Ensure the child's OTHER parent (e.g. unmarried mother or father!) is ALWAYS visible
        // beside curId with NO marriage line implied!
        const pInfo = graph.parentsOf.get(kidId);
        if (pInfo) {
          for (const otherId of [pInfo.fatherId, pInfo.motherId]) {
            if (!otherId || otherId === curId || !graph.byId.has(otherId)) continue;
            if (!placed.has(otherId)) {
              placed.add(otherId);
              attachedAsCoParent.add(otherId);
              depths.set(otherId, d);
              partnerList.push({ person: graph.byId.get(otherId), union: null, isUnion: false });
            }
            // Record explicit co-parent -> child link when not already drawn as primary trunk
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

      attachedPartners.set(curId, partnerList);
      treeChildren.set(curId, kids);
    }

    // Track unplaced (disconnected) people for the accessible UI list!
    const unlinkedPeople = graph.list.filter((p) => !placed.has(String(p.id)));
    updateUnlinkedUi(unlinkedPeople, people, state);

    // Measure couple/co-parent widths bottom-up (zero overlap!)
    const pos = new Map();
    const coupleMeta = new Map();

    function measureCouple(id) {
      const d = depths.get(id) || 0;
      const kids = treeChildren.get(id) || [];
      const ptList = attachedPartners.get(id) || [];
      const rMain = radiusFor(d, kids.length, false);
      const rSpouse = radiusFor(d, 0, true);
      const rightWidth = ptList.length * SPOUSE_GAP;
      const leftExtent = rMain + 26;
      const rightExtent = Math.max(rMain + 26, rightWidth + rSpouse + 28);
      const unitWidth = Math.max(GAP_X, leftExtent + rightExtent + 24);
      coupleMeta.set(id, { rMain, rSpouse, leftExtent, rightExtent, unitWidth });
      return unitWidth;
    }

    const widths = new Map();
    function cacheWidths(id) {
      const kids = treeChildren.get(id) || [];
      const unitW = measureCouple(id);
      if (!kids.length) {
        widths.set(id, unitW);
        return unitW;
      }
      let sum = 0;
      for (const k of kids) sum += cacheWidths(String(k.id));
      const total = Math.max(unitW, sum);
      widths.set(id, total);
      return total;
    }
    cacheWidths(layoutRootId);

    function assignCoords(id, centerSlotX) {
      const d = depths.get(id) || 0;
      const y = -(d * GAP_Y);
      const meta = coupleMeta.get(id);
      const ptList = attachedPartners.get(id) || [];
      const offset = ptList.length ? (ptList.length * SPOUSE_GAP) / 2 : 0;
      const x = centerSlotX - offset;
      pos.set(id, { x, y, r: meta.rMain, isSpouse: false, isCoParent: false, depth: d });

      ptList.forEach((pt, idx) => {
        pos.set(String(pt.person.id), {
          x: x + (idx + 1) * SPOUSE_GAP,
          y,
          r: meta.rSpouse,
          isSpouse: pt.isUnion,
          isCoParent: !pt.isUnion,
          partnerId: id,
          union: pt.union,
          depth: d,
        });
      });

      const kids = treeChildren.get(id) || [];
      if (!kids.length) return;
      const totalKidsW = kids.reduce((acc, k) => acc + widths.get(String(k.id)), 0);
      let cursor = centerSlotX - totalKidsW / 2;
      for (const k of kids) {
        const kw = widths.get(String(k.id));
        assignCoords(String(k.id), cursor + kw / 2);
        cursor += kw;
      }
    }
    assignCoords(layoutRootId, 0);

    // Recenter on layoutRootId (snapshot primitives before mutating!)
    const origin = pos.get(layoutRootId);
    const ox = origin.x;
    const oy = origin.y;
    for (const pt of pos.values()) {
      pt.x -= ox;
      pt.y -= oy;
    }

    let minTreeX = Infinity;
    const genY = new Map();
    for (const [id, pt] of pos.entries()) {
      minTreeX = Math.min(minTreeX, pt.x - pt.r);
      const g = gens.get(id);
      if (g && !genY.has(g)) genY.set(g, pt.y);
    }

    const gAxis = el("g"); gAxis.setAttribute("class", "gen-axis");
    const gUnions = el("g"); gUnions.setAttribute("class", "unions");
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gAxis, gLinks, gUnions, gNodes);

    if (genY.size > 0 && Number.isFinite(minTreeX)) {
      const axisX = SHIFT.x + minTreeX - 108;
      for (const [gNum, yVal] of [...genY.entries()].sort((a, b) => a[0] - b[0])) {
        const lbl = el("text");
        lbl.setAttribute("class", "gen-axis-label");
        lbl.setAttribute("x", String(axisX));
        lbl.setAttribute("y", String(SHIFT.y + yVal + 4));
        lbl.setAttribute("text-anchor", "end");
        lbl.setAttribute("aria-label", tr("generationFmt", gNum));
        lbl.textContent = tr("generationShort", gNum);
        gAxis.appendChild(lbl);
      }
    }

    const colorOf = (id) => {
      if (id === chosenPatriarchId || id === layoutRootId) return "#55C9A5";
      return branchOfPerson.get(id)?.color || "#64748B";
    };

    // Draw parent -> child links (primary trunk)
    let linkIdx = 0;
    const drawnPairs = new Set();
    for (const [parId, kids] of treeChildren.entries()) {
      const pPt = pos.get(parId);
      if (!pPt || !kids.length) continue;
      kids.forEach((child, idx) => {
        const cid = String(child.id);
        const cPt = pos.get(cid);
        if (!cPt) return;
        drawnPairs.add(`${parId}->${cid}`);
        const deceased = K.isDeceased(child);
        const a = pointAlong(SHIFT.x + pPt.x, SHIFT.y + pPt.y, SHIFT.x + cPt.x, SHIFT.y + cPt.y, pPt.r - 1);
        const b = pointAlong(SHIFT.x + cPt.x, SHIFT.y + cPt.y, SHIFT.x + pPt.x, SHIFT.y + pPt.y, cPt.r - 1);
        const nKids = kids.length;
        const off = nKids > 1 ? (idx - (nKids - 1) / 2) * Math.min(24, 9 + nKids * 1.1) : 0;

        const path = el("path");
        path.setAttribute("class", "link");
        path.setAttribute("stroke", deceased ? "rgba(203,213,225,0.40)" : colorOf(cid));
        path.setAttribute("d", linkD(a.x, a.y, b.x, b.y, off, off * 0.35));

        if (!deceased) {
          try {
            path.classList.add("link-anim");
            const len = path.getTotalLength();
            path.style.setProperty("--dash", String(len));
            path.style.strokeDasharray = String(len);
            path.style.strokeDashoffset = String(len);
            path.style.animationDelay = (-Math.min(60, linkIdx) * 0.35).toFixed(2) + "s";
            linkIdx++;
            const dots = path.cloneNode(false);
            dots.setAttribute("class", "link link-dots");
            dots.style.animationDelay = path.style.animationDelay;
            gLinks.append(path, dots);
          } catch {
            gLinks.appendChild(path);
          }
        } else {
          path.style.strokeDasharray = "none";
          path.style.strokeDashoffset = "0";
          gLinks.appendChild(path);
        }
      });
    }

    // Draw secondary parent -> child links for unmarried co-parents (NO marriage line!)
    for (const edge of extraParentLinks) {
      const key = `${edge.parentId}->${edge.childId}`;
      if (drawnPairs.has(key)) continue;
      const pPt = pos.get(edge.parentId);
      const cPt = pos.get(edge.childId);
      if (!pPt || !cPt) continue;
      drawnPairs.add(key);
      const a = pointAlong(SHIFT.x + pPt.x, SHIFT.y + pPt.y, SHIFT.x + cPt.x, SHIFT.y + cPt.y, pPt.r - 1);
      const b = pointAlong(SHIFT.x + cPt.x, SHIFT.y + cPt.y, SHIFT.x + pPt.x, SHIFT.y + pPt.y, cPt.r - 1);
      const path = el("path");
      path.setAttribute("class", "coparent-link");
      path.setAttribute("d", linkD(a.x, a.y, b.x, b.y, 0, 0));
      gLinks.appendChild(path);
    }

    // Draw horizontal marriage links ONLY for actual unions (NEVER for unmarried co-parents!)
    for (const [id, pt] of pos.entries()) {
      if (!pt.isSpouse || !pt.partnerId) continue;
      const partnerPt = pos.get(pt.partnerId);
      if (!partnerPt) continue;
      const line = el("path");
      const status = pt.union?.status || "married";
      line.setAttribute("class", "union-link" + (status !== "married" ? " is-ended" : ""));
      const x1 = SHIFT.x + partnerPt.x + partnerPt.r - 1;
      const x2 = SHIFT.x + pt.x - pt.r + 1;
      const y = SHIFT.y + pt.y;
      line.setAttribute("d", `M ${x1} ${y} L ${x2} ${y}`);
      gUnions.appendChild(line);
    }

    // Draw person nodes
    let nodeIdx = 0;
    for (const [id, pt] of pos.entries()) {
      const p = graph.byId.get(id);
      if (!p) continue;
      const isPatriarch = id === chosenPatriarchId;
      const deceased = K.isDeceased(p);
      const r = pt.r;
      const color = colorOf(id);

      const g = el("g");
      g.setAttribute(
        "class",
        "node" +
          (deceased ? " deceased" : "") +
          (isPatriarch ? " is-patriarch" : "") +
          (pt.isSpouse ? " is-spouse" : "") +
          (pt.isCoParent ? " is-coparent" : ""),
      );
      g.setAttribute("data-person-id", id);
      g.setAttribute("transform", `translate(${SHIFT.x + pt.x},${SHIFT.y + pt.y})`);

      const circle = el("circle");
      circle.setAttribute("r", String(r));
      circle.setAttribute("fill", color);
      circle.setAttribute("fill-opacity", deceased ? "0.32" : ((pt.isSpouse || pt.isCoParent) ? "0.36" : "0.48"));
      circle.setAttribute("stroke", pt.isSpouse ? "rgba(255,214,132,0.55)" : (pt.isCoParent ? "rgba(148,163,184,0.55)" : "rgba(255,255,255,0.28)"));
      circle.setAttribute("stroke-width", (pt.isSpouse || pt.isCoParent) ? "1.6" : "1.3");
      if (pt.isSpouse) circle.setAttribute("stroke-dasharray", "3 2");
      else if (pt.isCoParent) circle.setAttribute("stroke-dasharray", "2 3");

      const photo = resolvePhotoUrl(pickPhoto(p));
      if (photo) {
        const cid = "clip_" + safeId(id);
        if (!defs.querySelector("#" + cid)) {
          const cp = el("clipPath");
          cp.setAttribute("id", cid);
          const cc = el("circle");
          cc.setAttribute("r", String(r));
          cp.appendChild(cc);
          defs.appendChild(cp);
        }
        const img = el("image");
        img.setAttributeNS("http://www.w3.org/1999/xlink", "href", photo);
        img.setAttribute("href", photo);
        img.setAttribute("x", String(-r));
        img.setAttribute("y", String(-r));
        img.setAttribute("width", String(r * 2));
        img.setAttribute("height", String(r * 2));
        img.setAttribute("preserveAspectRatio", "xMidYMid slice");
        img.setAttribute("clip-path", `url(#${cid})`);
        g.appendChild(img);
        circle.setAttribute("fill", "transparent");
        circle.setAttribute("fill-opacity", "0");
        circle.style.pointerEvents = "all";
      }

      circle.classList.add("node-anim");
      circle.style.animationDelay = (-(Math.min(60, nodeIdx++) * 0.35) - 0.45).toFixed(2) + "s";
      g.appendChild(circle);

      const fullName = K.getFullName(p);
      if (!photo) {
        const [n1, n2] = splitName2(fullName);
        const t = el("text");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("dominant-baseline", "middle");
        t.setAttribute("fill", "rgba(255,255,255,0.95)");
        t.setAttribute("font-weight", "800");
        t.setAttribute("font-family", "system-ui, -apple-system, Segoe UI, Noto Sans Armenian, Arial");
        t.style.pointerEvents = "none";

        const fs1 = Math.max(7.5, Math.floor(r * 0.42));
        const fs2 = Math.max(6.5, Math.floor(r * 0.30));
        const a = el("tspan");
        a.setAttribute("x", "0");
        a.setAttribute("y", String(n2 ? -3 : 0));
        a.setAttribute("font-size", String(fs1));
        a.textContent = (n1 || "").slice(0, 11);
        t.appendChild(a);
        if (n2) {
          const b = el("tspan");
          b.setAttribute("x", "0");
          b.setAttribute("dy", String(Math.max(8, Math.floor(r * 0.38))));
          b.setAttribute("font-size", String(fs2));
          b.setAttribute("fill", "rgba(255,255,255,0.86)");
          b.textContent = n2.slice(0, 12);
          t.appendChild(b);
        }
        g.appendChild(t);
      } else {
        const nameLbl = el("text");
        nameLbl.setAttribute("x", String(r + 9));
        nameLbl.setAttribute("y", "4");
        nameLbl.textContent = fullName;
        g.appendChild(nameLbl);
      }

      if (isPatriarch) {
        const badge = el("g");
        badge.setAttribute("class", "patriarch-badge");
        badge.setAttribute("transform", `translate(0,${r + 12})`);
        const txt = tr("patriarch");
        const bw = Math.max(68, txt.length * 7 + 16);
        const rect = el("rect");
        rect.setAttribute("x", String(-bw / 2));
        rect.setAttribute("y", "-9");
        rect.setAttribute("width", String(bw));
        rect.setAttribute("height", "18");
        rect.setAttribute("rx", "9");
        const label = el("text");
        label.setAttribute("text-anchor", "middle");
        label.setAttribute("dominant-baseline", "middle");
        label.textContent = txt;
        badge.append(rect, label);
        g.appendChild(badge);
      }

      if (deceased) {
        const mark = el("text");
        mark.setAttribute("class", "rip");
        mark.setAttribute("x", "0");
        mark.setAttribute("y", String(-(r + 8)));
        mark.setAttribute("text-anchor", "middle");
        mark.textContent = p.deathYear ? `† ${p.deathYear}` : "†";
        g.appendChild(mark);
      }

      const canQuick = typeof state?.canQuickEdit === "function" ? !!state.canQuickEdit(p) : false;
      if (canQuick) g.appendChild(quickActions(p, r, isPatriarch, state));

      g.addEventListener("mouseenter", () => {
        circle.setAttribute("stroke", "rgba(255,214,102,0.88)");
        circle.setAttribute("stroke-width", "2.2");
      });
      g.addEventListener("mouseleave", () => {
        circle.setAttribute("stroke", pt.isSpouse ? "rgba(255,214,132,0.55)" : (pt.isCoParent ? "rgba(148,163,184,0.55)" : "rgba(255,255,255,0.28)"));
        circle.setAttribute("stroke-width", (pt.isSpouse || pt.isCoParent) ? "1.6" : "1.3");
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!canQuick) state?.onInfo?.(p, g);
        else state?.onSelect?.(p);
      });

      gNodes.appendChild(g);
    }

    window.FT_NODE_POS = new Map([...pos.entries()].map(([id, pt]) => [id, { x: SHIFT.x + pt.x, y: SHIFT.y + pt.y }]));
  }

  window.FT = window.FT || {};
  window.FT.renderTree = render;
})();
