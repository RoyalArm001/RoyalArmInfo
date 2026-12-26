import { NextResponse } from "next/server";
import { getGenSessionUserId } from "../../../../lib/gen-auth";
import { validateAndNormalizeTree } from "../../../../lib/gen-tree";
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
    return NextResponse.json(
      {
        ok: true,
        userId,
        people: Array.isArray(tree.people) ? tree.people : null,
        branches: Array.isArray(tree.branches) ? tree.branches : null,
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
  if (!rawPeople || !rawBranches) {
    return NextResponse.json({ ok: false, error: "Expected people and branches arrays" }, { status: 400 });
  }

  const { people, branches } = validateAndNormalizeTree(rawPeople, rawBranches);

  try {
    const now = Date.now();
    await callMainDb("genealogy.save_tree", { userId, people, branches, updatedAt: now });
    return NextResponse.json(
      { ok: true, updatedAt: now, peopleCount: people.length, branchesCount: branches.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to save tree" }, { status: 500 });
  }
}
