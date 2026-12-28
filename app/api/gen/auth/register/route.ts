import { NextResponse } from "next/server";
import { isRegistrationOpen } from "../../../../../lib/ecosystem-controls";
import {
  attachGenSessionCookie,
  checkGenRateLimit,
  hashGenPassword,
  publicGenUser,
} from "../../../../../lib/gen-auth";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";
import { isCollaboratorUsernameTaken } from "../../../../../lib/gen-collaborators";
import { verifySameOriginMutation } from "../../../../../lib/security";
import { GEN_POLICY_VERSION } from "../../../../../lib/gen-policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, error: "Անթույլատրելի հարցման աղբյուր։" }, { status: 403 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Հիմնական բազան դեռ կարգավորված չէ սերվերում (MAIN_DB_API_URL / MAIN_DB_API_TOKEN)։" },
      { status: 503 },
    );
  }

  if (!(await isRegistrationOpen("genealogy"))) {
    return NextResponse.json(
      { ok: false, error: "Նոր գրանցումները ժամանակավորապես փակ են ադմինիստրատորի կողմից։" },
      { status: 403 },
    );
  }

  if (!(await checkGenRateLimit(request, "register", 20, 3600))) {
    return NextResponse.json(
      { ok: false, error: "Շատ փորձեր կատարվեցին։ Խնդրում ենք փորձել մի փոքր ուշ։" },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Անվավեր հարցում։" }, { status: 400 });
  }

  if (body?.policyVersion !== GEN_POLICY_VERSION) {
    return NextResponse.json({ ok: false, error: "Ծանոթացեք գործող կանոններին և հաստատեք ընդունումը։" }, { status: 400 });
  }
  const username = String(body.username || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.fullName || username).trim().slice(0, 120);
  const password = String(body.password || "");

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { ok: false, error: "Օգտանունը պետք է լինի 3–32 նիշ (լատինատառ, թվեր, ., _, -)։" },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email) || email.length > 191) {
    return NextResponse.json(
      { ok: false, error: "Խնդրում ենք մուտքագրել վավեր էլ․ փոստի հասցե։" },
      { status: 400 },
    );
  }
  if (password.length > 128 || Array.from(password).length < 15) {
    return NextResponse.json(
      { ok: false, error: "Գաղտնաբառը պետք է պարունակի 15–128 նիշ։" },
      { status: 400 },
    );
  }

  try {
    const byEmail = await callMainDb("genealogy.find_user", { identifier: email });
    if (byEmail.user) {
      return NextResponse.json(
        { ok: false, error: "Այս էլ․ փոստով օգտատեր արդեն գրանցված է։" },
        { status: 409 },
      );
    }
    const byUser = await callMainDb("genealogy.find_user", { identifier: username });
    if (byUser.user || await isCollaboratorUsernameTaken(callMainDb, username)) {
      return NextResponse.json(
        { ok: false, error: "Այս օգտանունն արդեն զբաղված է։" },
        { status: 409 },
      );
    }

    const { salt, hash } = await hashGenPassword(password);
    const now = Date.now();
    const created = await callMainDb("genealogy.create_user", {
      username,
      email,
      fullName,
      policyVersion: GEN_POLICY_VERSION,
      salt,
      hash,
      now,
    });
    const userId = String(created.id);

    const res = NextResponse.json({
      ok: true,
      user: publicGenUser({ id: userId, username, email, full_name: fullName, role: "user" }),
    });
    attachGenSessionCookie(res, request, userId);
    return res;
  } catch (err) {
    const status = typeof (err as { status?: number })?.status === "number" ? (err as { status: number }).status : 500;
    if (status === 409) {
      return NextResponse.json({ ok: false, error: "Այս օգտանունը կամ էլ․ փոստը արդեն գրանցված է։" }, { status: 409 });
    }
    console.error("[gen/register] account creation failed");
    return NextResponse.json({ ok: false, error: "Գրանցման սխալ։ Փորձեք կրկին։" }, { status: 500 });
  }
}
