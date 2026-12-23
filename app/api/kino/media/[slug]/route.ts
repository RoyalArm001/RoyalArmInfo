import { NextRequest } from "next/server";
import { getMediaDetail } from "../../../../../lib/kino/queries";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const type = req.nextUrl.searchParams.get("type") === "series" ? "series" : "movie";
  const detail = getMediaDetail(slug, type);
  if (!detail) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(detail);
}
