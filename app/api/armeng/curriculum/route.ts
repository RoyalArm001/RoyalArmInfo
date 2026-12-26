import { NextRequest, NextResponse } from "next/server";
import { getMergedCurriculum } from "../../../../lib/haylingo/curriculum";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const data = await getMergedCurriculum({
    level: sp.get("level") || undefined,
    category: sp.get("category") || sp.get("section") || undefined,
    q: sp.get("q") || undefined,
    limit: sp.get("limit") ? Number(sp.get("limit")) : 100,
    offset: sp.get("offset") ? Number(sp.get("offset")) : 0,
  });
  return NextResponse.json({ ok: true, ...data }, { headers: { "Cache-Control": "no-store" } });
}
