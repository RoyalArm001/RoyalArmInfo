import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { hashPassword } from "../../../../features/armeng/lib/mongodb";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, recordSecurityEvent, requireControlAuth, verifyStepUpPassword } from "../../../../lib/control/rbac";
import { hashGenPassword } from "../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface UnifiedUserRow {
  uid: string;
  sourceApp: "genealogy" | "haylingo" | "kinoarm";
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  status: "active" | "suspended";
  hasData: boolean;
  createdAt: number | null;
  lastLoginAt: number | null;
}

const IdentityLinkSchema = z.object({
  canonicalName: z.string().trim().min(2).max(120),
  primaryEmail: z.string().trim().email().max(191).optional().or(z.literal("")),
  sourceApp: z.enum(["genealogy", "haylingo", "kinoarm"]),
  sourceUserId: z.string().trim().min(1).max(64),
  notes: z.string().trim().max(300).optional().default(""),
});

async function loadUnifiedUsers(): Promise<{ rows: UnifiedUserRow[]; kinoMode: string; dbConnected: boolean }> {
  const rows: UnifiedUserRow[] = [];
  let dbConnected = false;
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("admin.list_users", { source: "all", limit: 500 });
      dbConnected = true;
      for (const u of res.users?.genealogy || []) {
        rows.push({
          uid: `genealogy:${u.id}`,
          sourceApp: "genealogy",
          id: String(u.id),
          username: String(u.username || ""),
          email: String(u.email || ""),
          name: String(u.full_name || u.username || ""),
          role: String(u.role || "user"),
          status: Number(u.disabled) === 1 ? "suspended" : "active",
          hasData: Boolean(Number(u.has_data)),
          createdAt: Number(u.created_at) || null,
          lastLoginAt: Number(u.last_login_at) || null,
        });
      }
      for (const u of res.users?.haylingo || []) {
        rows.push({
          uid: `haylingo:${u.id}`,
          sourceApp: "haylingo",
          id: String(u.id),
          username: "",
          email: String(u.email || ""),
          name: String(u.email || "").split("@")[0] || "",
          role: "user",
          status: "active",
          hasData: Boolean(Number(u.has_data)),
          createdAt: Number(u.created_at) || null,
          lastLoginAt: Number(u.last_login_at) || null,
        });
      }
    } catch {
      dbConnected = false;
    }
  }

  let kinoMode = "static-catalog";
  try {
    const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
    if (!catalogOnly) {
      kinoMode = "sqlite";
      const kRows = getKinoDb()
        .prepare("SELECT id, username, email, display_name, role, created_at FROM users ORDER BY id DESC LIMIT 300")
        .all() as any[];
      for (const u of kRows) {
        const ts = u.created_at ? Date.parse(String(u.created_at)) : null;
        rows.push({
          uid: `kinoarm:${u.id}`,
          sourceApp: "kinoarm",
          id: String(u.id),
          username: String(u.username || ""),
          email: String(u.email || ""),
          name: String(u.display_name || u.username || ""),
          role: String(u.role || "user"),
          status: "active",
          hasData: true,
          createdAt: ts && Number.isFinite(ts) ? ts : null,
          lastLoginAt: null,
        });
      }
    }
  } catch {
    // static mode
  }

  return { rows, kinoMode, dbConnected };
}

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().toLowerCase();
  const appFilter = (sp.get("app") || "all").toLowerCase();
  const statusFilter = (sp.get("status") || "all").toLowerCase();
  const sortBy = sp.get("sort") || "lastLoginAt";
  const sortDir = sp.get("dir") === "asc" ? 1 : -1;
  const page = Math.max(1, Number(sp.get("page") || 1));
  const pageSize = Math.max(5, Math.min(100, Number(sp.get("pageSize") || 25)));

  const [{ rows, kinoMode, dbConnected }, linksRes] = await Promise.all([
    loadUnifiedUsers(),
    isMainDbConfigured() ? callMainDb("control.user_links.list").catch(() => ({ links: [] })) : Promise.resolve({ links: [] }),
  ]);

  let filtered = rows;
  if (appFilter !== "all") filtered = filtered.filter((r) => r.sourceApp === appFilter);
  if (statusFilter !== "all") filtered = filtered.filter((r) => r.status === statusFilter);
  if (q) {
    filtered = filtered.filter((r) =>
      `${r.id} ${r.email} ${r.username} ${r.name} ${r.sourceApp}`.toLowerCase().includes(q),
    );
  }

  filtered.sort((a, b) => {
    const av = sortBy === "email" ? a.email : sortBy === "createdAt" ? a.createdAt || 0 : a.lastLoginAt || a.createdAt || 0;
    const bv = sortBy === "email" ? b.email : sortBy === "createdAt" ? b.createdAt || 0 : b.lastLoginAt || b.createdAt || 0;
    if (av < bv) return -1 * sortDir;
    if (av > bv) return 1 * sortDir;
    return 0;
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  const now = Date.now();
  return apiOk({
    dbConnected,
    kinoMode,
    total,
    page,
    pageSize,
    counts: {
      all: rows.length,
      genealogy: rows.filter((r) => r.sourceApp === "genealogy").length,
      haylingo: rows.filter((r) => r.sourceApp === "haylingo").length,
      kinoarm: rows.filter((r) => r.sourceApp === "kinoarm").length,
      suspended: rows.filter((r) => r.status === "suspended").length,
      newLast24h: rows.filter((r) => r.createdAt && r.createdAt >= now - 86_400_000).length,
      newLast7d: rows.filter((r) => r.createdAt && r.createdAt >= now - 7 * 86_400_000).length,
      newLast30d: rows.filter((r) => r.createdAt && r.createdAt >= now - 30 * 86_400_000).length,
    },
    users: paged,
    identityLinks: Array.isArray(linksRes?.links) ? linksRes.links : [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "users:write");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const raw = await request.json().catch(() => null);
  const parsed = IdentityLinkSchema.safeParse(raw);
  if (!parsed.success) return apiErr("Invalid identity link payload", 400, { issues: parsed.error.issues });

  try {
    await callMainDb("control.user_links.add", parsed.data);
    await logAdminAudit(
      request,
      "users.identity_link",
      `${parsed.data.sourceApp}:${parsed.data.sourceUserId}`,
      `actor=${auth.principal.actor} canonical=${parsed.data.canonicalName}`,
    );
    return apiOk({ linked: true }, 201);
  } catch {
    return apiErr("Failed to save identity link. Run Control v2 DB migration first.", 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireControlAuth(request, "users:write");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const sourceApp = String(body?.sourceApp || "");
  const id = Number(body?.id);
  const action = String(body?.action || "");
  if (!Number.isInteger(id) || id <= 0) return apiErr("Invalid user id", 400);

  if (sourceApp === "genealogy" && action === "toggle_disabled") {
    const disabled = Boolean(body?.disabled);
    await callMainDb("admin.set_genealogy_user_disabled", { id, disabled });
    await logAdminAudit(request, disabled ? "gen.user.disable" : "gen.user.enable", `genealogy:${id}`, `actor=${auth.principal.actor}`);
    await recordSecurityEvent(request, "user.status_changed", "warn", auth.principal.actor, `genealogy:${id}`, `disabled=${disabled}`);
    return apiOk({ sourceApp, id, disabled });
  }

  if (sourceApp === "genealogy" && action === "set_role") {
    const role = body?.role === "admin" ? "admin" : "user";
    await callMainDb("admin.set_genealogy_role", { id, role });
    await logAdminAudit(request, "gen.user.role", `genealogy:${id}`, `actor=${auth.principal.actor} role=${role}`);
    return apiOk({ sourceApp, id, role });
  }

  if ((sourceApp === "genealogy" || sourceApp === "haylingo") && action === "reset_password") {
    const tempPassword = `RA-${randomBytes(6).toString("base64url")}`;
    const hashed = sourceApp === "genealogy" ? await hashGenPassword(tempPassword) : hashPassword(tempPassword);
    await callMainDb("admin.reset_user_password", { source: sourceApp, id, salt: hashed.salt, hash: hashed.hash });
    await logAdminAudit(request, `${sourceApp}.user.password_reset`, `${sourceApp}:${id}`, `actor=${auth.principal.actor}`);
    await recordSecurityEvent(request, "user.password_reset", "high", auth.principal.actor, `${sourceApp}:${id}`, "Admin reset user password");
    return apiOk({ sourceApp, id, temporaryPassword: tempPassword });
  }

  return apiErr("Unsupported user operation", 400);
}

export async function DELETE(request: NextRequest) {
  const auth = await requireControlAuth(request, "users:delete");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const linkId = Number(sp.get("linkId") || 0);
  if (linkId > 0) {
    if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);
    await callMainDb("control.user_links.delete", { id: linkId });
    await logAdminAudit(request, "users.identity_unlink", `link:${linkId}`, `actor=${auth.principal.actor}`);
    return apiOk({ linkId, deleted: true });
  }

  const sourceApp = String(sp.get("sourceApp") || "");
  const id = Number(sp.get("id") || 0);
  const confirmHeader = request.headers.get("x-confirm-password");
  if (confirmHeader && !verifyStepUpPassword(confirmHeader)) {
    return apiErr("Step-up password verification failed", 403);
  }
  if (!Number.isInteger(id) || id <= 0) return apiErr("Invalid user id", 400);

  if (sourceApp === "kinoarm") {
    try {
      const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
      if (catalogOnly) return apiErr("KinoArm is read-only", 503);
      const info = getKinoDb().prepare("DELETE FROM users WHERE id = ? AND role != 'admin'").run(id);
      if (!info.changes) return apiErr("User not found or is admin", 404);
      await logAdminAudit(request, "kino.user.delete", `kinoarm:${id}`, `actor=${auth.principal.actor}`);
      return apiOk({ sourceApp, id, deleted: true });
    } catch {
      return apiErr("Failed to delete KinoArm user", 500);
    }
  }

  if (sourceApp !== "genealogy" && sourceApp !== "haylingo") return apiErr("Invalid sourceApp", 400);
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);
  await callMainDb(sourceApp === "genealogy" ? "admin.delete_genealogy_user" : "admin.delete_haylingo_user", { id });
  await logAdminAudit(request, `${sourceApp}.user.delete`, `${sourceApp}:${id}`, `actor=${auth.principal.actor}`);
  await recordSecurityEvent(request, "user.deleted", "high", auth.principal.actor, `${sourceApp}:${id}`, "User permanently deleted");
  return apiOk({ sourceApp, id, deleted: true });
}
