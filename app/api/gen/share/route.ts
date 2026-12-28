import { NextResponse } from "next/server";
import { checkGenRateLimit, getGenSessionUserId } from "../../../../lib/gen-auth";
import { activeOwner } from "../../../../lib/gen-mcp";
import { listShareLinks, manageShareLinks, resolveLineageScope, shareManageSchema } from "../../../../lib/gen-share";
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

function getBaseOrigin(request: Request) {
  const host = (request.headers.get("x-forwarded-host")?.split(",")[0] || request.headers.get("host") || "").trim();
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (request.url.startsWith("https://") ? "https" : "http");
  return `${proto === "https" ? "https" : "http"}://${host}`;
}

export async function GET(request: Request) {
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);
  const userId = getGenSessionUserId(request);
  if (!userId || request.headers.has("authorization")) return reply({ ok: false, error: "Unauthorized" }, 401);
  try {
    if (!(await activeOwner(callMainDb, userId))) return reply({ ok: false, error: "Unauthorized" }, 401);
    const links = await listShareLinks(callMainDb, userId);
    return reply({ ok: true, links });
  } catch {
    return reply({ ok: false, error: "Failed to load share links" }, 500);
  }
}

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) return reply({ ok: false, error: "Forbidden origin" }, 403);
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);
  const userId = getGenSessionUserId(request);
  if (!userId || request.headers.has("authorization")) return reply({ ok: false, error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => null);
  const parsed = shareManageSchema.safeParse(body);
  if (!parsed.success) return reply({ ok: false, error: "Invalid request" }, 400);
  if (parsed.data.action === "create" && (body.confirmSharing !== true || !parsed.data.days)) {
    return reply({ ok: false, error: "Նշեք ժամկետը և հաստատեք տվյալների փոխանցման իրավունքը։" }, 400);
  }

  try {
    if (!(await checkGenRateLimit(request, "share-manage", 60, 60))) {
      return reply({ ok: false, error: "Too many requests" }, 429);
    }
    if (!(await activeOwner(callMainDb, userId))) return reply({ ok: false, error: "Unauthorized" }, 401);
    let actionData = parsed.data;
    if (actionData.action === "create" && actionData.scopeClan) {
      const tree = await callMainDb("genealogy.get_tree", { userId });
      const resolved = resolveLineageScope(
        Array.isArray(tree.people) ? tree.people : [],
        Array.isArray(tree.branches) ? tree.branches : [],
        actionData.scopeClan,
      );
      if (!resolved) {
        return reply({ ok: false, error: "Ընտրված ազգը չի գտնվել տոհմածառում։" }, 400);
      }
      actionData = {
        ...actionData,
        scopeClan: resolved.scopeClan,
        scopeName: actionData.scopeName || resolved.scopeName,
      };
    }
    const result = await manageShareLinks(callMainDb, userId, actionData);
    if ("full" in result && result.full) {
      return reply({ ok: false, error: "Առավելագույնը 10 ակտիվ հղում։ Նախ հետ կանչեք որևէ հին հղում։", links: result.links }, 409);
    }
    if ("token" in result && result.token) {
      const url = `${getBaseOrigin(request)}/share#${result.token}`;
      return reply({ ok: true, links: result.links, link: result.link, url });
    }
    return reply({ ok: true, links: result.links });
  } catch {
    return reply({ ok: false, error: "Failed to update share links" }, 500);
  }
}
