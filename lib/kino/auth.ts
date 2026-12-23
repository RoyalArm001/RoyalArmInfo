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

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = "v2:" + pbkdf2Sync(password, salt, 210000, 64, "sha512").toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, hash: string): boolean {
  const upgraded = hash.startsWith("v2:");
  const candidate = pbkdf2Sync(password, salt, upgraded ? 210000 : 12000, 64, "sha512").toString("hex");
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(upgraded ? hash.slice(3) : hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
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
