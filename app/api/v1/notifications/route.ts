import { NextRequest } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { apiErr, apiOk, requireControlAuth } from "../../../../lib/control/rbac";
import { getEcosystemControls } from "../../../../lib/ecosystem-controls";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { notifyAppUsers } from "../../../../lib/push";
import { getRedis } from "../../../../lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeTargetUrl(raw: unknown): string {
  const fallback = "https://it.royalarm.uk/";
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "https:" && (u.hostname === "royalarm.uk" || u.hostname.endsWith(".royalarm.uk"))) {
      return u.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "read");
  if (!auth.ok) return auth.response;

  let pushSubscribers: number | null = null;
  let pushSource = "unavailable";
  try {
    if (isMainDbConfigured()) {
      const r = await callMainDb("push.list_subs");
      pushSubscribers = Array.isArray(r.subscriptions) ? r.subscriptions.length : 0;
      pushSource = "mysql";
    } else if (process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN) {
      const m = await getRedis().smembers("royalarm:push-subscriptions");
      pushSubscribers = m.length;
      pushSource = "redis";
    }
  } catch {
    pushSubscribers = null;
  }

  const [requestsRes, specRes, controls] = await Promise.all([
    isMainDbConfigured() ? callMainDb("service_requests.list", { limit: 200 }).catch(() => null) : Promise.resolve(null),
    isMainDbConfigured() ? callMainDb("specialists.list", { limit: 200 }).catch(() => null) : Promise.resolve(null),
    getEcosystemControls().catch(() => null),
  ]);

  return apiOk({
    push: {
      subscribers: pushSubscribers,
      source: pushSource,
      vapidConfigured: Boolean(process.env.ROYALARM_IT_VAPID_PUBLIC_KEY || isMainDbConfigured()),
    },
    email: {
      configured: Boolean(process.env.RESEND_API_KEY?.trim() || process.env.SMTP_HOST?.trim()),
      provider: process.env.RESEND_API_KEY?.trim()
        ? "Resend"
        : process.env.SMTP_HOST?.trim()
          ? "SMTP"
          : "Not Connected",
    },
    announcement: controls?.announcement || { enabled: false, text: "", level: "info" },
    requests: Array.isArray(requestsRes?.requests) ? requestsRes.requests : [],
    specialists: Array.isArray(specRes?.applications) ? specRes.applications : [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireControlAuth(request, "notifications:send");
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const title = String(body?.title || "").trim().slice(0, 80);
  const message = String(body?.body || "").trim().slice(0, 240);
  const url = safeTargetUrl(body?.url);
  if (!title || !message) return apiErr("Title and message are required", 400);

  if (!isMainDbConfigured() && !(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN)) {
    return apiErr("Push subscription database is not configured", 503);
  }

  await notifyAppUsers({ title, body: message, url });
  await logAdminAudit(request, "push.broadcast", url, `actor=${auth.principal.actor} title=${title}`);
  return apiOk({ sent: true, url });
}
