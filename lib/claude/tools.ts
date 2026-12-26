import "server-only";
import { randomUUID } from "node:crypto";
import type Anthropic from "@anthropic-ai/sdk";
import { callMainDb, isMainDbConfigured } from "../main-db";
import { fetchRoyalArmRepos, fetchRepoCommits } from "../control/github";
import { probeAllApps } from "../control/monitoring";
import { listControlApps } from "../control/registry";
import { clearSearchCache } from "../search/cache";
import { translateText } from "../translate";
import {
  ClaudeToolId,
  getClaudeGatewayConfig,
} from "./config";
import { logClaudeSecurityEvent, runClaudeMessage } from "./gateway";

export type ClaudeTaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "awaiting_approval"
  | "cancelled";

export interface ClaudeTaskToolCall {
  tool: ClaudeToolId;
  input: Record<string, unknown>;
  requiresApproval: boolean;
  executed: boolean;
  output?: unknown;
  error?: string;
}

export interface ClaudeTaskRecord {
  id: string;
  actor: string;
  appId: string;
  title: string;
  prompt: string;
  status: ClaudeTaskStatus;
  model: string;
  requestedTools: ClaudeToolId[];
  toolCalls: ClaudeTaskToolCall[];
  resultText: string | null;
  errorText: string;
  approvedBy: string;
  approvedAt: string | null;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  createdAt: string;
  updatedAt: string;
}

const memTasks = new Map<string, ClaudeTaskRecord>();

export const CLAUDE_TOOL_DEFINITIONS: Record<
  ClaudeToolId,
  {
    name: ClaudeToolId;
    description: string;
    requiresApproval: boolean;
    adminOnly: boolean;
    inputSchema: Anthropic.Messages.Tool.InputSchema;
  }
> = {
  check_app_status: {
    name: "check_app_status",
    description: "Run live HTTP/API health probes across registered RoyalArm ecosystem applications.",
    requiresApproval: false,
    adminOnly: true,
    inputSchema: { type: "object", properties: { appId: { type: "string", description: "Optional specific app ID" } } },
  },
  read_github_repos: {
    name: "read_github_repos",
    description: "Read public repositories and recent commits for RoyalArm001 on GitHub.",
    requiresApproval: false,
    adminOnly: true,
    inputSchema: { type: "object", properties: { repo: { type: "string", description: "Optional repo name (e.g. RoyalArmInfo)" } } },
  },
  query_approved_stats: {
    name: "query_approved_stats",
    description: "Read aggregate non-PII ecosystem row counts from the approved MySQL bridge stats action.",
    requiresApproval: false,
    adminOnly: true,
    inputSchema: { type: "object", properties: {} },
  },
  translate_text: {
    name: "translate_text",
    description: "Translate text between Armenian (hy), English (en), and Russian (ru).",
    requiresApproval: false,
    adminOnly: false,
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string" },
        source: { type: "string" },
        target: { type: "string" },
      },
      required: ["text", "target"],
    },
  },
  create_learning_exercise: {
    name: "create_learning_exercise",
    description: "Build a structured CEFR A1-C2 English learning exercise with Armenian explanations.",
    requiresApproval: false,
    adminOnly: false,
    inputSchema: {
      type: "object",
      properties: {
        level: { type: "string" },
        topic: { type: "string" },
      },
      required: ["level", "topic"],
    },
  },
  analyze_text: {
    name: "analyze_text",
    description: "Analyze text or source code structure for quality, security, and grammar notes.",
    requiresApproval: false,
    adminOnly: false,
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  clear_search_cache: {
    name: "clear_search_cache",
    description: "Clear the in-memory RoyalArm Search L1 cache (REQUIRES ADMIN APPROVAL).",
    requiresApproval: true,
    adminOnly: true,
    inputSchema: { type: "object", properties: {} },
  },
  toggle_app_maintenance: {
    name: "toggle_app_maintenance",
    description: "Enable or disable maintenance mode on a registered RoyalArm application (REQUIRES ADMIN APPROVAL).",
    requiresApproval: true,
    adminOnly: true,
    inputSchema: {
      type: "object",
      properties: {
        appId: { type: "string" },
        maintenance: { type: "boolean" },
      },
      required: ["appId", "maintenance"],
    },
  },
};

export function isValidToolId(name: string): name is ClaudeToolId {
  return Object.prototype.hasOwnProperty.call(CLAUDE_TOOL_DEFINITIONS, name);
}

/**
 * Enforces strict permission checks so neither Claude nor non-admin callers
 * can invoke disallowed tools or bypass administrator approval.
 */
export async function authorizeToolCall(args: {
  toolName: string;
  isAdminCaller: boolean;
  approvedByAdmin?: boolean;
}): Promise<{ allowed: boolean; requiresApproval: boolean; reason?: string }> {
  if (!isValidToolId(args.toolName)) {
    return { allowed: false, requiresApproval: false, reason: "UNKNOWN_OR_UNSANCTIONED_TOOL" };
  }
  const def = CLAUDE_TOOL_DEFINITIONS[args.toolName];
  if (def.adminOnly && !args.isAdminCaller) {
    return { allowed: false, requiresApproval: false, reason: "ADMIN_PRIVILEGE_REQUIRED" };
  }
  const cfg = await getClaudeGatewayConfig();
  const perm = cfg.toolPermissions[args.toolName];
  if (!perm?.enabled) {
    return { allowed: false, requiresApproval: false, reason: "TOOL_DISABLED_IN_CONTROL" };
  }
  const needsApproval = def.requiresApproval || perm.requiresApproval;
  if (needsApproval && !args.approvedByAdmin) {
    return { allowed: false, requiresApproval: true, reason: "ADMIN_APPROVAL_REQUIRED" };
  }
  return { allowed: true, requiresApproval: needsApproval };
}

export async function executeAuthorizedTool(
  toolName: ClaudeToolId,
  input: Record<string, unknown>,
  ctx: { isAdminCaller: boolean; approvedByAdmin: boolean; actor: string; ip?: string },
): Promise<{ ok: boolean; output?: unknown; error?: string; awaitingApproval?: boolean }> {
  const auth = await authorizeToolCall({
    toolName,
    isAdminCaller: ctx.isAdminCaller,
    approvedByAdmin: ctx.approvedByAdmin,
  });
  if (!auth.allowed) {
    if (auth.requiresApproval) {
      return { ok: false, awaitingApproval: true, error: "Administrator approval required before executing this tool." };
    }
    await logClaudeSecurityEvent({
      eventType: "ai.tool_execution_denied",
      severity: "high",
      appId: "control",
      actor: ctx.actor,
      ip: ctx.ip || "",
      details: `Denied tool "${toolName}": ${auth.reason}`,
    });
    return { ok: false, error: `Tool denied: ${auth.reason}` };
  }

  switch (toolName) {
    case "check_app_status": {
      const reg = await listControlApps();
      const appId = typeof input.appId === "string" ? input.appId.trim() : "";
      const targetApps = appId ? reg.apps.filter((a) => a.id === appId) : reg.apps;
      const results = await probeAllApps(targetApps);
      const online = results.filter((r) => r.status === "online").length;
      return {
        ok: true,
        output: {
          online,
          total: results.length,
          results: results.map((r) => ({ appId: r.appId, status: r.status, httpStatus: r.httpStatus, latencyMs: r.latencyMs })),
        },
      };
    }
    case "read_github_repos": {
      const repo = typeof input.repo === "string" && input.repo.trim() ? input.repo.trim() : "";
      if (repo) {
        const commits = await fetchRepoCommits(`RoyalArm001/${repo.replace(/[^a-zA-Z0-9._-]/g, "")}`, "main", 8);
        return { ok: true, output: commits };
      }
      const repos = await fetchRoyalArmRepos();
      return { ok: true, output: repos };
    }
    case "query_approved_stats": {
      if (!isMainDbConfigured()) return { ok: true, output: { connected: false } };
      const stats = await callMainDb("admin.stats");
      return { ok: true, output: { connected: true, counts: stats.counts || {} } };
    }
    case "translate_text": {
      const text = String(input.text || "").slice(0, 1000);
      const source = typeof input.source === "string" ? input.source : "auto";
      const target = typeof input.target === "string" ? input.target : "hy";
      const res = await translateText({ text, source, target });
      return { ok: true, output: res };
    }
    case "create_learning_exercise": {
      return {
        ok: true,
        output: {
          level: String(input.level || "A1"),
          topic: String(input.topic || "General English"),
          format: "multiple-choice + sentence correction",
        },
      };
    }
    case "analyze_text": {
      const txt = String(input.text || "").slice(0, 3000);
      return { ok: true, output: { charCount: txt.length, wordCount: txt.split(/\s+/).filter(Boolean).length } };
    }
    case "clear_search_cache": {
      const cleared = clearSearchCache();
      return { ok: true, output: { cleared } };
    }
    case "toggle_app_maintenance": {
      const appId = String(input.appId || "").replace(/[^a-z0-9._-]/gi, "");
      const maintenance = Boolean(input.maintenance);
      if (!appId) return { ok: false, error: "Invalid appId" };
      if (!isMainDbConfigured()) return { ok: false, error: "Main DB not connected" };
      await callMainDb("control.apps.upsert", { id: appId, name: appId, maintenance });
      return { ok: true, output: { appId, maintenance } };
    }
    default:
      return { ok: false, error: "Unsupported tool" };
  }
}

async function persistTask(task: ClaudeTaskRecord): Promise<void> {
  memTasks.set(task.id, task);
  if (isMainDbConfigured()) {
    try {
      await callMainDb("claude.tasks.upsert", task);
    } catch {}
  }
}

export async function listClaudeTasks(statusFilter?: string): Promise<ClaudeTaskRecord[]> {
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("claude.tasks.list", { status: statusFilter || "", limit: 100 });
      if (res?.ok && Array.isArray(res.tasks)) {
        return res.tasks.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          actor: String(r.actor || ""),
          appId: String(r.app_id || "control"),
          title: String(r.title || ""),
          prompt: String(r.prompt || ""),
          status: String(r.status || "pending") as ClaudeTaskStatus,
          model: String(r.model || ""),
          requestedTools: JSON.parse(String(r.requested_tools_json || "[]")),
          toolCalls: JSON.parse(String(r.tool_calls_json || "[]")),
          resultText: r.result_text != null ? String(r.result_text) : null,
          errorText: String(r.error_text || ""),
          approvedBy: String(r.approved_by || ""),
          approvedAt: r.approved_at ? String(r.approved_at) : null,
          tokensIn: Number(r.tokens_in || 0),
          tokensOut: Number(r.tokens_out || 0),
          costUsd: Number(r.cost_usd || 0),
          createdAt: String(r.created_at || ""),
          updatedAt: String(r.updated_at || ""),
        }));
      }
    } catch {}
  }
  const arr = Array.from(memTasks.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return statusFilter ? arr.filter((t) => t.status === statusFilter) : arr;
}

export async function getClaudeTask(id: string): Promise<ClaudeTaskRecord | null> {
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("claude.tasks.get", { id });
      if (res?.ok && res.task) {
        const r = res.task as Record<string, unknown>;
        return {
          id: String(r.id),
          actor: String(r.actor || ""),
          appId: String(r.app_id || "control"),
          title: String(r.title || ""),
          prompt: String(r.prompt || ""),
          status: String(r.status || "pending") as ClaudeTaskStatus,
          model: String(r.model || ""),
          requestedTools: JSON.parse(String(r.requested_tools_json || "[]")),
          toolCalls: JSON.parse(String(r.tool_calls_json || "[]")),
          resultText: r.result_text != null ? String(r.result_text) : null,
          errorText: String(r.error_text || ""),
          approvedBy: String(r.approved_by || ""),
          approvedAt: r.approved_at ? String(r.approved_at) : null,
          tokensIn: Number(r.tokens_in || 0),
          tokensOut: Number(r.tokens_out || 0),
          costUsd: Number(r.cost_usd || 0),
          createdAt: String(r.created_at || ""),
          updatedAt: String(r.updated_at || ""),
        };
      }
    } catch {}
  }
  return memTasks.get(id) || null;
}

export async function createAndRunClaudeTask(args: {
  actor: string;
  ip?: string;
  appId?: string;
  title: string;
  prompt: string;
  requestedTools?: string[];
  model?: string;
}): Promise<ClaudeTaskRecord> {
  const now = new Date().toISOString();
  const cfg = await getClaudeGatewayConfig();
  const validTools = (args.requestedTools || []).filter(isValidToolId);
  const task: ClaudeTaskRecord = {
    id: `task_${randomUUID().slice(0, 12)}`,
    actor: args.actor,
    appId: args.appId || "control",
    title: args.title.trim().slice(0, 180) || "Claude Task",
    prompt: args.prompt.trim().slice(0, 6000),
    status: "running",
    model: args.model || cfg.defaultModel,
    requestedTools: validTools,
    toolCalls: [],
    resultText: null,
    errorText: "",
    approvedBy: "",
    approvedAt: null,
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    createdAt: now,
    updatedAt: now,
  };
  await persistTask(task);

  const anthropicTools: Anthropic.Messages.Tool[] = validTools
    .filter((tid) => cfg.toolPermissions[tid]?.enabled)
    .map((tid) => ({
      name: tid,
      description: CLAUDE_TOOL_DEFINITIONS[tid].description,
      input_schema: CLAUDE_TOOL_DEFINITIONS[tid].inputSchema,
    }));

  const first = await runClaudeMessage({
    appId: task.appId,
    actor: task.actor,
    ip: args.ip,
    endpoint: "claude.task",
    model: task.model,
    system: [
      "You are the RoyalArm Control AI Operations Assistant.",
      "SECURITY RULES: Never output secrets, passwords, tokens, or raw SQL.",
      "Only invoke provided tools when needed. Never fabricate metrics or statuses.",
    ].join("\n"),
    messages: [{ role: "user", content: task.prompt }],
    tools: anthropicTools,
  });

  task.tokensIn += first.tokensIn;
  task.tokensOut += first.tokensOut;
  task.costUsd = Number((task.costUsd + first.costUsd).toFixed(6));

  if (!first.ok) {
    task.status = "failed";
    task.errorText = first.error || "Claude execution failed";
    task.updatedAt = new Date().toISOString();
    await persistTask(task);
    return task;
  }

  let needsApproval = false;
  const toolSummaries: string[] = [];

  for (const tu of first.toolUses) {
    if (!isValidToolId(tu.name)) {
      task.toolCalls.push({
        tool: "analyze_text",
        input: tu.input,
        requiresApproval: false,
        executed: false,
        error: `Blocked unsanctioned tool: ${tu.name}`,
      });
      continue;
    }
    const exec = await executeAuthorizedTool(tu.name, tu.input, {
      isAdminCaller: true,
      approvedByAdmin: false,
      actor: task.actor,
      ip: args.ip,
    });
    if (exec.awaitingApproval) {
      needsApproval = true;
      task.toolCalls.push({
        tool: tu.name,
        input: tu.input,
        requiresApproval: true,
        executed: false,
      });
    } else if (exec.ok) {
      task.toolCalls.push({
        tool: tu.name,
        input: tu.input,
        requiresApproval: false,
        executed: true,
        output: exec.output,
      });
      toolSummaries.push(`[${tu.name}] ${JSON.stringify(exec.output).slice(0, 1200)}`);
    } else {
      task.toolCalls.push({
        tool: tu.name,
        input: tu.input,
        requiresApproval: false,
        executed: false,
        error: exec.error,
      });
    }
  }

  if (needsApproval) {
    task.status = "awaiting_approval";
    task.resultText = first.text || "Task paused awaiting administrator approval for restricted action tool(s).";
    task.updatedAt = new Date().toISOString();
    await persistTask(task);
    return task;
  }

  if (toolSummaries.length > 0 && !first.text) {
    const synthesis = await runClaudeMessage({
      appId: task.appId,
      actor: task.actor,
      ip: args.ip,
      endpoint: "claude.task.synthesis",
      model: task.model,
      system: "Summarize the verified tool outputs accurately and concisely. Never invent data.",
      messages: [{ role: "user", content: `Original task: ${task.prompt}\n\nTool outputs:\n${toolSummaries.join("\n\n")}` }],
    });
    task.tokensIn += synthesis.tokensIn;
    task.tokensOut += synthesis.tokensOut;
    task.costUsd = Number((task.costUsd + synthesis.costUsd).toFixed(6));
    task.resultText = synthesis.ok ? synthesis.text : toolSummaries.join("\n");
  } else {
    task.resultText = first.text || toolSummaries.join("\n") || "Completed.";
  }

  task.status = "completed";
  task.updatedAt = new Date().toISOString();
  await persistTask(task);
  return task;
}

export async function resolveTaskApproval(args: {
  taskId: string;
  decision: "approve" | "cancel";
  adminActor: string;
  ip?: string;
}): Promise<ClaudeTaskRecord | null> {
  const task = await getClaudeTask(args.taskId);
  if (!task) return null;
  if (args.decision === "cancel") {
    task.status = "cancelled";
    task.approvedBy = args.adminActor;
    task.approvedAt = new Date().toISOString();
    task.updatedAt = task.approvedAt;
    await persistTask(task);
    return task;
  }
  if (task.status !== "awaiting_approval") return task;

  task.approvedBy = args.adminActor;
  task.approvedAt = new Date().toISOString();
  const outputs: string[] = [];

  for (const tc of task.toolCalls) {
    if (tc.requiresApproval && !tc.executed) {
      const exec = await executeAuthorizedTool(tc.tool, tc.input, {
        isAdminCaller: true,
        approvedByAdmin: true,
        actor: args.adminActor,
        ip: args.ip,
      });
      tc.executed = exec.ok;
      tc.output = exec.output;
      tc.error = exec.error;
      outputs.push(`[${tc.tool}] ${exec.ok ? JSON.stringify(exec.output) : exec.error}`);
    }
  }

  task.status = task.toolCalls.some((tc) => tc.error) ? "failed" : "completed";
  task.resultText = [task.resultText, ...outputs].filter(Boolean).join("\n\n");
  task.updatedAt = new Date().toISOString();
  await persistTask(task);
  return task;
}
