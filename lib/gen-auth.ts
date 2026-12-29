import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { callMainDb } from "./main-db";
import { checkMemoryRateLimit } from "./security";

export const GEN_SESSION_COOKIE = "royalarm_gen_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
// Cloudflare Workers (workerd) rejects PBKDF2 iterations > 100,000 and the
// Free plan enforces tight per-request CPU limits (~10ms). Keep new hashes
// parameterized (v3:<iters>:<hex>) at 10,000 SHA-512 iterations (matching
// HayLingo & KinoArm) while staying async-compatible for existing callers.
const PBKDF2_ITERS = 10_000;
const PBKDF2_MAX_WORKERS_ITERS = 100_000;
const PBKDF2_V2_ITERS = 210_000;
const PBKDF2_LEGACY_ITERS = 12_000;

const fallbackSecret = randomBytes(32).toString("hex");

function deriveSigningKey(): Buffer {
  const base =
    process.env.GEN_SESSION_SECRET?.trim() ||
    process.env.MAIN_DB_API_TOKEN?.trim() ||
    process.env.ROYALARM_IT_SESSION_SECRET?.trim() ||
    fallbackSecret;
  return createHmac("sha256", base).update("royalarm-gen-cookie-key-v1").digest();
}

export async function hashGenPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, PBKDF2_ITERS, 64, "sha512").toString("hex");
  return { salt, hash: `v3:${PBKDF2_ITERS}:${hash}` };
}

export async function verifyGenPassword(password: string, salt: string, storedHash: string): Promise<boolean> {
  if (!password || !salt || !storedHash || password.length > 128) return false;
  let iters = PBKDF2_LEGACY_ITERS;
  let hex = storedHash;
  if (storedHash.startsWith("v3:")) {
    const parts = storedHash.split(":");
    const parsedIters = Number(parts[1]);
    if (parts.length !== 3 || !Number.isInteger(parsedIters) || parsedIters < 1_000 || parsedIters > PBKDF2_MAX_WORKERS_ITERS) {
      return false;
    }
    iters = parsedIters;
    hex = parts[2];
  } else if (storedHash.startsWith("v2:")) {
    iters = PBKDF2_V2_ITERS;
    hex = storedHash.slice(3);
  }
  if (iters > PBKDF2_MAX_WORKERS_ITERS) return false;
  try {
    const candidate = pbkdf2Sync(password, salt, iters, 64, "sha512");
    const expected = Buffer.from(hex, "hex");
    return expected.length === candidate.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

export type GenSessionActor =
  | { kind: "owner"; ownerId: string; sessionUserId: string }
  | { kind: "collaborator"; ownerId: string; slot: number; rev: number; sessionUserId: string };

function signRawSubject(subject: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `${subject}.${exp}`;
  const sig = createHmac("sha256", deriveSigningKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function signGenSessionToken(userId: string): string {
  return signRawSubject(userId);
}

export function signGenActorToken(actor: GenSessionActor): string {
  if (actor.kind === "owner") return signRawSubject(actor.ownerId);
  return signRawSubject(`c:${actor.ownerId}:${actor.slot}:${actor.rev}`);
}

export function verifyGenActorToken(token: string | null | undefined): GenSessionActor | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [subject, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = createHmac("sha256", deriveSigningKey())
    .update(`${subject}.${expStr}`)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (/^\d+$/.test(subject)) {
    return { kind: "owner", ownerId: subject, sessionUserId: subject };
  }
  const collabMatch = /^c:(\d+):([1-9]|10):([1-9]\d{0,9})$/.exec(subject);
  if (collabMatch) {
    const [, ownerId, slotStr, revStr] = collabMatch;
    return {
      kind: "collaborator",
      ownerId,
      slot: Number(slotStr),
      rev: Number(revStr),
      sessionUserId: `collab:${ownerId}:${slotStr}`,
    };
  }
  return null;
}

export function verifyGenSessionToken(token: string | null | undefined): string | null {
  const actor = verifyGenActorToken(token);
  return actor?.kind === "owner" ? actor.ownerId : null;
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      try { return decodeURIComponent(part.slice(idx + 1).trim()); }
      catch { return null; }
    }
  }
  return null;
}

export function getGenSessionActor(request: Request): GenSessionActor | null {
  const auth = request.headers.get("authorization") || "";
  if (auth.startsWith("Bearer ")) {
    const actor = verifyGenActorToken(auth.slice(7).trim());
    if (actor) return actor;
  }
  const cookieToken = readCookie(request.headers.get("cookie"), GEN_SESSION_COOKIE);
  return verifyGenActorToken(cookieToken);
}

export function getGenSessionUserId(request: Request): string | null {
  const actor = getGenSessionActor(request);
  return actor?.kind === "owner" ? actor.ownerId : null;
}

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return proto === "https" || request.url.startsWith("https://");
}

export function attachGenActorCookie(res: NextResponse, request: Request, actor: GenSessionActor): void {
  res.cookies.set({
    name: GEN_SESSION_COOKIE,
    value: signGenActorToken(actor),
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function attachGenSessionCookie(res: NextResponse, request: Request, userId: string): void {
  attachGenActorCookie(res, request, { kind: "owner", ownerId: userId, sessionUserId: userId });
}

export function clearGenSessionCookie(res: NextResponse, request: Request): void {
  res.cookies.set({
    name: GEN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 0,
  });
}

export async function checkGenRateLimit(
  request: Request,
  bucket: string,
  maxAttempts: number,
  windowSec = 900,
): Promise<boolean> {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const tag = createHmac("sha256", deriveSigningKey()).update("gen-rate-limit:" + ip).digest("hex");
  const key = `gen:${bucket}:${tag}`;
  if (!checkMemoryRateLimit(key, maxAttempts, windowSec).allowed) return false;
  try {
    const res = await callMainDb("rate_limit.check", {
      key,
      windowSec,
    });
    return Number(res.attempts ?? 1) <= maxAttempts;
  } catch {
    // Still subject to the in-process limit above when the bridge is offline.
    return true;
  }
}

export function publicGenUser(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    fullName: String(row.full_name || row.username),
    role: row.role === "admin" ? "admin" : "user",
    allowedClans: ["*"],
  };
}
