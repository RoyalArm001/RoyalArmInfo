import { NextResponse } from "next/server";
import { checkGenRateLimit } from "../../../../../lib/gen-auth";
import { signGenResetToken } from "../../../../../lib/gen-tree";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, error: "Forbidden origin" }, { status: 403 });
  }
  if (!(await checkGenRateLimit(request, "forgot", 5, 900))) {
    return NextResponse.json({ ok: false, error: "Շատ հարցումներ։ Փորձեք 15 րոպեից։" }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const identifier = String(body?.identifier || body?.email || "").trim().toLowerCase();
  if (!identifier || identifier.length > 191) {
    return NextResponse.json({ ok: false, error: "Մուտքագրեք օգտանունը կամ էլ․ փոստը։" }, { status: 400 });
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (isMainDbConfigured() && resendKey) {
    try {
      const found = await callMainDb("genealogy.find_user", { identifier });
      const row = found?.user as Record<string, unknown> | null;
      if (row && row.id && row.email && Number(row.disabled) !== 1) {
        const token = signGenResetToken(String(row.id), String(row.hash || "").slice(0, 24));
        const link = `https://gen.royalarm.uk/reset-password?token=${encodeURIComponent(token)}`;
        const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "RoyalArm GEN <noreply@royalarm.uk>";
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
          body: JSON.stringify({
            from: fromEmail,
            to: [String(row.email)],
            subject: "RoyalArm GEN — Գաղտնաբառի վերականգնում",
            text: `Գաղտնաբառը փոխելու համար անցեք հղմամբ (վավեր է 1 ժամ)՝\n${link}\n\nԵթե դուք չեք կատարել այս հարցումը, անտեսեք նամակը։`,
          }),
          signal: AbortSignal.timeout(8000),
        });
      }
    } catch {
      // Non-enumerating
    }
  }

  return NextResponse.json(
    {
      ok: true,
      emailServiceConfigured: Boolean(resendKey),
      message: resendKey
        ? "Եթե նշված հաշիվը գոյություն ունի, գաղտնաբառի վերականգնման հղումն ուղարկվել է էլ․ փոստին։"
        : "Հարցումն ընդունվեց։ Էլ․ փոստի ավտոմատ ուղարկումը (RESEND_API_KEY) դեռ միացված չէ սերվերում — գաղտնաբառը կարող է վերականգնել նաև ադմինիստրատորը sysadmin.royalarm.uk-ից։",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
