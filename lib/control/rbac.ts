import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminCookiePayload, validAdminPassword } from "../admin-auth";
import { callMainDb, isMainDbConfigured } from "../main-db";
import { getClientIp, isAllowedOrigin } from "../security";

export type ControlRole = "super_admin" | "admin" | "operator" | "viewer";

export type ControlPermission =
  | "read"
  | "monitor"
  | "cache:clear"
  | "apps:write"
  | "apps:delete"
  | "users:write"
  | "users:delete"
  | "security:write"
  | "keys:manage"
  | "sessions:revoke"
  | "backups:create"
  | "settings:write"
  | "notifications:send"
  | "deployments:trigger";

export const ROLE_PERMISSIONS: Record<ControlRole, readonly ControlPermission[]> = {
  super_admin: [
    "read",
    "monitor",
    "cache:clear",
    "apps:write",
    "apps:delete",
    "users:write",
    "users:delete",
    "security:write",
    "keys:manage",
    "sessions:revoke",
    "backups:create",
    "settings:write",
    "notifications:send",
    "deployments:trigger",
  ],
  admin: [
    "read",
    "monitor",
    "cache:clear",
    "apps:write",
    "users:write",
    "users:delete",
    "security:write",
    "sessions:revoke",
    "backups:create",
    "settings:write",
    "notifications:send",
  ],
  operator: [
    "read",
    "monitor",
    "cache:clear",
    "apps:write",
    "users:write",
    "notifications:send",
  ],
  viewer: ["read", "monitor"],
};

export interface ControlPrincipal {
  authType: "cookie" | "api_key";
  actor: string;
  role: ControlRole;
  sessionId: string | null;
  apiKeyId: string | null;
  scopes: readonly string[];
  ip: string;
}

export function hasPermission(role: ControlRole, permission: ControlPermission, scopes?: readonly string[]): boolean {
  const allowed = ROLE_PERMISSIONS[role] || [];
  if (!allowed.includes(permission)) return false;
  if (scopes && scopes.length > 0 && !scopes.includes("*") && !scopes.includes(permission)) {
    return false;
  }
  return true;
}

export function verifyCsrfOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = request.headers.get("origin");
  if (origin) return isAllowedOrigin(origin);
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return isAllowedOrigin(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  // Allow non-browser same-host requests only when Sec-Fetch-Site isn't cross-site.
  const fetchSite = request.headers.get("sec-fetch-site");
  return !fetchSite || fetchSite === "same-origin" || fetchSite === "same-site" || fetchSite === "none";
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function recordSecurityEvent(
  request: Request | null,
  eventType: string,
  severity: "info" | "warn" | "high" | "critical",
  actor: string,
  target: string,
  details: string,
): Promise<void> {
  if (!isMainDbConfigured()) return;
  try {
    await callMainDb("control.security_events.add", {
      eventType: eventType.slice(0, 80),
      severity,
      actor: actor.slice(0, 120),
      ip: request ? getClientIp(request) : "",
      target: target.slice(0, 180),
      details: details.slice(0, 500),
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Never break control flow if security_events table is not migrated yet.
  }
}

export interface ControlAuthResult {
  ok: boolean;
  principal?: ControlPrincipal;
  response?: NextResponse;
}

export async function requireControlAuth(
  request: NextRequest,
  permission: ControlPermission = "read",
): Promise<ControlAuthResult> {
  const ip = getClientIp(request);

  // 1. Check Service-to-Service Bearer API Key (ractl_...)
  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ractl_")) {
    const rawKey = authHeader.slice(7).trim();
    if (!isMainDbConfigured()) {
      return { ok: false, response: apiErr("API keys require database connection", 503) };
    }
    try {
      const res = await callMainDb("control.api_keys.verify", { keyHash: sha256Hex(rawKey) });
      const row = res?.key;
      if (!row) {
        await recordSecurityEvent(request, "api_key.invalid", "warn", "api_key", request.nextUrl.pathname, "Rejected bearer key");
        return { ok: false, response: apiErr("Invalid or revoked API key", 401) };
      }
      const role = (row.role in ROLE_PERMISSIONS ? row.role : "viewer") as ControlRole;
      let scopes: string[] = [];
      try {
        const parsed = JSON.parse(row.scopes_json || "[]");
        if (Array.isArray(parsed)) scopes = parsed.map(String);
      } catch {
        scopes = [];
      }
      if (!hasPermission(role, permission, scopes)) {
        return { ok: false, response: apiErr(`Forbidden: missing permission '${permission}'`, 403) };
      }
      return {
        ok: true,
        principal: {
          authType: "api_key",
          actor: `key:${row.name}`,
          role,
          sessionId: null,
          apiKeyId: String(row.id),
          scopes,
          ip,
        },
      };
    } catch {
      return { ok: false, response: apiErr("API key verification unavailable", 503) };
    }
  }

  // 2. Cookie Session Authentication + CSRF Protection
  const payload = getAdminCookiePayload(request);
  if (!payload) {
    return { ok: false, response: apiErr("Unauthorized", 401) };
  }

  if (!verifyCsrfOrigin(request)) {
    await recordSecurityEvent(request, "csrf.blocked", "high", payload.actor, request.nextUrl.pathname, "Blocked cross-origin write");
    return { ok: false, response: apiErr("CSRF origin verification failed", 403) };
  }

  // Check session revocation against MySQL when sessionId is present
  if (payload.sessionId && isMainDbConfigured()) {
    try {
      const check = await callMainDb("control.sessions.verify", { sessionId: payload.sessionId });
      if (check?.found && !check?.valid) {
        return { ok: false, response: apiErr("Session expired or revoked", 401) };
      }
    } catch {
      // Fail open only when control_admin_sessions migration has not been applied yet;
      // HMAC cookie signature & expiry remain enforced.
    }
  }

  const role = (payload.role in ROLE_PERMISSIONS ? payload.role : "viewer") as ControlRole;
  if (!hasPermission(role, permission)) {
    return { ok: false, response: apiErr(`Forbidden: role '${role}' lacks '${permission}'`, 403) };
  }

  return {
    ok: true,
    principal: {
      authType: "cookie",
      actor: payload.actor,
      role,
      sessionId: payload.sessionId,
      apiKeyId: null,
      scopes: ["*"],
      ip,
    },
  };
}

export function verifyStepUpPassword(confirmPassword: unknown): boolean {
  if (typeof confirmPassword !== "string" || !confirmPassword) return false;
  return validAdminPassword(confirmPassword);
}

export function apiOk<T extends Record<string, unknown>>(data: T, status = 200): NextResponse {
  return NextResponse.json(
    { ok: true, apiVersion: "v1", ...data },
    {
      status,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export function apiErr(error: string, status = 400, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json(
    { ok: false, apiVersion: "v1", error, ...(extra || {}) },
    {
      status,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export function parseTimeRange(searchParams: URLSearchParams): {
  range: "24h" | "7d" | "30d" | "custom";
  sinceIso: string;
  untilIso: string;
  sinceMs: number;
  untilMs: number;
} {
  const raw = (searchParams.get("range") || "24h").toLowerCase();
  const now = Date.now();
  if (raw === "custom") {
    const from = Date.parse(searchParams.get("from") || "");
    const to = Date.parse(searchParams.get("to") || "");
    const sinceMs = Number.isFinite(from) ? from : now - 86_400_000;
    const untilMs = Number.isFinite(to) && to > sinceMs ? to : now;
    return {
      range: "custom",
      sinceIso: new Date(sinceMs).toISOString(),
      untilIso: new Date(untilMs).toISOString(),
      sinceMs,
      untilMs,
    };
  }
  const hours = raw === "30d" ? 720 : raw === "7d" ? 168 : 24;
  const range = raw === "30d" ? "30d" : raw === "7d" ? "7d" : "24h";
  const sinceMs = now - hours * 3_600_000;
  return {
    range,
    sinceIso: new Date(sinceMs).toISOString(),
    untilIso: new Date(now).toISOString(),
    sinceMs,
    untilMs: now,
  };
}
