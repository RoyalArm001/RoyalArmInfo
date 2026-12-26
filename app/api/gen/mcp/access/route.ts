import { getGenSessionUserId, checkGenRateLimit } from "../../../../../lib/gen-auth";
import { activeOwner, accessRequest, manageAccess } from "../../../../../lib/gen-mcp";
import { callMainDb } from "../../../../../lib/main-db";

export const runtime = "nodejs";

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const id = getGenSessionUserId(request);
  if (!id || request.headers.has("authorization")) return reply({}, 401);
  const origin = request.headers.get("origin");
  if (!origin || !/^https?:\/\//.test(origin) || !request.headers.get("content-type")?.startsWith("application/json") ||
      request.headers.get("sec-fetch-site") === "cross-site") return reply({}, 403);
  const host = request.headers.get("host");
  if (origin !== "https://" + host && !(origin === "http://" + host && /^(?:gen\.)?(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host || ""))) {
    return reply({}, 403);
  }
  const body = await request.json().catch(() => null);
  if (body?.userId !== id) return reply({}, 409);
  const action = accessRequest.safeParse(body);
  if (!action.success) return reply({}, 400);
  try {
    if (!await checkGenRateLimit(request, "mcp-config", 60, 60)) return reply({}, 429);
    if (!await activeOwner(callMainDb, id)) return reply({}, 401);
    return reply(await manageAccess(callMainDb, id, action.data));
  } catch {
    return reply({}, 503);
  }
}
