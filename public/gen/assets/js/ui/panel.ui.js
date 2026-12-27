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
         || document.querySelector(`#tree-group .r-node[data-person-id="${CSS.escape(String(id))}"]`))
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

  function wire() {
    $("#panel-close")?.addEventListener("click", close);
    const pnl = panelEl();
    if (!pnl) return;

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

    const cur = () => window.FTAppSelectedPerson;
    $("#btn-add-son")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddChild?.(cur(), "M"));
    $("#btn-add-daughter")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddChild?.(cur(), "F"));
    $("#btn-add-spouse")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openAddSpouse?.(cur()));
    $("#btn-edit")?.addEventListener("click", () => cur() && window.FTAppModal?.person?.openEdit?.(cur()));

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
  window.FTAppUI.panel = { open, close, bubble, placeNearPerson };
  window.FT_refreshPanelLinks = () => {};
})();
