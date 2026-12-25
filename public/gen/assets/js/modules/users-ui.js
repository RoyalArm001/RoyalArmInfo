(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const SKEY = "ft_session_v1";
  const PEOPLE_KEY = "ft_people_v1";
  const BRANCHES_KEY = "ft_branches_v1";

  const jparse = (r, f) => { try { return JSON.parse(r); } catch { return f; } };
  const getSession = () => jparse(localStorage.getItem(SKEY), null);
  const setSession = (s) => localStorage.setItem(SKEY, JSON.stringify(s));
  const clearSession = () => localStorage.removeItem(SKEY);

  function getPeopleArr() {
    const arr = jparse(localStorage.getItem(PEOPLE_KEY), null);
    if (Array.isArray(arr)) return arr;
    return Array.isArray(window.FT?.people) ? window.FT.people : [];
  }

  function getBranchesArr() {
    const arr = jparse(localStorage.getItem(BRANCHES_KEY), null);
    if (Array.isArray(arr)) return arr;
    return Array.isArray(window.FT?.branches) ? window.FT.branches : [];
  }

  const toast = (m) => {
    const t = $("#toast");
    if (!t) return alert(m);
    t.textContent = m;
    t.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add("hidden"), 2200);
  };

  function setStatusMsg(msg, isError) {
    const el = $("#auth-status");
    if (!el) return;
    if (!msg) {
      el.textContent = "";
      el.style.display = "none";
      return;
    }
    el.textContent = msg;
    el.style.display = "block";
    el.style.color = isError ? "#fca5a5" : "#86efac";
  }

  function openModal(id, on) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.toggle("hidden", !on);
    document.body.classList.toggle("modal-open", !!on);
    if (id === "login" && on) setStatusMsg("", false);
  }

  function refreshAuthButtons() {
    const s = getSession();
    const show = (id, on) => {
      const el = document.getElementById(id);
      if (el) el.style.display = on ? "" : "none";
    };
    show("btn-login", !s);
    show("btn-logout", !!s);
    show("btn-users", false);
    const mobileAuthBtn = document.getElementById("m-auth-btn");
    if (mobileAuthBtn) {
      mobileAuthBtn.textContent = s ? ("Դուրս (" + (s.username || "") + ")") : "Մուտք / Գրանցում";
    }
  }

  let syncTimer = null;
  let syncing = false;

  async function pushNow() {
    const s = getSession();
    if (!s || syncing || !window.FTUsers?.saveTree) return;
    syncing = true;
    try {
      await window.FTUsers.saveTree(getPeopleArr(), getBranchesArr());
    } catch (err) {
      if (err && err.status === 401) {
        clearSession();
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
      }
    } finally {
      syncing = false;
    }
  }

  function scheduleSave() {
    if (!getSession()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushNow(); }, 900);
  }

  window.FTGenSync = { scheduleSave, pushNow };

  function setAuthMode(mode) {
    const isReg = mode === "register";
    const tabLogin = $("#auth-tab-login");
    const tabReg = $("#auth-tab-register");
    const regFields = $("#auth-register-fields");
    const userLabel = $("#auth-user-label");
    const submitBtn = $("#login-enter");
    const subTitle = $("#auth-subtitle");

    if (tabLogin) tabLogin.classList.toggle("primary", !isReg);
    if (tabReg) tabReg.classList.toggle("primary", isReg);
    if (regFields) regFields.style.display = isReg ? "" : "none";
    if (userLabel) {
      userLabel.textContent = isReg ? "Օգտանուն (Username)" : "Օգտանուն կամ էլ․ փոստ";
    }
    if (submitBtn) submitBtn.textContent = isReg ? "Գրանցվել" : "Մուտք";
    if (subTitle) {
      subTitle.textContent = isReg
        ? "Ստեղծեք անվճար հաշիվ՝ Ձեր տոհմածառը բազայում պահպանելու համար։"
        : "Մուտք գործեք Ձեր տոհմածառը խմբագրելու և պահպանելու համար։";
    }
    const form = $("#login-form");
    if (form) form.dataset.mode = mode;
    setStatusMsg("", false);
  }

  function applyCloudTree(tree) {
    if (tree && Array.isArray(tree.people) && tree.people.length > 0) {
      localStorage.setItem(PEOPLE_KEY, JSON.stringify(tree.people));
      if (Array.isArray(tree.branches)) {
        localStorage.setItem(BRANCHES_KEY, JSON.stringify(tree.branches));
      }
      window.FT = window.FT || {};
      window.FT.people = tree.people;
      if (Array.isArray(tree.branches)) window.FT.branches = tree.branches;
      return true;
    }
    return false;
  }

  async function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const form = $("#login-form");
    const mode = form?.dataset.mode === "register" ? "register" : "login";
    const userVal = ($("#login-user")?.value || "").trim();
    const passVal = ($("#login-pass")?.value || "");
    const emailVal = ($("#reg-email")?.value || "").trim();
    const nameVal = ($("#reg-fullname")?.value || "").trim();
    const submitBtn = $("#login-enter");

    if (submitBtn) submitBtn.disabled = true;
    setStatusMsg("", false);

    try {
      if (mode === "register") {
        const res = await window.FTUsers.register({
          username: userVal,
          email: emailVal,
          fullName: nameVal,
          password: passVal,
          people: getPeopleArr(),
          branches: getBranchesArr(),
        });
        setSession(res.user);
        openModal("login", false);
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
        toast("Գրանցումն ավարտվեց");
      } else {
        const res = await window.FTUsers.authenticate(userVal, passVal);
        setSession(res.user);
        const hadCloud = applyCloudTree(res.tree);
        if (!hadCloud && getPeopleArr().length > 0) {
          scheduleSave();
        }
        openModal("login", false);
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
        toast("Մուտք");
      }
    } catch (err) {
      setStatusMsg(err?.message || "Չստացվեց։ Փորձեք կրկին։", true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function restoreServerSession() {
    if (!window.FTUsers?.me) return;
    try {
      const data = await window.FTUsers.me();
      if (data && data.ok && data.user) {
        setSession(data.user);
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
        try {
          const tree = await window.FTUsers.fetchTree();
          if (applyCloudTree(tree)) {
            window.dispatchEvent(new Event("ft:session"));
          }
        } catch {}
      } else if (data && data.dbConfigured === true && !data.user && getSession()) {
        clearSession();
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
      }
    } catch {}
  }

  function wire() {
    $("#btn-login")?.addEventListener("click", () => {
      setAuthMode("login");
      openModal("login", true);
    });
    $("#m-auth-btn")?.addEventListener("click", () => {
      if (getSession()) {
        handleLogout();
      } else {
        setAuthMode("login");
        openModal("login", true);
      }
    });
    $("#login-cancel")?.addEventListener("click", (e) => {
      e.preventDefault();
      openModal("login", false);
    });
    document.getElementById("login")?.addEventListener("click", (e) => {
      if (e.target.id === "login") openModal("login", false);
    });
    $("#auth-tab-login")?.addEventListener("click", () => setAuthMode("login"));
    $("#auth-tab-register")?.addEventListener("click", () => setAuthMode("register"));
    $("#login-form")?.addEventListener("submit", handleSubmit);
    $("#btn-logout")?.addEventListener("click", handleLogout);

    // Ensure obsolete gate flags are removed cleanly
    try {
      localStorage.removeItem("ft_gate_unlocked_v1");
      localStorage.removeItem("ft_gate_pin_label_v1");
      localStorage.removeItem("ft_onboard_done_v1");
    } catch {}

    refreshAuthButtons();
    restoreServerSession();
  }

  async function handleLogout() {
    await window.FTUsers?.logout?.();
    clearSession();
    refreshAuthButtons();
    window.dispatchEvent(new Event("ft:session"));
    toast("Դուրս եկաք հաշվից");
  }

  window.addEventListener("DOMContentLoaded", wire);
})();
