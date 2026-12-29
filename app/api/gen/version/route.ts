import { NextResponse } from "next/server";
import { ADMIN_COOKIE, parseAdminToken } from "../../../../lib/admin-auth";
import { checkGenRateLimit, getGenSessionUserId, readCookie } from "../../../../lib/gen-auth";
import { GEN_BUILD_ID, readUpdateNotice, updateNoticeSchema, writeUpdateNotice } from "../../../../lib/gen-update";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function resolveUpdateActor(request: Request): Promise<string | null> {
  const adminRaw = readCookie(request.headers.get("cookie"), ADMIN_COOKIE);
  const adminPayload = parseAdminToken(adminRaw);
  if (adminPayload && ["super_admin", "admin", "operator"].includes(adminPayload.role)) {
    return `sysadmin:${adminPayload.actor}`;
  }

  const ownerId = getGenSessionUserId(request);
  if (!ownerId || request.headers.has("authorization") || !isMainDbConfigured()) return null;
  try {
    const res = await callMainDb("genealogy.find_user_by_id", { id: ownerId });
    const u = res?.user as Record<string, unknown> | null;
    if (!u || String(u.id) !== ownerId || Number(u.disabled) !== 0) return null;
    if (String(u.role || "").toLowerCase() !== "admin") return null;
    return String(u.username || u.full_name || ownerId);
  } catch {
    return null;
  }
}

export async function GET() {
  const notice = isMainDbConfigured()
    ? await readUpdateNotice(callMainDb)
    : { active: false, phase: "idle" as const, message: "", startedAt: null, expiresAt: null, updatedBy: "" };

  return reply({
    ok: true,
    buildId: GEN_BUILD_ID,
    serverTime: Date.now(),
    notice,
  });
}

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) return reply({ ok: false, error: "Forbidden origin" }, 403);
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);

  const actor = await resolveUpdateActor(request);
  if (!actor) return reply({ ok: false, error: "Unauthorized" }, 401);

  if (!(await checkGenRateLimit(request, "version-notice", 30, 60))) {
    return reply({ ok: false, error: "Too many requests" }, 429);
  }

  const body = await request.json().catch(() => null);
  const parsed = updateNoticeSchema.safeParse(body);
  if (!parsed.success) return reply({ ok: false, error: "Անվավեր հարցում։" }, 400);

  try {
    const notice = await writeUpdateNotice(callMainDb, actor, parsed.data);
    return reply({ ok: true, buildId: GEN_BUILD_ID, serverTime: Date.now(), notice });
  } catch {
    return reply({ ok: false, error: "Չհաջողվեց պահպանել ծանուցումը։" }, 500);
  }
}
