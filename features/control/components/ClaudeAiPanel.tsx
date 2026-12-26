"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, CheckCircle2, Play, Power, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import styles from "../../../app/admin/admin.module.css";

export function ClaudeAiPanel({
  onNotify,
}: {
  onNotify: (text: string, isError?: boolean) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPrompt, setTaskPrompt] = useState("");
  const [selectedTools, setSelectedTools] = useState<string[]>(["check_app_status", "query_approved_stats"]);
  const [dailyBudget, setDailyBudget] = useState("5");
  const [monthlyBudget, setMonthlyBudget] = useState("50");
  const [guestLimit, setGuestLimit] = useState("5");
  const [regLimit, setRegLimit] = useState("40");
  const [defaultModel, setDefaultModel] = useState("claude-sonnet-4-6");
  const [haylingoModel, setHaylingoModel] = useState("claude-haiku-4-5");

  const load = useCallback(async (probe = false) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/v1/ai${probe ? "?probe=1" : ""}`, { cache: "no-store" });
      const d = await r.json();
      if (r.ok && d.ok) {
        setData(d);
        if (d.config) {
          setDailyBudget(String(d.config.dailyBudgetUsd ?? 5));
          setMonthlyBudget(String(d.config.monthlyBudgetUsd ?? 50));
          setGuestLimit(String(d.config.guestDailyRequests ?? 5));
          setRegLimit(String(d.config.registeredDailyRequests ?? 40));
          setDefaultModel(String(d.config.defaultModel || "claude-sonnet-4-6"));
          setHaylingoModel(String(d.config.haylingoModel || "claude-haiku-4-5"));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const saveConfig = async (patch: Record<string, unknown>, msg = "Claude Gateway settings saved") => {
    const r = await fetch("/api/v1/ai", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = await r.json().catch(() => ({}));
    onNotify(r.ok && d.ok ? msg : d.error || "Failed to save settings", !(r.ok && d.ok));
    if (r.ok) void load(false);
  };

  const runTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskPrompt.trim()) return;
    setLoading(true);
    try {
      const r = await fetch("/api/v1/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_task",
          title: taskTitle.trim() || taskPrompt.slice(0, 60),
          prompt: taskPrompt.trim(),
          tools: selectedTools,
          model: defaultModel,
        }),
      });
      const d = await r.json().catch(() => ({}));
      onNotify(
        r.ok && d.ok ? `Task ${d.task?.id}: ${d.task?.status}` : d.error || "Task execution failed",
        !(r.ok && d.ok),
      );
      setTaskTitle("");
      setTaskPrompt("");
      void load(false);
    } finally {
      setLoading(false);
    }
  };

  const resolveApproval = async (taskId: string, decision: "approve_task" | "cancel_task") => {
    const r = await fetch("/api/v1/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: decision, taskId }),
    });
    const d = await r.json().catch(() => ({}));
    onNotify(r.ok && d.ok ? `Task ${taskId}: ${d.task?.status}` : d.error || "Action failed", !(r.ok && d.ok));
    void load(false);
  };

  const cfg = data?.config;
  const usage = data?.usage;

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Claude API Status</span>
          <strong className={styles.kpiValue}>{data?.configured ? "Configured" : "Not Connected"}</strong>
          <span className={styles.kpiMeta}>
            {data?.connection ? (data.connection.connected ? `OK · ${data.connection.latencyMs}ms` : data.connection.error) : "ANTHROPIC_API_KEY"}
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Gateway Switch</span>
          <strong className={styles.kpiValue}>{cfg?.enabled ? "ENABLED" : "DISABLED"}</strong>
          <span className={styles.kpiMeta}>Circuit: {data?.circuit?.state || "closed"}</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Today Requests / Cost</span>
          <strong className={styles.kpiValue}>{usage ? `$${Number(usage.today.costUsd).toFixed(4)}` : "—"}</strong>
          <span className={styles.kpiMeta}>{usage ? `${usage.today.requests} req · ${usage.today.tokensIn + usage.today.tokensOut} tok` : "—"}</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Month Cost / Limit</span>
          <strong className={styles.kpiValue}>{usage ? `$${Number(usage.month.costUsd).toFixed(4)}` : "—"}</strong>
          <span className={styles.kpiMeta}>Limit: ${cfg?.monthlyBudgetUsd ?? 50}/mo</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Pending Approvals</span>
          <strong className={styles.kpiValue}>{data?.pendingApprovals?.length ?? 0}</strong>
          <span className={styles.kpiMeta}>Restricted tools gated</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>AI Security Events</span>
          <strong className={styles.kpiValue}>{data?.securityLogs?.length ?? 0}</strong>
          <span className={styles.kpiMeta}>Prompt & tool guards</span>
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h3><Bot size={14} style={{ display: "inline", marginRight: 6 }} />Gateway Controls, Budgets & Emergency Kill-Switch</h3>
          <div className={styles.rowGap}>
            <button type="button" className={styles.btnGhost} onClick={() => load(true)} disabled={loading}>
              <RefreshCw size={13} /> Test API Connection
            </button>
            <button
              type="button"
              className={cfg?.enabled ? styles.btnDanger : styles.btnOk}
              onClick={() => saveConfig({ enabled: !cfg?.enabled }, !cfg?.enabled ? "Claude AI ENABLED" : "Emergency AI Disable Switch ACTIVATED")}
            >
              <Power size={13} /> {cfg?.enabled ? "Emergency Disable AI" : "Re-Enable AI"}
            </button>
          </div>
        </div>

        <div className={styles.grid3}>
          <label className={styles.field}>
            <span>Default Model</span>
            <select value={defaultModel} onChange={(e) => setDefaultModel(e.target.value)} className={styles.input}>
              {(data?.models || []).map((m: any) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>HayLingo AI Teacher Model</span>
            <select value={haylingoModel} onChange={(e) => setHaylingoModel(e.target.value)} className={styles.input}>
              {(data?.models || []).map((m: any) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Daily / Monthly Budget (USD)</span>
            <div className={styles.rowGap}>
              <input type="number" step="0.5" min="0" value={dailyBudget} onChange={(e) => setDailyBudget(e.target.value)} className={styles.input} />
              <input type="number" step="1" min="0" value={monthlyBudget} onChange={(e) => setMonthlyBudget(e.target.value)} className={styles.input} />
            </div>
          </label>
          <label className={styles.field}>
            <span>HayLingo Guest Daily Limit</span>
            <input type="number" min="0" max="50" value={guestLimit} onChange={(e) => setGuestLimit(e.target.value)} className={styles.input} />
          </label>
          <label className={styles.field}>
            <span>HayLingo Registered Daily Limit</span>
            <input type="number" min="1" max="500" value={regLimit} onChange={(e) => setRegLimit(e.target.value)} className={styles.input} />
          </label>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() =>
                saveConfig({
                  defaultModel,
                  haylingoModel,
                  dailyBudgetUsd: Number(dailyBudget),
                  monthlyBudgetUsd: Number(monthlyBudget),
                  guestDailyRequests: Number(guestLimit),
                  registeredDailyRequests: Number(regLimit),
                })
              }
            >
              Save Budgets & Models
            </button>
          </div>
        </div>
      </div>

      <div className={styles.grid2}>
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Tool Permissions Matrix</h3></div>
          <div className={styles.logList}>
            {(data?.tools || []).map((tool: any) => (
              <div key={tool.name} className={styles.logRow}>
                <div style={{ flex: 1 }}>
                  <div className={styles.mono}>{tool.name}</div>
                  <div className={styles.mutedSmall}>{tool.description}</div>
                </div>
                <span className={`${styles.pill} ${tool.requiresApproval ? styles.pillWarn : styles.pillOk}`}>
                  {tool.requiresApproval ? "Approval Req" : "Read/Safe"}
                </span>
                <button
                  type="button"
                  className={tool.enabled ? styles.btnOk : styles.btnGhost}
                  onClick={() => {
                    const nextTools = { ...(cfg?.toolPermissions || {}) };
                    nextTools[tool.name] = { enabled: !tool.enabled, requiresApproval: tool.requiresApproval };
                    void saveConfig({ toolPermissions: nextTools }, `Tool ${tool.name}: ${!tool.enabled ? "ON" : "OFF"}`);
                  }}
                >
                  {tool.enabled ? "Enabled" : "Disabled"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Run Controlled Claude Task</h3></div>
          <form onSubmit={runTask} className={styles.stack}>
            <input
              type="text"
              placeholder="Task title (e.g., Ecosystem health report)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className={styles.input}
            />
            <textarea
              rows={3}
              required
              placeholder="Describe the task for Claude (restricted tools will pause for admin approval)…"
              value={taskPrompt}
              onChange={(e) => setTaskPrompt(e.target.value)}
              className={styles.input}
            />
            <div className={styles.rowGap} style={{ flexWrap: "wrap" }}>
              {(data?.tools || []).map((tool: any) => {
                const checked = selectedTools.includes(tool.name);
                return (
                  <label key={tool.name} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedTools((prev) => (checked ? prev.filter((x) => x !== tool.name) : [...prev, tool.name]))
                      }
                    />
                    <span className={styles.mono}>{tool.name}</span>
                  </label>
                );
              })}
            </div>
            <button type="submit" className={styles.btnPrimary} disabled={loading}>
              <Play size={13} /> Execute Task
            </button>
          </form>
        </div>
      </div>

      {data?.pendingApprovals?.length > 0 && (
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Awaiting Administrator Approval ({data.pendingApprovals.length})</h3></div>
          <div className={styles.logList}>
            {data.pendingApprovals.map((t: any) => (
              <div key={t.id} className={styles.logRow}>
                <div style={{ flex: 1 }}>
                  <strong>{t.title}</strong> <span className={styles.monoMuted}>({t.id})</span>
                  <div className={styles.mutedSmall}>{t.prompt}</div>
                </div>
                <button type="button" className={styles.btnOk} onClick={() => resolveApproval(t.id, "approve_task")}>
                  <CheckCircle2 size={13} /> Approve
                </button>
                <button type="button" className={styles.btnDanger} onClick={() => resolveApproval(t.id, "cancel_task")}>
                  <XCircle size={13} /> Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.grid2}>
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Task History ({data?.tasks?.length ?? 0})</h3></div>
          <div className={styles.logList}>
            {(data?.tasks || []).length === 0 ? (
              <p className={styles.mutedSmall}>No Claude tasks executed yet.</p>
            ) : (
              data.tasks.map((t: any) => (
                <div key={t.id} className={styles.logRow}>
                  <div style={{ flex: 1 }}>
                    <strong>{t.title}</strong> <span className={styles.monoMuted}>{t.model}</span>
                    <div className={styles.mutedSmall}>{t.errorText || (t.resultText || "").slice(0, 160)}</div>
                  </div>
                  <span className={`${styles.pill} ${t.status === "completed" ? styles.pillOk : t.status === "awaiting_approval" ? styles.pillWarn : styles.pillErr}`}>
                    {t.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHead}><h3><ShieldAlert size={14} style={{ display: "inline", marginRight: 6 }} />AI Security Logs</h3></div>
          <div className={styles.logList}>
            {(data?.securityLogs || []).length === 0 ? (
              <p className={styles.mutedSmall}>No AI security incidents recorded.</p>
            ) : (
              data.securityLogs.map((l: any, idx: number) => (
                <div key={idx} className={styles.logRow}>
                  <span className={`${styles.pill} ${l.severity === "high" ? styles.pillErr : styles.pillWarn}`}>{l.eventType}</span>
                  <span className={styles.mutedSmall} style={{ flex: 1 }}>{l.details}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
