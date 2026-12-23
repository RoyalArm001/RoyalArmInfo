import { cleanText, fetchJsonSafe, mapGenreSlug, type CatalogProvider, type ImportedItem } from "./types";

export function isOmdbConfigured(): boolean {
  return Boolean(process.env.OMDB_API_KEY?.trim());
}

export async function fetchOmdbByImdbId(imdbId: string): Promise<ImportedItem | null> {
  if (!isOmdbConfigured()) return null;
  const key = process.env.OMDB_API_KEY!.trim();
  const data = await fetchJsonSafe<any>(
    `https://www.omdbapi.com/?apikey=${encodeURIComponent(key)}&i=${encodeURIComponent(imdbId)}&plot=full`,
    8000,
  );
  if (!data || data.Response !== "True") return null;
  const isSeries = data.Type === "series";
  const yearMatch = String(data.Year || "").match(/\d{4}/)?.[0];
  const runtimeMatch = String(data.Runtime || "").match(/\d+/)?.[0];
  const imdbRating = Number(data.imdbRating);
  const genres = String(data.Genre || "")
    .split(",")
    .map((g) => mapGenreSlug(g))
    .filter(Boolean);
  const actors = String(data.Actors || "")
    .split(",")
    .map((a) => cleanText(a, 60))
    .filter((a) => a && a !== "N/A");
  return {
    media_type: isSeries ? "series" : "movie",
    external_id: `imdb-${data.imdbID}`,
    provider_slug: "omdb",
    imdb_id: data.imdbID,
    title_hy: cleanText(data.Title, 120),
    title_en: cleanText(data.Title, 120),
    original_title: cleanText(data.Title, 120),
    description_hy: data.Plot && data.Plot !== "N/A" ? cleanText(data.Plot, 900) : "",
    description_en: data.Plot && data.Plot !== "N/A" ? cleanText(data.Plot, 900) : "",
    poster_url: data.Poster && data.Poster !== "N/A" ? data.Poster : null,
    backdrop_url: data.Poster && data.Poster !== "N/A" ? data.Poster : null,
    release_year: yearMatch ? Number(yearMatch) : null,
    country: data.Country && data.Country !== "N/A" ? cleanText(data.Country, 80) : null,
    duration_min: runtimeMatch ? Number(runtimeMatch) : null,
    age_rating: data.Rated && data.Rated !== "N/A" ? cleanText(data.Rated, 12) : null,
    imdb_rating: Number.isFinite(imdbRating) ? imdbRating : null,
    rating: Number.isFinite(imdbRating) ? imdbRating : null,
    director: data.Director && data.Director !== "N/A" ? cleanText(data.Director, 80) : null,
    category: genres.includes("animation") ? "cartoon" : "movie",
    languages: ["en"],
    genres: [...new Set(genres)],
    actors,
    sources: [],
  };
}

export const omdbProvider: CatalogProvider = {
  slug: "omdb",
  name: "OMDb API (IMDb Ratings & Metadata)",
  requiresKey: true,
  envKey: "OMDB_API_KEY",
  isConfigured: isOmdbConfigured,
  async discover(): Promise<ImportedItem[]> {
    // OMDb is primarily an enrichment/ID-lookup provider.
    return [];
  },
};
