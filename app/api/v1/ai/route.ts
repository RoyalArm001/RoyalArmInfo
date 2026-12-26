import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import {
  CLAUDE_MODELS,
  getClaudeGatewayConfig,
  isAnthropicConfigured,
  saveClaudeGatewayConfig,
} from "../../../../lib/claude/config";
import {
  getCircuitState,
  getClaudeUsageSummary,
  listClaudeSecurityLogs,
  probeClaudeConnection,
} from "../../../../lib/claude/gateway";
import {
  CLAUDE_TOOL_DEFINITIONS,
  createAndRunClaudeTask,
  listClaudeTasks,
  resolveTaskApproval,
} from "../../../../lib/claude/tools";
import { requireControlAuth } from "../../../../lib/control/rbac";
import { getClientIp, readBoundedJson } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response!;

  const probe = request.nextUrl.searchParams.get("probe") === "1";
  const [config, usage, tasks, securityLogs, connection] = await Promise.all([
    getClaudeGatewayConfig(),
    getClaudeUsageSummary(),
    listClaudeTasks(),
    listClaudeSecurityLogs(),
    probe ? probeClaudeConnection() : Promise.resolve(null),
  ]);

  return NextResponse.json(
    {
      ok: true,
      configured: isAnthropicConfigured(),
      connection,
      circuit: getCircuitState(),
      models: CLAUDE_MODELS,
      config,
      usage,
      tasks,
      pendingApprovals: tasks.filter((t) => t.status === "awaiting_approval"),
      failedTasks: tasks.filter((t) => t.status === "failed"),
      tools: Object.values(CLAUDE_TOOL_DEFINITIONS).map((t) => ({
        name: t.name,
        description: t.description,
        adminOnly: t.adminOnly,
        requiresApproval: t.requiresApproval,
        enabled: config.toolPermissions[t.name]?.enabled ?? true,
      })),
      securityLogs,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: NextRequest) {
  const auth = await requireControlAuth(request, "settings:write");
  if (!auth.ok) return auth.response!;

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 32 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  }

  try {
    const saved = await saveClaudeGatewayConfig(parsed.data);
    await logAdminAudit(
      request,
      "claude.config.update",
      "claude_gateway",
      `enabled=${saved.enabled} model=${saved.defaultModel} daily=$${saved.dailyBudgetUsd} monthly=$${saved.monthlyBudgetUsd}`,
    );
    return NextResponse.json({ ok: true, config: saved }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to save Claude gateway config" }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "security:write");
  if (!auth.ok) return auth.response!;

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 64 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  }
  const action = String(parsed.data.action || "");

  if (action === "probe") {
    const connection = await probeClaudeConnection();
    return NextResponse.json({ ok: true, connection }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "create_task") {
    const title = String(parsed.data.title || "").trim();
    const prompt = String(parsed.data.prompt || "").trim();
    const requestedTools = Array.isArray(parsed.data.tools) ? parsed.data.tools.map(String) : [];
    const model = typeof parsed.data.model === "string" ? parsed.data.model : undefined;
    if (!prompt) {
      return NextResponse.json({ ok: false, error: "Task prompt is required" }, { status: 400 });
    }
    const task = await createAndRunClaudeTask({
      actor: auth.principal!.actor,
      ip: getClientIp(request),
      title: title || prompt.slice(0, 60),
      prompt,
      requestedTools,
      model,
    });
    await logAdminAudit(request, "claude.task.create", task.id, `status=${task.status} tools=${requestedTools.join(",")}`);
    return NextResponse.json({ ok: true, task }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "approve_task" || action === "cancel_task") {
    const taskId = String(parsed.data.taskId || "").trim();
    if (!taskId) return NextResponse.json({ ok: false, error: "taskId is required" }, { status: 400 });
    const updated = await resolveTaskApproval({
      taskId,
      decision: action === "approve_task" ? "approve" : "cancel",
      adminActor: auth.principal!.actor,
      ip: getClientIp(request),
    });
    if (!updated) return NextResponse.json({ ok: false, error: "Task not found" }, { status: 404 });
    await logAdminAudit(request, `claude.task.${action}`, taskId, `status=${updated.status}`);
    return NextResponse.json({ ok: true, task: updated }, { headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json({ ok: false, error: "Unsupported AI action" }, { status: 400 });
}
