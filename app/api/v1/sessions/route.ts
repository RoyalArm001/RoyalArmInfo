import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, recordSecurityEvent, requireControlAuth } from "../../../../lib/control/rbac";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  if (!isMainDbConfigured()) {
    return apiOk({ currentSessionId: auth.principal.sessionId, sessions: [], note: "Database bridge not configured" });
  }
  try {
    const res = await callMainDb("control.sessions.list");
    const now = Date.now();
    const sessions = (Array.isArray(res?.sessions) ? res.sessions : []).map((s: any) => ({
      sessionId: String(s.session_id),
      actor: String(s.actor || "admin"),
      role: String(s.role || "super_admin"),
      ip: String(s.ip || ""),
      userAgent: String(s.user_agent || ""),
      createdAt: Number(s.created_at) || null,
      lastSeenAt: Number(s.last_seen_at) || null,
      expiresAt: Number(s.expires_at) || null,
      revokedAt: s.revoked_at ? Number(s.revoked_at) : null,
      active: !s.revoked_at && Number(s.expires_at) > now,
      isCurrent: auth.principal.sessionId === String(s.session_id),
    }));
    return apiOk({ currentSessionId: auth.principal.sessionId, sessions });
  } catch {
    return apiOk({
      currentSessionId: auth.principal.sessionId,
      sessions: [],
      note: "Run Control v2 DB migration to enable persistent session revocation tracking.",
    });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireControlAuth(request, "sessions:revoke");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const sp = request.nextUrl.searchParams;
  const all = sp.get("all") === "1";
  const sessionId = sp.get("sessionId") || "";

  try {
    if (all) {
      await callMainDb("control.sessions.revoke", { all: true, exceptSessionId: auth.principal.sessionId || "" });
      await logAdminAudit(request, "sessions.revoke_all", "control_admin_sessions", `actor=${auth.principal.actor}`);
      await recordSecurityEvent(request, "sessions.revoked_all", "high", auth.principal.actor, "sessions", "Revoked all other admin sessions");
      return apiOk({ revokedAll: true });
    }
    if (!sessionId) return apiErr("Missing sessionId", 400);
    await callMainDb("control.sessions.revoke", { sessionId });
    await logAdminAudit(request, "sessions.revoke", `session:${sessionId.slice(0, 8)}`, `actor=${auth.principal.actor}`);
    return apiOk({ sessionId, revoked: true });
  } catch {
    return apiErr("Failed to revoke session. Run Control v2 DB migration first.", 502);
  }
}
