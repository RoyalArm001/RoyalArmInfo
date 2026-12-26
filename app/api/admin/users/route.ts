import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { isAdmin } from "../../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function loadKinoUsers(): Promise<{ mode: "sqlite" | "static"; users: unknown[] }> {
  try {
    const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
    if (catalogOnly) return { mode: "static", users: [] };
    const rows = getKinoDb()
      .prepare(
        "SELECT id, username, email, display_name, role, preferred_lang, created_at FROM users ORDER BY id DESC LIMIT 200",
      )
      .all();
    return { mode: "sqlite", users: rows };
  } catch {
    return { mode: "static", users: [] };
  }
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const kino = await loadKinoUsers();
  if (!isMainDbConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        counts: {},
        users: { haylingo: [], genealogy: [], kinoarm: kino.users },
        kinoMode: kino.mode,
        warning: "Հիմնական MySQL բազան կարգավորված չէ (MAIN_DB_API_URL / MAIN_DB_API_TOKEN)։",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const [statsRes, usersRes] = await Promise.all([
      callMainDb("admin.stats"),
      callMainDb("admin.list_users", { source: "all", limit: 250 }),
    ]);
    return NextResponse.json(
      {
        ok: true,
        counts: statsRes.counts || {},
        users: {
          haylingo: usersRes.users?.haylingo || [],
          genealogy: usersRes.users?.genealogy || [],
          kinoarm: kino.users,
        },
        kinoMode: kino.mode,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Չհաջողվեց բեռնել օգտատերերին։ Համոզվեք, որ bridge.php-ն թարմացված է։",
        users: { haylingo: [], genealogy: [], kinoarm: kino.users },
        kinoMode: kino.mode,
      },
      { status: 502 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const source = String(body?.source || "");
  const id = Number(body?.id);
  const disabled = Boolean(body?.disabled);

  if (source !== "genealogy" || !Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Անվավեր հարցում։" }, { status: 400 });
  }
  try {
    const res = await callMainDb("admin.set_genealogy_user_disabled", { id, disabled });
    await logAdminAudit(
      request,
      disabled ? "gen.user.disable" : "gen.user.enable",
      `genealogy_users:${id}`,
      `disabled=${disabled}`,
    );
    return NextResponse.json({ ok: true, id: res.id, disabled: res.disabled });
  } catch {
    return NextResponse.json({ ok: false, error: "Չհաջողվեց թարմացնել օգտատիրոջ կարգավիճակը։" }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const source = String(request.nextUrl.searchParams.get("source") || "");
  const id = Number(request.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: "Անվավեր օգտատիրոջ ID։" }, { status: 400 });
  }

  if (source === "kinoarm") {
    try {
      const { catalogOnly, getKinoDb } = await import("../../../../lib/kino/db");
      if (catalogOnly) {
        return NextResponse.json({ ok: false, error: "KinoArm-ը read-only ռեժիմում է։" }, { status: 503 });
      }
      const info = getKinoDb().prepare("DELETE FROM users WHERE id = ? AND role != 'admin'").run(id);
      if (!info.changes) {
        return NextResponse.json({ ok: false, error: "Օգտատերը չի գտնվել կամ ադմին է։" }, { status: 404 });
      }
      await logAdminAudit(request, "kino.user.delete", `kino_users:${id}`, "deleted");
      return NextResponse.json({ ok: true, source, id: String(id) });
    } catch {
      return NextResponse.json({ ok: false, error: "Չհաջողվեց ջնջել KinoArm օգտատիրոջը։" }, { status: 500 });
    }
  }

  if (source !== "genealogy" && source !== "haylingo") {
    return NextResponse.json({ ok: false, error: "Անվավեր աղբյուր։" }, { status: 400 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const action = source === "genealogy" ? "admin.delete_genealogy_user" : "admin.delete_haylingo_user";
    await callMainDb(action, { id });
    await logAdminAudit(request, `${source}.user.delete`, `${source}_users:${id}`, "deleted");
    return NextResponse.json({ ok: true, source, id: String(id) });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Չհաջողվեց ջնջել օգտատիրոջը։ Համոզվեք, որ bridge.php-ն թարմացված է։" },
      { status: 502 },
    );
  }
}
