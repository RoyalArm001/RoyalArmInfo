import { NextResponse } from "next/server";
import { logAdminAudit } from "../../../../lib/admin-audit";
import {
  ADMIN_COOKIE,
  adminToken,
  authenticateAdminCredentials,
  createAdminChallengeToken,
  isAdmin2faEnabled,
  validAdminTotp,
  verifyAdminChallengeToken,
} from "../../../../lib/admin-auth";
import { recordSecurityEvent } from "../../../../lib/control/rbac";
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
      await recordSecurityEvent(request, "login.rate_limited", "high", "unknown", "sysadmin", "Local login limit reached");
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
        await recordSecurityEvent(request, "login.rate_limited", "high", "unknown", "sysadmin", `DB rate limit attempts=${rl.attempts}`);
        return NextResponse.json(
          { error: "Շատ սխալ փորձեր։ Փորձեք 15 րոպեից։" },
          { status: 429 },
        );
      }
    }

    const body = await request.json();
    const { username, password, totp, challengeToken } = body || {};

    const issueSession = async (actor, role) => {
      const isHttps =
        request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
        request.url.startsWith("https://");

      const issued = adminToken({ actor, role });
      if (isMainDbConfigured()) {
        await callMainDb("control.sessions.create", {
          sessionId: issued.sessionId,
          actor: issued.actor,
          role: issued.role,
          ip,
          userAgent: String(request.headers.get("user-agent") || "").slice(0, 255),
          now: Date.now(),
          expiresAt: issued.expiresAt,
        }).catch(() => {});
      }

      const response = NextResponse.json({
        ok: true,
        twoFactor: isAdmin2faEnabled(),
        actor: issued.actor,
        role: issued.role,
      });
      response.cookies.set(ADMIN_COOKIE, issued.token, {
        httpOnly: true,
        secure: isHttps,
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      await logAdminAudit(
        request,
        "admin.login",
        `actor:${issued.actor}`,
        `role=${issued.role} 2fa=${isAdmin2faEnabled() ? "on" : "off"} result=ok`,
      );
      await recordSecurityEvent(
        request,
        "login.success",
        "info",
        issued.actor,
        "sysadmin",
        `role=${issued.role} 2fa=${isAdmin2faEnabled() ? "on" : "off"}`,
      );
      return response;
    };

    // Step 2: verify short-lived HMAC challenge + 6-digit TOTP code.
    if (challengeToken) {
      const verified = verifyAdminChallengeToken(challengeToken);
      if (!verified) {
        await recordSecurityEvent(request, "login.challenge_expired", "warn", "unknown", "sysadmin", "Expired or invalid 2FA challenge");
        return NextResponse.json(
          { error: "Ժամկետը լրացել է։ Կրկին մուտքագրեք մուտքանունն ու գաղտնաբառը։", resetToPassword: true },
          { status: 401 },
        );
      }
      if (!validAdminTotp(totp)) {
        await recordSecurityEvent(request, "login.2fa_failed", "high", verified.actor, "sysadmin", "Invalid TOTP code");
        return NextResponse.json(
          { error: "Սխալ 6-նիշանոց 2FA կոդ։ Ստուգեք ժամանակը հեռախոսի վրա և փորձեք կրկին։", requires2fa: true },
          { status: 401 },
        );
      }
      return await issueSession(verified.actor, verified.role);
    }

    // Step 1: verify username + password (with RBAC role resolution).
    const auth = authenticateAdminCredentials(username, password);
    if (!auth.ok) {
      await recordSecurityEvent(
        request,
        "login.failed",
        "warn",
        String(username || "unknown").slice(0, 80),
        "sysadmin",
        "Invalid credentials",
      );
      return NextResponse.json({ error: "Սխալ մուտքանուն կամ գաղտնաբառ։" }, { status: 401 });
    }

    if (isAdmin2faEnabled()) {
      if (totp) {
        if (!validAdminTotp(totp)) {
          await recordSecurityEvent(request, "login.2fa_failed", "high", auth.actor, "sysadmin", "Invalid TOTP code");
          return NextResponse.json(
            {
              error: "Սխալ 6-նիշանոց 2FA կոդ։",
              requires2fa: true,
              challengeToken: createAdminChallengeToken(auth.actor, auth.role),
            },
            { status: 401 },
          );
        }
        return await issueSession(auth.actor, auth.role);
      }
      return NextResponse.json({
        ok: false,
        step: "totp",
        requires2fa: true,
        challengeToken: createAdminChallengeToken(auth.actor, auth.role),
      });
    }

    return await issueSession(auth.actor, auth.role);
  } catch {
    return NextResponse.json({ error: "Մուտքը հնարավոր չեղավ կատարել։" }, { status: 400 });
  }
}
