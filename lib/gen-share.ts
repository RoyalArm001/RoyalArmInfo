import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export type Bridge = (action: string, payload: Record<string, unknown>) => Promise<any>;
export type ShareMode = "view" | "edit";

// A viewing link is a limited genealogy view, never an export of the source
// records. New database fields remain private until explicitly included here.
export function shareTreeFields(mode: ShareMode, people: unknown[] | null, branches: unknown[] | null) {
  if (mode === "edit") return { people, branches };
  function project(raw: unknown, keys: string[]) {
    const row = raw as Record<string, unknown> | null;
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      const value = row?.[key];
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") out[key] = value;
    }
    return out;
  }
  const cards = people?.map(raw => {
    const card = project(raw, [
      "id", "name", "firstName", "lastName", "fatherId", "motherId", "parentId",
      "clan", "sex", "gender", "isHead", "isSpouseCard", "orderIndex", "deceased", "status",
    ]);
    if (card.deceased === true || card.status === "deceased") {
      Object.assign(card, project(raw, ["birthYear", "deathYear"]));
    }
    const unions = (raw as Record<string, unknown> | null)?.unions;
    if (Array.isArray(unions)) card.unions = unions.map(u => project(u, ["partnerId"]));
    return card;
  }) ?? null;
  const groups = branches?.map(raw => project(raw, ["clan", "name", "color", "founderId"])) ?? null;
  return { people: cards, branches: groups };
}

const slotSchema = z.number().int().min(1).max(10);
export const shareManageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    label: z.string().trim().min(1).max(60),
    mode: z.enum(["view", "edit"]),
    days: z.union([z.literal(0), z.literal(7), z.literal(30), z.literal(90)]),
    scopeClan: z.string().trim().min(1).max(80).nullable().optional(),
    scopeName: z.string().trim().min(1).max(120).nullable().optional(),
  }),
  z.object({
    action: z.literal("revoke"),
    slot: slotSchema,
  }),
]);

export type ShareManageAction = z.infer<typeof shareManageSchema>;

export type PublicShareLink = {
  slot: number;
  label: string;
  mode: ShareMode;
  createdAt: number;
  expiresAt: number | null;
  scopeClan: string | null;
  scopeName: string | null;
};

type StoredShareLink = PublicShareLink & {
  hash: string;
};

const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const digest = (token: string) => createHash("sha256").update(token).digest();
const keyFor = (ownerId: string, slot: number) => `gen-share:v1:${ownerId}:${slot}`;

function isRecordActive(rec: unknown): rec is StoredShareLink {
  if (!rec || typeof rec !== "object") return false;
  const g = rec as Record<string, unknown>;
  if (g.mode !== "view" && g.mode !== "edit") return false;
  if (typeof g.hash !== "string" || !/^[a-f0-9]{64}$/.test(g.hash)) return false;
  if (g.expiresAt !== null && (typeof g.expiresAt !== "number" || g.expiresAt <= Date.now())) return false;
  return true;
}

function toPublic(rec: StoredShareLink): PublicShareLink {
  return {
    slot: rec.slot,
    label: rec.label,
    mode: rec.mode,
    createdAt: rec.createdAt,
    expiresAt: rec.expiresAt,
    scopeClan: typeof rec.scopeClan === "string" && rec.scopeClan.trim() ? rec.scopeClan.trim() : null,
    scopeName: typeof rec.scopeName === "string" && rec.scopeName.trim() ? rec.scopeName.trim() : null,
  };
}

export async function listShareLinks(db: Bridge, ownerId: string): Promise<PublicShareLink[]> {
  const rows = await Promise.all(
    SLOTS.map(async (slot) => (await db("push.get_setting", { key: keyFor(ownerId, slot) }))?.value),
  );
  return rows.flatMap((rec) => (isRecordActive(rec) ? [toPublic(rec)] : []));
}

export async function manageShareLinks(db: Bridge, ownerId: string, action: ShareManageAction) {
  if (action.action === "revoke") {
    await db("push.set_setting", { key: keyFor(ownerId, action.slot), value: null });
    return { links: await listShareLinks(db, ownerId) };
  }

  const rows = await Promise.all(
    SLOTS.map(async (slot) => (await db("push.get_setting", { key: keyFor(ownerId, slot) }))?.value),
  );
  const freeIndex = rows.findIndex((rec) => !isRecordActive(rec));
  if (freeIndex === -1) {
    return { full: true, links: rows.flatMap((rec) => (isRecordActive(rec) ? [toPublic(rec)] : [])) };
  }
  const slot = SLOTS[freeIndex];
  const token = `sh1.${ownerId}.${slot}.${randomBytes(32).toString("base64url")}`;
  const now = Date.now();
  const record: StoredShareLink = {
    slot,
    label: action.label.normalize("NFC").slice(0, 60),
    mode: action.mode,
    createdAt: now,
    expiresAt: action.days > 0 ? now + action.days * 86_400_000 : null,
    scopeClan: action.scopeClan ? action.scopeClan.normalize("NFC").slice(0, 80) : null,
    scopeName: action.scopeClan && action.scopeName ? action.scopeName.normalize("NFC").slice(0, 120) : null,
    hash: digest(token).toString("hex"),
  };
  await db("push.set_setting", { key: keyFor(ownerId, slot), value: record });
  const links = rows
    .map((rec, i) => (i === freeIndex ? toPublic(record) : isRecordActive(rec) ? toPublic(rec) : null))
    .filter((x): x is PublicShareLink => x !== null);
  return { links, link: toPublic(record), token };
}

export async function authorizeShareLink(db: Bridge, header: string | null) {
  const match = /^Bearer (sh1\.([1-9]\d{0,19})\.([1-9]|10)\.[\w-]{43})$/.exec(header || "");
  if (!match) return null;
  const [, token, ownerId, slotStr] = match;
  const slot = Number(slotStr);
  const rec = (await db("push.get_setting", { key: keyFor(ownerId, slot) }))?.value;
  if (!isRecordActive(rec)) return null;
  if (!timingSafeEqual(digest(token), Buffer.from(rec.hash, "hex"))) return null;
  const { user } = await db("genealogy.find_user_by_id", { id: ownerId });
  if (!user || String(user.id) !== ownerId || Number(user.disabled) !== 0) return null;
  return {
    ownerId,
    slot,
    label: rec.label,
    mode: rec.mode,
    expiresAt: rec.expiresAt,
    scopeClan: typeof rec.scopeClan === "string" && rec.scopeClan.trim() ? rec.scopeClan.trim() : null,
    scopeName: typeof rec.scopeName === "string" && rec.scopeName.trim() ? rec.scopeName.trim() : null,
    ownerName: String(user.full_name || user.username || ""),
  };
}

// -----------------------------------------------------------------------------
// Lineage-scoped tree projection & zero-leak edit merge (pure TypeScript)
// -----------------------------------------------------------------------------

type AnyPerson = Record<string, unknown>;
type AnyBranch = Record<string, unknown>;

function idOf(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}

function findPatriarchId(people: AnyPerson[], requestedRootId?: unknown): string | null {
  const byId = new Map<string, AnyPerson>();
  for (const p of people) {
    const id = idOf(p?.id);
    if (id) byId.set(id, p);
  }
  const req = idOf(requestedRootId);
  if (req && byId.has(req)) return req;
  const flagged = people.find((p) => p && p.isHead === true && idOf(p.id));
  if (flagged) return idOf(flagged.id);

  // Fallback: unparented non-spouse-card person with most descendants
  const children = new Map<string, string[]>();
  const hasParent = new Set<string>();
  for (const p of people) {
    const id = idOf(p?.id);
    if (!id) continue;
    for (const ref of [idOf(p.fatherId), idOf(p.motherId), idOf(p.parentId)]) {
      if (ref && ref !== id && byId.has(ref)) {
        hasParent.add(id);
        const list = children.get(ref) || [];
        if (!list.includes(id)) list.push(id);
        children.set(ref, list);
      }
    }
  }
  const pool = people.filter((p) => {
    const id = idOf(p?.id);
    return id && !hasParent.has(id);
  });
  const candidates = pool.length ? pool : people;
  let bestId: string | null = null;
  let bestScore = -1;
  for (const c of candidates) {
    const cid = idOf(c?.id);
    if (!cid) continue;
    const seen = new Set<string>([cid]);
    const q = [cid];
    while (q.length) {
      const cur = q.shift()!;
      for (const kid of children.get(cur) || []) {
        if (!seen.has(kid)) { seen.add(kid); q.push(kid); }
      }
    }
    const score = (c.isSpouseCard ? 0 : 1_000_000) + (seen.size - 1);
    if (score > bestScore) { bestScore = score; bestId = cid; }
  }
  return bestId;
}

export function resolveLineageScope(
  rawPeople: unknown[],
  rawBranches: unknown[],
  scopeClan: string,
): {
  scopeClan: string;
  scopeName: string;
  founderId: string | null;
  patriarchId: string | null;
  memberIds: Set<string>;
  scopedBranch: AnyBranch | null;
} | null {
  const key = String(scopeClan || "").trim();
  if (!key) return null;
  const people = Array.isArray(rawPeople) ? (rawPeople.filter((p) => p && typeof p === "object") as AnyPerson[]) : [];
  const branches = Array.isArray(rawBranches) ? (rawBranches.filter((b) => b && typeof b === "object") as AnyBranch[]) : [];

  const byId = new Map<string, AnyPerson>();
  const children = new Map<string, string[]>();
  const unions = new Map<string, string[]>();
  for (const p of people) {
    const id = idOf(p.id);
    if (!id) continue;
    byId.set(id, p);
  }
  for (const p of people) {
    const id = idOf(p.id);
    if (!id) continue;
    for (const ref of [idOf(p.fatherId), idOf(p.motherId), idOf(p.parentId)]) {
      if (ref && ref !== id && byId.has(ref)) {
        const list = children.get(ref) || [];
        if (!list.includes(id)) list.push(id);
        children.set(ref, list);
      }
    }
    if (Array.isArray(p.unions)) {
      for (const u of p.unions) {
        const pid = idOf((u as AnyPerson)?.partnerId);
        if (pid && pid !== id && byId.has(pid)) {
          const l1 = unions.get(id) || [];
          if (!l1.includes(pid)) l1.push(pid);
          unions.set(id, l1);
          const l2 = unions.get(pid) || [];
          if (!l2.includes(id)) l2.push(id);
          unions.set(pid, l2);
        }
      }
    }
  }

  const patriarchId = findPatriarchId(people);
  let branchRec = branches.find((b) => idOf(b.clan) === key) || null;
  let founderId: string | null = branchRec ? idOf(branchRec.founderId) : null;

  if (!branchRec) {
    branchRec = branches.find((b) => idOf(b.founderId) === key) || null;
    if (branchRec) founderId = idOf(branchRec.founderId);
  }
  if (!founderId && key.startsWith("branch-")) {
    const maybe = key.slice("branch-".length);
    if (byId.has(maybe)) founderId = maybe;
  }
  if (!founderId && byId.has(key)) {
    founderId = key;
  }
  if (!founderId && patriarchId) {
    for (const kidId of children.get(patriarchId) || []) {
      const kid = byId.get(kidId);
      if (kid && (idOf(kid.clan) === key || `branch-${kidId}` === key)) {
        founderId = kidId;
        break;
      }
    }
  }
  if (!branchRec && !founderId && !people.some((p) => idOf(p.clan) === key)) {
    return null;
  }

  const memberIds = new Set<string>();
  if (founderId && byId.has(founderId)) {
    memberIds.add(founderId);
    const q = [founderId];
    while (q.length) {
      const cur = q.shift()!;
      for (const spId of unions.get(cur) || []) {
        if (spId !== patriarchId && !memberIds.has(spId)) memberIds.add(spId);
      }
      for (const kidId of children.get(cur) || []) {
        if (kidId !== patriarchId && !memberIds.has(kidId)) {
          memberIds.add(kidId);
          q.push(kidId);
        }
      }
    }
  }
  for (const p of people) {
    const pid = idOf(p.id);
    if (!pid) continue;
    if (idOf(p.clan) === (branchRec ? idOf(branchRec.clan) : key) && (pid !== patriarchId || founderId === patriarchId)) {
      memberIds.add(pid);
    }
  }

  if (!memberIds.size) return null;
  const canonicalClan = (branchRec && idOf(branchRec.clan)) || key;
  const founderObj = founderId ? byId.get(founderId) : null;
  const scopeName = String(
    branchRec?.name ||
    founderObj?.name ||
    founderObj?.firstName ||
    canonicalClan,
  ).trim();

  return {
    scopeClan: canonicalClan,
    scopeName,
    founderId: founderId && memberIds.has(founderId) ? founderId : null,
    patriarchId,
    memberIds,
    scopedBranch: branchRec ? { ...branchRec } : {
      clan: canonicalClan,
      name: scopeName,
      color: "#55C9A5",
      ...(founderId ? { founderId } : {}),
    },
  };
}

export function scopeTreeToClan(
  rawPeople: unknown[],
  rawBranches: unknown[],
  scopeClan: string,
) {
  const scope = resolveLineageScope(rawPeople, rawBranches, scopeClan);
  if (!scope) return null;
  const people = (rawPeople.filter((p) => p && typeof p === "object") as AnyPerson[])
    .filter((p) => scope.memberIds.has(idOf(p.id) || ""))
    .map((p) => {
      const copy: AnyPerson = { ...p };
      // Strip parent references pointing outside this lineage so private ancestor IDs do not leak.
      if (copy.fatherId && !scope.memberIds.has(String(copy.fatherId))) copy.fatherId = null;
      if (copy.motherId && !scope.memberIds.has(String(copy.motherId))) copy.motherId = null;
      if (copy.parentId && !scope.memberIds.has(String(copy.parentId))) copy.parentId = null;
      if (Array.isArray(copy.unions)) {
        copy.unions = copy.unions.filter((u) => scope.memberIds.has(idOf((u as AnyPerson)?.partnerId) || ""));
      }
      copy.isHead = Boolean(scope.founderId && String(copy.id) === scope.founderId);
      return copy;
    });

  return {
    ok: true as const,
    scopeClan: scope.scopeClan,
    scopeName: scope.scopeName,
    founderId: scope.founderId,
    rootId: scope.founderId || idOf(people[0]?.id) || null,
    people,
    branches: scope.scopedBranch ? [scope.scopedBranch] : [],
  };
}

export function mergeScopedTreeEdit(
  fullPeopleRaw: unknown[],
  fullBranchesRaw: unknown[],
  incomingPeopleRaw: unknown[],
  incomingBranchesRaw: unknown[],
  scopeClan: string,
  validators?: {
    validateDates?: (people: unknown[]) => { ok: boolean; error?: string };
    normalizeTree?: (people: unknown[], branches: unknown[], unions: unknown[], rootId?: unknown) => {
      people: AnyPerson[];
      branches: AnyBranch[];
      unions: unknown[];
      rootId: string | null;
    };
  },
): {
  ok: true;
  people: AnyPerson[];
  branches: AnyBranch[];
  unions: unknown[];
  rootId: string | null;
  error?: undefined;
  status?: undefined;
} | {
  ok: false;
  status: number;
  error: string;
} {
  const scope = resolveLineageScope(fullPeopleRaw, fullBranchesRaw, scopeClan);
  if (!scope) return { ok: false, status: 404, error: "Ընտրված ազգը չի գտնվել։" };

  const fullPeople = fullPeopleRaw.filter((p) => p && typeof p === "object") as AnyPerson[];
  const fullBranches = fullBranchesRaw.filter((b) => b && typeof b === "object") as AnyBranch[];
  const incomingPeople = incomingPeopleRaw.filter((p) => p && typeof p === "object") as AnyPerson[];
  const incomingBranches = incomingBranchesRaw.filter((b) => b && typeof b === "object") as AnyBranch[];

  const fullById = new Map<string, AnyPerson>();
  for (const p of fullPeople) {
    const id = idOf(p.id);
    if (id) fullById.set(id, p);
  }

  // Reject any attempt to touch people belonging to other lineages.
  const incomingIds = new Set<string>();
  const sanitizedIncoming: AnyPerson[] = [];
  for (const p of incomingPeople) {
    const id = idOf(p.id);
    if (!id) continue;
    if (incomingIds.has(id)) continue;
    incomingIds.add(id);

    const existing = fullById.get(id);
    if (existing && !scope.memberIds.has(id)) {
      return { ok: false, status: 403, error: "Չեք կարող փոփոխել այլ ազգի անձանց։" };
    }

    const copy: AnyPerson = { ...p };
    // Never let a scoped editor hijack the real patriarch flag.
    copy.isHead = Boolean(existing && existing.isHead === true);

    if (!existing) {
      // Newly added records are forced into the scoped lineage.
      copy.clan = scope.scopeClan;
    } else if (id === scope.founderId) {
      // Preserve founder's real parent links pointing to the patriarch (stripped on GET).
      copy.fatherId = existing.fatherId ?? null;
      copy.motherId = existing.motherId ?? null;
      copy.parentId = existing.parentId ?? null;
    } else if (id !== scope.founderId) {
      // Prevent changing parent links to people outside the lineage.
      for (const field of ["fatherId", "motherId", "parentId"] as const) {
        const ref = idOf(copy[field]);
        if (ref && !scope.memberIds.has(ref) && !incomingIds.has(ref) && !incomingPeople.some((x) => idOf(x.id) === ref)) {
          return { ok: false, status: 403, error: "Չեք կարող կապել այլ ազգի անձանց հետ։" };
        }
      }
    }

    // Keep any existing unions with people outside the scope immutable.
    if (existing && Array.isArray(existing.unions)) {
      const externalUnions = existing.unions.filter((u) => {
        const pid = idOf((u as AnyPerson)?.partnerId);
        return pid && !scope.memberIds.has(pid);
      });
      const internalIncoming = Array.isArray(copy.unions)
        ? copy.unions.filter((u) => {
            const pid = idOf((u as AnyPerson)?.partnerId);
            return pid && (scope.memberIds.has(pid) || incomingPeople.some((x) => idOf(x.id) === pid));
          })
        : [];
      copy.unions = [...internalIncoming, ...externalUnions];
    }

    sanitizedIncoming.push(copy);
  }

  // Prevent deleting the lineage founder through a scoped edit link.
  if (scope.founderId && !incomingIds.has(scope.founderId)) {
    return { ok: false, status: 403, error: "Չեք կարող ջնջել ազգի հիմնադիրին։" };
  }

  // Merge: keep every outside person untouched + replace allowed scope members with edited versions.
  const mergedPeople: AnyPerson[] = [];
  for (const p of fullPeople) {
    const id = idOf(p.id);
    if (!id) continue;
    if (!scope.memberIds.has(id)) {
      mergedPeople.push(p);
    }
  }
  mergedPeople.push(...sanitizedIncoming);

  // Merge branch metadata ONLY for this scoped lineage.
  const nextBranches = fullBranches.map((b) => {
    if (idOf(b.clan) !== scope.scopeClan) return b;
    const match = incomingBranches.find((ib) => idOf(ib.clan) === scope.scopeClan);
    if (!match) return b;
    return {
      ...b,
      name: typeof match.name === "string" && match.name.trim() ? match.name.trim().slice(0, 120) : b.name,
      color:
        /^#[0-9a-f]{3,8}$/i.test(String(match.color || "")) || /^hsl\(/i.test(String(match.color || ""))
          ? String(match.color)
          : b.color,
      ...(typeof match.surname === "string" ? { surname: match.surname.trim().slice(0, 80) } : {}),
      ...(typeof match.autoSurname === "boolean" ? { autoSurname: match.autoSurname } : {}),
      ...(match.customName === true ? { customName: true } : {}),
      ...(match.customColor === true ? { customColor: true } : {}),
    };
  });

  if (validators?.validateDates) {
    const dateCheck = validators.validateDates(mergedPeople);
    if (!dateCheck.ok) return { ok: false, status: 400, error: dateCheck.error || "Invalid dates" };
  }

  if (validators?.normalizeTree) {
    const normalized = validators.normalizeTree(mergedPeople, nextBranches, [], scope.patriarchId);
    return {
      ok: true,
      people: normalized.people,
      branches: normalized.branches,
      unions: normalized.unions,
      rootId: normalized.rootId,
    };
  }
  return {
    ok: true,
    people: mergedPeople,
    branches: nextBranches,
    unions: [],
    rootId: scope.patriarchId,
  };
}
