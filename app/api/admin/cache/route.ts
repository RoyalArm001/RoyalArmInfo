import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { isAdmin } from "../../../../lib/admin-auth";
import { clearSearchCache } from "../../../../lib/search/cache";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cleared = clearSearchCache();
  await logAdminAudit(request, "search.cache.clear", "ai.royalarm.uk", `cleared=${cleared}`);
  return NextResponse.json(
    { ok: true, cleared },
    { headers: { "Cache-Control": "no-store" } },
  );
}
