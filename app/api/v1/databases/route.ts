import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { getRedis } from "../../../../lib/redis";
import { clearSearchCache, getSearchStats } from "../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  let mysql: Record<string, unknown> = {
    configured: isMainDbConfigured(),
    connected: false,
    version: null,
    threadsConnected: null,
    maxConnections: null,
    uptimeSec: null,
    totalBytes: null,
    tableCount: null,
    tables: [],
    exactCounts: null,
  };

  if (isMainDbConfigured()) {
    const [healthRes, statsRes] = await Promise.all([
      callMainDb("db.health").catch(() => null),
      callMainDb("admin.stats").catch(() => null),
    ]);
    if (healthRes?.ok) {
      mysql = {
        configured: true,
        connected: true,
        version: healthRes.version,
        threadsConnected: healthRes.threadsConnected,
        maxConnections: healthRes.maxConnections,
        uptimeSec: healthRes.uptimeSec,
        questions: healthRes.questions,
        slowQueries: healthRes.slowQueries,
        totalBytes: healthRes.totalBytes,
        tableCount: healthRes.tableCount,
        tables: healthRes.tables || [],
        exactCounts: statsRes?.counts || null,
      };
    } else {
      const ping = await callMainDb("ping").catch(() => null);
      mysql = {
        ...mysql,
        connected: Boolean(ping?.ok),
        version: ping?.version || null,
        exactCounts: statsRes?.counts || null,
        note: ping?.ok ? "Upload updated bridge.php to enable db.health table-size metrics." : "MySQL bridge unreachable",
      };
    }
  }

  const redisConfigured = Boolean(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN);
  let redisStatus: Record<string, unknown> = { configured: redisConfigured, connected: false, latencyMs: null };
  if (redisConfigured) {
    const t0 = Date.now();
    try {
      await getRedis().ping();
      redisStatus = { configured: true, connected: true, latencyMs: Date.now() - t0 };
    } catch {
      redisStatus = { configured: true, connected: false, latencyMs: Date.now() - t0 };
    }
  }

  let kinoSqlite: Record<string, unknown> = { mode: "static-catalog", writable: false };
  try {
    const { catalogOnly } = await import("../../../../lib/kino/db");
    kinoSqlite = { mode: catalogOnly ? "static-catalog" : "sqlite", writable: !catalogOnly };
  } catch {
    kinoSqlite = { mode: "static-catalog", writable: false };
  }

  return apiOk({
    mysql,
    redis: redisStatus,
    inMemoryCache: getSearchStats(),
    mongodbLegacy: {
      configured: Boolean(process.env.MONGODB_URI),
      status: Boolean(process.env.MONGODB_URI) ? "configured (legacy fallback for HayLingo)" : "not connected (MySQL active)",
    },
    kinoSqlite,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "settings:write");
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = String(body?.action || "");

  if (action === "clear_l1_cache") {
    const cleared = clearSearchCache();
    await logAdminAudit(request, "cache.l1.clear", "search", `actor=${auth.principal.actor} cleared=${cleared}`);
    return apiOk({ action, cleared });
  }

  if (action === "migrate_control_v2") {
    if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);
    try {
      const res = await callMainDb("db.migrate_control_v2");
      await logAdminAudit(request, "db.migrate_control_v2", "mysql", `actor=${auth.principal.actor} tables=${res.migrated ?? 7}`);
      return apiOk({ migrated: res.migrated ?? 7 });
    } catch {
      return apiErr("Migration failed. Ensure updated database/mysql/bridge.php is uploaded to db.royalarm.uk.", 502);
    }
  }

  if (action === "migrate_v3") {
    if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);
    try {
      const res = await callMainDb("db.migrate_v3");
      await logAdminAudit(request, "db.migrate_v3", "mysql", `actor=${auth.principal.actor} tables=${res.migrated ?? 9}`);
      return apiOk({ migrated: res.migrated ?? 9 });
    } catch {
      return apiErr("Migration 002 failed. Ensure updated database/mysql/bridge.php is uploaded to db.royalarm.uk.", 502);
    }
  }

  return apiErr("Unsupported database action", 400);
}
