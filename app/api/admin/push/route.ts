import { NextRequest, NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import { isAdmin } from "../../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { notifyAppUsers } from "../../../../lib/push";
import { getRedis } from "../../../../lib/redis";
import { verifySameOriginMutation } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeTargetUrl(raw: unknown): string {
  const fallback = "https://it.royalarm.uk/";
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return fallback;
    if (u.hostname === "royalarm.uk" || u.hostname.endsWith(".royalarm.uk")) {
      return u.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    if (isMainDbConfigured()) {
      const res = await callMainDb("push.list_subs");
      const count = Array.isArray(res.subscriptions) ? res.subscriptions.length : 0;
      return NextResponse.json({ ok: true, count, source: "mysql" }, { headers: { "Cache-Control": "no-store" } });
    }
    const members = await getRedis().smembers("royalarm:push-subscriptions");
    return NextResponse.json({ ok: true, count: members.length, source: "redis" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: true, count: 0, source: "unavailable" }, { headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const title = String(body?.title || "").trim().slice(0, 80);
  const message = String(body?.body || "").trim().slice(0, 240);
  const url = safeTargetUrl(body?.url);

  if (!title || !message) {
    return NextResponse.json({ ok: false, error: "Լրացրեք վերնագիրը և տեքստը։" }, { status: 400 });
  }
  if (!isMainDbConfigured() && !(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN)) {
    return NextResponse.json({ ok: false, error: "Push բազան կարգավորված չէ։" }, { status: 503 });
  }
  await notifyAppUsers({ title, body: message, url });
  await logAdminAudit(request, "push.broadcast", url, `title=${title}`);
  return NextResponse.json({ ok: true, url }, { headers: { "Cache-Control": "no-store" } });
}
