import { NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { ADMIN_COOKIE, getAdminCookiePayload } from "../../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export async function POST(request) {
  const payload = getAdminCookiePayload(request);
  if (payload?.sessionId && isMainDbConfigured()) {
    await callMainDb("control.sessions.revoke", { sessionId: payload.sessionId }).catch(() => {});
  }
  if (payload) {
    await logAdminAudit(request, "admin.logout", `actor:${payload.actor}`, "result=ok");
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
