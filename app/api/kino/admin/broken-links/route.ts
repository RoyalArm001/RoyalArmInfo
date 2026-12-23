import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = getKinoDb().prepare("SELECT * FROM broken_links ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, id DESC LIMIT 80").all();
  return Response.json({ items: rows });
}

export async function PATCH(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const id = Number(b?.id);
  const status = b?.status === "dismissed" ? "dismissed" : "resolved";
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid id" }, { status: 400 });
  getKinoDb().prepare("UPDATE broken_links SET status = ?, resolved_at = datetime('now') WHERE id = ?").run(status, id);
  return Response.json({ ok: true });
}
