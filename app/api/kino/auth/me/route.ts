import { NextRequest } from "next/server";
import { getSessionUser, isKinoAdmin } from "../../../../../lib/kino/auth";

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  return Response.json({ user, isAdmin: isKinoAdmin(req) });
}
