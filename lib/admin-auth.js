import { createHmac, timingSafeEqual } from "node:crypto";
import { verifyTotp } from "./security";

export const ADMIN_COOKIE = "royalarm_admin";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function isAdmin2faEnabled() {
  return Boolean(process.env.ROYALARM_IT_ADMIN_TOTP_SECRET?.trim());
}

export function isAdminUsernameConfigured() {
  return Boolean(process.env.ROYALARM_IT_ADMIN_USERNAME?.trim());
}

export function validAdminUsername(username) {
  const expected = process.env.ROYALARM_IT_ADMIN_USERNAME?.trim().toLowerCase();
  if (!expected) return true;
  const candidate = String(username || "").trim().toLowerCase();
  return Boolean(candidate) && safeEqual(candidate, expected);
}

export function validAdminPassword(password) {
  return Boolean(process.env.ROYALARM_IT_ADMIN_PASSWORD)
    && safeEqual(password, process.env.ROYALARM_IT_ADMIN_PASSWORD);
}

export function validAdminTotp(code) {
  const secret = process.env.ROYALARM_IT_ADMIN_TOTP_SECRET?.trim();
  if (!secret) return true;
  return verifyTotp(secret, String(code || ""), 1);
}

function challengeKey() {
  const secret = process.env.ROYALARM_IT_SESSION_SECRET;
  if (!secret) {
    throw new Error("Admin secret is not configured");
  }
  return createHmac("sha256", secret).update("royalarm-admin-2fa-challenge-v1").digest();
}

export function createAdminChallengeToken() {
  const exp = Date.now() + CHALLENGE_TTL_MS;
  const payload = `chg.${exp}`;
  const sig = createHmac("sha256", challengeKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminChallengeToken(token) {
  try {
    if (!token || typeof token !== "string") return false;
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== "chg") return false;
    const exp = Number(parts[1]);
    if (!Number.isFinite(exp) || exp < Date.now()) return false;
    const expected = createHmac("sha256", challengeKey())
      .update(`${parts[0]}.${parts[1]}`)
      .digest("base64url");
    return safeEqual(parts[2], expected);
  } catch {
    return false;
  }
}

export function adminToken() {
  const secret = process.env.ROYALARM_IT_SESSION_SECRET;
  if (!secret) {
    throw new Error("Admin secret is not configured");
  }
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `admin.${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function isAdmin(request) {
  try {
    const secret = process.env.ROYALARM_IT_SESSION_SECRET;
    if (!secret) return false;
    const token = request.cookies.get(ADMIN_COOKIE)?.value;
    if (!token) return false;
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== "admin") return false;
    const exp = Number(parts[1]);
    if (!Number.isFinite(exp) || exp < Date.now()) return false;
    const expected = createHmac("sha256", secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest("base64url");
    return safeEqual(parts[2], expected);
  } catch {
    return false;
  }
}
