import { NextResponse } from "next/server";
import { getPushPublicKey, savePushSubscription } from "../../../lib/push";
import {
  checkMemoryRateLimit,
  getClientIp,
  isAllowedPushEndpoint,
  readBoundedJson,
  verifySameOriginMutation,
} from "../../../lib/security";

export async function GET() {
  try {
    const publicKey = await getPushPublicKey();
    return NextResponse.json({ publicKey }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Push unavailable" }, { status: 503 });
  }
}

export async function POST(request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const rl = checkMemoryRateLimit(`push:sub:${getClientIp(request)}`, 15, 3600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many subscription requests" }, { status: 429 });
  }
  const parsed = await readBoundedJson(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }
  const sub = parsed.data;
  const endpoint = sub?.endpoint;
  const keys = sub?.keys;
  if (
    !isAllowedPushEndpoint(endpoint) ||
    !keys ||
    typeof keys !== "object" ||
    typeof keys.p256dh !== "string" ||
    typeof keys.auth !== "string" ||
    keys.p256dh.length < 20 ||
    keys.p256dh.length > 256 ||
    keys.auth.length < 10 ||
    keys.auth.length > 128
  ) {
    return NextResponse.json({ error: "Invalid push subscription payload" }, { status: 400 });
  }
  try {
    await savePushSubscription({
      endpoint,
      expirationTime: typeof sub.expirationTime === "number" ? sub.expirationTime : null,
      keys: { p256dh: keys.p256dh, auth: keys.auth },
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not save subscription" }, { status: 503 });
  }
}
