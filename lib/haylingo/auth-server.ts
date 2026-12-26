import "server-only";
import {
  extractHayLingoSession,
  generateOneTimeToken,
  generateSessionToken,
  ParsedHayLingoSession,
} from "../../features/armeng/lib/mongodb";
import { callMainDb, isMainDbConfigured } from "../main-db";
import { checkMemoryRateLimit, getClientIp } from "../security";

export interface HayLingoProfileRecord {
  userId: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  suspended: boolean;
  failedLoginAttempts: number;
  lockedUntil: number | null;
  targetLevel: string;
  preferredLang: string;
  dailyGoalMinutes: number;
}

const memLockouts = new Map<string, { attempts: number; lockedUntil: number }>();
const MAX_LOCKOUT_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export async function checkHayLingoRateLimit(request: Request, bucket: string, maxAttempts: number, windowSec: number): Promise<boolean> {
  const ip = getClientIp(request);
  const mem = checkMemoryRateLimit(`hl:${bucket}:${ip}`, maxAttempts, windowSec);
  if (!mem.allowed) return false;
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("rate_limit.check", {
        key: `hl:${bucket}:${ip}`.slice(0, 191),
        windowSec,
      });
      return Number(res.attempts ?? 1) <= maxAttempts;
    } catch {
      return mem.allowed;
    }
  }
  return mem.allowed;
}

export function checkMemoryAccountLockout(email: string): { locked: boolean; retryAfterSec: number } {
  const rec = memLockouts.get(email);
  if (!rec) return { locked: false, retryAfterSec: 0 };
  if (rec.lockedUntil > Date.now()) {
    return { locked: true, retryAfterSec: Math.ceil((rec.lockedUntil - Date.now()) / 1000) };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordMemoryLoginFailure(email: string): number {
  const now = Date.now();
  const cur = memLockouts.get(email) || { attempts: 0, lockedUntil: 0 };
  const nextAttempts = cur.lockedUntil > now ? cur.attempts + 1 : cur.attempts + 1;
  const lockedUntil = nextAttempts >= MAX_LOCKOUT_ATTEMPTS ? now + LOCKOUT_MS : 0;
  memLockouts.set(email, { attempts: nextAttempts, lockedUntil });
  return nextAttempts;
}

export function clearMemoryLoginFailure(email: string): void {
  memLockouts.delete(email);
}

export async function loadHayLingoProfile(userId: string, email: string): Promise<HayLingoProfileRecord> {
  const fallback: HayLingoProfileRecord = {
    userId,
    email,
    displayName: email.split("@")[0] || "Learner",
    emailVerified: false,
    suspended: false,
    failedLoginAttempts: 0,
    lockedUntil: null,
    targetLevel: "A1",
    preferredLang: "hy",
    dailyGoalMinutes: 15,
  };
  if (!isMainDbConfigured()) return fallback;
  try {
    const res = await callMainDb("haylingo.profile.get", { userId: Number(userId) });
    const row = res?.profile as Record<string, unknown> | null;
    if (!row) return fallback;
    return {
      userId,
      email,
      displayName: String(row.display_name || fallback.displayName),
      emailVerified: Number(row.email_verified || 0) === 1,
      suspended: Number(row.suspended || 0) === 1,
      failedLoginAttempts: Number(row.failed_login_attempts || 0),
      lockedUntil: row.locked_until ? Number(row.locked_until) : null,
      targetLevel: String(row.target_level || "A1"),
      preferredLang: String(row.preferred_lang || "hy"),
      dailyGoalMinutes: Number(row.daily_goal_minutes || 15),
    };
  } catch {
    return fallback;
  }
}

export async function persistHayLingoProfile(profile: Partial<HayLingoProfileRecord> & { userId: string }): Promise<void> {
  if (!isMainDbConfigured()) return;
  try {
    await callMainDb("haylingo.profile.upsert", {
      userId: Number(profile.userId),
      displayName: profile.displayName ?? "",
      emailVerified: Boolean(profile.emailVerified),
      emailVerifiedAt: profile.emailVerified ? Date.now() : null,
      suspended: Boolean(profile.suspended),
      failedLoginAttempts: profile.failedLoginAttempts ?? 0,
      lockedUntil: profile.lockedUntil ?? null,
      targetLevel: profile.targetLevel ?? "A1",
      preferredLang: profile.preferredLang ?? "hy",
      dailyGoalMinutes: profile.dailyGoalMinutes ?? 15,
      now: Date.now(),
    });
  } catch {
    // Graceful degradation if migration 002 not yet applied on cPanel
  }
}

export async function createPersistedHayLingoSession(request: Request, userId: string): Promise<{ token: string; sid: string }> {
  const token = generateSessionToken(userId);
  const parts = token.split(".");
  const sid = parts[2];
  const exp = Number(parts[3]);
  if (isMainDbConfigured()) {
    try {
      await callMainDb("haylingo.sessions.create", {
        sessionId: sid,
        userId: Number(userId),
        ip: getClientIp(request),
        userAgent: (request.headers.get("user-agent") || "").slice(0, 250),
        now: Date.now(),
        expiresAt: exp,
      });
    } catch {
      // Migration 002 optional fallback
    }
  }
  return { token, sid };
}

export async function requireValidHayLingoSession(
  request: Request,
  bodyToken?: unknown,
): Promise<{ session: ParsedHayLingoSession; user: { id: string; email: string }; profile: HayLingoProfileRecord } | null> {
  const session = extractHayLingoSession(request, bodyToken);
  if (!session) return null;

  if (isMainDbConfigured()) {
    try {
      const sv = await callMainDb("haylingo.sessions.verify", { sessionId: session.sid });
      if (sv?.found && !sv.valid) return null;
    } catch {
      // Allow signed HMAC session if haylingo_sessions table not yet migrated
    }
    try {
      const found = await callMainDb("haylingo.find_user_by_id", { id: session.userId });
      const u = found?.user as { id?: string | number; email?: string } | null;
      if (!u || !u.email) return null;
      const profile = await loadHayLingoProfile(String(u.id ?? session.userId), String(u.email));
      if (profile.suspended) return null;
      return { session, user: { id: String(u.id ?? session.userId), email: String(u.email) }, profile };
    } catch {
      return null;
    }
  }
  return null;
}

export async function issueHayLingoAuthToken(args: {
  request: Request;
  userId: string;
  email: string;
  tokenType: "email_verify" | "password_reset";
  ttlMs: number;
}): Promise<{ rawToken: string; emailDispatched: boolean; deliveryMode: "resend" | "manual_token_only" }> {
  const { raw, hash } = generateOneTimeToken();
  const now = Date.now();
  if (isMainDbConfigured()) {
    try {
      await callMainDb("haylingo.tokens.create", {
        tokenHash: hash,
        userId: Number(args.userId),
        email: args.email,
        tokenType: args.tokenType,
        expiresAt: now + args.ttlMs,
        ip: getClientIp(args.request),
        now,
      });
    } catch {
      // Migration 002 not yet applied on cPanel
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "HayLingo <noreply@royalarm.uk>";
  if (resendKey) {
    const baseUrl = "https://armeng.royalarm.uk";
    const link =
      args.tokenType === "email_verify"
        ? `${baseUrl}/verify-email?token=${encodeURIComponent(raw)}`
        : `${baseUrl}/reset-password?token=${encodeURIComponent(raw)}`;
    const subject =
      args.tokenType === "email_verify"
        ? "HayLingo — Հաստատեք ձեր էլ. փոստը / Verify your email"
        : "HayLingo — Գաղտնաբառի վերականգնում / Reset your password";
    const text =
      args.tokenType === "email_verify"
        ? `Բարև ձեզ,\n\nՀաստատեք ձեր HayLingo էլ. փոստի հասցեն հետևյալ հղմամբ՝\n${link}\n\nՀղումը վավեր է 24 ժամ։`
        : `Բարև ձեզ,\n\nԳաղտնաբառը փոխելու համար անցեք հետևյալ հղմամբ՝\n${link}\n\nՀղումը վավեր է 1 ժամ։ Եթե դուք չեք կատարել այս հարցումը, անտեսեք նամակը։`;
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({ from: fromEmail, to: [args.email], subject, text }),
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        return { rawToken: raw, emailDispatched: true, deliveryMode: "resend" };
      }
    } catch {
      // Fall through honestly
    }
  }
  return { rawToken: raw, emailDispatched: false, deliveryMode: "manual_token_only" };
}

export async function logHayLingoSecurityEvent(
  request: Request,
  eventType: string,
  severity: "info" | "low" | "medium" | "high",
  actor: string,
  details: string,
): Promise<void> {
  if (!isMainDbConfigured()) return;
  try {
    await callMainDb("control.security_events.add", {
      eventType,
      severity,
      actor,
      ip: getClientIp(request),
      target: "armeng.royalarm.uk",
      details: details.slice(0, 480),
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking audit
  }
}
