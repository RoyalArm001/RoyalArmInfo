import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../../../lib/admin-audit";
import { fetchCloudflareDeployments, fetchRepoCommits, promoteCloudflareVersion } from "../../../../../../lib/control/github";
import { apiErr, apiOk, recordSecurityEvent, requireControlAuth } from "../../../../../../lib/control/rbac";
import { getControlApp } from "../../../../../../lib/control/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);

  const [commits, cloudflare] = await Promise.all([
    app.repo ? fetchRepoCommits(app.repo, app.branch || "main", 10) : Promise.resolve({ available: false, commits: [] }),
    fetchCloudflareDeployments(),
  ]);

  return apiOk({
    appId: id,
    repo: app.repo || null,
    branch: app.branch || "main",
    github: commits,
    cloudflare,
  });
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "deployments:trigger");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const versionId = String(body?.versionId || "").trim();
  if (!versionId) return apiErr("Missing versionId for rollback/promote", 400);

  const res = await promoteCloudflareVersion(versionId, `Control v2 promote by ${auth.principal.actor} (${id})`);
  if (!res.ok) return apiErr(res.error || "Deployment promote failed", 502);

  await logAdminAudit(request, "deployments.promote", `app:${id}`, `actor=${auth.principal.actor} version=${versionId}`);
  await recordSecurityEvent(request, "deployment.promoted", "high", auth.principal.actor, `app:${id}`, `version=${versionId}`);
  return apiOk({ deploymentId: res.id, versionId });
}
