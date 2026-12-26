import { NextRequest } from "next/server";
import { probeAllApps, probeAppHealth } from "../../../../../../lib/control/monitoring";
import { apiErr, apiOk, requireControlAuth } from "../../../../../../lib/control/rbac";
import { getControlApp, listControlApps } from "../../../../../../lib/control/registry";
import { callMainDb, isMainDbConfigured } from "../../../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "monitor");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const includeTls = request.nextUrl.searchParams.get("tls") === "1";
  const persist = request.nextUrl.searchParams.get("persist") === "1";

  if (id === "all") {
    const { apps } = await listControlApps();
    const results = await probeAllApps(apps, { persist, includeTls });
    return apiOk({
      checkedAt: new Date().toISOString(),
      online: results.filter((r) => r.status === "online").length,
      degraded: results.filter((r) => r.status === "degraded").length,
      offline: results.filter((r) => r.status === "offline").length,
      total: results.length,
      results,
    });
  }

  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);
  const result = await probeAppHealth(app, { includeTls });
  if (persist && isMainDbConfigured()) {
    await callMainDb("control.incidents.record_batch", {
      items: [
        {
          appId: result.appId,
          status: result.status,
          httpStatus: result.httpStatus,
          latencyMs: result.latencyMs,
          message: result.message,
          checkedAt: result.checkedAt,
        },
      ],
    }).catch(() => {});
  }
  return apiOk({ result });
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const url = new URL(request.url);
  url.searchParams.set("persist", "1");
  url.searchParams.set("tls", "1");
  const cloned = new NextRequest(url, { method: "GET", headers: request.headers });
  return GET(cloned, ctx);
}
