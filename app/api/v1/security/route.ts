import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { isAdmin2faEnabled, isAdminUsernameConfigured } from "../../../../lib/admin-auth";
import {
  apiErr,
  apiOk,
  recordSecurityEvent,
  requireControlAuth,
  ROLE_PERMISSIONS,
  sha256Hex,
} from "../../../../lib/control/rbac";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateKeySchema = z.object({
  action: z.literal("create_api_key"),
  name: z.string().trim().min(2).max(120),
  role: z.enum(["super_admin", "admin", "operator", "viewer"]).default("operator"),
  scopes: z.array(z.string().trim().min(1).max(40)).max(20).optional().default(["read", "monitor"]),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const [eventsRes, limitsRes, keysRes] = await Promise.all([
    isMainDbConfigured() ? callMainDb("control.security_events.list", { limit: 150 }).catch(() => null) : Promise.resolve(null),
    isMainDbConfigured() ? callMainDb("admin.rate_limits.list").catch(() => null) : Promise.resolve(null),
    isMainDbConfigured() ? callMainDb("control.api_keys.list").catch(() => null) : Promise.resolve(null),
  ]);

  const events = Array.isArray(eventsRes?.events) ? eventsRes.events : [];
  return apiOk({
    posture: {
      adminPasswordSet: Boolean(process.env.ROYALARM_IT_ADMIN_PASSWORD),
      adminUsernameSet: isAdminUsernameConfigured(),
      adminSessionSecretSet: Boolean(process.env.ROYALARM_IT_SESSION_SECRET),
      admin2faEnabled: isAdmin2faEnabled(),
      githubWebhookSecretSet: Boolean(process.env.GITHUB_WEBHOOK_SECRET?.trim()),
      cloudflareTokenSet: Boolean(process.env.CLOUDFLARE_API_TOKEN?.trim() && process.env.CLOUDFLARE_ACCOUNT_ID?.trim()),
      cspActive: true,
      csrfOriginGuardActive: true,
      ssrfGuardActive: true,
      genNoIndex: true,
      pinGateRemoved: true,
      httpOnlyCookies: true,
      sameSiteStrict: true,
    },
    rbac: {
      currentRole: auth.principal.role,
      roles: ROLE_PERMISSIONS,
    },
    events,
    suspiciousEvents: events.filter((e: any) => e.severity === "high" || e.severity === "critical" || String(e.event_type).includes("failed")),
    rateLimits: Array.isArray(limitsRes?.limits) ? limitsRes.limits : [],
    apiKeys: (Array.isArray(keysRes?.keys) ? keysRes.keys : []).map((k: any) => ({
      id: String(k.id),
      name: String(k.name),
      keyPrefix: String(k.key_prefix),
      role: String(k.role),
      scopes: (() => {
        try { return JSON.parse(k.scopes_json || "[]"); } catch { return []; }
      })(),
      createdBy: String(k.created_by || ""),
      createdAt: Number(k.created_at) || null,
      lastUsedAt: k.last_used_at ? Number(k.last_used_at) : null,
      expiresAt: k.expires_at ? Number(k.expires_at) : null,
      revokedAt: k.revoked_at ? Number(k.revoked_at) : null,
    })),
    migrationNeeded: isMainDbConfigured() && (!eventsRes || !keysRes),
  });
}

export async function POST(request: NextRequest) {
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw) return apiErr("Invalid payload", 400);

  if (raw.action === "clear_rate_limits") {
    const auth = await requireControlAuth(request, "security:write");
    if (!auth.ok) return auth.response;
    if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);
    const key = typeof raw.key === "string" ? raw.key : "";
    await callMainDb("admin.rate_limits.clear", { key });
    await logAdminAudit(request, "security.rate_limits.clear", key || "all", `actor=${auth.principal.actor}`);
    return apiOk({ cleared: key || "all" });
  }

  const parsed = CreateKeySchema.safeParse(raw);
  if (!parsed.success) return apiErr("Invalid API key request", 400, { issues: parsed.error.issues });

  const auth = await requireControlAuth(request, "keys:manage");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const id = randomUUID();
  const plaintextKey = `ractl_${randomBytes(24).toString("base64url")}`;
  const keyPrefix = plaintextKey.slice(0, 14);
  const keyHash = sha256Hex(plaintextKey);
  const now = Date.now();
  const expiresAt = parsed.data.expiresInDays ? now + parsed.data.expiresInDays * 86_400_000 : null;

  try {
    await callMainDb("control.api_keys.create", {
      id,
      name: parsed.data.name,
      keyPrefix,
      keyHash,
      role: parsed.data.role,
      scopes: parsed.data.scopes,
      createdBy: auth.principal.actor,
      createdAt: now,
      expiresAt,
    });
    await logAdminAudit(request, "security.api_key.create", `key:${parsed.data.name}`, `actor=${auth.principal.actor} role=${parsed.data.role}`);
    await recordSecurityEvent(request, "api_key.created", "warn", auth.principal.actor, parsed.data.name, `role=${parsed.data.role} prefix=${keyPrefix}`);
    // Plaintext returned ONCE at creation; only SHA-256 is stored in MySQL.
    return apiOk({ id, name: parsed.data.name, keyPrefix, role: parsed.data.role, apiKey: plaintextKey, expiresAt }, 201);
  } catch {
    return apiErr("Failed to create API key. Run Control v2 DB migration first.", 502);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireControlAuth(request, "keys:manage");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const id = request.nextUrl.searchParams.get("keyId") || "";
  if (!id) return apiErr("Missing keyId", 400);

  await callMainDb("control.api_keys.revoke", { id });
  await logAdminAudit(request, "security.api_key.revoke", `key:${id}`, `actor=${auth.principal.actor}`);
  await recordSecurityEvent(request, "api_key.revoked", "warn", auth.principal.actor, id, "API key revoked");
  return apiOk({ id, revoked: true });
}
