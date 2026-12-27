import { NextResponse } from "next/server";
import { checkGenRateLimit, getGenSessionUserId } from "../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../lib/security";
import { validateAndNormalizeTree } from "../../../../lib/gen-tree";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
const ALLOWED_BACKUP_APPS = new Set(["royalarm-gen", "tohmatsar", "tohmatsar-local", "tohmatsar-pwa"]);

/**
 * GET /api/gen/backup
 * Secure per-user replacement for legacy /api/backup (Cloudflare KV).
 * Exports ONLY the signed-in owner's family tree from MySQL.
 */
export async function GET(request: Request) {
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }
  const userId = getGenSessionUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const [uRes, tree] = await Promise.all([
      callMainDb("genealogy.find_user_by_id", { id: userId }),
      callMainDb("genealogy.get_tree", { userId }),
    ]);
    const username = String((uRes?.user as Record<string, unknown> | null)?.username || `user-${userId}`);
    const rawPeople = Array.isArray(tree.people) ? tree.people : [];
    const rawBranches = Array.isArray(tree.branches) ? tree.branches : [];
    const normalized = validateAndNormalizeTree(rawPeople, rawBranches);
    const payload = {
      meta: {
        app: "royalarm-gen",
        version: 2,
        schema: "gedcom-compatible-v2",
        exportedAt: new Date().toISOString(),
        ownerUsername: username,
        rootId: normalized.rootId,
      },
      data: {
        people: normalized.people,
        branches: normalized.branches,
        unions: normalized.unions,
        rootId: normalized.rootId,
      },
    };
    const asDownload = new URL(request.url).searchParams.get("download") === "1";
    const headers: Record<string, string> = {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    };
    if (asDownload) {
      const stamp = new Date().toISOString().slice(0, 10);
      headers["Content-Disposition"] = `attachment; filename="royalarm-gen-backup-${stamp}.json"`;
    }
    return NextResponse.json({ ok: true, backup: payload }, { headers });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to export backup" }, { status: 500 });
  }
}

/**
 * POST /api/gen/backup
 * Validates and restores a JSON backup exclusively into the authenticated owner's MySQL tree.
 */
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
  if (!(await checkGenRateLimit(request, "backup", 15, 900))) {
    return NextResponse.json({ ok: false, error: "Շատ վերականգնման փորձեր։ Փորձեք ավելի ուշ։" }, { status: 429 });
  }

  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  if (!raw || raw.length > MAX_BACKUP_BYTES) {
    return NextResponse.json({ ok: false, error: "Backup file empty or exceeds 2MB" }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON backup file" }, { status: 400 });
  }

  const backup = (body.backup && typeof body.backup === "object" ? body.backup : body) as Record<string, unknown>;
  const meta = (backup.meta && typeof backup.meta === "object" ? backup.meta : {}) as Record<string, unknown>;
  const data = (backup.data && typeof backup.data === "object" ? backup.data : {}) as Record<string, unknown>;
  const appName = typeof meta.app === "string" ? meta.app : "";
  if ((meta.version !== 1 && meta.version !== 2) || (appName && !ALLOWED_BACKUP_APPS.has(appName))) {
    return NextResponse.json({ ok: false, error: "Անվավեր պահուստային ֆայլի ձևաչափ։" }, { status: 400 });
  }
  const rawPeople = Array.isArray(data.people) ? data.people : null;
  const rawBranches = Array.isArray(data.branches) ? data.branches : [];
  const rawUnions = Array.isArray(data.unions) ? data.unions : [];
  if (!rawPeople || !rawPeople.length) {
    return NextResponse.json({ ok: false, error: "Ֆայլում մարդկանց ցուցակը դատարկ է։" }, { status: 400 });
  }

  const rawRootId = data.rootId ?? meta.rootId;
  const { people, branches, unions, rootId } = validateAndNormalizeTree(rawPeople, rawBranches, rawUnions, rawRootId);
  if (!people.length) {
    return NextResponse.json({ ok: false, error: "Վավեր անձինք չգտնվեցին ֆայլում։" }, { status: 400 });
  }

  try {
    const now = Date.now();
    await callMainDb("genealogy.save_tree", { userId, people, branches, updatedAt: now });
    return NextResponse.json(
      { ok: true, restored: people.length, branches: branches.length, unions: unions.length, rootId, updatedAt: now },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Չհաջողվեց պահպանել վերականգնված տվյալները։" }, { status: 500 });
  }
}
