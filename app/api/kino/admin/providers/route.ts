import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";
import { listProviders } from "../../../../../lib/kino/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ providers: listProviders() });
}

export async function PATCH(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const id = Number(b?.id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid id" }, { status: 400 });
  getKinoDb().prepare("UPDATE providers SET enabled = ? WHERE id = ?").run(b?.enabled ? 1 : 0, id);
  return Response.json({ ok: true });
}
