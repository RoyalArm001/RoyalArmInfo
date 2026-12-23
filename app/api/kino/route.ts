import { NextRequest } from "next/server";
import { discoverMovies, KinoTab } from "../../../lib/kino/catalog";

const TABS = new Set<KinoTab>(["popular", "armenian", "movies", "series", "free"]);

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const q = p.get("q") ?? "";
  const rawTab = p.get("tab") as KinoTab | null;
  const tab: KinoTab = rawTab && TABS.has(rawTab) ? rawTab : "popular";
  const lang: "hy" | "en" = p.get("lang") === "en" ? "en" : "hy";

  try {
    const items = await discoverMovies({ q, tab, lang });
    return Response.json(
      { items, tab, lang, count: items.length },
      { headers: { "Cache-Control": "public, max-age=180, s-maxage=900" } },
    );
  } catch {
    return Response.json({ items: [], error: "Unavailable" }, { status: 503 });
  }
}
