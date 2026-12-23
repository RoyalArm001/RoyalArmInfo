import { NextRequest } from "next/server";
import { getSessionUser } from "../../../../lib/kino/auth";
import { getKinoDb } from "../../../../lib/kino/db";

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return Response.json({ items: [], authenticated: false });
  const db = getKinoDb();
  const rows = db
    .prepare("SELECT * FROM watch_history WHERE user_id = ? ORDER BY updated_at DESC LIMIT 40")
    .all(user.id);
  const items = rows
    .map((r) => {
      const table = r.media_type === "series" ? "series" : "movies";
      const m = db.prepare(`SELECT id, slug, title_hy, title_en, title_ru, poster_url, release_year, rating FROM ${table} WHERE id = ?`).get(Number(r.media_id));
      if (!m) return null;
      return {
        ...m,
        media_type: String(r.media_type),
        progress_sec: Number(r.progress_sec || 0),
        duration_sec: Number(r.duration_sec || 0),
        season_number: r.season_number != null ? Number(r.season_number) : null,
        episode_number: r.episode_number != null ? Number(r.episode_number) : null,
        updated_at: String(r.updated_at),
      };
    })
    .filter(Boolean);
  return Response.json({ items, authenticated: true });
}

export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return Response.json({ error: "Auth required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const mediaType = body?.media_type === "series" ? "series" : "movie";
  const mediaId = Number(body?.media_id);
  const progressSec = Math.max(0, Number(body?.progress_sec || 0));
  const durationSec = Math.max(0, Number(body?.duration_sec || 0));
  const seasonNumber = body?.season_number != null ? Number(body.season_number) : null;
  const episodeNumber = body?.episode_number != null ? Number(body.episode_number) : null;
  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    return Response.json({ error: "Invalid media_id" }, { status: 400 });
  }
  getKinoDb()
    .prepare(`
      INSERT INTO watch_history (user_id, media_type, media_id, season_number, episode_number, progress_sec, duration_sec, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id, media_type, media_id) DO UPDATE SET
        season_number = excluded.season_number,
        episode_number = excluded.episode_number,
        progress_sec = excluded.progress_sec,
        duration_sec = excluded.duration_sec,
        updated_at = datetime('now')
    `)
    .run(user.id, mediaType, mediaId, seasonNumber, episodeNumber, progressSec, durationSec);
  return Response.json({ ok: true });
}
