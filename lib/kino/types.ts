export type Lang = "hy" | "en" | "ru";
export type MediaType = "movie" | "series";
export type MovieCategory = "movie" | "cartoon" | "anime" | "armenian" | "documentary";
export type SourceType = "embed" | "hls" | "mp4";

export interface GenreRow {
  id: number;
  slug: string;
  name_hy: string;
  name_en: string;
  name_ru: string;
  count?: number;
}

export interface VideoSourceRow {
  id: number;
  media_type: "movie" | "episode";
  media_id: number;
  provider_id: number | null;
  provider_name?: string;
  label: string;
  source_type: SourceType;
  url: string;
  language: Lang;
  quality: string;
  subtitles_json: string;
  priority: number;
  status: "active" | "broken" | "checking";
  last_checked_at: string | null;
  fail_count: number;
}

export interface ActorRow {
  id: number;
  name: string;
  role_name: string | null;
  photo_url: string | null;
  sort_order: number;
}

export interface CommentRow {
  id: number;
  media_type: MediaType;
  media_id: number;
  user_id: number | null;
  author_name: string;
  body: string;
  rating: number | null;
  status: string;
  created_at: string;
}

export interface MediaCard {
  id: number;
  media_type: MediaType;
  slug: string;
  title_hy: string;
  title_en: string;
  title_ru: string | null;
  original_title: string | null;
  description_hy: string;
  description_en: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number | null;
  country: string | null;
  duration_min: number | null;
  age_rating: string | null;
  imdb_rating: number | null;
  tmdb_rating: number | null;
  rating: number | null;
  category: MovieCategory | "series";
  languages: string[];
  best_quality: string | null;
  views: number;
  is_featured: boolean;
  is_playable: boolean;
  genres: GenreRow[];
  created_at: string;
  provider_name?: string | null;
  season_count?: number;
  episode_count?: number;
}

export interface SeasonRow {
  id: number;
  series_id: number;
  season_number: number;
  title: string | null;
  overview: string | null;
  poster_url: string | null;
}

export interface EpisodeRow {
  id: number;
  series_id: number;
  season_number: number;
  episode_number: number;
  title: string;
  overview: string | null;
  duration_min: number | null;
  still_url: string | null;
  video_url: string | null;
  embed_url: string | null;
  language: string;
  quality: string;
  sources?: VideoSourceRow[];
}

export interface MediaDetail extends MediaCard {
  director: string | null;
  trailer_url: string | null;
  tmdb_id: number | null;
  imdb_id: string | null;
  external_id: string | null;
  status?: string | null;
  sources: VideoSourceRow[];
  actors: ActorRow[];
  comments: CommentRow[];
  similar: MediaCard[];
  seasons?: SeasonRow[];
  episodes?: EpisodeRow[];
}

export interface ProviderRow {
  id: number;
  name: string;
  slug: string;
  kind: "video" | "metadata" | "hybrid";
  base_url: string;
  enabled: number;
  requires_key: number;
  env_key: string | null;
  rate_limit_ms: number;
  health_status: string;
  last_sync_at: string | null;
  last_error: string | null;
  config_json: string;
  configured?: boolean;
}

export interface KinoUser {
  id: number;
  username: string;
  email: string;
  display_name: string;
  role: "user" | "admin";
  preferred_lang: Lang;
  created_at: string;
}

export interface HomeCatalog {
  hero: MediaCard[];
  latest: MediaCard[];
  mostViewed: MediaCard[];
  top10: MediaCard[];
  armenianDubbed: MediaCard[];
  armenianCinema: MediaCard[];
  russianMovies: MediaCard[];
  series: MediaCard[];
  cartoons: MediaCard[];
  anime: MediaCard[];
  topRated: MediaCard[];
  recommended: MediaCard[];
  genres: GenreRow[];
  byGenre: { genre: GenreRow; items: MediaCard[] }[];
}

export function pickTitle(item: Pick<MediaCard, "title_hy" | "title_en" | "title_ru">, lang: Lang): string {
  if (lang === "ru") return item.title_ru || item.title_en || item.title_hy;
  if (lang === "en") return item.title_en || item.title_hy;
  return item.title_hy || item.title_en;
}

export function pickDescription(item: Pick<MediaCard, "description_hy" | "description_en">, lang: Lang): string {
  if (lang === "en") return item.description_en || item.description_hy;
  return item.description_hy || item.description_en;
}

export function pickGenreName(g: Pick<GenreRow, "name_hy" | "name_en" | "name_ru">, lang: Lang): string {
  if (lang === "ru") return g.name_ru || g.name_en;
  if (lang === "en") return g.name_en || g.name_hy;
  return g.name_hy || g.name_en;
}

export function mediaHref(item: Pick<MediaCard, "media_type" | "slug">, localPrefix = ""): string {
  const base = item.media_type === "series" ? "/series/" : "/movie/";
  return `${localPrefix}${base}${encodeURIComponent(item.slug)}`;
}
