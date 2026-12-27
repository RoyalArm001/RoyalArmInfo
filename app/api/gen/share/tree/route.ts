import { NextResponse } from "next/server";
import { checkGenRateLimit } from "../../../../../lib/gen-auth";
import { authorizeShareLink } from "../../../../../lib/gen-share";
import { validateAndNormalizeTree, validateTreeDatesAndLinks } from "../../../../../lib/gen-tree";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;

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
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer sh1.")) return reply({ ok: false, error: "Unauthorized" }, 401);
  try {
    if (!(await checkGenRateLimit(request, "share-tree", 120, 60))) {
      return reply({ ok: false, error: "Too many requests" }, 429);
    }
    const share = await authorizeShareLink(callMainDb, auth);
    if (!share) return reply({ ok: false, error: "Հղումը չեղարկված է կամ ժամկետն ավարտվել է։" }, 401);
    const tree = await callMainDb("genealogy.get_tree", { userId: share.ownerId });
    const people = Array.isArray(tree.people) ? tree.people : null;
    const head = people?.find((p) => p && typeof p === "object" && (p as Record<string, unknown>).isHead === true);
    const rootId = head && typeof (head as Record<string, unknown>).id === "string"
      ? String((head as Record<string, unknown>).id)
      : null;
    return reply({
      ok: true,
      mode: share.mode,
      label: share.label,
      ownerName: share.ownerName,
      expiresAt: share.expiresAt,
      people,
      branches: Array.isArray(tree.branches) ? tree.branches : null,
      rootId,
      updatedAt: tree.updatedAt ?? null,
    });
  } catch {
    return reply({ ok: false, error: "Failed to load shared tree" }, 500);
  }
}

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) return reply({ ok: false, error: "Forbidden origin" }, 403);
  if (!isMainDbConfigured()) return reply({ ok: false, error: "Database not configured" }, 503);
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer sh1.")) return reply({ ok: false, error: "Unauthorized" }, 401);

  try {
    if (!(await checkGenRateLimit(request, "share-tree", 120, 60))) {
      return reply({ ok: false, error: "Too many requests" }, 429);
    }
    const share = await authorizeShareLink(callMainDb, auth);
    if (!share) return reply({ ok: false, error: "Հղումը չեղարկված է կամ ժամկետն ավարտվել է։" }, 401);
    if (share.mode !== "edit") {
      return reply({ ok: false, error: "Այս հղումը միայն դիտման համար է։" }, 403);
    }

    const raw = await request.text();
    if (raw.length > MAX_BYTES) return reply({ ok: false, error: "Payload too large (max 2MB)" }, 413);
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return reply({ ok: false, error: "Invalid JSON" }, 400);
    }

    const rawPeople = Array.isArray(body.people) ? body.people : null;
    const rawBranches = Array.isArray(body.branches) ? body.branches : null;
    const rawUnions = Array.isArray(body.unions) ? body.unions : [];
    if (!rawPeople || !rawBranches) {
      return reply({ ok: false, error: "Expected people and branches arrays" }, 400);
    }

    const dateCheck = validateTreeDatesAndLinks(rawPeople);
    if (!dateCheck.ok) return reply({ ok: false, error: dateCheck.error }, 400);

    if (typeof body.expectedUpdatedAt === "number" && Number.isFinite(body.expectedUpdatedAt)) {
      const current = await callMainDb("genealogy.get_tree", { userId: share.ownerId });
      const curUpdated = current?.updatedAt != null ? Number(current.updatedAt) : null;
      if (curUpdated !== null && Number.isFinite(curUpdated) && curUpdated !== body.expectedUpdatedAt) {
        return reply({ ok: false, error: "conflict", currentUpdatedAt: curUpdated }, 409);
      }
    }

    const { people, branches, unions, rootId } = validateAndNormalizeTree(
      rawPeople,
      rawBranches,
      rawUnions,
      body.rootId,
    );
    const now = Date.now();
    await callMainDb("genealogy.save_tree", {
      userId: share.ownerId,
      people,
      branches,
      updatedAt: now,
    });
    return reply({
      ok: true,
      updatedAt: now,
      rootId,
      peopleCount: people.length,
      branchesCount: branches.length,
      unionsCount: unions.length,
    });
  } catch {
    return reply({ ok: false, error: "Failed to save shared tree" }, 500);
  }
}
