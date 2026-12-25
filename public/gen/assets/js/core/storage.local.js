/* assets/js/core/storage.local.js
   Local “DB” via localStorage + JSON backup + seed from assets/data/*.json
*/

export const DB_KEYS = {
  PEOPLE:   "ft_people_v1",
  BRANCHES: "ft_branches_v1",
  USERS:    "ft_users_v1",
  SESSION:  "ft_session_v1",
};

export const DB_META = {
  VERSION: 1,
};

// UI preferences to include in backups
const PREF_KEYS = [
  "ft_mobile_showClock",
  "ft_mobile_showTitle",
  "ft_ui_showLegend",
];


const safeJsonParse = (s, fallback) => {
  try { return JSON.parse(s); } catch { return fallback; }
};

const readKey = (key, fallback) => {
  const raw = localStorage.getItem(key);
  if (raw == null) return fallback;
  return safeJsonParse(raw, fallback);
};

const writeKey = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const isEmptyArray = (v) => Array.isArray(v) && v.length === 0;

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  return await res.json();
}

export const storage = {
  // --- raw getters/setters ---
  getPeople()   { return readKey(DB_KEYS.PEOPLE, []); },
  setPeople(v)  { writeKey(DB_KEYS.PEOPLE, Array.isArray(v) ? v : []); },

  getBranches() { return readKey(DB_KEYS.BRANCHES, []); },
  setBranches(v){ writeKey(DB_KEYS.BRANCHES, Array.isArray(v) ? v : []); },

  getUsers()    { return readKey(DB_KEYS.USERS, []); },
  setUsers(v)   { writeKey(DB_KEYS.USERS, Array.isArray(v) ? v : []); },

  getSession()  { return readKey(DB_KEYS.SESSION, null); },
  setSession(v) { writeKey(DB_KEYS.SESSION, v); },
  clearSession(){ localStorage.removeItem(DB_KEYS.SESSION); },

  // --- seed: fills if empty ---
  async seedIfEmpty({
    peopleUrl   = "/gen/assets/data/people.json",
    branchesUrl = "/gen/assets/data/branches.json",
    usersUrl    = "/gen/assets/data/users.json",
  } = {}) {
    const people   = this.getPeople();
    const branches = this.getBranches();
    const users    = this.getUsers();

    const needPeople   = isEmptyArray(people);
    const needBranches = isEmptyArray(branches);
    const needUsers    = isEmptyArray(users);

    // Եթե ամեն ինչ արդեն կա՝ ոչինչ չենք անում
    if (!needPeople && !needBranches && !needUsers) return { seeded: false };

    // Բերում ենք միայն այն seed-ը, որը պետք է
    const [p, b, u] = await Promise.all([
      needPeople   ? fetchJson(peopleUrl)   : Promise.resolve(people),
      needBranches ? fetchJson(branchesUrl) : Promise.resolve(branches),
      needUsers    ? fetchJson(usersUrl)    : Promise.resolve(users),
    ]);

    // Normalize to arrays
    this.setPeople(Array.isArray(p) ? p : []);
    this.setBranches(Array.isArray(b) ? b : []);
    this.setUsers(Array.isArray(u) ? u : []);

    return { seeded: true, counts: { people: (p||[]).length, branches: (b||[]).length, users: (u||[]).length } };
  },

  // --- backup export ---
  exportBackup() {
    const backup = {
      meta: {
        app: "tohmatsar-local",
        version: DB_META.VERSION,
        exportedAt: new Date().toISOString(),
      },
      data: {
        users: this.getUsers(),
        branches: this.getBranches(),
        people: this.getPeople(),
        session: this.getSession(), // ցանկության դեպքում կարող ես հանել
        prefs: PREF_KEYS.reduce((acc,k)=>{ const v=localStorage.getItem(k); if(v!==null) acc[k]=v; return acc; }, {}),
      },
    };

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: "application/json" });

    const a = document.createElement("a");
    const ts = backup.meta.exportedAt.replace(/[:.]/g, "-");
    a.href = URL.createObjectURL(blob);
    a.download = `tohmatsar-backup-v${backup.meta.version}-${ts}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  },

  // --- backup import ---
  async importBackupFromFile(file, { keepSession = false } = {}) {
    if (!file) throw new Error("No file selected");
    const text = await file.text();
    const obj = safeJsonParse(text, null);
    if (!obj || !obj.meta || !obj.data) throw new Error("Invalid backup format");

    // Basic version check
    if (obj.meta.version !== DB_META.VERSION) {
      throw new Error(`Backup version mismatch: ${obj.meta.version} !== ${DB_META.VERSION}`);
    }

    const users = Array.isArray(obj.data.users) ? obj.data.users : [];
    const branches = Array.isArray(obj.data.branches) ? obj.data.branches : [];
    const people = Array.isArray(obj.data.people) ? obj.data.people : [];

    const prefs = (obj.data && typeof obj.data.prefs === "object" && obj.data.prefs) ? obj.data.prefs : null;

    this.setUsers(users);
    this.setBranches(branches);
    this.setPeople(people);

    if (!keepSession) {
      this.clearSession();
    } else {
      // կամ պահում ենք backup-ից, կամ պահում ենք ներկան՝ ինչպես ուզում ես
      this.setSession(obj.data.session ?? this.getSession());
    }

    // apply imported prefs (so UI stays same after restore)
    if (prefs) {
      for (const k of Object.keys(prefs)) {
        try {
          if (PREF_KEYS.includes(k)) localStorage.setItem(k, String(prefs[k]));
        } catch (e) {}
      }
    }

    return { imported: true, counts: { users: users.length, branches: branches.length, people: people.length } };
  },

  // Utility: wipe all local DB (եթե պետք լինի)
  resetAll({ keepSession = false } = {}) {
    localStorage.removeItem(DB_KEYS.PEOPLE);
    localStorage.removeItem(DB_KEYS.BRANCHES);
    localStorage.removeItem(DB_KEYS.USERS);
    if (!keepSession) localStorage.removeItem(DB_KEYS.SESSION);
  },
};