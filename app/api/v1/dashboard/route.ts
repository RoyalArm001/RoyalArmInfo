import { NextRequest } from "next/server";
import { isAdmin2faEnabled, isAdminUsernameConfigured } from "../../../../lib/admin-auth";
import { fetchCloudflareDeployments, fetchRepoCommits, isCloudflareApiConfigured } from "../../../../lib/control/github";
import { apiOk, parseTimeRange, requireControlAuth } from "../../../../lib/control/rbac";
import { listControlApps } from "../../../../lib/control/registry";
import openFilms from "../../../../lib/kino/open-films.json";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { getAiProvidersStatus } from "../../../../lib/search/ai";
import { getSearchStats } from "../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { range, sinceIso, untilIso, sinceMs } = parseTimeRange(request.nextUrl.searchParams);
  const { apps, dynamicBacked } = await listControlApps();
  const mem = process.memoryUsage();
  const searchStats = getSearchStats();
  const mainDbConfigured = isMainDbConfigured();

  // Parallel real data queries — never fabricate numbers; use null when unavailable.
  const [dbStatsRes, dbHealthRes, usersRes, incidentsRes, secRes, auditRes, sessionsRes, cfDeployRes, ghCommitsRes] =
    await Promise.all([
      mainDbConfigured ? callMainDb("admin.stats").catch(() => null) : Promise.resolve(null),
      mainDbConfigured ? callMainDb("db.health").catch(() => null) : Promise.resolve(null),
      mainDbConfigured ? callMainDb("admin.list_users", { source: "all", limit: 500 }).catch(() => null) : Promise.resolve(null),
      mainDbConfigured
        ? callMainDb("control.incidents.list", { since: sinceIso, until: untilIso, limit: 500 }).catch(() => null)
        : Promise.resolve(null),
      mainDbConfigured
        ? callMainDb("control.security_events.list", { since: sinceIso, limit: 150 }).catch(() => null)
        : Promise.resolve(null),
      mainDbConfigured ? callMainDb("admin.audit_list", { limit: 30 }).catch(() => null) : Promise.resolve(null),
      mainDbConfigured ? callMainDb("control.sessions.list").catch(() => null) : Promise.resolve(null),
      fetchCloudflareDeployments().catch(() => ({ configured: isCloudflareApiConfigured(), deployments: [] })),
      fetchRepoCommits("RoyalArm001/RoyalArmInfo", "main", 6).catch(() => ({ available: false, commits: [] })),
    ]);

  const genUsers = Array.isArray(usersRes?.users?.genealogy) ? usersRes.users.genealogy : [];
  const hlUsers = Array.isArray(usersRes?.users?.haylingo) ? usersRes.users.haylingo : [];
  let kinoUsers: unknown[] = [];
  let kinoMode: "sqlite" | "static-catalog" = "static-catalog";
  let kinoCounts = {
    movies: (openFilms as any[]).filter((x) => x.media_type !== "series").length,
    series: (openFilms as any[]).filter((x) => x.media_type === "series").length,
    activeSources: (openFilms as any[]).length,
    brokenLinks: 0,
  };
  try {
    const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
    if (!catalogOnly) {
      const db = getKinoDb();
      kinoMode = "sqlite";
      kinoUsers = db.prepare("SELECT id, created_at FROM users LIMIT 500").all();
      kinoCounts = {
        movies: Number(db.prepare("SELECT COUNT(*) AS c FROM movies").get()?.c ?? 0),
        series: Number(db.prepare("SELECT COUNT(*) AS c FROM series").get()?.c ?? 0),
        activeSources: Number(db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status='active'").get()?.c ?? 0),
        brokenLinks: Number(db.prepare("SELECT COUNT(*) AS c FROM broken_links WHERE status='open'").get()?.c ?? 0),
      };
    }
  } catch {
    // Keep static catalog summary when SQLite is unavailable
  }

  const allUserCount = usersRes ? genUsers.length + hlUsers.length + kinoUsers.length : null;
  const newRegistrations = usersRes
    ? genUsers.filter((u: any) => Number(u.created_at) >= sinceMs).length +
      hlUsers.filter((u: any) => Number(u.created_at) >= sinceMs).length
    : null;
  const recentLogins = usersRes
    ? genUsers.filter((u: any) => Number(u.last_login_at) >= sinceMs).length +
      hlUsers.filter((u: any) => Number(u.last_login_at) >= sinceMs).length
    : null;

  // Build latest per-app health summary from real recorded incidents
  const incidents = Array.isArray(incidentsRes?.incidents) ? incidentsRes.incidents : [];
  const latestByApp = new Map<string, any>();
  for (const inc of incidents) {
    if (!latestByApp.has(inc.app_id)) latestByApp.set(inc.app_id, inc);
  }
  const latestStates = Array.from(latestByApp.values());
  const serviceHealth = latestStates.length
    ? {
        sampled: true,
        online: latestStates.filter((x) => x.status === "online").length,
        degraded: latestStates.filter((x) => x.status === "degraded").length,
        offline: latestStates.filter((x) => x.status === "offline").length,
        avgLatencyMs: Math.round(
          latestStates.reduce((acc, x) => acc + Number(x.latency_ms || 0), 0) / latestStates.length,
        ),
        uptimePct: Number(
          (
            (incidents.filter((x: any) => x.status === "online").length / Math.max(1, incidents.length)) *
            100
          ).toFixed(2),
        ),
        httpErrors: incidents.filter((x: any) => x.status !== "online").length,
      }
    : {
        sampled: false,
        online: null,
        degraded: null,
        offline: null,
        avgLatencyMs: null,
        uptimePct: null,
        httpErrors: null,
      };

  const activeAdminSessions = Array.isArray(sessionsRes?.sessions)
    ? sessionsRes.sessions.filter((s: any) => !s.revoked_at && Number(s.expires_at) > Date.now()).length
    : null;

  const securityEvents = Array.isArray(secRes?.events) ? secRes.events : [];
  const highSeverityEvents = securityEvents.filter((e: any) => e.severity === "high" || e.severity === "critical").length;

  return apiOk({
    generatedAt: new Date().toISOString(),
    principal: { actor: auth.principal.actor, role: auth.principal.role, authType: auth.principal.authType },
    timeRange: { range, sinceIso, untilIso },
    summary: {
      totalApps: apps.length,
      dynamicRegistryReady: dynamicBacked,
      serviceHealth,
      users: {
        total: allUserCount,
        genealogy: usersRes ? genUsers.length : null,
        haylingo: usersRes ? hlUsers.length : null,
        kinoarm: kinoMode === "sqlite" ? kinoUsers.length : null,
        newInRange: newRegistrations,
        activeInRange: recentLogins,
        blocked: usersRes ? genUsers.filter((u: any) => Number(u.disabled) === 1).length : null,
      },
      // Honest unavailability for metrics that require external analytics / host agent
      traffic: {
        dailyVisits: null,
        monthlyVisits: null,
        note: "Unavailable — connect Cloudflare Web Analytics / Zone Analytics API token",
      },
      search: {
        totalQueries: searchStats.totalQueries,
        cacheHitRate: searchStats.cacheHitRate,
        cacheEntries: searchStats.cacheEntries,
        p50Ms: searchStats.p50Ms,
        p95Ms: searchStats.p95Ms,
        suggestP50Ms: searchStats.suggestP50Ms,
        aiProvidersConfigured: getAiProvidersStatus().filter((p) => p.configured).length,
        aiProvidersTotal: getAiProvidersStatus().length,
      },
      kino: { mode: kinoMode, ...kinoCounts },
      database: {
        mainDbConfigured,
        connected: Boolean(dbHealthRes?.ok),
        version: dbHealthRes?.version || null,
        threadsConnected: dbHealthRes?.threadsConnected ?? null,
        maxConnections: dbHealthRes?.maxConnections ?? null,
        storageBytes: dbHealthRes?.totalBytes ?? null,
        tableCount: dbHealthRes?.tableCount ?? null,
        counts: dbStatsRes?.counts || null,
        redisConfigured: Boolean(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN),
        mongoConfigured: Boolean(process.env.MONGODB_URI),
      },
      runtime: {
        nodeVersion: process.version,
        uptimeSec: Math.round(process.uptime()),
        rssMB: Math.round(mem.rss / 1_048_576),
        heapUsedMB: Math.round(mem.heapUsed / 1_048_576),
        cpuUsageNote: "Unavailable on serverless Workers edge runtime",
        diskUsageNote: "Unavailable on serverless Workers edge runtime",
      },
      security: {
        adminPasswordSet: Boolean(process.env.ROYALARM_IT_ADMIN_PASSWORD),
        adminUsernameSet: isAdminUsernameConfigured(),
        adminSessionSecretSet: Boolean(process.env.ROYALARM_IT_SESSION_SECRET),
        admin2faEnabled: isAdmin2faEnabled(),
        activeAdminSessions,
        incidentsInRange: securityEvents.length,
        highSeverityInRange: highSeverityEvents,
      },
    },
    charts: {
      latencySeries: incidents
        .slice(0, 80)
        .reverse()
        .map((i: any) => ({
          t: i.checked_at,
          appId: i.app_id,
          latencyMs: Number(i.latency_ms || 0),
          status: i.status,
        })),
      registrationsSeries: usersRes
        ? [...genUsers, ...hlUsers]
            .filter((u: any) => Number(u.created_at) >= sinceMs)
            .map((u: any) => Number(u.created_at))
            .sort((a, b) => a - b)
        : [],
    },
    recentDeployments: {
      cloudflare: cfDeployRes,
      githubCommits: ghCommitsRes,
    },
    recentAudit: Array.isArray(auditRes?.logs) ? auditRes.logs.slice(0, 15) : [],
    recentSecurityEvents: securityEvents.slice(0, 15),
    apps: apps.map((a) => ({
      ...a,
      lastCheck: latestByApp.get(a.id) || null,
    })),
  });
}
