(function () {
  "use strict";

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
    }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.error || ("HTTP " + res.status));
      err.status = res.status;
      throw err;
    }
    return data;
  }

  window.FTUsers = {
    ensureAdminHard: function () {},
    ensureDefaults: function () {},
    listAll: function () { return []; },
    listActive: function () { return []; },
    getUser: function () { return null; },
    async authenticate(identifier, password) {
      const data = await apiJson("/api/gen/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      return data;
    },
    async register({ username, email, fullName, password, people, branches }) {
      const data = await apiJson("/api/gen/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, email, fullName, password, people, branches }),
      });
      return data;
    },
    async logout() {
      await fetch("/api/gen/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    },
    async me() {
      const res = await fetch("/api/gen/auth/me", { credentials: "same-origin", cache: "no-store" });
      return await res.json().catch(() => ({ ok: false, user: null }));
    },
    async fetchTree() {
      return await apiJson("/api/gen/tree", { method: "GET" });
    },
    async saveTree(people, branches) {
      return await apiJson("/api/gen/tree", {
        method: "POST",
        body: JSON.stringify({ people, branches }),
      });
    },
  };
})();
