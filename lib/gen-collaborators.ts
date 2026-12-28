import { z } from "zod";
import { hashGenPassword, verifyGenPassword } from "./gen-auth";
import { resolveLineageScope, type Bridge, type ShareMode } from "./gen-share";

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const slotSchema = z.number().int().min(1).max(10);
const roleSchema = z.enum(["view", "edit"]);
const daysSchema = z.union([z.literal(0), z.literal(7), z.literal(30), z.literal(90)]);

export const collaboratorManageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    fullName: z.string().trim().min(1).max(120),
    username: z.string().trim().regex(USERNAME_RE),
    password: z.string().min(10).max(128),
    role: roleSchema,
    days: daysSchema,
    scopeClan: z.string().trim().min(1).max(80).nullable().optional(),
    scopeName: z.string().trim().min(1).max(120).nullable().optional(),
  }),
  z.object({
    action: z.literal("update"),
    slot: slotSchema,
    fullName: z.string().trim().min(1).max(120).optional(),
    role: roleSchema.optional(),
    disabled: z.boolean().optional(),
    days: daysSchema.optional(),
    scopeClan: z.string().trim().min(1).max(80).nullable().optional(),
    scopeName: z.string().trim().min(1).max(120).nullable().optional(),
  }),
  z.object({
    action: z.literal("reset_password"),
    slot: slotSchema,
    password: z.string().min(10).max(128),
  }),
  z.object({
    action: z.literal("revoke"),
    slot: slotSchema,
  }),
]);

export type CollaboratorManageAction = z.infer<typeof collaboratorManageSchema>;

export type PublicCollaborator = {
  slot: number;
  username: string;
  fullName: string;
  role: ShareMode;
  scopeClan: string | null;
  scopeName: string | null;
  disabled: boolean;
  expired: boolean;
  createdAt: number;
  expiresAt: number | null;
  lastLoginAt: number | null;
};

export type StoredCollaborator = {
  slot: number;
  ownerId: string;
  username: string;
  usernameLower: string;
  fullName: string;
  role: ShareMode;
  scopeClan: string | null;
  scopeName: string | null;
  salt: string;
  hash: string;
  rev: number;
  disabled: boolean;
  createdAt: number;
  expiresAt: number | null;
  lastLoginAt: number | null;
};

const slotKey = (ownerId: string, slot: number) => `gen-collab:v1:${ownerId}:${slot}`;
const usernameKey = (usernameLower: string) => `gen-collab-user:v1:${usernameLower}`;

function isStoredRecord(rec: unknown): rec is StoredCollaborator {
  if (!rec || typeof rec !== "object") return false;
  const g = rec as Record<string, unknown>;
  if (typeof g.slot !== "number" || g.slot < 1 || g.slot > 10) return false;
  if (g.role !== "view" && g.role !== "edit") return false;
  if (typeof g.usernameLower !== "string" || !USERNAME_RE.test(g.usernameLower)) return false;
  if (typeof g.salt !== "string" || typeof g.hash !== "string" || !g.hash) return false;
  if (typeof g.rev !== "number" || !Number.isInteger(g.rev) || g.rev < 1) return false;
  return true;
}

function isExpired(rec: StoredCollaborator): boolean {
  return rec.expiresAt !== null && (typeof rec.expiresAt !== "number" || rec.expiresAt <= Date.now());
}

function toPublic(rec: StoredCollaborator): PublicCollaborator {
  return {
    slot: rec.slot,
    username: rec.username,
    fullName: rec.fullName,
    role: rec.role,
    scopeClan: typeof rec.scopeClan === "string" && rec.scopeClan.trim() ? rec.scopeClan.trim() : null,
    scopeName: typeof rec.scopeName === "string" && rec.scopeName.trim() ? rec.scopeName.trim() : null,
    disabled: Boolean(rec.disabled),
    expired: isExpired(rec),
    createdAt: rec.createdAt,
    expiresAt: rec.expiresAt,
    lastLoginAt: typeof rec.lastLoginAt === "number" ? rec.lastLoginAt : null,
  };
}

export async function listCollaborators(db: Bridge, ownerId: string): Promise<PublicCollaborator[]> {
  const rows = await Promise.all(
    SLOTS.map(async (slot) => (await db("push.get_setting", { key: slotKey(ownerId, slot) }))?.value),
  );
  return rows.flatMap((rec) => (isStoredRecord(rec) ? [toPublic(rec)] : []));
}

export async function isCollaboratorUsernameTaken(db: Bridge, username: string): Promise<boolean> {
  const lower = String(username || "").trim().toLowerCase();
  if (!USERNAME_RE.test(lower)) return false;
  const idx = (await db("push.get_setting", { key: usernameKey(lower) }))?.value as Record<string, unknown> | null;
  if (!idx || !idx.ownerId || !idx.slot) return false;
  const rec = (await db("push.get_setting", { key: slotKey(String(idx.ownerId), Number(idx.slot)) }))?.value;
  return isStoredRecord(rec);
}

export async function manageCollaborators(
  db: Bridge,
  ownerId: string,
  action: CollaboratorManageAction,
) {
  if (action.action === "revoke") {
    const existing = (await db("push.get_setting", { key: slotKey(ownerId, action.slot) }))?.value;
    if (isStoredRecord(existing)) {
      await db("push.set_setting", { key: usernameKey(existing.usernameLower), value: null });
    }
    await db("push.set_setting", { key: slotKey(ownerId, action.slot), value: null });
    return { ok: true as const, collaborators: await listCollaborators(db, ownerId) };
  }

  if (action.action === "create") {
    const usernameLower = action.username.toLowerCase();
    const ownerCheck = await db("genealogy.find_user", { identifier: usernameLower });
    if (ownerCheck?.user) {
      return {
        ok: false as const,
        status: 409,
        error: "Այս մուտքանունով արդեն կա գրանցված օգտատեր։",
      };
    }
    if (await isCollaboratorUsernameTaken(db, usernameLower)) {
      return {
        ok: false as const,
        status: 409,
        error: "Այս մուտքանունն արդեն զբաղված է մուտքի ցուցակում։",
      };
    }

    const rows = await Promise.all(
      SLOTS.map(async (slot) => (await db("push.get_setting", { key: slotKey(ownerId, slot) }))?.value),
    );
    const freeIndex = rows.findIndex((rec) => !isStoredRecord(rec));
    if (freeIndex === -1) {
      return {
        ok: false as const,
        status: 409,
        error: "Առավելագույնը 10 օգտատեր։ Նախ հեռացրեք որևէ մեկին։",
        collaborators: rows.flatMap((rec) => (isStoredRecord(rec) ? [toPublic(rec)] : [])),
      };
    }

    let scopeClan: string | null = null;
    let scopeName: string | null = null;
    if (action.scopeClan) {
      const tree = await db("genealogy.get_tree", { userId: ownerId });
      const resolved = resolveLineageScope(
        Array.isArray(tree.people) ? tree.people : [],
        Array.isArray(tree.branches) ? tree.branches : [],
        action.scopeClan,
      );
      if (!resolved) {
        return { ok: false as const, status: 400, error: "Ընտրված ազգը չի գտնվել տոհմածառում։" };
      }
      scopeClan = resolved.scopeClan;
      scopeName = (action.scopeName || resolved.scopeName).normalize("NFC").slice(0, 120);
    }

    const slot = SLOTS[freeIndex];
    const now = Date.now();
    const { salt, hash } = await hashGenPassword(action.password);
    const record: StoredCollaborator = {
      slot,
      ownerId,
      username: action.username.normalize("NFC"),
      usernameLower,
      fullName: action.fullName.normalize("NFC").slice(0, 120),
      role: action.role,
      scopeClan,
      scopeName,
      salt,
      hash,
      rev: 1,
      disabled: false,
      createdAt: now,
      expiresAt: action.days > 0 ? now + action.days * 86_400_000 : null,
      lastLoginAt: null,
    };

    await db("push.set_setting", { key: slotKey(ownerId, slot), value: record });
    await db("push.set_setting", { key: usernameKey(usernameLower), value: { ownerId, slot } });
    return {
      ok: true as const,
      collaborator: toPublic(record),
      collaborators: await listCollaborators(db, ownerId),
    };
  }

  const existing = (await db("push.get_setting", { key: slotKey(ownerId, action.slot) }))?.value;
  if (!isStoredRecord(existing) || String(existing.ownerId) !== String(ownerId)) {
    return { ok: false as const, status: 404, error: "Օգտատերը չի գտնվել։" };
  }

  if (action.action === "reset_password") {
    const { salt, hash } = await hashGenPassword(action.password);
    const next: StoredCollaborator = {
      ...existing,
      salt,
      hash,
      rev: existing.rev + 1,
    };
    await db("push.set_setting", { key: slotKey(ownerId, action.slot), value: next });
    return {
      ok: true as const,
      collaborator: toPublic(next),
      collaborators: await listCollaborators(db, ownerId),
    };
  }

  // action === "update"
  let nextScopeClan = existing.scopeClan;
  let nextScopeName = existing.scopeName;
  if (action.scopeClan === null) {
    nextScopeClan = null;
    nextScopeName = null;
  } else if (typeof action.scopeClan === "string") {
    const tree = await db("genealogy.get_tree", { userId: ownerId });
    const resolved = resolveLineageScope(
      Array.isArray(tree.people) ? tree.people : [],
      Array.isArray(tree.branches) ? tree.branches : [],
      action.scopeClan,
    );
    if (!resolved) {
      return { ok: false as const, status: 400, error: "Ընտրված ազգը չի գտնվել տոհմածառում։" };
    }
    nextScopeClan = resolved.scopeClan;
    nextScopeName = (action.scopeName || resolved.scopeName).normalize("NFC").slice(0, 120);
  }

  const now = Date.now();
  const nextExpiresAt =
    action.days === undefined ? existing.expiresAt : (action.days > 0 ? now + action.days * 86_400_000 : null);
  const nextRole = action.role ?? existing.role;
  const nextDisabled = action.disabled ?? existing.disabled;
  const permissionsChanged =
    nextRole !== existing.role || nextDisabled !== existing.disabled || nextScopeClan !== existing.scopeClan;

  const updated: StoredCollaborator = {
    ...existing,
    fullName: action.fullName ? action.fullName.normalize("NFC").slice(0, 120) : existing.fullName,
    role: nextRole,
    disabled: nextDisabled,
    expiresAt: nextExpiresAt,
    scopeClan: nextScopeClan,
    scopeName: nextScopeName,
    rev: permissionsChanged ? existing.rev + 1 : existing.rev,
  };
  await db("push.set_setting", { key: slotKey(ownerId, action.slot), value: updated });
  return {
    ok: true as const,
    collaborator: toPublic(updated),
    collaborators: await listCollaborators(db, ownerId),
  };
}

export async function authenticateCollaborator(db: Bridge, identifier: string, password: string) {
  const lower = String(identifier || "").trim().toLowerCase();
  if (!USERNAME_RE.test(lower) || !password || password.length > 128) return null;
  const idx = (await db("push.get_setting", { key: usernameKey(lower) }))?.value as Record<string, unknown> | null;
  if (!idx?.ownerId || !idx?.slot) return null;
  const ownerId = String(idx.ownerId);
  const slot = Number(idx.slot);
  const rec = (await db("push.get_setting", { key: slotKey(ownerId, slot) }))?.value;
  if (!isStoredRecord(rec) || rec.usernameLower !== lower) return null;
  if (rec.disabled || isExpired(rec)) return null;
  if (!(await verifyGenPassword(password, rec.salt, rec.hash))) return null;

  const ownerRes = await db("genealogy.find_user_by_id", { id: ownerId });
  const owner = ownerRes?.user as Record<string, unknown> | null;
  if (!owner || String(owner.id) !== ownerId || Number(owner.disabled) !== 0) return null;

  const touched: StoredCollaborator = { ...rec, lastLoginAt: Date.now() };
  await db("push.set_setting", { key: slotKey(ownerId, slot), value: touched });

  return {
    ownerId,
    slot,
    rev: rec.rev,
    collaborator: toPublic(touched),
    ownerName: String(owner.full_name || owner.username || ""),
  };
}

export async function authorizeCollaboratorSession(
  db: Bridge,
  actor: { ownerId: string; slot: number; rev: number },
) {
  const rec = (await db("push.get_setting", { key: slotKey(actor.ownerId, actor.slot) }))?.value;
  if (!isStoredRecord(rec)) return null;
  if (String(rec.ownerId) !== actor.ownerId || rec.rev !== actor.rev) return null;
  if (rec.disabled || isExpired(rec)) return null;

  const ownerRes = await db("genealogy.find_user_by_id", { id: actor.ownerId });
  const owner = ownerRes?.user as Record<string, unknown> | null;
  if (!owner || String(owner.id) !== actor.ownerId || Number(owner.disabled) !== 0) return null;

  return {
    ownerId: actor.ownerId,
    slot: actor.slot,
    collaborator: toPublic(rec),
    ownerName: String(owner.full_name || owner.username || ""),
  };
}

export function publicCollaboratorUser(auth: {
  ownerId: string;
  slot: number;
  collaborator: PublicCollaborator;
  ownerName: string;
}) {
  const c = auth.collaborator;
  const isEdit = c.role === "edit";
  return {
    id: `collab:${auth.ownerId}:${auth.slot}`,
    ownerId: auth.ownerId,
    username: c.username,
    email: "",
    fullName: c.fullName,
    role: isEdit ? "user" : "viewer",
    allowedClans: isEdit ? (c.scopeClan ? [c.scopeClan] : ["*"]) : [],
    accessType: "collaborator",
    accessRole: c.role,
    scopeClan: c.scopeClan,
    scopeName: c.scopeName,
    ownerName: auth.ownerName,
  };
}
