import { NextRequest } from "next/server";
import { getKinoDb } from "../../../../lib/kino/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const mediaType = body?.media_type === "series" ? "series" : "movies";
  const id = Number(body?.media_id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "Invalid media_id" }, { status: 400 });
  }
  const db = getKinoDb();
  const result = db.prepare(`UPDATE ${mediaType} SET views = views + 1 WHERE id = ? AND is_published = 1`).run(id);
  if (!result.changes) return Response.json({error: "Not found"}, {status: 404});
  db.prepare(`INSERT INTO daily_views(day,media_type,media_id,views) VALUES(date('now','+4 hours'),?,?,1)
    ON CONFLICT(day,media_type,media_id) DO UPDATE SET views=views+1`).run(mediaType, id);
  return Response.json({ ok: true });
}
