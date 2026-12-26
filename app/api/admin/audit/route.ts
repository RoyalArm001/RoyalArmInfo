import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: true, logs: [], note: "Database not configured" });
  }
  try {
    const res = await callMainDb("admin.audit_list", { limit: 100 });
    return NextResponse.json(
      { ok: true, logs: Array.isArray(res.logs) ? res.logs : [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: true, logs: [], note: "admin_audit_logs table missing or bridge outdated" });
  }
}
