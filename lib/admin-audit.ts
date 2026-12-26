import "server-only";
import { callMainDb, isMainDbConfigured } from "./main-db";
import { getClientIp } from "./security";

export async function logAdminAudit(
  request: Request | null,
  action: string,
  target = "",
  details = "",
): Promise<void> {
  if (!isMainDbConfigured()) return;
  try {
    await callMainDb("admin.audit_add", {
      createdAt: new Date().toISOString(),
      action: action.slice(0, 80),
      target: target.slice(0, 180),
      details: details.slice(0, 500),
      ip: request ? getClientIp(request) : "",
    });
  } catch {
    // Audit logging failure must never block authorized admin operations or expose secrets.
  }
}
