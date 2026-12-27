// assets/js/modals/person.modal.js
// Desktop Person Add/Edit Modal & Relationship Manager Modal.
// Fixes:
// 1. Minimal-diff editing: preserves untouched fields, partial dates (YYYY / YYYY-MM / YYYY-MM-DD),
//    document IDs/docTypes/notes, social links, sources, and custom metadata.
// 2. Delete safety: never mutates unrelated people or wipes legacy free-text spouse strings;
//    prunes only now-empty auto-created branches.
// 3. Explicit second-parent picker when adding a child: NEVER auto-assigns ex-spouses,
//    NEVER treats shared child as automatic marriage.
// 4. Unique immutable branch IDs (`branch-<personId>`): never merges same-name children,
//    never overwrites manually named branches.
// 5. Unified strict date validation (calendar validity, leap years, partial dates, no future/paradoxical dates).
// 6. Async photo upload guarded by unique request session ID; disables Save while processing.
// 7. Reliable save: awaits server confirmation (`FTGenSync.pushNow()`) BEFORE showing success toast!
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const t = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);
  const K = () => window.FTKinship;

  function toast(m) {
    const fn = window.FTAppUI?.toast?.show;
    if (typeof fn === "function") { fn(m); return; }
    alert(String(m ?? ""));
  }

  function getPeople() { return window.FTAppState?.getPeople?.() || []; }
  function setPeople(arr) { window.FTAppState?.setPeople?.(arr); }
  function getBranches() { return window.FTAppState?.getBranches?.() || []; }
  function setBranches(list) {
    if (window.FTAppState?.setBranches) window.FTAppState.setBranches(list);
    else {
      window.FT = window.FT || {};
      window.FT.branches = list;
      try { sessionStorage.setItem("ft_branches_v1", JSON.stringify(list)); } catch {}
    }
  }
  function getRootId() { return window.FTAppState?.getRootId?.() || null; }
  function setRootId(id, opts) { window.FTAppState?.setRootId?.(id, opts); }
  function getSession() { return window.FTAppState?.getSession?.() || null; }
  function canEdit(person) { return !!window.FTAppPerm?.canEdit?.(getSession(), person); }
  function redraw() { window.FTApp?.redraw?.(); }

  // Async modal session counter to prevent slow photo uploads from leaking into another person
  let editSessionId = 0;
  let photoBusyCount = 0;
  let isSaving = false;

  function syncSaveButtonState() {
    const btn = $("#m-save");
    if (!btn) return;
    btn.disabled = photoBusyCount > 0 || isSaving;
  }

  function setPhotoStatus(text, isError) {
    const el = $("#m-photo-status");
    if (!el) return;
    el.textContent = text || "";
    el.dataset.error = isError ? "1" : "";
    el.hidden = !text;
  }

  function nextId(people) {
    let max = 0;
    const used = new Set();
    for (const p of people) {
      const id = String(p?.id || "");
      used.add(id);
      const m = id.match(/^M-(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    let seq = max + 1;
    while (used.has("M-" + String(seq).padStart(4, "0"))) seq++;
    return "M-" + String(seq).padStart(4, "0");
  }

  function setPhotoPreview(url) {
    const prev = $("#m-photo-preview");
    const clr = $("#m-photo-clear");
    const u = String(url || "").trim();
    const valid = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,/i.test(u) || /^https?:\/\//i.test(u);
    if (prev) {
      prev.src = valid ? u : "";
      prev.style.display = valid ? "block" : "none";
    }
    if (clr) clr.style.display = valid ? "" : "none";
  }

  function compressPhotoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type || "")) {
        return reject(new Error("Ընտրեք միայն JPEG, PNG, WebP կամ GIF նկար։"));
      }
      if (file.size > 10 * 1024 * 1024) {
        return reject(new Error("Նկարը չափազանց մեծ է (առավ. 10MB)։"));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Չհաջողվեց կարդալ նկարը։"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Անվավեր նկարի ֆայլ։"));
        img.onload = () => {
          const MAX = 240;
          const scale = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }
  window.FTCompressPhoto = compressPhotoFile;

  function appendSocialRow(label = "", url = "") {
    const list = $("#m-social-list");
    if (!list) return;
    const row = document.createElement("div");
    row.className = "dyn-row";
    const inpLbl = document.createElement("input");
    inpLbl.type = "text";
    inpLbl.placeholder = "Անուն (օր. Facebook)";
    inpLbl.value = label;
    inpLbl.className = "soc-lbl";
    const inpUrl = document.createElement("input");
    inpUrl.type = "url";
    inpUrl.placeholder = "https://...";
    inpUrl.value = url;
    inpUrl.className = "soc-url";
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "×";
    del.addEventListener("click", () => row.remove());
    row.append(inpLbl, inpUrl, del);
    list.appendChild(row);
  }

  function appendDocRow(doc) {
    const list = $("#m-doc-list");
    if (!list) return;
    const item = typeof doc === "object" && doc ? doc : { title: String(doc || "") };
    const row = document.createElement("div");
    row.className = "dyn-row";
    row.dataset.docId = item.id || ("DOC-" + Math.random().toString(36).slice(2, 7).toUpperCase());
    row.dataset.docType = String(item.docType || "");
    row.dataset.docNote = String(item.note || "");

    const inpTitle = document.createElement("input");
    inpTitle.type = "text";
    inpTitle.placeholder = t("docTitlePlaceholder");
    inpTitle.value = String(item.title || "");
    inpTitle.className = "doc-title";
    const inpUrl = document.createElement("input");
    inpUrl.type = "url";
    inpUrl.placeholder = t("docUrlPlaceholder");
    inpUrl.value = String(item.url || "");
    inpUrl.className = "doc-url";
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "×";
    del.addEventListener("click", () => row.remove());
    row.append(inpTitle, inpUrl, del);
    list.appendChild(row);
  }

  function placeEditor() {
    const m = $("#editModal");
    if (!m || m.classList.contains("hidden")) return;
    window.FTAppUI.panel.placeNearPerson(m.querySelector(".modal-card"), m.dataset.anchor);
  }

  function openModal(on, anchorPerson, contextText) {
    editSessionId += 1;
    photoBusyCount = 0;
    isSaving = false;
    setPhotoStatus("");
    syncSaveButtonState();

    const m = $("#editModal");
    if (!m) return;
    if (on) {
      window.FTAppUI?.panel?.close?.();
      $("#m-more").open = false;
      m.dataset.anchor = anchorPerson?.id || "";
      $("#m-context").textContent = contextText || "";
    } else {
      const pf = $("#m-photo-file");
      if (pf) pf.value = "";
    }
    m.classList.toggle("hidden", !on);
    if (on) {
      m.querySelector(".grid").scrollTop = 0;
      placeEditor();
      $("#m-first-name").focus({ preventScroll: true });
    }
  }

  function fillForm(p, defaults = {}) {
    const parts = p
      ? K().splitLegacyName(p)
      : { firstName: "", lastName: defaults.lastName || "", patronymic: defaults.patronymic || "" };
    $("#m-first-name").value = parts.firstName || "";
    $("#m-last-name").value = parts.lastName || "";
    $("#m-patronymic").value = parts.patronymic || "";
    $("#m-birth").value = p?.birthYear ?? "";
    // Preserve partial AND full dates: YYYY, YYYY-MM, YYYY-MM-DD (never wipe partial dates!)
    $("#m-birth-date").value = String(p?.birthDate || "").trim();
    $("#m-birth-place").value = p?.birthPlace || "";
    $("#m-residence").value = p?.residence || "";
    $("#m-death").value = p?.deathYear ?? "";
    $("#m-death-date").value = String(p?.deathDate || "").trim();
    const dead = p ? K().isDeceased(p) : false;
    $("#m-deceased").value = String(dead);
    $("#m-burial-place").value = p?.burialPlace || "";
    $("#m-occupation").value = p?.occupation || "";
    $("#m-biography").value = p?.biography || "";
    $("#m-source").value = p?.source || "";
    $("#m-note").value = p?.note || "";
    const sx = p ? K().normSex(p) : (defaults.sex || "");
    $("#m-sex").value = (sx === "M" || sx === "F") ? sx : "";
    $("#m-photo").value = p?.photoUrl || "";
    if ($("#m-photo-file")) $("#m-photo-file").value = "";
    setPhotoPreview(p?.photoUrl || "");
    $("#m-branch").value = "";

    $("#m-social-list").replaceChildren();
    const sLinks = Array.isArray(p?.socialLinks) ? p.socialLinks : [];
    if (sLinks.length) sLinks.forEach((l) => appendSocialRow(l.label || "", l.url || ""));
    else if (p?.socialUrl) appendSocialRow("", p.socialUrl);

    $("#m-doc-list").replaceChildren();
    const docs = Array.isArray(p?.documents) ? p.documents : [];
    docs.forEach((d) => appendDocRow(d));

    $("#m-union-fields").style.display = defaults.showUnion ? "" : "none";
    $("#m-union-status").value = "married";
    $("#m-union-year").value = "";
    $("#m-union-place").value = "";

    const opWrap = $("#m-other-parent-wrap");
    if (opWrap) opWrap.style.display = defaults.showOtherParent ? "" : "none";
  }

  function readForm() {
    const firstName = $("#m-first-name").value.trim();
    const lastName = $("#m-last-name").value.trim();
    const patronymic = $("#m-patronymic").value.trim();
    const birthDate = $("#m-birth-date").value.trim();
    const deathDate = $("#m-death-date").value.trim();
    const birthYearStr = $("#m-birth").value.trim();
    const deathYearStr = $("#m-death").value.trim();
    const byNum = birthYearStr !== "" ? Number(birthYearStr) : null;
    const dyNum = deathYearStr !== "" ? Number(deathYearStr) : null;

    const birthYear = birthYearStr !== "" && Number.isInteger(byNum)
      ? byNum
      : (birthDate ? K().parseYear(birthDate) : null);
    const deathYear = deathYearStr !== "" && Number.isInteger(dyNum)
      ? dyNum
      : (deathDate ? K().parseYear(deathDate) : null);

    const decSel = $("#m-deceased").value === "true";
    const deceased = decSel || deathYear !== null || Boolean(deathDate);
    const sexRaw = $("#m-sex").value.trim();
    const sex = (sexRaw === "M" || sexRaw === "F") ? sexRaw : "";

    const socialLinks = [...document.querySelectorAll("#m-social-list .dyn-row")]
      .map((row) => ({
        label: row.querySelector(".soc-lbl").value.trim(),
        url: row.querySelector(".soc-url").value.trim(),
      }))
      .filter((x) => /^https?:\/\//i.test(x.url));

    const documents = [...document.querySelectorAll("#m-doc-list .dyn-row")]
      .map((row) => ({
        id: row.dataset.docId,
        title: row.querySelector(".doc-title").value.trim(),
        url: row.querySelector(".doc-url").value.trim(),
        docType: row.dataset.docType || "",
        note: row.dataset.docNote || "",
      }))
      .filter((x) => x.title || x.url || x.note);

    return {
      firstName,
      lastName,
      patronymic,
      name: K().composeName(firstName, lastName),
      birthYearRaw: birthYearStr,
      deathYearRaw: deathYearStr,
      birthYear,
      birthDate,
      birthPlace: $("#m-birth-place").value.trim(),
      residence: $("#m-residence").value.trim(),
      deathYear,
      deathDate,
      deceased,
      status: deceased ? "deceased" : "alive",
      burialPlace: $("#m-burial-place").value.trim(),
      occupation: $("#m-occupation").value.trim(),
      biography: $("#m-biography").value.trim(),
      source: $("#m-source").value.trim(),
      note: $("#m-note").value.trim(),
      sex,
      gender: sex ? sex.toLowerCase() : "",
      photoUrl: $("#m-photo").value.trim(),
      socialUrl: socialLinks[0]?.url || "",
      socialLinks,
      documents,
      clanName: $("#m-branch").value.trim(),
      unionMeta: {
        status: $("#m-union-status").value || "married",
        startYear: K().parseYear($("#m-union-year").value),
        place: $("#m-union-place").value.trim(),
      },
    };
  }

  function validateRawYearInputs(d) {
    if (d.birthYearRaw !== "" && (!/^\d+$/.test(d.birthYearRaw) || Number(d.birthYearRaw) < 0 || Number(d.birthYearRaw) > 2200)) {
      return { ok: false, error: `Անվավեր ծննդյան տարեթիվ (${d.birthYearRaw})` };
    }
    if (d.deathYearRaw !== "" && (!/^\d+$/.test(d.deathYearRaw) || Number(d.deathYearRaw) < 0 || Number(d.deathYearRaw) > 2200)) {
      return { ok: false, error: `Անվավեր մահվան տարեթիվ (${d.deathYearRaw})` };
    }
    return K().validatePersonDates({
      birthYear: d.birthYearRaw !== "" ? Number(d.birthYearRaw) : null,
      birthDate: d.birthDate,
      deathYear: d.deathYearRaw !== "" ? Number(d.deathYearRaw) : null,
      deathDate: d.deathDate,
    });
  }

  // Unique immutable branch ID keyed by person ID (never collides for same-name children!)
  function ensureBranchForChild(childId, childName, explicitBranchName) {
    const branches = getBranches().slice();
    const slug = `branch-${childId}`;
    if (!branches.some((b) => b && b.clan === slug)) {
      const palette = K().BRANCH_PALETTE;
      const usedColors = new Set(branches.map((b) => b?.color));
      const freeColor = palette.find((c) => !usedColors.has(c)) || palette[branches.length % palette.length];
      const hasCustom = Boolean(explicitBranchName && explicitBranchName.trim());
      branches.push({
        clan: slug,
        name: hasCustom ? explicitBranchName.trim() : childName,
        color: freeColor,
        founderId: String(childId),
        customName: hasCustom,
        autoCreated: true,
      });
      setBranches(branches);
    }
    return slug;
  }

  // Remove ONLY auto-created (or founder-owned) branches that no longer have any members
  function pruneUnusedAutoBranches(remainingPeople) {
    const cur = getBranches();
    if (!cur.length) return;
    const usedClans = new Set(remainingPeople.map((p) => p?.clan).filter(Boolean).map(String));
    const next = cur.filter((b) => {
      if (!b || !b.clan) return false;
      if (usedClans.has(String(b.clan))) return true;
      // Keep non-auto legacy manually defined branches unless explicitly empty auto branch
      return b.autoCreated === true || (b.founderId && !remainingPeople.some((p) => String(p.id) === String(b.founderId)))
        ? false
        : true;
    });
    if (next.length !== cur.length) setBranches(next);
  }

  async function persistAndNotify(prevPeople, prevBranches, nextPeople, selectedId, message, opts) {
    isSaving = true;
    syncSaveButtonState();
    setPeople(nextPeople);
    let result = { ok: true };
    if (window.FTGenSync?.pushNow) {
      result = await window.FTGenSync.pushNow();
    }
    isSaving = false;
    syncSaveButtonState();

    if (!result?.ok) {
      // Do NOT show "Saved"! Keep changes in sessionStorage so user can retry without losing data.
      if (!opts?.keepModalOpen) {
        redraw();
      }
      toast(result?.error || t("saveFailed"));
      return false;
    }

    window.dispatchEvent(new Event("ft:people"));
    openModal(false);
    redraw();
    if (selectedId) {
      const fresh = nextPeople.find((x) => String(x.id) === String(selectedId));
      if (fresh) window.FTAppUI?.panel?.open?.(fresh, nextPeople);
    }
    toast(message);
    return true;
  }

  function populateOtherParentSelect(parent, people, graph) {
    const sel = $("#m-other-parent");
    if (!sel) return;
    sel.replaceChildren();

    const pSex = K().normSex(parent);
    const wantedSex = pSex === "M" ? "F" : (pSex === "F" ? "M" : null);
    const compatible = (cand) => {
      if (!cand || String(cand.id) === String(parent.id)) return false;
      if (!wantedSex) return true;
      const sx = K().normSex(cand);
      return sx === wantedSex || sx === "U";
    };

    const optUnknown = document.createElement("option");
    optUnknown.value = "";
    optUnknown.textContent = t("parentUnknown");
    sel.appendChild(optUnknown);

    const unions = graph.unionsOf.get(String(parent.id)) || [];
    const currentSpouses = [];
    const formerSpouses = [];
    const seenIds = new Set([String(parent.id)]);

    for (const u of unions) {
      const sp = graph.byId.get(String(u.partnerId));
      if (!sp || !compatible(sp)) continue;
      seenIds.add(String(sp.id));
      const status = String(u.status || "married").toLowerCase();
      const isCurrent = status === "married" || status === "partner";
      const labelExtra = [];
      if (u.startYear) labelExtra.push(String(u.startYear));
      if (u.endYear) labelExtra.push(`–${u.endYear}`);
      const statusLbl = !isCurrent ? t({ divorced: "unionDivorced", widowed: "unionWidowed", separated: "unionSeparated" }[status] || "unionDivorced") : "";
      const meta = [statusLbl, labelExtra.join("")].filter(Boolean).join(", ");
      const txt = `${K().getFullName(sp)}${meta ? ` (${meta})` : ""}`;
      if (isCurrent) currentSpouses.push({ id: String(sp.id), txt });
      else formerSpouses.push({ id: String(sp.id), txt });
    }

    const otherPeople = people
      .filter((cand) => !seenIds.has(String(cand.id)) && compatible(cand))
      .filter((cand) => !K().wouldCreateCycle(people, parent.id, cand.id))
      .map((cand) => ({
        id: String(cand.id),
        txt: `${K().getFullName(cand)}${cand.birthYear ? ` (${cand.birthYear})` : ""}`,
      }));

    const appendGroup = (label, items) => {
      if (!items.length) return;
      const og = document.createElement("optgroup");
      og.label = label;
      for (const it of items) {
        const o = document.createElement("option");
        o.value = it.id;
        o.textContent = it.txt;
        og.appendChild(o);
      }
      sel.appendChild(og);
    };

    appendGroup(t("currentPartnerGroup"), currentSpouses);
    appendGroup(t("formerPartnerGroup"), formerSpouses);
    appendGroup(t("otherPersonGroup"), otherPeople);

    // Preselect ONLY if there is EXACTLY ONE current active marriage/partner AND zero former ambiguity;
    // NEVER auto-select a former/divorced/widowed spouse!
    if (currentSpouses.length === 1 && formerSpouses.length === 0) {
      sel.value = currentSpouses[0].id;
    } else {
      sel.value = "";
    }
  }

  // + Որդի (presetSex="M") / + Դուստր (presetSex="F")
  function openAddChild(parent, presetSex = "") {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!parent || !canEdit(parent)) return toast("Թույլտվություն չկա");

    const people = getPeople();
    const graph = K().buildGraph(people);
    const patriarch = K().pickPatriarch(graph, getRootId());
    const isDirectChildOfPatriarch = patriarch && String(parent.id) === String(patriarch.id);
    const parentSex = K().normSex(parent);
    const pParts = K().splitLegacyName(parent);

    const titleKey = presetSex === "M" ? "modalAddSon" : (presetSex === "F" ? "modalAddDaughter" : "quickAdd");
    $("#m-title").textContent = t(titleKey);
    $("#m-branch-wrap").style.display = isDirectChildOfPatriarch ? "" : "none";

    const defLastName = parentSex === "M" ? pParts.lastName : "";
    fillForm(null, { sex: presetSex, lastName: defLastName, showOtherParent: true });
    populateOtherParentSelect(parent, people, graph);

    const ctxLabel = parentSex === "M" ? t("father") : (parentSex === "F" ? t("mother") : t("parentUnspecified"));
    openModal(true, parent, `${ctxLabel}՝ ${K().getFullName(parent)}`);

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));

      const dateChk = validateRawYearInputs(d);
      if (!dateChk.ok) return toast(dateChk.error);

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const byId = new Map(arr.map((p) => [String(p.id), p]));
      const chosenOtherId = $("#m-other-parent")?.value || "";
      const chosenOther = chosenOtherId ? byId.get(chosenOtherId) : null;

      let fatherId = null;
      let motherId = null;
      let parentId = null;

      if (parentSex === "M") {
        fatherId = String(parent.id);
        if (chosenOther && K().normSex(chosenOther) !== "M") motherId = String(chosenOther.id);
        parentId = fatherId;
      } else if (parentSex === "F") {
        motherId = String(parent.id);
        if (chosenOther && K().normSex(chosenOther) !== "F") fatherId = String(chosenOther.id);
        parentId = fatherId || motherId;
      } else {
        parentId = String(parent.id);
        if (chosenOther) {
          const ox = K().normSex(chosenOther);
          if (ox === "M") fatherId = String(chosenOther.id);
          else if (ox === "F") motherId = String(chosenOther.id);
        }
      }

      const childDraft = { birthYear: d.birthYear, birthDate: d.birthDate, deathYear: d.deathYear, deathDate: d.deathDate };
      if (fatherId) {
        const chk = K().validateParentChildDates(byId.get(fatherId), childDraft, "father");
        if (!chk.ok) return toast(chk.error);
      }
      if (motherId) {
        const chk = K().validateParentChildDates(byId.get(motherId), childDraft, "mother");
        if (!chk.ok) return toast(chk.error);
      }
      if (!fatherId && !motherId && parentId) {
        const chk = K().validateParentChildDates(byId.get(parentId), childDraft, "parent");
        if (!chk.ok) return toast(chk.error);
      }

      const id = nextId(arr);
      const { unionMeta, clanName, birthYearRaw, deathYearRaw, ...personFields } = d;
      const clan = isDirectChildOfPatriarch
        ? ensureBranchForChild(id, d.name, clanName)
        : (parent.clan || null);

      const sibCount = arr.filter((p) => p && ((fatherId && p.fatherId === fatherId) || (motherId && p.motherId === motherId) || p.parentId === parentId)).length;
      arr.push({
        id,
        ...personFields,
        parentId,
        fatherId,
        motherId,
        clan,
        unions: [],
        spouse: "",
        isSpouseCard: false,
        isHead: false,
        orderIndex: sibCount,
        createdAt: Date.now(),
      });
      await persistAndNotify(getPeople(), prevBranches, arr, parent.id, t("added"), { keepModalOpen: true });
    };
  }

  // + Կին / + Ամուսին (independent spouse person card + symmetric union)
  function openAddSpouse(person) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!person || !canEdit(person)) return toast("Թույլտվություն չկա");

    const pSex = K().normSex(person);
    const defaultSex = pSex === "M" ? "F" : (pSex === "F" ? "M" : "");
    $("#m-title").textContent = defaultSex === "F" ? t("modalAddWife") : (defaultSex === "M" ? t("modalAddHusband") : t("addSpouse"));
    $("#m-branch-wrap").style.display = "none";

    fillForm(null, { sex: defaultSex, showUnion: true });
    openModal(true, person, `${K().getFullName(person)}`);

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));
      const dateChk = validateRawYearInputs(d);
      if (!dateChk.ok) return toast(dateChk.error);

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const id = nextId(arr);
      const { unionMeta, clanName, birthYearRaw, deathYearRaw, ...personFields } = d;
      arr.push({
        id,
        ...personFields,
        parentId: null,
        fatherId: null,
        motherId: null,
        clan: person.clan || null,
        unions: [],
        spouse: "",
        isSpouseCard: true,
        isHead: false,
        createdAt: Date.now(),
      });
      K().addUnionSymmetrical(arr, person.id, id, unionMeta);
      await persistAndNotify(getPeople(), prevBranches, arr, person.id, t("added"), { keepModalOpen: true });
    };
  }

  // Add Ancestor above current Patriarch
  function openAddAncestor(currentRoot) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!currentRoot) return;

    $("#m-title").textContent = t("modalAddAncestor");
    $("#m-branch-wrap").style.display = "none";
    const rParts = K().splitLegacyName(currentRoot);
    fillForm(null, { sex: "M", lastName: rParts.lastName });
    openModal(true, currentRoot, `${K().getFullName(currentRoot)}`);

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));
      const dateChk = validateRawYearInputs(d);
      if (!dateChk.ok) return toast(dateChk.error);

      const ancRole = d.sex === "F" ? "mother" : (d.sex === "M" ? "father" : "parent");
      const pcChk = K().validateParentChildDates(d, currentRoot, ancRole);
      if (!pcChk.ok) return toast(pcChk.error);

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const newId = nextId(arr);
      const { unionMeta, clanName, birthYearRaw, deathYearRaw, ...personFields } = d;
      for (const p of arr) if (p && p.isHead) p.isHead = false;
      arr.unshift({
        id: newId,
        ...personFields,
        parentId: null,
        fatherId: null,
        motherId: null,
        clan: null,
        unions: [],
        spouse: "",
        isSpouseCard: false,
        isHead: true,
        createdAt: Date.now(),
      });
      const idx = arr.findIndex((x) => String(x.id) === String(currentRoot.id));
      if (idx >= 0) {
        if (d.sex === "M") {
          arr[idx].fatherId = newId;
          arr[idx].parentId = newId;
        } else if (d.sex === "F") {
          arr[idx].motherId = newId;
          arr[idx].parentId = arr[idx].fatherId || newId;
        } else {
          arr[idx].parentId = newId;
        }
      }
      setRootId(newId, { localOnly: true });
      await persistAndNotify(getPeople(), prevBranches, arr, newId, t("added"), { keepModalOpen: true });
    };
  }

  // Add Father ("father") or Mother ("mother") — NEVER auto-marries parents!
  function openAddParentByRole(child, role) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!child || !canEdit(child)) return toast("Թույլտվություն չկա");

    const isFather = role === "father";
    $("#m-title").textContent = isFather ? t("modalAddFather") : t("modalAddMother");
    $("#m-branch-wrap").style.display = "none";
    const cParts = K().splitLegacyName(child);
    fillForm(null, { sex: isFather ? "M" : "F", lastName: isFather ? cParts.lastName : "" });
    openModal(true, child, `${K().getFullName(child)}`);

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));
      if (isFather && d.sex === "F") return toast(t("errFemaleFather"));
      if (!isFather && d.sex === "M") return toast(t("errMaleMother"));

      const dateChk = validateRawYearInputs(d);
      if (!dateChk.ok) return toast(dateChk.error);
      const pcChk = K().validateParentChildDates(d, child, role);
      if (!pcChk.ok) return toast(pcChk.error);

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const newId = nextId(arr);
      const { unionMeta, clanName, birthYearRaw, deathYearRaw, ...personFields } = d;
      arr.push({
        id: newId,
        ...personFields,
        sex: isFather ? "M" : "F",
        gender: isFather ? "m" : "f",
        parentId: null,
        fatherId: null,
        motherId: null,
        clan: child.clan || null,
        unions: [],
        spouse: "",
        isSpouseCard: false,
        isHead: false,
        createdAt: Date.now(),
      });
      const idx = arr.findIndex((x) => String(x.id) === String(child.id));
      if (idx >= 0) {
        if (isFather) {
          arr[idx].fatherId = newId;
          arr[idx].parentId = newId;
        } else {
          arr[idx].motherId = newId;
          arr[idx].parentId = arr[idx].fatherId || newId;
        }
        // NOTE: Intentionally do NOT auto-create a marriage union just because parents share a child!
      }
      await persistAndNotify(getPeople(), prevBranches, arr, child.id, t("added"), { keepModalOpen: true });
    };
  }

  function openEdit(person) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!person || !canEdit(person)) return toast("Թույլտվություն չկա");

    $("#m-title").textContent = t("modalEdit");
    $("#m-branch-wrap").style.display = "none";
    fillForm(person);
    // Snapshot initial form state so Save patches ONLY actually modified fields!
    const initialSnap = readForm();
    openModal(true, person, K().getFullName(person));

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const idx = arr.findIndex((x) => String(x.id) === String(person.id));
      if (idx < 0) return toast(t("noData"));

      // Build minimal diff patch — untouched fields keep original byte-for-byte values!
      const existing = arr[idx];
      const next = { ...existing };
      const scalarFields = [
        "firstName", "lastName", "patronymic",
        "birthPlace", "residence", "burialPlace",
        "occupation", "biography", "source", "note",
        "sex", "photoUrl",
      ];
      for (const f of scalarFields) {
        if (d[f] !== initialSnap[f]) {
          next[f] = d[f];
          if (f === "sex") next.gender = d.sex ? d.sex.toLowerCase() : "";
        }
      }
      if (d.firstName !== initialSnap.firstName || d.lastName !== initialSnap.lastName) {
        next.name = K().composeName(next.firstName ?? "", next.lastName ?? "") || existing.name;
      }

      const birthChanged = d.birthYearRaw !== initialSnap.birthYearRaw || d.birthDate !== initialSnap.birthDate;
      const deathChanged = d.deathYearRaw !== initialSnap.deathYearRaw || d.deathDate !== initialSnap.deathDate;
      const decChanged = d.deceased !== initialSnap.deceased;

      if (birthChanged) {
        if (d.birthYearRaw !== "" && (!/^\d+$/.test(d.birthYearRaw) || Number(d.birthYearRaw) > 2200)) {
          return toast(`Անվավեր ծննդյան տարեթիվ (${d.birthYearRaw})`);
        }
        next.birthDate = d.birthDate;
        next.birthYear = d.birthYearRaw !== "" ? Number(d.birthYearRaw) : (d.birthDate ? K().parseYear(d.birthDate) : null);
      }
      if (deathChanged) {
        if (d.deathYearRaw !== "" && (!/^\d+$/.test(d.deathYearRaw) || Number(d.deathYearRaw) > 2200)) {
          return toast(`Անվավեր մահվան տարեթիվ (${d.deathYearRaw})`);
        }
        next.deathDate = d.deathDate;
        next.deathYear = d.deathYearRaw !== "" ? Number(d.deathYearRaw) : (d.deathDate ? K().parseYear(d.deathDate) : null);
      }
      if (decChanged || deathChanged) {
        const isDead = $("#m-deceased").value === "true" || next.deathYear !== null || Boolean(next.deathDate);
        next.deceased = isDead;
        next.status = isDead ? "deceased" : "alive";
      }

      // Update socialLinks / documents ONLY when user actually changed them
      if (JSON.stringify(d.socialLinks) !== JSON.stringify(initialSnap.socialLinks)) {
        next.socialLinks = d.socialLinks;
        next.socialUrl = d.socialLinks[0]?.url || "";
      }
      if (JSON.stringify(d.documents) !== JSON.stringify(initialSnap.documents)) {
        next.documents = d.documents;
      }

      // Validate sex change doesn't break existing parent roles
      if (next.sex === "F" && arr.some((c) => String(c.fatherId) === String(person.id))) {
        return toast(t("errFemaleFather"));
      }
      if (next.sex === "M" && arr.some((c) => String(c.motherId) === String(person.id))) {
        return toast(t("errMaleMother"));
      }

      // Validate dates ONLY when dates were changed (never block unrelated field edits on legacy data!)
      if (birthChanged || deathChanged) {
        const ownChk = K().validatePersonDates(next);
        if (!ownChk.ok) return toast(ownChk.error);
        const byId = new Map(arr.map((p) => [String(p.id), p]));
        if (next.fatherId && byId.has(String(next.fatherId))) {
          const chk = K().validateParentChildDates(byId.get(String(next.fatherId)), next, "father");
          if (!chk.ok) return toast(chk.error);
        }
        if (next.motherId && byId.has(String(next.motherId))) {
          const chk = K().validateParentChildDates(byId.get(String(next.motherId)), next, "mother");
          if (!chk.ok) return toast(chk.error);
        }
        for (const ch of arr) {
          if (!ch || String(ch.id) === String(person.id)) continue;
          if (String(ch.fatherId) === String(person.id)) {
            const chk = K().validateParentChildDates(next, ch, "father");
            if (!chk.ok) return toast(chk.error);
          } else if (String(ch.motherId) === String(person.id)) {
            const chk = K().validateParentChildDates(next, ch, "mother");
            if (!chk.ok) return toast(chk.error);
          } else if (!ch.fatherId && !ch.motherId && String(ch.parentId) === String(person.id)) {
            const chk = K().validateParentChildDates(next, ch, "parent");
            if (!chk.ok) return toast(chk.error);
          }
        }
      }

      arr[idx] = next;

      // Sync spouse legacy display name ONLY on actual linked union partners when name changed
      if (next.name !== existing.name) {
        for (const u of next.unions || []) {
          const partner = arr.find((x) => String(x.id) === String(u.partnerId));
          if (partner && Array.isArray(partner.unions) && partner.unions.length) {
            K().syncSpouseLegacyString(arr, partner);
          }
        }
      }

      // Rename auto-created branch ONLY if user did NOT give it a custom name!
      if (next.name !== existing.name && next.clan) {
        const cur = getBranches().slice();
        const bidx = cur.findIndex((b) => b && String(b.clan) === String(next.clan));
        if (
          bidx >= 0 &&
          cur[bidx].autoCreated === true &&
          !cur[bidx].customName &&
          String(cur[bidx].founderId) === String(next.id)
        ) {
          cur[bidx] = { ...cur[bidx], name: next.name };
          setBranches(cur);
        }
      }

      await persistAndNotify(getPeople(), prevBranches, arr, arr[idx].id, t("saved"), { keepModalOpen: true });
    };
  }

  // Dedicated Relationship Manager Modal (fatherId, motherId, legacy parentId resolution, multiple marriages)
  function openManageLinks(person) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!person || !canEdit(person)) return toast("Թույլտվություն չկա");

    const modal = $("#linksModal");
    if (!modal) return;
    window.FTAppUI?.panel?.close?.();

    const draft = JSON.parse(JSON.stringify(getPeople()));
    const target = draft.find((x) => String(x.id) === String(person.id));
    if (!target) return;

    $("#links-title").textContent = t("modalLinks");
    $("#links-person-name").textContent = K().getFullName(target);

    function renderSelectors() {
      const fSel = $("#lnk-father");
      const mSel = $("#lnk-mother");
      const bSel = $("#lnk-branch");
      const spSel = $("#lnk-new-spouse");
      fSel.replaceChildren();
      mSel.replaceChildren();
      bSel.replaceChildren();
      spSel.replaceChildren();

      const noneOpt = (lbl) => { const o = document.createElement("option"); o.value = ""; o.textContent = lbl; return o; };
      fSel.appendChild(noneOpt("—"));
      mSel.appendChild(noneOpt("—"));
      bSel.appendChild(noneOpt("—"));
      spSel.appendChild(noneOpt("+ " + t("spouse")));

      for (const cand of draft) {
        if (!cand || String(cand.id) === String(target.id)) continue;
        const sx = K().normSex(cand);
        const label = `${K().getFullName(cand)}${cand.birthYear ? ` (${cand.birthYear})` : ""}`;
        if (sx !== "F" && !K().wouldCreateCycle(draft, target.id, cand.id)) {
          const o = document.createElement("option"); o.value = cand.id; o.textContent = label;
          fSel.appendChild(o);
        }
        if (sx !== "M" && !K().wouldCreateCycle(draft, target.id, cand.id)) {
          const o = document.createElement("option"); o.value = cand.id; o.textContent = label;
          mSel.appendChild(o);
        }
        const alreadySpouse = (target.unions || []).some((u) => String(u.partnerId) === String(cand.id));
        if (!alreadySpouse) {
          const o = document.createElement("option"); o.value = cand.id; o.textContent = label;
          spSel.appendChild(o);
        }
      }
      fSel.value = target.fatherId || "";
      mSel.value = target.motherId || "";

      for (const br of getBranches()) {
        const o = document.createElement("option");
        o.value = br.clan;
        o.textContent = br.name || br.clan;
        bSel.appendChild(o);
      }
      bSel.value = target.clan || "";

      const legBox = $("#links-legacy-box");
      if (!target.fatherId && !target.motherId && target.parentId) {
        const lp = draft.find((x) => String(x.id) === String(target.parentId));
        legBox.hidden = false;
        legBox.replaceChildren();
        const msg = document.createElement("div");
        msg.textContent = `${t("parentUnspecified")}: ${lp ? K().getFullName(lp) : target.parentId}`;
        const btns = document.createElement("div");
        btns.className = "links-legacy-btns";
        if (lp && K().normSex(lp) !== "F") {
          const bf = document.createElement("button"); bf.type = "button"; bf.textContent = "→ " + t("father");
          bf.addEventListener("click", () => { target.fatherId = lp.id; target.parentId = lp.id; renderSelectors(); });
          btns.appendChild(bf);
        }
        if (lp && K().normSex(lp) !== "M") {
          const bm = document.createElement("button"); bm.type = "button"; bm.textContent = "→ " + t("mother");
          bm.addEventListener("click", () => { target.motherId = lp.id; renderSelectors(); });
          btns.appendChild(bm);
        }
        const bClr = document.createElement("button"); bClr.type = "button"; bClr.textContent = "×";
        bClr.addEventListener("click", () => { target.parentId = null; renderSelectors(); });
        btns.appendChild(bClr);
        legBox.append(msg, btns);
      } else {
        legBox.hidden = true;
      }

      const uList = $("#lnk-unions-list");
      uList.replaceChildren();
      const unions = Array.isArray(target.unions) ? target.unions : [];
      if (!unions.length) {
        const empty = document.createElement("div");
        empty.className = "st-empty";
        empty.textContent = t("noData");
        uList.appendChild(empty);
      } else {
        for (const u of unions) {
          const partner = draft.find((x) => String(x.id) === String(u.partnerId));
          if (!partner) continue;
          const row = document.createElement("div");
          row.className = "union-edit-row";
          const nm = document.createElement("strong");
          nm.textContent = K().getFullName(partner);
          const sel = document.createElement("select");
          for (const [val, key] of [
            ["married", "unionMarried"],
            ["divorced", "unionDivorced"],
            ["widowed", "unionWidowed"],
            ["separated", "unionSeparated"],
            ["partner", "unionPartner"],
          ]) {
            const o = document.createElement("option");
            o.value = val; o.textContent = t(key);
            sel.appendChild(o);
          }
          sel.value = u.status || "married";
          sel.addEventListener("change", () => {
            u.status = sel.value;
            const rev = (partner.unions || []).find((x) => String(x.partnerId) === String(target.id));
            if (rev) rev.status = sel.value;
          });
          const yr = document.createElement("input");
          yr.type = "number";
          yr.placeholder = "Տարի";
          yr.value = u.startYear ?? "";
          yr.addEventListener("input", () => {
            const n = K().parseYear(yr.value);
            u.startYear = n;
            const rev = (partner.unions || []).find((x) => String(x.partnerId) === String(target.id));
            if (rev) rev.startYear = n;
          });
          const rm = document.createElement("button");
          rm.type = "button";
          rm.textContent = "×";
          rm.addEventListener("click", () => {
            if (!confirm(t("confirmRemoveUnion"))) return;
            K().removeUnionSymmetrical(draft, target.id, partner.id);
            renderSelectors();
          });
          row.append(nm, sel, yr, rm);
          uList.appendChild(row);
        }
      }
    }

    renderSelectors();
    modal.classList.remove("hidden");

    $("#lnk-add-union-btn").onclick = () => {
      const pid = $("#lnk-new-spouse").value;
      if (!pid) return;
      const res = K().addUnionSymmetrical(draft, target.id, pid, {
        status: $("#lnk-new-status").value || "married",
        startYear: K().parseYear($("#lnk-new-year").value),
      });
      if (!res.ok) return toast(t(res.errorKey));
      $("#lnk-new-year").value = "";
      renderSelectors();
    };

    $("#lnk-cancel").onclick = () => modal.classList.add("hidden");
    $("#lnk-save").onclick = async () => {
      const newFather = $("#lnk-father").value || null;
      const newMother = $("#lnk-mother").value || null;
      const byId = new Map(draft.map((p) => [String(p.id), p]));

      if (newFather) {
        const chk = K().validateRelation(draft, "father", target.id, newFather);
        if (!chk.ok) return toast(t(chk.errorKey));
        const dChk = K().validateParentChildDates(byId.get(newFather), target, "father");
        if (!dChk.ok) return toast(dChk.error);
      }
      if (newMother) {
        const chk = K().validateRelation(draft, "mother", target.id, newMother);
        if (!chk.ok) return toast(t(chk.errorKey));
        const dChk = K().validateParentChildDates(byId.get(newMother), target, "mother");
        if (!dChk.ok) return toast(dChk.error);
      }
      if (newFather && newMother && newFather === newMother) return toast(t("errCycle"));

      target.fatherId = newFather;
      target.motherId = newMother;
      if (newFather) target.parentId = newFather;
      else if (newMother) target.parentId = newMother;
      target.clan = $("#lnk-branch").value || null;

      const saveBtn = $("#lnk-save");
      saveBtn.disabled = true;
      setPeople(draft);
      const res = window.FTGenSync?.pushNow ? await window.FTGenSync.pushNow() : { ok: true };
      saveBtn.disabled = false;
      if (!res?.ok) {
        toast(res?.error || t("saveFailed"));
        return;
      }
      modal.classList.add("hidden");
      window.dispatchEvent(new Event("ft:people"));
      redraw();
      window.FTAppUI?.panel?.open?.(target, draft);
      toast(t("saved"));
    };
  }

  async function askDelete(person) {
    if (!getSession()) return toast("Մուտք գործեք");
    if (!person || !canEdit(person)) return toast("Թույլտվություն չկա");

    const arr = getPeople();
    const graph = K().buildGraph(arr);
    const patriarch = K().pickPatriarch(graph, getRootId());
    if (patriarch && String(patriarch.id) === String(person.id)) {
      return toast(t("cannotDeletePatriarch"));
    }
    if ((graph.childrenOf.get(String(person.id)) || []).length > 0) {
      return toast(t("cannotDeleteHasChildren"));
    }
    if (!confirm(t("confirmDelete", K().getFullName(person)))) return;

    const deletedId = String(person.id);
    // Remove ONLY the deleted person and direct references to them!
    // NEVER touch unrelated people or wipe legacy free-text spouse strings!
    const next = arr
      .filter((p) => String(p.id) !== deletedId)
      .map((p) => {
        const hadUnion = Array.isArray(p.unions) && p.unions.some((u) => String(u.partnerId) === deletedId);
        const hadF = String(p.fatherId || "") === deletedId;
        const hadM = String(p.motherId || "") === deletedId;
        const hadP = String(p.parentId || "") === deletedId;
        if (!hadUnion && !hadF && !hadM && !hadP) return p;

        const copy = { ...p };
        if (hadF) copy.fatherId = null;
        if (hadM) copy.motherId = null;
        if (hadP) copy.parentId = copy.fatherId || copy.motherId || null;
        if (hadUnion) {
          copy.unions = p.unions.filter((u) => String(u.partnerId) !== deletedId);
          K().syncSpouseLegacyString(arr.filter((x) => String(x.id) !== deletedId), copy, { forceClear: true });
        }
        return copy;
      });

    pruneUnusedAutoBranches(next);
    setPeople(next);
    const res = window.FTGenSync?.pushNow ? await window.FTGenSync.pushNow() : { ok: true };
    if (!res?.ok) {
      redraw();
      toast(res?.error || t("saveFailed"));
      return;
    }
    window.dispatchEvent(new Event("ft:people"));
    window.FTAppUI?.panel?.close?.();
    redraw();
    toast(t("deleted"));
  }

  function wire() {
    window.addEventListener("resize", placeEditor);
    const card = $("#editModal .modal-card");
    if (card) new ResizeObserver(placeEditor).observe(card);
    $("#m-cancel")?.addEventListener("click", () => openModal(false));
    $("#editModal")?.addEventListener("click", (e) => { if (e.target.id === "editModal") openModal(false); });
    $("#linksModal")?.addEventListener("click", (e) => { if (e.target.id === "linksModal") $("#linksModal").classList.add("hidden"); });
    $("#m-add-social")?.addEventListener("click", () => appendSocialRow("", ""));
    $("#m-add-doc")?.addEventListener("click", () => appendDocRow({}));
    $("#m-photo")?.addEventListener("input", (e) => setPhotoPreview(e.target.value));
    $("#m-photo-clear")?.addEventListener("click", () => {
      $("#m-photo").value = "";
      if ($("#m-photo-file")) $("#m-photo-file").value = "";
      setPhotoPreview("");
      setPhotoStatus("");
    });
    $("#m-photo-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const mySession = editSessionId;
      photoBusyCount += 1;
      syncSaveButtonState();
      setPhotoStatus(t("photoProcessing"), false);
      try {
        const dataUrl = await compressPhotoFile(file);
        // Ignore stale upload if user closed modal or switched to another person!
        if (mySession !== editSessionId) return;
        $("#m-photo").value = dataUrl;
        setPhotoPreview(dataUrl);
        setPhotoStatus(t("photoReady"), false);
        toast(t("photoReady"));
      } catch (err) {
        if (mySession !== editSessionId) return;
        const msg = err.message || "Նկարի վերբեռնումը ձախողվեց";
        setPhotoStatus(msg, true);
        toast(msg);
        e.target.value = "";
      } finally {
        if (mySession === editSessionId) {
          photoBusyCount = Math.max(0, photoBusyCount - 1);
          syncSaveButtonState();
        }
      }
    });
  }

  if (document.readyState !== "loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, { once: true });

  window.FTAppModal = window.FTAppModal || {};
  window.FTAppModal.person = {
    openAddChild,
    openAddSpouse,
    openAddAncestor,
    openAddParent: openAddAncestor,
    openAddParentByRole,
    openEdit,
    openManageLinks,
    askDelete,
  };
})();
