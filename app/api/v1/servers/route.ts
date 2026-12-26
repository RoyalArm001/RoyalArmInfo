import { NextRequest } from "next/server";
import { apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const mem = process.memoryUsage();
  const isWorkers = process.cwd() === "/bundle" || Boolean((globalThis as any).WebSocketPair);

  return apiOk({
    generatedAt: new Date().toISOString(),
    runtime: {
      environment: isWorkers ? "Cloudflare Workers (OpenNext)" : "Node.js Server",
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSec: Math.round(process.uptime()),
      rssMB: Math.round(mem.rss / 1_048_576),
      heapUsedMB: Math.round(mem.heapUsed / 1_048_576),
      heapTotalMB: Math.round(mem.heapTotal / 1_048_576),
      cpuPct: null,
      diskUsedPct: null,
      note: isWorkers
        ? "Host CPU and disk telemetry are unavailable on serverless Cloudflare Workers."
        : "Process memory and uptime reported from local Node.js runtime; host disk telemetry not attached.",
    },
    nodes: [
      {
        id: "cf-edge",
        name: "Cloudflare Workers Edge (royalarminfo)",
        role: "Primary Web & API Runtime",
        domains: 10,
        status: "online",
      },
      {
        id: "cpanel-mysql",
        name: "cPanel Shared Hosting (db.royalarm.uk)",
        role: "MariaDB / MySQL Persistent Bridge",
        domains: 1,
        status: isMainDbConfigured() ? "configured" : "not_connected",
      },
      {
        id: "cf-tunnel",
        name: "Cloudflare Tunnel (immich / smartcloud)",
        role: "Private Tunnel Services",
        domains: 2,
        status: "monitored",
      },
    ],
  });
}
