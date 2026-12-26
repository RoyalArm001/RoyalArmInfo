import { NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit } from "../../../../../lib/admin-audit";
import { apiErr, apiOk, recordSecurityEvent, requireControlAuth } from "../../../../../lib/control/rbac";
import { getControlApp, validateAppUrl } from "../../../../../lib/control/registry";
import { getEcosystemControls, saveEcosystemControls } from "../../../../../lib/ecosystem-controls";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PatchAppSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  url: z.string().trim().url().max(500).optional(),
  healthUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  category: z.enum(["core", "web", "media", "education", "infrastructure", "external"]).optional(),
  repo: z.string().trim().max(160).optional(),
  branch: z.string().trim().max(64).optional(),
  publicIndex: z.boolean().optional(),
  standalone: z.boolean().optional(),
  enabled: z.boolean().optional(),
  maintenance: z.boolean().optional(),
  maintenanceNote: z.string().trim().max(255).optional(),
  registrationsOpen: z.boolean().optional(),
  featureFlags: z.record(z.string(), z.boolean()).optional(),
  config: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);
  return apiOk({ app });
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "apps:write");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const { id } = await ctx.params;
  const existing = await getControlApp(id);
  if (!existing) return apiErr("Application not found", 404);

  const raw = await request.json().catch(() => null);
  const parsed = PatchAppSchema.safeParse(raw);
  if (!parsed.success) return apiErr("Invalid update payload", 400, { issues: parsed.error.issues });

  const merged = { ...existing, ...parsed.data };
  if (!validateAppUrl(merged.url) || (merged.healthUrl && !validateAppUrl(merged.healthUrl))) {
    return apiErr("URLs must be public HTTPS addresses", 400);
  }
  merged.domain = new URL(merged.url).hostname;

  try {
    // Sync maintenance / registrations with app_settings ecosystem-controls so live guards apply immediately.
    const eco = await getEcosystemControls({ bypassCache: true });
    if (eco.apps[id]) {
      eco.apps[id] = { maintenance: merged.maintenance, note: merged.maintenanceNote };
    }
    if (id === "genealogy") eco.registrations.genealogy = merged.registrationsOpen;
    if (id === "haylingo") eco.registrations.haylingo = merged.registrationsOpen;
    await saveEcosystemControls(eco);

    await callMainDb("control.apps.upsert", merged).catch(() => {});
    await logAdminAudit(
      request,
      "apps.update",
      `app:${id}`,
      `actor=${auth.principal.actor} maint=${merged.maintenance} reg=${merged.registrationsOpen} result=ok`,
    );
    return apiOk({ app: merged });
  } catch {
    return apiErr("Failed to update application", 502);
  }
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "apps:delete");
  if (!auth.ok) return auth.response;
  if (!isMainDbConfigured()) return apiErr("Database bridge not configured", 503);

  const { id } = await ctx.params;
  const existing = await getControlApp(id);
  if (!existing) return apiErr("Application not found", 404);
  if (existing.builtIn) {
    return apiErr("Built-in RoyalArm applications cannot be deleted (disable or toggle maintenance instead)", 400);
  }

  await callMainDb("control.apps.delete", { id });
  await logAdminAudit(request, "apps.delete", `app:${id}`, `actor=${auth.principal.actor} result=ok`);
  await recordSecurityEvent(request, "apps.deleted", "warn", auth.principal.actor, `app:${id}`, `Deleted custom app ${existing.domain}`);
  return apiOk({ id, deleted: true });
}
