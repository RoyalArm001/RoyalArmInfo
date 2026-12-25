/* assets/js/core/autobackup.js
   Auto-backup to localStorage (no download, no UI changes)
*/

(function () {
  const KEYS = {
    people: "ft_people_v1",
    branches: "ft_branches_v1",
    users: "ft_users_v1",
  };

  const OUT_KEY = "ft_autobackup_v1";
  const OUT_TIME = "ft_autobackup_time";
  const OUT_COUNT = "ft_autobackup_counts";

  const safeParse = (s, fb) => { try { return JSON.parse(s); } catch { return fb; } };
  const getArr = (k) => safeParse(localStorage.getItem(k) || "[]", []);
  const setJson = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  function makeBackup() {
    const users = getArr(KEYS.users);
    const branches = getArr(KEYS.branches);
    const people = getArr(KEYS.people);

    return {
      meta: {
        app: "tohmatsar-local",
        version: 1,
        savedAt: new Date().toISOString(),
      },
      data: { users, branches, people },
    };
  }

  // Throttle (որպեսզի ամեն վայրկյան չգրի)
  let lastSave = 0;
  function saveNow({ force = false } = {}) {
    const now = Date.now();
    if (!force && now - lastSave < 1500) return false; // 1.5s throttle
    lastSave = now;

    try {
  const b = makeBackup();
  setJson(OUT_KEY, b);
  localStorage.setItem(OUT_TIME, b.meta.savedAt);
  setJson(OUT_COUNT, {
    users: b.data.users.length,
    branches: b.data.branches.length,
    people: b.data.people.length,
  });

  // ✅ SEND TO CLOUDFLARE
  fetch("/api/backup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b)
  }).catch(()=>{});

  return true;
} catch (e) {
  console.warn("AutoBackup failed:", e);
  return false;
}

    
  }

  function start({ intervalMs = 60000 } = {}) {
    // first save
    saveNow({ force: true });

    // periodic
    setInterval(() => saveNow(), intervalMs);

    // save on page hide (փակելիս)
    window.addEventListener("beforeunload", () => saveNow({ force: true }));

    // expose API (որ հետո Save-ից կանչենք)
    window.FT = window.FT || {};
    window.FT.autoBackupNow = () => saveNow({ force: true });
    window.FT.autoBackupInfo = () => ({
      time: localStorage.getItem(OUT_TIME),
      counts: safeParse(localStorage.getItem(OUT_COUNT) || "null", null),
      hasBackup: !!localStorage.getItem(OUT_KEY),
    });
  }

  // Auto-start once DOM is ready (չի կախված քո UI-ից)
  document.addEventListener("DOMContentLoaded", () => start({ intervalMs: 60000 }));
})();
