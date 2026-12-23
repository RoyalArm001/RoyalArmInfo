import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = getKinoDb()
    .prepare("SELECT id, username, email, display_name, role, preferred_lang, created_at FROM users ORDER BY id DESC LIMIT 100")
    .all();
  return Response.json({ users: rows });
}

export async function DELETE(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid id" }, { status: 400 });
  getKinoDb().prepare("DELETE FROM users WHERE id = ? AND role != 'admin'").run(id);
  return Response.json({ ok: true });
}
