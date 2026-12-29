// assets/js/ui/panel.ui.js
// Compact side-by-side Desktop Person Card with full Armenian kinship info,
// auto-calculated generation/age/descendants, clickable family links,
// "+ Որդի", "+ Դուստր", "+ Կին / + Ամուսին", "Խմբագրել", and "⋯ Այլ գործողություններ".
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const panelEl = () => document.getElementById("panel");
  const t = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

  function unionStatusLabel(st) {
    const map = {
      married: "unionMarried",
      divorced: "unionDivorced",
      widowed: "unionWidowed",
      separated: "unionSeparated",
      partner: "unionPartner",
    };
    return t(map[st] || "unionMarried");
  }

  function placeNearPerson(card, id) {
    if (!card) return;
    const node = id
      ? (document.querySelector(`#tree-group .node[data-person-id="${CSS.escape(String(id))}"] > .person-surface`)
         || document.querySelector(`#tree-group :is(.r-node,.wood-person)[data-person-id="${CSS.escape(String(id))}"]`)
         || document.querySelector(`#tree-group .r-daughter-chip[data-person-id="${CSS.escape(String(id))}"]`))
      : null;
    const r = node?.getBoundingClientRect();
    const edge = 12, gap = 14;
    if (card !== panelEl()) {
      const freeSide = r ? Math.max(r.left, innerWidth - r.right) - edge - gap : 0;
      card.style.maxWidth = freeSide >= 360 ? Math.floor(Math.min(480, freeSide)) + "px" : "";
    }
    const w = card.offsetWidth, h = card.offsetHeight;
    const maxX = innerWidth - edge - w, maxY = innerHeight - edge - h;
    const clamp = (n, max) => Math.max(edge, Math.min(n, max));
    const spotlightDock = card === panelEl() && Boolean(window.FTLayout?.getActiveBranch?.()) && innerWidth >= 900;
    let x = spotlightDock ? maxX - 8 : (innerWidth - w) / 2;
    let y = (innerHeight - h) / 2;
    if (!spotlightDock && r && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) {
      const midX = (r.left + r.right - w) / 2;
      const midY = (r.top + r.bottom - h) / 2;
      if (r.right + gap <= maxX) {
        x = r.right + gap;
        y = midY;
      } else if (r.left - gap - w >= edge) {
        x = r.left - gap - w;
        y = midY;
      } else {
        x = midX;
        y = r.top > innerHeight - r.bottom ? r.top - gap - h : r.bottom + gap;
      }
    }
    x = clamp(x, maxX);
    y = clamp(y, maxY);
    if (card === panelEl()) {
      for (const selector of ["#profile-toggle", "#title-banner"]) {
        const obs = $(selector)?.getBoundingClientRect();
        if (obs && x < obs.right && x + w > obs.left && y < obs.bottom + edge) {
          y = clamp(obs.bottom + edge, maxY);
        }
      }
    }
    card.style.left = Math.round(x) + "px";
    card.style.top = Math.round(y) + "px";
  }

  function isSafePhoto(v) {
    const s = String(v || "").trim();
    return /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,/i.test(s) || /^https?:\/\//i.test(s);
  }

  function isSafeHttp(v) {
    return /^https?:\/\//i.test(String(v || "").trim());
  }

  function addRow(kv, label, content) {
    if (content === null || content === undefined) return;
    if (typeof content === "string" && !content.trim()) return;
    const k = document.createElement("div");
    k.className = "k";
    k.textContent = label;
    const v = document.createElement("div");
    v.className = "v";
    if (typeof content === "string" || typeof content === "number") {
      v.textContent = String(content);
    } else if (Array.isArray(content)) {
      if (!content.length) return;
      for (const el of content) v.appendChild(el);
    } else {
      v.appendChild(content);
    }
    kv.append(k, v);
  }

  function makePersonJumpLink(target, allPeople, suffix) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kv-link";
    btn.textContent = window.FTKinship.getFullName(target);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      window.FTApp?.focusPerson?.(target.id);
      open(target, allPeople);
    });
    if (!suffix) return btn;
    const wrap = document.createElement("span");
    wrap.appendChild(btn);
    const meta = document.createElement("span");
    meta.className = "kv-union-meta";
    meta.textContent = suffix;
    wrap.appendChild(meta);
    return wrap;
  }

  function open(person, peopleArg) {
    if (!person) return;
    const K = window.FTKinship;
    const people = Array.isArray(peopleArg) ? peopleArg : (window.FTAppState?.getPeople?.() || []);
    const branches = window.FTAppState?.getBranches?.() || [];
    const savedRoot = window.FTAppState?.getRootId?.() || null;

    const graph = K.buildGraph(people);
    const current = graph.byId.get(String(person.id)) || person;
    window.FTAppSelectedPerson = current;
    window.FT_SELECTED_PERSON = current;

    const patriarch = K.pickPatriarch(graph, savedRoot);
    const isPatriarch = patriarch && String(patriarch.id) === String(current.id);
    const gens = K.computeGenerations(graph, patriarch?.id);
    const genNum = gens.get(String(current.id));
    const { branchOfPerson } = K.computeBranchMap(graph, patriarch?.id, branches);
    const branchInfo = branchOfPerson.get(String(current.id));
    const desc = K.computeDescendantStats(current.id, graph);
    const parents = graph.parentsOf.get(String(current.id)) || {};
    const unions = graph.unionsOf.get(String(current.id)) || [];
    const sex = K.normSex(current);
    const dead = K.isDeceased(current);
    const ageInfo = K.calcAge(current);

    // Header: Photo + Name + Subtitle (Patriarch · Generation · Branch)
    const photoWrap = $("#panel-photo-wrap");
    if (photoWrap) {
      photoWrap.replaceChildren();
      const photoRaw = String(current.photoUrl || current.photo || "").trim();
      if (isSafePhoto(photoRaw)) {
        const img = document.createElement("img");
        img.className = "panel-photo-thumb";
        img.src = photoRaw;
        img.alt = K.getFullName(current);
        photoWrap.appendChild(img);
        photoWrap.hidden = false;
      } else {
        photoWrap.hidden = true;
      }
    }

    $("#panel-name").textContent = K.getFullName(current) || "—";
    const subParts = [];
    if (isPatriarch) subParts.push(t("patriarch"));
    if (genNum) subParts.push(t("generationFmt", genNum));
    if (!isPatriarch && branchInfo?.name) subParts.push(branchInfo.name);
    $("#panel-subtitle").textContent = subParts.join(" · ");

    // Build ONLY non-empty data rows
    const kv = $("#panel-kv");
    kv.replaceChildren();

    const birthDisp = K.formatDateDisplay(current.birthDate, current.birthYear);
    if (birthDisp) addRow(kv, t("birth"), birthDisp);

    if (dead) {
      const deathDisp = K.formatDateDisplay(current.deathDate, current.deathYear);
      addRow(kv, t("death"), deathDisp || t("deceased"));
    }

    if (ageInfo) {
      const approxPrefix = ageInfo.approximate ? "~" : "";
      addRow(kv, ageInfo.isLived ? t("lived") : t("age"), `${approxPrefix}${ageInfo.years} ${t("yearsShort")}`);
    }

    if (current.patronymic) addRow(kv, t("patronymic"), current.patronymic);
    if (current.birthPlace) addRow(kv, t("birthPlace"), current.birthPlace);
    if (current.residence) addRow(kv, t("residence"), current.residence);
    if (current.burialPlace) addRow(kv, t("burialPlace"), current.burialPlace);
    if (current.occupation) addRow(kv, t("occupation"), current.occupation);

    // Parents (strictly separate fatherId, motherId, and ambiguous legacy parentId!)
    if (parents.fatherId && graph.byId.has(parents.fatherId)) {
      addRow(kv, t("father"), makePersonJumpLink(graph.byId.get(parents.fatherId), people));
    }
    if (parents.motherId && graph.byId.has(parents.motherId)) {
      addRow(kv, t("mother"), makePersonJumpLink(graph.byId.get(parents.motherId), people));
    }
    if (parents.legacyParentId && graph.byId.has(parents.legacyParentId)) {
      addRow(kv, t("parentUnspecified"), makePersonJumpLink(graph.byId.get(parents.legacyParentId), people));
    }

    // Spouses (linked cards supporting multiple marriages, or legacy free-text fallback)
    if (unions.length) {
      const spouseEls = [];
      for (const u of unions) {
        const sp = graph.byId.get(String(u.partnerId));
        if (!sp) continue;
        const metaParts = [];
        if (u.status && u.status !== "married") metaParts.push(unionStatusLabel(u.status));
        if (u.startYear) metaParts.push(u.endYear ? `${u.startYear}–${u.endYear}` : `${u.startYear}`);
        const suffix = metaParts.length ? `(${metaParts.join(", ")})` : "";
        spouseEls.push(makePersonJumpLink(sp, people, suffix));
      }
      const spLabel = sex === "M" ? t("wife") : (sex === "F" ? t("husband") : t("spouse"));
      addRow(kv, spLabel, spouseEls);
    } else if (String(current.spouse || "").trim()) {
      const spLabel = sex === "M" ? t("wife") : (sex === "F" ? t("husband") : t("spouse"));
      addRow(kv, spLabel, String(current.spouse).trim());
    }

    // Auto-calculated descendant counts (non-zero rows only, zero double counting!)
    if (desc.sons > 0) addRow(kv, t("sons"), desc.sons);
    if (desc.daughters > 0) addRow(kv, t("daughters"), desc.daughters);
    if (desc.unknownChildren > 0) addRow(kv, t("children"), desc.childrenTotal);
    if (desc.grandchildren > 0) addRow(kv, t("grandchildren"), desc.grandchildren);
    if (desc.greatGrandchildren > 0) addRow(kv, t("greatGrandchildren"), desc.greatGrandchildren);

    if (current.biography) addRow(kv, t("biography"), current.biography);
    if (current.note) addRow(kv, t("note"), current.note);

    // Social links
    const links = Array.isArray(current.socialLinks) ? current.socialLinks.filter((l) => isSafeHttp(l?.url)) : [];
    if (!links.length && isSafeHttp(current.socialUrl)) {
      links.push({ label: "", url: current.socialUrl });
    }
    if (links.length) {
      const els = links.map((l) => {
        const a = document.createElement("a");
        a.className = "kv-link";
        a.href = l.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = l.label || (l.url.length > 34 ? l.url.slice(0, 31) + "…" : l.url);
        return a;
      });
      addRow(kv, t("socialLinks"), els);
    }

    // Documents
    const docs = Array.isArray(current.documents) ? current.documents.filter((d) => d && (d.title || d.url)) : [];
    if (docs.length) {
      const docEls = docs.map((d) => {
        const row = document.createElement("div");
        row.className = "kv-doc-item";
        if (isSafeHttp(d.url)) {
          const a = document.createElement("a");
          a.href = d.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = d.title || d.url;
          row.appendChild(a);
        } else {
          row.textContent = d.title || "";
        }
        return row;
      });
      addRow(kv, t("documents"), docEls);
    }

    if (current.source) addRow(kv, t("source"), current.source);

    // Action buttons matching the selected person
    const sess = window.FTAppState?.getSession?.() || null;
    const can = !!window.FTAppPerm?.canEdit?.(sess, current);
    const btnSon = $("#btn-add-son");
    const btnDaughter = $("#btn-add-daughter");
    const btnSpouse = $("#btn-add-spouse");
    const btnEdit = $("#btn-edit");

    btnSon.textContent = t("addSon");
    btnDaughter.textContent = t("addDaughter");
    btnSpouse.textContent = sex === "M" ? t("addWife") : (sex === "F" ? t("addHusband") : t("addSpouse"));
    btnEdit.textContent = t("edit");
    btnSon.disabled = btnDaughter.disabled = btnSpouse.disabled = btnEdit.disabled = !can;

    // More actions menu (cleanly holds ancestor, father, mother, links, patriarch, protected delete)
    const more = $("#panel-more");
    if (more) more.open = false;
    const btnAnc = $("#btn-add-ancestor");
    const btnFather = $("#btn-add-father");
    const btnMother = $("#btn-add-mother");
    const btnLinks = $("#btn-manage-links");
    const btnSetPat = $("#btn-set-patriarch");
    const btnDel = $("#btn-delete");

    btnAnc.textContent = t("addAncestor");
    btnFather.textContent = t("addFather");
    btnMother.textContent = t("addMother");
    btnLinks.textContent = t("changeLinks");
    btnSetPat.textContent = t("setPatriarch");
    btnDel.textContent = t("delete");

    btnAnc.hidden = !(can && isPatriarch);
    btnFather.hidden = !(can && !parents.fatherId);
    btnMother.hidden = !(can && !parents.motherId);
    btnLinks.hidden = !can;
    btnSetPat.hidden = !(can && !isPatriarch && !current.isSpouseCard);

    // Protect Patriarch from accidental deletion!
    if (isPatriarch) {
      btnDel.disabled = true;
      btnDel.title = t("cannotDeletePatriarch");
      btnDel.hidden = false;
    } else {
      btnDel.disabled = !can;
      btnDel.title = "";
      btnDel.hidden = !can;
    }

    const actions = document.querySelector(".panel-actions");
    if (actions) actions.style.display = can ? "" : "none";
    if (more) more.style.display = can ? "" : "none";

    const bulkBar = $("#panel-bulk-bar");
    if (bulkBar) bulkBar.hidden = !(can && !current.isSpouseCard);

    const moveState = K.getSiblingMoveState ? K.getSiblingMoveState(people, current.id) : { canLeft: false, canRight: false };
    const orderRow = $("#panel-order-row");
    const btnLeft = $("#btn-move-left");
    const btnRight = $("#btn-move-right");
    if (btnLeft) {
      btnLeft.textContent = t("moveBranchLeft");
      btnLeft.disabled = !moveState.canLeft;
    }
    if (btnRight) {
      btnRight.textContent = t("moveBranchRight");
      btnRight.disabled = !moveState.canRight;
    }
    if (orderRow) orderRow.hidden = !(can && (moveState.canLeft || moveState.canRight));

    const pnl = panelEl();
    pnl.classList.remove("hidden");
    pnl.__justOpened = true;
    setTimeout(() => { try { pnl.__justOpened = false; } catch {} }, 0);
    pnl.scrollTop = 0;
    placeNearPerson(pnl, current.id);
  }

  function close() {
    $("#panel")?.classList.add("hidden");
  }

  function bubble(p, anchorEl) {
    let b = document.getElementById("node-bubble");
    if (!b) {
      b = document.createElement("div");
      b.id = "node-bubble";
      b.className = "node-bubble hidden";
      document.body.appendChild(b);
      document.addEventListener("click", () => b.classList.add("hidden"));
      b.addEventListener("click", (e) => e.stopPropagation());
    }
    const K = window.FTKinship;
    const people = window.FTAppState?.getPeople?.() || [];
    const graph = K.buildGraph(people);
    const desc = K.computeDescendantStats(p.id, graph);
    const r = anchorEl.getBoundingClientRect();
    const title = document.createElement("div");
    title.className = "ttl";
    title.textContent = K.getFullName(p) || "—";
    b.replaceChildren(title);
    const rows = [];
    if (p.birthYear) rows.push([t("birth"), p.birthYear]);
    if (K.isDeceased(p)) rows.push([t("status"), t("deceased")]);
    if (desc.sons) rows.push([t("sons"), desc.sons]);
    if (desc.daughters) rows.push([t("daughters"), desc.daughters]);
    for (const [lbl, val] of rows) {
      const row = document.createElement("div");
      row.className = "row";
      row.appendChild(document.createElement("span")).textContent = lbl;
      row.appendChild(document.createElement("b")).textContent = String(val);
      b.appendChild(row);
    }
    b.style.left = Math.round(r.right + 12) + "px";
    b.style.top = Math.round(r.top + r.height / 2 - 40) + "px";
    b.classList.remove("hidden");
  }

  let ctxMenuEl = null;

  function closeContextMenu() {
    if (!ctxMenuEl) return;
    ctxMenuEl.hidden = true;
    ctxMenuEl.replaceChildren();
  }

  function ensureContextMenu() {
    if (ctxMenuEl) return ctxMenuEl;
    const menu = document.createElement("div");
    menu.id = "person-ctx-menu";
    menu.className = "person-ctx-menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    menu.addEventListener("click", (e) => e.stopPropagation());
    menu.addEventListener("contextmenu", (e) => e.preventDefault());
    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); closeContextMenu(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = [...menu.querySelectorAll("button.ctx-item:not(:disabled)")];
      if (!items.length) return;
      e.preventDefault();
      const idx = items.indexOf(document.activeElement);
      const next = e.key === "ArrowDown"
        ? (idx + 1) % items.length
        : (idx <= 0 ? items.length - 1 : idx - 1);
      items[next]?.focus();
    });
    document.body.appendChild(menu);
    ctxMenuEl = menu;
    return menu;
  }

  function addCtxItem(menu, label, onClick, opts = {}) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ctx-item" + (opts.danger ? " is-danger" : "");
    btn.setAttribute("role", "menuitem");
    const span = document.createElement("span");
    span.textContent = label;
    btn.appendChild(span);
    if (opts.disabled) {
      btn.disabled = true;
      if (opts.title) btn.title = opts.title;
    } else {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeContextMenu();
        onClick?.();
      });
    }
    menu.appendChild(btn);
  }

  function addCtxSep(menu) {
    const sep = document.createElement("div");
    sep.className = "ctx-sep";
    sep.setAttribute("role", "separator");
    menu.appendChild(sep);
  }

  function openContextMenu(personId, clientX, clientY) {
    if (window.FTLayout?.getMode() === "radial") return closeContextMenu();
    const K = window.FTKinship;
    const people = window.FTAppState?.getPeople?.() || [];
    const graph = K.buildGraph(people);
    const current = graph.byId.get(String(personId));
    if (!current) return;

    const savedRoot = window.FTAppState?.getRootId?.() || null;
    const patriarch = K.pickPatriarch(graph, savedRoot);
    const isPatriarch = Boolean(patriarch && String(patriarch.id) === String(current.id));
    const gens = K.computeGenerations(graph, patriarch?.id);
    const genNum = gens.get(String(current.id));
    const parents = graph.parentsOf.get(String(current.id)) || {};
    const sex = K.normSex(current);
    const sess = window.FTAppState?.getSession?.() || null;
    const can = Boolean(window.FTAppPerm?.canEdit?.(sess, current));

    close();
    const menu = ensureContextMenu();
    menu.replaceChildren();

    const hdr = document.createElement("div");
    hdr.className = "ctx-header";
    const nm = document.createElement("div");
    nm.className = "ctx-name";
    nm.textContent = K.getFullName(current) || "—";
    hdr.appendChild(nm);
    const subParts = [];
    if (isPatriarch) subParts.push(t("patriarch"));
    if (genNum) subParts.push(t("generationFmt", genNum));
    if (subParts.length) {
      const sub = document.createElement("div");
      sub.className = "ctx-sub";
      sub.textContent = subParts.join(" · ");
      hdr.appendChild(sub);
    }
    menu.appendChild(hdr);

    addCtxItem(menu, t("openCard"), () => open(current, people));

    if (can) {
      const moveState = K.getSiblingMoveState ? K.getSiblingMoveState(people, current.id) : { canLeft: false, canRight: false };
      addCtxItem(menu, t("edit"), () => window.FTAppModal?.person?.openEdit?.(current));
      addCtxSep(menu);
      addCtxItem(menu, t("addSon"), () => window.FTAppModal?.person?.openAddChild?.(current, "M"));
      addCtxItem(menu, t("addDaughter"), () => window.FTAppModal?.person?.openAddChild?.(current, "F"));
      if (!current.isSpouseCard) {
        addCtxItem(menu, t("addMultipleChildren"), () => window.FTAppModal?.person?.openAddChild?.(current, "", 2));
      }
      addCtxItem(
        menu,
        sex === "M" ? t("addWife") : (sex === "F" ? t("addHusband") : t("addSpouse")),
        () => window.FTAppModal?.person?.openAddSpouse?.(current),
      );
      if (moveState.canLeft || moveState.canRight) {
        addCtxSep(menu);
        addCtxItem(menu, t("moveBranchLeft"), () => movePersonBranch(current.id, -1), { disabled: !moveState.canLeft });
        addCtxItem(menu, t("moveBranchRight"), () => movePersonBranch(current.id, 1), { disabled: !moveState.canRight });
      }
      if (!parents.fatherId) {
        addCtxItem(menu, t("addFather"), () => window.FTAppModal?.person?.openAddParentByRole?.(current, "father"));
      }
      if (!parents.motherId) {
        addCtxItem(menu, t("addMother"), () => window.FTAppModal?.person?.openAddParentByRole?.(current, "mother"));
      }
      addCtxSep(menu);
      addCtxItem(menu, t("changeLinks"), () => window.FTAppModal?.person?.openManageLinks?.(current));
      if (!isPatriarch && !current.isSpouseCard) {
        addCtxItem(menu, t("setPatriarch"), async () => {
          if (!confirm(t("confirmSetPatriarch", K.getFullName(current)))) return;
          window.FTAppState?.setRootId?.(String(current.id));
          const res = window.FTGenSync?.pushNow ? await window.FTGenSync.pushNow() : { ok: true };
          if (!res?.ok) {
            window.FTAppUI?.toast?.show?.(res?.error || t("saveFailed"));
            return;
          }
          window.dispatchEvent(new Event("ft:people"));
          window.FTApp?.redraw?.();
          open(current, window.FTAppState.getPeople());
          window.FTAppUI?.toast?.show?.(t("patriarchUpdated"));
        });
      }
      addCtxSep(menu);
      addCtxItem(menu, t("delete"), () => window.FTAppModal?.person?.askDelete?.(current), {
        danger: true,
        disabled: isPatriarch,
        title: isPatriarch ? t("cannotDeletePatriarch") : "",
      });
    }

    menu.style.left = "0px";
    menu.style.top = "0px";
    menu.hidden = false;
    const mw = menu.offsetWidth || 220;
    const mh = menu.offsetHeight || 220;
    const pad = 10;
    const dock = document.getElementById("tree-layout-bar")?.getBoundingClientRect();
    const bottomLimit = dock?.height ? Math.min(innerHeight - pad, dock.top - 10) : innerHeight - pad;
    const x = Math.max(pad, Math.min(clientX, innerWidth - mw - pad));
    const y = Math.max(pad, Math.min(clientY, bottomLimit - mh));
    menu.style.left = `${Math.round(x)}px`;
    menu.style.top = `${Math.round(y)}px`;
  }

  async function movePersonBranch(personId, dir) {
    const K = window.FTKinship;
    const people = window.FTAppState?.getPeople?.() || [];
    if (!K?.moveSiblingOrder || !people.length) return;
    const target = people.find((p) => p && String(p.id) === String(personId));
    if (!target || !window.FTAppPerm?.canEdit?.(window.FTAppState?.getSession?.() || null, target)) return;

    const res = K.moveSiblingOrder(people, personId, dir);
    if (!res?.ok) return;
    window.FTAppState?.setPeople?.(res.people);
    const saveRes = window.FTGenSync?.pushNow ? await window.FTGenSync.pushNow() : { ok: true };
    if (!saveRes?.ok) {
      window.FTApp?.redraw?.();
      window.FTAppUI?.toast?.show?.(saveRes?.error || t("saveFailed"));
      return;
    }
    window.dispatchEvent(new Event("ft:people"));
    window.FTApp?.redraw?.();
    const fresh = res.people.find((p) => p && String(p.id) === String(personId)) || target;
    open(fresh, res.people);
    window.FTAppUI?.toast?.show?.(t(dir < 0 ? "branchMovedLeft" : "branchMovedRight"));
  }

  function wire() {
    $("#panel-close")?.addEventListener("click", close);
    const pnl = panelEl();
    if (!pnl) return;

    const treeSvg = $("#tree-svg");
    treeSvg?.addEventListener("contextmenu", (e) => {
      const nodeEl = e.target?.closest?.("[data-person-id]");
      if (!nodeEl || !treeSvg.contains(nodeEl)) return;
      const pid = nodeEl.getAttribute("data-person-id");
      if (!pid) return;
      e.preventDefault();
      e.stopPropagation();
      openContextMenu(pid, e.clientX, e.clientY);
    });
    document.addEventListener("click", (e) => {
      if (ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) closeContextMenu();
    });
    document.addEventListener("pointerdown", (e) => {
      if (e.button === 0 && ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) closeContextMenu();
    });
    document.addEventListener("wheel", closeContextMenu, { passive: true });
    window.addEventListener("resize", closeContextMenu);
    window.addEventListener("blur", closeContextMenu);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeContextMenu();
    });

    const reposition = () => {
      if (!pnl.classList.contains("hidden") && window.FTAppSelectedPerson) {
        placeNearPerson(pnl, window.FTAppSelectedPerson.id);
      }
    };
    window.addEventListener("resize", reposition);
    new ResizeObserver(reposition).observe(pnl);
    const vp = $("#tree-viewport");
    if (vp) new MutationObserver(reposition).observe(vp, { attributes: true, attributeFilter: ["transform"] });
    const grp = $("#tree-group");
    if (grp) new MutationObserver(reposition).observe(grp, { childList: true });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#editModal:not(.hidden)") && !$("#linksModal:not(.hidden)")) close();
    });
    pnl.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", (e) => {
      if (pnl.classList.contains("hidden") || pnl.__justOpened) return;
      if (pnl.contains(e.target)) return;
      close();
    });

    const cur = () => window.FTLayout?.getMode() === "radial" ? null : window.FTAppSelectedPerson;
    $("#btn-add-son")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddChild?.(cur(), "M"));
    $("#btn-add-daughter")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddChild?.(cur(), "F"));
    $("#btn-add-spouse")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddSpouse?.(cur()));
    $("#btn-edit")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openEdit?.(cur()));
    $("#panel-bulk-bar")?.querySelectorAll("[data-bulk-n]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = cur();
        if (!p) return;
        const n = Math.max(2, Math.min(20, Number(btn.dataset.bulkN) || 2));
        const inp = $("#panel-bulk-count");
        if (inp) inp.value = String(n);
        window.FTAppModal?.person?.openAddChild?.(p, "", n);
      });
    });
    $("#btn-add-bulk")?.addEventListener("click", () => {
      const p = cur();
      if (!p) return;
      const n = Math.max(2, Math.min(20, Number($("#panel-bulk-count")?.value) || 2));
      window.FTAppModal?.person?.openAddChild?.(p, "", n);
    });
    $("#btn-move-left")?.addEventListener("click", () => cur() && movePersonBranch(cur().id, -1));
    $("#btn-move-right")?.addEventListener("click", () => cur() && movePersonBranch(cur().id, 1));

    $("#btn-add-ancestor")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddAncestor?.(cur()));
    $("#btn-add-father")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddParentByRole?.(cur(), "father"));
    $("#btn-add-mother")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddParentByRole?.(cur(), "mother"));
    $("#btn-manage-links")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openManageLinks?.(cur()));
    $("#btn-set-patriarch")?.addEventListener("click", async () => {
      const p = cur();
      if (!p) return;
      if (!confirm(t("confirmSetPatriarch", window.FTKinship.getFullName(p)))) return;
      window.FTAppState?.setRootId?.(String(p.id));
      const res = window.FTGenSync?.pushNow ? await window.FTGenSync.pushNow() : { ok: true };
      if (!res?.ok) {
        window.FTAppUI?.toast?.show?.(res?.error || t("saveFailed"));
        return;
      }
      window.dispatchEvent(new Event("ft:people"));
      window.FTApp?.redraw?.();
      open(p, window.FTAppState.getPeople());
      window.FTAppUI?.toast?.show?.(t("patriarchUpdated"));
    });
    $("#btn-delete")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.askDelete?.(cur()));
  }

  if (document.readyState !== "loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, { once: true });

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.panel = { open, close, bubble, placeNearPerson, openContextMenu, closeContextMenu };
  window.FT_refreshPanelLinks = () => {};
})();
