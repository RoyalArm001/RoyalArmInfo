import "server-only";
import { catalogOnly, getKinoDb, refreshProviderEnvHealth, slugify } from "./db";
import { partnerProvider } from "./providers/partner";
import { blenderProvider } from "./providers/blender";
import { verifyPlayer } from "./providers/verify";
import type { SourceType } from "./types";
import { archiveProvider } from "./providers/archive";
import { armenianWikiProvider } from "./providers/armenian";
import { fetchOmdbByImdbId, omdbProvider } from "./providers/omdb";
import { fetchTmdbById, tmdbProvider } from "./providers/tmdb";
import { tvmazeProvider } from "./providers/tvmaze";
import { wikidataProvider } from "./providers/wikidata";
import { isSafeHttpsUrl, isSafeMediaUrl, type ImportedEpisode, type CatalogProvider, type ImportedItem } from "./providers/types";

export const ALL_PROVIDERS: CatalogProvider[] = [
  blenderProvider,
  partnerProvider,
  archiveProvider,
  tvmazeProvider,
  armenianWikiProvider,
  wikidataProvider,
  tmdbProvider,
  omdbProvider,
];

declare global {
  // eslint-disable-next-line no-var
  var __kinoSchedulerStarted: boolean | undefined;
  // eslint-disable-next-line no-var
  var __kinoSyncRunning: boolean | undefined;
}

function logJob(jobId: number, level: "info" | "warn" | "error", message: string, meta?: unknown) {
  getKinoDb()
    .prepare("INSERT INTO import_logs (job_id, level, message, meta_json) VALUES (?, ?, ?, ?)")
    .run(jobId, level, message, meta ? JSON.stringify(meta) : null);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureUniqueSlug(mediaType: "movie" | "series", baseTitle: string, year?: number | null): string {
  const db = getKinoDb();
  const table = mediaType === "series" ? "series" : "movies";
  const base = slugify(baseTitle, year);
  let candidate = base;
  let counter = 2;
  while (db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(candidate)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

function findExistingId(item: ImportedItem): number | null {
  const db = getKinoDb();
  const table = item.media_type === "series" ? "series" : "movies";
  if (item.tmdb_id) {
    const r = db.prepare(`SELECT id FROM ${table} WHERE tmdb_id = ?`).get(item.tmdb_id);
    if (r) return Number(r.id);
  }
  if (item.imdb_id) {
    const r = db.prepare(`SELECT id FROM ${table} WHERE imdb_id = ?`).get(item.imdb_id);
    if (r) return Number(r.id);
  }
  if (item.external_id && item.provider_slug) {
    const r = db
      .prepare(`SELECT id FROM ${table} WHERE provider_name = ? AND external_id = ?`)
      .get(item.provider_slug, item.external_id);
    if (r) return Number(r.id);
  }
  const norm = item.title_en.toLowerCase().trim();
  if (norm && item.release_year) {
    const r = db
      .prepare(`SELECT id FROM ${table} WHERE lower(title_en) = ? AND release_year = ?`)
      .get(norm, item.release_year);
    if (r) return Number(r.id);
  }
  return null;
}

function upsertImportedItem(item: ImportedItem): { id: number; action: "inserted" | "updated" } {
  const db = getKinoDb();
  const provRow = db.prepare("SELECT id FROM providers WHERE slug = ?").get(item.provider_slug);
  const provId = provRow ? Number(provRow.id) : null;
  const safePoster = isSafeHttpsUrl(item.poster_url) ? item.poster_url! : null;
  const safeBackdrop = isSafeHttpsUrl(item.backdrop_url) ? item.backdrop_url! : safePoster;

  const existingId = findExistingId(item);
  const table = item.media_type === "series" ? "series" : "movies";
  let mediaId: number;
  let action: "inserted" | "updated";

  if (existingId) {
    mediaId = existingId;
    action = "updated";
    db.prepare(`
      UPDATE ${table} SET
        poster_url = COALESCE(poster_url, ?),
        backdrop_url = COALESCE(backdrop_url, ?),
        imdb_rating = COALESCE(imdb_rating, ?),
        tmdb_rating = COALESCE(tmdb_rating, ?),
        rating = COALESCE(?, rating),
        imdb_id = COALESCE(imdb_id, ?),
        tmdb_id = COALESCE(tmdb_id, ?),
        director = COALESCE(director, ?),
        trailer_url = COALESCE(trailer_url, ?),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      safePoster,
      safeBackdrop,
      item.imdb_rating ?? null,
      item.tmdb_rating ?? null,
      item.rating ?? null,
      item.imdb_id ?? null,
      item.tmdb_id ?? null,
      item.director ?? null,
      item.trailer_url ?? null,
      mediaId,
    );
  } else {
    action = "inserted";
    const slug = ensureUniqueSlug(item.media_type, item.title_en || item.title_hy, item.release_year);
    const langs = JSON.stringify(item.languages?.length ? item.languages : ["en"]);
    if (item.media_type === "series") {
      const r = db
        .prepare(`
          INSERT INTO series
          (slug, title_hy, title_en, title_ru, original_title, description_hy, description_en,
           poster_url, backdrop_url, release_year, country, duration_min, age_rating,
           imdb_rating, tmdb_rating, rating, director, trailer_url, status, languages_json, best_quality,
           tmdb_id, imdb_id, provider_name, external_id, is_published, is_playable)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
        `)
        .run(
          slug,
          item.title_hy || item.title_en,
          item.title_en || item.title_hy,
          item.title_ru ?? null,
          item.original_title ?? item.title_en,
          item.description_hy ?? "",
          item.description_en ?? "",
          safePoster,
          safeBackdrop,
          item.release_year ?? null,
          item.country ?? null,
          item.duration_min ?? null,
          item.age_rating ?? null,
          item.imdb_rating ?? null,
          item.tmdb_rating ?? null,
          item.rating ?? null,
          item.director ?? null,
          item.trailer_url ?? null,
          item.status ?? "Ended",
          langs,
          item.best_quality ?? null,
          item.tmdb_id ?? null,
          item.imdb_id ?? null,
          item.provider_slug,
          item.external_id,
        );
      mediaId = Number(r.lastInsertRowid);
    } else {
      const r = db
        .prepare(`
          INSERT INTO movies
          (slug, title_hy, title_en, title_ru, original_title, description_hy, description_en,
           poster_url, backdrop_url, release_year, country, duration_min, age_rating,
           imdb_rating, tmdb_rating, rating, director, trailer_url, category, languages_json, best_quality,
           tmdb_id, imdb_id, provider_name, external_id, is_published, is_playable)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
        `)
        .run(
          slug,
          item.title_hy || item.title_en,
          item.title_en || item.title_hy,
          item.title_ru ?? null,
          item.original_title ?? item.title_en,
          item.description_hy ?? "",
          item.description_en ?? "",
          safePoster,
          safeBackdrop,
          item.release_year ?? null,
          item.country ?? null,
          item.duration_min ?? null,
          item.age_rating ?? null,
          item.imdb_rating ?? null,
          item.tmdb_rating ?? null,
          item.rating ?? null,
          item.director ?? null,
          item.trailer_url ?? null,
          item.category ?? "movie",
          langs,
          item.best_quality ?? null,
          item.tmdb_id ?? null,
          item.imdb_id ?? null,
          item.provider_slug,
          item.external_id,
        );
      mediaId = Number(r.lastInsertRowid);
    }
  }

  // Link genres
  if (item.genres?.length) {
    const insG = db.prepare(
      "INSERT OR IGNORE INTO movie_genres (media_type, media_id, genre_id) VALUES (?, ?, ?)",
    );
    for (const gSlug of item.genres) {
      const gRow = db.prepare("SELECT id FROM genres WHERE slug = ?").get(gSlug);
      if (gRow) insG.run(item.media_type, mediaId, Number(gRow.id));
    }
  }

  // Link actors
  if (item.actors?.length) {
    const existingCount = Number(
      db.prepare("SELECT COUNT(*) as c FROM actors WHERE media_type = ? AND media_id = ?").get(item.media_type, mediaId)?.c ?? 0,
    );
    if (existingCount === 0) {
      const insA = db.prepare(
        "INSERT INTO actors (name, media_type, media_id, sort_order) VALUES (?, ?, ?, ?)",
      );
      item.actors.slice(0, 12).forEach((name, idx) => insA.run(name, item.media_type, mediaId, idx));
    }
  }

  // Merge verified video sources (never duplicate URLs!)
  if (item.media_type === "movie" && item.sources?.length) {
    const insSrc = db.prepare(`
      INSERT OR IGNORE INTO video_sources
      (media_type, media_id, provider_id, label, source_type, url, language, quality, priority, status, last_checked_at)
      VALUES ('movie', ?, ?, ?, ?, ?, ?, ?, ?, 'active', datetime('now'))
      ON CONFLICT(media_type,media_id,url) DO UPDATE SET status='active', fail_count=0, last_checked_at=datetime('now')
    `);
    for (const src of item.sources) {
      if (!isSafeMediaUrl(src.url, src.source_type)) continue;
      insSrc.run(
        mediaId,
        provId,
        src.label,
        src.source_type,
        src.url,
        src.language,
        src.quality,
        src.priority ?? 10,
      );
    }
    const activeCount = Number(
      db.prepare("SELECT COUNT(*) as c FROM video_sources WHERE media_type = 'movie' AND media_id = ? AND status = 'active'").get(mediaId)?.c ?? 0,
    );
    db.prepare(`UPDATE movies SET is_playable = ?,
      is_published = CASE WHEN is_playable = 0 AND ? > 0 AND poster_url IS NOT NULL THEN 1 ELSE is_published END
      WHERE id = ?`).run(activeCount > 0 ? 1 : 0, activeCount, mediaId);
  }

  if (item.media_type === "series") {
    for (const episode of item.episodes || []) saveEpisode(mediaId, episode);
  }
  return { id: mediaId, action };
}

export async function checkEpisode(ep: ImportedEpisode) {
  if (!ep || !Number.isSafeInteger(ep.season_number) || !Number.isSafeInteger(ep.episode_number) ||
      ep.season_number < 1 || ep.episode_number < 1 || !ep.title) return false;
  if (ep.embed_url && !await verifyPlayer(ep.embed_url,"embed")) return false;
  if (ep.video_url && !await verifyPlayer(ep.video_url, ep.video_url.includes(".m3u8") ? "hls" : "mp4")) return false;
  return !!(ep.video_url || ep.embed_url);
}

export function saveEpisode(series: number, ep: ImportedEpisode) {
  const db = getKinoDb();
  db.prepare("INSERT OR IGNORE INTO seasons(series_id,season_number) VALUES(?,?)").run(series,ep.season_number);
  db.prepare(`INSERT INTO episodes(series_id,season_number,episode_number,title,overview,embed_url,video_url,language,quality)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(series_id,season_number,episode_number) DO UPDATE SET
    title=excluded.title, overview=excluded.overview, embed_url=excluded.embed_url,video_url=excluded.video_url,
    language=excluded.language,quality=excluded.quality`).run(series,ep.season_number,ep.episode_number,
      String(ep.title), String(ep.overview || ""), ep.embed_url || null, ep.video_url || null, ep.language || "en", ep.quality || "Auto");
  db.prepare(`UPDATE series SET is_playable=1,is_published=CASE WHEN poster_url IS NOT NULL THEN 1 ELSE 0 END,
    updated_at=datetime('now') WHERE id=?`).run(series);
}

export async function runHealthCheck(limit = 30): Promise<{ checked: number; broken: number }> {
  const db = getKinoDb();
  const rows = db
    .prepare(
      "SELECT id, media_type, media_id, url, source_type, fail_count FROM video_sources WHERE provider_id IS NULL OR provider_id NOT IN (SELECT id FROM providers WHERE enabled=0 OR (slug='archive-org' AND health_status='needs_key')) ORDER BY COALESCE(last_checked_at, '') ASC LIMIT ?",
    )
    .all(limit);
  let checked = 0;
  let broken = 0;

  for (const r of rows) {
    const id = Number(r.id);
    const url = String(r.url);
    checked++;
    const ok = await verifyPlayer(url, r.source_type as SourceType);
    if (ok) {
      db.prepare("UPDATE broken_links SET status='resolved', resolved_at=datetime('now') WHERE source_id=? AND reported_by='health-check' AND status='open'").run(id);
      db.prepare(
        "UPDATE video_sources SET status = 'active', fail_count = 0, last_checked_at = datetime('now') WHERE id = ?",
      ).run(id);
    } else {
      const nextFail = Number(r.fail_count || 0) + 1;
      const nextStatus = nextFail >= 2 ? "broken" : "checking";
      db.prepare(
        "UPDATE video_sources SET status = ?, fail_count = ?, last_checked_at = datetime('now') WHERE id = ?",
      ).run(nextStatus, nextFail, id);
      if (nextFail === 2) {
        broken++;
        db.prepare(
          "INSERT INTO broken_links (source_id, media_type, media_id, url, reason, reported_by) VALUES (?, ?, ?, ?, ?, 'health-check')",
        ).run(id, String(r.media_type), Number(r.media_id), url, "Automated reachability check failed twice");
      }
    }
  }

  // Recompute is_playable for movies
  db.prepare(`
    UPDATE movies SET is_playable = CASE
      WHEN EXISTS (SELECT 1 FROM video_sources s WHERE s.media_type = 'movie' AND s.media_id = movies.id AND s.status = 'active' AND (s.provider_id IS NULL OR s.provider_id IN (SELECT id FROM providers WHERE enabled=1)))
      THEN 1 ELSE 0 END
  `).run();

  return { checked, broken };
}

export async function runAutoSync(targetSlug?: string): Promise<{
  ok: boolean;
  jobs: { provider: string; found: number; imported: number; updated: number; error?: string }[];
}> {
  if (global.__kinoSyncRunning) {
    return { ok: false, jobs: [{ provider: "system", found: 0, imported: 0, updated: 0, error: "Sync already running" }] };
  }
  global.__kinoSyncRunning = true;
  const db = getKinoDb();
  refreshProviderEnvHealth(db);
  const results: { provider: string; found: number; imported: number; updated: number; error?: string }[] = [];

  try {
    const selected = ALL_PROVIDERS.filter((p) => !targetSlug || p.slug === targetSlug);
    for (const provider of selected) {
      const provRow = db.prepare("SELECT * FROM providers WHERE slug = ?").get(provider.slug);
      if (!provRow || Number(provRow.enabled) === 0) continue;

      if (provider.requiresKey && !provider.isConfigured()) {
        db.prepare("UPDATE providers SET health_status = 'needs_key', last_error = ? WHERE slug = ?").run(
          `Missing env var ${provider.envKey}`,
          provider.slug,
        );
        continue;
      }

      const jobRes = db
        .prepare("INSERT INTO import_jobs (provider_slug, job_type, status) VALUES (?, 'auto_sync', 'running')")
        .run(provider.slug);
      const jobId = Number(jobRes.lastInsertRowid);
      let found = 0;
      let imported = 0;
      let updated = 0;

      try {
        // Automatic retry (up to 2 attempts)
        let items: ImportedItem[] = [];
        try {
          items = await provider.discover();
        } catch {
          await sleep(800);
          items = await provider.discover();
        }
        found = items.length;
        for (const item of items) {
          if (item.episodes?.length) {
            const episodes = [];
            for (const ep of item.episodes) if (await checkEpisode(ep)) episodes.push(ep);
            item.episodes = episodes;
          }
          if (item.sources?.length) {
            const verified = [];
            for (const src of item.sources) {
              if (await verifyPlayer(src.url, src.source_type)) verified.push(src);
              else logJob(jobId, "warn", "Player unavailable: " + item.external_id);
            }
            item.sources = verified;
          }
          db.exec("BEGIN IMMEDIATE");
          let outcome;
          try {
            outcome = upsertImportedItem(item);
            db.exec("COMMIT");
          } catch (error) {
            db.exec("ROLLBACK");
            throw error;
          }
          if (outcome.action === "inserted") imported++;
          else updated++;
        }
        db.prepare(`
          UPDATE import_jobs SET status = 'completed', items_found = ?, items_imported = ?, items_updated = ?, finished_at = datetime('now')
          WHERE id = ?
        `).run(found, imported, updated, jobId);
        db.prepare("UPDATE providers SET health_status = 'healthy', last_sync_at = datetime('now'), last_error = NULL WHERE slug = ?").run(
          provider.slug,
        );
        logJob(jobId, "info", `Synced ${provider.slug}: found=${found}, imported=${imported}, updated=${updated}`);
        results.push({ provider: provider.slug, found, imported, updated });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        db.prepare(
          "UPDATE import_jobs SET status = 'failed', error_message = ?, finished_at = datetime('now') WHERE id = ?",
        ).run(msg, jobId);
        db.prepare("UPDATE providers SET health_status = 'error', last_error = ? WHERE slug = ?").run(msg, provider.slug);
        logJob(jobId, "error", `Sync failed for ${provider.slug}: ${msg}`);
        results.push({ provider: provider.slug, found, imported, updated, error: msg });
      }

      const delay = Number(provRow.rate_limit_ms || 300);
      if (delay > 0) await sleep(Math.min(delay, 1200));
    }
    return { ok: results.length > 0 && results.every(job => !job.error), jobs: results };
  } finally {
    global.__kinoSyncRunning = false;
  }
}

export async function importByTmdbId(tmdbId: number, mediaType: "movie" | "series" = "movie") {
  const db = getKinoDb();
  const jobId = Number(
    db.prepare("INSERT INTO import_jobs (provider_slug, job_type, status) VALUES ('tmdb', 'tmdb_import', 'running')").run().lastInsertRowid,
  );
  try {
    const item = await fetchTmdbById(tmdbId, mediaType);
    if (!item) throw new Error("TMDB API key not configured or title not found");
    const out = upsertImportedItem(item);
    db.prepare(
      "UPDATE import_jobs SET status = 'completed', items_found = 1, items_imported = ?, items_updated = ?, finished_at = datetime('now') WHERE id = ?",
    ).run(out.action === "inserted" ? 1 : 0, out.action === "updated" ? 1 : 0, jobId);
    logJob(jobId, "info", `TMDB import #${tmdbId} (${out.action})`);
    return { ok: true, ...out, item };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    db.prepare("UPDATE import_jobs SET status = 'failed', error_message = ?, finished_at = datetime('now') WHERE id = ?").run(msg, jobId);
    logJob(jobId, "error", msg);
    return { ok: false, error: msg };
  }
}

export async function importByImdbId(imdbId: string) {
  const db = getKinoDb();
  const jobId = Number(
    db.prepare("INSERT INTO import_jobs (provider_slug, job_type, status) VALUES ('omdb', 'imdb_import', 'running')").run().lastInsertRowid,
  );
  try {
    const item = await fetchOmdbByImdbId(imdbId);
    if (!item) throw new Error("OMDb API key not configured or IMDb ID not found");
    const out = upsertImportedItem(item);
    db.prepare(
      "UPDATE import_jobs SET status = 'completed', items_found = 1, items_imported = ?, items_updated = ?, finished_at = datetime('now') WHERE id = ?",
    ).run(out.action === "inserted" ? 1 : 0, out.action === "updated" ? 1 : 0, jobId);
    logJob(jobId, "info", `IMDb import ${imdbId} (${out.action})`);
    return { ok: true, ...out, item };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    db.prepare("UPDATE import_jobs SET status = 'failed', error_message = ?, finished_at = datetime('now') WHERE id = ?").run(msg, jobId);
    logJob(jobId, "error", msg);
    return { ok: false, error: msg };
  }
}

export function runCatalogHygiene() {
  const db = getKinoDb();
  const duplicateMovies = db
    .prepare(
      "SELECT lower(title_en) AS title, release_year, COUNT(*) AS cnt FROM movies GROUP BY lower(title_en), release_year HAVING cnt > 1 LIMIT 50",
    )
    .all();
  const missingPosters = Number(
    db.prepare("SELECT COUNT(*) AS c FROM movies WHERE poster_url IS NULL OR trim(poster_url) = ''").get()?.c ?? 0,
  );
  const incompleteDescriptions = Number(
    db.prepare("SELECT COUNT(*) AS c FROM movies WHERE length(trim(COALESCE(description_hy,''))) < 20 AND length(trim(COALESCE(description_en,''))) < 20").get()?.c ?? 0,
  );
  const brokenSources = Number(
    db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status = 'broken'").get()?.c ?? 0,
  );
  const jobId = Number(
    db
      .prepare("INSERT INTO import_jobs (provider_slug, job_type, status, items_found, finished_at) VALUES ('system', 'weekly_hygiene', 'completed', ?, datetime('now'))")
      .run(duplicateMovies.length + missingPosters + incompleteDescriptions).lastInsertRowid,
  );
  const summary = { duplicateMovies: duplicateMovies.length, missingPosters, incompleteDescriptions, brokenSources };
  logJob(jobId, "info", `Weekly hygiene complete: ${JSON.stringify(summary)}`, { duplicateMovies });
  return { ok: true, ...summary };
}

// Non-blocking 3-tier background scheduler (6h discovery, 24h refresh/health, 7d hygiene).
export function ensureKinoScheduler() {
  if (catalogOnly || global.__kinoSchedulerStarted || process.env.NEXT_PHASE === "phase-production-build") return;
  global.__kinoSchedulerStarted = true;
  const claim = (key: string, intervalMs: number) => {
    const db = getKinoDb();
    const now = Date.now();
    const lease = db
      .prepare(
        `INSERT INTO settings(key,value_json) VALUES (?,?)
         ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json WHERE CAST(value_json AS INTEGER) < ?`,
      )
      .run(key, String(now), now - intervalMs);
    return lease.changes > 0;
  };
  const tick = async () => {
    const db = getKinoDb();
    const setting = (key: string) => db.prepare("SELECT value_json FROM settings WHERE key=?").get(key)?.value_json;
    if (setting("auto_sync_enabled") === "false" || global.__kinoSyncRunning) return;
    const discoveryInterval = Math.max(1, Number(setting("sync_interval_hours")) || 6) * 3_600_000;
    if (claim("scheduler_last_run", discoveryInterval)) {
      await runAutoSync();
    }
    if (claim("scheduler_last_daily_refresh", 24 * 3_600_000)) {
      await runHealthCheck(60);
    }
    if (claim("scheduler_last_weekly_hygiene", 7 * 24 * 3_600_000)) {
      runCatalogHygiene();
    }
  };
  const run = () => void tick().catch((err) => console.error("KinoArm sync failed", err));
  setTimeout(run, 1500).unref();
  setInterval(run, 60_000).unref();
}
