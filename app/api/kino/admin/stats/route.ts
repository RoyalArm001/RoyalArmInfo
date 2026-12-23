import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { getAdminStats, listProviders } from "../../../../../lib/kino/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isKinoAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ stats: getAdminStats(), providers: listProviders() });
}
