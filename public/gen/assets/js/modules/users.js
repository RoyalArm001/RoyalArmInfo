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
      return apiJson("/api/gen/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
    },
    async register({ username, email, fullName, password, policyVersion }) {
      return apiJson("/api/gen/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, email, fullName, password, policyVersion }),
      });
    },
    async forgotPassword(identifier) {
      return apiJson("/api/gen/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ identifier }),
      });
    },
    async resetPassword(token, password) {
      return apiJson("/api/gen/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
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
    async saveTree(people, branches, userId, expectedUpdatedAt, rootId) {
      const payload = { people, branches, userId };
      if (typeof expectedUpdatedAt === "number" && Number.isFinite(expectedUpdatedAt)) {
        payload.expectedUpdatedAt = expectedUpdatedAt;
      }
      if (rootId) payload.rootId = rootId;
      return await apiJson("/api/gen/tree", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    async exportBackup() {
      return await apiJson("/api/gen/backup", { method: "GET" });
    },
    async restoreBackup(backup) {
      return await apiJson("/api/gen/backup", {
        method: "POST",
        body: JSON.stringify({ backup }),
      });
    },
    async listCollaborators() {
      return await apiJson("/api/gen/collaborators", { method: "GET" });
    },
    async manageCollaborators(payload) {
      return await apiJson("/api/gen/collaborators", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  };
})();
