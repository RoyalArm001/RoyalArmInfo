import { NextResponse } from "next/server";
import {
  attachGenActorCookie,
  attachGenSessionCookie,
  checkGenRateLimit,
  publicGenUser,
  verifyGenPassword,
} from "../../../../../lib/gen-auth";
import { authenticateCollaborator, publicCollaboratorUser } from "../../../../../lib/gen-collaborators";
import { callMainDb, isMainDbConfigured } from "../../../../../lib/main-db";
import { verifySameOriginMutation } from "../../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  if (!(await checkGenRateLimit(request, "login", 30, 900))) {
    return NextResponse.json(
      { ok: false, error: "Շատ փորձեր կատարվեցին։ Խնդրում ենք սպասել։" },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Անվավեր հարցում։" }, { status: 400 });
  }

  const identifier = String(body.identifier || body.username || body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!identifier || !password) {
    return NextResponse.json(
      { ok: false, error: "Մուտքագրեք օգտանունը (կամ էլ․ փոստը) և գաղտնաբառը։" },
      { status: 400 },
    );
  }

  try {
    const found = await callMainDb("genealogy.find_user", { identifier });
    const row = found.user as Record<string, unknown> | null;
    if (!row) {
      const collabAuth = await authenticateCollaborator(callMainDb, identifier, password);
      if (!collabAuth) {
        return NextResponse.json({ ok: false, error: "Սխալ օգտանուն կամ գաղտնաբառ։" }, { status: 401 });
      }
      const res = NextResponse.json({
        ok: true,
        user: publicCollaboratorUser(collabAuth),
      });
      attachGenActorCookie(res, request, {
        kind: "collaborator",
        ownerId: collabAuth.ownerId,
        slot: collabAuth.slot,
        rev: collabAuth.rev,
        sessionUserId: `collab:${collabAuth.ownerId}:${collabAuth.slot}`,
      });
      return res;
    }
    if (Number(row.disabled) === 1) {
      return NextResponse.json({ ok: false, error: "Սխալ տվյալներ կամ արգելափակված հաշիվ։" }, { status: 401 });
    }
    if (!(await verifyGenPassword(password, String(row.salt || ""), String(row.hash || "")))) {
      return NextResponse.json({ ok: false, error: "Սխալ օգտանուն կամ գաղտնաբառ։" }, { status: 401 });
    }

    const userId = String(row.id);
    await callMainDb("genealogy.login_touch", { id: userId, now: Date.now() });

    const res = NextResponse.json({
      ok: true,
      user: publicGenUser(row),
    });
    attachGenSessionCookie(res, request, userId);
    return res;
  } catch (err) {
    const status = (err as { status?: number })?.status;
    const isTransient = typeof status === "number" && (status === 429 || status >= 500);
    console.error("[gen/login]", err instanceof Error ? err.name : "Error", status ?? "");
    return NextResponse.json(
      { ok: false, error: isTransient ? "Տվյալների բազան ժամանակավորապես ծանրաբեռնված է։ Փորձեք մի քանի վայրկյանից։" : "Մուտքի սխալ։ Փորձեք կրկին։" },
      { status: isTransient ? 503 : 500 },
    );
  }
}
