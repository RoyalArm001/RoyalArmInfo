import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { hashPassword } from "../../../../../../features/armeng/lib/mongodb";
import { logAdminAudit } from "../../../../../../lib/admin-audit";
import { apiErr, apiOk, recordSecurityEvent, requireControlAuth } from "../../../../../../lib/control/rbac";
import { hashGenPassword } from "../../../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  if (id === "kinoarm" || id === "film") {
    try {
      const { catalogOnly, getKinoDb } = await import("../../../../../../lib/kino/db");
      if (catalogOnly) return apiOk({ appId: id, supported: true, mode: "static-catalog", users: [] });
      const rows = getKinoDb()
        .prepare("SELECT id, username, email, display_name, role, preferred_lang, created_at FROM users ORDER BY id DESC LIMIT 250")
        .all();
      return apiOk({ appId: id, supported: true, mode: "sqlite", users: rows });
    } catch {
      return apiOk({ appId: id, supported: true, mode: "unavailable", users: [] });
    }
  }

  if (id !== "genealogy" && id !== "haylingo") {
    return apiOk({ appId: id, supported: false, users: [], note: "This application does not maintain end-user accounts." });
  }
  if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);

  try {
    const res = await callMainDb("admin.list_users", { source: id, limit: 250 });
    return apiOk({ appId: id, supported: true, mode: "mysql", users: res.users?.[id] || [] });
  } catch {
    return apiErr("Failed to fetch application users", 502);
  }
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "users:write");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);

  const { id: appId } = await ctx.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const userId = Number(body?.userId);
  const action = String(body?.action || "");
  if (!Number.isInteger(userId) || userId <= 0) return apiErr("Invalid userId", 400);

  if (appId === "genealogy" && action === "toggle_disabled") {
    const disabled = Boolean(body?.disabled);
    await callMainDb("admin.set_genealogy_user_disabled", { id: userId, disabled });
    await logAdminAudit(request, disabled ? "gen.user.disable" : "gen.user.enable", `genealogy_users:${userId}`, `actor=${auth.principal.actor}`);
    await recordSecurityEvent(request, "user.status_changed", "warn", auth.principal.actor, `genealogy:${userId}`, `disabled=${disabled}`);
    return apiOk({ appId, userId, disabled });
  }

  if (appId === "genealogy" && action === "set_role") {
    const role = body?.role === "admin" ? "admin" : "user";
    await callMainDb("admin.set_genealogy_role", { id: userId, role });
    await logAdminAudit(request, "gen.user.role", `genealogy_users:${userId}`, `actor=${auth.principal.actor} role=${role}`);
    return apiOk({ appId, userId, role });
  }

  if ((appId === "genealogy" || appId === "haylingo") && action === "reset_password") {
    const tempPassword = `RA-${randomBytes(6).toString("base64url")}`;
    const hashed = appId === "genealogy" ? await hashGenPassword(tempPassword) : hashPassword(tempPassword);
    await callMainDb("admin.reset_user_password", { source: appId, id: userId, salt: hashed.salt, hash: hashed.hash });
    await logAdminAudit(request, `${appId}.user.password_reset`, `${appId}_users:${userId}`, `actor=${auth.principal.actor}`);
    await recordSecurityEvent(request, "user.password_reset", "high", auth.principal.actor, `${appId}:${userId}`, "Admin generated temporary password");
    return apiOk({ appId, userId, temporaryPassword: tempPassword });
  }

  return apiErr("Unsupported user action for this application", 400);
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "users:delete");
  if (!auth.ok) return auth.response;

  const { id: appId } = await ctx.params;
  const userId = Number(request.nextUrl.searchParams.get("userId"));
  if (!Number.isInteger(userId) || userId <= 0) return apiErr("Invalid userId", 400);

  if (appId === "kinoarm") {
    try {
      const { catalogOnly, getKinoDb } = await import("../../../../../../lib/kino/db");
      if (catalogOnly) return apiErr("KinoArm is read-only", 503);
      const info = getKinoDb().prepare("DELETE FROM users WHERE id = ? AND role != 'admin'").run(userId);
      if (!info.changes) return apiErr("User not found or is admin", 404);
      await logAdminAudit(request, "kino.user.delete", `kino_users:${userId}`, `actor=${auth.principal.actor}`);
      return apiOk({ appId, userId, deleted: true });
    } catch {
      return apiErr("Failed to delete KinoArm user", 500);
    }
  }

  if (appId !== "genealogy" && appId !== "haylingo") return apiErr("Unsupported app", 400);
  if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);
  await callMainDb(appId === "genealogy" ? "admin.delete_genealogy_user" : "admin.delete_haylingo_user", { id: userId });
  await logAdminAudit(request, `${appId}.user.delete`, `${appId}_users:${userId}`, `actor=${auth.principal.actor}`);
  await recordSecurityEvent(request, "user.deleted", "high", auth.principal.actor, `${appId}:${userId}`, "Deleted by administrator");
  return apiOk({ appId, userId, deleted: true });
}
