"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowLeft, ExternalLink, RefreshCw, Trash2 } from "lucide-react";
import styles from "../../../app/admin/admin.module.css";
import { LatencyLineChart } from "./Charts";

const APP_TABS = [
  { id: "overview", label: "Overview" },
  { id: "analytics", label: "Analytics" },
  { id: "users", label: "Users" },
  { id: "database", label: "Database" },
  { id: "content", label: "Content" },
  { id: "settings", label: "Settings" },
  { id: "security", label: "Security" },
  { id: "api", label: "API" },
  { id: "logs", label: "Logs" },
  { id: "deployments", label: "Deployments" },
] as const;

export function AppDetailView({
  app,
  onBack,
  onNotify,
  onRefreshParent,
  onConfirmAction,
  timeRange,
}: {
  app: any;
  onBack: () => void;
  onNotify: (text: string, isError?: boolean) => void;
  onRefreshParent: () => void;
  onConfirmAction: (title: string, body: string, fn: () => Promise<void>) => void;
  timeRange: string;
}) {
  const [tab, setTab] = useState<string>("overview");
  const [health, setHealth] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>(null);
  const [logsData, setLogsData] = useState<any>(null);
  const [deployData, setDeployData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [maintenance, setMaintenance] = useState(Boolean(app.maintenance));
  const [maintenanceNote, setMaintenanceNote] = useState(String(app.maintenanceNote || ""));
  const [registrationsOpen, setRegistrationsOpen] = useState(Boolean(app.registrationsOpen));
  const [flagsText, setFlagsText] = useState(JSON.stringify(app.featureFlags || {}, null, 2));
  const [configText, setConfigText] = useState(JSON.stringify(app.config || {}, null, 2));

  useEffect(() => {
    setMaintenance(Boolean(app.maintenance));
    setMaintenanceNote(String(app.maintenanceNote || ""));
    setRegistrationsOpen(Boolean(app.registrationsOpen));
    setFlagsText(JSON.stringify(app.featureFlags || {}, null, 2));
    setConfigText(JSON.stringify(app.config || {}, null, 2));
  }, [app]);

  const loadAppData = useCallback(async () => {
    setLoading(true);
    try {
      const [h, an, us, lg, dp] = await Promise.all([
        fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/health?tls=1`, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/analytics?range=${encodeURIComponent(timeRange)}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/users`, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/logs`, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/deployments`, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
      ]);
      if (h?.ok) setHealth(h.result);
      if (an?.ok) setAnalytics(an);
      if (us?.ok) setUsersData(us);
      if (lg?.ok) setLogsData(lg);
      if (dp?.ok) setDeployData(dp);
    } finally {
      setLoading(false);
    }
  }, [app.id, timeRange]);

  useEffect(() => {
    loadAppData();
  }, [loadAppData]);

  const runPersistedProbe = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/health`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.result) {
        setHealth(data.result);
        onNotify(`${app.name}: ${data.result.status.toUpperCase()} (${data.result.latencyMs}ms)`);
        loadAppData();
      } else {
        onNotify(data.error || "Health probe failed", true);
      }
    } finally {
      setLoading(false);
    }
  };

  const saveAppSettings = async () => {
    let featureFlags: Record<string, boolean> = {};
    let config: Record<string, string | number | boolean> = {};
    try {
      featureFlags = JSON.parse(flagsText || "{}");
      config = JSON.parse(configText || "{}");
    } catch {
      onNotify("Invalid JSON in Feature Flags or Config", true);
      return;
    }
    const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maintenance, maintenanceNote, registrationsOpen, featureFlags, config }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(data.error || "Failed to save settings", true);
      return;
    }
    onNotify(`Settings saved for ${app.name}`);
    onRefreshParent();
  };

  const clearAppCache = async () => {
    const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_cache" }),
    });
    const data = await res.json().catch(() => ({}));
    onNotify(res.ok ? `Cleared ${data.cleared ?? 0} cache entries` : data.error || "Cache clear unavailable", !res.ok);
  };

  const mutateAppUser = async (userId: number, action: string, extra?: Record<string, unknown>) => {
    const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/users`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, ...(extra || {}) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(data.error || "User action failed", true);
      return;
    }
    if (data.temporaryPassword) {
      onNotify(`Temporary password for #${userId}: ${data.temporaryPassword} (copy now — shown once)`);
    } else {
      onNotify("User updated successfully");
    }
    loadAppData();
  };

  const promoteVersion = async (versionId: string) => {
    const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/deployments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ versionId }),
    });
    const data = await res.json().catch(() => ({}));
    onNotify(res.ok ? `Promoted version ${versionId.slice(0, 8)}` : data.error || "Promote failed", !res.ok);
    if (res.ok) loadAppData();
  };

  return (
    <div className={styles.stack}>
      <div className={styles.subHeader}>
        <div className={styles.subHeaderLeft}>
          <button type="button" className={styles.btnGhost} onClick={onBack}>
            <ArrowLeft size={14} />
            Back
          </button>
          <div>
            <h2 className={styles.subTitle}>{app.name}</h2>
            <div className={styles.monoMuted}>
              {app.domain} · {app.category} · {app.repo || "external"}
            </div>
          </div>
        </div>
        <div className={styles.rowGap}>
          <button type="button" className={styles.btnPrimary} onClick={runPersistedProbe} disabled={loading}>
            <Activity size={14} />
            Probe & Record
          </button>
          <a href={app.url} target="_blank" rel="noreferrer" className={styles.btnGhost}>
            <ExternalLink size={14} />
            Open
          </a>
          {!app.builtIn && (
            <button
              type="button"
              className={styles.btnDanger}
              onClick={() =>
                onConfirmAction(`Delete ${app.name}?`, `Remove custom registry entry "${app.id}" (${app.domain}).`, async () => {
                  const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}`, { method: "DELETE" });
                  if (res.ok) {
                    onNotify(`Deleted ${app.name}`);
                    onRefreshParent();
                    onBack();
                  } else {
                    const d = await res.json().catch(() => ({}));
                    onNotify(d.error || "Delete failed", true);
                  }
                })
              }
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.tabBar} role="tablist">
        {APP_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`${styles.tabBtn} ${tab === t.id ? styles.tabBtnActive : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className={styles.grid2}>
          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <h3>Live Health Probe</h3>
              <button type="button" className={styles.btnGhost} onClick={loadAppData} disabled={loading}>
                <RefreshCw size={13} />
              </button>
            </div>
            {health ? (
              <dl className={styles.kvGrid}>
                <div><dt>Status</dt><dd><span className={`${styles.pill} ${health.status === "online" ? styles.pillOk : health.status === "degraded" ? styles.pillWarn : styles.pillErr}`}>{health.status.toUpperCase()}</span></dd></div>
                <div><dt>HTTP Status</dt><dd className={styles.mono}>{health.httpStatus || "ERR"}</dd></div>
                <div><dt>Response Time</dt><dd className={styles.mono}>{health.latencyMs} ms</dd></div>
                <div><dt>DB Connectivity</dt><dd>{health.dbConnectivity}</dd></div>
                <div><dt>API Check</dt><dd>{health.apiCheck ? `${health.apiCheck.ok ? "OK" : "FAIL"} (${health.apiCheck.status} · ${health.apiCheck.latencyMs}ms)` : "N/A"}</dd></div>
                <div><dt>SSL Expiry</dt><dd>{health.sslDaysRemaining !== null ? `${health.sslDaysRemaining} days` : "Unavailable on edge"}</dd></div>
              </dl>
            ) : (
              <p className={styles.mutedSmall}>Loading probe…</p>
            )}
          </div>
          <div className={styles.panel}>
            <div className={styles.panelHead}><h3>Configuration Summary</h3></div>
            <dl className={styles.kvGrid}>
              <div><dt>ID</dt><dd className={styles.mono}>{app.id}</dd></div>
              <div><dt>URL</dt><dd className={styles.mono}>{app.url}</dd></div>
              <div><dt>Maintenance</dt><dd><span className={`${styles.pill} ${maintenance ? styles.pillWarn : styles.pillOk}`}>{maintenance ? "ON" : "OFF"}</span></dd></div>
              <div><dt>Registrations</dt><dd>{app.supportsUsers ? (registrationsOpen ? "Open" : "Closed") : "N/A"}</dd></div>
              <div><dt>Search Indexing</dt><dd>{app.publicIndex ? "Public" : "noindex / Private"}</dd></div>
              <div><dt>Repository</dt><dd className={styles.mono}>{app.repo || "—"}</dd></div>
            </dl>
            {app.supportsCacheClear && (
              <div style={{ marginTop: 12 }}>
                <button type="button" className={styles.btnGhost} onClick={clearAppCache}>Clear Worker L1 Cache</button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h3>Response Time & Availability ({timeRange})</h3>
            <span className={styles.monoMuted}>
              {analytics?.metrics?.uptimePct !== null && analytics?.metrics?.uptimePct !== undefined
                ? `Uptime ${analytics.metrics.uptimePct}% · Avg ${analytics.metrics.avgLatencyMs}ms (${analytics.metrics.sampleCount} samples)`
                : "No persisted probe samples yet — click Probe & Record"}
            </span>
          </div>
          <LatencyLineChart data={analytics?.series || []} />
          <p className={styles.mutedSmall} style={{ marginTop: 10 }}>
            Page views / visits: <strong>Unavailable</strong> (requires Cloudflare Zone Analytics API token).
          </p>
        </div>
      )}

      {tab === "users" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h3>Application Users ({usersData?.users?.length ?? 0})</h3>
            <span className={styles.monoMuted}>{usersData?.mode || "—"}</span>
          </div>
          {!usersData?.supported ? (
            <p className={styles.mutedSmall}>{usersData?.note || "No user directory for this app."}</p>
          ) : !usersData.users?.length ? (
            <p className={styles.mutedSmall}>No users found.</p>
          ) : (
            <div className={styles.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr><th>ID</th><th>Account</th><th>Role / Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {usersData.users.map((u: any) => {
                    const dis = Number(u.disabled) === 1;
                    return (
                      <tr key={u.id}>
                        <td className={styles.mono}>#{u.id}</td>
                        <td><strong>{u.username || u.email}</strong><div className={styles.mutedSmall}>{u.email}</div></td>
                        <td>{u.role || "user"} · {dis ? "Suspended" : "Active"}</td>
                        <td className={styles.rowGap}>
                          {app.id === "genealogy" && (
                            <button type="button" className={styles.btnGhost} onClick={() => mutateAppUser(Number(u.id), "toggle_disabled", { disabled: !dis })}>
                              {dis ? "Enable" : "Suspend"}
                            </button>
                          )}
                          {(app.id === "genealogy" || app.id === "haylingo") && (
                            <button type="button" className={styles.btnGhost} onClick={() => mutateAppUser(Number(u.id), "reset_password")}>
                              Reset Pass
                            </button>
                          )}
                          <button
                            type="button"
                            className={styles.btnDanger}
                            onClick={() =>
                              onConfirmAction("Delete user?", `Permanently delete ${u.email || u.username} from ${app.id}?`, async () => {
                                const res = await fetch(`/api/v1/apps/${encodeURIComponent(app.id)}/users?userId=${encodeURIComponent(u.id)}`, { method: "DELETE" });
                                onNotify(res.ok ? "User deleted" : "Delete failed", !res.ok);
                                loadAppData();
                              })
                            }
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "database" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Database Mapping</h3></div>
          <dl className={styles.kvGrid}>
            <div><dt>Primary Store</dt><dd>{app.id === "kinoarm" || app.id === "film" ? "Static JSON / Optional SQLite" : app.id === "genealogy" || app.id === "haylingo" || app.id === "it" || app.id === "db-bridge" ? "cPanel MariaDB via db.royalarm.uk" : "Stateless Edge / Config"}</dd></div>
            <div><dt>Connectivity</dt><dd>{health?.dbConnectivity || "n/a"}</dd></div>
            <div><dt>Credentials Exposure</dt><dd>Server-only (zero frontend access)</dd></div>
          </dl>
        </div>
      )}

      {tab === "content" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Content & Runtime Adapter</h3></div>
          <p className={styles.mutedSmall}>
            {app.id === "search" || app.id === "translate"
              ? `In-memory Search Cache entries: ${analytics?.metrics?.searchStats?.cacheEntries ?? 0}, Hit rate: ${analytics?.metrics?.searchStats?.cacheHitRate ?? 0}%`
              : app.id === "kinoarm" || app.id === "film"
                ? "KinoArm / Film catalog is managed via the Content → KinoArm Management section."
                : app.id === "software"
                  ? "Software Catalog entries are statically pre-rendered from lib/shopData.js."
                  : `Application "${app.name}" content is served live at ${app.url}.`}
          </p>
        </div>
      )}

      {tab === "settings" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h3>Settings & Feature Flags</h3>
            <button type="button" className={styles.btnPrimary} onClick={saveAppSettings}>Save Settings</button>
          </div>
          <div className={styles.formStack}>
            <label className={styles.checkRow}>
              <input type="checkbox" checked={maintenance} onChange={(e) => setMaintenance(e.target.checked)} />
              <span>Maintenance Mode ({maintenance ? "ON" : "OFF"})</span>
            </label>
            <label className={styles.field}>
              <span>Maintenance Note</span>
              <input className={styles.input} value={maintenanceNote} onChange={(e) => setMaintenanceNote(e.target.value)} />
            </label>
            {app.supportsUsers && (
              <label className={styles.checkRow}>
                <input type="checkbox" checked={registrationsOpen} onChange={(e) => setRegistrationsOpen(e.target.checked)} />
                <span>Registrations Open</span>
              </label>
            )}
            <label className={styles.field}>
              <span>Feature Flags (JSON)</span>
              <textarea className={styles.textareaMono} rows={4} value={flagsText} onChange={(e) => setFlagsText(e.target.value)} />
            </label>
            <label className={styles.field}>
              <span>App Config (JSON)</span>
              <textarea className={styles.textareaMono} rows={4} value={configText} onChange={(e) => setConfigText(e.target.value)} />
            </label>
          </div>
        </div>
      )}

      {tab === "security" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Security Controls</h3></div>
          <dl className={styles.kvGrid}>
            <div><dt>HTTPS / HSTS</dt><dd>Enforced via Cloudflare + proxy.js</dd></div>
            <div><dt>CSP & Frame Guard</dt><dd>{app.id === "sysadmin" ? "DENY + frame-ancestors 'none'" : "SAMEORIGIN + CSP active"}</dd></div>
            <div><dt>Indexing Policy</dt><dd>{app.publicIndex ? "Indexable" : "noindex, nofollow"}</dd></div>
            <div><dt>SSRF Target Validation</dt><dd>Public HTTPS allowlist enforced</dd></div>
          </dl>
        </div>
      )}

      {tab === "api" && (
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Adapter API Endpoints</h3></div>
          <ul className={styles.plainList}>
            <li><code>GET /api/v1/apps/{app.id}</code> — Metadata & registry config</li>
            <li><code>GET / POST /api/v1/apps/{app.id}/health</code> — Deep HTTP/API/DB health probe</li>
            <li><code>GET / PATCH / DELETE /api/v1/apps/{app.id}/users</code> — User lifecycle</li>
            <li><code>GET / PUT /api/v1/apps/{app.id}/settings</code> — Maintenance, registrations, feature flags</li>
            <li><code>GET /api/v1/apps/{app.id}/analytics</code> — Latency & uptime history</li>
            <li><code>GET /api/v1/apps/{app.id}/logs</code> — Scoped incidents & audit log</li>
            <li><code>GET / POST /api/v1/apps/{app.id}/deployments</code> — GitHub commits & Cloudflare versions</li>
          </ul>
        </div>
      )}

      {tab === "logs" && (
        <div className={styles.grid2}>
          <div className={styles.panel}>
            <div className={styles.panelHead}><h3>Recent Health Incidents ({logsData?.incidents?.length ?? 0})</h3></div>
            {logsData?.incidents?.length ? (
              <div className={styles.logList}>
                {logsData.incidents.slice(0, 30).map((i: any) => (
                  <div key={i.id} className={styles.logRow}>
                    <span className={`${styles.pill} ${i.status === "online" ? styles.pillOk : i.status === "degraded" ? styles.pillWarn : styles.pillErr}`}>{i.status}</span>
                    <span className={styles.mono}>{i.http_status} · {i.latency_ms}ms</span>
                    <span className={styles.mutedSmall}>{i.checked_at}</span>
                  </div>
                ))}
              </div>
            ) : <p className={styles.mutedSmall}>No recorded incidents yet.</p>}
          </div>
          <div className={styles.panel}>
            <div className={styles.panelHead}><h3>Audit Events ({logsData?.auditLogs?.length ?? 0})</h3></div>
            {logsData?.auditLogs?.length ? (
              <div className={styles.logList}>
                {logsData.auditLogs.slice(0, 30).map((l: any) => (
                  <div key={l.id} className={styles.logRow}>
                    <strong>{l.action}</strong>
                    <span className={styles.mutedSmall}>{l.details} · {l.created_at}</span>
                  </div>
                ))}
              </div>
            ) : <p className={styles.mutedSmall}>No scoped audit logs.</p>}
          </div>
        </div>
      )}

      {tab === "deployments" && (
        <div className={styles.grid2}>
          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <h3>GitHub Commits ({app.repo || "N/A"})</h3>
              <span className={styles.monoMuted}>{app.branch || "main"}</span>
            </div>
            {deployData?.github?.available ? (
              <div className={styles.logList}>
                {deployData.github.commits.map((c: any) => (
                  <div key={c.sha} className={styles.logRow}>
                    <a href={c.htmlUrl} target="_blank" rel="noreferrer" className={styles.mono}>{c.shortSha}</a>
                    <span>{c.message}</span>
                    <span className={styles.mutedSmall}>{c.author}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.mutedSmall}>{deployData?.github?.error || "Repository not linked or GitHub API unavailable."}</p>
            )}
          </div>
          <div className={styles.panel}>
            <div className={styles.panelHead}><h3>Cloudflare Worker Deployments</h3></div>
            {!deployData?.cloudflare?.configured ? (
              <p className={styles.mutedSmall}>
                <strong>Not Connected</strong> — add <code>CLOUDFLARE_API_TOKEN</code> and <code>CLOUDFLARE_ACCOUNT_ID</code> in Secrets to view and rollback Worker deployments directly here.
              </p>
            ) : deployData.cloudflare.deployments?.length ? (
              <div className={styles.logList}>
                {deployData.cloudflare.deployments.map((d: any) => {
                  const vId = d.versions?.[0]?.versionId || "";
                  return (
                    <div key={d.id} className={styles.logRow}>
                      <span className={styles.mono}>{d.id.slice(0, 8)}</span>
                      <span className={styles.mutedSmall}>{d.source} · {d.createdOn}</span>
                      {vId && (
                        <button type="button" className={styles.btnGhost} onClick={() => promoteVersion(vId)}>
                          Promote / Rollback
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={styles.mutedSmall}>{deployData?.cloudflare?.error || "No deployments found."}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
