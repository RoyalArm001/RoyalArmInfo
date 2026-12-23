import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const db = getKinoDb();
  const jobs = db.prepare("SELECT * FROM import_jobs ORDER BY id DESC LIMIT 30").all();
  const logs = db.prepare("SELECT * FROM import_logs ORDER BY id DESC LIMIT 80").all();
  return Response.json({ jobs, logs });
}
