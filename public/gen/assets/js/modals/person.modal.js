// assets/js/modals/person.modal.js
(function(){
  const $ = (s) => document.querySelector(s);

  function toast(m){
    const t = window.FTAppUI?.toast?.show;
    if(typeof t === "function"){ t(m); return; }
    let el = document.getElementById("toast");
    if(!el){
      el = document.createElement("div");
      el.id = "toast";
      el.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);padding:10px 14px;border-radius:12px;background:rgba(0,0,0,0.85);color:#fff;font-size:14px;z-index:9999;max-width:90vw;box-shadow:0 10px 30px rgba(0,0,0,.35)";
      document.body.appendChild(el);
    }
    el.textContent = String(m ?? "");
    el.classList.remove("hidden");
    el.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(()=>{ el.style.display="none"; el.classList.add("hidden"); }, 1800);
  }

  function openModal(on){
    const m = document.getElementById("editModal");
    if(!m) return toast("editModal չկա էջում");
    m.classList.toggle("hidden", !on);
  }

  function getPeople(){ return window.FTAppState?.getPeople?.() || []; }
  function setPeople(arr){ window.FTAppState?.setPeople?.(arr); }
  function getSession(){ return window.FTAppState?.getSession?.() || null; }
  function canEdit(person){ return !!window.FTAppPerm?.canEdit?.(getSession(), person); }

  function nextId(people){
    let max = 0;
    for(const p of people){
      const m = String(p?.id || "").match(/^M-(\d+)$/);
      if(m) max = Math.max(max, parseInt(m[1], 10));
    }
    return "M-" + String(max + 1).padStart(4, "0");
  }

  function setPhotoPreview(url){
    const prev = $("#m-photo-preview");
    const clr = $("#m-photo-clear");
    const u = String(url || "").trim();
    const valid = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,/i.test(u) || /^https?:\/\//i.test(u);
    if(prev){
      prev.src = valid ? u : "";
      prev.style.display = valid ? "block" : "none";
    }
    if(clr) clr.style.display = valid ? "" : "none";
  }

  function compressPhotoFile(file){
    return new Promise((resolve, reject) => {
      if(!file || !/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type || "")){
        return reject(new Error("Ընտրեք միայն JPEG, PNG, WebP կամ GIF նկար։"));
      }
      if(file.size > 10 * 1024 * 1024){
        return reject(new Error("Նկարը չափազանց մեծ է (առավ. 10MB)։"));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Չհաջողվեց կարդալ նկարը։"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Անվավեր նկարի ֆայլ։"));
        img.onload = () => {
          try{
            const MAX = 240;
            const scale = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          }catch(e){
            reject(e);
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  // Expose reusable photo compressor for mobile as well
  window.FTCompressPhoto = compressPhotoFile;

  function isDescendant(people, ancestorId, candidateId){
    if(!ancestorId || !candidateId) return false;
    if(String(ancestorId) === String(candidateId)) return true;
    const byId = new Map(people.map(p => [String(p.id), p]));
    const seen = new Set();
    let cur = String(candidateId);
    while(cur && !seen.has(cur)){
      seen.add(cur);
      const node = byId.get(cur);
      if(!node || !node.parentId) return false;
      if(String(node.parentId) === String(ancestorId)) return true;
      cur = String(node.parentId);
    }
    return false;
  }

  function populateParentSelect(people, editingPerson){
    const wrap = $("#m-parent-select-wrap");
    const sel = $("#m-parent-select");
    if(!wrap || !sel) return;
    if(!editingPerson){
      wrap.style.display = "none";
      return;
    }
    wrap.style.display = "";
    sel.replaceChildren();
    const noneOpt = document.createElement("option");
    noneOpt.value = "";
    noneOpt.textContent = "— Չկա (Արմատ / Root) —";
    sel.appendChild(noneOpt);
    for(const cand of people){
      if(!cand || String(cand.id) === String(editingPerson.id)) continue;
      if(isDescendant(people, editingPerson.id, cand.id)) continue; // block circular parent!
      const opt = document.createElement("option");
      opt.value = String(cand.id);
      opt.textContent = `${cand.name || cand.id}${cand.birthYear ? " (" + cand.birthYear + ")" : ""}`;
      sel.appendChild(opt);
    }
    sel.value = editingPerson.parentId ? String(editingPerson.parentId) : "";
  }

  function fillForm(p, parentId){
    $("#m-name").value = p?.name || "";
    $("#m-birth").value = (p?.birthYear ?? "");
    $("#m-death").value = (p?.deathYear ?? "");
    const dec = Boolean(p?.deceased) || Boolean(p?.deathYear);
    $("#m-deceased").value = String(dec);
    if($("#m-sex")) $("#m-sex").value = (p?.sex || (p?.gender ? String(p.gender).toUpperCase() : ""));
    if($("#m-spouse")) $("#m-spouse").value = p?.spouse || "";
    $("#m-photo").value = p?.photoUrl || "";
    if($("#m-photo-file")) $("#m-photo-file").value = "";
    setPhotoPreview(p?.photoUrl || "");
    $("#m-social").value = p?.socialUrl || "";
    $("#m-note").value = p?.note || "";
    $("#m-parent").value = parentId || p?.parentId || "";
    const br = $("#m-branch");
    if(br) br.value = "";
  }

  function readForm(){
    const b = parseInt(($("#m-birth").value || "").trim(), 10);
    const d = parseInt(($("#m-death").value || "").trim(), 10);
    const decSel = ($("#m-deceased")?.value || "false") === "true";
    const deathYear = Number.isFinite(d) ? d : null;
    return {
      name: ($("#m-name").value || "").trim(),
      birthYear: Number.isFinite(b) ? b : null,
      deathYear,
      deceased: decSel || deathYear !== null,
      sex: ($("#m-sex")?.value || "").trim(),
      spouse: ($("#m-spouse")?.value || "").trim(),
      photoUrl: ($("#m-photo").value || "").trim(),
      socialUrl: ($("#m-social").value || "").trim(),
      note: ($("#m-note").value || "").trim(),
      parentId: ($("#m-parent").value || "").trim() || null,
      clanName: ($("#m-branch")?.value || "").trim(),
    };
  }

  function persistBranches(list){
    window.FT = window.FT || {};
    window.FT.branches = list;
    try{ sessionStorage.setItem("ft_branches_v1", JSON.stringify(list)); }catch{}
  }

  function redraw(){ window.FTApp?.redraw?.(); }

  function openAddChild(parent){
    const s = getSession();
    if(!s){ toast("Մուտք գործեք խմբագրելու համար"); return; }
    if(!parent){ toast("Նախ ընտրիր մարդ"); return; }
    if(!canEdit(parent)){ toast("Թույլտվություն չկա"); return; }

    const people = getPeople();
    const mart = people.find(p => p.parentId === null);
    const isMart = mart && parent.id === mart.id;

    $("#m-title") && ($("#m-title").textContent = isMart ? "Ավելացնել ճյուղ / երեխա" : "Ավելացնել երեխա");
    const rootBtn = $("#m-set-root");
    if(rootBtn){ rootBtn.style.display = "none"; rootBtn.onclick = null; }
    const wrap = document.getElementById("m-branch-wrap");
    if(wrap) wrap.style.display = (isMart && canEdit(parent)) ? "" : "none";
    populateParentSelect(people, null);

    fillForm(null, parent.id);
    openModal(true);

    $("#m-save").onclick = () => {
      const d = readForm();
      if(!d.name){ toast("Անունը պարտադիր է"); return; }

      const arr = getPeople();
      const id = nextId(arr);
      let clan = parent.clan;

      if(isMart){
        const raw = d.clanName || d.name;
        const slug = raw.toLowerCase().replace(/\s+/g, "-").replace(/[^\u0531-\u0587a-z0-9\-]/g, "") || id.toLowerCase();
        clan = slug;
        const branches = window.FTAppState?.getBranches?.() || [];
        if(!branches.some(b => b && b.clan === slug)){
          const palette = ["#55C9A5", "#38BDF8", "#A78BFA", "#F59E0B", "#FB7185", "#34D399"];
          branches.push({ clan: slug, name: raw, color: palette[branches.length % palette.length] });
          persistBranches(branches);
        }
      }

      const sibCount = arr.filter(p => p && p.parentId === parent.id).length;
      arr.push({
        id,
        name: d.name,
        parentId: parent.id,
        fatherId: parent.id,
        clan,
        orderIndex: sibCount,
        createdAt: Date.now(),
        birthYear: d.birthYear,
        deathYear: d.deathYear,
        status: d.deceased ? "deceased" : "alive",
        deceased: d.deceased,
        sex: d.sex,
        gender: d.sex ? d.sex.toLowerCase() : "",
        spouse: d.spouse,
        photoUrl: d.photoUrl,
        socialUrl: d.socialUrl,
        note: d.note,
      });

      setPeople(arr);
      try{ window.dispatchEvent(new Event("ft:people")); }catch{}
      openModal(false);
      redraw();
      toast("Ավելացվեց ✅");
    };
  }

  function openAddParent(childRoot){
    const s = getSession();
    if(!s){ toast("Մուտք գործեք խմբագրելու համար"); return; }
    if(!childRoot){ toast("Նախ ընտրիր արմատային անձին"); return; }

    $("#m-title") && ($("#m-title").textContent = "Ավելացնել ծնող (" + (childRoot.name || childRoot.id) + ")");
    const rootBtn = $("#m-set-root");
    if(rootBtn){ rootBtn.style.display = "none"; rootBtn.onclick = null; }
    const wrap = document.getElementById("m-branch-wrap");
    if(wrap) wrap.style.display = "none";
    populateParentSelect(getPeople(), null);

    fillForm(null, "");
    openModal(true);

    $("#m-save").onclick = () => {
      const d = readForm();
      if(!d.name){ toast("Անունը պարտադիր է"); return; }
      const arr = getPeople();
      const newRootId = nextId(arr);
      const newRoot = {
        id: newRootId,
        name: d.name,
        parentId: null,
        fatherId: null,
        clan: null,
        createdAt: Date.now(),
        birthYear: d.birthYear,
        deathYear: d.deathYear,
        status: d.deceased ? "deceased" : "alive",
        deceased: d.deceased,
        sex: d.sex,
        gender: d.sex ? d.sex.toLowerCase() : "",
        spouse: d.spouse,
        photoUrl: d.photoUrl,
        socialUrl: d.socialUrl,
        note: d.note,
      };
      const idx = arr.findIndex(x => x && x.id === childRoot.id);
      if(idx >= 0){
        arr[idx].parentId = newRootId;
        arr[idx].fatherId = newRootId;
      }
      arr.unshift(newRoot);
      try{ localStorage.setItem("ft_root_id_v1", newRootId); }catch{}
      setPeople(arr);
      try{ window.dispatchEvent(new Event("ft:people")); }catch{}
      openModal(false);
      redraw();
      toast("Ծնողն ավելացվեց ✅");
    };
  }

  function openEdit(person){
    const s = getSession();
    if(!s){ toast("Մուտք գործեք խմբագրելու համար"); return; }
    if(!person){ toast("Ընտրիր մարդ"); return; }
    if(!canEdit(person)){ toast("Թույլտվություն չկա"); return; }

    $("#m-title") && ($("#m-title").textContent = "Խմբագրել");
    const wrap = document.getElementById("m-branch-wrap");
    if(wrap) wrap.style.display = "none";
    const people = getPeople();
    populateParentSelect(people, person);

    fillForm(person, person.parentId);
    openModal(true);

    const rootBtn = $("#m-set-root");
    if(rootBtn){
      rootBtn.style.display = "";
      rootBtn.onclick = () => {
        try{ localStorage.setItem("ft_root_id_v1", String(person.id)); }catch{}
        try{ window.dispatchEvent(new Event("ft:people")); }catch{}
        toast("Գլուխը փոխվեց ✅");
        openModal(false);
        redraw();
      };
    }

    $("#m-save").onclick = () => {
      const d = readForm();
      if(!d.name){ toast("Անունը պարտադիր է"); return; }

      const arr = getPeople();
      const idx = arr.findIndex(x => x.id === person.id);
      if(idx < 0){ toast("Չգտանք մարդուն"); return; }

      const newParentSel = ($("#m-parent-select")?.value || "").trim() || null;
      if(newParentSel && isDescendant(arr, person.id, newParentSel)){
        toast("Չի կարելի սեփական ժառանգին նշանակել որպես ծնող");
        return;
      }

      arr[idx].name = d.name;
      arr[idx].birthYear = d.birthYear;
      arr[idx].deathYear = d.deathYear;
      arr[idx].status = d.deceased ? "deceased" : "alive";
      arr[idx].deceased = d.deceased;
      arr[idx].sex = d.sex;
      arr[idx].gender = d.sex ? d.sex.toLowerCase() : "";
      arr[idx].spouse = d.spouse;
      arr[idx].photoUrl = d.photoUrl;
      arr[idx].socialUrl = d.socialUrl;
      arr[idx].note = d.note;
      arr[idx].parentId = newParentSel;
      arr[idx].fatherId = newParentSel;

      try {
        const root = arr.find(p => p && p.parentId === null) || null;
        if(root && arr[idx].parentId === root.id && arr[idx].clan){
          const cur = window.FTAppState?.getBranches?.() || [];
          const bidx = cur.findIndex(b => b && String(b.clan) === String(arr[idx].clan));
          if(bidx >= 0){
            cur[bidx].name = arr[idx].name;
            persistBranches(cur);
          }
        }
      } catch {}

      setPeople(arr);
      if(window.FTAppSelectedPerson && window.FTAppSelectedPerson.id === arr[idx].id){
        window.FTAppUI?.panel?.open?.(arr[idx], arr);
      }
      try{ window.dispatchEvent(new Event("ft:people")); }catch{}
      openModal(false);
      redraw();
      toast("Պահվեց ✅");
    };
  }

  function askDelete(person){
    const s = getSession();
    if(!s){ toast("Մուտք գործեք"); return; }
    if(!person){ toast("Ընտրիր մարդ"); return; }
    if(!canEdit(person)){ toast("Թույլտվություն չկա"); return; }
    if(person.parentId === null){ toast("Արմատային անձը չի կարելի ջնջել"); return; }

    const arr = getPeople();
    if(arr.some(p => p.parentId === person.id)){ toast("Չի կարելի ջնջել՝ ունի երեխաներ"); return; }

    if(askDelete._busy) return;
    askDelete._busy = true;
    setTimeout(()=>{ askDelete._busy = false; }, 800);

    if(!confirm("Ջնջե՞լ մարդուն՝ " + (person.name || person.id))) return;
    const next = arr.filter(p => p.id !== person.id);
    setPeople(next);
    window.FTAppUI?.panel?.close?.();
    redraw();
    toast("Ջնջվեց ✅");
  }

  function wire(){
    $("#m-cancel")?.addEventListener("click", () => openModal(false));
    document.getElementById("editModal")?.addEventListener("click", (e) => {
      if(e.target && e.target.id === "editModal") openModal(false);
    });
    $("#m-photo")?.addEventListener("input", (e) => setPhotoPreview(e.target.value));
    $("#m-photo-clear")?.addEventListener("click", () => {
      if($("#m-photo")) $("#m-photo").value = "";
      if($("#m-photo-file")) $("#m-photo-file").value = "";
      setPhotoPreview("");
    });
    $("#m-photo-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if(!file) return;
      try{
        const dataUrl = await compressPhotoFile(file);
        if($("#m-photo")) $("#m-photo").value = dataUrl;
        setPhotoPreview(dataUrl);
        toast("Նկարը պատրաստ է պահպանման ✅");
      }catch(err){
        toast(err.message || "Նկարի վերբեռնումը ձախողվեց");
        e.target.value = "";
      }
    });
  }

  if(document.readyState !== "loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, { once: true });

  window.FTAppModal = window.FTAppModal || {};
  window.FTAppModal.person = { openAddChild, openAddParent, openEdit, askDelete };
})();
