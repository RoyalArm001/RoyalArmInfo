import { NextResponse } from "next/server";
import { getGenSessionUserId, publicGenUser } from "../../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const dbReady = isMainDbConfigured();
  if (!dbReady) {
    return NextResponse.json({ ok: true, dbConfigured: false, user: null });
  }
  const userId = getGenSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: true, dbConfigured: true, user: null });
  }
  try {
    const found = await callMainDb("genealogy.find_user_by_id", { id: userId });
    const row = found.user as Record<string, unknown> | null;
    if (!row || Number(row.disabled) === 1) {
      return NextResponse.json({ ok: true, dbConfigured: true, user: null });
    }
    return NextResponse.json({ ok: true, dbConfigured: true, user: publicGenUser(row) });
  } catch {
    return NextResponse.json({ ok: false, error: "Հնարավոր չէ ստուգել հաշիվը։" }, { status: 503 });
  }
}
