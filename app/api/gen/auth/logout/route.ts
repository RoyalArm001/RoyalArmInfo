import { NextResponse } from "next/server";
import { clearGenSessionCookie } from "../../../../../lib/gen-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const res = NextResponse.json({ ok: true });
  clearGenSessionCookie(res, request);
  return res;
}
