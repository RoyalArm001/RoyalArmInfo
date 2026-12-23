import { NextResponse } from "next/server";
import { KINO_USER_COOKIE } from "../../../../../lib/kino/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(KINO_USER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
