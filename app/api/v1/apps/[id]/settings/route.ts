import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../../../lib/admin-audit";
import { apiErr, apiOk, requireControlAuth } from "../../../../../../lib/control/rbac";
import { getControlApp } from "../../../../../../lib/control/registry";
import { getEcosystemControls, saveEcosystemControls } from "../../../../../../lib/ecosystem-controls";
import { callMainDb, isMainDbConfigured } from "../../../../../../lib/main-db";
import { clearSearchCache } from "../../../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);
  return apiOk({
    appId: id,
    settings: {
      enabled: app.enabled,
      maintenance: app.maintenance,
      maintenanceNote: app.maintenanceNote,
      registrationsOpen: app.registrationsOpen,
      featureFlags: app.featureFlags,
      config: app.config,
    },
  });
}

export async function PUT(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireControlAuth(request, "apps:write");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const app = await getControlApp(id);
  if (!app) return apiErr("Application not found", 404);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return apiErr("Invalid JSON body", 400);

  if (body.action === "clear_cache") {
    if (id === "search" || id === "translate") {
      const cleared = clearSearchCache();
      await logAdminAudit(request, "app.cache.clear", `app:${id}`, `actor=${auth.principal.actor} cleared=${cleared}`);
      return apiOk({ appId: id, cleared });
    }
    return apiErr("This application does not expose an in-worker cache", 400);
  }

  if (!isMainDbConfigured()) return apiErr("Main database bridge not configured", 503);

  const updated = {
    ...app,
    enabled: typeof body.enabled === "boolean" ? body.enabled : app.enabled,
    maintenance: typeof body.maintenance === "boolean" ? body.maintenance : app.maintenance,
    maintenanceNote: typeof body.maintenanceNote === "string" ? body.maintenanceNote.trim().slice(0, 255) : app.maintenanceNote,
    registrationsOpen: typeof body.registrationsOpen === "boolean" ? body.registrationsOpen : app.registrationsOpen,
    featureFlags: body.featureFlags && typeof body.featureFlags === "object" ? (body.featureFlags as Record<string, boolean>) : app.featureFlags,
    config: body.config && typeof body.config === "object" ? (body.config as Record<string, string | number | boolean>) : app.config,
  };

  const eco = await getEcosystemControls({ bypassCache: true });
  if (eco.apps[id]) eco.apps[id] = { maintenance: updated.maintenance, note: updated.maintenanceNote };
  if (id === "genealogy") eco.registrations.genealogy = updated.registrationsOpen;
  if (id === "haylingo") eco.registrations.haylingo = updated.registrationsOpen;
  await saveEcosystemControls(eco);
  await callMainDb("control.apps.upsert", updated).catch(() => {});

  await logAdminAudit(
    request,
    "apps.settings.update",
    `app:${id}`,
    `actor=${auth.principal.actor} maint=${updated.maintenance} reg=${updated.registrationsOpen}`,
  );
  return apiOk({ appId: id, settings: updated });
}
