(function () {
  const KEY = "ft_users_v1";
  const jparse = (r, f) => { try { return JSON.parse(r); } catch { return f; } };
  const saveAll = (arr) => localStorage.setItem(KEY, JSON.stringify(arr));
  const listAll = () => (jparse(localStorage.getItem(KEY), []) || []);

  function ensureAdminHard() {
    const users = listAll();

    // seed if empty
    if (!Array.isArray(users) || users.length === 0) {
      saveAll([{
        username: "admin",
        fullName: "Admin",
        role: "admin",
        password: "Admin",
        pin: "1111",
        allowedClans: ["*"],
        disabled: false,
        archived: false
      }]);
      return;
    }

    let admin = users.find(u => u.username === "admin" && u.role === "admin");

    // restore if missing
    if (!admin) {
      users.push({
        username: "admin",
        fullName: "Admin",
        role: "admin",
        password: "Admin",
        pin: "1111",
        allowedClans: ["*"],
        disabled: false,
        archived: false
      });
      saveAll(users);
      return;
    }

    // force admin always active
    admin.archived = false;
    admin.disabled = false;
    if (!Array.isArray(admin.allowedClans) || admin.allowedClans.length === 0) admin.allowedClans = ["*"];
    saveAll(users);
  }

  function listActive() {
    return listAll().filter(u => !u.archived);
  }

  function getUser(username) {
    return listAll().find(u => u.username === username) || null;
  }

  function addOperator({ username, fullName, password, pin, allowedClans }) {
    const users = listAll();
    username = (username || "").trim();
    fullName = (fullName || username).trim();
    password = (password || "").trim();
    pin = (pin || "").trim();

    if (username.length < 3) throw new Error("username շատ կարճ է (min 3)");
    if (password.length < 6) throw new Error("password շատ կարճ է (min 6)");
    if (pin.length < 3) throw new Error("PIN շատ կարճ է (min 3)");
    if (!/^\d+$/.test(pin)) throw new Error("PIN-ը միայն թվերով է");

    if (users.some(u => u.username === username)) throw new Error("Այս username-ը արդեն կա");

    users.push({
      username,
      fullName,
      role: "operator",
      password,
      pin,
      allowedClans: Array.isArray(allowedClans) ? allowedClans : [],
      disabled: false,
      archived: false
    });
    saveAll(users);
  }

  function disableUser(username, disabled) {
    if (username === "admin") throw new Error("Admin-ը disable անել չի կարելի");
    const users = listAll();
    const u = users.find(x => x.username === username);
    if (!u) throw new Error("User չի գտնվել");
    u.disabled = !!disabled;
    saveAll(users);
  }

  function archiveUser(username) {
    if (username === "admin") throw new Error("Admin-ը archive անել չի կարելի");
    const users = listAll();
    const u = users.find(x => x.username === username);
    if (!u) throw new Error("User չի գտնվել");
    u.archived = true;
    u.disabled = true;
    saveAll(users);
  }

  function authenticate(username, password, pin) {
    ensureAdminHard(); // ✅ admin never disappears
    const users = listAll();
    const me = users.find(u => u.username === username);
    if (!me) throw new Error("Սխալ user");
    if (me.archived) throw new Error("User archived է");
    if (me.disabled) throw new Error("User disabled է");
    if (me.password !== password || me.pin !== pin) throw new Error("Սխալ password կամ PIN");
    return { username: me.username, role: me.role, allowedClans: me.allowedClans || ["*"] };
  }

  function updateAdminCreds({ currentPassword, currentPin, newPassword, newPin }) {
    ensureAdminHard();
    const users = listAll();
    const admin = users.find(u => u.username === "admin" && u.role === "admin");
    if (!admin) throw new Error("Admin չի գտնվել");

    if (admin.password !== (currentPassword || "").trim() || admin.pin !== (currentPin || "").trim()) {
      throw new Error("Current creds սխալ են");
    }

    const np = (newPassword || "").trim();
    const nn = (newPin || "").trim();
    if (np.length < 6) throw new Error("Password min 6");
    if (nn.length < 3) throw new Error("PIN min 3");
    if (!/^\d+$/.test(nn)) throw new Error("PIN միայն թվերով");

    admin.password = np;
    admin.pin = nn;
    saveAll(users);
  }

  window.FTUsers = {
    ensureAdminHard,
    listAll,
    listActive,
    getUser,
    addOperator,
    disableUser,
    archiveUser,
    authenticate,
    updateAdminCreds
  };
})();
