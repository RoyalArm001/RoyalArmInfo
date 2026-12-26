import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { requireControlAuth } from "../../../../lib/control/rbac";
import { getMergedCurriculum } from "../../../../lib/haylingo/curriculum";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { readBoundedJson } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response!;

  const sp = request.nextUrl.searchParams;
  const curriculum = await getMergedCurriculum({
    level: sp.get("level") || undefined,
    category: sp.get("category") || undefined,
    q: sp.get("q") || undefined,
    limit: 100,
  });

  let users: unknown[] = [];
  let usersConnected = false;
  if (isMainDbConfigured()) {
    try {
      const u = await callMainDb("admin.list_users", { source: "haylingo", limit: 100 });
      usersConnected = true;
      users = Array.isArray(u?.users?.haylingo) ? u.users.haylingo : [];
    } catch {}
  }

  return NextResponse.json(
    {
      ok: true,
      dbConnected: curriculum.dbConnected,
      usersConnected,
      usersCount: users.length,
      users,
      curriculum,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "apps:write");
  if (!auth.ok) return auth.response!;

  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Main MySQL bridge not configured" }, { status: 503 });
  }

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 512 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  }

  const action = String(parsed.data.action || "");
  try {
    if (action === "upsert_vocab") {
      const items = Array.isArray(parsed.data.items) ? parsed.data.items : [parsed.data.item].filter(Boolean);
      if (!items.length) return NextResponse.json({ ok: false, error: "No vocabulary items provided" }, { status: 400 });
      const res = await callMainDb("haylingo.vocab.upsert_batch", { items });
      await logAdminAudit(request, "haylingo.vocab.upsert", "haylingo_vocabulary", `saved=${res.saved}`);
      return NextResponse.json({ ok: true, saved: res.saved });
    }

    if (action === "upsert_lesson") {
      const lesson = parsed.data.lesson as Record<string, unknown> | undefined;
      if (!lesson?.id || !lesson?.titleEn) {
        return NextResponse.json({ ok: false, error: "Lesson id and titleEn required" }, { status: 400 });
      }
      const res = await callMainDb("haylingo.lessons.upsert", lesson);
      await logAdminAudit(request, "haylingo.lesson.upsert", `haylingo_lessons:${lesson.id}`, `level=${lesson.level || "A1"}`);
      return NextResponse.json({ ok: true, id: res.id });
    }

    if (action === "toggle_user_suspend") {
      const userId = Number(parsed.data.userId);
      const suspended = Boolean(parsed.data.suspended);
      if (!Number.isInteger(userId) || userId <= 0) {
        return NextResponse.json({ ok: false, error: "Invalid userId" }, { status: 400 });
      }
      await callMainDb("haylingo.profile.upsert", { userId, suspended, now: Date.now() });
      if (suspended) {
        await callMainDb("haylingo.sessions.revoke", { userId, allForUser: true });
      }
      await logAdminAudit(request, suspended ? "haylingo.user.suspend" : "haylingo.user.unsuspend", `haylingo_users:${userId}`, `suspended=${suspended}`);
      return NextResponse.json({ ok: true, userId, suspended });
    }

    return NextResponse.json({ ok: false, error: "Unsupported HayLingo admin action" }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: "Database operation failed (ensure migration 002 is applied)" }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireControlAuth(request, "apps:write");
  if (!auth.ok) return auth.response!;
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Main MySQL bridge not configured" }, { status: 503 });
  }
  const id = String(request.nextUrl.searchParams.get("vocabId") || "").trim();
  if (!id) return NextResponse.json({ ok: false, error: "vocabId is required" }, { status: 400 });
  try {
    await callMainDb("haylingo.vocab.delete", { id });
    await logAdminAudit(request, "haylingo.vocab.delete", `haylingo_vocabulary:${id}`, "deleted");
    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to delete vocabulary item" }, { status: 502 });
  }
}
