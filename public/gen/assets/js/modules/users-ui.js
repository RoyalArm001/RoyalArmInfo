(function () {
  const $ = (s) => document.querySelector(s);

  const SKEY = "ft_session_v1";
  const jparse = (r, f) => { try { return JSON.parse(r); } catch { return f; } };
  const getSession = () => jparse(localStorage.getItem(SKEY), null);
  const setSession = (s) => localStorage.setItem(SKEY, JSON.stringify(s));
  const clearSession = () => localStorage.removeItem(SKEY);

  const toast = (m) => {
    const t = $("#toast");
    if (!t) return alert(m);
    t.textContent = m;
    t.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add("hidden"), 1600);
  };

  // --- Allowed Clan select fill (fix) ---
  const BKEY = "ft_branches_v1";
  const listBranches = () => {
    const fromLS = jparse(localStorage.getItem(BKEY), null);
    if (Array.isArray(fromLS) && fromLS.length) return fromLS;
    const fromWin = (window.FT && Array.isArray(window.FT.branches)) ? window.FT.branches : [];
    return fromWin;
  };

  function fillAllowedClanSelect(selected = "*") {
    const sel = $("#u-new-clan");
    if (!sel) return;

    const branches = listBranches();

    // build options
    sel.innerHTML = "";
    const optAny = document.createElement("option");
    optAny.value = "*";
    optAny.textContent = "All clans (*)";
    sel.appendChild(optAny);

    branches.forEach(b => {
      const clan = (b.clan || b.id || b.key || "").toString().trim();
      if (!clan) return;
      const name = (b.name || b.title || b.label || clan).toString();
      const opt = document.createElement("option");
      opt.value = clan;
      opt.textContent = name;
      sel.appendChild(opt);
    });

    // select value
    const want = (selected || "*").toString();
    sel.value = want;
    if (sel.value !== want) sel.value = "*";
  }


  function openModal(id, on) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.toggle("hidden", !on);
    document.body.classList.toggle("modal-open", !!on);
  }

 function refreshAuthButtons() {
  const s = getSession();

  const show = (id, on) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = on ? "" : "none";   // ✅ fixes inline display:none
  };

  show("btn-login", !s);
  show("btn-logout", !!s);
  show("btn-users", !!(s && s.role === "admin")); // admin-only
}


  function fillUsersList() {
    const sel = $("#u-list");
    if (!sel || !window.FTUsers?.listActive) return;
    const cur = sel.value;
    sel.innerHTML = "";
    for (const u of window.FTUsers.listActive()) {
      const o = document.createElement("option");
      o.value = u.username;
      o.textContent = `${u.username} • ${u.role}${u.disabled ? " (disabled)" : ""}`;
      sel.appendChild(o);
    }
    if (cur) sel.value = cur;
  }

  // --- Operator add/edit UI ---
  let editUser = null; // username or null (add mode)

  function setAddMode() {
    editUser = null;
    $("#u-new-username").disabled = false;
    $("#u-new-username").value = "";
    if($("#u-new-fullname")) $("#u-new-fullname").value = "";
    $("#u-new-pass").value = "";
    $("#u-new-pin").value = "";
    $("#u-new-clan").value = "*";
    $("#u-add").textContent = "Add operator";
    updateCounters();
  }

  function setEditMode(username) {
    editUser = username;
    const u = window.FTUsers?.getUser?.(username);
    $("#u-new-username").disabled = true;
    $("#u-new-username").value = username;
    if($("#u-new-fullname")) $("#u-new-fullname").value = u?.fullName || "";
    $("#u-new-pass").value = ""; // change only if typed
    $("#u-new-pin").value = "";
    fillAllowedClanSelect(u?.allowedClans?.[0] || "*");
    $("#u-new-clan").value = (u?.allowedClans?.[0] || "*");
    $("#u-add").textContent = "Update operator";
    updateCounters();
  }

  function ensureCounters() {
    if (!document.getElementById("u-pass-count")) {
      const d = document.createElement("div");
      d.id = "u-pass-count";
      d.style.fontSize = "12px";
      d.style.opacity = ".75";
      $("#u-new-pass").insertAdjacentElement("afterend", d);
    }
    if (!document.getElementById("u-pin-count")) {
      const d = document.createElement("div");
      d.id = "u-pin-count";
      d.style.fontSize = "12px";
      d.style.opacity = ".75";
      $("#u-new-pin").insertAdjacentElement("afterend", d);
    }
  }

  function updateCounters() {
    ensureCounters();
    const p = ($("#u-new-pass").value || "");
    const n = ($("#u-new-pin").value || "");
    $("#u-pass-count").textContent = `Password: ${p.length}/6`;
    $("#u-pin-count").textContent = `PIN: ${n.length}/3`;
  }

  function validateAdd(username, pass, pin) {
    if (username.length < 3) throw new Error("Username-ը շատ կարճ է (min 3)");
    if (pass.length < 6) throw new Error("Password-ը շատ կարճ է (min 6)");
    if (pin.length < 3) throw new Error("PIN-ը շատ կարճ է (min 3)");
    if (!/^\d+$/.test(pin)) throw new Error("PIN-ը պետք է լինի միայն թվերով");
  }

  function validateUpdate(pass, pin) {
    if (pass && pass.length < 6) throw new Error("Password-ը շատ կարճ է (min 6)");
    if (pin && (pin.length < 3 || !/^\d+$/.test(pin))) throw new Error("PIN-ը սխալ է (min 3 թվով)");
  }

  function wire() {
    // --- Login modal ---
    $("#btn-login")?.addEventListener("click", () => openModal("login", true));
    $("#login-cancel")?.addEventListener("click", () => openModal("login", false));
    document.getElementById("login")?.addEventListener("click", (e) => {
      if (e.target.id === "login") openModal("login", false);
    });

    $("#login-enter")?.addEventListener("click", () => {
      try {
        const u = ($("#login-user").value || "").trim();
        const p = ($("#login-pass").value || "").trim();
        const pin = ($("#login-pin").value || "").trim();

        const sess = window.FTUsers.authenticate(u, p, pin);
        setSession(sess);

        openModal("login", false);
        refreshAuthButtons();
        window.dispatchEvent(new Event("ft:session"));
        toast("Մուտք ✅");
      } catch (e) {
        toast(e?.message || "Չստացվեց");
      }
    });

    // --- Logout ---
    $("#btn-logout")?.addEventListener("click", () => {
      clearSession();
      refreshAuthButtons();
      window.dispatchEvent(new Event("ft:session"));
      toast("Guest mode");
    });

    // --- Users modal (admin only) ---
    $("#btn-users")?.addEventListener("click", () => {
      const s = getSession();
      if (!s || s.role !== "admin") return toast("Admin only");
      fillUsersList();
      setAddMode();
      fillAllowedClanSelect("*");
    openModal("usersModal", true);
    });

    $("#u-close")?.addEventListener("click", () => openModal("usersModal", false));
    document.getElementById("usersModal")?.addEventListener("click", (e) => {
      if (e.target.id === "usersModal") openModal("usersModal", false);
    });

    // select user -> edit mode
    $("#u-list")?.addEventListener("change", () => {
      const username = ($("#u-list").value || "").trim();
      if (!username) return setAddMode();
      setEditMode(username);
    });

    // counters
    $("#u-new-pass")?.addEventListener("input", updateCounters);
    $("#u-new-pin")?.addEventListener("input", updateCounters);

    // add/update operator
    $("#u-add")?.addEventListener("click", () => {
      try {
        const username = ($("#u-new-username").value || "").trim();
        const fullName = ($("#u-new-fullname")?.value || "").trim();
        const pass = ($("#u-new-pass").value || "").trim();
        const pin = ($("#u-new-pin").value || "").trim();
        const clan = ($("#u-new-clan").value || "*").trim();
        const allowedClans = (clan === "*") ? ["*"] : [clan];

        if (!editUser) {
          validateAdd(username, pass, pin);
          window.FTUsers.addOperator({ username, fullName, password: pass, pin, allowedClans });
          fillUsersList();
          toast("Operator ավելացվեց ✅");
          setAddMode();
          return;
        }

        // edit mode
        validateUpdate(pass, pin);
        window.FTUsers.updateOperator(editUser, {
          fullName,
          password: pass, // if empty => ignored in users.js
          pin,            // if empty => ignored in users.js
          allowedClans
        });

        fillUsersList();
        toast("Թարմացվեց ✅");
        setEditMode(editUser);
      } catch (e) {
        toast(e?.message || "Չստացվեց");
      }
    });

    // disable/enable
    $("#u-disable")?.addEventListener("click", () => {
      try {
        const username = ($("#u-list").value || "").trim();
        if (!username) return toast("Ընտրիր user");
        window.FTUsers.disableUser(username, true);
        fillUsersList();
        toast("Disabled ✅");
      } catch (e) { toast(e?.message || "Չստացվեց"); }
    });

    $("#u-enable")?.addEventListener("click", () => {
      try {
        const username = ($("#u-list").value || "").trim();
        if (!username) return toast("Ընտրիր user");
        window.FTUsers.disableUser(username, false);
        fillUsersList();
        toast("Enabled ✅");
      } catch (e) { toast(e?.message || "Չստացվեց"); }
    });

    refreshAuthButtons();
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.FTUsers?.ensureDefaults?.();
    wire();
  });
})();
