// assets/js/ui/panel.ui.js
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
  const panelEl = ()=>document.getElementById('panel');

  function clanInfo(clan){
    const branches = (window.FTAppState?.getBranches?.() || window.FT?.branches || []);
    return (branches||[]).find(b=>b.clan===clan) || null;
  }

  function canEditCurrent(person){
    const sess = window.FTAppState?.getSession?.() || null;
    return !!window.FTAppPerm?.canEdit?.(sess, person);
  }

  function setActionsState(person){
    const can = canEditCurrent(person);
    const bAdd = $("#btn-add-child");
    const bEdit = $("#btn-edit");
    const bDel = $("#btn-delete");

    if(bAdd) bAdd.disabled = !can;
    if(bEdit) bEdit.disabled = !can;
    if(bDel) bDel.disabled = !can;

    // Guest mode hide actions (եթե ուզում ես)
    const actions = document.querySelector(".panel-actions");
    if(actions){
      actions.style.display = (window.FTAppState?.getSession?.() ? "" : "none");
    }
  }

  function open(person, people){
    if(!person) return;
    window.FTAppSelectedPerson = person; // ✅ սա պետք է modal-ին

    const m = new Map((people||[]).map(p=>[p.id,p]));
    const parent = person.parentId ? m.get(person.parentId) : null;
    const ci = person.clan ? clanInfo(person.clan) : null;

    $("#panel-name") && ($("#panel-name").textContent = person.name || "—");
    const sess = window.FTAppState?.getSession?.() || null;
    // Guest/user-ը չտեսնի «Ազգ»-ը, բայց տեսնի հորը
    $("#panel-branch") && ($("#panel-branch").textContent = sess ? (ci ? ci.name : (person.clan||"—")) : "—");
    $("#panel-parent") && ($("#panel-parent").textContent = parent ? parent.name : "—");
    $("#panel-years") && ($("#panel-years").textContent = (person.birthYear ?? "—").toString());
    $("#panel-status") && ($("#panel-status").textContent = ftIsDeceased(person) ? "RIP" : "Alive");
    // Note: show only if provided (especially for guest UX)
    const noteTxt = (person.note||"").trim();
    const noteVal = $("#panel-note");
    if(noteVal) noteVal.textContent = noteTxt || "";
    // hide the whole Note row (label + value) when empty
    try{
      const kv = document.querySelector("#panel .kv");
      if(kv){
        const ks = Array.from(kv.querySelectorAll('.k'));
        const kNote = ks.find(k=>k.textContent.trim().startsWith('Նշ'));
        const vNote = kNote ? kNote.nextElementSibling : null;
        const show = !!noteTxt;
        if(kNote) kNote.style.display = show ? '' : 'none';
        if(vNote) vNote.style.display = show ? '' : 'none';
      }
    }catch(e){}

    const pnl = panelEl();
    pnl?.classList.remove("hidden");
    // prevent immediate close by the same click that opened the panel
    if(pnl){
      pnl.__justOpened = true;
      setTimeout(()=>{ try{ pnl.__justOpened = false; }catch(e){} }, 0);
    }
    setActionsState(person);
  }

  function close(){
    $("#panel")?.classList.add("hidden");
  }

  function bubble(p, anchorEl){
    // եթե bubble արդեն ունես՝ թող լինի նույնը
    let b=document.getElementById("node-bubble");
    if(!b){
      b=document.createElement("div");
      b.id="node-bubble";
      b.className="node-bubble hidden";
      document.body.appendChild(b);
      document.addEventListener("click", ()=>b.classList.add("hidden"));
      b.addEventListener("click",(e)=>e.stopPropagation());
    }
    const r=anchorEl.getBoundingClientRect();
    const people = window.FTAppState?.getPeople?.() || window.FT?.people || [];
    const m = new Map((people||[]).map(x=>[x.id,x]));
    const parent = p.parentId ? m.get(p.parentId) : null;
    const kids = (people||[]).filter(x=>x && x.parentId===p.id);
    const note = (p.note||"").trim();
    const title = document.createElement("div");
    title.className = "ttl";
    title.textContent = p.name || "—";
    b.replaceChildren(title);
    const rows = [
      ["Հայր", parent ? (parent.name || parent.id) : "—"],
      ["Ծն.", p.birthYear ?? "—"],
      ["Մահ.", ftIsDeceased(p) ? "Այո" : "Ոչ"],
      ["Որդ.", kids.length || "—"],
    ];
    if (note) rows.push(["Նշում", note]);
    for (const [label, value] of rows) {
      const row = document.createElement("div");
      row.className = "row";
      row.appendChild(document.createElement("span")).textContent = label;
      row.appendChild(document.createElement("b")).textContent = value;
      b.appendChild(row);
    }
    b.style.left = Math.round(r.right+12)+"px";
    b.style.top  = Math.round(r.top+r.height/2-40)+"px";
    b.classList.remove("hidden");
  }

  function wire(){
    // ✅ ID mismatch fix: ճիշտ կոճակները
    $("#panel-close")?.addEventListener("click", close);

    // close on outside click (but don't close immediately on open)
    const pnl = panelEl();
    if(pnl){
      pnl.addEventListener('click', (e)=>e.stopPropagation());
      document.addEventListener('click', (e)=>{
        if(pnl.classList.contains('hidden')) return;
        if(pnl.__justOpened) return;
        const t = e.target;
        if(t && pnl.contains(t)) return;
        close();
      });
    }

    $("#btn-add-child")?.addEventListener("click", ()=>{
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.openAddChild?.(p);
    });

    $("#btn-edit")?.addEventListener("click", ()=>{
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.openEdit?.(p);
    });

    $("#btn-delete")?.addEventListener("click", ()=>{
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.askDelete?.(p);
    });

  }

  // init
  if(document.readyState!=="loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, {once:true});

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.panel = { open, close, bubble };
})();

// ---- Photo/Social render (local DB) ----
(function(){
  "use strict";
  const $ = (s)=>document.querySelector(s);

  function setLink(el, url){
    if(!el) return;
    const u = (url||"").trim();
    if(!/^https?:\/\//i.test(u)){
      el.textContent = "-";
      el.removeAttribute("href");
      el.style.pointerEvents="none";
      el.style.opacity="0.6";
      return;
    }
    el.textContent = u.length>45 ? (u.slice(0,42)+"...") : u;
    el.setAttribute("href", u);
    el.setAttribute("target","_blank");
    el.setAttribute("rel","noopener");
    el.style.pointerEvents="auto";
    el.style.opacity="1";
  }

  function setImg(img, url){
    if(!img) return;
    const u=(url||"").trim();
    const def = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Cdefs%3E%3CradialGradient id='g' cx='35%25' cy='30%25'%3E%3Cstop offset='0' stop-color='%2322d3ee' stop-opacity='.75'/%3E%3Cstop offset='1' stop-color='%230b1220'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='128' height='128' rx='32' fill='url(%23g)'/%3E%3Ccircle cx='64' cy='52' r='22' fill='rgba(255,255,255,.92)'/%3E%3Cpath d='M26 114c6-22 22-34 38-34s32 12 38 34' fill='rgba(255,255,255,.88)'/%3E%3C/svg%3E";
    img.src = u || def;
  }

  function looksLikePhotoUrl(v){
    const s = String(v||"").trim();
    if(!s) return false;
    // ignore placeholder words like "photo"
    if(/^photo$/i.test(s)) return false;
    if(s.startsWith("data:image/")) return true;
    if(/^https?:\/\//i.test(s)) return true;
    return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(s);
  }

  // expects window.FT_SELECTED_PERSON or event detail {person}
  function refresh(person){
    const p = person || window.FT_SELECTED_PERSON || null;
    if(!p) return;
    const photoRaw = (p.photoUrl || p.photo || "");
    const hasPhoto = looksLikePhotoUrl(photoRaw);

    // Show "Այո/Ոչ" instead of URL/text, and hide the thumbnail/link for compact UI
    const photoBox = $("#panel-photo");
    if(photoBox){
      photoBox.textContent = hasPhoto ? "Այո" : "Ոչ";
    }

    const img = $("#panel-photo-img");
    const link = $("#panel-photo-link");
    if(img) img.style.display = "none";
    if(link) link.style.display = "none";

    // social link (optional)
    setLink($("#panel-social-link"), p.social || p.socialUrl || "");
  }

  window.addEventListener("ft:person-selected", (e)=> refresh(e.detail?.person));
  window.addEventListener("ft:boot", ()=> refresh(null));
  // allow manual call
  window.FT_refreshPanelLinks = refresh;
})();
