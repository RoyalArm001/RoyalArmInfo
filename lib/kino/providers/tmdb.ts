import { cleanText, fetchJsonSafe, mapGenreSlug, toYouTubeEmbed, type CatalogProvider, type ImportedItem } from "./types";

function tmdbHeaders(): Record<string, string> {
  const token = process.env.TMDB_READ_TOKEN?.trim();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function tmdbUrl(path: string, params: Record<string, string> = {}): string {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (apiKey && !process.env.TMDB_READ_TOKEN?.trim()) u.searchParams.set("api_key", apiKey);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.href;
}

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_API_KEY?.trim() || process.env.TMDB_READ_TOKEN?.trim());
}

export async function fetchTmdbById(tmdbId: number, mediaType: "movie" | "series" = "movie"): Promise<ImportedItem | null> {
  if (!isTmdbConfigured()) return null;
  const kind = mediaType === "series" ? "tv" : "movie";
  const [en, ru] = await Promise.all([
    fetchJsonSafe<any>(
      tmdbUrl(`/${kind}/${tmdbId}`, { language: "en-US", append_to_response: "credits,videos,external_ids" }),
      9000,
      tmdbHeaders(),
    ),
    fetchJsonSafe<any>(tmdbUrl(`/${kind}/${tmdbId}`, { language: "ru-RU" }), 7000, tmdbHeaders()).catch(() => null),
  ]);
  if (!en?.id) return null;

  const trailer = (en.videos?.results || []).find(
    (v: any) => v?.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"),
  );
  const trailerUrl = trailer?.key ? toYouTubeEmbed(trailer.key) : null;
  const genreNames: string[] = (en.genres || []).map((g: any) => String(g.name || ""));
  const mappedGenres = [...new Set(genreNames.map(mapGenreSlug))];
  const isAnime = en.original_language === "ja" && mappedGenres.includes("animation");
  const isCartoon = !isAnime && mappedGenres.includes("animation");
  const isArmenian = en.original_language === "hy";
  const director = (en.credits?.crew || []).find((c: any) => c.job === "Director")?.name || null;
  const actors = (en.credits?.cast || []).slice(0, 10).map((c: any) => cleanText(c.name, 60)).filter(Boolean);
  const date = en.release_date || en.first_air_date || "";
  const year = date ? Number(date.slice(0, 4)) : null;

  return {
    media_type: mediaType,
    external_id: `tmdb-${kind}-${en.id}`,
    provider_slug: "tmdb",
    tmdb_id: Number(en.id),
    imdb_id: en.external_ids?.imdb_id || en.imdb_id || null,
    title_hy: cleanText(en.title || en.name || "", 120),
    title_en: cleanText(en.title || en.name || "", 120),
    title_ru: ru ? cleanText(ru.title || ru.name || "", 120) : null,
    original_title: cleanText(en.original_title || en.original_name || "", 120),
    description_hy: cleanText(ru?.overview || en.overview || "", 900),
    description_en: cleanText(en.overview || "", 900),
    poster_url: en.poster_path ? `https://image.tmdb.org/t/p/w500${en.poster_path}` : null,
    backdrop_url: en.backdrop_path ? `https://image.tmdb.org/t/p/w1280${en.backdrop_path}` : null,
    release_year: year && Number.isFinite(year) ? year : null,
    country: en.production_countries?.[0]?.name || en.origin_country?.[0] || null,
    duration_min: en.runtime || en.episode_run_time?.[0] || null,
    age_rating: en.adult ? "18+" : null,
    tmdb_rating: typeof en.vote_average === "number" ? Number(en.vote_average.toFixed(1)) : null,
    rating: typeof en.vote_average === "number" ? Number(en.vote_average.toFixed(1)) : null,
    director: director ? cleanText(director, 80) : null,
    trailer_url: trailerUrl,
    category: isArmenian ? "armenian" : isAnime ? "anime" : isCartoon ? "cartoon" : "movie",
    languages: en.original_language ? [en.original_language === "hy" ? "hy" : en.original_language === "ru" ? "ru" : "en"] : ["en"],
    genres: isAnime ? [...new Set([...mappedGenres, "anime"])] : mappedGenres,
    actors,
    // Official trailer is playable as fallback; licensed full stream URL can be attached in Admin.
    sources: trailerUrl
      ? [
          {
            label: "Official Trailer (YouTube)",
            source_type: "embed",
            url: trailerUrl,
            language: "en",
            quality: "1080p",
            priority: 50,
          },
        ]
      : [],
  };
}

export const tmdbProvider: CatalogProvider = {
  slug: "tmdb",
  name: "TMDB API (Movies, Series, Trailers)",
  requiresKey: true,
  envKey: "TMDB_API_KEY",
  isConfigured: isTmdbConfigured,
  async discover(): Promise<ImportedItem[]> {
    if (!isTmdbConfigured()) return [];
    const [movies, tv] = await Promise.all([
      fetchJsonSafe<{ results?: { id: number }[] }>(tmdbUrl("/trending/movie/week"), 9000, tmdbHeaders()).catch(() => null),
      fetchJsonSafe<{ results?: { id: number }[] }>(tmdbUrl("/trending/tv/week"), 9000, tmdbHeaders()).catch(() => null),
    ]);
    const out: ImportedItem[] = [];
    for (const m of (movies?.results || []).slice(0, 8)) {
      const item = await fetchTmdbById(m.id, "movie").catch(() => null);
      if (item) out.push(item);
    }
    for (const s of (tv?.results || []).slice(0, 6)) {
      const item = await fetchTmdbById(s.id, "series").catch(() => null);
      if (item) out.push(item);
    }
    return out;
  },
};
