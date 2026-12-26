import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { verifyTotp } from "./security";

export const ADMIN_COOKIE = "royalarm_admin";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const VALID_ROLES = new Set(["super_admin", "admin", "operator", "viewer"]);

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

/**
 * Resolve role for a username/password pair.
 * Supports primary env admin (super_admin) plus optional ROYALARM_IT_ADMIN_USERS
 * JSON array: [{ "username": "...", "password": "...", "role": "viewer|operator|admin|super_admin" }]
 */
export function authenticateAdminCredentials(username, password) {
  if (validAdminUsername(username) && validAdminPassword(password)) {
    const actor = String(username || process.env.ROYALARM_IT_ADMIN_USERNAME || "super_admin").trim().slice(0, 120) || "admin";
    return { ok: true, actor, role: "super_admin" };
  }
  const rawList = process.env.ROYALARM_IT_ADMIN_USERS?.trim();
  if (!rawList) return { ok: false, actor: "", role: "viewer" };
  try {
    const users = JSON.parse(rawList);
    if (!Array.isArray(users)) return { ok: false, actor: "", role: "viewer" };
    const uNorm = String(username || "").trim().toLowerCase();
    for (const entry of users) {
      if (!entry || typeof entry !== "object") continue;
      const eu = String(entry.username || "").trim().toLowerCase();
      const ep = String(entry.password || "");
      const er = VALID_ROLES.has(entry.role) ? entry.role : "viewer";
      if (eu && ep && safeEqual(uNorm, eu) && safeEqual(String(password || ""), ep)) {
        return { ok: true, actor: String(entry.username).trim().slice(0, 120), role: er };
      }
    }
  } catch {
    // Ignore malformed optional multi-user JSON
  }
  return { ok: false, actor: "", role: "viewer" };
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

export function createAdminChallengeToken(actor = "admin", role = "super_admin") {
  const exp = Date.now() + CHALLENGE_TTL_MS;
  const safeRole = VALID_ROLES.has(role) ? role : "super_admin";
  const safeActor = Buffer.from(String(actor || "admin").slice(0, 80)).toString("base64url");
  const payload = `chg.${safeActor}.${safeRole}.${exp}`;
  const sig = createHmac("sha256", challengeKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminChallengeToken(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length === 3 && parts[0] === "chg") {
      const exp = Number(parts[1]);
      if (!Number.isFinite(exp) || exp < Date.now()) return null;
      const expected = createHmac("sha256", challengeKey())
        .update(`${parts[0]}.${parts[1]}`)
        .digest("base64url");
      return safeEqual(parts[2], expected) ? { actor: "admin", role: "super_admin" } : null;
    }
    if (parts.length === 5 && parts[0] === "chg") {
      const exp = Number(parts[3]);
      if (!Number.isFinite(exp) || exp < Date.now()) return null;
      const payload = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3]}`;
      const expected = createHmac("sha256", challengeKey()).update(payload).digest("base64url");
      if (!safeEqual(parts[4], expected)) return null;
      const actor = Buffer.from(parts[1], "base64url").toString("utf8").slice(0, 120) || "admin";
      const role = VALID_ROLES.has(parts[2]) ? parts[2] : "super_admin";
      return { actor, role };
    }
    return null;
  } catch {
    return null;
  }
}

export function adminToken({ sessionId, actor = "admin", role = "super_admin" } = {}) {
  const secret = process.env.ROYALARM_IT_SESSION_SECRET;
  if (!secret) {
    throw new Error("Admin secret is not configured");
  }
  const sid = sessionId || randomBytes(16).toString("hex");
  const safeRole = VALID_ROLES.has(role) ? role : "super_admin";
  const safeActor = Buffer.from(String(actor || "admin").slice(0, 80)).toString("base64url");
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `v2.${sid}.${safeActor}.${safeRole}.${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return { token: `${payload}.${sig}`, sessionId: sid, expiresAt: exp, role: safeRole, actor };
}

export function parseAdminToken(rawToken) {
  try {
    const secret = process.env.ROYALARM_IT_SESSION_SECRET;
    if (!secret || !rawToken || typeof rawToken !== "string") return null;
    const parts = rawToken.split(".");
    // Legacy v1 format: admin.<exp>.<sig>
    if (parts.length === 3 && parts[0] === "admin") {
      const exp = Number(parts[1]);
      if (!Number.isFinite(exp) || exp < Date.now()) return null;
      const expected = createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest("base64url");
      if (!safeEqual(parts[2], expected)) return null;
      return { sessionId: null, actor: "admin", role: "super_admin", expiresAt: exp };
    }
    // Current v2 format: v2.<sid>.<actorB64>.<role>.<exp>.<sig>
    if (parts.length === 6 && parts[0] === "v2") {
      const exp = Number(parts[4]);
      if (!Number.isFinite(exp) || exp < Date.now()) return null;
      const payload = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3]}.${parts[4]}`;
      const expected = createHmac("sha256", secret).update(payload).digest("base64url");
      if (!safeEqual(parts[5], expected)) return null;
      const actor = Buffer.from(parts[2], "base64url").toString("utf8").slice(0, 120) || "admin";
      const role = VALID_ROLES.has(parts[3]) ? parts[3] : "viewer";
      return { sessionId: parts[1], actor, role, expiresAt: exp };
    }
    return null;
  } catch {
    return null;
  }
}

export function getAdminCookiePayload(request) {
  const raw = request.cookies?.get?.(ADMIN_COOKIE)?.value;
  return parseAdminToken(raw);
}

export function isAdmin(request) {
  return Boolean(getAdminCookiePayload(request));
}
