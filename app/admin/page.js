"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./admin.module.css";

function Icon({ name, size = 17 }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  switch (name) {
    case "home":
      return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>;
    case "apps":
      return <svg {...props}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>;
    case "users":
      return <svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case "requests":
      return <svg {...props}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
    case "bell":
      return <svg {...props}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
    case "pulse":
      return <svg {...props}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
    case "search":
      return <svg {...props}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
    case "film":
      return <svg {...props}><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>;
    case "download":
      return <svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
    case "lock":
      return <svg {...props}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
    case "eye":
      return <svg {...props}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
    case "eyeOff":
      return <svg {...props}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
    case "shield":
      return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
    case "user":
      return <svg {...props}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
    case "arrowRight":
      return <svg {...props}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>;
    default:
      return null;
  }
}

const NAV_ITEMS = [
  { id: "overview", label: "Վահանակ", short: "Գլխ․", icon: "home" },
  { id: "apps", label: "App-եր և Վերահսկում", short: "App-եր", icon: "apps" },
  { id: "users", label: "Բոլոր օգտատերերը", short: "Մարդիկ", icon: "users" },
  { id: "requests", label: "Հայտեր և Մասնագետներ", short: "Հայտեր", icon: "requests" },
  { id: "notifications", label: "Push ծանուցումներ", short: "Push", icon: "bell" },
  { id: "monitor", label: "Live Մոնիթոր և Audit", short: "Մոնիթոր", icon: "pulse" },
  { id: "search", label: "Որոնում և AI", short: "AI", icon: "search" },
  { id: "kino", label: "KinoArm Սինք", short: "Kino", icon: "film" },
];

const MOBILE_NAV_IDS = ["overview", "apps", "users", "requests", "monitor"];

const REQUEST_STATUS_META = {
  new: { label: "Նոր", cls: styles.badgeWarn },
  in_progress: { label: "Ընթացքում", cls: "" },
  completed: { label: "Ավարտված", cls: styles.badgeOk },
  archived: { label: "Արխիվ", cls: styles.badgeBad },
};

const PUSH_TARGETS = [
  { label: "IT Support", url: "https://it.royalarm.uk/" },
  { label: "Portfolio", url: "https://www.royalarm.uk/" },
  { label: "Search", url: "https://ai.royalarm.uk/" },
  { label: "Translator", url: "https://ai.royalarm.uk/translate" },
  { label: "Software Catalog", url: "https://shop.royalarm.uk/" },
  { label: "HayLingo", url: "https://armeng.royalarm.uk/" },
  { label: "KinoArm", url: "https://kinoarm.royalarm.uk/" },
  { label: "Film", url: "https://film.royalarm.uk/" },
];

const HEALTH_KEY_MAP = {
  portfolio: "www",
  search: "ai",
  translate: "ai",
  software: "shop",
  it: "it",
  haylingo: "armeng",
  kinoarm: "kinoarm",
  film: "film",
  genealogy: "gen",
};

function formatDate(value) {
  if (!value) return "—";
  try {
    const d = typeof value === "number" ? new Date(value) : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat("hy-AM", { dateStyle: "medium", timeStyle: "short" }).format(d);
  } catch {
    return String(value);
  }
}

function Badge({ ok, labelOk = "Ակտիվ", labelOff = "Անջատված", tone }) {
  const cls =
    tone === "warn" ? styles.badgeWarn : ok ? styles.badgeOk : styles.badgeBad;
  return <span className={`${styles.badge} ${cls}`}>{ok ? labelOk : labelOff}</span>;
}

function Field({ label, children, wide = false }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className={wide ? styles.wideField : ""}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Switch({ checked, onChange, tone = "danger", label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`${styles.toggle} ${checked ? (tone === "ok" ? styles.toggleOk : styles.toggleOn) : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.toggleKnob} />
    </button>
  );
}

export default function AdminPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totp, setTotp] = useState("");
  const [authStep, setAuthStep] = useState("credentials"); // "credentials" | "totp"
  const [challengeToken, setChallengeToken] = useState("");

  const [overview, setOverview] = useState(null);
  const [controls, setControls] = useState(null);
  const [controlsPersisted, setControlsPersisted] = useState(false);
  const [controlsSaving, setControlsSaving] = useState(false);

  const [employerRequests, setEmployerRequests] = useState([]);
  const [specialistApplications, setSpecialistApplications] = useState([]);
  const [dbError, setDbError] = useState("");

  const [dbStats, setDbStats] = useState(null);
  const [registeredUsers, setRegisteredUsers] = useState({ haylingo: [], genealogy: [], kinoarm: [] });
  const [kinoUsersMode, setKinoUsersMode] = useState("static");
  const [usersError, setUsersError] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");

  const [pushCount, setPushCount] = useState(null);
  const [pushSource, setPushSource] = useState("");
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushUrl, setPushUrl] = useState(PUSH_TARGETS[0].url);
  const [pushSending, setPushSending] = useState(false);

  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditFilter, setAuditFilter] = useState("");

  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState(null); // { text, isError }
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState("");

  const [confirmState, setConfirmState] = useState(null); // { title, body, onConfirm }
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installHintOpen, setInstallHintOpen] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  const authenticated = overview !== null;

  const notify = useCallback((text, isError = false) => {
    setNotice({ text, isError });
  }, []);

  // Honor ?tab= shortcuts and register service worker for PWA installability.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("tab");
    if (requested && NAV_ITEMS.some((n) => n.id === requested)) {
      setActiveTab(requested);
    }

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean(window.navigator.standalone);
    setIsInstalled(standalone);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") {
        setInstallPrompt(null);
      }
      return;
    }
    setInstallHintOpen(true);
  };

  const runHealthProbe = useCallback(async () => {
    setHealthLoading(true);
    try {
      const res = await fetch("/api/admin/health", { cache: "no-store" });
      if (res.ok) setHealth(await res.json());
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const ovRes = await fetch("/api/admin/overview", { cache: "no-store" });
      if (ovRes.status === 401) {
        setOverview(null);
        return;
      }
      if (!ovRes.ok) throw new Error("Հնարավոր չեղավ բեռնել համակարգի տվյալները։");
      const ov = await ovRes.json();
      setOverview(ov);

      const [empRes, specRes, usrRes, audRes, ctrlRes, pushRes] = await Promise.all([
        fetch("/api/requests", { cache: "no-store" }),
        fetch("/api/specialist-applications", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/audit", { cache: "no-store" }),
        fetch("/api/admin/controls", { cache: "no-store" }),
        fetch("/api/admin/push", { cache: "no-store" }),
      ]);

      if (empRes.ok && specRes.ok) {
        const [eData, sData] = await Promise.all([empRes.json(), specRes.json()]);
        setEmployerRequests(eData.requests || []);
        setSpecialistApplications(sData.applications || []);
        setDbError("");
      } else {
        setEmployerRequests([]);
        setSpecialistApplications([]);
        setDbError("Հայտերի բազան (MySQL bridge / Redis) դեռ կապակցված չէ այս միջավայրում։");
      }

      if (usrRes.ok) {
        const uData = await usrRes.json();
        setDbStats(uData.counts || null);
        setRegisteredUsers({
          haylingo: uData.users?.haylingo || [],
          genealogy: uData.users?.genealogy || [],
          kinoarm: uData.users?.kinoarm || [],
        });
        setKinoUsersMode(uData.kinoMode || "static");
        setUsersError(uData.warning || "");
      } else {
        const uErr = await usrRes.json().catch(() => ({}));
        setUsersError(uErr.error || "Օգտատերերի ցուցակն անհասանելի է (ստուգեք bridge.php-ի թարմացումը)։");
      }

      if (audRes.ok) {
        const aData = await audRes.json();
        setAuditLogs(aData.logs || []);
      }

      if (ctrlRes.ok) {
        const cData = await ctrlRes.json();
        setControls(cData.controls || null);
        setControlsPersisted(Boolean(cData.persisted));
      }

      if (pushRes.ok) {
        const pData = await pushRes.json();
        setPushCount(typeof pData.count === "number" ? pData.count : 0);
        setPushSource(pData.source || "");
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Տվյալները հնարավոր չեղավ բեռնել։", true);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function login(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const payload =
        authStep === "totp"
          ? { challengeToken, totp }
          : { username, password };
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.resetToPassword) {
          setAuthStep("credentials");
          setChallengeToken("");
          setTotp("");
        }
        notify(result.error || "Սխալ տվյալներ։", true);
        return;
      }
      if (result.step === "totp" && result.challengeToken) {
        setChallengeToken(result.challengeToken);
        setPassword("");
        setTotp("");
        setAuthStep("totp");
        setNotice(null);
        return;
      }
      setUsername("");
      setPassword("");
      setTotp("");
      setChallengeToken("");
      setAuthStep("credentials");
      setNotice(null);
      await load();
      runHealthProbe();
    } catch {
      notify("Մուտքը ժամանակավորապես անհասանելի է։", true);
    } finally {
      setLoading(false);
    }
  }

  function backToCredentials() {
    setAuthStep("credentials");
    setChallengeToken("");
    setTotp("");
    setNotice(null);
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setOverview(null);
    setEmployerRequests([]);
    setSpecialistApplications([]);
    setNotice(null);
  }

  async function saveControls() {
    if (!controls) return;
    setControlsSaving(true);
    try {
      const res = await fetch("/api/admin/controls", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(controls),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Չհաջողվեց պահպանել կարգավորումները։", true);
        return;
      }
      setControls(data.controls);
      notify("Կարգավորումները պահպանվեցին բազայում։");
      load();
    } finally {
      setControlsSaving(false);
    }
  }

  async function toggleGenUser(id, disabled) {
    setBusyKey(`gen-${id}`);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "genealogy", id, disabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Չհաջողվեց թարմացնել օգտատիրոջը։", true);
        return;
      }
      setRegisteredUsers((cur) => ({
        ...cur,
        genealogy: cur.genealogy.map((u) => (Number(u.id) === Number(id) ? { ...u, disabled: disabled ? 1 : 0 } : u)),
      }));
      notify(disabled ? "Օգտատերն արգելափակվեց։" : "Օգտատերը վերաակտիվացվեց։");
    } finally {
      setBusyKey("");
    }
  }

  function askDeleteUser(source, u) {
    const label = u.email || u.username || `#${u.id}`;
    setConfirmState({
      title: "Ջնջե՞լ օգտատիրոջը",
      body: `«${label}» (${source}) հաշիվը և դրան կցված տվյալները մշտապես կջնջվեն։ Այս գործողությունը չի վերականգնվում։`,
      onConfirm: async () => {
        setBusyKey(`del-${source}-${u.id}`);
        try {
          const res = await fetch(`/api/admin/users?source=${encodeURIComponent(source)}&id=${encodeURIComponent(u.id)}`, {
            method: "DELETE",
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            notify(data.error || "Չհաջողվեց ջնջել օգտատիրոջը։", true);
            return;
          }
          setRegisteredUsers((cur) => ({
            ...cur,
            [source]: cur[source].filter((row) => String(row.id) !== String(u.id)),
          }));
          notify(`Օգտատեր «${label}»-ը ջնջվեց։`);
        } finally {
          setBusyKey("");
          setConfirmState(null);
        }
      },
    });
  }

  async function updateRequestStatus(id, status) {
    setBusyKey(`req-${id}`);
    try {
      const res = await fetch("/api/requests", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Չհաջողվեց փոխել հայտի կարգավիճակը։", true);
        return;
      }
      setEmployerRequests((cur) => cur.map((r) => (r.id === id ? data.request : r)));
      notify(`Հայտի կարգավիճակը դարձավ՝ ${REQUEST_STATUS_META[status]?.label || status}։`);
    } finally {
      setBusyKey("");
    }
  }

  function askDeleteRequest(item) {
    setConfirmState({
      title: "Ջնջե՞լ հայտը",
      body: `«${item.name}»-ի հայտը մշտապես կջնջվի բազայից։`,
      onConfirm: async () => {
        setBusyKey(`req-del-${item.id}`);
        try {
          const res = await fetch(`/api/requests?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            notify(data.error || "Չհաջողվեց ջնջել հայտը։", true);
            return;
          }
          setEmployerRequests((cur) => cur.filter((r) => r.id !== item.id));
          notify("Հայտը ջնջվեց։");
        } finally {
          setBusyKey("");
          setConfirmState(null);
        }
      },
    });
  }

  async function updateSpecialistStatus(id, status) {
    setBusyKey(`spec-${id}`);
    try {
      const response = await fetch("/api/specialist-applications", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        notify(result.error || "Կարգավիճակը չհաջողվեց փոխել։", true);
        return;
      }
      setSpecialistApplications((cur) => cur.map((item) => (item.id === id ? result.application : item)));
      notify(status === "approved" ? "Մասնագետը հաստատվեց։" : "Մասնագետի դիմումը մերժվեց։");
    } finally {
      setBusyKey("");
    }
  }

  async function sendPushBroadcast(event) {
    event.preventDefault();
    setPushSending(true);
    try {
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: pushTitle, body: pushBody, url: pushUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Չհաջողվեց ուղարկել ծանուցումը։", true);
        return;
      }
      setPushTitle("");
      setPushBody("");
      notify("Ծանուցումն ուղարկվեց բաժանորդագրված սարքերին։");
      load();
    } finally {
      setPushSending(false);
    }
  }

  async function clearCache() {
    const res = await fetch("/api/admin/cache", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    notify(res.ok ? `Որոնման cache-ը մաքրվեց (${data.cleared ?? 0} գրառում)։` : "Չհաջողվեց մաքրել cache-ը։", !res.ok);
    await load();
  }

  async function triggerKino(action) {
    notify(`Կատարվում է KinoArm «${action}»…`);
    const res = await fetch("/api/kino/admin/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    notify(res.ok ? `KinoArm «${action}» ավարտվեց։` : data.error || "Գործողությունը պահանջում է գրելի SQLite բազա։", !res.ok);
    await load();
  }

  function exportSafeSnapshot() {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      apps: overview?.apps || [],
      counts: dbStats || {},
      health: health ? { healthy: health.healthy, total: health.total, results: health.results } : null,
      usersSummary: {
        genealogy: registeredUsers.genealogy.length,
        haylingo: registeredUsers.haylingo.length,
        kinoarm: registeredUsers.kinoarm.length,
      },
      requestsCount: employerRequests.length,
      specialistsCount: specialistApplications.length,
      searchStats: overview?.search?.stats || null,
      auditLogsCount: auditLogs.length,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `royalarm-control-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Անվտանգ JSON ամփոփումը ներբեռնվեց (առանց գաղտնի տվյալների)։");
  }

  const healthByKey = useMemo(() => {
    const map = {};
    for (const r of health?.results || []) map[r.key] = r;
    return map;
  }, [health]);

  const totalUsers =
    registeredUsers.genealogy.length +
    registeredUsers.haylingo.length +
    registeredUsers.kinoarm.length;

  const filteredGen = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return registeredUsers.genealogy.filter(
      (u) => !q || `${u.username} ${u.email} ${u.full_name}`.toLowerCase().includes(q),
    );
  }, [registeredUsers.genealogy, userSearch]);

  const filteredHay = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return registeredUsers.haylingo.filter((u) => !q || String(u.email).toLowerCase().includes(q));
  }, [registeredUsers.haylingo, userSearch]);

  const filteredKino = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return registeredUsers.kinoarm.filter(
      (u) => !q || `${u.username} ${u.email} ${u.display_name}`.toLowerCase().includes(q),
    );
  }, [registeredUsers.kinoarm, userSearch]);

  const filteredLogs = useMemo(() => {
    const q = auditFilter.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((l) => `${l.action} ${l.target} ${l.details} ${l.ip}`.toLowerCase().includes(q));
  }, [auditLogs, auditFilter]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  if (!authenticated) {
    const managedHosts = [
      "www.royalarm.uk",
      "ai.royalarm.uk",
      "shop.royalarm.uk",
      "it.royalarm.uk",
      "armeng.royalarm.uk",
      "kinoarm.royalarm.uk",
      "film.royalarm.uk",
      "gen.royalarm.uk",
      "db.royalarm.uk",
    ];
    return (
      <main id="main-content" data-admin-page className={styles.loginPage}>
        <div className={styles.loginGridBg} aria-hidden="true" />
        <div className={styles.loginShell}>
          <section className={styles.loginShowcase} aria-label="RoyalArm Control">
            <div>
              <span className={styles.loginStatusPill}>
                <span className={styles.statusDot} aria-hidden="true" />
                Համակարգն ակտիվ է
              </span>
              <div className={styles.loginHeroRow}>
                <div className={styles.loginLogoWrap}>
                  <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" width={54} height={54} />
                </div>
                <div>
                  <h1 className={styles.loginHeroTitle}>RoyalArm Control</h1>
                  <span className={styles.loginHeroHost}>sysadmin.royalarm.uk</span>
                </div>
              </div>
              <p className={styles.loginHeroDesc}>
                Բոլոր կայքերի, հավելվածների, գրանցված օգտատերերի, հայտերի, push ծանուցումների և բազաների մեկ պաշտպանված կառավարման կենտրոն։
              </p>
              <div className={styles.servicePills}>
                {managedHosts.map((host) => (
                  <span key={host} className={styles.servicePill}>
                    <span className={styles.servicePillDot} aria-hidden="true" />
                    {host}
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.loginSecurityStrip}>
              <span>HTTPS</span>
              <span>HMAC Session</span>
              <span>Noindex</span>
              <span>Audit Log</span>
            </div>
          </section>

          <form onSubmit={login} className={styles.loginCard}>
            <div className={styles.loginMobileHeader}>
              <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" width={40} height={40} />
              <div>
                <span className={styles.adminLabel}>sysadmin.royalarm.uk</span>
                <span className={styles.brandName}>RoyalArm Control</span>
              </div>
            </div>

            {authStep === "credentials" ? (
              <>
                <span className={styles.stepPill}>Քայլ 1 / 2 · Մուտքի տվյալներ</span>
                <h2>Մուտք համակարգ</h2>
                <p className={styles.loginCardSub}>Մուտքագրեք մուտքանունն ու գաղտնաբառը։</p>

                <label>
                  <span>Մուտքանուն (Login)</span>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon}><Icon name="user" size={16} /></span>
                    <input
                      type="text"
                      className={styles.inputWithIcon}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      placeholder="Մուտքանուն"
                    />
                  </div>
                </label>

                <label>
                  <span>Գաղտնաբառ</span>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon}><Icon name="lock" size={16} /></span>
                    <input
                      type={showPassword ? "text" : "password"}
                      className={styles.inputWithIcon}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="Մուտքագրեք գաղտնաբառը"
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Թաքցնել գաղտնաբառը" : "Ցույց տալ գաղտնաբառը"}
                    >
                      <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                    </button>
                  </div>
                </label>

                <button type="submit" className={`${styles.primaryBtn} ${styles.loginSubmit}`} disabled={loading}>
                  <span>{loading ? "Ստուգվում է…" : "Շարունակել"}</span>
                  {!loading && <Icon name="arrowRight" size={16} />}
                </button>
              </>
            ) : (
              <>
                <span className={styles.stepPillOk}>Քայլ 2 / 2 · Երկքայլ պաշտպանություն</span>
                <h2>Մուտքագրեք 2FA կոդը</h2>
                <p className={styles.loginCardSub}>Բացեք Authenticator հավելվածը և մուտքագրեք ընթացիկ 6-նիշանոց կոդը։</p>

                <label>
                  <span>TOTP հաստատման կոդ</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoFocus
                    className={styles.totpCodeInput}
                    value={totp}
                    onChange={(e) => setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="••••••"
                    autoComplete="one-time-code"
                    required
                  />
                </label>

                <button type="submit" className={`${styles.primaryBtn} ${styles.loginSubmit}`} disabled={loading || totp.length !== 6}>
                  <span>{loading ? "Հաստատվում է…" : "Հաստատել մուտքը"}</span>
                  {!loading && <Icon name="arrowRight" size={16} />}
                </button>

                <button type="button" className={styles.totpToggle} onClick={backToCredentials}>
                  ← Վերադառնալ մուտքանվան էջ
                </button>
              </>
            )}

            {notice?.text ? (
              <p className={styles.loginAlert} role="alert" aria-live="polite">{notice.text}</p>
            ) : null}

            <div className={styles.loginFooterRow}>
              <a href="https://www.royalarm.uk/" className={styles.loginBackLink}>← royalarm.uk</a>
              {!isInstalled && (
                <button type="button" className={styles.secondaryBtn} onClick={triggerInstall} style={{ minHeight: "2.15rem", padding: "0.38rem 0.72rem", fontSize: "0.73rem" }}>
                  <Icon name="download" size={14} />
                  Տեղադրել App
                </button>
              )}
            </div>
          </form>
        </div>

        {installHintOpen && (
          <div className={styles.modalBackdrop} onClick={() => setInstallHintOpen(false)}>
            <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <h3>Տեղադրել RoyalArm Control App</h3>
              <p>
                <strong>Android (Chrome):</strong> ⋮ → «Տեղադրել հավելվածը / Add to Home screen»։<br />
                <strong>iPhone (Safari):</strong> Share → «Add to Home Screen»։<br />
                <strong>Windows / Edge / Chrome:</strong> հասցեի տողի աջ անկյունում՝ «Install App» պատկերակը։
              </p>
              <div className={styles.modalActions}>
                <button type="button" className={styles.primaryBtn} onClick={() => setInstallHintOpen(false)}>Հասկանալի է</button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <div data-admin-page className={styles.appShell}>
      <aside className={styles.sidebar} aria-label="Կառավարման մենյու">
        <div className={styles.sidebarBrand}>
          <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" width={36} height={36} />
          <div>
            <span className={styles.sidebarBrandTitle}>RoyalArm Control</span>
            <span className={styles.sidebarBrandHost}>sysadmin.royalarm.uk</span>
          </div>
        </div>

        <nav className={styles.navList}>
          {NAV_ITEMS.map((item) => {
            const count =
              item.id === "users" ? totalUsers :
              item.id === "requests" ? employerRequests.length + specialistApplications.length :
              item.id === "apps" ? overview.apps.length :
              item.id === "notifications" && typeof pushCount === "number" ? pushCount :
              null;
            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.navBtn} ${activeTab === item.id ? styles.navBtnActive : ""}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className={styles.navBtnLeft}>
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </span>
                {count !== null && <span className={styles.navBadge}>{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          {!isInstalled && (
            <button type="button" className={styles.secondaryBtn} onClick={triggerInstall}>
              <Icon name="download" size={15} />
              Տեղադրել App
            </button>
          )}
          <button type="button" className={styles.dangerBtn} onClick={logout}>Դուրս գալ</button>
        </div>
      </aside>

      <div className={styles.mainArea}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" className={styles.mobileBrandLogo} width={32} height={32} />
            <div>
              <h1 className={styles.topbarTitle}>{activeNav.label}</h1>
              <p className={styles.topbarSub}>
                Node {overview.server.nodeVersion} · Uptime {Math.floor(overview.server.uptimeSec / 60)} ր · RAM {overview.server.rssMB} MB · 2FA {overview.security.admin2faEnabled ? "ON" : "OFF"}
              </p>
            </div>
          </div>
          <div className={styles.topbarActions}>
            {!isInstalled && (
              <button type="button" className={`${styles.secondaryBtn} ${styles.hideXs}`} onClick={triggerInstall}>
                <Icon name="download" size={14} />
                App
              </button>
            )}
            <button type="button" className={styles.secondaryBtn} onClick={load} disabled={loading}>
              {loading ? "Թարմ․…" : "Թարմացնել"}
            </button>
            <button type="button" className={styles.dangerBtn} onClick={logout}>Դուրս</button>
          </div>
        </header>

        <main id="main-content" className={styles.content}>
          {notice && (
            <div className={`${styles.toast} ${notice.isError ? styles.toastError : ""}`} role="status" aria-live="polite">
              <span>{notice.text}</span>
              <button type="button" className={styles.toastClose} onClick={() => setNotice(null)} aria-label="Փակել">×</button>
            </div>
          )}

          {activeTab === "overview" && (
            <>
              <section className={styles.kpiGrid} aria-label="Հիմնական ցուցանիշներ">
                <button type="button" className={styles.kpiCard} onClick={() => setActiveTab("apps")}>
                  <small>Կայքեր / App-եր</small>
                  <strong>{overview.apps.length}</strong>
                  <span className={styles.kpiHint}>{health ? `${health.healthy}/${health.total} հասանելի` : "Սեղմեք՝ ստուգելու"}</span>
                </button>
                <button type="button" className={styles.kpiCard} onClick={() => setActiveTab("users")}>
                  <small>Բոլոր օգտատերերը</small>
                  <strong>{totalUsers}</strong>
                  <span className={styles.kpiHint}>GEN {registeredUsers.genealogy.length} · HL {registeredUsers.haylingo.length} · Kino {registeredUsers.kinoarm.length}</span>
                </button>
                <button type="button" className={styles.kpiCard} onClick={() => setActiveTab("requests")}>
                  <small>Հայտեր և Մասն․</small>
                  <strong>{employerRequests.length + specialistApplications.length}</strong>
                  <span className={styles.kpiHint}>Գործ․ {employerRequests.length} · Մասն․ {specialistApplications.length}</span>
                </button>
                <button type="button" className={styles.kpiCard} onClick={() => setActiveTab("search")}>
                  <small>Search Cache Hit</small>
                  <strong>{overview.search.stats.cacheHitRate}%</strong>
                  <span className={styles.kpiHint}>{overview.search.stats.totalQueries} հարցում</span>
                </button>
              </section>

              <div className={styles.quickBar}>
                <button type="button" className={styles.primaryBtn} onClick={runHealthProbe} disabled={healthLoading}>
                  {healthLoading ? "Ստուգվում է…" : "Ստուգել բոլոր կայքերը"}
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={clearCache}>Մաքրել Search Cache</button>
                <button type="button" className={styles.secondaryBtn} onClick={() => triggerKino("sync")}>KinoArm Սինք</button>
                <button type="button" className={styles.secondaryBtn} onClick={exportSafeSnapshot}>Արտահանել JSON</button>
                <button type="button" className={styles.secondaryBtn} onClick={() => setActiveTab("notifications")}>Ուղարկել Push</button>
              </div>

              <div className={styles.cardGrid}>
                <article className={styles.card}>
                  <h2>Բազաներ և պահեստներ</h2>
                  <dl className={styles.details}>
                    <Field label="MySQL Bridge"><Badge ok={overview.database.mainDbConfigured} labelOk="Միացված" labelOff="Չկա" /></Field>
                    <Field label="Upstash Redis"><Badge ok={overview.database.redisConfigured} labelOk="Միացված" labelOff="L1 cache" /></Field>
                    <Field label="MongoDB (Legacy)"><Badge ok={overview.database.mongoConfigured} labelOk="Միացված" labelOff="Չկա" /></Field>
                    <Field label="KinoArm ռեժիմ">{overview.kino.mode}</Field>
                    <Field label="Push բաժանորդներ">{pushCount === null ? "—" : `${pushCount} (${pushSource || "db"})`}</Field>
                    <Field label="Audit գրառումներ">{auditLogs.length}</Field>
                  </dl>
                </article>

                <article className={styles.card}>
                  <h2>Անվտանգության վիճակ</h2>
                  <dl className={styles.details}>
                    <Field label="Admin մուտքանուն"><Badge ok={overview.security.adminUsernameSet} labelOk="Դրված է" labelOff="Ոչ պարտադիր" /></Field>
                    <Field label="Admin գաղտնաբառ"><Badge ok={overview.security.adminPasswordSet} labelOk="Դրված է" /></Field>
                    <Field label="Session գաղտնիք"><Badge ok={overview.security.adminSessionSecretSet} labelOk="Դրված է" /></Field>
                    <Field label="Admin 2FA (TOTP)">
                      <Badge ok={overview.security.admin2faEnabled} labelOk="Միացված" labelOff="Անջատված" />
                    </Field>
                    <Field label="Headers & CSP"><Badge ok={overview.security.cspActive} labelOk="Ակտիվ" /></Field>
                    <Field label="GEN noindex"><Badge ok={overview.security.genNoIndex} labelOk="Պաշտպանված" /></Field>
                    <Field label="PIN gate հեռացված"><Badge ok={overview.security.pinGateRemoved} labelOk="Այո" /></Field>
                  </dl>
                  {!overview.security.admin2faEnabled && (
                    <p style={{ marginTop: "0.85rem", fontSize: "0.75rem", color: "#fcd34d" }}>
                      2FA-ն միացնելու համար Cloudflare Secrets-ում ավելացրեք <code>ROYALARM_IT_ADMIN_TOTP_SECRET</code> (նույն Base32 բանալին, որն ավելացրել եք հեռախոսում)։
                    </p>
                  )}
                </article>
              </div>

              <article className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h2>Էկոհամակարգի բոլոր հավելվածները ({overview.apps.length})</h2>
                    <p>Մեկ սեղմումով բացեք կամ անցեք վերահսկման բաժին։</p>
                  </div>
                  <button type="button" className={styles.secondaryBtn} onClick={() => setActiveTab("apps")}>Կառավարել</button>
                </div>
                <div className={styles.cardGrid3}>
                  {overview.apps.map((app) => {
                    const h = healthByKey[HEALTH_KEY_MAP[app.key]];
                    return (
                      <div key={app.key} className={styles.appTile}>
                        <div className={styles.appTileHead}>
                          <div>
                            <div className={styles.appTileName}>{app.name}</div>
                            <a href={app.url} target="_blank" rel="noreferrer" className={styles.appTileHost}>
                              {app.url.replace("https://", "")} ↗
                            </a>
                          </div>
                          {h ? (
                            <Badge ok={h.ok} labelOk={`${h.status} · ${h.latencyMs}ms`} labelOff={h.status ? String(h.status) : "ERR"} />
                          ) : (
                            <span className={styles.badge}>{app.publicIndex ? "Public" : "Private"}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            </>
          )}

          {activeTab === "apps" && (
            <>
              <div className={styles.toolbar}>
                <div>
                  <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.82rem" }}>
                    Գրանցումների կառավարումն անմիջապես արգելափակում է նոր գրանցումները (GEN / HayLingo)։ Maintenance և հայտարարությունը պահպանվում են <code>app_settings</code>-ում (<code>/api/ecosystem-status</code>)։
                  </p>
                </div>
                <div className={styles.rowActions}>
                  <button type="button" className={styles.secondaryBtn} onClick={runHealthProbe} disabled={healthLoading}>
                    {healthLoading ? "Ստուգվում է…" : "Live ստուգում"}
                  </button>
                  <button type="button" className={styles.primaryBtn} onClick={saveControls} disabled={controlsSaving || !controls}>
                    {controlsSaving ? "Պահվում է…" : "Պահպանել փոփոխությունները"}
                  </button>
                </div>
              </div>

              {!controlsPersisted && (
                <div className={`${styles.toast} ${styles.toastError}`}>
                  MySQL bridge-ը դեռ չի կարող պահել փոփոխությունները այս միջավայրում (MAIN_DB_API_URL / MAIN_DB_API_TOKEN)։
                </div>
              )}

              {controls && (
                <div className={styles.cardGrid}>
                  <article className={styles.card}>
                    <h2>Նոր գրանցումների կառավարում</h2>
                    <div className={styles.switchRow}>
                      <div>
                        <strong>RoyalArm GEN գրանցումներ</strong>
                        <div style={{ color: "#94a3b8", fontSize: "0.73rem" }}>gen.royalarm.uk · /api/gen/auth/register</div>
                      </div>
                      <Switch
                        checked={controls.registrations.genealogy}
                        tone="ok"
                        label="GEN registrations"
                        onChange={(v) => setControls((c) => ({ ...c, registrations: { ...c.registrations, genealogy: v } }))}
                      />
                    </div>
                    <div className={styles.switchRow}>
                      <div>
                        <strong>HayLingo գրանցումներ</strong>
                        <div style={{ color: "#94a3b8", fontSize: "0.73rem" }}>armeng.royalarm.uk · /api/armeng/auth/register</div>
                      </div>
                      <Switch
                        checked={controls.registrations.haylingo}
                        tone="ok"
                        label="HayLingo registrations"
                        onChange={(v) => setControls((c) => ({ ...c, registrations: { ...c.registrations, haylingo: v } }))}
                      />
                    </div>
                  </article>

                  <article className={styles.card}>
                    <h2>Ընդհանուր հայտարարություն</h2>
                    <div className={styles.switchRow}>
                      <span>Ակտիվացնել հայտարարությունը</span>
                      <Switch
                        checked={controls.announcement.enabled}
                        tone="ok"
                        label="Enable announcement"
                        onChange={(v) => setControls((c) => ({ ...c, announcement: { ...c.announcement, enabled: v } }))}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label htmlFor="ann-level">Մակարդակ</label>
                      <select
                        id="ann-level"
                        className={styles.selectInput}
                        value={controls.announcement.level}
                        onChange={(e) => setControls((c) => ({ ...c, announcement: { ...c.announcement, level: e.target.value } }))}
                      >
                        <option value="info">Տեղեկատվական (Info)</option>
                        <option value="warning">Զգուշացում (Warning)</option>
                      </select>
                    </div>
                    <div className={styles.formField}>
                      <label htmlFor="ann-text">Տեքստ</label>
                      <input
                        id="ann-text"
                        className={styles.textInput}
                        maxLength={320}
                        placeholder="Օր․՝ Պլանային սպասարկում 23:00–23:15…"
                        value={controls.announcement.text}
                        onChange={(e) => setControls((c) => ({ ...c, announcement: { ...c.announcement, text: e.target.value } }))}
                      />
                    </div>
                  </article>
                </div>
              )}

              <div className={styles.cardGrid3}>
                {overview.apps.map((app) => {
                  const h = healthByKey[HEALTH_KEY_MAP[app.key]];
                  const st = controls?.apps?.[app.key] || { maintenance: false, note: "" };
                  return (
                    <article key={app.key} className={styles.appTile}>
                      <div className={styles.appTileHead}>
                        <div>
                          <div className={styles.appTileName}>{app.name}</div>
                          <a href={app.url} target="_blank" rel="noreferrer" className={styles.appTileHost}>
                            {app.url.replace("https://", "")} ↗
                          </a>
                        </div>
                        {h ? (
                          <Badge ok={h.ok} labelOk={`${h.status} · ${h.latencyMs}ms`} labelOff={h.status ? String(h.status) : "ERR"} />
                        ) : (
                          <span className={styles.badge}>{app.publicIndex ? "Public" : "Private"}</span>
                        )}
                      </div>
                      <div className={styles.switchRow} style={{ padding: "0.25rem 0", borderBottom: 0 }}>
                        <span style={{ fontSize: "0.78rem", color: st.maintenance ? "#fda4af" : "#cbd5e1" }}>
                          {st.maintenance ? "Սպասարկման ռեժիմ (ON)" : "Աշխատանքային ռեժիմ"}
                        </span>
                        <Switch
                          checked={st.maintenance}
                          label={`${app.name} maintenance`}
                          onChange={(v) =>
                            setControls((c) =>
                              c ? { ...c, apps: { ...c.apps, [app.key]: { ...st, maintenance: v } } } : c,
                            )
                          }
                        />
                      </div>
                      <input
                        className={styles.textInput}
                        maxLength={240}
                        placeholder="Կարգավիճակի նշում (ըստ ցանկության)…"
                        value={st.note}
                        onChange={(e) =>
                          setControls((c) =>
                            c ? { ...c, apps: { ...c.apps, [app.key]: { ...st, note: e.target.value } } } : c,
                          )
                        }
                      />
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === "users" && (
            <>
              <div className={styles.toolbar}>
                <div className={styles.filterPills}>
                  {[
                    { id: "all", label: `Բոլորը (${totalUsers})` },
                    { id: "genealogy", label: `GEN (${registeredUsers.genealogy.length})` },
                    { id: "haylingo", label: `HayLingo (${registeredUsers.haylingo.length})` },
                    { id: "kinoarm", label: `KinoArm (${registeredUsers.kinoarm.length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`${styles.pillBtn} ${userFilter === f.id ? styles.pillBtnActive : ""}`}
                      onClick={() => setUserFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  className={styles.textInput}
                  style={{ maxWidth: 300 }}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Փնտրել email, username, անուն…"
                />
              </div>

              {usersError && <div className={`${styles.toast} ${styles.toastError}`}>{usersError}</div>}

              {dbStats && Object.keys(dbStats).length > 0 && (
                <article className={styles.card}>
                  <h2>Բազայի բոլոր աղյուսակները</h2>
                  <dl className={styles.details} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
                    {Object.entries(dbStats).map(([k, v]) => (
                      <Field key={k} label={k}>{v === null ? "—" : v}</Field>
                    ))}
                  </dl>
                </article>
              )}

              <p style={{ margin: 0, color: "#64748b", fontSize: "0.75rem" }}>
                Գաղտնաբառերը, hash-երը և անձնական տոհմածառի պարունակությունը երբեք չեն փոխանցվում և չեն ցուցադրվում ադմին պանելում։
              </p>

              {(userFilter === "all" || userFilter === "genealogy") && (
                <article className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>RoyalArm GEN ({filteredGen.length})</h2>
                    <span className={styles.badge}>genealogy_users</span>
                  </div>
                  {filteredGen.map((u) => {
                    const isDis = Number(u.disabled) === 1;
                    return (
                      <div key={`gen-${u.id}`} className={styles.listRow}>
                        <div className={styles.listMeta}>
                          <strong>{u.username} · {u.email}</strong>
                          <span>
                            {u.full_name || "—"} · ծառ՝ {Number(u.has_data) ? "կա" : "չկա"} · վերջին մուտք՝ {formatDate(Number(u.last_login_at))} · {isDis ? "Արգելափակված" : "Ակտիվ"}
                          </span>
                        </div>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={isDis ? styles.successBtn : styles.secondaryBtn}
                            disabled={busyKey === `gen-${u.id}`}
                            onClick={() => toggleGenUser(u.id, !isDis)}
                          >
                            {isDis ? "Ակտիվացնել" : "Արգելափակել"}
                          </button>
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            disabled={busyKey === `del-genealogy-${u.id}`}
                            onClick={() => askDeleteUser("genealogy", u)}
                          >
                            Ջնջել
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {!filteredGen.length && <div className={styles.emptyState}>GEN օգտատերեր չեն գտնվել։</div>}
                </article>
              )}

              {(userFilter === "all" || userFilter === "haylingo") && (
                <article className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>HayLingo ({filteredHay.length})</h2>
                    <span className={styles.badge}>haylingo_users</span>
                  </div>
                  {filteredHay.map((u) => (
                    <div key={`hl-${u.id}`} className={styles.listRow}>
                      <div className={styles.listMeta}>
                        <strong>{u.email}</strong>
                        <span>
                          ID #{u.id} · առաջընթաց՝ {Number(u.has_data) ? "կա" : "չկա"} · վերջին մուտք՝ {formatDate(Number(u.last_login_at))}
                        </span>
                      </div>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          disabled={busyKey === `del-haylingo-${u.id}`}
                          onClick={() => askDeleteUser("haylingo", u)}
                        >
                          Ջնջել
                        </button>
                      </div>
                    </div>
                  ))}
                  {!filteredHay.length && <div className={styles.emptyState}>HayLingo օգտատերեր չեն գտնվել։</div>}
                </article>
              )}

              {(userFilter === "all" || userFilter === "kinoarm") && (
                <article className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>KinoArm ({filteredKino.length})</h2>
                    <span className={styles.badge}>{kinoUsersMode}</span>
                  </div>
                  {filteredKino.map((u) => (
                    <div key={`k-${u.id}`} className={styles.listRow}>
                      <div className={styles.listMeta}>
                        <strong>{u.display_name || u.username} · {u.email}</strong>
                        <span>@{u.username} · դեր՝ {u.role} · լեզու՝ {u.preferred_lang} · {formatDate(u.created_at)}</span>
                      </div>
                      <div className={styles.rowActions}>
                        {u.role !== "admin" && (
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            disabled={busyKey === `del-kinoarm-${u.id}`}
                            onClick={() => askDeleteUser("kinoarm", u)}
                          >
                            Ջնջել
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!filteredKino.length && (
                    <div className={styles.emptyState}>
                      {kinoUsersMode === "sqlite"
                        ? "KinoArm օգտատերեր դեռ չկան։"
                        : "KinoArm-ը ստատիկ կատալոգային ռեժիմում է (գրելի SQLite բազա չկա)։"}
                    </div>
                  )}
                </article>
              )}
            </>
          )}

          {activeTab === "requests" && (
            <>
              {dbError && <div className={`${styles.toast} ${styles.toastError}`}>{dbError}</div>}
              <article className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>Գործատուների հայտեր ({employerRequests.length})</h2>
                  <span className={styles.badge}>service_requests</span>
                </div>
                {!employerRequests.length && <div className={styles.emptyState}>Գործատուների հայտեր չկան։</div>}
                <div className={styles.cardGrid}>
                  {employerRequests.map((item) => {
                    const stMeta = REQUEST_STATUS_META[item.status] || REQUEST_STATUS_META.new;
                    return (
                      <div key={item.id} className={styles.appTile}>
                        <div className={styles.appTileHead}>
                          <div>
                            <div className={styles.appTileName}>{item.name}</div>
                            <span style={{ color: "#64748b", fontSize: "0.7rem" }}>{formatDate(item.createdAt)}</span>
                          </div>
                          <span className={`${styles.badge} ${stMeta.cls}`}>{stMeta.label}</span>
                        </div>
                        <dl className={styles.details}>
                          <Field label="Հեռախոս"><a href={`tel:${item.phone}`}>{item.phone}</a></Field>
                          <Field label="Էլ․ փոստ">{item.email ? <a href={`mailto:${item.email}`}>{item.email}</a> : null}</Field>
                          <Field label="Քաղաք">{item.location}</Field>
                          <Field label="Ծառայություն">{item.service}</Field>
                          <Field label="Նկարագրություն" wide><span className={styles.multiline}>{item.details}</span></Field>
                        </dl>
                        <div className={styles.statusBar}>
                          {Object.entries(REQUEST_STATUS_META).map(([key, meta]) => (
                            <button
                              key={key}
                              type="button"
                              className={item.status === key ? styles.primaryBtn : styles.secondaryBtn}
                              style={{ minHeight: "2.1rem", padding: "0.35rem 0.65rem", fontSize: "0.7rem" }}
                              disabled={busyKey === `req-${item.id}` || item.status === key}
                              onClick={() => updateRequestStatus(item.id, key)}
                            >
                              {meta.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            style={{ minHeight: "2.1rem", padding: "0.35rem 0.65rem", fontSize: "0.7rem", marginLeft: "auto" }}
                            disabled={busyKey === `req-del-${item.id}`}
                            onClick={() => askDeleteRequest(item)}
                          >
                            Ջնջել
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>

              <article className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>ՏՏ մասնագետների դիմումներ ({specialistApplications.length})</h2>
                  <span className={styles.badge}>specialist_applications</span>
                </div>
                {!specialistApplications.length && <div className={styles.emptyState}>Մասնագետների դիմումներ չկան։</div>}
                <div className={styles.cardGrid}>
                  {specialistApplications.map((item) => {
                    const st = item.status === "approved" || item.status === "rejected" ? item.status : "pending";
                    return (
                      <div key={item.id} className={styles.appTile}>
                        <div className={styles.appTileHead}>
                          <div>
                            <div className={styles.appTileName}>{item.name}</div>
                            <span style={{ color: "#64748b", fontSize: "0.7rem" }}>{formatDate(item.createdAt)}</span>
                          </div>
                          <Badge
                            ok={st === "approved"}
                            tone={st === "pending" ? "warn" : undefined}
                            labelOk="Հաստատված"
                            labelOff={st === "pending" ? "Սպասում է" : "Մերժված"}
                          />
                        </div>
                        <dl className={styles.details}>
                          <Field label="Հեռախոս"><a href={`tel:${item.phone}`}>{item.phone}</a></Field>
                          <Field label="Մասնագիտացում">{item.specialty}</Field>
                          <Field label="Փորձ">{item.experience}</Field>
                          <Field label="Քաղաք">{item.location}</Field>
                          <Field label="Հմտություններ" wide><span className={styles.multiline}>{item.skills}</span></Field>
                          <Field label="Պորտֆոլիո" wide>
                            {item.portfolio ? <a href={item.portfolio} target="_blank" rel="noreferrer">Բացել հղումը ↗</a> : null}
                          </Field>
                        </dl>
                        <div className={styles.statusBar}>
                          <button type="button" className={styles.successBtn} disabled={busyKey === `spec-${item.id}` || st === "approved"} onClick={() => updateSpecialistStatus(item.id, "approved")}>
                            Հաստատել
                          </button>
                          <button type="button" className={styles.dangerBtn} disabled={busyKey === `spec-${item.id}` || st === "rejected"} onClick={() => updateSpecialistStatus(item.id, "rejected")}>
                            Մերժել
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            </>
          )}

          {activeTab === "notifications" && (
            <div className={styles.cardGrid}>
              <article className={styles.card}>
                <h2>Ուղարկել Web Push ծանուցում</h2>
                <p>Ուղարկվում է բոլոր տեղադրված PWA / բրաուզերային բաժանորդներին (միայն royalarm.uk հղումներ)։</p>
                <form onSubmit={sendPushBroadcast}>
                  <div className={styles.formField}>
                    <label htmlFor="push-title">Վերնագիր</label>
                    <input id="push-title" className={styles.textInput} maxLength={80} value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} placeholder="RoyalArm Թարմացում" required />
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="push-body">Հաղորդագրություն</label>
                    <textarea id="push-body" className={styles.textArea} maxLength={240} value={pushBody} onChange={(e) => setPushBody(e.target.value)} placeholder="Ավելացվել են նոր գործառույթներ…" required />
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="push-url">Բացվող հավելված</label>
                    <select id="push-url" className={styles.selectInput} value={pushUrl} onChange={(e) => setPushUrl(e.target.value)}>
                      {PUSH_TARGETS.map((t) => (
                        <option key={t.url} value={t.url}>{t.label} ({t.url.replace("https://", "")})</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className={styles.primaryBtn} style={{ marginTop: "1rem" }} disabled={pushSending}>
                    {pushSending ? "Ուղարկվում է…" : "Ուղարկել բոլոր բաժանորդներին"}
                  </button>
                </form>
              </article>

              <article className={styles.card}>
                <h2>Բաժանորդագրության կարգավիճակ</h2>
                <dl className={styles.details}>
                  <Field label="Ակտիվ բաժանորդներ">{pushCount === null ? "—" : pushCount}</Field>
                  <Field label="Պահեստ">{pushSource || "—"}</Field>
                </dl>
              </article>
            </div>
          )}

          {activeTab === "monitor" && (
            <>
              <div className={styles.toolbar}>
                <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.82rem" }}>
                  {health ? `${health.healthy}/${health.total} հասանելի · ${formatDate(health.checkedAt)}` : "Ստուգեք բոլոր 11 հասցեները մեկ սեղմումով։"}
                </p>
                <button type="button" className={styles.primaryBtn} onClick={runHealthProbe} disabled={healthLoading}>
                  {healthLoading ? "Ստուգվում է…" : "Ստուգել բոլորը հիմա"}
                </button>
              </div>
              <div className={styles.cardGrid}>
                <article className={styles.card}>
                  <h2>Կայքեր և ծառայություններ</h2>
                  {health ? health.results.map((r) => (
                    <div key={r.key} className={styles.listRow}>
                      <div className={styles.listMeta}>
                        <strong>{r.label}</strong>
                        <span>{r.url.replace("https://", "")}</span>
                      </div>
                      <Badge ok={r.ok} labelOk={`${r.status} · ${r.latencyMs}ms`} labelOff={r.status ? String(r.status) : "ERR"} />
                    </div>
                  )) : <div className={styles.emptyState}>Սեղմեք «Ստուգել բոլորը հիմա»։</div>}
                </article>

                <article className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Admin Audit Log ({filteredLogs.length})</h2>
                    <input
                      type="search"
                      className={styles.textInput}
                      style={{ maxWidth: 180, padding: "0.45rem 0.7rem", fontSize: "0.75rem" }}
                      value={auditFilter}
                      onChange={(e) => setAuditFilter(e.target.value)}
                      placeholder="Զտել…"
                    />
                  </div>
                  {filteredLogs.slice(0, 40).map((log) => (
                    <div key={log.id} className={styles.listRow}>
                      <div className={styles.listMeta}>
                        <strong>{log.action}{log.target ? ` · ${log.target}` : ""}</strong>
                        <span>{formatDate(log.created_at)} · {log.details}{log.ip ? ` · ${log.ip}` : ""}</span>
                      </div>
                    </div>
                  ))}
                  {!filteredLogs.length && <div className={styles.emptyState}>Գրանցված գործողություններ դեռ չկան։</div>}
                </article>
              </div>
            </>
          )}

          {activeTab === "search" && (
            <>
              <div className={styles.toolbar}>
                <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.82rem" }}>Անձնական որոնման պատմությունը չի պահվում։</p>
                <button type="button" className={styles.secondaryBtn} onClick={clearCache}>
                  Մաքրել Cache ({overview.search.stats.cacheEntries})
                </button>
              </div>
              <div className={styles.cardGrid3}>
                <article className={styles.card}>
                  <h2>Արագություն և Cache</h2>
                  <dl className={styles.details}>
                    <Field label="Հարցումներ">{overview.search.stats.totalQueries}</Field>
                    <Field label="Cache hit rate">{overview.search.stats.cacheHitRate}%</Field>
                    <Field label="Search p50">{overview.search.stats.p50Ms ?? "—"} ms</Field>
                    <Field label="Search p95">{overview.search.stats.p95Ms ?? "—"} ms</Field>
                    <Field label="Suggest p50">{overview.search.stats.suggestP50Ms ?? "—"} ms</Field>
                    <Field label="Suggest p95">{overview.search.stats.suggestP95Ms ?? "—"} ms</Field>
                  </dl>
                </article>
                <article className={styles.card}>
                  <h2>AI Մատակարարներ</h2>
                  {overview.search.aiProviders.map((p) => (
                    <div key={p.id} className={styles.listRow}>
                      <div className={styles.listMeta}><strong>{p.id}</strong><span>{p.model}</span></div>
                      <Badge ok={p.configured} labelOk="Միացված" labelOff={p.envKey} />
                    </div>
                  ))}
                </article>
                <article className={styles.card}>
                  <h2>Որոնման աղբյուրներ</h2>
                  {overview.search.providers.map((p) => (
                    <div key={p.name} className={styles.listRow}>
                      <div className={styles.listMeta}><strong>{p.name}</strong></div>
                      <Badge ok={p.configured} labelOk={p.tier === "free" ? "Անվճար" : "Միացված"} labelOff={p.envKey} />
                    </div>
                  ))}
                </article>
              </div>
            </>
          )}

          {activeTab === "kino" && (
            <>
              <div className={styles.toolbar}>
                <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.82rem" }}>6ժ discovery · 24ժ health/refresh · 7օր hygiene</p>
                <div className={styles.rowActions}>
                  <button type="button" className={styles.primaryBtn} onClick={() => triggerKino("sync")}>Սինք հիմա</button>
                  <button type="button" className={styles.secondaryBtn} onClick={() => triggerKino("health")}>Ստուգել հղումները</button>
                  <button type="button" className={styles.secondaryBtn} onClick={() => triggerKino("hygiene")}>Hygiene</button>
                </div>
              </div>
              <div className={styles.cardGrid}>
                <article className={styles.card}>
                  <h2>Կատալոգ ({overview.kino.mode})</h2>
                  <dl className={styles.details}>
                    <Field label="Ֆիլմեր">{overview.kino.movies}</Field>
                    <Field label="Սերիալներ">{overview.kino.series}</Field>
                    <Field label="Ակտիվ աղբյուրներ">{overview.kino.activeSources}</Field>
                    <Field label="Կոտրված հղումներ">{overview.kino.brokenLinks}</Field>
                    <Field label="TMDB API"><Badge ok={overview.kino.tmdbConfigured} labelOk="Միացված" labelOff="TMDB_API_KEY" /></Field>
                    <Field label="OMDb API"><Badge ok={overview.kino.omdbConfigured} labelOk="Միացված" labelOff="OMDB_API_KEY" /></Field>
                  </dl>
                </article>
                <article className={styles.card}>
                  <h2>Վերջին սինքերը</h2>
                  {overview.kino.lastJobs.length ? overview.kino.lastJobs.map((j) => (
                    <div key={j.id} className={styles.listRow}>
                      <div className={styles.listMeta}>
                        <strong>#{j.id} {j.provider_slug} · {j.job_type}</strong>
                        <span>{j.status} (+{j.items_imported} / ~{j.items_updated})</span>
                      </div>
                    </div>
                  )) : <div className={styles.emptyState}>Ստատիկ կատալոգային ռեժիմ կամ դեռ սինք չի գրանցվել։</div>}
                </article>
              </div>
            </>
          )}
        </main>
      </div>

      <nav className={styles.bottomNav} aria-label="Արագ նավիգացիա">
        {MOBILE_NAV_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id);
          return (
            <button
              key={id}
              type="button"
              className={`${styles.bottomNavBtn} ${activeTab === id ? styles.bottomNavBtnActive : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {confirmState && (
        <div className={styles.modalBackdrop} onClick={() => setConfirmState(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>{confirmState.title}</h3>
            <p>{confirmState.body}</p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmState(null)}>Չեղարկել</button>
              <button type="button" className={styles.dangerBtn} onClick={confirmState.onConfirm}>Հաստատել</button>
            </div>
          </div>
        </div>
      )}

      {installHintOpen && (
        <div className={styles.modalBackdrop} onClick={() => setInstallHintOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>Տեղադրել RoyalArm Control App</h3>
            <p>
              <strong>Android (Chrome):</strong> ⋮ → «Տեղադրել հավելվածը»։<br />
              <strong>iPhone (Safari):</strong> Share → «Add to Home Screen»։<br />
              <strong>Windows (Chrome / Edge):</strong> հասցեի տողի աջ անկյունում՝ «Install App»։
            </p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.primaryBtn} onClick={() => setInstallHintOpen(false)}>Փակել</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
