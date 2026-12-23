import { cleanText, fetchJsonSafe, mapGenreSlug, type CatalogProvider, type ImportedItem } from "./types";

const ADULT_RE = /\b(porn|xxx|sex|erotic|nude|hentai)\b/i;

type TvMazeShow = {
  id: number;
  name: string;
  language?: string;
  genres?: string[];
  status?: string;
  runtime?: number;
  premiered?: string;
  rating?: { average?: number | null };
  image?: { medium?: string; original?: string };
  summary?: string;
  network?: { country?: { name?: string } };
  externals?: { imdb?: string | null };
};

export const tvmazeProvider: CatalogProvider = {
  slug: "tvmaze",
  name: "TVmaze Series Catalog",
  requiresKey: false,
  isConfigured: () => true,
  async discover(): Promise<ImportedItem[]> {
    const rows = await fetchJsonSafe<TvMazeShow[]>("https://api.tvmaze.com/shows?page=0", 9000);
    if (!Array.isArray(rows)) return [];
    const sorted = rows
      .filter((s) => s?.id && s?.name && !ADULT_RE.test(s.name) && s.image?.original)
      .sort((a, b) => (b.rating?.average || 0) - (a.rating?.average || 0))
      .slice(0, 14);

    return sorted.map((sh) => {
      const genres = (sh.genres || []).map(mapGenreSlug);
      const isAnime = (sh.genres || []).some((g) => /anime/i.test(g));
      if (isAnime && !genres.includes("anime")) genres.push("anime");
      const year = sh.premiered ? Number(sh.premiered.slice(0, 4)) : null;
      const lang = /russian/i.test(sh.language || "") ? "ru" : "en";
      return {
        media_type: "series",
        external_id: `tvmaze-${sh.id}`,
        provider_slug: "tvmaze",
        title_hy: cleanText(sh.name, 120),
        title_en: cleanText(sh.name, 120),
        original_title: cleanText(sh.name, 120),
        description_hy: cleanText(sh.summary || "", 700),
        description_en: cleanText(sh.summary || "", 700),
        poster_url: sh.image?.medium || sh.image?.original || null,
        backdrop_url: sh.image?.original || sh.image?.medium || null,
        release_year: year && Number.isFinite(year) ? year : null,
        country: sh.network?.country?.name || null,
        duration_min: sh.runtime || null,
        imdb_id: sh.externals?.imdb || null,
        rating: sh.rating?.average || null,
        status: sh.status || "Ended",
        languages: [lang],
        genres: [...new Set(genres.length ? genres : ["drama"])],
        // Metadata catalog only — playable only once an authorized source is added.
        sources: [],
      };
    });
  },
};
