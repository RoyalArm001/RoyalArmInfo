import { NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { listControlApps, validateAppUrl } from "../../../../lib/control/registry";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateAppSchema = z.object({
  id: z.string().trim().min(2).max(64).regex(/^[a-z0-9._-]+$/),
  name: z.string().trim().min(2).max(160),
  url: z.string().trim().url().max(500),
  healthUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  category: z.enum(["core", "web", "media", "education", "infrastructure", "external"]).default("web"),
  repo: z.string().trim().max(160).optional().default(""),
  branch: z.string().trim().max(64).optional().default("main"),
  publicIndex: z.boolean().optional().default(true),
  standalone: z.boolean().optional().default(true),
  enabled: z.boolean().optional().default(true),
  maintenance: z.boolean().optional().default(false),
  maintenanceNote: z.string().trim().max(255).optional().default(""),
  registrationsOpen: z.boolean().optional().default(true),
  featureFlags: z.record(z.string(), z.boolean()).optional().default({}),
  config: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().default({}),
});

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { apps, dynamicBacked } = await listControlApps();
  return apiOk({ apps, dynamicBacked, total: apps.length });
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "apps:write");
  if (!auth.ok) return auth.response;

  if (!isMainDbConfigured()) {
    return apiErr("Dynamic registry requires MAIN_DB_API_URL and MAIN_DB_API_TOKEN", 503);
  }
  const raw = await request.json().catch(() => null);
  const parsed = CreateAppSchema.safeParse(raw);
  if (!parsed.success) {
    return apiErr("Invalid application payload", 400, { issues: parsed.error.issues });
  }
  const data = parsed.data;
  if (!validateAppUrl(data.url) || (data.healthUrl && !validateAppUrl(data.healthUrl))) {
    return apiErr("URLs must be public HTTPS addresses (SSRF protection)", 400);
  }
  const domain = new URL(data.url).hostname;
  try {
    await callMainDb("control.apps.upsert", { ...data, domain });
    await logAdminAudit(
      request,
      "apps.upsert",
      `app:${data.id}`,
      `actor=${auth.principal.actor} domain=${domain} result=ok`,
    );
    return apiOk({ id: data.id, domain }, 201);
  } catch {
    return apiErr("Failed to save application. Run Control v2 DB migration first.", 502);
  }
}
