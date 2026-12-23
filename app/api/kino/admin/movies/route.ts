import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getKinoDb, slugify } from "../../../../../lib/kino/db";
import { checkEpisode, saveEpisode } from "../../../../../lib/kino/importer";
import { verifyPlayer } from "../../../../../lib/kino/providers/verify";
import { isSafeHttpsUrl, isSafeEmbedUrl } from "../../../../../lib/kino/providers/types";
import type { SourceType } from "../../../../../lib/kino/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const db = getKinoDb();
  const rows = q
    ? db
        .prepare("SELECT * FROM movies WHERE title_hy LIKE ? OR title_en LIKE ? ORDER BY id DESC LIMIT 100")
        .all(`%${q}%`, `%${q}%`)
    : db.prepare("SELECT * FROM movies ORDER BY id DESC LIMIT 100").all();
  const srcCount = db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE media_type = 'movie' AND media_id = ?");
  return Response.json({
    series: db.prepare("SELECT id, title_hy, slug FROM series ORDER BY title_hy").all(),
    items: rows.map((r) => ({ ...r, source_count: Number(srcCount.get(Number(r.id))?.c || 0) })),
  });
}

export async function POST(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (b?.series_id) {
    const seriesId = Number(b.series_id);
    const db = getKinoDb();
    if (!db.prepare("SELECT id FROM series WHERE id=?").get(seriesId) || !await checkEpisode(b)) {
      return Response.json({error:"Ստուգեք սերիալի տվյալները և նվագարկիչը։"},{status:400});
    }
    saveEpisode(seriesId,b);
    return Response.json({ok:true},{status:201});
  }
  const titleHy = String(b?.title_hy || b?.title_en || "").trim();
  const titleEn = String(b?.title_en || b?.title_hy || "").trim();
  if (!titleHy || !titleEn) return Response.json({ error: "Անվանումը պարտադիր է։" }, { status: 400 });

  const db = getKinoDb();
  const year = b?.release_year ? Number(b.release_year) : null;
  let slug = slugify(titleEn, year);
  let i = 2;
  while (db.prepare("SELECT id FROM movies WHERE slug = ?").get(slug)) slug = `${slugify(titleEn, year)}-${i++}`;

  const poster = isSafeHttpsUrl(b?.poster_url) ? b.poster_url : null;
  const backdrop = isSafeHttpsUrl(b?.backdrop_url) ? b.backdrop_url : poster;
  const category = ["movie", "cartoon", "anime", "armenian"].includes(b?.category) ? b.category : "movie";
  const lang = ["hy", "ru", "en"].includes(b?.language) ? b.language : "hy";

  const type: SourceType = b?.source_type === "hls" || b?.source_type === "mp4" ? b.source_type : "embed";
  if (b?.player_url && !await verifyPlayer(String(b.player_url).trim(), type)) {
    return Response.json({error:"Նվագարկիչը հասանելի չէ կամ աղբյուրը թույլատրված չէ։"}, {status:400});
  }
  const ins = db
    .prepare(`
      INSERT INTO movies
      (slug, title_hy, title_en, title_ru, original_title, description_hy, description_en,
       poster_url, backdrop_url, release_year, country, duration_min, age_rating, rating,
       director, trailer_url, category, languages_json, best_quality, is_featured, is_published, is_playable, provider_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'manual')
    `)
    .run(
      slug,
      titleHy,
      titleEn,
      b?.title_ru || null,
      b?.original_title || titleEn,
      String(b?.description_hy || ""),
      String(b?.description_en || b?.description_hy || ""),
      poster,
      backdrop,
      year,
      b?.country || null,
      b?.duration_min ? Number(b.duration_min) : null,
      b?.age_rating || null,
      b?.rating ? Number(b.rating) : null,
      b?.director || null,
      isSafeEmbedUrl(b?.trailer_url) ? b.trailer_url : null,
      category,
      JSON.stringify([lang]),
      b?.best_quality || null,
      b?.is_featured ? 1 : 0,
    );
  const movieId = Number(ins.lastInsertRowid);

  if (b?.player_url) {
    const sType = type;
      db.prepare(`
        INSERT OR IGNORE INTO video_sources (media_type, media_id, label, source_type, url, language, quality, priority, status)
        VALUES ('movie', ?, ?, ?, ?, ?, ?, 1, 'active')
      `).run(movieId, b?.player_label || "Player 1", sType, String(b.player_url).trim(), lang, b?.best_quality || "Auto");
      db.prepare("UPDATE movies SET is_playable = 1, is_published = CASE WHEN poster_url IS NOT NULL THEN 1 ELSE 0 END WHERE id = ?").run(movieId);
  }

  return Response.json({ ok: true, id: movieId, slug }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const id = Number(b?.id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid id" }, { status: 400 });
  const db = getKinoDb();

  if (!db.prepare("SELECT id FROM movies WHERE id = ?").get(id)) return Response.json({error:"Not found"},{status:404});
  if (b?.add_source_url) {
    const sType: SourceType = b?.source_type === "hls" || b?.source_type === "mp4" ? b.source_type : "embed";
    if (!await verifyPlayer(String(b.add_source_url).trim(), sType)) {
      return Response.json({ error: "Անվտանգության պատճառով այս embed դոմենը թույլատրված չէ։" }, { status: 400 });
    }
    const lang = ["hy", "ru", "en"].includes(b?.language) ? b.language : "hy";
    db.prepare(`
      INSERT OR IGNORE INTO video_sources (media_type, media_id, label, source_type, url, language, quality, priority, status)
      VALUES ('movie', ?, ?, ?, ?, ?, ?, 5, 'active')
    `).run(id, String(b?.label || "Player"), sType, String(b.add_source_url).trim(), lang, String(b?.quality || "Auto"));
    db.prepare("UPDATE movies SET is_playable = 1, is_published = CASE WHEN poster_url IS NOT NULL THEN 1 ELSE 0 END, updated_at = datetime('now') WHERE id = ?").run(id);
    return Response.json({ ok: true });
  }

  if (typeof b?.is_featured === "boolean") {
    db.prepare("UPDATE movies SET is_featured = ?, updated_at = datetime('now') WHERE id = ?").run(b.is_featured ? 1 : 0, id);
  }
  if (b?.poster_url && isSafeHttpsUrl(b.poster_url)) {
    db.prepare("UPDATE movies SET poster_url=?, backdrop_url=COALESCE(backdrop_url,?), updated_at=datetime('now') WHERE id=?").run(b.poster_url,b.poster_url,id);
  }
  if (typeof b?.description_hy === "string") db.prepare("UPDATE movies SET description_hy=? WHERE id=?").run(b.description_hy.slice(0,4000),id);
  if (b?.is_published && !db.prepare("SELECT id FROM movies WHERE id=? AND poster_url IS NOT NULL AND is_playable=1").get(id)) {
    return Response.json({error:"Անհրաժեշտ է պաստառ և աշխատող նվագարկիչ։"},{status:400});
  }
  if (typeof b?.is_published === "boolean") {
    db.prepare("UPDATE movies SET is_published = ?, updated_at = datetime('now') WHERE id = ?").run(b.is_published ? 1 : 0, id);
  }
  if (b?.title_hy) {
    db.prepare("UPDATE movies SET title_hy = ?, updated_at = datetime('now') WHERE id = ?").run(String(b.title_hy), id);
  }
  if (b?.category && ["movie", "cartoon", "anime", "armenian"].includes(b.category)) {
    db.prepare("UPDATE movies SET category = ?, updated_at = datetime('now') WHERE id = ?").run(b.category, id);
  }
  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid id" }, { status: 400 });
  const db = getKinoDb();
  db.prepare("DELETE FROM video_sources WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM movie_genres WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM actors WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM comments WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM broken_links WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM favorites WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM watch_history WHERE media_type = 'movie' AND media_id = ?").run(id);
  db.prepare("DELETE FROM movies WHERE id = ?").run(id);
  return Response.json({ ok: true });
}
