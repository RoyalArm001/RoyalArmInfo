import { NextRequest, NextResponse } from "next/server";
import { hashPassword, KINO_USER_COOKIE, signUserToken } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";
import { checkMemoryRateLimit, getClientIp, verifySameOriginMutation } from "../../../../../lib/security";

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: "Անթույլատրելի հարցման աղբյուր։" }, { status: 403 });
  }
  const rl = checkMemoryRateLimit(`kino:register:${getClientIp(req)}`, 6, 3600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Շատ գրանցման փորձեր։ Փորձեք ավելի ուշ։" }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const username = String(body?.username || "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 32);
  const email = String(body?.email || "").trim().toLowerCase().slice(0, 120);
  const displayName = String(body?.display_name || username).trim().slice(0, 60);
  const password = String(body?.password || "");

  if (username.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    return NextResponse.json(
      { error: "Օգտանունը (առնվ. 3), վավեր էլ. փոստը և գաղտնաբառը (առնվ. 6 նիշ) պարտադիր են։" },
      { status: 400 },
    );
  }
  const db = getKinoDb();
  const exists = db.prepare("SELECT id FROM users WHERE username = ? OR email = ?").get(username, email);
  if (exists) {
    return NextResponse.json({ error: "Օգտանունը կամ էլ. փոստը արդեն գրանցված է։" }, { status: 409 });
  }
  const { salt, hash } = hashPassword(password);
  const ins = db
    .prepare(
      "INSERT INTO users (username, email, display_name, password_salt, password_hash, role, preferred_lang) VALUES (?, ?, ?, ?, ?, 'user', 'hy')",
    )
    .run(username, email, displayName, salt, hash);
  const userId = Number(ins.lastInsertRowid);
  const res = NextResponse.json(
    { ok: true, user: { id: userId, username, email, display_name: displayName, role: "user", preferred_lang: "hy" } },
    { status: 201 },
  );
  res.cookies.set(KINO_USER_COOKIE, signUserToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return res;
}
