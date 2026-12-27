import { NextResponse } from "next/server";
import { getGenSessionUserId } from "../../../../lib/gen-auth";
import { validateAndNormalizeTree, validateTreeDatesAndLinks } from "../../../../lib/gen-tree";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;

export async function GET(request: Request) {
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }
  const userId = getGenSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const tree = await callMainDb("genealogy.get_tree", { userId });
    const people = Array.isArray(tree.people) ? tree.people : null;
    const head = people?.find((p) => p && typeof p === "object" && (p as Record<string, unknown>).isHead === true);
    const rootId = head && typeof (head as Record<string, unknown>).id === "string"
      ? String((head as Record<string, unknown>).id)
      : null;
    return NextResponse.json(
      {
        ok: true,
        userId,
        people,
        branches: Array.isArray(tree.branches) ? tree.branches : null,
        rootId,
        updatedAt: tree.updatedAt ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to load tree" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, error: "Forbidden origin" }, { status: 403 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }
  const userId = getGenSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  if (raw.length > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "Payload too large (max 2MB)" }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  // Prevent cross-tab / cross-account overwrites
  if (body.userId !== userId) {
    return NextResponse.json({ ok: false, error: "Account changed" }, { status: 409 });
  }

  const rawPeople = Array.isArray(body.people) ? body.people : null;
  const rawBranches = Array.isArray(body.branches) ? body.branches : null;
  const rawUnions = Array.isArray(body.unions) ? body.unions : [];
  if (!rawPeople || !rawBranches) {
    return NextResponse.json({ ok: false, error: "Expected people and branches arrays" }, { status: 400 });
  }

  const dateCheck = validateTreeDatesAndLinks(rawPeople);
  if (!dateCheck.ok) {
    return NextResponse.json({ ok: false, error: dateCheck.error }, { status: 400 });
  }

  const { people, branches, unions, rootId } = validateAndNormalizeTree(
    rawPeople,
    rawBranches,
    rawUnions,
    body.rootId,
  );

  try {
    // Optimistic concurrency guard: prevent stale tabs/devices from silently overwriting newer saves.
    if (typeof body.expectedUpdatedAt === "number" && Number.isFinite(body.expectedUpdatedAt)) {
      const current = await callMainDb("genealogy.get_tree", { userId });
      const curUpdated = current?.updatedAt != null ? Number(current.updatedAt) : null;
      if (curUpdated !== null && Number.isFinite(curUpdated) && curUpdated !== body.expectedUpdatedAt) {
        return NextResponse.json(
          { ok: false, error: "conflict", currentUpdatedAt: curUpdated },
          { status: 409, headers: { "Cache-Control": "no-store" } },
        );
      }
    }
    const now = Date.now();
    await callMainDb("genealogy.save_tree", { userId, people, branches, updatedAt: now });
    return NextResponse.json(
      { ok: true, updatedAt: now, rootId, peopleCount: people.length, branchesCount: branches.length, unionsCount: unions.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to save tree" }, { status: 500 });
  }
}
