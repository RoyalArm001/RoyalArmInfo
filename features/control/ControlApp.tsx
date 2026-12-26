"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Film,
  GitBranch,
  Globe,
  HardDrive,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  Shield,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import styles from "../../app/admin/admin.module.css";
import { AppDetailView } from "./components/AppDetailView";
import { BarSeriesChart, LatencyLineChart } from "./components/Charts";
import { ClaudeAiPanel } from "./components/ClaudeAiPanel";
import { CommandPalette, type PaletteAction } from "./components/CommandPalette";
import { DataTable, type ColumnDef } from "./components/DataTable";
import { HayLingoAdminPanel } from "./components/HayLingoAdminPanel";
import { ALL_NAV_ITEMS, SIDEBAR_GROUPS, UI_TEXT, type ControlLang } from "./i18n";

function fmtDate(val: unknown): string {
  if (!val) return "—";
  try {
    const d = typeof val === "number" ? new Date(val) : new Date(String(val));
    if (Number.isNaN(d.getTime())) return String(val);
    return new Intl.DateTimeFormat("hy-AM", { dateStyle: "short", timeStyle: "short" }).format(d);
  } catch {
    return String(val);
  }
}

function fmtBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "Unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1_073_741_824) return `${(bytes / 1_048_576).toFixed(2)} MB`;
  return `${(bytes / 1_073_741_824).toFixed(2)} GB`;
}

function groupIcon(groupId: string) {
  switch (groupId) {
    case "overview": return <LayoutDashboard size={14} />;
    case "applications": return <Globe size={14} />;
    case "users": return <Users size={14} />;
    case "infrastructure": return <Server size={14} />;
    case "security": return <Shield size={14} />;
    case "communication": return <Bell size={14} />;
    case "content": return <Film size={14} />;
    default: return <Settings size={14} />;
  }
}

export default function ControlApp() {
  const [lang, setLang] = useState<ControlLang>("hy");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fullscreenMonitor, setFullscreenMonitor] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Auth state (2-step: credentials -> TOTP)
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totp, setTotp] = useState("");
  const [authStep, setAuthStep] = useState<"credentials" | "totp">("credentials");
  const [challengeToken, setChallengeToken] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Navigation & range
  const [section, setSection] = useState("dashboard");
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<"24h" | "7d" | "30d" | "custom">("24h");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Real backend state
  const [dashboard, setDashboard] = useState<any>(null);
  const [healthSnapshot, setHealthSnapshot] = useState<any>(null);
  const [usersResp, setUsersResp] = useState<any>(null);
  const [sessionsResp, setSessionsResp] = useState<any>(null);
  const [securityResp, setSecurityResp] = useState<any>(null);
  const [databasesResp, setDatabasesResp] = useState<any>(null);
  const [serversResp, setServersResp] = useState<any>(null);
  const [notificationsResp, setNotificationsResp] = useState<any>(null);
  const [backupsResp, setBackupsResp] = useState<any>(null);
  const [auditResp, setAuditResp] = useState<any>(null);
  const [settingsResp, setSettingsResp] = useState<any>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<any>(null);
  const [sseConnected, setSseConnected] = useState(false);

  const [loading, setLoading] = useState(false);
  const [probing, setProbing] = useState(false);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ title: string; body: string; onConfirm: () => Promise<void> } | null>(null);
  const [secretReveal, setSecretReveal] = useState<{ title: string; value: string } | null>(null);

  // Add custom app modal
  const [addAppOpen, setAddAppOpen] = useState(false);
  const [newApp, setNewApp] = useState({ id: "", name: "", url: "https://", category: "web", repo: "" });

  // Create API key form
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyRole, setNewKeyRole] = useState("operator");
  const [newKeyDays, setNewKeyDays] = useState("90");

  // Identity link form
  const [linkForm, setLinkForm] = useState({ canonicalName: "", primaryEmail: "", sourceApp: "genealogy", sourceUserId: "", notes: "" });

  // Push broadcast form
  const [pushForm, setPushForm] = useState({ title: "", body: "", url: "https://it.royalarm.uk/" });

  // Announcement form
  const [annForm, setAnnForm] = useState({ enabled: false, level: "info", text: "" });

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const t = UI_TEXT[lang];
  const authenticated = dashboard !== null;

  const notify = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
  }, []);

  // Init prefs, keyboard shortcut Ctrl+K, PWA SW
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTheme = window.localStorage.getItem("royalarm_control_theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    const savedLang = window.localStorage.getItem("royalarm_control_lang");
    if (savedLang === "hy" || savedLang === "en" || savedLang === "ru") setLang(savedLang);

    const sp = new URLSearchParams(window.location.search);
    const tabParam = sp.get("tab");
    if (tabParam) {
      if (tabParam === "apps") setSection("apps-all");
      else if (tabParam === "users") setSection("users-all");
      else if (tabParam === "monitor") setSection("health");
      else if (tabParam === "requests") setSection("requests");
      else if (ALL_NAV_ITEMS.some((n) => n.id === tabParam)) setSection(tabParam);
    }

    setIsInstalled(window.matchMedia?.("(display-mode: standalone)").matches || Boolean((window.navigator as any).standalone));
    const onBip = (e: any) => { e.preventDefault(); setInstallPrompt(e); };
    const onAppInstalled = () => { setIsInstalled(true); setInstallPrompt(null); };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("keydown", onKeyDown);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const rangeQuery = useMemo(() => {
    if (timeRange === "custom" && customFrom && customTo) {
      return `range=custom&from=${encodeURIComponent(customFrom)}&to=${encodeURIComponent(customTo)}`;
    }
    return `range=${timeRange}`;
  }, [timeRange, customFrom, customTo]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/dashboard?${rangeQuery}`, { cache: "no-store" });
      if (res.status === 401) {
        setDashboard(null);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error || "Failed to load dashboard", true);
        return;
      }
      setDashboard(data);
    } catch {
      notify("Control API unreachable", true);
    } finally {
      setLoading(false);
    }
  }, [rangeQuery, notify]);

  const loadSectionData = useCallback(async (sec: string) => {
    if (!authenticated) return;
    const fetchJson = (url: string) => fetch(url, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (["users-all", "blocked-users", "reg-analytics", "content-gen", "content-haylingo"].includes(sec)) {
      const d = await fetchJson("/api/v1/users?pageSize=100");
      if (d?.ok) setUsersResp(d);
    }
    if (["sessions", "access-control"].includes(sec)) {
      const d = await fetchJson("/api/v1/sessions");
      if (d?.ok) setSessionsResp(d);
    }
    if (["sec-dashboard", "sec-auth", "firewall", "rate-limits", "suspicious", "api-keys", "roles", "access-control"].includes(sec)) {
      const d = await fetchJson("/api/v1/security");
      if (d?.ok) setSecurityResp(d);
    }
    if (["databases", "storage", "redis-cache"].includes(sec)) {
      const d = await fetchJson("/api/v1/databases");
      if (d?.ok) setDatabasesResp(d);
    }
    if (["servers", "jobs", "network"].includes(sec)) {
      const d = await fetchJson("/api/v1/servers");
      if (d?.ok) setServersResp(d);
    }
    if (["push", "email", "requests", "tickets", "announcements"].includes(sec)) {
      const d = await fetchJson("/api/v1/notifications");
      if (d?.ok) {
        setNotificationsResp(d);
        if (d.announcement) setAnnForm(d.announcement);
      }
    }
    if (sec === "backups") {
      const d = await fetchJson("/api/v1/backups");
      if (d?.ok) setBackupsResp(d);
    }
    if (["audit-logs", "sys-logs", "activity"].includes(sec)) {
      const d = await fetchJson("/api/v1/audit?limit=150");
      if (d?.ok) setAuditResp(d);
    }
    if (["github", "deployments", "sys-settings", "updates", "admin-settings", "domains", "maintenance"].includes(sec)) {
      const d = await fetchJson("/api/v1/settings");
      if (d?.ok) {
        setSettingsResp(d);
        if (d.controls?.announcement) setAnnForm(d.controls.announcement);
      }
    }
  }, [authenticated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (authenticated) loadSectionData(section);
  }, [authenticated, section, loadSectionData]);

  // Real SSE live telemetry stream when authenticated
  useEffect(() => {
    if (!authenticated || typeof window === "undefined" || !("EventSource" in window)) return;
    const es = new EventSource("/api/v1/stream");
    es.onopen = () => setSseConnected(true);
    es.addEventListener("telemetry", (ev: MessageEvent) => {
      try {
        setLiveTelemetry(JSON.parse(ev.data));
        setSseConnected(true);
      } catch {}
    });
    es.onerror = () => setSseConnected(false);
    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [authenticated]);

  const probeAll = useCallback(async () => {
    setProbing(true);
    try {
      const res = await fetch("/api/v1/apps/all/health", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.ok) {
        setHealthSnapshot(data);
        notify(`Health check complete: ${data.online}/${data.total} online`);
        loadDashboard();
      } else {
        notify(data.error || "Probe failed", true);
      }
    } finally {
      setProbing(false);
    }
  }, [loadDashboard, notify]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setToast(null);
    try {
      const payload = authStep === "totp" ? { challengeToken, totp } : { username, password };
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.resetToPassword) {
          setAuthStep("credentials");
          setChallengeToken("");
          setTotp("");
        }
        notify(data.error || "Authentication failed", true);
        return;
      }
      if (data.step === "totp" && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setPassword("");
        setTotp("");
        setAuthStep("totp");
        return;
      }
      setUsername("");
      setPassword("");
      setTotp("");
      setChallengeToken("");
      setAuthStep("credentials");
      await loadDashboard();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setDashboard(null);
    setSelectedAppId(null);
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (typeof window !== "undefined") window.localStorage.setItem("royalarm_control_theme", next);
  };

  const switchLang = (l: ControlLang) => {
    setLang(l);
    if (typeof window !== "undefined") window.localStorage.setItem("royalarm_control_lang", l);
  };

  const openConfirm = (title: string, body: string, fn: () => Promise<void>) => {
    setConfirmModal({ title, body, onConfirm: fn });
  };

  const openAppDetail = (appId: string) => {
    setSelectedAppId(appId);
    setSection("apps-manage");
    setMobileMenuOpen(false);
  };

  const createCustomApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/apps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newApp),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || "Failed to register application", true);
      return;
    }
    setAddAppOpen(false);
    setNewApp({ id: "", name: "", url: "https://", category: "web", repo: "" });
    notify(`Application "${data.id}" added to registry`);
    loadDashboard();
  };

  const createApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_api_key",
        name: newKeyName,
        role: newKeyRole,
        expiresInDays: Number(newKeyDays) || 90,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || "Failed to create API key", true);
      return;
    }
    setNewKeyName("");
    setSecretReveal({ title: `API Key: ${data.name} (copy now — never shown again)`, value: data.apiKey });
    loadSectionData("api-keys");
  };

  const runDbMigration = async () => {
    const res = await fetch("/api/v1/databases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "migrate_control_v2" }),
    });
    const data = await res.json().catch(() => ({}));
    notify(res.ok ? `Migrated ${data.migrated} Control v2 tables successfully` : data.error || "Migration failed", !res.ok);
    if (res.ok) {
      loadDashboard();
      loadSectionData("databases");
    }
  };

  const createBackupSnapshot = async () => {
    const res = await fetch("/api/v1/backups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: `RoyalArm Snapshot ${new Date().toISOString().slice(0, 16)}` }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || "Snapshot failed", true);
      return;
    }
    const blob = new Blob([JSON.stringify(data.snapshot, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `royalarm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    notify(`Safe snapshot created (${fmtBytes(data.sizeBytes)})`);
    loadSectionData("backups");
  };

  const paletteActions: PaletteAction[] = useMemo(() => {
    const navActs: PaletteAction[] = ALL_NAV_ITEMS.map((item) => ({
      id: `nav-${item.id}`,
      label: item.label[lang],
      group: item.group.toUpperCase(),
      run: () => {
        setSelectedAppId(null);
        setSection(item.id);
      },
    }));
    const appActs: PaletteAction[] = (dashboard?.apps || []).map((a: any) => ({
      id: `app-${a.id}`,
      label: a.name,
      group: "APP",
      hint: a.domain,
      run: () => openAppDetail(a.id),
    }));
    const quickActs: PaletteAction[] = [
      { id: "act-probe", label: t.probeAll, group: "ACTION", run: () => probeAll() },
      { id: "act-theme", label: theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme", group: "ACTION", run: toggleTheme },
      { id: "act-fs", label: fullscreenMonitor ? t.exitFullscreen : t.fullscreen, group: "ACTION", run: () => setFullscreenMonitor((v) => !v) },
      { id: "act-backup", label: "Create Ecosystem Snapshot", group: "ACTION", run: createBackupSnapshot },
    ];
    return [...quickActs, ...appActs, ...navActs];
  }, [lang, dashboard?.apps, t, theme, fullscreenMonitor, probeAll]);

  // Registration timeline buckets (real timestamps only) — declared before early return (Rules of Hooks).
  const regBuckets = useMemo(() => {
    const stamps: number[] = dashboard?.charts?.registrationsSeries || [];
    const map = new Map<string, number>();
    for (const ts of stamps) {
      const day = new Date(ts).toISOString().slice(5, 10);
      map.set(day, (map.get(day) || 0) + 1);
    }
    return Array.from(map.entries()).slice(-14).map(([label, value]) => ({ label, value }));
  }, [dashboard?.charts?.registrationsSeries]);

  // ---------- LOGIN SCREEN ----------
  if (!authenticated) {
    const hosts = [
      "www.royalarm.uk", "ai.royalarm.uk", "shop.royalarm.uk", "it.royalarm.uk",
      "armeng.royalarm.uk", "kinoarm.royalarm.uk", "film.royalarm.uk", "gen.royalarm.uk",
      "immich.royalarm.uk", "smartcloud.royalarm.uk", "db.royalarm.uk",
    ];
    return (
      <div className={styles.themeRoot} data-control-theme={theme} data-admin-page>
        <div className={styles.loginTopControls}>
          <div className={styles.langGroup}>
            {(["hy", "en", "ru"] as const).map((l) => (
              <button key={l} type="button" className={`${styles.langBtn} ${lang === l ? styles.langBtnActive : ""}`} onClick={() => switchLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className={styles.btnGhost} onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        <main id="main-content" className={styles.loginWrap}>
          <div className={styles.loginGrid}>
            <aside className={styles.loginAside}>
              <div>
                <span className={`${styles.pill} ${styles.pillOk}`}><span className={styles.dot} /> {t.brandSub}</span>
                <div className={styles.loginBrandRow}>
                  <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" width={42} height={42} />
                  <div>
                    <h1>{t.loginTitle}</h1>
                    <div className={styles.monoMuted}>sysadmin.royalarm.uk · v2.0</div>
                  </div>
                </div>
                <div className={styles.hostGrid}>
                  {hosts.map((h) => <span key={h} className={styles.hostTag}>{h}</span>)}
                </div>
              </div>
              <div className={styles.monoMuted}>RBAC · TOTP 2FA · CSRF · Revocable Sessions · Audit Log</div>
            </aside>

            <form className={styles.loginForm} onSubmit={handleLogin}>
              {authStep === "credentials" ? (
                <>
                  <span className={`${styles.pill} ${styles.pillAccent}`}>{t.step1Pill}</span>
                  <h2>{t.loginTitle}</h2>
                  <p className={styles.mutedSmall}>{t.loginSub}</p>
                  <label className={styles.field}>
                    <span>{t.usernameLabel}</span>
                    <div className={styles.inputIconWrap}>
                      <User size={14} className={styles.inputLeftIcon} />
                      <input
                        type="text"
                        className={`${styles.input} ${styles.inputPadded}`}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        placeholder="admin"
                      />
                    </div>
                  </label>
                  <label className={styles.field}>
                    <span>{t.passwordLabel}</span>
                    <div className={styles.inputIconWrap}>
                      <Lock size={14} className={styles.inputLeftIcon} />
                      <input
                        type={showPassword ? "text" : "password"}
                        className={`${styles.input} ${styles.inputPadded}`}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeToggle}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </label>
                  <button type="submit" className={styles.btnPrimary} style={{ height: 38 }} disabled={authLoading}>
                    <span>{authLoading ? "…" : t.continueBtn}</span>
                    {!authLoading && <ArrowRight size={14} />}
                  </button>
                </>
              ) : (
                <>
                  <span className={`${styles.pill} ${styles.pillOk}`}>{t.step2Pill}</span>
                  <h2>{t.totpTitle}</h2>
                  <p className={styles.mutedSmall}>{t.totpSub}</p>
                  <label className={styles.field}>
                    <span>TOTP (6 digits)</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      autoFocus
                      className={`${styles.input} ${styles.totpInput}`}
                      value={totp}
                      onChange={(e) => setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="••••••"
                      autoComplete="one-time-code"
                      required
                    />
                  </label>
                  <button type="submit" className={styles.btnPrimary} style={{ height: 38 }} disabled={authLoading || totp.length !== 6}>
                    <span>{authLoading ? "…" : t.totpConfirmBtn}</span>
                    {!authLoading && <ArrowRight size={14} />}
                  </button>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => { setAuthStep("credentials"); setChallengeToken(""); setTotp(""); setToast(null); }}
                  >
                    {t.backToLogin}
                  </button>
                </>
              )}

              {toast?.text && <p className={styles.alertErr} role="alert">{toast.text}</p>}

              <div className={styles.loginFooter}>
                <a href="https://www.royalarm.uk/" className={styles.mutedSmall} style={{ textDecoration: "none" }}>← royalarm.uk</a>
                {!isInstalled && installPrompt && (
                  <button type="button" className={styles.btnGhost} onClick={() => installPrompt.prompt()}>
                    <Download size={13} /> {t.installApp}
                  </button>
                )}
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const s = dashboard.summary;
  const appsList: any[] = dashboard.apps || [];
  const activeNavDef = ALL_NAV_ITEMS.find((i) => i.id === section) || ALL_NAV_ITEMS[0];
  const selectedApp = selectedAppId ? appsList.find((a) => a.id === selectedAppId) : null;

  const userColumns: ColumnDef<any>[] = [
    { key: "id", label: "ID", sortable: true, sortValue: (r) => Number(r.id), render: (r) => <span className={styles.mono}>#{r.id}</span> },
    {
      key: "email",
      label: "Account",
      sortable: true,
      csvValue: (r) => `${r.email} ${r.username} ${r.name}`,
      render: (r) => (
        <div>
          <strong>{r.username || r.email}</strong>
          <div className={styles.mutedSmall}>{r.email}{r.name && r.name !== r.username ? ` · ${r.name}` : ""}</div>
        </div>
      ),
    },
    { key: "sourceApp", label: "App", sortable: true, render: (r) => <span className={styles.pill}>{r.sourceApp}</span> },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (r) => <span className={`${styles.pill} ${r.status === "active" ? styles.pillOk : styles.pillErr}`}>{r.status}</span>,
    },
    { key: "lastLoginAt", label: "Last Login", sortable: true, sortValue: (r) => r.lastLoginAt || 0, render: (r) => <span className={styles.mutedSmall}>{fmtDate(r.lastLoginAt)}</span> },
    {
      key: "actions",
      label: "Actions",
      csvValue: () => "",
      render: (r) => (
        <div className={styles.rowGap}>
          {r.sourceApp === "genealogy" && (
            <button
              type="button"
              className={styles.btnGhost}
              onClick={async () => {
                const res = await fetch("/api/v1/users", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sourceApp: "genealogy", id: Number(r.id), action: "toggle_disabled", disabled: r.status === "active" }),
                });
                notify(res.ok ? "User status updated" : "Update failed", !res.ok);
                loadSectionData("users-all");
              }}
            >
              {r.status === "active" ? "Suspend" : "Enable"}
            </button>
          )}
          {(r.sourceApp === "genealogy" || r.sourceApp === "haylingo") && (
            <button
              type="button"
              className={styles.btnGhost}
              onClick={async () => {
                const res = await fetch("/api/v1/users", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sourceApp: r.sourceApp, id: Number(r.id), action: "reset_password" }),
                });
                const d = await res.json().catch(() => ({}));
                if (res.ok && d.temporaryPassword) {
                  setSecretReveal({ title: `Temporary Password (${r.email})`, value: d.temporaryPassword });
                } else {
                  notify(d.error || "Password reset failed", true);
                }
              }}
            >
              Reset Pass
            </button>
          )}
          <button
            type="button"
            className={styles.btnDanger}
            onClick={() =>
              openConfirm("Delete user permanently?", `Delete ${r.email || r.username} from ${r.sourceApp}? This cannot be undone.`, async () => {
                const res = await fetch(`/api/v1/users?sourceApp=${encodeURIComponent(r.sourceApp)}&id=${encodeURIComponent(r.id)}`, { method: "DELETE" });
                notify(res.ok ? "User deleted" : "Delete failed", !res.ok);
                loadSectionData("users-all");
                loadDashboard();
              })
            }
          >
            {t.delete}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.themeRoot} data-control-theme={theme} data-admin-page>
      <div className={`${styles.shell} ${fullscreenMonitor ? styles.shellFullscreen : sidebarCollapsed ? styles.shellCollapsed : ""}`}>
        {!fullscreenMonitor && (
          <aside className={`${styles.sidebar} ${mobileMenuOpen ? styles.sidebarMobileOpen : ""}`} aria-label="Control Navigation">
            <div className={styles.sidebarTop}>
              <div className={styles.sidebarBrand}>
                <img src="/assets/sysadmin/icon-192.svg" alt="RoyalArm Control" width={26} height={26} />
                {!sidebarCollapsed && <span className={styles.sidebarBrandName}>RoyalArm Control</span>}
              </div>
              <button
                type="button"
                className={styles.btnGhost}
                style={{ width: 28, height: 28, padding: 0 }}
                onClick={() => (mobileMenuOpen ? setMobileMenuOpen(false) : setSidebarCollapsed((c) => !c))}
                aria-label="Toggle sidebar"
              >
                {mobileMenuOpen ? <X size={14} /> : sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
              </button>
            </div>

            <nav className={styles.sidebarScroll}>
              {SIDEBAR_GROUPS.map((grp) => (
                <div key={grp.id}>
                  {!sidebarCollapsed && <div className={styles.navGroupTitle}>{grp.title[lang]}</div>}
                  <div className={styles.navGroupList}>
                    {grp.items.map((item) => {
                      const active = section === item.id;
                      const badge =
                        item.id === "apps-all" ? appsList.length :
                        item.id === "users-all" && s.users.total !== null ? s.users.total :
                        item.id === "blocked-users" && s.users.blocked ? s.users.blocked :
                        item.id === "suspicious" && s.security.highSeverityInRange ? s.security.highSeverityInRange :
                        null;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label[lang]}
                          className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                          onClick={() => {
                            setSection(item.id);
                            if (item.id !== "apps-manage") setSelectedAppId(null);
                            setMobileMenuOpen(false);
                          }}
                        >
                          <span className={styles.navItemLeft}>
                            {groupIcon(grp.id)}
                            {!sidebarCollapsed && <span className={styles.navItemLabel}>{item.label[lang]}</span>}
                          </span>
                          {!sidebarCollapsed && badge !== null && <span className={styles.navCount}>{badge}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        )}

        <div className={styles.mainCol}>
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <button type="button" className={`${styles.btnGhost} ${styles.mobileMenuBtn}`} style={{ width: 32, padding: 0 }} onClick={() => setMobileMenuOpen(true)} aria-label="Menu">
                <Menu size={15} />
              </button>
              <button type="button" className={styles.cmdTrigger} onClick={() => setPaletteOpen(true)}>
                <Search size={13} />
                <span className={styles.cmdTriggerText}>{t.searchPlaceholder}</span>
                <kbd className={styles.kbd}>Ctrl+K</kbd>
              </button>
              <span className={`${styles.pill} ${sseConnected ? styles.pillOk : ""} ${styles.hideSm}`}>
                <span className={styles.dot} /> {sseConnected ? t.liveConnected : t.liveIdle}
              </span>
            </div>

            <div className={styles.topbarRight}>
              <button type="button" className={styles.btnPrimary} onClick={probeAll} disabled={probing}>
                <Activity size={13} />
                <span className={styles.hideSm}>{probing ? t.probing : t.probeAll}</span>
              </button>
              <button type="button" className={styles.btnGhost} onClick={loadDashboard} disabled={loading} title={t.refresh}>
                <RefreshCw size={13} />
              </button>
              <button type="button" className={`${styles.btnGhost} ${styles.hideSm}`} onClick={() => setFullscreenMonitor((v) => !v)} title={t.fullscreen}>
                {fullscreenMonitor ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
              <div className={styles.langGroup}>
                {(["hy", "en", "ru"] as const).map((l) => (
                  <button key={l} type="button" className={`${styles.langBtn} ${lang === l ? styles.langBtnActive : ""}`} onClick={() => switchLang(l)}>
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
              <button type="button" className={styles.btnGhost} onClick={toggleTheme} aria-label="Theme">
                {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
              </button>
              <span className={`${styles.pill} ${styles.hideSm}`}>{dashboard.principal?.role}</span>
              <button type="button" className={styles.btnDanger} onClick={handleLogout} title={t.logout}>
                <LogOut size={13} />
              </button>
            </div>
          </header>

          <main id="main-content" className={styles.workspace}>
            {toast && (
              <div className={`${styles.toast} ${toast.isError ? styles.toastErr : ""}`} role="status">
                <span>{toast.text}</span>
                <button type="button" className={styles.btnGhost} style={{ height: 22, padding: "0 6px" }} onClick={() => setToast(null)}>×</button>
              </div>
            )}

            <div className={styles.pageHeader}>
              <div>
                <h1 className={styles.pageTitle}>{activeNavDef.label[lang]}</h1>
                <div className={styles.monoMuted}>
                  {liveTelemetry ? `Node ${s.runtime.nodeVersion} · RSS ${liveTelemetry.rssMB}MB · Heap ${liveTelemetry.heapUsedMB}MB · Uptime ${Math.floor(liveTelemetry.uptimeSec / 60)}m` : `Node ${s.runtime.nodeVersion} · RSS ${s.runtime.rssMB}MB`}
                </div>
              </div>
              <div className={styles.rangeBar}>
                {(["24h", "7d", "30d", "custom"] as const).map((r) => (
                  <button key={r} type="button" className={`${styles.rangeBtn} ${timeRange === r ? styles.rangeBtnActive : ""}`} onClick={() => setTimeRange(r)}>
                    {r === "24h" ? t.range24h : r === "7d" ? t.range7d : r === "30d" ? t.range30d : t.rangeCustom}
                  </button>
                ))}
                {timeRange === "custom" && (
                  <>
                    <input type="date" className={styles.input} style={{ width: 132, height: 28, padding: "0 6px" }} value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                    <input type="date" className={styles.input} style={{ width: 132, height: 28, padding: "0 6px" }} value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
                  </>
                )}
              </div>
            </div>

            {/* ---------- DASHBOARD / ANALYTICS / HEALTH / ACTIVITY ---------- */}
            {(section === "dashboard" || section === "analytics" || section === "health" || section === "activity") && (
              <>
                <div className={styles.kpiGrid}>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("apps-all")}>
                    <span className={styles.kpiLabel}>Applications</span>
                    <strong className={styles.kpiValue}>{s.totalApps}</strong>
                    <span className={styles.kpiMeta}>
                      {s.serviceHealth.sampled ? `${s.serviceHealth.online} online · ${s.serviceHealth.offline} offline` : "Click Probe All"}
                    </span>
                  </button>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("users-all")}>
                    <span className={styles.kpiLabel}>Total Users</span>
                    <strong className={styles.kpiValue}>{s.users.total ?? t.unavailable}</strong>
                    <span className={styles.kpiMeta}>
                      {s.users.newInRange !== null ? `+${s.users.newInRange} new · ${s.users.activeInRange} active` : t.notConnected}
                    </span>
                  </button>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("health")}>
                    <span className={styles.kpiLabel}>Avg Latency / Uptime</span>
                    <strong className={styles.kpiValue}>
                      {s.serviceHealth.avgLatencyMs !== null ? `${s.serviceHealth.avgLatencyMs}ms` : t.unavailable}
                    </strong>
                    <span className={styles.kpiMeta}>
                      {s.serviceHealth.uptimePct !== null ? `${s.serviceHealth.uptimePct}% · ${s.serviceHealth.httpErrors} errors` : "No samples yet"}
                    </span>
                  </button>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("databases")}>
                    <span className={styles.kpiLabel}>MySQL Storage / Conn</span>
                    <strong className={styles.kpiValue}>{s.database.storageBytes != null ? fmtBytes(s.database.storageBytes) : t.unavailable}</strong>
                    <span className={styles.kpiMeta}>
                      {s.database.connected ? `${s.database.threadsConnected ?? "—"} / ${s.database.maxConnections ?? "—"} conn` : t.notConnected}
                    </span>
                  </button>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("redis-cache")}>
                    <span className={styles.kpiLabel}>Search Cache Hit</span>
                    <strong className={styles.kpiValue}>{s.search.totalQueries > 0 ? `${s.search.cacheHitRate}%` : t.unavailable}</strong>
                    <span className={styles.kpiMeta}>{s.search.totalQueries > 0 ? `${s.search.totalQueries} req · p50 ${s.search.p50Ms ?? "—"}ms` : "0 req in memory"}</span>
                  </button>
                  <button type="button" className={styles.kpiCard} onClick={() => setSection("sec-dashboard")}>
                    <span className={styles.kpiLabel}>Security / 2FA</span>
                    <strong className={styles.kpiValue}>{s.security.admin2faEnabled ? "2FA ON" : "2FA OFF"}</strong>
                    <span className={styles.kpiMeta}>
                      {s.security.incidentsInRange} events · {s.security.highSeverityInRange} high
                    </span>
                  </button>
                </div>

                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Response Latency Telemetry ({timeRange})</h3>
                      <span className={styles.monoMuted}>{dashboard.charts?.latencySeries?.length || 0} samples</span>
                    </div>
                    <LatencyLineChart data={dashboard.charts?.latencySeries || []} />
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Registrations Timeline ({timeRange})</h3>
                      <span className={styles.monoMuted}>Daily / Monthly Visits: {t.unavailable}</span>
                    </div>
                    <BarSeriesChart buckets={regBuckets} emptyLabel="No new registrations recorded in this range." />
                  </div>
                </div>

                {healthSnapshot?.results && (
                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Latest Live Probe ({healthSnapshot.online}/{healthSnapshot.total} Online)</h3>
                      <span className={styles.monoMuted}>{fmtDate(healthSnapshot.checkedAt)}</span>
                    </div>
                    <div className={styles.grid3}>
                      {healthSnapshot.results.map((r: any) => (
                        <div key={r.appId} className={styles.appCard}>
                          <div className={styles.appCardTop}>
                            <div>
                              <div className={styles.appCardName}>{r.name}</div>
                              <div className={styles.monoMuted}>{r.url.replace("https://", "")}</div>
                            </div>
                            <span className={`${styles.pill} ${r.status === "online" ? styles.pillOk : r.status === "degraded" ? styles.pillWarn : styles.pillErr}`}>
                              {r.httpStatus || "ERR"} · {r.latencyMs}ms
                            </span>
                          </div>
                          <div className={styles.mutedSmall}>
                            API: {r.apiCheck ? (r.apiCheck.ok ? `OK (${r.apiCheck.latencyMs}ms)` : `FAIL (${r.apiCheck.status})`) : "N/A"} · DB: {r.dbConnectivity}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Recent GitHub Commits & Deployments</h3>
                      <button type="button" className={styles.btnGhost} onClick={() => setSection("deployments")}>View all</button>
                    </div>
                    {dashboard.recentDeployments?.githubCommits?.available ? (
                      <div className={styles.logList}>
                        {dashboard.recentDeployments.githubCommits.commits.map((c: any) => (
                          <div key={c.sha} className={styles.logRow}>
                            <a href={c.htmlUrl} target="_blank" rel="noreferrer" className={styles.mono}>{c.shortSha}</a>
                            <span style={{ flex: 1 }}>{c.message}</span>
                            <span className={styles.mutedSmall}>{fmtDate(c.date)}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className={styles.mutedSmall}>{t.unavailable}</p>}
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Recent Admin Activity</h3>
                      <button type="button" className={styles.btnGhost} onClick={() => setSection("audit-logs")}>Audit Log</button>
                    </div>
                    {dashboard.recentAudit?.length ? (
                      <div className={styles.logList}>
                        {dashboard.recentAudit.map((l: any) => (
                          <div key={l.id} className={styles.logRow}>
                            <strong>{l.action}</strong>
                            <span className={styles.mutedSmall}>{l.target} · {l.details}</span>
                            <span className={styles.monoMuted}>{fmtDate(l.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className={styles.mutedSmall}>No recorded admin actions yet.</p>}
                  </div>
                </div>
              </>
            )}

            {/* ---------- APPLICATIONS ---------- */}
            {(section === "apps-all" || section === "domains" || section === "maintenance") && (
              <div className={styles.stack}>
                <div className={styles.rowGap} style={{ justifyContent: "space-between" }}>
                  <span className={styles.mutedSmall}>
                    Dynamic Registry: {s.dynamicRegistryReady ? "Connected (MySQL control_apps)" : "Built-in defaults (run Control v2 migration to add custom apps)"}
                  </span>
                  <button type="button" className={styles.btnPrimary} onClick={() => setAddAppOpen(true)}>
                    <Plus size={14} /> Add Application
                  </button>
                </div>

                <div className={styles.grid3}>
                  {appsList.map((app: any) => (
                    <div key={app.id} className={styles.appCard}>
                      <div className={styles.appCardTop}>
                        <div>
                          <div className={styles.appCardName}>{app.name}</div>
                          <div className={styles.monoMuted}>{app.domain}</div>
                        </div>
                        <span className={`${styles.pill} ${app.maintenance ? styles.pillWarn : app.lastCheck?.status === "offline" ? styles.pillErr : styles.pillOk}`}>
                          {app.maintenance ? "Maintenance" : app.lastCheck ? `${app.lastCheck.status} · ${app.lastCheck.latency_ms}ms` : app.category}
                        </span>
                      </div>
                      <div className={styles.mutedSmall}>
                        {app.repo || "external"} · {app.publicIndex ? "public" : "noindex"} · {app.supportsUsers ? (app.registrationsOpen ? "reg: open" : "reg: closed") : "no users"}
                      </div>
                      <div className={styles.rowGap}>
                        <button type="button" className={styles.btnPrimary} onClick={() => openAppDetail(app.id)}>{t.manage}</button>
                        <a href={app.url} target="_blank" rel="noreferrer" className={styles.btnGhost}><ExternalLink size={12} /> {t.open}</a>
                        <button
                          type="button"
                          className={app.maintenance ? styles.btnOk : styles.btnGhost}
                          onClick={async () => {
                            const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ maintenance: !app.maintenance }),
                            });
                            notify(res.ok ? `${app.name}: maintenance ${!app.maintenance ? "ON" : "OFF"}` : "Failed (DB required)", !res.ok);
                            if (res.ok) loadDashboard();
                          }}
                        >
                          {app.maintenance ? "Resume" : "Maintenance"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {section === "apps-manage" && (
              selectedApp ? (
                <AppDetailView
                  app={selectedApp}
                  onBack={() => { setSelectedAppId(null); setSection("apps-all"); }}
                  onNotify={notify}
                  onRefreshParent={loadDashboard}
                  onConfirmAction={openConfirm}
                  timeRange={timeRange}
                />
              ) : (
                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Select an application to manage</h3></div>
                  <div className={styles.grid3}>
                    {appsList.map((a: any) => (
                      <button key={a.id} type="button" className={styles.kpiCard} onClick={() => setSelectedAppId(a.id)}>
                        <span className={styles.kpiLabel}>{a.category}</span>
                        <strong style={{ fontSize: 14 }}>{a.name}</strong>
                        <span className={styles.monoMuted}>{a.domain}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}

            {section === "api-mgmt" && (
              <div className={styles.panel}>
                <div className={styles.panelHead}>
                  <h3>Versioned Control API (`/api/v1/*`) & OpenAPI 3.1</h3>
                  <a href="/api/v1/openapi" target="_blank" rel="noreferrer" className={styles.btnPrimary}>
                    <FileCode2 size={13} /> OpenAPI JSON
                  </a>
                </div>
                <ul className={styles.plainList}>
                  <li><code>GET /api/v1/dashboard</code> — Global metrics & range telemetry</li>
                  <li><code>GET / POST /api/v1/apps</code> + <code>/api/v1/apps/:id/{`{health,users,settings,analytics,logs,deployments}`}</code></li>
                  <li><code>GET / POST / PATCH / DELETE /api/v1/users</code> — Global User Directory & Identity Mapping</li>
                  <li><code>GET / DELETE /api/v1/sessions</code> — Active & revocable admin sessions</li>
                  <li><code>GET / POST / DELETE /api/v1/security</code> — Posture, RBAC, Rate Limits, Scoped API Keys</li>
                  <li><code>GET / POST /api/v1/databases</code> — MySQL health, table sizes, Redis, Control v2 migration</li>
                  <li><code>GET /api/v1/servers</code>, <code>/api/v1/notifications</code>, <code>/api/v1/backups</code>, <code>/api/v1/audit</code>, <code>/api/v1/settings</code></li>
                  <li><code>GET /api/v1/stream</code> (SSE live telemetry) · <code>POST /api/v1/webhooks/github</code> (HMAC-SHA256)</li>
                </ul>
              </div>
            )}

            {/* ---------- USERS & SESSIONS ---------- */}
            {(section === "users-all" || section === "blocked-users" || section === "reg-analytics") && (
              <div className={styles.stack}>
                <div className={styles.kpiGrid}>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>All Users</span><strong className={styles.kpiValue}>{usersResp?.counts?.all ?? "—"}</strong></div>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>RoyalArm GEN</span><strong className={styles.kpiValue}>{usersResp?.counts?.genealogy ?? "—"}</strong></div>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>HayLingo</span><strong className={styles.kpiValue}>{usersResp?.counts?.haylingo ?? "—"}</strong></div>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>KinoArm ({usersResp?.kinoMode || "—"})</span><strong className={styles.kpiValue}>{usersResp?.counts?.kinoarm ?? "—"}</strong></div>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>Suspended</span><strong className={styles.kpiValue}>{usersResp?.counts?.suspended ?? "—"}</strong></div>
                  <div className={styles.kpiCard}><span className={styles.kpiLabel}>New (24h / 7d / 30d)</span><strong className={styles.kpiValue}>{usersResp?.counts ? `${usersResp.counts.newLast24h}/${usersResp.counts.newLast7d}/${usersResp.counts.newLast30d}` : "—"}</strong></div>
                </div>

                <DataTable
                  rows={section === "blocked-users" ? (usersResp?.users || []).filter((u: any) => u.status === "suspended") : usersResp?.users || []}
                  columns={userColumns}
                  rowKey={(r) => r.uid}
                  searchPlaceholder="Search by Email, ID, Name, App…"
                  exportName="royalarm-users"
                  emptyText={usersResp?.dbConnected === false ? "Main MySQL bridge not connected in this environment." : "No matching users."}
                />

                <div className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h3>Explicit Cross-App Identity Mapping ({usersResp?.identityLinks?.length ?? 0})</h3>
                    <span className={styles.mutedSmall}>Accounts are never auto-merged by email alone.</span>
                  </div>
                  <form
                    className={styles.rowGap}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/v1/users", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(linkForm),
                      });
                      const d = await res.json().catch(() => ({}));
                      notify(res.ok ? "Identity link saved" : d.error || "Link failed", !res.ok);
                      if (res.ok) {
                        setLinkForm({ canonicalName: "", primaryEmail: "", sourceApp: "genealogy", sourceUserId: "", notes: "" });
                        loadSectionData("users-all");
                      }
                    }}
                  >
                    <input className={styles.input} style={{ maxWidth: 160 }} placeholder="Canonical Name" value={linkForm.canonicalName} onChange={(e) => setLinkForm((f) => ({ ...f, canonicalName: e.target.value }))} required />
                    <input className={styles.input} style={{ maxWidth: 180 }} placeholder="Primary Email" value={linkForm.primaryEmail} onChange={(e) => setLinkForm((f) => ({ ...f, primaryEmail: e.target.value }))} />
                    <select className={styles.select} style={{ maxWidth: 130 }} value={linkForm.sourceApp} onChange={(e) => setLinkForm((f) => ({ ...f, sourceApp: e.target.value }))}>
                      <option value="genealogy">genealogy</option>
                      <option value="haylingo">haylingo</option>
                      <option value="kinoarm">kinoarm</option>
                    </select>
                    <input className={styles.input} style={{ maxWidth: 100 }} placeholder="User ID" value={linkForm.sourceUserId} onChange={(e) => setLinkForm((f) => ({ ...f, sourceUserId: e.target.value }))} required />
                    <button type="submit" className={styles.btnPrimary}>Map Identity</button>
                  </form>
                  {usersResp?.identityLinks?.length > 0 && (
                    <div className={styles.logList} style={{ marginTop: 10 }}>
                      {usersResp.identityLinks.map((lk: any) => (
                        <div key={lk.id} className={styles.logRow}>
                          <strong>{lk.canonical_name}</strong>
                          <span className={styles.mono}>{lk.source_app}:#{lk.source_user_id}</span>
                          <span className={styles.mutedSmall}>{lk.primary_email || "—"}</span>
                          <button
                            type="button"
                            className={styles.btnDanger}
                            onClick={async () => {
                              await fetch(`/api/v1/users?linkId=${lk.id}`, { method: "DELETE" });
                              loadSectionData("users-all");
                            }}
                          >
                            Unlink
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {section === "sessions" && (
              <div className={styles.panel}>
                <div className={styles.panelHead}>
                  <h3>Active & Recent Admin Sessions</h3>
                  <button
                    type="button"
                    className={styles.btnDanger}
                    onClick={() =>
                      openConfirm("Revoke all other sessions?", "All other signed-in administrator sessions will be terminated immediately.", async () => {
                        const res = await fetch("/api/v1/sessions?all=1", { method: "DELETE" });
                        notify(res.ok ? "Other sessions revoked" : "Revoke failed", !res.ok);
                        loadSectionData("sessions");
                      })
                    }
                  >
                    Revoke All Others
                  </button>
                </div>
                {sessionsResp?.note && <p className={styles.mutedSmall}>{sessionsResp.note}</p>}
                <div className={styles.logList}>
                  {(sessionsResp?.sessions || []).map((sess: any) => (
                    <div key={sess.sessionId} className={styles.logRow}>
                      <div>
                        <strong>{sess.actor}</strong> <span className={styles.pill}>{sess.role}</span>{" "}
                        {sess.isCurrent && <span className={`${styles.pill} ${styles.pillOk}`}>Current</span>}
                        <div className={styles.monoMuted}>{sess.ip} · {sess.userAgent.slice(0, 60)}</div>
                      </div>
                      <div className={styles.rowGap}>
                        <span className={`${styles.pill} ${sess.active ? styles.pillOk : styles.pillErr}`}>{sess.active ? "Active" : "Revoked/Exp"}</span>
                        {sess.active && !sess.isCurrent && (
                          <button
                            type="button"
                            className={styles.btnDanger}
                            onClick={async () => {
                              await fetch(`/api/v1/sessions?sessionId=${encodeURIComponent(sess.sessionId)}`, { method: "DELETE" });
                              loadSectionData("sessions");
                            }}
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!(sessionsResp?.sessions?.length) && <p className={styles.mutedSmall}>No persistent session records found yet.</p>}
                </div>
              </div>
            )}

            {/* ---------- INFRASTRUCTURE ---------- */}
            {(section === "servers" || section === "jobs" || section === "network") && (
              <div className={styles.grid2}>
                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Runtime Telemetry</h3></div>
                  <dl className={styles.kvGrid}>
                    <div><dt>Environment</dt><dd>{serversResp?.runtime?.environment || "—"}</dd></div>
                    <div><dt>Node Version</dt><dd className={styles.mono}>{serversResp?.runtime?.nodeVersion || s.runtime.nodeVersion}</dd></div>
                    <div><dt>RSS / Heap Memory</dt><dd className={styles.mono}>{liveTelemetry?.rssMB ?? s.runtime.rssMB} MB / {liveTelemetry?.heapUsedMB ?? s.runtime.heapUsedMB} MB</dd></div>
                    <div><dt>Process Uptime</dt><dd className={styles.mono}>{Math.floor((liveTelemetry?.uptimeSec ?? s.runtime.uptimeSec) / 60)} min</dd></div>
                    <div><dt>Host CPU</dt><dd>{t.unavailable}</dd></div>
                    <div><dt>Host Disk</dt><dd>{t.unavailable}</dd></div>
                  </dl>
                  <p className={styles.mutedSmall} style={{ marginTop: 10 }}>{serversResp?.runtime?.note}</p>
                </div>
                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Infrastructure Nodes</h3></div>
                  <div className={styles.logList}>
                    {(serversResp?.nodes || []).map((n: any) => (
                      <div key={n.id} className={styles.logRow}>
                        <div><strong>{n.name}</strong><div className={styles.mutedSmall}>{n.role} · {n.domains} host(s)</div></div>
                        <span className={`${styles.pill} ${n.status === "not_connected" ? styles.pillWarn : styles.pillOk}`}>{n.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {(section === "databases" || section === "storage" || section === "redis-cache") && (
              <div className={styles.stack}>
                <div className={styles.grid3}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3><Database size={14} /> MySQL / MariaDB</h3>
                      <div className={styles.rowGap}>
                        <button type="button" className={styles.btnPrimary} onClick={runDbMigration}>Migration 001 (Control)</button>
                        <button
                          type="button"
                          className={styles.btnGhost}
                          onClick={async () => {
                            const res = await fetch("/api/v1/databases", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: "migrate_v3" }),
                            });
                            const d = await res.json().catch(() => ({}));
                            notify(res.ok ? `Migrated ${d.migrated} HayLingo + Claude tables` : d.error || "Migration 002 failed", !res.ok);
                            if (res.ok) loadSectionData("databases");
                          }}
                        >
                          Migration 002 (HayLingo + AI)
                        </button>
                      </div>
                    </div>
                    <dl className={styles.kvGrid}>
                      <div><dt>Status</dt><dd><span className={`${styles.pill} ${databasesResp?.mysql?.connected ? styles.pillOk : styles.pillErr}`}>{databasesResp?.mysql?.connected ? "Connected" : t.notConnected}</span></dd></div>
                      <div><dt>Version</dt><dd className={styles.mono}>{databasesResp?.mysql?.version || t.unavailable}</dd></div>
                      <div><dt>Connections</dt><dd className={styles.mono}>{databasesResp?.mysql?.threadsConnected ?? "—"} / {databasesResp?.mysql?.maxConnections ?? "—"}</dd></div>
                      <div><dt>Total Storage</dt><dd className={styles.mono}>{fmtBytes(databasesResp?.mysql?.totalBytes)}</dd></div>
                    </dl>
                    {databasesResp?.mysql?.note && <p className={styles.mutedSmall} style={{ marginTop: 8 }}>{databasesResp.mysql.note}</p>}
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3><HardDrive size={14} /> Redis & Worker L1 Cache</h3>
                      <button
                        type="button"
                        className={styles.btnGhost}
                        onClick={async () => {
                          const res = await fetch("/api/v1/databases", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "clear_l1_cache" }),
                          });
                          const d = await res.json().catch(() => ({}));
                          notify(res.ok ? `Cleared ${d.cleared ?? 0} L1 entries` : "Failed", !res.ok);
                          loadSectionData("databases");
                        }}
                      >
                        Clear L1 Cache
                      </button>
                    </div>
                    <dl className={styles.kvGrid}>
                      <div><dt>Upstash Redis</dt><dd><span className={`${styles.pill} ${databasesResp?.redis?.connected ? styles.pillOk : styles.pillWarn}`}>{databasesResp?.redis?.connected ? `Connected (${databasesResp.redis.latencyMs}ms)` : t.notConnected}</span></dd></div>
                      <div><dt>L1 Cache Entries</dt><dd className={styles.mono}>{databasesResp?.inMemoryCache?.cacheEntries ?? s.search.cacheEntries}</dd></div>
                      <div><dt>Cache Hit Rate</dt><dd className={styles.mono}>{databasesResp?.inMemoryCache?.cacheHitRate ?? s.search.cacheHitRate}%</dd></div>
                    </dl>
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3>Legacy & Edge Stores</h3></div>
                    <dl className={styles.kvGrid}>
                      <div><dt>MongoDB (Legacy)</dt><dd>{databasesResp?.mongodbLegacy?.status || t.notConnected}</dd></div>
                      <div><dt>KinoArm SQLite</dt><dd>{databasesResp?.kinoSqlite?.mode || s.kino.mode}</dd></div>
                    </dl>
                  </div>
                </div>

                {databasesResp?.mysql?.tables?.length > 0 && (
                  <DataTable
                    rows={databasesResp.mysql.tables}
                    rowKey={(r) => r.name}
                    exportName="royalarm-mysql-tables"
                    columns={[
                      { key: "name", label: "Table", sortable: true, render: (r) => <span className={styles.mono}>{r.name}</span> },
                      { key: "engine", label: "Engine", render: (r) => r.engine },
                      { key: "approx_rows", label: "Rows (approx)", sortable: true, sortValue: (r) => Number(r.approx_rows), render: (r) => <span className={styles.mono}>{r.approx_rows}</span> },
                      { key: "size_bytes", label: "Size", sortable: true, sortValue: (r) => Number(r.size_bytes), render: (r) => <span className={styles.mono}>{fmtBytes(r.size_bytes)}</span> },
                    ]}
                  />
                )}
              </div>
            )}

            {/* ---------- SECURITY ---------- */}
            {(section === "sec-dashboard" || section === "sec-auth" || section === "firewall" || section === "rate-limits" || section === "suspicious" || section === "api-keys" || section === "roles" || section === "access-control") && (
              <div className={styles.stack}>
                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3>Security Controls</h3></div>
                    <dl className={styles.kvGrid}>
                      <div><dt>Admin Password</dt><dd><span className={`${styles.pill} ${securityResp?.posture?.adminPasswordSet ? styles.pillOk : styles.pillErr}`}>{securityResp?.posture?.adminPasswordSet ? "Set" : "Missing"}</span></dd></div>
                      <div><dt>Admin Username</dt><dd><span className={`${styles.pill} ${securityResp?.posture?.adminUsernameSet ? styles.pillOk : styles.pillWarn}`}>{securityResp?.posture?.adminUsernameSet ? "Required" : "Optional"}</span></dd></div>
                      <div><dt>2FA (TOTP)</dt><dd><span className={`${styles.pill} ${securityResp?.posture?.admin2faEnabled ? styles.pillOk : styles.pillWarn}`}>{securityResp?.posture?.admin2faEnabled ? "Enabled" : "Disabled"}</span></dd></div>
                      <div><dt>CSRF Origin Guard</dt><dd><span className={`${styles.pill} ${styles.pillOk}`}>Active</span></dd></div>
                      <div><dt>SSRF Protection</dt><dd><span className={`${styles.pill} ${styles.pillOk}`}>Active</span></dd></div>
                      <div><dt>GitHub Webhook HMAC</dt><dd><span className={`${styles.pill} ${securityResp?.posture?.githubWebhookSecretSet ? styles.pillOk : styles.pillWarn}`}>{securityResp?.posture?.githubWebhookSecretSet ? "Configured" : t.notConnected}</span></dd></div>
                    </dl>
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3>RBAC Roles & Permissions (Current: {securityResp?.rbac?.currentRole || dashboard.principal?.role})</h3></div>
                    <div className={styles.logList}>
                      {Object.entries(securityResp?.rbac?.roles || {}).map(([role, perms]: [string, any]) => (
                        <div key={role} className={styles.logRow}>
                          <strong>{role}</strong>
                          <span className={styles.monoMuted}>{(perms as string[]).join(", ")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3><KeyRound size={14} /> Scoped API Keys</h3></div>
                    <form className={styles.rowGap} onSubmit={createApiKey} style={{ marginBottom: 10 }}>
                      <input className={styles.input} style={{ flex: 1 }} placeholder="Key name (e.g. CI Health Monitor)" value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)} required />
                      <select className={styles.select} style={{ width: 120 }} value={newKeyRole} onChange={(e) => setNewKeyRole(e.target.value)}>
                        <option value="viewer">viewer</option>
                        <option value="operator">operator</option>
                        <option value="admin">admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                      <input type="number" className={styles.input} style={{ width: 76 }} min={1} max={365} value={newKeyDays} onChange={(e) => setNewKeyDays(e.target.value)} title="Days" />
                      <button type="submit" className={styles.btnPrimary}>Generate</button>
                    </form>
                    <div className={styles.logList}>
                      {(securityResp?.apiKeys || []).map((k: any) => (
                        <div key={k.id} className={styles.logRow}>
                          <div>
                            <strong>{k.name}</strong> <span className={styles.mono}>{k.keyPrefix}…</span>
                            <div className={styles.mutedSmall}>{k.role} · {k.revokedAt ? "Revoked" : `Created ${fmtDate(k.createdAt)}`}</div>
                          </div>
                          {!k.revokedAt && (
                            <button
                              type="button"
                              className={styles.btnDanger}
                              onClick={async () => {
                                await fetch(`/api/v1/security?keyId=${encodeURIComponent(k.id)}`, { method: "DELETE" });
                                loadSectionData("api-keys");
                              }}
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                      {!(securityResp?.apiKeys?.length) && <p className={styles.mutedSmall}>No scoped API keys created yet.</p>}
                    </div>
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Active Rate Limit Buckets ({securityResp?.rateLimits?.length ?? 0})</h3>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        onClick={async () => {
                          await fetch("/api/v1/security", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "clear_rate_limits" }),
                          });
                          notify("Rate limit buckets cleared");
                          loadSectionData("rate-limits");
                        }}
                      >
                        Clear All
                      </button>
                    </div>
                    <div className={styles.logList}>
                      {(securityResp?.rateLimits || []).map((rl: any) => (
                        <div key={rl.rate_key} className={styles.logRow}>
                          <span className={styles.mono}>{rl.rate_key}</span>
                          <span className={styles.pill}>{rl.attempts} hits</span>
                        </div>
                      ))}
                      {!(securityResp?.rateLimits?.length) && <p className={styles.mutedSmall}>No active rate-limit records.</p>}
                    </div>
                  </div>
                </div>

                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Security & Suspicious Activity Events</h3></div>
                  <div className={styles.logList}>
                    {((section === "suspicious" ? securityResp?.suspiciousEvents : securityResp?.events) || []).map((ev: any) => (
                      <div key={ev.id} className={styles.logRow}>
                        <span className={`${styles.pill} ${ev.severity === "high" || ev.severity === "critical" ? styles.pillErr : ev.severity === "warn" ? styles.pillWarn : styles.pillOk}`}>{ev.severity}</span>
                        <strong>{ev.event_type}</strong>
                        <span className={styles.mutedSmall}>{ev.actor} · {ev.ip} · {ev.details}</span>
                        <span className={styles.monoMuted}>{fmtDate(ev.created_at)}</span>
                      </div>
                    ))}
                    {!(securityResp?.events?.length) && <p className={styles.mutedSmall}>No security events recorded yet.</p>}
                  </div>
                </div>
              </div>
            )}

            {/* ---------- AUDIT / SYSTEM LOGS ---------- */}
            {(section === "audit-logs" || section === "sys-logs") && (
              <DataTable
                rows={auditResp?.logs || []}
                rowKey={(r) => String(r.id)}
                exportName="royalarm-audit-logs"
                searchPlaceholder="Filter action, target, actor, IP…"
                columns={[
                  { key: "id", label: "#", sortable: true, sortValue: (r) => Number(r.id), render: (r) => <span className={styles.mono}>{r.id}</span> },
                  { key: "action", label: "Action", sortable: true, render: (r) => <strong>{r.action}</strong> },
                  { key: "target", label: "Target", render: (r) => <span className={styles.mono}>{r.target || "—"}</span> },
                  { key: "details", label: "Details", render: (r) => r.details || "—" },
                  { key: "ip", label: "IP", render: (r) => <span className={styles.mono}>{r.ip || "—"}</span> },
                  { key: "created_at", label: "Timestamp", sortable: true, render: (r) => <span className={styles.mutedSmall}>{fmtDate(r.created_at)}</span> },
                ]}
              />
            )}

            {/* ---------- COMMUNICATION ---------- */}
            {(section === "push" || section === "email" || section === "requests" || section === "tickets" || section === "announcements") && (
              <div className={styles.stack}>
                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Web Push Broadcast</h3>
                      <span className={styles.pill}>Subscribers: {notificationsResp?.push?.subscribers ?? t.unavailable}</span>
                    </div>
                    <form
                      className={styles.formStack}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await fetch("/api/v1/notifications", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(pushForm),
                        });
                        const d = await res.json().catch(() => ({}));
                        notify(res.ok ? "Push notification sent" : d.error || "Send failed", !res.ok);
                        if (res.ok) setPushForm({ title: "", body: "", url: "https://it.royalarm.uk/" });
                      }}
                    >
                      <input className={styles.input} placeholder="Title" maxLength={80} value={pushForm.title} onChange={(e) => setPushForm((f) => ({ ...f, title: e.target.value }))} required />
                      <textarea className={styles.textareaMono} rows={3} placeholder="Message" maxLength={240} value={pushForm.body} onChange={(e) => setPushForm((f) => ({ ...f, body: e.target.value }))} required />
                      <input className={styles.input} placeholder="https://it.royalarm.uk/" value={pushForm.url} onChange={(e) => setPushForm((f) => ({ ...f, url: e.target.value }))} />
                      <button type="submit" className={styles.btnPrimary}>Send Push</button>
                    </form>
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h3>Global Announcement & Email Alerts</h3>
                      <span className={`${styles.pill} ${notificationsResp?.email?.configured ? styles.pillOk : styles.pillWarn}`}>
                        Email: {notificationsResp?.email?.provider || t.notConnected}
                      </span>
                    </div>
                    <div className={styles.formStack}>
                      <label className={styles.checkRow}>
                        <input type="checkbox" checked={annForm.enabled} onChange={(e) => setAnnForm((f) => ({ ...f, enabled: e.target.checked }))} />
                        <span>Enable Global Announcement</span>
                      </label>
                      <select className={styles.select} value={annForm.level} onChange={(e) => setAnnForm((f) => ({ ...f, level: e.target.value }))}>
                        <option value="info">Info</option>
                        <option value="warning">Warning</option>
                      </select>
                      <input className={styles.input} placeholder="Announcement text…" value={annForm.text} onChange={(e) => setAnnForm((f) => ({ ...f, text: e.target.value }))} />
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        onClick={async () => {
                          const cur = settingsResp?.controls || { apps: {}, registrations: { genealogy: true, haylingo: true }, announcement: annForm };
                          const res = await fetch("/api/v1/settings", {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ ...cur, announcement: annForm }),
                          });
                          notify(res.ok ? "Announcement saved" : "Save failed (DB required)", !res.ok);
                        }}
                      >
                        {t.save}
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles.grid2}>
                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3>User Service Requests ({notificationsResp?.requests?.length ?? 0})</h3></div>
                    <div className={styles.logList}>
                      {(notificationsResp?.requests || []).map((req: any) => (
                        <div key={req.id} className={styles.logRow}>
                          <div>
                            <strong>{req.name}</strong> · {req.service}
                            <div className={styles.mutedSmall}>{req.phone} · {req.location} · {req.status}</div>
                          </div>
                          <div className={styles.rowGap}>
                            {(["in_progress", "completed", "archived"] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                className={styles.btnGhost}
                                disabled={req.status === st}
                                onClick={async () => {
                                  await fetch("/api/requests", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: req.id, status: st }),
                                  });
                                  loadSectionData("requests");
                                }}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                      {!(notificationsResp?.requests?.length) && <p className={styles.mutedSmall}>No user requests.</p>}
                    </div>
                  </div>

                  <div className={styles.panel}>
                    <div className={styles.panelHead}><h3>Specialist Applications ({notificationsResp?.specialists?.length ?? 0})</h3></div>
                    <div className={styles.logList}>
                      {(notificationsResp?.specialists || []).map((sp: any) => (
                        <div key={sp.id} className={styles.logRow}>
                          <div>
                            <strong>{sp.name}</strong> · {sp.specialty}
                            <div className={styles.mutedSmall}>{sp.phone} · {sp.status}</div>
                          </div>
                          <div className={styles.rowGap}>
                            <button
                              type="button"
                              className={styles.btnOk}
                              disabled={sp.status === "approved"}
                              onClick={async () => {
                                await fetch("/api/specialist-applications", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: sp.id, status: "approved" }),
                                });
                                loadSectionData("tickets");
                              }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className={styles.btnDanger}
                              disabled={sp.status === "rejected"}
                              onClick={async () => {
                                await fetch("/api/specialist-applications", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: sp.id, status: "rejected" }),
                                });
                                loadSectionData("tickets");
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                      {!(notificationsResp?.specialists?.length) && <p className={styles.mutedSmall}>No specialist applications.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ---------- CLAUDE AI MANAGEMENT ---------- */}
            {section === "content-ai" && <ClaudeAiPanel onNotify={notify} />}

            {/* ---------- HAYLINGO MANAGEMENT ---------- */}
            {section === "content-haylingo" && <HayLingoAdminPanel onNotify={notify} />}

            {/* ---------- OTHER CONTENT SECTIONS ---------- */}
            {section.startsWith("content-") && section !== "content-ai" && section !== "content-haylingo" && (
              <div className={styles.grid2}>
                <div className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h3>Search & AI Engine</h3>
                    <button
                      type="button"
                      className={styles.btnGhost}
                      onClick={async () => {
                        const res = await fetch("/api/admin/cache", { method: "POST" });
                        const d = await res.json().catch(() => ({}));
                        notify(res.ok ? `Cleared ${d.cleared ?? 0} cache entries` : "Failed", !res.ok);
                        loadDashboard();
                      }}
                    >
                      Clear Search Cache
                    </button>
                  </div>
                  <dl className={styles.kvGrid}>
                    <div><dt>Queries</dt><dd className={styles.mono}>{s.search.totalQueries}</dd></div>
                    <div><dt>Cache Hit Rate</dt><dd className={styles.mono}>{s.search.cacheHitRate}%</dd></div>
                    <div><dt>p50 / p95</dt><dd className={styles.mono}>{s.search.p50Ms ?? "—"}ms / {s.search.p95Ms ?? "—"}ms</dd></div>
                    <div><dt>AI Providers Active</dt><dd className={styles.mono}>{s.search.aiProvidersConfigured} / {s.search.aiProvidersTotal}</dd></div>
                  </dl>
                </div>

                <div className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h3>KinoArm & Film ({s.kino.mode})</h3>
                    <div className={styles.rowGap}>
                      {(["sync", "health", "hygiene"] as const).map((act) => (
                        <button
                          key={act}
                          type="button"
                          className={styles.btnGhost}
                          onClick={async () => {
                            const res = await fetch("/api/kino/admin/import", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: act }),
                            });
                            const d = await res.json().catch(() => ({}));
                            notify(res.ok ? `KinoArm ${act} complete` : d.error || "Writable SQLite required", !res.ok);
                            loadDashboard();
                          }}
                        >
                          {act}
                        </button>
                      ))}
                    </div>
                  </div>
                  <dl className={styles.kvGrid}>
                    <div><dt>Movies</dt><dd className={styles.mono}>{s.kino.movies}</dd></div>
                    <div><dt>Series</dt><dd className={styles.mono}>{s.kino.series}</dd></div>
                    <div><dt>Active Sources</dt><dd className={styles.mono}>{s.kino.activeSources}</dd></div>
                    <div><dt>Broken Links</dt><dd className={styles.mono}>{s.kino.brokenLinks}</dd></div>
                  </dl>
                </div>

                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>HayLingo, GEN & Software Catalog</h3></div>
                  <div className={styles.rowGap}>
                    <button type="button" className={styles.btnGhost} onClick={() => openAppDetail("haylingo")}>Manage HayLingo</button>
                    <button type="button" className={styles.btnGhost} onClick={() => openAppDetail("genealogy")}>Manage RoyalArm GEN</button>
                    <button type="button" className={styles.btnGhost} onClick={() => openAppDetail("software")}>Manage Software Catalog</button>
                  </div>
                </div>
              </div>
            )}

            {/* ---------- SYSTEM (GITHUB / DEPLOYMENTS / BACKUPS / SETTINGS) ---------- */}
            {(section === "github" || section === "deployments" || section === "updates") && (
              <div className={styles.stack}>
                <div className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h3><GitBranch size={14} /> GitHub Repositories (RoyalArm001)</h3>
                    <span className={styles.pill}>{settingsResp?.github?.authenticated ? "Token Auth" : "Public API"}</span>
                  </div>
                  {settingsResp?.github?.available ? (
                    <DataTable
                      rows={settingsResp.github.repos}
                      rowKey={(r) => r.fullName}
                      searchPlaceholder="Search repositories…"
                      columns={[
                        { key: "name", label: "Repository", sortable: true, render: (r) => <a href={r.htmlUrl} target="_blank" rel="noreferrer" className={styles.mono}>{r.name}</a> },
                        { key: "defaultBranch", label: "Branch", render: (r) => <span className={styles.pill}>{r.defaultBranch}</span> },
                        { key: "homepage", label: "Homepage", render: (r) => r.homepage ? <a href={r.homepage} target="_blank" rel="noreferrer" className={styles.monoMuted}>{r.homepage}</a> : "—" },
                        { key: "pushedAt", label: "Last Push", sortable: true, render: (r) => <span className={styles.mutedSmall}>{fmtDate(r.pushedAt)}</span> },
                      ]}
                    />
                  ) : <p className={styles.mutedSmall}>{settingsResp?.github?.error || t.unavailable}</p>}
                </div>

                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Cloudflare Worker Deployments</h3></div>
                  {!settingsResp?.cloudflare?.configured ? (
                    <p className={styles.mutedSmall}>
                      <strong>{t.notConnected}</strong> — Set <code>CLOUDFLARE_API_TOKEN</code> and <code>CLOUDFLARE_ACCOUNT_ID</code> in Secrets to inspect and promote/rollback Worker deployments directly.
                    </p>
                  ) : (
                    <div className={styles.logList}>
                      {(settingsResp.cloudflare.deployments || []).map((d: any) => (
                        <div key={d.id} className={styles.logRow}>
                          <span className={styles.mono}>{d.id.slice(0, 8)}</span>
                          <span>{d.message || d.source}</span>
                          <span className={styles.mutedSmall}>{fmtDate(d.createdOn)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {section === "backups" && (
              <div className={styles.panel}>
                <div className={styles.panelHead}>
                  <h3>Backups & Recovery Snapshots</h3>
                  <button type="button" className={styles.btnPrimary} onClick={createBackupSnapshot}>
                    <Download size={13} /> Create & Download Safe Snapshot
                  </button>
                </div>
                {backupsResp?.note && <p className={styles.mutedSmall}>{backupsResp.note}</p>}
                <div className={styles.logList}>
                  {(backupsResp?.backups || []).map((b: any) => (
                    <div key={b.id} className={styles.logRow}>
                      <div>
                        <strong>{b.label}</strong>
                        <div className={styles.mutedSmall}>{b.scope} · {fmtBytes(b.sizeBytes)} · by {b.createdBy}</div>
                      </div>
                      <span className={styles.monoMuted}>{fmtDate(b.createdAt)}</span>
                    </div>
                  ))}
                  {!(backupsResp?.backups?.length) && <p className={styles.mutedSmall}>No backup snapshots recorded yet.</p>}
                </div>
              </div>
            )}

            {(section === "sys-settings" || section === "admin-settings") && (
              <div className={styles.grid2}>
                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Platform & cPanel Compatibility</h3></div>
                  <dl className={styles.kvGrid}>
                    <div><dt>Control Version</dt><dd className={styles.mono}>v2.0.0</dd></div>
                    <div><dt>Next.js Runtime</dt><dd className={styles.mono}>16.5.3</dd></div>
                    <div><dt>cPanel MySQL Bridge</dt><dd>{s.database.connected ? "Connected" : t.notConnected}</dd></div>
                    <div><dt>Docker / K8s Required</dt><dd>No (zero extra infra required)</dd></div>
                  </dl>
                </div>
                <div className={styles.panel}>
                  <div className={styles.panelHead}><h3>Current Administrator</h3></div>
                  <dl className={styles.kvGrid}>
                    <div><dt>Actor</dt><dd className={styles.mono}>{dashboard.principal?.actor}</dd></div>
                    <div><dt>RBAC Role</dt><dd><span className={`${styles.pill} ${styles.pillAccent}`}>{dashboard.principal?.role}</span></dd></div>
                    <div><dt>Auth Method</dt><dd>{dashboard.principal?.authType}</dd></div>
                    <div><dt>2FA Status</dt><dd>{s.security.admin2faEnabled ? "Enabled (TOTP)" : "Disabled (add ROYALARM_IT_ADMIN_TOTP_SECRET)"}</dd></div>
                  </dl>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} actions={paletteActions} placeholder={t.searchPlaceholder} />

      {addAppOpen && (
        <div className={styles.modalBackdrop} onClick={() => setAddAppOpen(false)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={createCustomApp}>
            <h3>Register New Application</h3>
            <label className={styles.field}><span>ID (slug)</span><input className={styles.input} placeholder="smarttech-pm" pattern="[a-z0-9._-]+" value={newApp.id} onChange={(e) => setNewApp((a) => ({ ...a, id: e.target.value }))} required /></label>
            <label className={styles.field}><span>Name</span><input className={styles.input} placeholder="SmartTech PM" value={newApp.name} onChange={(e) => setNewApp((a) => ({ ...a, name: e.target.value }))} required /></label>
            <label className={styles.field}><span>Public HTTPS URL</span><input className={styles.input} placeholder="https://bebest.am/" value={newApp.url} onChange={(e) => setNewApp((a) => ({ ...a, url: e.target.value }))} required /></label>
            <label className={styles.field}>
              <span>Category</span>
              <select className={styles.select} value={newApp.category} onChange={(e) => setNewApp((a) => ({ ...a, category: e.target.value }))}>
                <option value="core">core</option><option value="web">web</option><option value="media">media</option>
                <option value="education">education</option><option value="infrastructure">infrastructure</option><option value="external">external</option>
              </select>
            </label>
            <label className={styles.field}><span>GitHub Repo (optional)</span><input className={styles.input} placeholder="RoyalArm001/smarttech-pm" value={newApp.repo} onChange={(e) => setNewApp((a) => ({ ...a, repo: e.target.value }))} /></label>
            <div className={styles.modalActions}>
              <button type="button" className={styles.btnGhost} onClick={() => setAddAppOpen(false)}>{t.cancel}</button>
              <button type="submit" className={styles.btnPrimary}>{t.save}</button>
            </div>
          </form>
        </div>
      )}

      {confirmModal && (
        <div className={styles.modalBackdrop} onClick={() => setConfirmModal(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>{confirmModal.title}</h3>
            <p className={styles.mutedSmall}>{confirmModal.body}</p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.btnGhost} onClick={() => setConfirmModal(null)}>{t.cancel}</button>
              <button
                type="button"
                className={styles.btnDanger}
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {secretReveal && (
        <div className={styles.modalBackdrop} onClick={() => setSecretReveal(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>{secretReveal.title}</h3>
            <input className={`${styles.input} ${styles.mono}`} readOnly value={secretReveal.value} onFocus={(e) => e.target.select()} />
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => {
                  navigator.clipboard?.writeText(secretReveal.value).catch(() => {});
                  setSecretReveal(null);
                }}
              >
                Copy & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
