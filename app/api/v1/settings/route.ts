import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { fetchCloudflareDeployments, fetchRoyalArmRepos } from "../../../../lib/control/github";
import { apiErr, apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { getEcosystemControls, saveEcosystemControls } from "../../../../lib/ecosystem-controls";
import { isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const [controls, github, cloudflare] = await Promise.all([
    getEcosystemControls({ bypassCache: true }),
    fetchRoyalArmRepos(),
    fetchCloudflareDeployments(),
  ]);

  return apiOk({
    persisted: isMainDbConfigured(),
    controls,
    github,
    cloudflare,
    administrator: {
      actor: auth.principal.actor,
      role: auth.principal.role,
      authType: auth.principal.authType,
    },
    platform: {
      nextVersion: "16.5.3",
      controlVersion: "2.0.0",
      cpanelBridgeCompatible: true,
    },
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireControlAuth(request, "settings:write");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return apiErr("Invalid settings payload", 400);

  const controls = await saveEcosystemControls(body);
  await logAdminAudit(request, "settings.global.update", "app_settings", `actor=${auth.principal.actor} ann=${controls.announcement.enabled}`);
  return apiOk({ controls });
}
