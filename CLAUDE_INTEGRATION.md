# RoyalArm Centralized Claude AI Integration (`CLAUDE_INTEGRATION.md`)

**Date:** 2026-12-27  
**SDK:** Official `@anthropic-ai/sdk` (installed cleanly, 0 npm vulnerabilities)

---

## 1. Pre-Upgrade Audit Findings
- Previously only `lib/search/ai.ts` called Anthropic via raw `fetch` with the retired/legacy model string `claude-3-5-sonnet-latest`.
- There was no centralized gateway, no circuit breaker, no retry/backoff, no token/cost accounting, no budget limits, no kill-switch, no tool-calling task engine, no prompt-injection defense, and no HayLingo AI Teacher integration.
- `ANTHROPIC_API_KEY` is currently **not set** in Cloudflare Worker `royalarminfo` secrets (verified via Cloudflare API).

---

## 2. Centralized Claude AI Gateway Architecture (`lib/claude/`)
- **`lib/claude/config.ts`:**
  - **Current Supported Models:** `claude-sonnet-4-6` (default balanced, `$3/$15` per 1M tokens), `claude-haiku-4-5` (default HayLingo / fast tier, `$1/$5` per 1M tokens), `claude-opus-4-6` (deep reasoning, `$5/$25` per 1M tokens). Removed all references to retired `claude-3-5-sonnet-latest`.
  - **Persistent Gateway Controls (`app_settings` → `claude_gateway_config`):** Emergency AI Disable Switch (`enabled`), `defaultModel`, `haylingoModel`, `dailyBudgetUsd` (`$5`), `monthlyBudgetUsd` (`$50`), `guestDailyRequests` (`5`), `registeredDailyRequests` (`40`), per-tool permission matrix.
- **`lib/claude/gateway.ts`:**
  - Official `@anthropic-ai/sdk` client reading `process.env.ANTHROPIC_API_KEY` exclusively on the backend.
  - **Circuit Breaker:** Opens for 60s after 4 consecutive upstream 5xx/network errors so a Claude outage never breaks RoyalArm Search, HayLingo, or Control.
  - **Exponential Backoff:** Retries transient `429`/`503`/`529`/`5xx` up to 2 times with jitter.
  - **Prompt Injection Defense:** Runs `detectPromptInjection` & `sanitizePromptInput` before any API call; blocked attempts return `PROMPT_INJECTION` and log into `claude_ai_security_logs`.
  - **Token & USD Cost Tracking:** Logs real `tokens_in`, `tokens_out`, `cost_usd`, `latency_ms`, and `status` into `claude_ai_usage` and enforces daily/monthly budgets prior to execution.
- **`lib/claude/tools.ts`:**
  - **Task Lifecycle:** `pending` → `running` → `awaiting_approval` → `completed` / `failed` / `cancelled` persisted in `claude_ai_tasks`.
  - **Controlled Tool Registry (zero raw SQL, zero shell, zero SSH, zero secret access):**
    - Safe/Read Tools: `check_app_status` (admin), `read_github_repos` (admin), `query_approved_stats` (admin), `translate_text`, `create_learning_exercise`, `analyze_text`.
    - Approval-Gated Action Tools (`requiresApproval: true` — hardcoded non-bypassable): `clear_search_cache`, `toggle_app_maintenance`.
  - **Strict Permission Enforcement (`authorizeToolCall`):** Blocks non-admin callers (`ADMIN_PRIVILEGE_REQUIRED`), blocks unknown tools (`UNKNOWN_OR_UNSANCTIONED_TOOL`), and pauses restricted tools until explicit admin approval (`ADMIN_APPROVAL_REQUIRED`).

---

## 3. Integrated Consumers
1. **RoyalArm Search (`lib/search/ai.ts` & `app/api/search/ai/route.ts`):** Routes Claude grounded answers through `runClaudeMessage` using `claude-sonnet-4-6`.
2. **HayLingo AI Teacher (`app/api/armeng/ai-teacher/route.ts` & `ClaudeTeacherPanel.tsx`):** 7 learning modes, Armenian explanations, conversation history (`haylingo_ai_conversations`), distinct Guest vs Registered quotas.
3. **RoyalArm Control (`app/api/v1/ai/route.ts` & `features/control/components/ClaudeAiPanel.tsx`):** Connection status + live `[ Test API Connection ]`, models, requests, token/cost telemetry, budgets, tool permissions, task runner, pending approval queue, AI security logs, and Emergency AI Disable Switch.

---

## 4. Production Activation Requirement (Honest Status)
Because `ANTHROPIC_API_KEY` is not yet stored in Cloudflare Worker `royalarminfo`, live Anthropic API inference returns an honest `"Not Connected / ANTHROPIC_API_KEY is not configured"` status until the owner adds `ANTHROPIC_API_KEY` as an encrypted **Secret** in **Cloudflare Dashboard → Workers → royalarminfo → Settings → Variables and Secrets**. All gateway guards (kill-switch, prompt-injection blocking, RBAC, approval gating, model config) are active and verified in tests.
