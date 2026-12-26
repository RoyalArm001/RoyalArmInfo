(function () {
  "use strict";

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
      headers: { "Content-Type": "application/json" },
    }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok !== true) {
      const err = new Error(data?.error || "Սերվերի պատասխանը սխալ է։");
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
    async register({ username, email, fullName, password }) {
      const data = await apiJson("/api/gen/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, email, fullName, password }),
      });
      return data;
    },
    async logout() {
      return apiJson("/api/gen/auth/logout", { method: "POST" });
    },
    async me() {
      return apiJson("/api/gen/auth/me", { method: "GET" });
    },
    async fetchTree() {
      return await apiJson("/api/gen/tree", { method: "GET" });
    },
    async saveTree(people, branches, userId) {
      return await apiJson("/api/gen/tree", {
        method: "POST",
        body: JSON.stringify({ people, branches, userId }),
      });
    },
  };
})();
