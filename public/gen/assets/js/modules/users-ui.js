(() => {
  "use strict";

  const api = window.FTUsers;
  const keys = ["ft_session_v1", "ft_people_v1", "ft_branches_v1"];
  window.FT = window.FT || {};
  let userId = null;
  let dirty = false;
  let saving;
  let timer;

  function clearTab() {
    userId = null;
    dirty = false;
    clearTimeout(timer);
    window.FT.people = [];
    window.FT.branches = [];
    for (const key of keys) sessionStorage.removeItem(key);
  }

  function leave() {
    document.documentElement.setAttribute("data-loading", "");
    clearTab();
    sessionStorage.removeItem("FT_PZ_STATE_V1");
    location.replace("/login");
  }

  async function loadAccount() {
    try {
      clearTab();
      const { user } = await api.me();
      if (!user?.id) {
        leave();
        return false;
      }
      const tree = await api.fetchTree();
      if (tree.userId !== user.id) {
        leave();
        return false;
      }
      // An empty account starts with its owner. Never import another browser user's tree.
      const people = tree.people?.length ? tree.people : [{
        id: "M-0001", name: user.fullName || user.username, parentId: null,
        birthYear: null, deathYear: null, deceased: false, clan: null,
      }];
      const branches = tree.branches || [];
      sessionStorage.setItem(keys[0], JSON.stringify(user));
      sessionStorage.setItem(keys[1], JSON.stringify(people));
      sessionStorage.setItem(keys[2], JSON.stringify(branches));
      userId = user.id;
      window.FT.people = people;
      window.FT.branches = branches;
      document.getElementById("account-loading").remove();
      document.documentElement.removeAttribute("data-loading");
      window.dispatchEvent(new Event("ft:people"));
      return true;
    } catch (err) {
      if (err.status === 401) leave();
      else {
        const message = document.getElementById("account-loading");
        message.firstChild.textContent = "Տոհմածառը չհաջողվեց բեռնել։";
        const retry = document.createElement("a");
        retry.href = location.href;
        retry.textContent = "Փորձել կրկին";
        message.append(retry);
      }
      return false;
    }
  }

  async function flush() {
    while (dirty && userId) {
      dirty = false;
      try {
        await api.saveTree(JSON.parse(sessionStorage.getItem(keys[1])),
          JSON.parse(sessionStorage.getItem(keys[2])), userId);
      } catch (err) {
        if (err.status === 401 || err.status === 409) leave();
        else {
          dirty = true;
          window.alert("Փոփոխությունները չեն պահպանվել։ Ստուգեք կապը և կրկին փորձեք։");
        }
        return false;
      }
    }
    return true;
  }

  function pushNow() {
    clearTimeout(timer);
    if (!saving) saving = flush().finally(() => { saving = null; });
    return saving;
  }

  function scheduleSave() {
    if (!userId) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(pushNow, 300);
  }

  async function logout(event) {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const saved = await pushNow();
      if (!userId) return;
      if (!saved && !confirm("Դո՞ւրս գալ առանց փոփոխությունները պահպանելու։")) return;
      await api.logout();
      try { localStorage.setItem("gen-auth-change", String(Date.now())); } catch {}
      leave();
    } catch {
      window.alert("Չհաջողվեց դուրս գալ։ Փորձեք կրկին։");
    } finally {
      button.disabled = false;
    }
  }

  for (const id of ["btn-logout", "m-auth-btn"]) {
    document.getElementById(id)?.addEventListener("click", logout);
  }
  window.addEventListener("storage", event => {
    if (event.key === "gen-auth-change") leave();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && dirty) pushNow();
  });
  window.addEventListener("online", () => { if (dirty) pushNow(); });
  window.FTGenSync = { ready: loadAccount(), getUserId: () => userId, scheduleSave, pushNow };
})();
