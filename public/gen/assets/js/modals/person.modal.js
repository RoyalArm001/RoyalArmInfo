// assets/js/modals/person.modal.js
// Desktop Person Add/Edit Modal & Relationship Manager Modal.
// Fixes:
// 1. Minimal-diff editing: preserves untouched fields, partial dates (YYYY / YYYY-MM / YYYY-MM-DD),
//    document IDs/docTypes/notes, social links, sources, and custom metadata.
// 2. Delete safety: never mutates unrelated people or wipes legacy free-text spouse strings;
//    prunes only now-empty auto-created branches.
// 3. Add children from the selected person. Other links remain editable in Relationships.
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

  let currentBulkContext = null;

  function setSingleModeUi(count) {
    const isBulk = count > 1;
    const single = $("#m-single-fields");
    const bulkWrap = $("#m-bulk-children");
    const saveBtn = $("#m-save");
    if (single) single.hidden = isBulk;
    if (bulkWrap) bulkWrap.hidden = !isBulk;
    if (saveBtn) saveBtn.textContent = isBulk ? t("bulkSaveBtn", count) : t("save");
    document.querySelectorAll("#m-count-wrap .bulk-pill").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.bulkCount) === count);
    });
    const inp = $("#m-child-count");
    if (inp && Number(inp.value) !== count) inp.value = String(count);
  }

  function snapshotBulkRows() {
    return [...document.querySelectorAll("#m-bulk-children .bulk-child-card")].map((card) => ({
      firstName: card.querySelector(".bc-first")?.value || "",
      lastName: card.querySelector(".bc-last")?.value || "",
      sex: card.querySelector(".bc-sex")?.value || "",
      birthYear: card.querySelector(".bc-birth")?.value || "",
    }));
  }

  function renderBulkRows(nextCount, seedRows) {
    const count = Math.max(1, Math.min(20, Math.round(Number(nextCount) || 1)));
    const wrap = $("#m-bulk-children");
    if (!wrap || !currentBulkContext) {
      setSingleModeUi(1);
      return;
    }

    const prevRows = Array.isArray(seedRows) ? seedRows : snapshotBulkRows();
    if (count === 1) {
      if (prevRows.length && $("#m-first-name") && !$("#m-first-name").value) {
        $("#m-first-name").value = prevRows[0].firstName || "";
        if (prevRows[0].lastName) $("#m-last-name").value = prevRows[0].lastName;
        if (prevRows[0].sex) $("#m-sex").value = prevRows[0].sex;
        if (prevRows[0].birthYear) applyPickedDate("birth", prevRows[0].birthYear);
      }
      wrap.replaceChildren();
      setSingleModeUi(1);
      placeEditor();
      return;
    }

    const firstSeed = !prevRows.length && $("#m-single-fields") && !$("#m-single-fields").hidden
      ? [{
          firstName: $("#m-first-name")?.value || "",
          lastName: $("#m-last-name")?.value || currentBulkContext.defLastName || "",
          sex: $("#m-sex")?.value || currentBulkContext.presetSex || "",
          birthYear: $("#m-birth")?.value || "",
        }]
      : prevRows;

    wrap.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const seed = firstSeed[i] || {};
      const card = document.createElement("div");
      card.className = "bulk-child-card";

      const head = document.createElement("div");
      head.className = "bulk-child-head";
      const lbl = document.createElement("span");
      lbl.textContent = t("bulkChildHeading", i + 1);
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "bulk-child-del";
      rmBtn.textContent = "×";
      rmBtn.hidden = count <= 2;
      rmBtn.addEventListener("click", () => {
        const rows = snapshotBulkRows();
        rows.splice(i, 1);
        renderBulkRows(rows.length, rows);
      });
      head.append(lbl, rmBtn);

      const grid = document.createElement("div");
      grid.className = "bulk-child-grid";

      const makeField = (titleText, inputEl) => {
        const l = document.createElement("label");
        const sp = document.createElement("span");
        sp.textContent = titleText;
        l.append(sp, inputEl);
        return l;
      };

      const inpFn = document.createElement("input");
      inpFn.type = "text";
      inpFn.maxLength = 80;
      inpFn.autocomplete = "off";
      inpFn.className = "bc-first";
      inpFn.placeholder = t("firstName");
      inpFn.value = seed.firstName || "";

      const inpLn = document.createElement("input");
      inpLn.type = "text";
      inpLn.maxLength = 80;
      inpLn.autocomplete = "off";
      inpLn.className = "bc-last";
      inpLn.placeholder = t("lastName");
      inpLn.value = seed.lastName !== undefined && seed.lastName !== "" ? seed.lastName : (currentBulkContext.defLastName || "");

      const selSex = document.createElement("select");
      selSex.className = "bc-sex";
      for (const [val, txt] of [["", t("sexUnknown")], ["M", t("male")], ["F", t("female")]]) {
        const o = document.createElement("option");
        o.value = val;
        o.textContent = txt;
        selSex.appendChild(o);
      }
      selSex.value = seed.sex !== undefined ? seed.sex : (currentBulkContext.presetSex || "");

      const inpBy = document.createElement("input");
      inpBy.type = "date";
      inpBy.max = todayIso();
      inpBy.className = "bc-birth";
      inpBy.value = isIsoDate(seed.birthYear) ? seed.birthYear : "";

      grid.append(
        makeField(t("firstName") + " *", inpFn),
        makeField(t("lastName"), inpLn),
        makeField(t("sex"), selSex),
        makeField(t("birthYear"), inpBy),
      );
      card.append(head, grid);
      wrap.appendChild(card);
    }

    if (count < 20) {
      const addMore = document.createElement("button");
      addMore.type = "button";
      addMore.className = "mini-link-btn";
      addMore.textContent = "+ " + t("childCountLabel");
      addMore.addEventListener("click", () => renderBulkRows(count + 1));
      wrap.appendChild(addMore);
    }

    setSingleModeUi(count);
    placeEditor();
    const firstEmpty = wrap.querySelector(".bc-first:not([value]), .bc-first");
    if (firstEmpty && !firstEmpty.value) firstEmpty.focus({ preventScroll: true });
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
      currentBulkContext = null;
      const cw = $("#m-count-wrap");
      if (cw) cw.hidden = true;
      $("#m-bulk-children")?.replaceChildren();
      setSingleModeUi(1);
      const pf = $("#m-photo-file");
      if (pf) pf.value = "";
    }
    m.classList.toggle("hidden", !on);
    if (on) {
      m.querySelector(".grid").scrollTop = 0;
      placeEditor();
      if ($("#m-single-fields") && !$("#m-single-fields").hidden) {
        $("#m-first-name").focus({ preventScroll: true });
      } else {
        $("#m-bulk-children .bc-first")?.focus?.({ preventScroll: true });
      }
    }
  }

  function todayIso() {
    const now = new Date();
    const y = String(now.getFullYear()).padStart(4, "0");
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function isIsoDate(val) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(val || "").trim());
  }

  const dateState = {
    birth: { origYear: null, origDate: "", touched: false, cleared: false },
    death: { origYear: null, origDate: "", touched: false, cleared: false },
  };

  function dateInputsFor(kind) {
    return kind === "death"
      ? ["#m-death", "#m-deceased-death", "#m-death-date"]
      : ["#m-birth", "#m-deceased-birth", "#m-birth-date"];
  }

  function hintElsFor(kind) {
    return kind === "death"
      ? ["#m-death-hint", "#m-deceased-death-hint"]
      : ["#m-birth-hint", "#m-deceased-birth-hint"];
  }

  function syncDateMax() {
    const max = todayIso();
    for (const sel of ["#m-birth", "#m-deceased-birth", "#m-birth-date", "#m-death", "#m-deceased-death", "#m-death-date", "#m-union-year", "#lnk-new-year"]) {
      const el = $(sel);
      if (el) el.max = max;
    }
  }

  function updateDateHints(kind) {
    const st = dateState[kind];
    const showLegacy = !st.touched && !isIsoDate(st.origDate) && (Boolean(st.origDate) || st.origYear !== null);
    const label = showLegacy ? `Նախկին՝ ${st.origDate || st.origYear}` : "";
    for (const sel of hintElsFor(kind)) {
      const el = $(sel);
      if (!el) continue;
      el.textContent = label;
      el.hidden = !showLegacy;
    }
  }

  function setDateGroupValue(kind, val) {
    const v = isIsoDate(val) ? String(val).trim() : "";
    for (const sel of dateInputsFor(kind)) {
      const el = $(sel);
      if (el) el.value = v;
    }
  }

  function resolveDateField(kind) {
    const st = dateState[kind];
    if (!st.touched) {
      return { year: st.origYear, date: st.origDate };
    }
    const raw = String($(dateInputsFor(kind)[0])?.value || "").trim();
    if (st.cleared || !raw) {
      return { year: null, date: "" };
    }
    if (isIsoDate(raw)) {
      return { year: Number(raw.slice(0, 4)), date: raw };
    }
    return { year: K().parseYear(raw), date: raw };
  }

  function fillForm(p, defaults = {}) {
    syncDateMax();
    const parts = p
      ? K().splitLegacyName(p)
      : { firstName: "", lastName: defaults.lastName || "", patronymic: defaults.patronymic || "" };
    $("#m-first-name").value = parts.firstName || "";
    $("#m-last-name").value = parts.lastName || "";
    $("#m-patronymic").value = parts.patronymic || "";

    const rawBDate = String(p?.birthDate || "").trim();
    const rawBYear = p?.birthYear ?? null;
    dateState.birth = { origYear: rawBYear, origDate: rawBDate, touched: false, cleared: false };
    setDateGroupValue("birth", isIsoDate(rawBDate) ? rawBDate : "");
    updateDateHints("birth");

    const rawDDate = String(p?.deathDate || "").trim();
    const rawDYear = p?.deathYear ?? null;
    dateState.death = { origYear: rawDYear, origDate: rawDDate, touched: false, cleared: false };
    setDateGroupValue("death", isIsoDate(rawDDate) ? rawDDate : "");
    updateDateHints("death");

    $("#m-birth-place").value = p?.birthPlace || "";
    $("#m-residence").value = p?.residence || "";
    const dead = p ? K().isDeceased(p) : false;
    setDeceasedUi(dead);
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
  }

  function setDeceasedUi(isDead) {
    const dead = Boolean(isDead);
    const chk = $("#m-deceased-check");
    const hid = $("#m-deceased");
    const box = $("#m-deceased-box");
    const pill = $("#m-life-pill");
    if (chk) chk.checked = dead;
    if (hid) hid.value = String(dead);
    if (box) box.hidden = !dead;
    if (pill) {
      pill.textContent = t(dead ? "deceased" : "alive");
      pill.classList.toggle("is-deceased", dead);
    }
  }

  function applyPickedDate(kind, rawValue) {
    const val = String(rawValue || "").trim();
    dateState[kind].touched = true;
    dateState[kind].cleared = !val;
    setDateGroupValue(kind, val);
    updateDateHints(kind);
    if (kind === "death" && val) {
      setDeceasedUi(true);
    }
  }

  function readForm() {
    const firstName = $("#m-first-name").value.trim();
    const lastName = $("#m-last-name").value.trim();
    const patronymic = $("#m-patronymic").value.trim();
    const bRes = resolveDateField("birth");
    const dRes = resolveDateField("death");
    const birthDate = bRes.date;
    const deathDate = dRes.date;
    const birthYear = bRes.year;
    const deathYear = dRes.year;
    const birthYearStr = birthYear !== null && birthYear !== undefined && String(birthYear) !== "" ? String(birthYear) : "";
    const deathYearStr = deathYear !== null && deathYear !== undefined && String(deathYear) !== "" ? String(deathYear) : "";

    const decSel = $("#m-deceased-check") ? $("#m-deceased-check").checked : $("#m-deceased").value === "true";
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
    if (window.FTLayout?.getMode() === "radial") return;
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

  // + Որդի (presetSex="M") / + Դուստր (presetSex="F") / + Մի քանի երեխա (initialCount > 1)
  function openAddChild(parent, presetSex = "", initialCount = 1) {
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!parent || !canEdit(parent)) return toast("Թույլտվություն չկա");

    const people = getPeople();
    const graph = K().buildGraph(people);
    const patriarch = K().pickPatriarch(graph, getRootId());
    const isDirectChildOfPatriarch = patriarch && String(parent.id) === String(patriarch.id);
    const parentSex = K().normSex(parent);
    const pParts = K().splitLegacyName(parent);
    const parentBranch = parent.clan ? getBranches().find((b) => b && b.clan === parent.clan) : null;
    const defLastName = pParts.lastName || parentBranch?.surname || "";
    const automatic = parentSex === "M" ? K().patronymicFromFather(parent) : "";

    const safeCount = Math.max(1, Math.min(20, Math.round(Number(initialCount) || 1)));
    const titleKey = safeCount > 1
      ? "addMultipleChildren"
      : (presetSex === "M" ? "modalAddSon" : (presetSex === "F" ? "modalAddDaughter" : "quickAdd"));
    $("#m-title").textContent = t(titleKey).replace(/^\+\s*/, "");
    $("#m-branch-wrap").style.display = isDirectChildOfPatriarch ? "" : "none";

    fillForm(null, { sex: presetSex, lastName: defLastName, patronymic: automatic });
    currentBulkContext = {
      parent,
      parentSex,
      presetSex,
      defLastName,
      automatic,
      isDirectChildOfPatriarch,
    };
    const countWrap = $("#m-count-wrap");
    if (countWrap) countWrap.hidden = false;

    const ctxLabel = parentSex === "M" ? t("father") : (parentSex === "F" ? t("mother") : t("parentUnspecified"));
    openModal(true, parent, `${ctxLabel}՝ ${K().getFullName(parent)}`);
    renderBulkRows(safeCount, safeCount > 1 ? [] : undefined);

    $("#m-save").onclick = async () => {
      if (photoBusyCount > 0 || isSaving) return;
      const bulkCards = [...document.querySelectorAll("#m-bulk-children .bulk-child-card")];
      if (bulkCards.length > 1) {
        const arr = getPeople().slice();
        const prevBranches = getBranches().slice();
        const byId = new Map(arr.map((p) => [String(p.id), p]));
        const parentId = String(parent.id);
        const fatherId = parentSex === "M" ? parentId : null;
        const motherId = parentSex === "F" ? parentId : null;
        let baseOrder = arr.filter((p) => p && ((fatherId && p.fatherId === fatherId) || (motherId && p.motherId === motherId) || p.parentId === parentId)).length;

        const additions = [];
        for (let i = 0; i < bulkCards.length; i += 1) {
          const card = bulkCards[i];
          const fn = card.querySelector(".bc-first")?.value.trim() || "";
          const ln = card.querySelector(".bc-last")?.value.trim() || "";
          const sxRaw = card.querySelector(".bc-sex")?.value.trim() || "";
          const byRaw = card.querySelector(".bc-birth")?.value.trim() || "";
          if (!fn) {
            card.querySelector(".bc-first")?.focus({ preventScroll: true });
            return toast(t("bulkFillNameErr", i + 1));
          }
          if (byRaw !== "" && !isIsoDate(byRaw)) {
            card.querySelector(".bc-birth")?.focus({ preventScroll: true });
            return toast(`Անվավեր ծննդյան ամսաթիվ (${byRaw})`);
          }
          const birthDate = isIsoDate(byRaw) ? byRaw : "";
          const birthYear = birthDate ? Number(birthDate.slice(0, 4)) : null;
          const childDraft = { birthYear, birthDate, deathYear: null, deathDate: "" };
          const dateChk = K().validatePersonDates(childDraft);
          if (!dateChk.ok) return toast(dateChk.error);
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

          const sx = (sxRaw === "M" || sxRaw === "F") ? sxRaw : "";
          const id = nextId([...arr, ...additions]);
          const clan = isDirectChildOfPatriarch && sx === "M"
            ? ensureBranchForChild(id, fn, "")
            : (parent.clan || null);

          additions.push({
            id,
            firstName: fn,
            lastName: ln,
            patronymic: automatic,
            name: K().composeName(fn, ln),
            birthYear,
            birthDate,
            birthPlace: "",
            residence: "",
            deathYear: null,
            deathDate: "",
            deceased: false,
            status: "alive",
            burialPlace: "",
            occupation: "",
            biography: "",
            source: "",
            note: "",
            sex: sx,
            gender: sx ? sx.toLowerCase() : "",
            photoUrl: "",
            socialUrl: "",
            socialLinks: [],
            documents: [],
            parentId,
            fatherId,
            motherId,
            clan,
            unions: [],
            spouse: "",
            isSpouseCard: false,
            isHead: false,
            autoPatronymic: Boolean(automatic),
            autoLastName: Boolean(!ln || (defLastName && ln === defLastName)),
            orderIndex: baseOrder++,
            createdAt: Date.now() + i,
          });
        }

        arr.push(...additions);
        await persistAndNotify(getPeople(), prevBranches, arr, parent.id, t("bulkAddedMsg", additions.length), { keepModalOpen: true });
        return;
      }

      const d = readForm();
      if (!d.firstName) return toast(t("nameRequired"));

      const dateChk = validateRawYearInputs(d);
      if (!dateChk.ok) return toast(dateChk.error);

      const arr = getPeople().slice();
      const prevBranches = getBranches().slice();
      const byId = new Map(arr.map((p) => [String(p.id), p]));
      const parentId = String(parent.id);
      const fatherId = parentSex === "M" ? parentId : null;
      const motherId = parentSex === "F" ? parentId : null;
      if (automatic && d.patronymic === automatic) d.autoPatronymic = true;
      if (defLastName && d.lastName === defLastName) d.autoLastName = true;
      else if (d.lastName && d.lastName !== defLastName) d.autoLastName = false;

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
      const isPatriarchSon = isDirectChildOfPatriarch && d.sex === "M";
      const clan = isPatriarchSon || (isDirectChildOfPatriarch && clanName)
        ? ensureBranchForChild(id, d.firstName || d.name, clanName)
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
    currentBulkContext = null;
    if ($("#m-count-wrap")) $("#m-count-wrap").hidden = true;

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
    if (!currentRoot || !canEdit(currentRoot)) return;
    if (!getSession()) return toast("Մուտք գործեք խմբագրելու համար");
    if (!currentRoot) return;

    $("#m-title").textContent = t("modalAddAncestor");
    $("#m-branch-wrap").style.display = "none";
    currentBulkContext = null;
    if ($("#m-count-wrap")) $("#m-count-wrap").hidden = true;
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
    currentBulkContext = null;
    if ($("#m-count-wrap")) $("#m-count-wrap").hidden = true;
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
    currentBulkContext = null;
    if ($("#m-count-wrap")) $("#m-count-wrap").hidden = true;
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
          if (f === "lastName") {
            next.autoLastName = !d[f];
            if (d[f]) delete next.autoFromLineage;
          }
          if (f === "patronymic") next.autoPatronymic = !d[f];
          if (f === "sex") next.gender = d.sex ? d.sex.toLowerCase() : "";
        }
      }
      if (d.firstName !== initialSnap.firstName || d.lastName !== initialSnap.lastName) {
        next.firstName = d.firstName;
        next.lastName = d.lastName;
        next.name = d.name;
      }

      const birthChanged = d.birthYearRaw !== initialSnap.birthYearRaw || d.birthDate !== initialSnap.birthDate;
      const deathChanged = d.deathYearRaw !== initialSnap.deathYearRaw || d.deathDate !== initialSnap.deathDate;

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
      const decChecked = $("#m-deceased-check") ? $("#m-deceased-check").checked : $("#m-deceased").value === "true";
      const decChanged = decChecked !== initialSnap.deceased;
      if (decChanged && !decChecked) {
        // User explicitly unchecked "Deceased" -> mark as living and clear death dates.
        next.deceased = false;
        next.status = "alive";
        next.deathYear = null;
        next.deathDate = "";
      } else if (decChanged || deathChanged) {
        const isDead = decChecked || next.deathYear !== null || Boolean(next.deathDate);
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
          yr.type = "date";
          yr.max = todayIso();
          if (u.startYear) yr.title = `Նախկին տարեթիվ՝ ${u.startYear}`;
          yr.value = "";
          yr.addEventListener("change", () => {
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
      if (!canEdit(person)) return;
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
    $("#m-count-wrap")?.querySelectorAll("[data-bulk-count]").forEach((btn) => {
      btn.addEventListener("click", () => renderBulkRows(Number(btn.dataset.bulkCount) || 1));
    });
    $("#m-child-count")?.addEventListener("input", (e) => {
      const n = Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 1)));
      renderBulkRows(n);
    });
    $("#editModal")?.addEventListener("click", (e) => { if (e.target.id === "editModal") openModal(false); });
    $("#linksModal")?.addEventListener("click", (e) => { if (e.target.id === "linksModal") $("#linksModal").classList.add("hidden"); });
    $("#m-add-social")?.addEventListener("click", () => appendSocialRow("", ""));
    $("#m-add-doc")?.addEventListener("click", () => appendDocRow({}));
    $("#m-deceased-check")?.addEventListener("change", (e) => {
      const checked = Boolean(e.target.checked);
      setDeceasedUi(checked);
      if (checked) {
        updateDateHints("birth");
        updateDateHints("death");
        const focusEl = String($("#m-deceased-birth")?.value || "").trim()
          ? $("#m-deceased-death")
          : $("#m-deceased-birth");
        focusEl?.focus({ preventScroll: true });
      }
    });
    for (const sel of dateInputsFor("birth")) {
      $(sel)?.addEventListener("change", (e) => applyPickedDate("birth", e.target.value));
    }
    for (const sel of dateInputsFor("death")) {
      $(sel)?.addEventListener("change", (e) => applyPickedDate("death", e.target.value));
    }
    document.querySelectorAll("[data-clear-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.clearDate === "death" ? "death" : "birth";
        applyPickedDate(kind, "");
      });
    });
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
