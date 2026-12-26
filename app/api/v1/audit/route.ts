import { NextRequest } from "next/server";
import { apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const limit = Math.max(10, Math.min(200, Number(sp.get("limit") || 50)));
  const page = Math.max(1, Number(sp.get("page") || 1));
  const offset = (page - 1) * limit;

  if (!isMainDbConfigured()) {
    return apiOk({ logs: [], page, limit, note: "Database bridge not configured" });
  }
  try {
    const res = await callMainDb("admin.audit_list", { limit, offset, action: q });
    return apiOk({ logs: Array.isArray(res?.logs) ? res.logs : [], page, limit });
  } catch {
    return apiOk({ logs: [], page, limit, note: "Audit log query failed" });
  }
}
