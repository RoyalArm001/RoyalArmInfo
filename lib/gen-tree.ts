import { createHmac, timingSafeEqual } from "node:crypto";

const SAFE_DATA_IMG_RE = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_PHOTO_CHARS = 240_000;

function sanitizeNoProto<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    out[k] = v;
  }
  return out as T;
}

export function sanitizeGenPhotoUrl(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.length > MAX_PHOTO_CHARS) return "";
  if (SAFE_DATA_IMG_RE.test(s)) return s;
  if (/^https?:\/\//i.test(s) && s.length <= 2048) return s;
  return "";
}

export function sanitizeGenSocialUrl(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s || s.length > 1024) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return "";
}

export function validateAndNormalizeTree(rawPeople: unknown[], rawBranches: unknown[]) {
  const seen = new Set<string>();
  const cleanPeople: Record<string, unknown>[] = [];

  for (const item of rawPeople) {
    if (!item || typeof item !== "object") continue;
    const p = sanitizeNoProto(item as Record<string, unknown>);
    const id = String(p.id ?? "").trim().slice(0, 64);
    const name = String(p.name ?? "").trim().slice(0, 160);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);

    const parentRaw = p.parentId ?? p.fatherId ?? null;
    let parentId = parentRaw != null && String(parentRaw).trim() !== "" ? String(parentRaw).trim().slice(0, 64) : null;
    if (parentId === id) parentId = null;

    const birthNum =
      p.birthYear !== null && p.birthYear !== undefined && String(p.birthYear).trim() !== "" ? Number(p.birthYear) : null;
    const deathNum =
      p.deathYear !== null && p.deathYear !== undefined && String(p.deathYear).trim() !== "" ? Number(p.deathYear) : null;
    const birthYear = birthNum !== null && Number.isFinite(birthNum) && birthNum >= 0 && birthNum <= 2200 ? Math.round(birthNum) : null;
    const deathYear = deathNum !== null && Number.isFinite(deathNum) && deathNum >= 0 && deathNum <= 2200 ? Math.round(deathNum) : null;
    const deceased = Boolean(p.deceased) || deathYear !== null;

    cleanPeople.push({
      ...p,
      id,
      name,
      parentId,
      fatherId: parentId,
      spouse: typeof p.spouse === "string" ? p.spouse.trim().slice(0, 160) : "",
      birthYear,
      deathYear,
      deceased,
      status: deceased ? "deceased" : "alive",
      sex:
        typeof p.sex === "string"
          ? p.sex.trim().slice(0, 16)
          : typeof p.gender === "string"
            ? p.gender.trim().slice(0, 16)
            : "",
      gender:
        typeof p.gender === "string"
          ? p.gender.trim().slice(0, 16)
          : typeof p.sex === "string"
            ? p.sex.trim().toLowerCase().slice(0, 16)
            : "",
      photoUrl: sanitizeGenPhotoUrl(p.photoUrl ?? p.photo),
      socialUrl: sanitizeGenSocialUrl(p.socialUrl ?? p.social),
      note: typeof p.note === "string" ? p.note.trim().slice(0, 2000) : "",
      clan: p.clan != null && String(p.clan).trim() !== "" ? String(p.clan).trim().slice(0, 80) : null,
    });
  }

  // Break any circular parent references to protect tree rendering & data integrity
  const byId = new Map(cleanPeople.map((p) => [String(p.id), p]));
  for (const p of cleanPeople) {
    if (p.parentId && !byId.has(String(p.parentId))) {
      p.parentId = null;
      p.fatherId = null;
      continue;
    }
    const visited = new Set<string>([String(p.id)]);
    let cur = p.parentId ? String(p.parentId) : null;
    while (cur) {
      if (visited.has(cur)) {
        p.parentId = null;
        p.fatherId = null;
        break;
      }
      visited.add(cur);
      const next = byId.get(cur);
      cur = next?.parentId ? String(next.parentId) : null;
    }
  }

  const seenClan = new Set<string>();
  const cleanBranches: Record<string, unknown>[] = [];
  for (const b of rawBranches) {
    if (!b || typeof b !== "object") continue;
    const obj = sanitizeNoProto(b as Record<string, unknown>);
    const clan = String(obj.clan ?? "").trim().slice(0, 80);
    if (!clan || seenClan.has(clan)) continue;
    seenClan.add(clan);
    cleanBranches.push({
      clan,
      name: String(obj.name ?? clan).trim().slice(0, 120),
      color:
        /^#[0-9a-f]{3,8}$/i.test(String(obj.color || "")) || /^hsl\(/i.test(String(obj.color || ""))
          ? String(obj.color)
          : "#55C9A5",
    });
  }

  return { people: cleanPeople, branches: cleanBranches };
}

function resetKey(): Buffer {
  const base =
    process.env.GEN_SESSION_SECRET?.trim() ||
    process.env.ROYALARM_IT_SESSION_SECRET?.trim() ||
    process.env.MAIN_DB_API_TOKEN?.trim() ||
    "gen-reset-fallback";
  return createHmac("sha256", base).update("royalarm-gen-reset-v1").digest();
}

export function signGenResetToken(userId: string, hashPrefix: string, ttlMs = 60 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const payload = `${userId}.${exp}`;
  const sig = createHmac("sha256", resetKey()).update(`${payload}.${hashPrefix}`).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyGenResetToken(token: string, hashPrefix: string): string | null {
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  if (!/^\d+$/.test(userId)) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = createHmac("sha256", resetKey()).update(`${userId}.${expStr}.${hashPrefix}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}
