// assets/js/backup.page.js
// Standalone Quick Restore page (Backup Import) — no async/await (max compatibility)
(function () {
  "use strict";

  const PEOPLE_KEY   = "ft_people_v1";
  const BRANCHES_KEY = "ft_branches_v1";
  const USERS_KEY    = "ft_users_v1";
  const SESSION_KEY  = "ft_session_v1";

  // Gate flags (so index opens directly after restore)
  const KEY_UNLOCK   = "ft_gate_unlocked_v1";
  const KEY_DEMO     = "ft_demo_mode_v1";
  const KEY_PINLABEL = "ft_gate_pin_label_v1";
  const KEY_ONBOARD  = "ft_onboard_done_v1";

  const $ = (id) => document.getElementById(id);
  const note = (t) => { const el = $("restore-note"); if (el) el.textContent = t || ""; };

  function jparse(s, fallback) {
    try { return JSON.parse(s); } catch (e) { return fallback; }
  }

  function jstore(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      try {
        const reader = new FileReader();
        reader.onerror = function () { reject(new Error("READ_ERROR")); };
        reader.onload = function (e) { resolve(String(e.target && e.target.result || "")); };
        reader.readAsText(file);
      } catch (err) {
        reject(err);
      }
    });
  }

  function isTohmatsarApp(app) {
    // Accept historical labels too (some exports may vary)
    return !app || app === "tohmatsar-local" || app === "tohmatsar" || app === "tohmatsar-pwa";
  }

  function importBackupFromFile(file, opts) {
    opts = opts || {};
    const keepSession = !!opts.keepSession;

    if (!file) return Promise.reject(new Error("NO_FILE"));

    return readFileAsText(file).then(function (text) {
      const obj = jparse(text, null);
      if (!obj || !obj.meta || !obj.data) throw new Error("BAD_FORMAT");
      if (!isTohmatsarApp(obj.meta.app)) throw new Error("WRONG_APP");
      if (obj.meta.version !== 1) throw new Error("VERSION_MISMATCH");

      const users    = Array.isArray(obj.data.users)    ? obj.data.users    : [];
      const branches = Array.isArray(obj.data.branches) ? obj.data.branches : [];
      const people   = Array.isArray(obj.data.people)   ? obj.data.people   : [];

      jstore(USERS_KEY, users);
      jstore(BRANCHES_KEY, branches);
      jstore(PEOPLE_KEY, people);

      // Optional prefs passthrough
      const prefs = (obj.data && obj.data.prefs && typeof obj.data.prefs === "object") ? obj.data.prefs : null;
      if (prefs) {
        Object.keys(prefs).forEach(function (k) {
          try { localStorage.setItem(k, String(prefs[k])); } catch (e) {}
        });
      }

      if (!keepSession) localStorage.removeItem(SESSION_KEY);

      // Ensure gate won't block after restore
      localStorage.setItem(KEY_UNLOCK, "1");
      localStorage.setItem(KEY_ONBOARD, "1");
      localStorage.removeItem(KEY_DEMO);
      localStorage.setItem(KEY_PINLABEL, "RESTORED");

      return { users: users.length, branches: branches.length, people: people.length };
    });
  }

  function wireUI() {
    const fileInput = $("backupFile") || $("backup-file") || $("restoreFile");
    const btnImport = $("btn-restore") || $("btnRestore") || $("restoreBtn") || $("btn-import");
    const chkKeepSession = $("keepSession");

    if (!fileInput) return;

    function runImport() {
      const file = fileInput.files && fileInput.files[0];
      note("Վերականգնում...");

      importBackupFromFile(file, { keepSession: !!(chkKeepSession && chkKeepSession.checked) })
        .then(function (res) {
          note("✅ Վերականգնվեց (" + res.people + " մարդ)");
          // Go to mobile tree
          setTimeout(function () { location.href = "/gen/mobile.html"; }, 300);
        })
        .catch(function (err) {
          const msg = (err && err.message) ? err.message : String(err);
          if (msg === "WRONG_APP") note("❌ Սա Տոհմածառի backup չէ");
          else if (msg === "VERSION_MISMATCH") note("❌ Backup-ի տարբերակը չի համընկնում");
          else if (msg === "BAD_FORMAT") note("❌ Backup ֆայլը սխալ ֆորմատ ունի");
          else if (msg === "NO_FILE") note("❌ Ընտրիր backup ֆայլը");
          else note("❌ Սխալ․ " + msg);
        });
    }

    if (btnImport) {
      btnImport.addEventListener("click", function (e) { e.preventDefault(); runImport(); });
      btnImport.addEventListener("pointerdown", function (e) { e.preventDefault(); runImport(); });
    }

    // Auto-run on file pick (optional)
    fileInput.addEventListener("change", function () {
      // if no explicit button, import immediately
      if (!btnImport) runImport();
    });
  }

  document.addEventListener("DOMContentLoaded", wireUI);
})();