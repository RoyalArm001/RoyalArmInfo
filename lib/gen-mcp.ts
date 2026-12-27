import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export type Bridge = (action: string, payload: Record<string, unknown>) => Promise<any>;
const slot = z.number().int().min(1).max(5);
export const accessRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status") }),
  z.object({ action: z.literal("toggle"), enabled: z.boolean() }),
  z.object({ action: z.literal("issue"), slot, label: z.string().trim().min(1).max(60),
    role: z.enum(["summary", "reader", "editor"]), days: z.union([z.literal(1), z.literal(7), z.literal(30)]) }),
  z.object({ action: z.literal("revoke"), slot }),
]);
type Action = z.infer<typeof accessRequest>;
const digest = (token: string) => createHash("sha256").update(token).digest();
const prefix = (id: string) => "gen-mcp:v1:" + id + ":";
const slots = [1, 2, 3, 4, 5];

// The existing bridge calls its app_settings read/write methods push.*.
// Use independent rows so revoking one key cannot restore another one.
function settings(db: Bridge, id: string) {
  const key = (suffix: string | number) => prefix(id) + suffix;
  return {
    read: async (suffix: string | number) => (await db("push.get_setting", { key: key(suffix) })).value,
    write: (suffix: string | number, value: unknown) => db("push.set_setting", { key: key(suffix), value }),
  };
}

export async function activeOwner(db: Bridge, id: string) {
  const { user } = await db("genealogy.find_user_by_id", { id });
  return user && String(user.id) === id && Number(user.disabled) === 0 ? user : null;
}

export async function manageAccess(db: Bridge, id: string, action: Action) {
  const store = settings(db, id);
  let generation = await store.read("enabled");
  if (action.action === "toggle" && Boolean(generation) !== action.enabled) {
    // Never restore old credentials when the customer turns the service back on.
    generation = action.enabled ? randomBytes(16).toString("hex") : null;
    await store.write("enabled", generation);
  }
  if (!generation) return { enabled: false, grants: [] };
  if (action.action === "revoke") await store.write(action.slot, null);
  const records = await Promise.all(slots.map(s => store.read(s)));
  const grants = records.flatMap((g, i) => g?.generation === generation && g.expires > Date.now()
    ? [{ slot: slots[i], label: g.label, role: g.role, expires: g.expires }] : []);
  if (action.action !== "issue") return { enabled: true, grants };
  if (grants.some(g => g.slot === action.slot)) return { enabled: true, grants, conflict: true };
  const token = `gen1.${id}.${action.slot}.${randomBytes(32).toString("base64url")}`;
  const grant = { slot: action.slot, label: action.label, role: action.role, expires: Date.now() + 86400000 * action.days };
  await store.write(action.slot, { ...grant, generation, hash: digest(token).toString("hex") });
  return { enabled: true, grants: [...grants, grant], token };
}

export async function authorizeMcp(db: Bridge, header: string | null) {
  const match = /^Bearer (gen1\.([1-9]\d{0,19})\.([1-5])\.[\w-]{43})$/.exec(header || "");
  if (!match) return null;
  const [, token, id, slot] = match;
  const store = settings(db, id);
  const grant = await store.read(slot);
  if (!grant?.generation || !(grant.expires > Date.now()) ||
      !["summary", "reader", "editor"].includes(grant.role) || !/^[a-f0-9]{64}$/.test(grant.hash) ||
      !timingSafeEqual(digest(token), Buffer.from(grant.hash, "hex"))) return null;
  if (await store.read("enabled") !== grant.generation) return null;
  const user = await activeOwner(db, id);
  return user ? {
    id,
    role: grant.role as "summary" | "reader" | "editor",
    ownerName: String(user.full_name || user.username || ""),
    slot: Number(slot),
    label: String(grant.label || ""),
  } : null;
}
