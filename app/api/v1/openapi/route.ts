import { NextRequest } from "next/server";
import { buildControlOpenApiSpec } from "../../../../lib/control/openapi";
import { requireControlAuth } from "../../../../lib/control/rbac";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  return Response.json(buildControlOpenApiSpec(), {
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
