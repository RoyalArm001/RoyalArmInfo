import { NextResponse } from "next/server";
import { checkGenRateLimit, getGenSessionUserId } from "../../../../lib/gen-auth";
import { collaboratorManageSchema, listCollaborators, manageCollaborators } from "../../../../lib/gen-collaborators";
import { activeOwner } from "../../../../lib/gen-mcp";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET(request: Request) {
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);
  const ownerId = getGenSessionUserId(request);
  if (!ownerId || request.headers.has("authorization")) return reply({ ok: false, error: "Unauthorized" }, 401);
  try {
    if (!(await activeOwner(callMainDb, ownerId))) return reply({ ok: false, error: "Unauthorized" }, 401);
    const collaborators = await listCollaborators(callMainDb, ownerId);
    return reply({ ok: true, collaborators });
  } catch {
    return reply({ ok: false, error: "Failed to load collaborator users" }, 500);
  }
}

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) return reply({ ok: false, error: "Forbidden origin" }, 403);
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);
  const ownerId = getGenSessionUserId(request);
  if (!ownerId || request.headers.has("authorization")) return reply({ ok: false, error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => null);
  const parsed = collaboratorManageSchema.safeParse(body);
  if (!parsed.success) return reply({ ok: false, error: "Ստուգեք մուտքագրված դաշտերը (գաղտնաբառ՝ 10+ նիշ, մուտքանուն՝ 3–32 լատինատառ/թիվ)։" }, 400);

  try {
    if (!(await checkGenRateLimit(request, "collab-manage", 60, 60))) {
      return reply({ ok: false, error: "Too many requests" }, 429);
    }
    if (!(await activeOwner(callMainDb, ownerId))) return reply({ ok: false, error: "Unauthorized" }, 401);
    const result = await manageCollaborators(callMainDb, ownerId, parsed.data);
    if (!result.ok) {
      return reply(
        {
          ok: false,
          error: result.error,
          ...("collaborators" in result && result.collaborators ? { collaborators: result.collaborators } : {}),
        },
        result.status,
      );
    }
    return reply({
      ok: true,
      ...("collaborator" in result && result.collaborator ? { collaborator: result.collaborator } : {}),
      collaborators: result.collaborators,
    });
  } catch {
    return reply({ ok: false, error: "Failed to update collaborator users" }, 500);
  }
}
