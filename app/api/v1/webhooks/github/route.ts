import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../../lib/admin-audit";
import { verifyGitHubWebhookSignature } from "../../../../../lib/control/github";
import { apiErr, apiOk, recordSecurityEvent } from "../../../../../lib/control/rbac";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!process.env.GITHUB_WEBHOOK_SECRET?.trim()) {
    return apiErr("GITHUB_WEBHOOK_SECRET is not configured", 503);
  }
  const rawBody = await request.text();
  const sig = request.headers.get("x-hub-signature-256");
  if (!verifyGitHubWebhookSignature(rawBody, sig)) {
    await recordSecurityEvent(request, "webhook.github.invalid_sig", "high", "github", "webhook", "Invalid HMAC-SHA256 signature");
    return apiErr("Invalid webhook signature", 401);
  }

  const event = request.headers.get("x-github-event") || "unknown";
  let payload: Record<string, any> = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return apiErr("Invalid JSON payload", 400);
  }

  const repo = String(payload.repository?.full_name || "unknown").slice(0, 120);
  const ref = String(payload.ref || payload.deployment?.ref || "").slice(0, 80);
  const commit = String(payload.after || payload.deployment?.sha || "").slice(0, 12);

  await logAdminAudit(request, `github.${event}`, repo, `ref=${ref} commit=${commit}`);
  await recordSecurityEvent(request, `github.${event}`, "info", "github-webhook", repo, `ref=${ref} commit=${commit}`);
  return apiOk({ received: true, event, repo, commit });
}
