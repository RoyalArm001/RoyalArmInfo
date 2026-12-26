(function(){
  const PEOPLE_KEY="ft_people_v1";
  const SESSION_KEY="ft_session_v1";
  const BRANCHES_KEY="ft_branches_v1";

  const jparse=(r,f)=>{try{return JSON.parse(r);}catch{return f;}};
  const jstore=(k,v)=>sessionStorage.setItem(k, JSON.stringify(v));

  function getSession(){ return jparse(sessionStorage.getItem(SESSION_KEY), null); }
  function setPeople(arr){
    // Persist + keep in-memory FT.people in sync (some modules use fallback)
    jstore(PEOPLE_KEY, arr);
    window.FT = window.FT || {};
    window.FT.people = Array.isArray(arr) ? arr : [];
    window.FTGenSync?.scheduleSave?.();
  }
  function getPeople(){
    // Mobile focus-mode override: when set, render only this subset (performance for 1000+ people)
    if(Array.isArray(window.__FT_MOBILE_PEOPLE_OVERRIDE)) return window.__FT_MOBILE_PEOPLE_OVERRIDE;

    const saved=jparse(sessionStorage.getItem(PEOPLE_KEY), null);
    if(Array.isArray(saved)){
      // sanitize legacy/demo photo URLs ("///" or embedded default avatar)
      let dirty = false;
      const cleaned = saved.map(p=>{
        if(!p) return p;
        const out = p;
        const raw = String(out.photoUrl || "").trim();
        if(raw === "///" || raw === "//" || raw === "/" ){
          out.photoUrl = "";
          dirty = true;
        }
        // Remove old default/test avatar URL (keep empty so real photos show)
        if(raw.includes("flaticon.com/512/7542/7542296.png")){
          out.photoUrl = "";
          dirty = true;
        }
        // Remove old embedded default avatar (data:image/svg+xml ... radialGradient id='g' ...)
        if(raw.startsWith("data:image/svg+xml") && raw.includes("radialGradient id='g'") && raw.includes("circle cx='64'") ){
          out.photoUrl = "";
          dirty = true;
        }
        return out;
      });
      if(dirty) jstore(PEOPLE_KEY, cleaned);
      return cleaned;
    }
    return JSON.parse(JSON.stringify(window.FT?.people || []));
  }
  function getBranches(){
    const saved=jparse(sessionStorage.getItem(BRANCHES_KEY), null);
    return Array.isArray(saved) ? saved : (window.FT?.branches || []);
  }

  window.FTAppState = { getSession, getPeople, setPeople, getBranches };
})();