import { NextRequest, NextResponse } from "next/server";
import { KINO_USER_COOKIE, signUserToken, verifyPassword } from "../../../../../lib/kino/auth";
import { getKinoDb } from "../../../../../lib/kino/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const identity = String(body?.email || body?.username || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (!identity || !password) {
    return NextResponse.json({ error: "Մուտքագրեք տվյալները։" }, { status: 400 });
  }
  const row = getKinoDb()
    .prepare("SELECT * FROM users WHERE email = ? OR username = ?")
    .get(identity, identity);
  if (!row || !verifyPassword(password, String(row.password_salt), String(row.password_hash))) {
    return NextResponse.json({ error: "Սխալ մուտքանուն կամ գաղտնաբառ։" }, { status: 401 });
  }
  const userId = Number(row.id);
  const res = NextResponse.json({
    ok: true,
    user: {
      id: userId,
      username: String(row.username),
      email: String(row.email),
      display_name: String(row.display_name),
      role: String(row.role),
      preferred_lang: String(row.preferred_lang),
    },
  });
  res.cookies.set(KINO_USER_COOKIE, signUserToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return res;
}
