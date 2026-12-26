import "server-only";
import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { isAdmin as isPortfolioAdmin } from "../admin-auth";
import { getKinoDb } from "./db";
import type { KinoUser, Lang } from "./types";

export const KINO_USER_COOKIE = "kinoarm_session";

const temporarySecret = randomBytes(32).toString("hex");
function sessionSecret(): string {
  return process.env.KINO_SESSION_SECRET || process.env.ROYALARM_IT_SESSION_SECRET || temporarySecret;
}

const PBKDF2_ITERS = 10_000;
const MAX_PASSWORD_BYTES = 128;

export function hashPassword(password: string): { salt: string; hash: string } {
  const bounded = String(password || "").slice(0, MAX_PASSWORD_BYTES);
  const salt = randomBytes(16).toString("hex");
  const hash = `v3:${PBKDF2_ITERS}:${pbkdf2Sync(bounded, salt, PBKDF2_ITERS, 64, "sha512").toString("hex")}`;
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, hash: string): boolean {
  if (!password || !salt || !hash || password.length > MAX_PASSWORD_BYTES) return false;
  let iters = 12_000;
  let hex = hash;
  if (hash.startsWith("v3:")) {
    const parts = hash.split(":");
    const parsed = Number(parts[1]);
    if (parts.length !== 3 || !Number.isInteger(parsed) || parsed < 1_000 || parsed > 100_000) return false;
    iters = parsed;
    hex = parts[2];
  } else if (hash.startsWith("v2:")) {
    iters = 210_000;
    hex = hash.slice(3);
  }
  if (!/^[a-f0-9]+$/i.test(hex) || hex.length % 2 !== 0) return false;
  const candidate = pbkdf2Sync(password, salt, iters, 64, "sha512");
  const expected = Buffer.from(hex, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function signUserToken(userId: number): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUserToken(token: string | undefined | null): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [idStr, expStr, sig] = parts;
  const exp = Number(expStr);
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = createHmac("sha256", sessionSecret()).update(`${idStr}.${expStr}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return id;
}

export function getSessionUser(req: NextRequest): KinoUser | null {
  const token = req.cookies.get(KINO_USER_COOKIE)?.value;
  const userId = verifyUserToken(token);
  if (!userId) return null;
  const db = getKinoDb();
  const row = db
    .prepare("SELECT id, username, email, display_name, role, preferred_lang, created_at FROM users WHERE id = ?")
    .get(userId);
  if (!row) return null;
  return {
    id: Number(row.id),
    username: String(row.username),
    email: String(row.email),
    display_name: String(row.display_name),
    role: row.role === "admin" ? "admin" : "user",
    preferred_lang: row.preferred_lang === "en" || row.preferred_lang === "ru" ? row.preferred_lang : "hy",
    created_at: String(row.created_at),
  };
}

export function isKinoAdmin(req: NextRequest): boolean {
  try {
    if (isPortfolioAdmin(req)) return true;
  } catch {}
  const user = getSessionUser(req);
  return Boolean(user && user.role === "admin");
}

export function normalizeLang(raw: string | null | undefined): Lang {
  if (raw === "en") return "en";
  if (raw === "ru") return "ru";
  return "hy";
}
