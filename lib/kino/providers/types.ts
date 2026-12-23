import type { Lang, MovieCategory, SourceType } from "../types";

export interface VideoCandidate {
  label: string;
  source_type: SourceType;
  url: string;
  language: Lang;
  quality: string;
  priority?: number;
}

export interface ImportedEpisode {
  season_number: number;
  episode_number: number;
  title: string;
  overview?: string | null;
  duration_min?: number | null;
  still_url?: string | null;
  embed_url?: string | null;
  video_url?: string | null;
  language?: Lang;
  quality?: string;
}

export interface ImportedItem {
  media_type: "movie" | "series";
  external_id: string;
  provider_slug: string;
  title_hy: string;
  title_en: string;
  title_ru?: string | null;
  original_title?: string | null;
  description_hy?: string;
  description_en?: string;
  poster_url?: string | null;
  backdrop_url?: string | null;
  release_year?: number | null;
  country?: string | null;
  duration_min?: number | null;
  age_rating?: string | null;
  imdb_rating?: number | null;
  tmdb_rating?: number | null;
  rating?: number | null;
  director?: string | null;
  trailer_url?: string | null;
  category?: MovieCategory;
  status?: string | null;
  languages?: string[];
  best_quality?: string | null;
  tmdb_id?: number | null;
  imdb_id?: string | null;
  genres?: string[];
  actors?: string[];
  sources?: VideoCandidate[];
  episodes?: ImportedEpisode[];
}

export interface CatalogProvider {
  slug: string;
  name: string;
  requiresKey: boolean;
  envKey?: string;
  isConfigured(): boolean;
  discover(): Promise<ImportedItem[]>;
}

const embedPaths: Record<string, RegExp> = {
  "www.youtube-nocookie.com": /^\/embed\/[\w-]{11}$/,
  "www.youtube.com": /^\/embed\/[\w-]{11}$/,
  "player.vimeo.com": /^\/video\/\d+$/,
  "archive.org": /^\/embed\/[\w.-]+$/,
  "www.dailymotion.com": /^\/embed\/video\/[\w-]+$/,
  "geo.dailymotion.com": /^\/player\/[\w-]+\.html$/,
  "rutube.ru": /^\/play\/embed\/[\w-]+\/?$/,
  "vk.com": /^\/video_ext\.php$/,
  "vkvideo.ru": /^\/video_ext\.php$/,
  "ok.ru": /^\/videoembed\/\d+$/,
};

export function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || !raw || /[\\\s]/.test(raw)) return false;
  if (/^\/(?!\/)/.test(raw)) return true;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.port && !u.username && !u.password;
  } catch { return false; }
}

export function isSafeEmbedUrl(raw: string, extraHosts: string[] = []): boolean {
  return isSafeMediaUrl(raw, "embed", extraHosts);
}

export function isSafeMediaUrl(raw: string, sourceType: SourceType, extraHosts: string[] = []): boolean {
  if (!isSafeHttpsUrl(raw) || raw.startsWith("/")) return false;
  const u = new URL(raw);
  const hosts = (process.env.KINO_MEDIA_HOSTS || "").split(",").map(h => h.trim().toLowerCase());
  if (Object.hasOwn(embedPaths, u.hostname)) {
    return sourceType === "embed" && embedPaths[u.hostname].test(u.pathname);
  }
  return hosts.includes(u.hostname) || extraHosts.includes(u.hostname);
}

export function cleanText(input: unknown, max = 900): string {
  return String(input ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function mapGenreSlug(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (/science.?fiction|sci-?fi|ֆանտաստ|фантаст/.test(s)) return "sci-fi";
  if (/animat|cartoon|մուլտ|мульт/.test(s)) return "animation";
  if (/anime|անիմե|аниме/.test(s)) return "anime";
  if (/action|մարտ|боевик/.test(s)) return "action";
  if (/advent|արկած|прикл/.test(s)) return "adventure";
  if (/comed|կատակ|комед/.test(s)) return "comedy";
  if (/crime|քրեա|кримин/.test(s)) return "crime";
  if (/docum|վավեր|докум/.test(s)) return "documentary";
  if (/dram|դրամ|драм/.test(s)) return "drama";
  if (/famil|ընտան|семейн/.test(s)) return "family";
  if (/fantas|ֆենթ|фэнт/.test(s)) return "fantasy";
  if (/histor|պատմ|истор/.test(s)) return "history";
  if (/horr|սարս|ужас/.test(s)) return "horror";
  if (/myster|դետեկտ|детектив/.test(s)) return "mystery";
  if (/romanc|ռոմանտ|мелодр/.test(s)) return "romance";
  if (/thrill|թրիլ|трилл/.test(s)) return "thriller";
  if (/war|պատեր|воен/.test(s)) return "war";
  if (/short|կարճ|корот/.test(s)) return "short";
  return "classic";
}

export function toYouTubeEmbed(urlOrKey: string): string | null {
  const trimmed = urlOrKey.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube-nocookie.com/embed/${trimmed}?rel=0&modestbranding=1`;
  }
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "").slice(0, 11);
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
    }
    const v = u.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
      return `https://www.youtube-nocookie.com/embed/${v}?rel=0&modestbranding=1`;
    }
    if (u.pathname.startsWith("/embed/")) {
      const id = u.pathname.split("/embed/")[1]?.slice(0, 11);
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
    }
  } catch {}
  return null;
}

export async function fetchJsonSafe<T = any>(url: string, timeoutMs = 8000, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs), redirect: "error",
    headers: {
      "User-Agent": "KinoArmCatalog/2.0 (+https://kinoarm.royalarm.uk)",
      Accept: "application/json",
      ...headers,
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  return (await res.json()) as T;
}
