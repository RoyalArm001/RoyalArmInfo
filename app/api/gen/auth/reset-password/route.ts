import { NextResponse } from "next/server";
import { checkGenRateLimit, hashGenPassword } from "../../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../../lib/security";
import { verifyGenResetToken } from "../../../../../lib/gen-tree";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, error: "Forbidden origin" }, { status: 403 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, error: "Բազան կարգավորված չէ։" }, { status: 503 });
  }
  if (!(await checkGenRateLimit(request, "reset", 8, 900))) {
    return NextResponse.json({ ok: false, error: "Շատ փորձեր։ Փորձեք ավելի ուշ։" }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const token = String(body?.token || "").trim();
  const password = String(body?.password || "");
  if (token.length < 16 || password.length > 128 || Array.from(password).length < 15) {
    return NextResponse.json({ ok: false, error: "Անվավեր հղում կամ գաղտնաբառ (15–128 նիշ)։" }, { status: 400 });
  }
  const userIdPart = token.split(".")[0];
  if (!/^\d+$/.test(userIdPart)) {
    return NextResponse.json({ ok: false, error: "Անվավեր կամ ժամկետանց հղում։" }, { status: 400 });
  }
  try {
    const found = await callMainDb("genealogy.find_user_by_id", { id: userIdPart });
    const row = found?.user as Record<string, unknown> | null;
    if (!row || Number(row.disabled) === 1) {
      return NextResponse.json({ ok: false, error: "Անվավեր կամ ժամկետանց հղում։" }, { status: 400 });
    }
    const verifiedId = verifyGenResetToken(token, String(row.hash || "").slice(0, 24));
    if (!verifiedId) {
      return NextResponse.json({ ok: false, error: "Վերականգնման հղումն անվավեր է կամ ժամկետանց։" }, { status: 400 });
    }
    const { salt, hash } = await hashGenPassword(password);
    await callMainDb("admin.reset_user_password", {
      source: "genealogy",
      id: Number(verifiedId),
      salt,
      hash,
    });
    return NextResponse.json(
      { ok: true, message: "Գաղտնաբառը հաջողությամբ թարմացվեց։ Կարող եք մուտք գործել նոր գաղտնաբառով։" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Չհաջողվեց թարմացնել գաղտնաբառը։" }, { status: 500 });
  }
}
