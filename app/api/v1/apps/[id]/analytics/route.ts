import { NextRequest } from "next/server";
import { apiErr, apiOk, parseTimeRange, requireControlAuth } from "../../../../../../lib/control/rbac";
import { getControlApp } from "../../../../../../lib/control/registry";
import { callMainDb, isMainDbConfigured } from "../../../../../../lib/main-db";
import { getSearchStats } from "../../../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);

  const { range, sinceIso, untilIso } = parseTimeRange(request.nextUrl.searchParams);
  let samples: any[] = [];
  if (isMainDbConfigured()) {
    const res = await callMainDb("control.incidents.list", {
      appId: id,
      since: sinceIso,
      until: untilIso,
      limit: 300,
    }).catch(() => null);
    samples = Array.isArray(res?.incidents) ? res.incidents : [];
  }

  const total = samples.length;
  const onlineCount = samples.filter((s) => s.status === "online").length;
  const avgLatencyMs = total ? Math.round(samples.reduce((a, s) => a + Number(s.latency_ms || 0), 0) / total) : null;
  const uptimePct = total ? Number(((onlineCount / total) * 100).toFixed(2)) : null;

  return apiOk({
    appId: id,
    range,
    sinceIso,
    untilIso,
    metrics: {
      sampleCount: total,
      uptimePct,
      avgLatencyMs,
      errorCount: total - onlineCount,
      searchStats: id === "search" || id === "translate" ? getSearchStats() : null,
      visits: null,
      visitsNote: "Unavailable — requires Cloudflare Analytics API token",
    },
    series: samples.reverse().map((s) => ({
      t: s.checked_at,
      status: s.status,
      httpStatus: Number(s.http_status || 0),
      latencyMs: Number(s.latency_ms || 0),
    })),
  });
}
