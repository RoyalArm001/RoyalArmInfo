import { NextRequest } from "next/server";
import { ensureKinoScheduler } from "../../../lib/kino/importer";
import { queryMovies, querySeries } from "../../../lib/kino/queries";
import type { Lang } from "../../../lib/kino/types";
import { pickDescription, pickGenreName, pickTitle } from "../../../lib/kino/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  ensureKinoScheduler();
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") || "").trim();
  const tab = (p.get("tab") || "popular").trim();
  const genre = (p.get("genre") || "").trim() || undefined;
  const ageRating = (p.get("age") || "").trim() || undefined;
  const rawSort = p.get("sort");
  const sort = rawSort === "rating" || rawSort === "views" || rawSort === "year" ? rawSort : "latest";
  const lang: Lang = p.get("lang") === "en" ? "en" : p.get("lang") === "ru" ? "ru" : "hy";
  const limit = Math.min(Math.max(Number(p.get("limit") || 24), 1), 60);
  const offset = Math.max(Number(p.get("offset") || 0), 0);
  const playableOnly = p.get("playable") === "1";

  try {
    let cards;
    let total;
    if (tab === "all") {
      const movies = queryMovies({q,genreSlug:genre,ageRating,sort,limit,offset});
      const series = ageRating ? { items: [], total: 0 } : querySeries({q,genreSlug:genre,sort,limit,offset});
      cards = [...movies.items,...series.items];
      total = movies.total + series.total;
    } else if (tab === "series") {
      const res = querySeries({ q, genreSlug: genre, sort, limit, offset });
      cards = res.items;
      total = res.total;
    } else if (tab === "armenian") {
      const res = queryMovies({ category: "armenian", q, genreSlug: genre, ageRating, sort, limit, offset });
      cards = res.items;
      total = res.total;
    } else if (tab === "cartoons") {
      const res = queryMovies({ category: "cartoon", q, genreSlug: genre, ageRating, sort, limit, offset });
      cards = res.items;
      total = res.total;
    } else if (tab === "anime") {
      const res = queryMovies({ category: "anime", q, genreSlug: genre, ageRating, sort, limit, offset });
      cards = res.items;
      total = res.total;
    } else if (tab === "free") {
      const res = queryMovies({ playableOnly: true, q, genreSlug: genre, ageRating, sort, limit, offset });
      cards = res.items;
      total = res.total;
    } else {
      const res = queryMovies({ q, genreSlug: genre, ageRating, sort, playableOnly, limit, offset });
      cards = res.items;
      total = res.total;
    }

    // Include backward-compatible fields for older consumers while returning full cards.
    const items = cards.map((c) => ({
      ...c,
      title: pickTitle(c, lang),
      year: c.release_year,
      kind: c.media_type,
      genre: c.genres.slice(0, 2).map((g) => pickGenreName(g, lang)).join(" · "),
      summary: pickDescription(c, lang),
      poster: c.poster_url,
      url: (c.media_type === "series" ? "/series/" : "/movie/") + c.slug,
      freeWatch: c.is_playable,
    }));

    return Response.json(
      { items, total, tab, lang, count: items.length },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=180" } },
    );
  } catch (err) {
    console.error("[api/kino]", err);
    return Response.json({ items: [], error: "Catalog temporarily unavailable" }, { status: 500 });
  }
}
