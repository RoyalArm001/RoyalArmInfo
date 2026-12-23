import { NextRequest } from "next/server";
import { getSessionUser } from "../../../../lib/kino/auth";
import { getKinoDb } from "../../../../lib/kino/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sourceId = body?.source_id ? Number(body.source_id) : null;
  const mediaType = body?.media_type === "series" ? "series" : "movie";
  const mediaId = Number(body?.media_id);
  const url = String(body?.url || "").trim().slice(0, 500);
  const reason = String(body?.reason || "Player failed to load").trim().slice(0, 300);
  if (!Number.isInteger(mediaId) || mediaId <= 0 || !url) {
    return Response.json({ error: "Invalid report" }, { status: 400 });
  }
  const user = getSessionUser(req);
  const db = getKinoDb();
  db.prepare(
    "INSERT INTO broken_links (source_id, media_type, media_id, url, reason, reported_by, status) VALUES (?, ?, ?, ?, ?, ?, 'open')",
  ).run(sourceId, mediaType, mediaId, url, reason, user ? user.username : "guest");

  if (sourceId) {
    db.prepare("UPDATE video_sources SET fail_count = fail_count + 1 WHERE id = ?").run(sourceId);
  }
  return Response.json({ ok: true });
}
