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

  const HALF_CARD = 78, CARD_BOTTOM = 58;
  const GAP_X = 196, GAP_Y = 202, SPOUSE_GAP = 180;
  const SHIFT = { x: 340, y: 520 };
  window.FT_TREE_SHIFT = { ...SHIFT, rowHeight: GAP_Y };
  const measureText = document.createElement("canvas").getContext("2d");
  function fitName(value, type) {
    measureText.font = (type === "given-name" ? "700 16px" : "500 14px") + " system-ui, sans-serif";
    const fits = s => measureText.measureText(s).width <= HALF_CARD * 2 - 18;
    if (fits(value)) return value;
    let short = value;
    while (short && !fits(short + "…")) short = short.slice(0, -1);
    return short + "…";
  }

  function addText(parent, cls, y, value) {
    const text = el("text");
    text.setAttribute("class", cls);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("y", String(y));
    text.textContent = value;
    parent.appendChild(text);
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
    button(
      53,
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

    // Pack each sibling subtree against the occupied intervals on matching rows.
    // A wide row of grandchildren need not reserve that width on every other row.
    const pos = new Map();
    const childOffsets = new Map();
    function measure(id) {
      const siblings = treeChildren.get(id) || [];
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
      childOffsets.set(id, offsets.map(x => x - center));
      return [[-half, half], ...contours.map(([left, right]) => [left - center, right - center])];
    }
    measure(layoutRootId);

    function assignCoords(id, centerSlotX) {
      const d = depths.get(id) || 0;
      const y = -(d * GAP_Y);
      const ptList = attachedPartners.get(id) || [];
      const x = centerSlotX - ptList.length * SPOUSE_GAP / 2;
      pos.set(id, { x, y, isSpouse: false, isCoParent: false });
      ptList.forEach((pt, idx) => {
        pos.set(String(pt.person.id), {
          x: x + (idx + 1) * SPOUSE_GAP, y,
          isSpouse: pt.isUnion, isCoParent: !pt.isUnion,
          partnerId: id, union: pt.union,
        });
      });
      (treeChildren.get(id) || []).forEach((child, idx) => {
        assignCoords(String(child.id), centerSlotX + childOffsets.get(id)[idx]);
      });
    }
    assignCoords(layoutRootId, 0);

    // A very wide last generation can push the founder's own children several
    // screens apart. Close empty space on sparse rows, leaving couples together.
    const levels = new Map();
    for (const pt of pos.values()) {
      if (!levels.has(pt.y)) levels.set(pt.y, []);
      levels.get(pt.y).push(pt);
    }
    const compactRows = new Set();
    for (const [y, row] of levels) {
      row.sort((a, b) => a.x - b.x);
      if (!row.some((p, i) => i && p.x - row[i-1].x > GAP_X * 2)) continue;
      compactRows.add(y);
      const start = row[0].x;
      let previous = start, cursor = 0;
      for (const p of row) {
        cursor += Math.min(p.x - previous, GAP_X * 1.55);
        previous = p.x;
        p.x = cursor;
      }
      for (const p of row) p.x -= cursor / 2;
    }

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
      minTreeX = Math.min(minTreeX, pt.x - HALF_CARD);
      const g = gens.get(id);
      if (g && !genY.has(g)) genY.set(g, pt.y);
    }

    const gAxis = el("g"); gAxis.setAttribute("class", "gen-axis");
    const gUnions = el("g"); gUnions.setAttribute("class", "unions");
    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.append(gAxis, gLinks, gUnions, gNodes);

    if (genY.size > 0 && Number.isFinite(minTreeX)) {
      const axisX = SHIFT.x + minTreeX - 26;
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

    // A shared child of an adjacent married couple connects at the union.
    // Keep both lines distinct for co-parents and multiple partnerships.
    const joined = new Map();
    for (const {parentId, childId} of extraParentLinks) {
      const partner = pos.get(parentId);
      if (!partner?.isSpouse) continue;
      const main = pos.get(partner.partnerId);
      if (main && partner.x - main.x === SPOUSE_GAP &&
          graph.parentsOf.get(childId)?.all.includes(partner.partnerId)) {
        joined.set(childId, (main.x + partner.x) / 2);
      }
    }
    function connect(parent, child, secondary = false) {
      const a = pos.get(parent), b = pos.get(child);
      if (!a || !b) return;
      const joint = joined.get(child);
      if (joint !== undefined && secondary) return;
      const x = SHIFT.x + (joint ?? a.x), y = SHIFT.y + a.y;
      const endX = SHIFT.x + b.x, endY = SHIFT.y + b.y;
      const mid = (y + endY) / 2 + (secondary ? 8 : 0);
      const bend = Math.min(14, Math.abs(endX - x) / 2) * Math.sign(endX - x);
      const path = el("path");
      path.setAttribute("class", secondary ? "coparent-link" : "link");
      path.setAttribute("stroke", colorOf(child));
      const curved = a.y !== 0 && (compactRows.has(a.y) || compactRows.has(b.y));
      // Staggered rows use separate curves so unrelated families don't share a rail.
      path.setAttribute("d", curved
        ? `M${x} ${y} V${y-58} C${x} ${mid-14} ${endX} ${mid+14} ${endX} ${endY+62} V${endY}`
        : `M${x} ${y} V${mid+14} Q${x} ${mid} ${x+bend} ${mid} H${endX-bend} Q${endX} ${mid} ${endX} ${mid-14} V${endY}`);
      gLinks.appendChild(path);
    }
    const drawnPairs = new Set();
    for (const [parentId, kids] of treeChildren) {
      for (const kid of kids) {
        const childId = String(kid.id);
        drawnPairs.add(`${parentId}->${childId}`);
        connect(parentId, childId);
      }
    }
    for (const {parentId, childId} of extraParentLinks) {
      if (!drawnPairs.has(`${parentId}->${childId}`)) connect(parentId, childId, true);
    }

    // Draw horizontal marriage links ONLY for actual unions (NEVER for unmarried co-parents!)
    for (const [id, pt] of pos.entries()) {
      if (!pt.isSpouse || !pt.partnerId) continue;
      const partnerPt = pos.get(pt.partnerId);
      if (!partnerPt) continue;
      const line = el("path");
      const status = pt.union?.status || "married";
      line.setAttribute("class", "union-link" + (status !== "married" ? " is-ended" : ""));
      const x1 = SHIFT.x + partnerPt.x;
      const x2 = SHIFT.x + pt.x;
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

      const fullName = K.getFullName(p);
      const [first, last] = splitName2(fullName);
      const years = [p.birthYear, p.deathYear].filter(Boolean).join(" – ");
      const dates = deceased && !p.deathYear && p.birthYear ? p.birthYear + " – †"
        : (deceased ? "† " : "") + years;
      const label = [fullName, dates, isPatriarch ? tr("patriarch") : ""].filter(Boolean).join(" · ");
      g.style.setProperty("--branch", color);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "group");
      g.setAttribute("aria-label", label);
      const title = el("title");
      title.textContent = label;
      const surface = el("rect");
      surface.setAttribute("class", "person-surface");
      surface.setAttribute("x", String(-HALF_CARD));
      surface.setAttribute("y", "-35");
      surface.setAttribute("width", String(HALF_CARD * 2));
      surface.setAttribute("height", String(CARD_BOTTOM + 35));
      surface.setAttribute("rx", "17");
      g.append(title, surface);

      const circle = el("circle");
      circle.setAttribute("class", "portrait");
      circle.setAttribute("cy", "-34");
      circle.setAttribute("r", "24");
      g.appendChild(circle);
      const initials = [first, last].filter(Boolean).map(s => s[0]).join("").toUpperCase();
      addText(g, "monogram", -33, initials);
      const photo = resolvePhotoUrl(pickPhoto(p));
      if (photo) {
        const cid = "portrait-" + nodeIdx;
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
      nodeIdx++;
      const lines = [first, last, dates].filter(Boolean);
      lines.forEach((line, index) => {
        const type = !index ? "given-name" : line === dates ? "life-dates" : "family-name";
        const y = (isPatriarch ? 19 : 23) + (index - (lines.length - 1) / 2) * 18;
        addText(g, type, y, fitName(line, type));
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
      }
      const canQuick = typeof state?.canQuickEdit === "function" && state.canQuickEdit(p);
      if (canQuick) g.appendChild(quickActions(p, isPatriarch, state));
      function select() {
        if (window.FTApp?.pz?.isOverview()) window.FTApp.focusPerson(id);
        if (!canQuick) state?.onInfo?.(p, g);
        else state?.onSelect?.(p);
      }
      g.addEventListener("click", (e) => { e.stopPropagation(); select(); });
      g.addEventListener("keydown", (e) => {
        if (e.target !== g || !["Enter", " "].includes(e.key)) return;
        e.preventDefault();
        if (!e.repeat) select();
      });

      gNodes.appendChild(g);
    }

    window.FT_NODE_POS = new Map([...pos.entries()].map(([id, pt]) => [id, { x: SHIFT.x + pt.x, y: SHIFT.y + pt.y }]));
  }

  window.FT = window.FT || {};
  window.FT.renderTree = render;
})();
