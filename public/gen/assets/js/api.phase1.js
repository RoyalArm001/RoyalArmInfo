/**
 * Phase 1 DB bridge
 * - Keeps session in localStorage (ft_session_v1) if your UI uses it
 * - Provides helpers for login/status/init-founder/load/add
 */
(function(){
  const SESSION_KEY = "ft_session_v1";
  const PEOPLE_KEY  = "ft_people_v1";

  const jstore = (k,v)=>localStorage.setItem(k, JSON.stringify(v));
  const jparse = (r,f)=>{ try{return JSON.parse(r);}catch{return f;} };

  const toast = (m)=>{
    const t = document.getElementById("toast");
    if(!t) { try{ alert(m); } catch{}; return; }
    t.textContent=m;
    t.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t=setTimeout(()=>t.classList.add("hidden"),1600);
  };

  async function apiLogin(username, password, pin){
    const res = await API.post("api/login.php", { username, password, pin });
    if(!res.ok) return res;
    // store session so existing code can read it
    if(res.user) jstore(SESSION_KEY, res.user);
    window.dispatchEvent(new Event("ft:session"));
    return res;
  }

  async function apiLogout(){
    const res = await API.post("api/logout.php", {});
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("ft:session"));
    return res;
  }

  async function apiStatus(){
    return API.get("api/status.php");
  }

  async function apiInitFounder(full_name){
    return API.post("api/init_founder.php", { full_name });
  }

  async function apiLoadPeople(){
    const res = await API.get("api/people.php");
    if(!res.ok) return res;

    const people = Array.isArray(res.people) ? res.people : [];
    // keep localStorage copy (so existing UI can read people from storage if needed)
    jstore(PEOPLE_KEY, people);

    // expose
    window.FT_PEOPLE = people;

    // if your app has a rebuild function, call it
    if(typeof window.rebuildTreeFromPeople === "function"){
      try { window.rebuildTreeFromPeople(people); } catch(e){}
    }

    window.dispatchEvent(new Event("ft:session"));
    return res;
  }

  async function apiAddPerson(payload){
    const res = await API.post("api/people.php", payload || {});
    if(!res.ok) return res;
    // simplest Phase1: reload people after add
    await apiLoadPeople();
    return res;
  }

  // optional small helper for your login flow:
  async function loginThenRoute(username, password, pin, openInitFounderModal){
    const lr = await apiLogin(username, password, pin);
    if(!lr.ok){ toast("Սխալ մուտք"); return lr; }

    toast("Մուտքը հաջողվեց");
    const st = await apiStatus();
    if(st.ok && st.initialized === false){
      if(typeof openInitFounderModal === "function") openInitFounderModal();
    } else {
      await apiLoadPeople();
    }
    return lr;
  }

  window.FTApi = {
    login: apiLogin,
    logout: apiLogout,
    status: apiStatus,
    initFounder: apiInitFounder,
    loadPeople: apiLoadPeople,
    addPerson: apiAddPerson,
    loginThenRoute
  };
})();