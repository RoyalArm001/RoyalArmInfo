// assets/js/modals/person.modal.js
(function(){
  function ftGetYear(v){
    const n = parseInt(String(v ?? "").trim(), 10);
    return Number.isFinite(n) ? n : null;
  }
  function ftIsDeceased(p){
    if (!p) return false;
    // Backward compatible: if stored boolean exists, respect it
    if (typeof p.deceased === "boolean") return p.deceased;
    const dy = ftGetYear(p.deathYear ?? p.diedYear ?? p.death ?? p.death_year);
    if (!dy) return false;
    const cy = new Date().getFullYear();
    return dy > 0 && dy <= cy;
  }
  function ftIsAlive(p){ return !ftIsDeceased(p); }

  const $=(s)=>document.querySelector(s);
  // Default avatar is an embedded SVG (works inside SVG/HTML without CORS issues)
  // Default photo is intentionally empty.
  // If user doesn't provide a photo URL, we keep it blank (no hidden/demo defaults).
  const DEFAULT_PHOTO = "";

  function toast(m){
  // Prefer app toast, otherwise show non-blocking fallback (no alert/OK)
  const t = window.FTAppUI?.toast?.show;
  if(typeof t === "function"){ t(m); return; }

  let el = document.getElementById("toast");
  if(!el){
    el = document.createElement("div");
    el.id = "toast";
    el.style.position = "fixed";
    el.style.left = "50%";
    el.style.bottom = "18px";
    el.style.transform = "translateX(-50%)";
    el.style.padding = "10px 14px";
    el.style.borderRadius = "12px";
    el.style.background = "rgba(0,0,0,0.85)";
    el.style.color = "#fff";
    el.style.fontSize = "14px";
    el.style.zIndex = "9999";
    el.style.maxWidth = "90vw";
    el.style.whiteSpace = "pre-wrap";
    el.style.boxShadow = "0 10px 30px rgba(0,0,0,.35)";
    el.style.display = "none";
    document.body.appendChild(el);
  }
  el.textContent = String(m ?? "");
  el.style.display = "block";
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>{ el.style.display="none"; }, 1600);
}

  function openModal(on){
    const m=document.getElementById("editModal");
    if(!m) return toast("editModal չկա index.html-ում");
    m.classList.toggle("hidden", !on);
  }

  function getPeople(){ return window.FTAppState?.getPeople?.() || []; }
  function setPeople(arr){ window.FTAppState?.setPeople?.(arr); }

  function getSession(){ return window.FTAppState?.getSession?.() || null; }

  function canEdit(person){
    const s=getSession();
    return !!window.FTAppPerm?.canEdit?.(s, person);
  }

  function nextId(people){
    let max=0;
    for(const p of people){
      const m=String(p.id||"").match(/^M-(\d+)$/);
      if(m) max=Math.max(max, parseInt(m[1],10));
    }
    return "M-" + String(max+1).padStart(4,"0");
  }

  function fillForm(p, parentId){
    $("#m-name").value = p?.name||"";
    $("#m-birth").value = (p?.birthYear ?? "");
    $("#m-death").value = (p?.deathYear ?? "");
    $("#m-deceased").value = String(!!p?.deceased);
    $("#m-sex") && ($("#m-sex").value = (p?.sex || ""));
    $("#m-photo").value = p?.photoUrl||"";
    $("#m-social").value = p?.socialUrl||"";
    $("#m-note").value = p?.note||"";
    $("#m-parent").value = parentId || p?.parentId || "";
    // clanName input (միայն երբ “ազգ” ենք ստեղծում՝ Մարտիրոսի որդի)
    const br = $("#m-branch");
    if(br) br.value = "";
  }

  function readForm(){
    const b=parseInt(($("#m-birth").value||"").trim(),10);
    const d=parseInt(($("#m-death").value||"").trim(),10);
    return {
      name: ($("#m-name").value||"").trim(),
      birthYear: Number.isFinite(b)?b:null,
      deathYear: Number.isFinite(d)?d:null,      sex: ($("#m-sex")?.value || "").trim(),
      photoUrl: ($("#m-photo").value||"").trim(),
      socialUrl: ($("#m-social").value||"").trim(),
      note: ($("#m-note").value||"").trim(),
      parentId: ($("#m-parent").value||"").trim() || null,
      clanName: ($("#m-branch")?.value||"").trim()
    };
  }

  function redraw(){
    window.FTApp?.redraw?.();
  }

  function openAddChild(parent){
    const s=getSession();
    if(!s){ toast("Guest mode"); return; }
    if(!parent){ toast("Նախ ընտրիր մարդ"); return; }
    if(!canEdit(parent)){ toast("Թույլտվություն չկա"); return; }

    const people=getPeople();
    const mart = people.find(p=>p.parentId===null);
    const isMart = mart && parent.id===mart.id;

    $("#m-title") && ($("#m-title").textContent = isMart ? "Ավելացնել Ազգ (Մարտիրոսի որդի)" : "Ավելացնել Որդի");
    const rootBtn=$("#m-set-root");
    if(rootBtn){ rootBtn.style.display="none"; rootBtn.onclick=null; }
    const wrap=document.getElementById("m-branch-wrap");
    if(wrap) wrap.style.display = (isMart && s.role==="admin") ? "" : "none";

    fillForm(null, parent.id);
    openModal(true);

    $("#m-save").onclick = ()=>{
      const d=readForm();
      if(!d.name){ toast("Անունը պարտադիր է"); return; }

      const arr=getPeople();
      const id=nextId(arr);

      let clan = parent.clan;

      // Martiros -> new clan head
      if(isMart){
        if(s.role!=="admin"){ toast("Միայն Admin-ը կարող է ազգ ստեղծել"); return; }
        const raw = d.clanName || d.name;
        const slug = raw.toLowerCase().replace(/\s+/g,"-").replace(/[^\u0531-\u0587a-z0-9\-]/g,"");
        if(arr.some(p=>p.parentId===mart.id && p.clan===slug)){ toast("Այս ազգը արդեն կա"); return; }
        clan = slug;

        // add branch if not exists
        window.FT = window.FT || {};
        window.FT.branches = window.FT.branches || [];
        if(!window.FT.branches.some(b=>b.clan===slug)){
          window.FT.branches.push({ clan:slug, name:raw, color:"#999999" });
          // persist branches to localStorage so Colors tab updates immediately
          try{
            const BRANCHES_KEY="ft_branches_v1";
            const saved = JSON.parse(localStorage.getItem(BRANCHES_KEY) || "null");
            const list = Array.isArray(saved) ? saved : window.FT.branches;
            if(!list.some(b=>b.clan===slug)){
              list.push({ clan:slug, name:raw, color:"#999999" });
            }
            localStorage.setItem(BRANCHES_KEY, JSON.stringify(list));
          }catch(e){}

        }
      }

      const sibCount = arr.filter(p=>p && p.parentId===parent.id).length;
      arr.push({
        id,
        name:d.name,
        parentId: parent.id,
        clan,
        orderIndex: sibCount,
        createdAt: Date.now(),
        birthYear:d.birthYear,
        deathYear:d.deathYear,
        status:(d.deathYear? "deceased":"alive"),
        deceased: !!d.deathYear,
sex:d.sex || "",
        photoUrl:(d.photoUrl || ""),
        socialUrl:d.socialUrl,
        note:d.note
      });

      setPeople(arr);
      try{ window.dispatchEvent(new Event("ft:people")); }catch(e){}
      openModal(false);
      redraw();
      toast("Պահվեց ✅");
    };
  }

  function openEdit(person){
    const s=getSession();
    if(!s){ toast("Guest mode"); return; }
    if(!person){ toast("Ընտրիր մարդ"); return; }
    if(!canEdit(person)){ toast("Թույլտվություն չկա"); return; }

    $("#m-title") && ($("#m-title").textContent="Խմբագրել");
    const wrap=document.getElementById("m-branch-wrap");
    if(wrap) wrap.style.display="none";

    fillForm(person, person.parentId);
    openModal(true);

    // Allow admin to set this person as Root (Մաթեոս)
    const rootBtn=$("#m-set-root");
    if(rootBtn){
      rootBtn.style.display = (s && s.role==="admin") ? "" : "none";
      rootBtn.onclick = ()=>{
        try{ localStorage.setItem("ft_root_id_v1", String(person.id)); }catch(e){}
        try{ window.dispatchEvent(new Event("ft:people")); }catch(e){}
        toast("Գլուխը փոխվեց ✅");
        openModal(false);
        redraw();
      };
    }

    $("#m-save").onclick = ()=>{
      const d=readForm();
      if(!d.name){ toast("Անունը պարտադիր է"); return; }

      const arr=getPeople();
      const idx=arr.findIndex(x=>x.id===person.id);
      if(idx<0){ toast("Չգտանք մարդուն"); return; }

      arr[idx].name = d.name;
      arr[idx].birthYear = d.birthYear;
      arr[idx].deathYear = d.deathYear;
      arr[idx].status = (d.deathYear? "deceased":"alive");
      arr[idx].deceased = !!d.deathYear;
      arr[idx].sex = (d.sex || "");
      arr[idx].photoUrl = (d.photoUrl || "");
      arr[idx].socialUrl = d.socialUrl;
      arr[idx].note = d.note;

      // If this person is a direct child of the root (clan head), keep
      // the Colors list label in sync (it uses clan heads as display names).
      try {
        const root = arr.find(p=>p && p.parentId===null) || null;
        if(root && arr[idx].parentId===root.id && arr[idx].clan){
          const key = "ft_branches_v1";
          const cur = (()=>{ try{ return JSON.parse(localStorage.getItem(key) || "[]"); }catch{ return []; } })();
          if(Array.isArray(cur)){
            const clan = String(arr[idx].clan);
            const bidx = cur.findIndex(b=>b && String(b.clan)===clan);
            if(bidx>=0){ cur[bidx].name = arr[idx].name; }
            localStorage.setItem(key, JSON.stringify(cur));
          }
        }
      } catch(e){}

      setPeople(arr);
      // notify UI panels (Colors list, etc.)
      try{ window.dispatchEvent(new Event("ft:people")); }catch(e){}
      openModal(false);
      redraw();
      toast("Պահվեց ✅");
    };
  }

  function askDelete(person){
    const s=getSession();
    if(!s){ toast("Guest mode"); return; }
    if(!person){ toast("Ընտրիր մարդ"); return; }
    if(!canEdit(person)){ toast("Թույլտվություն չկա"); return; }
    if(person.parentId===null){ toast("Root չի ջնջվում"); return; }

    const arr=getPeople();
    if(arr.some(p=>p.parentId===person.id)){ toast("Չի կարելի՝ ունի որդիներ"); return; }

    // Guard against double-click / duplicate listeners
if(askDelete._busy) return;
askDelete._busy = true;
setTimeout(()=>{ askDelete._busy = false; }, 800);

if(!confirm("Ջնջե՞լ մարդուն: "+(person.name||person.id))) return;
    const next=arr.filter(p=>p.id!==person.id);
    setPeople(next);
    redraw();
    toast("Ջնջվեց ✅");
  }

  function wire(){
    // cancel
    $("#m-cancel")?.addEventListener("click", ()=>openModal(false));
    // backdrop click close
    document.getElementById("editModal")?.addEventListener("click",(e)=>{
      if(e.target && e.target.id==="editModal") openModal(false);
    });
  }

  if(document.readyState!=="loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, {once:true});

  window.FTAppModal = window.FTAppModal || {};
  window.FTAppModal.person = { openAddChild, openEdit, askDelete };
})();
