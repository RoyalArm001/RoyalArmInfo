import { NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import {
  ADMIN_COOKIE,
  adminToken,
  isAdmin2faEnabled,
  validAdminPassword,
  validAdminTotp,
} from "../../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../../lib/main-db";
import { getClientIp } from "../../../../lib/security";

const loginBuckets = new Map();

function checkLocalRate(ip) {
  const now = Date.now();
  const cur = loginBuckets.get(ip);
  if (!cur || cur.resetAt < now) {
    loginBuckets.set(ip, { count: 1, resetAt: now + 900_000 });
    return true;
  }
  cur.count++;
  return cur.count <= 8;
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    if (!checkLocalRate(ip)) {
      return NextResponse.json(
        { error: "Շատ սխալ փորձեր։ Փորձեք 15 րոպեից։" },
        { status: 429 },
      );
    }
    if (isMainDbConfigured()) {
      const rl = await callMainDb("rate_limit.check", {
        key: `admin-login:${ip}`.slice(0, 191),
        windowSec: 900,
      }).catch(() => ({ attempts: 1 }));
      if ((rl.attempts || 0) > 8) {
        return NextResponse.json(
          { error: "Շատ սխալ փորձեր։ Փորձեք 15 րոպեից։" },
          { status: 429 },
        );
      }
    }

    const { password, totp } = await request.json();
    if (!validAdminPassword(password)) {
      return NextResponse.json({ error: "Սխալ գաղտնաբառ։" }, { status: 401 });
    }
    if (isAdmin2faEnabled() && !validAdminTotp(totp)) {
      return NextResponse.json(
        { error: "Սխալ կամ բացակայող 2FA կոդ։", requires2fa: true },
        { status: 401 },
      );
    }

    const isHttps =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
      request.url.startsWith("https://");

    const response = NextResponse.json({ ok: true, twoFactor: isAdmin2faEnabled() });
    response.cookies.set(ADMIN_COOKIE, adminToken(), {
      httpOnly: true,
      secure: isHttps,
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    await logAdminAudit(request, "admin.login", "admin", isAdmin2faEnabled() ? "2fa=on" : "2fa=off");
    return response;
  } catch {
    return NextResponse.json({ error: "Մուտքը հնարավոր չեղավ կատարել։" }, { status: 400 });
  }
}
