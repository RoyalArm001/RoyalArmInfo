import { NextResponse } from "next/server";
import { getGenSessionActor } from "../../../../lib/gen-auth";
import { authorizeCollaboratorSession } from "../../../../lib/gen-collaborators";
import { mergeScopedTreeEdit, scopeTreeToClan, shareTreeFields } from "../../../../lib/gen-share";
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
  const actor = getGenSessionActor(request);
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    if (actor.kind === "collaborator") {
      const collabAuth = await authorizeCollaboratorSession(callMainDb, actor);
      if (!collabAuth) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      const tree = await callMainDb("genealogy.get_tree", { userId: collabAuth.ownerId });
      const people = Array.isArray(tree.people) ? tree.people : null;
      const branches = Array.isArray(tree.branches) ? tree.branches : null;
      const role = collabAuth.collaborator.role;
      const scopeClan = collabAuth.collaborator.scopeClan;
      if (scopeClan) {
        const scoped = scopeTreeToClan(people || [], branches || [], scopeClan);
        if (!scoped) {
          return NextResponse.json({ ok: false, error: "Ընտրված ազգը չի գտնվել կամ հեռացվել է։" }, { status: 404 });
        }
        return NextResponse.json(
          {
            ok: true,
            userId: actor.sessionUserId,
            ...shareTreeFields(role, scoped.people, scoped.branches),
            rootId: scoped.rootId,
            updatedAt: tree.updatedAt ?? null,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      const head = people?.find((p) => p && typeof p === "object" && (p as Record<string, unknown>).isHead === true);
      const rootId = head && typeof (head as Record<string, unknown>).id === "string"
        ? String((head as Record<string, unknown>).id)
        : null;
      return NextResponse.json(
        {
          ok: true,
          userId: actor.sessionUserId,
          ...shareTreeFields(role, people, branches),
          rootId,
          updatedAt: tree.updatedAt ?? null,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const tree = await callMainDb("genealogy.get_tree", { userId: actor.ownerId });
    const people = Array.isArray(tree.people) ? tree.people : null;
    const head = people?.find((p) => p && typeof p === "object" && (p as Record<string, unknown>).isHead === true);
    const rootId = head && typeof (head as Record<string, unknown>).id === "string"
      ? String((head as Record<string, unknown>).id)
      : null;
    return NextResponse.json(
      {
        ok: true,
        userId: actor.ownerId,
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
  const actor = getGenSessionActor(request);
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let collabScope: string | null = null;
  if (actor.kind === "collaborator") {
    const collabAuth = await authorizeCollaboratorSession(callMainDb, actor);
    if (!collabAuth) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (collabAuth.collaborator.role !== "edit") {
      return NextResponse.json({ ok: false, error: "Այս հաշիվը միայն դիտման համար է։" }, { status: 403 });
    }
    collabScope = collabAuth.collaborator.scopeClan;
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
  if (body.userId !== actor.sessionUserId) {
    return NextResponse.json({ ok: false, error: "Account changed" }, { status: 409 });
  }

  const rawPeople = Array.isArray(body.people) ? body.people : null;
  const rawBranches = Array.isArray(body.branches) ? body.branches : null;
  const rawUnions = Array.isArray(body.unions) ? body.unions : [];
  if (!rawPeople || !rawBranches) {
    return NextResponse.json({ ok: false, error: "Expected people and branches arrays" }, { status: 400 });
  }

  try {
    const current = await callMainDb("genealogy.get_tree", { userId: actor.ownerId });
    if (typeof body.expectedUpdatedAt === "number" && Number.isFinite(body.expectedUpdatedAt)) {
      const curUpdated = current?.updatedAt != null ? Number(current.updatedAt) : null;
      if (curUpdated !== null && Number.isFinite(curUpdated) && curUpdated !== body.expectedUpdatedAt) {
        return NextResponse.json(
          { ok: false, error: "conflict", currentUpdatedAt: curUpdated },
          { status: 409, headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    let finalPeople: unknown[];
    let finalBranches: unknown[];
    let finalUnionsCount: number;
    let finalRootId: string | null;

    if (collabScope) {
      const merged = mergeScopedTreeEdit(
        Array.isArray(current?.people) ? current.people : [],
        Array.isArray(current?.branches) ? current.branches : [],
        rawPeople,
        rawBranches,
        collabScope,
        {
          validateDates: (p) => validateTreeDatesAndLinks(p),
          normalizeTree: (p, b, u, r) => validateAndNormalizeTree(p, b, u, r),
        },
      );
      if (!merged.ok) {
        return NextResponse.json({ ok: false, error: merged.error }, { status: merged.status });
      }
      finalPeople = merged.people;
      finalBranches = merged.branches;
      finalUnionsCount = merged.unions.length;
      finalRootId = merged.rootId;
    } else {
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
      finalPeople = people;
      finalBranches = branches;
      finalUnionsCount = unions.length;
      finalRootId = rootId;
    }

    const now = Date.now();
    await callMainDb("genealogy.save_tree", { userId: actor.ownerId, people: finalPeople, branches: finalBranches, updatedAt: now });
    return NextResponse.json(
      { ok: true, updatedAt: now, rootId: finalRootId, peopleCount: finalPeople.length, branchesCount: finalBranches.length, unionsCount: finalUnionsCount },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to save tree" }, { status: 500 });
  }
}
