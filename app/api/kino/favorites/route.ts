import { NextRequest } from "next/server";
import { getSessionUser } from "../../../../lib/kino/auth";
import { getKinoDb } from "../../../../lib/kino/db";

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return Response.json({ items: [], authenticated: false });
  const db = getKinoDb();
  const rows = db
    .prepare("SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id);
  const items = rows
    .map((r) => {
      const table = r.media_type === "series" ? "series" : "movies";
      const m = db.prepare(`SELECT id, slug, title_hy, title_en, title_ru, poster_url, release_year, rating FROM ${table} WHERE id = ?`).get(Number(r.media_id));
      if (!m) return null;
      return {
        ...m,
        media_type: String(r.media_type),
        created_at: String(r.created_at),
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
  const slug = String(body?.slug || "").trim();
  if (!Number.isInteger(mediaId) || mediaId <= 0 || !slug) {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  getKinoDb()
    .prepare("INSERT OR IGNORE INTO favorites (user_id, media_type, media_id, slug) VALUES (?, ?, ?, ?)")
    .run(user.id, mediaType, mediaId, slug);
  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return Response.json({ error: "Auth required" }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const mediaType = sp.get("media_type") === "series" ? "series" : "movie";
  const mediaId = Number(sp.get("media_id"));
  getKinoDb()
    .prepare("DELETE FROM favorites WHERE user_id = ? AND media_type = ? AND media_id = ?")
    .run(user.id, mediaType, mediaId);
  return Response.json({ ok: true });
}
