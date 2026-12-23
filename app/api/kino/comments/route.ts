import { NextRequest } from "next/server";
import { getSessionUser } from "../../../../lib/kino/auth";
import { getKinoDb } from "../../../../lib/kino/db";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mediaType = sp.get("type") === "series" ? "series" : "movie";
  const mediaId = Number(sp.get("id"));
  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    return Response.json({ comments: [] });
  }
  const rows = getKinoDb()
    .prepare("SELECT * FROM comments WHERE media_type = ? AND media_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 50")
    .all(mediaType, mediaId);
  return Response.json({ comments: rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const mediaType = body?.media_type === "series" ? "series" : "movie";
  const mediaId = Number(body?.media_id);
  const user = getSessionUser(req);
  const author = String(user?.display_name || body?.author_name || "").trim().slice(0, 60);
  const text = String(body?.body || "").trim().slice(0, 1000);
  const ratingRaw = body?.rating != null && body.rating !== "" ? Number(body.rating) : null;
  const rating = ratingRaw && Number.isFinite(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 10 ? Math.round(ratingRaw) : null;

  if (!Number.isInteger(mediaId) || mediaId <= 0 || text.length < 2 || author.length < 2) {
    return Response.json({ error: "Անունն ու մեկնաբանությունը պարտադիր են։" }, { status: 400 });
  }

  const db = getKinoDb();
  const ins = db
    .prepare(
      "INSERT INTO comments (media_type, media_id, user_id, author_name, body, rating, status) VALUES (?, ?, ?, ?, ?, ?, 'approved')",
    )
    .run(mediaType, mediaId, user?.id ?? null, author, text, rating);
  const comment = db.prepare("SELECT * FROM comments WHERE id = ?").get(Number(ins.lastInsertRowid));
  return Response.json({ ok: true, comment }, { status: 201 });
}
