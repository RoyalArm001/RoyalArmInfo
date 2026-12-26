import "server-only";
import { callMainDb, isMainDbConfigured } from "../main-db";

export interface ClaudeModelSpec {
  id: string;
  label: string;
  tier: "fast" | "balanced" | "reasoning";
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  maxContextTokens: number;
  maxOutputTokens: number;
}

export const CLAUDE_MODELS: ClaudeModelSpec[] = [
  {
    id: "claude-sonnet-4-6",
    label: "Claude Sonnet 4.6 (Balanced)",
    tier: "balanced",
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    maxContextTokens: 200_000,
    maxOutputTokens: 64_000,
  },
  {
    id: "claude-haiku-4-5",
    label: "Claude Haiku 4.5 (Fast / Low-Cost)",
    tier: "fast",
    inputPerMillionUsd: 1.0,
    outputPerMillionUsd: 5.0,
    maxContextTokens: 200_000,
    maxOutputTokens: 64_000,
  },
  {
    id: "claude-opus-4-6",
    label: "Claude Opus 4.6 (Deep Reasoning)",
    tier: "reasoning",
    inputPerMillionUsd: 5.0,
    outputPerMillionUsd: 25.0,
    maxContextTokens: 200_000,
    maxOutputTokens: 64_000,
  },
];

export const DEFAULT_CLAUDE_MODEL = "claude-sonnet-4-6";
export const DEFAULT_HAYLINGO_MODEL = "claude-haiku-4-5";

export type ClaudeToolId =
  | "check_app_status"
  | "read_github_repos"
  | "query_approved_stats"
  | "translate_text"
  | "create_learning_exercise"
  | "analyze_text"
  | "clear_search_cache"
  | "toggle_app_maintenance";

export interface ClaudeGatewayConfig {
  enabled: boolean;
  defaultModel: string;
  haylingoModel: string;
  dailyBudgetUsd: number;
  monthlyBudgetUsd: number;
  guestDailyRequests: number;
  registeredDailyRequests: number;
  maxTokensPerCall: number;
  toolPermissions: Record<ClaudeToolId, { enabled: boolean; requiresApproval: boolean }>;
  updatedAt: string;
}

export const DEFAULT_GATEWAY_CONFIG: ClaudeGatewayConfig = {
  enabled: true,
  defaultModel: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_CLAUDE_MODEL,
  haylingoModel: process.env.ANTHROPIC_HAYLINGO_MODEL?.trim() || DEFAULT_HAYLINGO_MODEL,
  dailyBudgetUsd: 5.0,
  monthlyBudgetUsd: 50.0,
  guestDailyRequests: 5,
  registeredDailyRequests: 40,
  maxTokensPerCall: 1024,
  toolPermissions: {
    check_app_status: { enabled: true, requiresApproval: false },
    read_github_repos: { enabled: true, requiresApproval: false },
    query_approved_stats: { enabled: true, requiresApproval: false },
    translate_text: { enabled: true, requiresApproval: false },
    create_learning_exercise: { enabled: true, requiresApproval: false },
    analyze_text: { enabled: true, requiresApproval: false },
    clear_search_cache: { enabled: true, requiresApproval: true },
    toggle_app_maintenance: { enabled: true, requiresApproval: true },
  },
  updatedAt: new Date(0).toISOString(),
};

let cachedConfig: { data: ClaudeGatewayConfig; expiresAt: number } | null = null;

export function isAnthropicConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function estimateClaudeCostUsd(modelId: string, tokensIn: number, tokensOut: number): number {
  const spec = CLAUDE_MODELS.find((m) => m.id === modelId) || CLAUDE_MODELS[0];
  const cost = (Math.max(0, tokensIn) / 1_000_000) * spec.inputPerMillionUsd + (Math.max(0, tokensOut) / 1_000_000) * spec.outputPerMillionUsd;
  return Number(cost.toFixed(6));
}

export function normalizeGatewayConfig(raw: unknown): ClaudeGatewayConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const validIds = new Set(CLAUDE_MODELS.map((m) => m.id));
  const rawTools = obj.toolPermissions && typeof obj.toolPermissions === "object" ? (obj.toolPermissions as Record<string, Record<string, unknown>>) : {};
  const toolPermissions = { ...DEFAULT_GATEWAY_CONFIG.toolPermissions };
  (Object.keys(toolPermissions) as ClaudeToolId[]).forEach((tid) => {
    const incoming = rawTools[tid];
    if (incoming && typeof incoming === "object") {
      // Action tools ALWAYS require admin approval; cannot be bypassed into auto-run
      const mustApprove = tid === "clear_search_cache" || tid === "toggle_app_maintenance";
      toolPermissions[tid] = {
        enabled: typeof incoming.enabled === "boolean" ? incoming.enabled : toolPermissions[tid].enabled,
        requiresApproval: mustApprove ? true : Boolean(incoming.requiresApproval),
      };
    }
  });

  const defaultModel = typeof obj.defaultModel === "string" && validIds.has(obj.defaultModel) ? obj.defaultModel : DEFAULT_GATEWAY_CONFIG.defaultModel;
  const haylingoModel = typeof obj.haylingoModel === "string" && validIds.has(obj.haylingoModel) ? obj.haylingoModel : DEFAULT_GATEWAY_CONFIG.haylingoModel;

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_GATEWAY_CONFIG.enabled,
    defaultModel,
    haylingoModel,
    dailyBudgetUsd: Number.isFinite(Number(obj.dailyBudgetUsd)) ? Math.max(0, Math.min(500, Number(obj.dailyBudgetUsd))) : DEFAULT_GATEWAY_CONFIG.dailyBudgetUsd,
    monthlyBudgetUsd: Number.isFinite(Number(obj.monthlyBudgetUsd)) ? Math.max(0, Math.min(5000, Number(obj.monthlyBudgetUsd))) : DEFAULT_GATEWAY_CONFIG.monthlyBudgetUsd,
    guestDailyRequests: Number.isFinite(Number(obj.guestDailyRequests)) ? Math.max(0, Math.min(50, Math.round(Number(obj.guestDailyRequests)))) : DEFAULT_GATEWAY_CONFIG.guestDailyRequests,
    registeredDailyRequests: Number.isFinite(Number(obj.registeredDailyRequests)) ? Math.max(1, Math.min(500, Math.round(Number(obj.registeredDailyRequests)))) : DEFAULT_GATEWAY_CONFIG.registeredDailyRequests,
    maxTokensPerCall: Number.isFinite(Number(obj.maxTokensPerCall)) ? Math.max(128, Math.min(4096, Math.round(Number(obj.maxTokensPerCall)))) : DEFAULT_GATEWAY_CONFIG.maxTokensPerCall,
    toolPermissions,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
  };
}

export async function getClaudeGatewayConfig(bypassCache = false): Promise<ClaudeGatewayConfig> {
  if (!bypassCache && cachedConfig && cachedConfig.expiresAt > Date.now()) {
    return cachedConfig.data;
  }
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("settings.get", { key: "claude_gateway_config" });
      if (res?.value) {
        const parsed = typeof res.value === "string" ? JSON.parse(res.value) : res.value;
        const norm = normalizeGatewayConfig(parsed);
        cachedConfig = { data: norm, expiresAt: Date.now() + 15_000 };
        return norm;
      }
    } catch {}
  }
  return cachedConfig?.data || DEFAULT_GATEWAY_CONFIG;
}

export async function saveClaudeGatewayConfig(patch: unknown): Promise<ClaudeGatewayConfig> {
  const current = await getClaudeGatewayConfig(true);
  const merged = normalizeGatewayConfig({
    ...current,
    ...(patch && typeof patch === "object" ? patch : {}),
    updatedAt: new Date().toISOString(),
  });
  cachedConfig = { data: merged, expiresAt: Date.now() + 15_000 };
  if (isMainDbConfigured()) {
    await callMainDb("settings.set", {
      key: "claude_gateway_config",
      value: JSON.stringify(merged),
    });
  }
  return merged;
}
