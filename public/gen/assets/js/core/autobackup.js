/* assets/js/core/autobackup.js
   Session-isolated auto-backup + cloud MySQL sync (never stores private family data in shared localStorage).
*/
(function () {
  "use strict";
  const KEYS = {
    people: "ft_people_v1",
    branches: "ft_branches_v1",
  };
  const OUT_KEY = "ft_autobackup_v1";
  const OUT_TIME = "ft_autobackup_time";
  const OUT_COUNT = "ft_autobackup_counts";

  // Clean up any legacy private family backups left in shared localStorage
  try {
    localStorage.removeItem(OUT_KEY);
    localStorage.removeItem(OUT_TIME);
    localStorage.removeItem(OUT_COUNT);
  } catch {}

  const safeParse = (s, fb) => { try { return JSON.parse(s); } catch { return fb; } };
  const getArr = (k) => safeParse(sessionStorage.getItem(k) || "[]", []);

  function makeBackup() {
    const branches = getArr(KEYS.branches);
    const people = getArr(KEYS.people);
    return {
      meta: {
        app: "royalarm-gen",
        version: 1,
        savedAt: new Date().toISOString(),
      },
      data: { branches, people },
    };
  }

  let lastSave = 0;
  function saveNow({ force = false } = {}) {
    if (!window.FTGenSync?.getUserId?.()) return false;
    const now = Date.now();
    if (!force && now - lastSave < 1500) return false;
    lastSave = now;
    try {
      const b = makeBackup();
      sessionStorage.setItem(OUT_KEY, JSON.stringify(b));
      sessionStorage.setItem(OUT_TIME, b.meta.savedAt);
      sessionStorage.setItem(OUT_COUNT, JSON.stringify({
        branches: b.data.branches.length,
        people: b.data.people.length,
      }));
      if (window.FTGenSync?.pushNow) window.FTGenSync.pushNow();
      return true;
    } catch {
      return false;
    }
  }

  function start({ intervalMs = 60000 } = {}) {
    setInterval(() => saveNow(), intervalMs);
    window.addEventListener("beforeunload", () => saveNow({ force: true }));
    window.FT = window.FT || {};
    window.FT.autoBackupNow = () => saveNow({ force: true });
    window.FT.autoBackupInfo = () => ({
      time: sessionStorage.getItem(OUT_TIME),
      counts: safeParse(sessionStorage.getItem(OUT_COUNT) || "null", null),
      hasBackup: !!sessionStorage.getItem(OUT_KEY),
    });
  }

  if (document.readyState !== "loading") start({ intervalMs: 60000 });
  else document.addEventListener("DOMContentLoaded", () => start({ intervalMs: 60000 }));
})();
