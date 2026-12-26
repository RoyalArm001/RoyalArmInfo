import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { callMainDb, isMainDbConfigured } from "../main-db";
import { detectPromptInjection, sanitizePromptInput } from "../security";
import {
  CLAUDE_MODELS,
  estimateClaudeCostUsd,
  getClaudeGatewayConfig,
  isAnthropicConfigured,
} from "./config";

export interface ClaudeUsageRecord {
  appId: string;
  actor: string;
  model: string;
  endpoint: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  latencyMs: number;
  status: "ok" | "error" | "blocked" | "circuit_open";
  errorCode: string;
  createdAt: string;
}

export interface ClaudeSecurityEvent {
  eventType: string;
  severity: "low" | "medium" | "high" | "critical";
  appId: string;
  actor: string;
  ip: string;
  details: string;
  createdAt: string;
}

// Circuit breaker state so upstream Claude outages never impact core apps
const circuit = {
  consecutiveFailures: 0,
  openUntil: 0,
  lastError: "",
};

const memUsage: ClaudeUsageRecord[] = [];
const memSecurityLogs: ClaudeSecurityEvent[] = [];

export function getCircuitState() {
  const now = Date.now();
  return {
    state: circuit.openUntil > now ? "open" : "closed",
    consecutiveFailures: circuit.consecutiveFailures,
    reopensInSec: circuit.openUntil > now ? Math.ceil((circuit.openUntil - now) / 1000) : 0,
    lastError: circuit.lastError || null,
  };
}

export async function logClaudeSecurityEvent(ev: Omit<ClaudeSecurityEvent, "createdAt">): Promise<void> {
  const full: ClaudeSecurityEvent = { ...ev, details: ev.details.slice(0, 480), createdAt: new Date().toISOString() };
  memSecurityLogs.unshift(full);
  if (memSecurityLogs.length > 120) memSecurityLogs.length = 120;
  if (isMainDbConfigured()) {
    try {
      await callMainDb("claude.security.add", full);
    } catch {}
  }
}

export async function recordClaudeUsage(rec: Omit<ClaudeUsageRecord, "createdAt">): Promise<void> {
  const full: ClaudeUsageRecord = { ...rec, createdAt: new Date().toISOString() };
  memUsage.unshift(full);
  if (memUsage.length > 200) memUsage.length = 200;
  if (isMainDbConfigured()) {
    try {
      await callMainDb("claude.usage.add", full);
    } catch {}
  }
}

export async function getClaudeUsageSummary(): Promise<{
  source: "mysql" | "memory";
  today: { requests: number; tokensIn: number; tokensOut: number; costUsd: number };
  month: { requests: number; tokensIn: number; tokensOut: number; costUsd: number };
  recent: ClaudeUsageRecord[];
}> {
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("claude.usage.summary");
      if (res?.ok && res.today && res.month) {
        return {
          source: "mysql",
          today: {
            requests: Number(res.today.reqs || 0),
            tokensIn: Number(res.today.tin || 0),
            tokensOut: Number(res.today.tout || 0),
            costUsd: Number(res.today.cost || 0),
          },
          month: {
            requests: Number(res.month.reqs || 0),
            tokensIn: Number(res.month.tin || 0),
            tokensOut: Number(res.month.tout || 0),
            costUsd: Number(res.month.cost || 0),
          },
          recent: (Array.isArray(res.recent) ? res.recent : []).map((r: Record<string, unknown>) => ({
            appId: String(r.app_id || ""),
            actor: String(r.actor || ""),
            model: String(r.model || ""),
            endpoint: String(r.endpoint || ""),
            tokensIn: Number(r.tokens_in || 0),
            tokensOut: Number(r.tokens_out || 0),
            costUsd: Number(r.cost_usd || 0),
            latencyMs: Number(r.latency_ms || 0),
            status: String(r.status || "ok") as ClaudeUsageRecord["status"],
            errorCode: String(r.error_code || ""),
            createdAt: String(r.created_at || ""),
          })),
        };
      }
    } catch {}
  }

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const agg = (prefix: string) =>
    memUsage
      .filter((r) => r.createdAt.startsWith(prefix))
      .reduce(
        (acc, r) => ({
          requests: acc.requests + 1,
          tokensIn: acc.tokensIn + r.tokensIn,
          tokensOut: acc.tokensOut + r.tokensOut,
          costUsd: Number((acc.costUsd + r.costUsd).toFixed(6)),
        }),
        { requests: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 },
      );
  return {
    source: "memory",
    today: agg(todayPrefix),
    month: agg(monthPrefix),
    recent: memUsage.slice(0, 50),
  };
}

export async function listClaudeSecurityLogs(): Promise<ClaudeSecurityEvent[]> {
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("claude.security.list", { limit: 100 });
      if (res?.ok && Array.isArray(res.logs)) {
        return res.logs.map((l: Record<string, unknown>) => ({
          eventType: String(l.event_type || ""),
          severity: String(l.severity || "medium") as ClaudeSecurityEvent["severity"],
          appId: String(l.app_id || ""),
          actor: String(l.actor || ""),
          ip: String(l.ip || ""),
          details: String(l.details || ""),
          createdAt: String(l.created_at || ""),
        }));
      }
    } catch {}
  }
  return memSecurityLogs;
}

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY_NOT_CONFIGURED");
  }
  return new Anthropic({
    apiKey,
    timeout: 22_000,
    maxRetries: 0,
  });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface RunClaudeOptions {
  appId: string;
  actor: string;
  ip?: string;
  endpoint: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  tools?: Anthropic.Messages.Tool[];
}

export interface RunClaudeResult {
  ok: boolean;
  available: boolean;
  model: string;
  text: string;
  toolUses: Array<{ id: string; name: string; input: Record<string, unknown> }>;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  latencyMs: number;
  error?: string;
  errorCode?: string;
}

export async function runClaudeMessage(opts: RunClaudeOptions): Promise<RunClaudeResult> {
  const started = Date.now();
  const cfg = await getClaudeGatewayConfig();
  const model = opts.model || cfg.defaultModel;

  if (!cfg.enabled) {
    await logClaudeSecurityEvent({
      eventType: "ai.killswitch_blocked",
      severity: "low",
      appId: opts.appId,
      actor: opts.actor,
      ip: opts.ip || "",
      details: `Blocked call to ${opts.endpoint}: Emergency AI Disable Switch is ON`,
    });
    return {
      ok: false,
      available: false,
      model,
      text: "",
      toolUses: [],
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      error: "Claude AI-ը ժամանակավորապես անջատված է ադմինիստրատորի կողմից։",
      errorCode: "AI_DISABLED",
    };
  }

  if (!isAnthropicConfigured()) {
    return {
      ok: false,
      available: false,
      model,
      text: "",
      toolUses: [],
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      error: "ANTHROPIC_API_KEY-ը դեռ կարգավորված չէ սերվերում։",
      errorCode: "NOT_CONFIGURED",
    };
  }

  // Circuit breaker check
  if (circuit.openUntil > Date.now()) {
    return {
      ok: false,
      available: true,
      model,
      text: "",
      toolUses: [],
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      error: "Claude AI ծառայությունը ժամանակավորապես պաշտպանական դադարի մեջ է (Circuit Breaker)։ Փորձեք 1 րոպեից։",
      errorCode: "CIRCUIT_OPEN",
    };
  }

  // Prompt injection defense on user messages
  const cleanedMessages = opts.messages.map((m) => ({
    role: m.role,
    content: sanitizePromptInput(m.content, 6000),
  }));
  for (const m of cleanedMessages) {
    if (m.role === "user") {
      const check = detectPromptInjection(m.content);
      if (check.flagged) {
        await logClaudeSecurityEvent({
          eventType: "ai.prompt_injection_blocked",
          severity: "high",
          appId: opts.appId,
          actor: opts.actor,
          ip: opts.ip || "",
          details: `Blocked suspicious prompt on ${opts.endpoint}: ${check.reasons.join(", ")}`,
        });
        await recordClaudeUsage({
          appId: opts.appId,
          actor: opts.actor,
          model,
          endpoint: opts.endpoint,
          tokensIn: 0,
          tokensOut: 0,
          costUsd: 0,
          latencyMs: Date.now() - started,
          status: "blocked",
          errorCode: "PROMPT_INJECTION",
        });
        return {
          ok: false,
          available: true,
          model,
          text: "",
          toolUses: [],
          tokensIn: 0,
          tokensOut: 0,
          costUsd: 0,
          latencyMs: Date.now() - started,
          error: "Հարցումը մերժվեց անվտանգության քաղաքականությամբ (Prompt Injection guard)։",
          errorCode: "PROMPT_INJECTION",
        };
      }
    }
  }

  // Budget checks
  const usage = await getClaudeUsageSummary();
  if (cfg.dailyBudgetUsd > 0 && usage.today.costUsd >= cfg.dailyBudgetUsd) {
    await logClaudeSecurityEvent({
      eventType: "ai.budget_daily_exceeded",
      severity: "medium",
      appId: opts.appId,
      actor: opts.actor,
      ip: opts.ip || "",
      details: `Daily cost $${usage.today.costUsd.toFixed(4)} >= limit $${cfg.dailyBudgetUsd}`,
    });
    return {
      ok: false,
      available: true,
      model,
      text: "",
      toolUses: [],
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      error: "Օրական AI բյուջեի սահմանաչափը սպառված է։",
      errorCode: "DAILY_BUDGET_EXCEEDED",
    };
  }
  if (cfg.monthlyBudgetUsd > 0 && usage.month.costUsd >= cfg.monthlyBudgetUsd) {
    await logClaudeSecurityEvent({
      eventType: "ai.budget_monthly_exceeded",
      severity: "high",
      appId: opts.appId,
      actor: opts.actor,
      ip: opts.ip || "",
      details: `Monthly cost $${usage.month.costUsd.toFixed(4)} >= limit $${cfg.monthlyBudgetUsd}`,
    });
    return {
      ok: false,
      available: true,
      model,
      text: "",
      toolUses: [],
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      error: "Ամսական AI բյուջեի սահմանաչափը սպառված է։",
      errorCode: "MONTHLY_BUDGET_EXCEEDED",
    };
  }

  const client = getAnthropicClient();
  const maxTokens = Math.min(opts.maxTokens || cfg.maxTokensPerCall, cfg.maxTokensPerCall);

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: opts.system,
        messages: cleanedMessages,
        ...(opts.tools?.length ? { tools: opts.tools } : {}),
      });

      circuit.consecutiveFailures = 0;
      circuit.openUntil = 0;
      circuit.lastError = "";

      const textParts: string[] = [];
      const toolUses: Array<{ id: string; name: string; input: Record<string, unknown> }> = [];
      for (const block of response.content) {
        if (block.type === "text") textParts.push(block.text);
        if (block.type === "tool_use") {
          toolUses.push({
            id: block.id,
            name: block.name,
            input: (block.input && typeof block.input === "object" ? block.input : {}) as Record<string, unknown>,
          });
        }
      }

      const tokensIn = response.usage?.input_tokens || 0;
      const tokensOut = response.usage?.output_tokens || 0;
      const costUsd = estimateClaudeCostUsd(model, tokensIn, tokensOut);
      const latencyMs = Date.now() - started;

      await recordClaudeUsage({
        appId: opts.appId,
        actor: opts.actor,
        model,
        endpoint: opts.endpoint,
        tokensIn,
        tokensOut,
        costUsd,
        latencyMs,
        status: "ok",
        errorCode: "",
      });

      return {
        ok: true,
        available: true,
        model,
        text: textParts.join("\n").trim(),
        toolUses,
        tokensIn,
        tokensOut,
        costUsd,
        latencyMs,
      };
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status ?? 0;
      const retryable = status === 429 || status === 503 || status === 529 || status >= 500 || status === 0;
      if (retryable && attempt < 2) {
        const backoff = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 120);
        await sleep(backoff);
        continue;
      }
      break;
    }
  }

  const errStatus = (lastErr as { status?: number })?.status ?? 0;
  const errCode = errStatus === 401 ? "AUTH_INVALID_KEY" : errStatus === 429 ? "RATE_LIMITED" : errStatus ? `HTTP_${errStatus}` : "UPSTREAM_ERROR";
  if (errStatus >= 500 || errStatus === 0) {
    circuit.consecutiveFailures += 1;
    circuit.lastError = errCode;
    if (circuit.consecutiveFailures >= 4) {
      circuit.openUntil = Date.now() + 60_000;
    }
  }

  await recordClaudeUsage({
    appId: opts.appId,
    actor: opts.actor,
    model,
    endpoint: opts.endpoint,
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    latencyMs: Date.now() - started,
    status: "error",
    errorCode: errCode,
  });

  return {
    ok: false,
    available: true,
    model,
    text: "",
    toolUses: [],
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    latencyMs: Date.now() - started,
    error: `Claude API հարցումը ձախողվեց (${errCode})։`,
    errorCode: errCode,
  };
}

export async function probeClaudeConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  model: string;
  availableModels: typeof CLAUDE_MODELS;
  latencyMs: number | null;
  error: string | null;
}> {
  if (!isAnthropicConfigured()) {
    return {
      configured: false,
      connected: false,
      model: CLAUDE_MODELS[0].id,
      availableModels: CLAUDE_MODELS,
      latencyMs: null,
      error: "ANTHROPIC_API_KEY is not configured in Cloudflare Workers / environment secrets.",
    };
  }
  const started = Date.now();
  try {
    const client = getAnthropicClient();
    const list = await client.models.list({ limit: 10 });
    return {
      configured: true,
      connected: true,
      model: list.data?.[0]?.id || CLAUDE_MODELS[0].id,
      availableModels: CLAUDE_MODELS,
      latencyMs: Date.now() - started,
      error: null,
    };
  } catch (err) {
    const status = (err as { status?: number })?.status;
    return {
      configured: true,
      connected: false,
      model: CLAUDE_MODELS[0].id,
      availableModels: CLAUDE_MODELS,
      latencyMs: Date.now() - started,
      error: status === 401 ? "Invalid ANTHROPIC_API_KEY (HTTP 401)" : `Connection check failed (HTTP ${status || "network"})`,
    };
  }
}
