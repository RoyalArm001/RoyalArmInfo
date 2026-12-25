// assets/js/modules/title.banner.js
// Updates the top subtitle based on current Root person (from localStorage or seed).
(function(){
  const $ = (s)=>document.querySelector(s);

  function formatSubtitle(root){
    if(!root) return "";
    const y = (root.birthYear != null && root.birthYear !== "") ? " (" + root.birthYear + ")" : "";
    return String((root.name || "") + y).trim();
  }

  function getRoot(){
    const people = window.FTAppState?.getPeople?.() || window.FT?.people || [];
    if(!Array.isArray(people)) return null;

    // Prefer explicit saved root id
    try{
      const saved = localStorage.getItem("ft_root_id_v1");
      if(saved){
        const s = String(saved).trim();
        const found = people.find(p=>p && String(p.id)===s);
        if(found) return found;
      }
    }catch(e){}

    // Fallback: first top ancestor (no parentId)
    return people.find(p=>p && (p.parentId==null || String(p.parentId).trim()==="")) || null;
  }

  function update(){
    const el = $("#title-banner .subtitle");
    if(!el) return;
    const root = getRoot();
    const txt = formatSubtitle(root);
    if(txt) el.textContent = txt;
  }

  const onReady = (fn)=> (document.readyState !== "loading")
    ? fn()
    : document.addEventListener("DOMContentLoaded", fn, { once:true });

  onReady(()=>{
    update();
    // After boot scripts load, people might switch from seed to localStorage.
    setTimeout(update, 200);
    setTimeout(update, 900);
  });

  // Optional custom event hooks (safe no-op if never fired)
  window.addEventListener("ft:people", update);
  window.addEventListener("storage", (e)=>{
    if(e && (e.key === "ft_people_v1")) update();
  });
})();
