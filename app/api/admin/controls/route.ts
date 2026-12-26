import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { isAdmin } from "../../../../lib/admin-auth";
import { getEcosystemControls, saveEcosystemControls } from "../../../../lib/ecosystem-controls";
import { isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const controls = await getEcosystemControls({ bypassCache: true });
  return NextResponse.json(
    { ok: true, persisted: isMainDbConfigured(), controls },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Հիմնական MySQL բազան կարգավորված չէ (MAIN_DB_API_URL / MAIN_DB_API_TOKEN)։" },
      { status: 503 },
    );
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, error: "Անվավեր հարցում։" }, { status: 400 });
  }
  try {
    const controls = await saveEcosystemControls(body);
    const maintList = Object.entries(controls.apps)
      .filter(([, v]) => v.maintenance)
      .map(([k]) => k)
      .join(",");
    await logAdminAudit(
      request,
      "ecosystem.controls.update",
      "app_settings",
      `maintenance=[${maintList}] gen_reg=${controls.registrations.genealogy} hl_reg=${controls.registrations.haylingo} ann=${controls.announcement.enabled}`,
    );
    return NextResponse.json({ ok: true, controls }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Չհաջողվեց պահպանել կարգավորումները։" },
      { status: 502 },
    );
  }
}
