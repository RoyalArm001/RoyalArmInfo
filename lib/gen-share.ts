import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export type Bridge = (action: string, payload: Record<string, unknown>) => Promise<any>;
export type ShareMode = "view" | "edit";

const slotSchema = z.number().int().min(1).max(10);
export const shareManageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    label: z.string().trim().min(1).max(60),
    mode: z.enum(["view", "edit"]),
    days: z.union([z.literal(0), z.literal(7), z.literal(30), z.literal(90)]),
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
    ownerName: String(user.full_name || user.username || ""),
  };
}
