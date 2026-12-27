import { checkGenRateLimit } from "../../../../lib/gen-auth";
import { authorizeMcp } from "../../../../lib/gen-mcp";
import { serveMcp } from "../../../../lib/gen-mcp-server";
import { validateAndNormalizeTree } from "../../../../lib/gen-tree";
import { callMainDb } from "../../../../lib/main-db";

export const runtime = "nodejs";

function failure(status: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (status === 401) headers.set("WWW-Authenticate", 'Bearer realm="GEN"');
  return new Response(null, { status, headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== "https://" + request.headers.get("host") &&
      !(origin === "http://" + request.headers.get("host") && /^http:\/\/(gen\.)?(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
    return failure(403);
  }
  if (!request.headers.get("authorization")?.startsWith("Bearer gen1.")) return failure(401);
  if (Number(request.headers.get("content-length")) > 32768) return failure(413);
  try {
    if (!await checkGenRateLimit(request, "mcp", 120, 60)) return failure(429);
    const access = await authorizeMcp(callMainDb, request.headers.get("authorization"));
    if (!access) return failure(401);
    return await serveMcp(request, callMainDb, access, validateAndNormalizeTree);
  } catch {
    return failure(503);
  }
}
