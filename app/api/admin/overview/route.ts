import { NextRequest, NextResponse } from "next/server";
import { isAdmin, isAdmin2faEnabled, isAdminUsernameConfigured } from "../../../../lib/admin-auth";
import { ECOSYSTEM_SITES } from "../../../../lib/ecosystem";
import openFilms from "../../../../lib/kino/open-films.json";
import { isMainDbConfigured } from "../../../../lib/main-db";
import { getAiProvidersStatus } from "../../../../lib/search/ai";
import { getSearchStats } from "../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const mem = process.memoryUsage();
  const searchStats = getSearchStats();
  const aiProviders = getAiProvidersStatus().map(({ id, configured, envKey, model }) => ({
    id,
    configured,
    envKey,
    model,
  }));

  const searchProvidersConfig = [
    { name: "Brave Search API", configured: Boolean(process.env.BRAVE_SEARCH_API_KEY || process.env.SEARCH_KEY_A), envKey: "BRAVE_SEARCH_API_KEY", tier: "optional-paid" },
    { name: "Google Custom Search", configured: Boolean((process.env.GOOGLE_CSE_KEY || process.env.SEARCH_KEY_B) && (process.env.GOOGLE_CSE_CX || process.env.SEARCH_CX_B)), envKey: "GOOGLE_CSE_KEY + GOOGLE_CSE_CX", tier: "optional-paid" },
    { name: "SearXNG / Hub", configured: Boolean(process.env.SEARCH_HUB_URL), envKey: "SEARCH_HUB_URL", tier: "self-hosted" },
    { name: "Wikipedia / Wikidata", configured: true, envKey: "—", tier: "free" },
    { name: "OpenAlex / Crossref / Europe PMC", configured: true, envKey: "—", tier: "free" },
    { name: "GitHub / StackOverflow", configured: true, envKey: "—", tier: "free" },
    { name: "OpenStreetMap Nominatim", configured: true, envKey: "—", tier: "free" },
    { name: "Wikimedia Commons / NASA", configured: true, envKey: "—", tier: "free" },
    { name: "GDELT News", configured: true, envKey: "—", tier: "free" },
    { name: "Open-Meteo Weather", configured: true, envKey: "—", tier: "free" },
    { name: "TVmaze Discovery", configured: true, envKey: "—", tier: "free" },
  ];

  let kino = {
    mode: "static-catalog",
    movies: (openFilms as unknown[]).filter((x: any) => x.media_type !== "series").length,
    series: (openFilms as unknown[]).filter((x: any) => x.media_type === "series").length,
    activeSources: (openFilms as unknown[]).length,
    brokenLinks: 0,
    lastJobs: [] as unknown[],
    tmdbConfigured: Boolean(process.env.TMDB_API_KEY || process.env.TMDB_READ_TOKEN),
    omdbConfigured: Boolean(process.env.OMDB_API_KEY),
    syncSecretConfigured: Boolean(process.env.KINO_SYNC_SECRET),
  };

  try {
    const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
    if (!catalogOnly) {
      const db = getKinoDb();
      kino = {
        ...kino,
        mode: "sqlite",
        movies: Number(db.prepare("SELECT COUNT(*) AS c FROM movies").get()?.c ?? 0),
        series: Number(db.prepare("SELECT COUNT(*) AS c FROM series").get()?.c ?? 0),
        activeSources: Number(db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status='active'").get()?.c ?? 0),
        brokenLinks: Number(db.prepare("SELECT COUNT(*) AS c FROM broken_links WHERE status='open'").get()?.c ?? 0),
        lastJobs: db.prepare("SELECT id, provider_slug, job_type, status, items_found, items_imported, items_updated, error_message, started_at, finished_at FROM import_jobs ORDER BY id DESC LIMIT 10").all(),
      };
    }
  } catch {
    // Keep static catalog summary when SQLite is unavailable
  }

  return NextResponse.json(
    {
      ok: true,
      generatedAt: new Date().toISOString(),
      apps: ECOSYSTEM_SITES.map((s) => ({
        key: s.key,
        name: s.name,
        url: s.url,
        publicIndex: s.publicIndex !== false,
        standalone: Boolean(s.standalone),
      })),
      search: {
        stats: searchStats,
        providers: searchProvidersConfig,
        aiProviders,
      },
      kino,
      database: {
        mainDbConfigured: isMainDbConfigured(),
        redisConfigured: Boolean(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN),
        mongoConfigured: Boolean(process.env.MONGODB_URI),
      },
      server: {
        nodeVersion: process.version,
        uptimeSec: Math.round(process.uptime()),
        rssMB: Math.round(mem.rss / 1_048_576),
        heapUsedMB: Math.round(mem.heapUsed / 1_048_576),
      },
      security: {
        adminPasswordSet: Boolean(process.env.ROYALARM_IT_ADMIN_PASSWORD),
        adminUsernameSet: isAdminUsernameConfigured(),
        adminSessionSecretSet: Boolean(process.env.ROYALARM_IT_SESSION_SECRET),
        admin2faEnabled: isAdmin2faEnabled(),
        genSessionSecretSet: Boolean(process.env.GEN_SESSION_SECRET || process.env.MAIN_DB_API_TOKEN),
        cspActive: true,
        genNoIndex: true,
        pinGateRemoved: true,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
