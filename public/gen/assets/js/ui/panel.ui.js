// assets/js/ui/panel.ui.js
(function(){
  function ftGetYear(v){
    const n = parseInt(String(v ?? "").trim(), 10);
    return Number.isFinite(n) ? n : null;
  }
  function ftIsDeceased(p){
    if (!p) return false;
    if (typeof p.deceased === "boolean") return p.deceased;
    const dy = ftGetYear(p.deathYear ?? p.diedYear ?? p.death ?? p.death_year);
    if (!dy) return false;
    return dy > 0 && dy <= new Date().getFullYear();
  }

  const $ = (s) => document.querySelector(s);
  const panelEl = () => document.getElementById("panel");

  function clanInfo(clan){
    const branches = (window.FTAppState?.getBranches?.() || window.FT?.branches || []);
    return (branches || []).find(b => b.clan === clan) || null;
  }

  function canEditCurrent(person){
    const sess = window.FTAppState?.getSession?.() || null;
    return !!window.FTAppPerm?.canEdit?.(sess, person);
  }

  function setActionsState(person){
    const can = canEditCurrent(person);
    const bAdd = $("#btn-add-child");
    const bParent = $("#btn-add-parent");
    const bEdit = $("#btn-edit");
    const bDel = $("#btn-delete");

    if(bAdd) bAdd.disabled = !can;
    if(bEdit) bEdit.disabled = !can;
    if(bDel) bDel.disabled = !can;
    if(bParent) bParent.style.display = (can && !person.parentId) ? "" : "none";

    const actions = document.querySelector(".panel-actions");
    if(actions){
      actions.style.display = (window.FTAppState?.getSession?.() ? "" : "none");
    }
  }

  function isSafePhoto(v){
    const s = String(v || "").trim();
    if(!s) return false;
    return /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,/i.test(s) || /^https?:\/\//i.test(s);
  }

  function setLink(el, url){
    if(!el) return;
    const u = (url || "").trim();
    if(!/^https?:\/\//i.test(u)){
      el.textContent = "—";
      el.removeAttribute("href");
      el.style.pointerEvents = "none";
      el.style.opacity = "0.6";
      return;
    }
    el.textContent = u.length > 45 ? (u.slice(0, 42) + "...") : u;
    el.setAttribute("href", u);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
    el.style.pointerEvents = "auto";
    el.style.opacity = "1";
  }

  function renderPhotoAndLinks(person){
    const photoRaw = String(person?.photoUrl || person?.photo || "").trim();
    const hasPhoto = isSafePhoto(photoRaw);
    const photoK = $("#panel-photo-k");
    const photoV = $("#panel-photo");
    if(photoK) photoK.style.display = hasPhoto ? "" : "none";
    if(photoV){
      photoV.style.display = hasPhoto ? "" : "none";
      photoV.replaceChildren();
      if(hasPhoto){
        const img = document.createElement("img");
        img.className = "panel-photo-thumb";
        img.alt = person.name || "Photo";
        img.src = photoRaw;
        photoV.appendChild(img);
      }
    }
    setLink($("#panel-social-link"), person?.socialUrl || person?.social || "");
  }

  function open(person, people){
    if(!person) return;
    window.FTAppSelectedPerson = person;
    window.FT_SELECTED_PERSON = person;

    const m = new Map((people || []).map(p => [p.id, p]));
    const parent = person.parentId ? m.get(person.parentId) : null;
    const ci = person.clan ? clanInfo(person.clan) : null;

    $("#panel-name") && ($("#panel-name").textContent = person.name || "—");
    const sess = window.FTAppState?.getSession?.() || null;
    $("#panel-branch") && ($("#panel-branch").textContent = sess ? (ci ? ci.name : (person.clan || "—")) : "—");
    $("#panel-parent") && ($("#panel-parent").textContent = parent ? parent.name : "—");

    const spouseTxt = (person.spouse || "").trim();
    const spK = $("#panel-spouse-k");
    const spV = $("#panel-spouse");
    if(spK) spK.style.display = spouseTxt ? "" : "none";
    if(spV){ spV.style.display = spouseTxt ? "" : "none"; spV.textContent = spouseTxt || "—"; }

    const yrs = person.birthYear && person.deathYear
      ? `${person.birthYear}–${person.deathYear}`
      : (person.birthYear ? `${person.birthYear}` : (person.deathYear ? `— ${person.deathYear}` : "—"));
    $("#panel-years") && ($("#panel-years").textContent = yrs);
    $("#panel-status") && ($("#panel-status").textContent = ftIsDeceased(person) ? "RIP" : "Կենդանի");

    const noteTxt = (person.note || "").trim();
    const noteVal = $("#panel-note");
    if(noteVal) noteVal.textContent = noteTxt || "";
    try{
      const kv = document.querySelector("#panel .kv");
      if(kv){
        const ks = Array.from(kv.querySelectorAll(".k"));
        const kNote = ks.find(k => k.textContent.trim().startsWith("Նշ"));
        const vNote = kNote ? kNote.nextElementSibling : null;
        const show = !!noteTxt;
        if(kNote) kNote.style.display = show ? "" : "none";
        if(vNote) vNote.style.display = show ? "" : "none";
      }
    }catch{}

    renderPhotoAndLinks(person);

    const pnl = panelEl();
    pnl?.classList.remove("hidden");
    if(pnl){
      pnl.__justOpened = true;
      setTimeout(()=>{ try{ pnl.__justOpened = false; }catch{} }, 0);
    }
    setActionsState(person);
  }

  function close(){
    $("#panel")?.classList.add("hidden");
  }

  function bubble(p, anchorEl){
    let b = document.getElementById("node-bubble");
    if(!b){
      b = document.createElement("div");
      b.id = "node-bubble";
      b.className = "node-bubble hidden";
      document.body.appendChild(b);
      document.addEventListener("click", () => b.classList.add("hidden"));
      b.addEventListener("click", (e) => e.stopPropagation());
    }
    const r = anchorEl.getBoundingClientRect();
    const people = window.FTAppState?.getPeople?.() || window.FT?.people || [];
    const m = new Map((people || []).map(x => [x.id, x]));
    const parent = p.parentId ? m.get(p.parentId) : null;
    const kids = (people || []).filter(x => x && x.parentId === p.id);
    const note = (p.note || "").trim();
    const title = document.createElement("div");
    title.className = "ttl";
    title.textContent = p.name || "—";
    b.replaceChildren(title);
    const rows = [
      ["Ծնող", parent ? (parent.name || parent.id) : "—"],
      ["Ծն.", p.birthYear ?? "—"],
      ["Մահ.", ftIsDeceased(p) ? (p.deathYear || "Այո") : "Ոչ"],
      ["Երեխ.", kids.length || "—"],
    ];
    if(p.spouse) rows.push(["Ամուսին", p.spouse]);
    if(note) rows.push(["Նշում", note]);
    for(const [label, value] of rows){
      const row = document.createElement("div");
      row.className = "row";
      row.appendChild(document.createElement("span")).textContent = label;
      row.appendChild(document.createElement("b")).textContent = String(value);
      b.appendChild(row);
    }
    b.style.left = Math.round(r.right + 12) + "px";
    b.style.top = Math.round(r.top + r.height / 2 - 40) + "px";
    b.classList.remove("hidden");
  }

  function wire(){
    $("#panel-close")?.addEventListener("click", close);
    const pnl = panelEl();
    if(pnl){
      pnl.addEventListener("click", (e) => e.stopPropagation());
      document.addEventListener("click", (e) => {
        if(pnl.classList.contains("hidden")) return;
        if(pnl.__justOpened) return;
        const t = e.target;
        if(t && pnl.contains(t)) return;
        close();
      });
    }

    $("#btn-add-child")?.addEventListener("click", () => {
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.openAddChild?.(p);
    });
    $("#btn-add-parent")?.addEventListener("click", () => {
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր արմատային անձին");
      window.FTAppModal?.person?.openAddParent?.(p);
    });
    $("#btn-edit")?.addEventListener("click", () => {
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.openEdit?.(p);
    });
    $("#btn-delete")?.addEventListener("click", () => {
      const p = window.FTAppSelectedPerson;
      if(!p) return window.FTAppUI?.toast?.show?.("Նախ ընտրիր մարդ");
      window.FTAppModal?.person?.askDelete?.(p);
    });
  }

  if(document.readyState !== "loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, { once: true });

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.panel = { open, close, bubble };
  window.FT_refreshPanelLinks = renderPhotoAndLinks;
})();
