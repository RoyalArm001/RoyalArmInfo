(function(){
  "use strict";

  const SESSION_KEY = "ft_session_v1";
  const jparse = (s, fb=null) => { try { return JSON.parse(s); } catch { return fb; } };
  const jstore = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  function restore(){
    return jparse(localStorage.getItem(SESSION_KEY), null);
  }

  function logout(){
    localStorage.removeItem(SESSION_KEY);
    return true;
  }

  function token(){
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function login(username, password, pin){
    const users = (window.FTDB?.users?.list() || []);
    const u = users.find(x => x && x.username === username);

    if(!u) return { ok:false, error:"invalid_login" };
    if(u.disabled || u.archived) return { ok:false, error:"user_disabled" };
    if(String(u.password||"") !== String(password||"")) return { ok:false, error:"invalid_login" };
    if(String(u.pin||"") !== String(pin||"")) return { ok:false, error:"invalid_pin" };

    const session = {
      userId: u.id,
      username: u.username,
      role: u.role || "operator",
      allowedClans: u.allowedClans || [],
      token: token(),
      at: new Date().toISOString()
    };

    jstore(SESSION_KEY, session);
    return { ok:true, session };
  }

  window.FTAuth = { SESSION_KEY, restore, login, logout };
})();
