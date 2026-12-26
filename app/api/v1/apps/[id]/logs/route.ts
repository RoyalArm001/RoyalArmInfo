import { NextRequest } from "next/server";
import { apiErr, apiOk, requireControlAuth } from "../../../../../../lib/control/rbac";
import { getControlApp } from "../../../../../../lib/control/registry";
import { callMainDb, isMainDbConfigured } from "../../../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);

  if (!isMainDbConfigured()) {
    return apiOk({ appId: id, auditLogs: [], incidents: [], note: "Database bridge not configured" });
  }

  const [auditRes, incRes] = await Promise.all([
    callMainDb("admin.audit_list", { action: id, limit: 100 }).catch(() => ({ logs: [] })),
    callMainDb("control.incidents.list", { appId: id, limit: 100 }).catch(() => ({ incidents: [] })),
  ]);

  return apiOk({
    appId: id,
    auditLogs: Array.isArray(auditRes?.logs) ? auditRes.logs : [],
    incidents: Array.isArray(incRes?.incidents) ? incRes.incidents : [],
  });
}
