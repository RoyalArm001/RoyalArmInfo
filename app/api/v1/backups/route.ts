import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { listControlApps } from "../../../../lib/control/registry";
import { getEcosystemControls } from "../../../../lib/ecosystem-controls";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  if (!isMainDbConfigured()) {
    return apiOk({ backups: [], note: "Database bridge not configured" });
  }
  try {
    const res = await callMainDb("control.backups.list");
    const backups = (Array.isArray(res?.backups) ? res.backups : []).map((b: any) => ({
      id: String(b.id),
      label: String(b.label),
      scope: String(b.scope),
      tables: (() => { try { return JSON.parse(b.tables_json || "[]"); } catch { return []; } })(),
      rowCounts: (() => { try { return JSON.parse(b.row_counts_json || "{}"); } catch { return {}; } })(),
      sizeBytes: Number(b.size_bytes || 0),
      createdBy: String(b.created_by || ""),
      createdAt: String(b.created_at || ""),
    }));
    return apiOk({ backups });
  } catch {
    return apiOk({ backups: [], note: "Run Control v2 DB migration to persist backup registry." });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "backups:create");
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const label = String(body?.label || `Snapshot ${new Date().toISOString().slice(0, 16)}`).trim().slice(0, 160);

  const [{ apps }, controls, statsRes] = await Promise.all([
    listControlApps(),
    getEcosystemControls().catch(() => null),
    isMainDbConfigured() ? callMainDb("admin.stats").catch(() => null) : Promise.resolve(null),
  ]);

  // Safe non-secret snapshot (zero passwords, zero hashes, zero private tree JSON).
  const snapshot = {
    schemaVersion: "control-v2-snapshot",
    createdAt: new Date().toISOString(),
    createdBy: auth.principal.actor,
    label,
    rowCounts: statsRes?.counts || {},
    apps: apps.map(({ id, name, domain, url, category, repo, branch, maintenance, registrationsOpen, featureFlags }) => ({
      id, name, domain, url, category, repo, branch, maintenance, registrationsOpen, featureFlags,
    })),
    controls,
  };

  const serialized = JSON.stringify(snapshot, null, 2);
  const id = randomUUID();
  const tables = Object.keys(statsRes?.counts || {});

  if (isMainDbConfigured()) {
    await callMainDb("control.backups.create", {
      id,
      label,
      scope: "ecosystem-config",
      tables,
      rowCounts: statsRes?.counts || {},
      sizeBytes: Buffer.byteLength(serialized, "utf8"),
      createdBy: auth.principal.actor,
    }).catch(() => {});
  }
  await logAdminAudit(request, "backups.create", `backup:${id.slice(0, 8)}`, `actor=${auth.principal.actor} bytes=${Buffer.byteLength(serialized, "utf8")}`);
  return apiOk({ id, label, sizeBytes: Buffer.byteLength(serialized, "utf8"), snapshot }, 201);
}
