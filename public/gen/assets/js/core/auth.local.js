(function () {
  "use strict";

  const SESSION_KEY = "ft_session_v1";
  const jparse = (s, fb = null) => { try { return JSON.parse(s); } catch { return fb; } };
  const jstore = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  function restore() {
    return jparse(localStorage.getItem(SESSION_KEY), null);
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    if (window.FTUsers?.logout) window.FTUsers.logout();
    return true;
  }

  async function login(identifier, password) {
    if (!window.FTUsers?.authenticate) return { ok: false, error: "auth_unavailable" };
    try {
      const data = await window.FTUsers.authenticate(identifier, password);
      if (data?.user) jstore(SESSION_KEY, data.user);
      return { ok: true, session: data.user, tree: data.tree };
    } catch (e) {
      return { ok: false, error: e?.message || "invalid_login" };
    }
  }

  window.FTAuth = { SESSION_KEY, restore, login, logout };
})();
