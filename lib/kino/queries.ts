import "server-only";
import snapshot from "./open-films.json";
import { catalogOnly, getKinoDb, refreshProviderEnvHealth } from "./db";
import type {
  ActorRow,
  CommentRow,
  EpisodeRow,
  GenreRow,
  HomeCatalog,
  MediaCard,
  MediaDetail,
  MediaType,
  ProviderRow,
  SeasonRow,
  VideoSourceRow,
} from "./types";

const openFilms = snapshot as (MediaCard & { player: string; external_id:string; director:string|null })[];
function parseLangs(raw: unknown): string[] {
  try {
    const arr = JSON.parse(String(raw || '["en"]'));
    return Array.isArray(arr) ? arr.map(String) : ["en"];
  } catch {
    return ["en"];
  }
}

function attachGenres(items: MediaCard[]): MediaCard[] {
  if (!items.length) return items;
  const db = getKinoDb();
  const stmt = db.prepare(`
    SELECT g.id, g.slug, g.name_hy, g.name_en, g.name_ru
    FROM movie_genres mg
    JOIN genres g ON g.id = mg.genre_id
    WHERE mg.media_type = ? AND mg.media_id = ?
  `);
  return items.map((it) => ({
    ...it,
    genres: stmt.all(it.media_type, it.id).map((g) => ({
      id: Number(g.id),
      slug: String(g.slug),
      name_hy: String(g.name_hy),
      name_en: String(g.name_en),
      name_ru: String(g.name_ru),
    })),
  }));
}

function rowToCard(r: Record<string, unknown>, mediaType: MediaType): MediaCard {
  return {
    id: Number(r.id),
    media_type: mediaType,
    slug: String(r.slug),
    title_hy: String(r.title_hy),
    title_en: String(r.title_en),
    title_ru: r.title_ru ? String(r.title_ru) : null,
    original_title: r.original_title ? String(r.original_title) : null,
    description_hy: String(r.description_hy || ""),
    description_en: String(r.description_en || ""),
    poster_url: r.poster_url ? String(r.poster_url) : null,
    backdrop_url: r.backdrop_url ? String(r.backdrop_url) : null,
    release_year: r.release_year != null ? Number(r.release_year) : null,
    country: r.country ? String(r.country) : null,
    duration_min: r.duration_min != null ? Number(r.duration_min) : null,
    age_rating: r.age_rating ? String(r.age_rating) : null,
    imdb_rating: r.imdb_rating != null ? Number(r.imdb_rating) : null,
    tmdb_rating: r.tmdb_rating != null ? Number(r.tmdb_rating) : null,
    rating: r.rating != null ? Number(r.rating) : null,
    category: mediaType === "series" ? "series" : (String(r.category || "movie") as MediaCard["category"]),
    languages: parseLangs(r.languages_json),
    best_quality: r.best_quality ? String(r.best_quality) : null,
    views: Number(r.views || 0),
    is_featured: Number(r.is_featured) === 1,
    is_playable: Number(r.is_playable) === 1,
    genres: [],
    created_at: String(r.created_at),
    provider_name: r.provider_name ? String(r.provider_name) : null,
  };
}

export function listGenres(): GenreRow[] {
  if (catalogOnly) {
    const map = new Map<string,GenreRow>();
    for (const film of openFilms) for (const g of film.genres) map.set(g.slug,{...g,count:1+(map.get(g.slug)?.count || 0)});
    return [...map.values()].sort((a,b)=>(b.count||0)-(a.count||0));
  }
  const db = getKinoDb();
  return db
    .prepare(`
      SELECT g.id, g.slug, g.name_hy, g.name_en, g.name_ru, COUNT(mg.media_id) AS count
      FROM genres g
      LEFT JOIN movie_genres mg ON mg.genre_id = g.id
        AND ((mg.media_type = 'movie' AND mg.media_id IN (SELECT id FROM movies WHERE is_published=1))
          OR (mg.media_type = 'series' AND mg.media_id IN (SELECT id FROM series WHERE is_published=1)))
      GROUP BY g.id
      ORDER BY count DESC, g.name_en ASC
    `)
    .all()
    .map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name_hy: String(r.name_hy),
      name_en: String(r.name_en),
      name_ru: String(r.name_ru),
      count: Number(r.count || 0),
    }));
}

export function queryMovies(opts: {
  category?: string;
  genreSlug?: string;
  ageRating?: string;
  q?: string;
  sort?: "latest" | "rating" | "views" | "year";
  playableOnly?: boolean;
  language?: string;
  limit?: number;
  offset?: number;
} = {}): { items: MediaCard[]; total: number } {
  if (catalogOnly) {
    const term = opts.q?.toLowerCase().trim();
    const films = openFilms.filter(m =>
      (!opts.category || opts.category === "all" || opts.category === m.category) &&
      (!opts.language || m.languages.includes(opts.language)) &&
      (!opts.genreSlug || m.genres.some(g=>g.slug === opts.genreSlug)) &&
      (!opts.ageRating || m.age_rating === opts.ageRating) &&
      (!term || [m.title_en,m.title_ru,m.title_hy].some(t => t?.toLowerCase().includes(term))));
    if (opts.sort === "year") films.sort((a,b)=>(b.release_year || 0)-(a.release_year || 0));
    const offset = Math.max(opts.offset || 0,0);
    return {items:films.slice(offset,offset+(opts.limit || 24)),total:films.length};
  }
  const db = getKinoDb();
  const where: string[] = ["m.is_published = 1"];
  const params: unknown[] = [];

  if (opts.category && opts.category !== "all") {
    where.push("m.category = ?");
    params.push(opts.category);
  }
  if (opts.playableOnly) where.push("m.is_playable = 1");
  if (opts.ageRating) {
    where.push("m.age_rating = ?");
    params.push(opts.ageRating);
  }
  if (opts.language) {
    where.push("m.languages_json LIKE ?");
    params.push(`%"${opts.language}"%`);
  }
  if (opts.q?.trim()) {
    const like = `%${opts.q.trim()}%`;
    where.push("(m.title_hy LIKE ? OR m.title_en LIKE ? OR COALESCE(m.title_ru,'') LIKE ? OR COALESCE(m.original_title,'') LIKE ?)");
    params.push(like, like, like, like);
  }
  let join = "";
  if (opts.genreSlug) {
    join = "JOIN movie_genres mg ON mg.media_type = 'movie' AND mg.media_id = m.id JOIN genres g ON g.id = mg.genre_id";
    where.push("g.slug = ?");
    params.push(opts.genreSlug);
  }

  const orderMap = {
    latest: "m.is_playable DESC, m.created_at DESC, m.id DESC",
    rating: "m.is_playable DESC, COALESCE(m.rating, 0) DESC, m.views DESC",
    views: "m.is_playable DESC, m.views DESC, COALESCE(m.rating, 0) DESC",
    year: "m.is_playable DESC, COALESCE(m.release_year, 0) DESC, m.id DESC",
  };
  const orderBy = orderMap[opts.sort || "latest"] || orderMap.latest;
  const whereSql = where.join(" AND ");
  const limit = Math.min(Math.max(opts.limit || 24, 1), 100);
  const offset = Math.max(opts.offset || 0, 0);

  const total = Number(
    db.prepare(`SELECT COUNT(DISTINCT m.id) AS c FROM movies m ${join} WHERE ${whereSql}`).get(...params)?.c ?? 0,
  );
  const rows = db
    .prepare(`SELECT DISTINCT m.* FROM movies m ${join} WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  return { items: attachGenres(rows.map((r) => rowToCard(r, "movie"))), total };
}

export function querySeries(opts: {
  genreSlug?: string;
  q?: string;
  sort?: "latest" | "rating" | "views" | "year";
  limit?: number;
  offset?: number;
} = {}): { items: MediaCard[]; total: number } {
  if (catalogOnly) return {items:[],total:0};
  const db = getKinoDb();
  const where: string[] = ["s.is_published = 1"];
  const params: unknown[] = [];

  if (opts.q?.trim()) {
    const like = `%${opts.q.trim()}%`;
    where.push("(s.title_hy LIKE ? OR s.title_en LIKE ? OR COALESCE(s.title_ru,'') LIKE ?)");
    params.push(like, like, like);
  }
  let join = "";
  if (opts.genreSlug) {
    join = "JOIN movie_genres mg ON mg.media_type = 'series' AND mg.media_id = s.id JOIN genres g ON g.id = mg.genre_id";
    where.push("g.slug = ?");
    params.push(opts.genreSlug);
  }
  const orderMap = {
    latest: "s.is_playable DESC, s.created_at DESC, s.id DESC",
    rating: "s.is_playable DESC, COALESCE(s.rating, 0) DESC",
    views: "s.is_playable DESC, s.views DESC",
    year: "s.is_playable DESC, COALESCE(s.release_year, 0) DESC",
  };
  const orderBy = orderMap[opts.sort || "rating"] || orderMap.rating;
  const whereSql = where.join(" AND ");
  const limit = Math.min(Math.max(opts.limit || 24, 1), 100);
  const offset = Math.max(opts.offset || 0, 0);

  const total = Number(
    db.prepare(`SELECT COUNT(DISTINCT s.id) AS c FROM series s ${join} WHERE ${whereSql}`).get(...params)?.c ?? 0,
  );
  const rows = db
    .prepare(`SELECT DISTINCT s.* FROM series s ${join} WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  return { items: attachGenres(rows.map((r) => rowToCard(r, "series"))), total };
}

export function getHomeCatalog(): HomeCatalog {
  const db = catalogOnly ? null : getKinoDb();
  const featuredRows = db?.prepare("SELECT * FROM movies WHERE is_published = 1 AND is_playable = 1 ORDER BY is_featured DESC, rating DESC, views DESC LIMIT 6")
    .all();
  const hero = featuredRows ? attachGenres(featuredRows.map((r) => rowToCard(r, "movie"))) :
    openFilms.filter(m=>m.is_featured).reverse().slice(0,6);

  const latest = queryMovies({ playableOnly: true, sort: "latest", limit: 16 }).items;
  const mostViewed = queryMovies({ playableOnly: true, sort: "views", limit: 16 }).items.filter(x => x.views > 0);
  const top10 = !db ? [] : attachGenres(db.prepare(`SELECT m.* FROM daily_views v JOIN movies m ON v.media_id=m.id
    WHERE v.day=date('now','+4 hours') AND v.media_type='movies' AND m.is_published=1 AND m.is_playable=1
    ORDER BY v.views DESC, m.id LIMIT 10`).all().map(row => rowToCard(row, "movie")));
  const armenianDubbed = queryMovies({ playableOnly: true, language: "hy", sort: "rating", limit: 12 }).items;
  const armenianCinema = queryMovies({ category: "armenian", sort: "rating", limit: 16 }).items;
  const russianMovies = queryMovies({ playableOnly: true, language: "ru", sort: "rating", limit: 12 }).items;
  const cartoons = queryMovies({ category: "cartoon", sort: "rating", limit: 16 }).items;
  const anime = queryMovies({ category: "anime", sort: "rating", limit: 16 }).items;
  const topRated = queryMovies({ playableOnly: true, sort: "rating", limit: 16 }).items.filter(x => x.rating != null);
  const recommended = queryMovies({ playableOnly: true, sort: "year", limit: 16 }).items;
  const series = querySeries({ sort: "rating", limit: 16 }).items;
  const genres = listGenres().filter((g) => (g.count || 0) > 0);
  const byGenre = genres.slice(0, 4).map((genre) => ({
    genre,
    items: queryMovies({ genreSlug: genre.slug, sort: "rating", limit: 12 }).items,
  }));

  return {
    hero,
    latest,
    mostViewed,
    top10,
    armenianDubbed,
    armenianCinema,
    russianMovies,
    series,
    cartoons,
    anime,
    topRated,
    recommended,
    genres,
    byGenre,
  };
}

export function getMediaDetail(slug: string, mediaType: MediaType): MediaDetail | null {
  if (catalogOnly) {
    const film = openFilms.find(m=>m.slug===slug && m.media_type===mediaType);
    if (!film) return null;
    return {...film, trailer_url:null,tmdb_id:null,imdb_id:null,comments:[],actors:[],
      similar:openFilms.filter(m=>m.id!==film.id && m.genres.some(g=>film.genres.some(f=>f.slug===g.slug))).slice(0,8),
      sources:[{id:film.id,media_id:film.id,media_type:"movie",label:"Blender Studio",provider_id:null,source_type:"embed",
        url:film.player,language:"en",quality:"Auto",subtitles_json:"[]",priority:1,status:"active",last_checked_at:null,fail_count:0}]};
  }
  const db = getKinoDb();
  const table = mediaType === "series" ? "series" : "movies";
  const r = db.prepare(`SELECT * FROM ${table} WHERE slug = ? AND is_published = 1`).get(slug);
  if (!r) return null;
  const base = attachGenres([rowToCard(r, mediaType)])[0];

  const actors: ActorRow[] = db
    .prepare("SELECT id, name, role_name, photo_url, sort_order FROM actors WHERE media_type = ? AND media_id = ? ORDER BY sort_order ASC")
    .all(mediaType, base.id)
    .map((a) => ({
      id: Number(a.id),
      name: String(a.name),
      role_name: a.role_name ? String(a.role_name) : null,
      photo_url: a.photo_url ? String(a.photo_url) : null,
      sort_order: Number(a.sort_order || 0),
    }));

  const comments: CommentRow[] = db
    .prepare(
      "SELECT * FROM comments WHERE media_type = ? AND media_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 40",
    )
    .all(mediaType, base.id)
    .map((c) => ({
      id: Number(c.id),
      media_type: mediaType,
      media_id: base.id,
      user_id: c.user_id != null ? Number(c.user_id) : null,
      author_name: String(c.author_name),
      body: String(c.body),
      rating: c.rating != null ? Number(c.rating) : null,
      status: String(c.status),
      created_at: String(c.created_at),
    }));

  let sources: VideoSourceRow[] = [];
  let seasons: SeasonRow[] | undefined;
  let episodes: EpisodeRow[] | undefined;

  if (mediaType === "movie") {
    sources = db
      .prepare(`
        SELECT s.*, p.name AS provider_name
        FROM video_sources s
        LEFT JOIN providers p ON p.id = s.provider_id
        WHERE s.media_type = 'movie' AND s.media_id = ? AND s.status = 'active' AND COALESCE(p.enabled,1)=1
        ORDER BY CASE s.status WHEN 'active' THEN 0 WHEN 'checking' THEN 1 ELSE 2 END, s.priority ASC, s.id ASC
      `)
      .all(base.id)
      .map((s) => ({
        id: Number(s.id),
        media_type: "movie" as const,
        media_id: base.id,
        provider_id: s.provider_id != null ? Number(s.provider_id) : null,
        provider_name: s.provider_name ? String(s.provider_name) : undefined,
        label: String(s.label),
        source_type: String(s.source_type) as VideoSourceRow["source_type"],
        url: String(s.url),
        language: (s.language === "hy" || s.language === "ru" ? s.language : "en") as VideoSourceRow["language"],
        quality: String(s.quality || "HD"),
        subtitles_json: String(s.subtitles_json || "[]"),
        priority: Number(s.priority || 10),
        status: String(s.status) as VideoSourceRow["status"],
        last_checked_at: s.last_checked_at ? String(s.last_checked_at) : null,
        fail_count: Number(s.fail_count || 0),
      }));
  } else {
    seasons = db
      .prepare("SELECT * FROM seasons WHERE series_id = ? ORDER BY season_number ASC")
      .all(base.id)
      .map((sn) => ({
        id: Number(sn.id),
        series_id: base.id,
        season_number: Number(sn.season_number),
        title: sn.title ? String(sn.title) : null,
        overview: sn.overview ? String(sn.overview) : null,
        poster_url: sn.poster_url ? String(sn.poster_url) : null,
      }));
    episodes = db
      .prepare("SELECT * FROM episodes WHERE series_id = ? ORDER BY season_number ASC, episode_number ASC")
      .all(base.id)
      .map((ep) => ({
        id: Number(ep.id),
        series_id: base.id,
        season_number: Number(ep.season_number),
        episode_number: Number(ep.episode_number),
        title: String(ep.title),
        overview: ep.overview ? String(ep.overview) : null,
        duration_min: ep.duration_min != null ? Number(ep.duration_min) : null,
        still_url: ep.still_url ? String(ep.still_url) : null,
        video_url: ep.video_url ? String(ep.video_url) : null,
        embed_url: ep.embed_url ? String(ep.embed_url) : null,
        language: String(ep.language || "en"),
        quality: String(ep.quality || "HD"),
      }));
  }

  const primaryGenre = base.genres[0]?.slug;
  const similar =
    mediaType === "movie"
      ? queryMovies({ genreSlug: primaryGenre, limit: 12 }).items.filter((x) => x.id !== base.id).slice(0, 8)
      : querySeries({ genreSlug: primaryGenre, limit: 12 }).items.filter((x) => x.id !== base.id).slice(0, 8);

  return {
    ...base,
    director: r.director ? String(r.director) : null,
    trailer_url: r.trailer_url ? String(r.trailer_url) : null,
    tmdb_id: r.tmdb_id != null ? Number(r.tmdb_id) : null,
    imdb_id: r.imdb_id ? String(r.imdb_id) : null,
    external_id: r.external_id ? String(r.external_id) : null,
    status: r.status ? String(r.status) : null,
    sources,
    actors,
    comments,
    similar,
    seasons,
    episodes,
  };
}

export function listProviders(): ProviderRow[] {
  const db = getKinoDb();
  refreshProviderEnvHealth(db);
  return db
    .prepare("SELECT * FROM providers ORDER BY requires_key ASC, id ASC")
    .all()
    .map((p) => ({
      id: Number(p.id),
      name: String(p.name),
      slug: String(p.slug),
      kind: String(p.kind) as ProviderRow["kind"],
      base_url: String(p.base_url),
      enabled: Number(p.enabled),
      requires_key: Number(p.requires_key),
      env_key: p.env_key ? String(p.env_key) : null,
      rate_limit_ms: Number(p.rate_limit_ms),
      health_status: String(p.health_status),
      last_sync_at: p.last_sync_at ? String(p.last_sync_at) : null,
      last_error: p.last_error ? String(p.last_error) : null,
      config_json: String(p.config_json || "{}"),
      configured: !p.requires_key || Boolean(p.env_key && process.env[String(p.env_key)]?.trim()),
    }));
}

export function getAdminStats() {
  const db = getKinoDb();
  const scalar = (sql: string) => Number(Object.values(db.prepare(sql).get() || {})[0] || 0);
  const lastSyncRow = db.prepare("SELECT MAX(finished_at) AS t FROM import_jobs WHERE status = 'completed'").get();
  return {
    totalMovies: scalar("SELECT COUNT(*) FROM movies"),
    totalSeries: scalar("SELECT COUNT(*) FROM series"),
    playableMovies: scalar("SELECT COUNT(*) FROM movies WHERE is_playable = 1"),
    activePlayers: scalar("SELECT COUNT(*) FROM video_sources WHERE status = 'active'"),
    brokenPlayers: scalar("SELECT COUNT(*) FROM video_sources WHERE status = 'broken'"),
    openReports: scalar("SELECT COUNT(*) FROM broken_links WHERE status = 'open'"),
    newMoviesToday: scalar("SELECT COUNT(*) FROM movies WHERE date(created_at) = date('now')"),
    totalViews: scalar("SELECT COALESCE(SUM(views),0) FROM movies") + scalar("SELECT COALESCE(SUM(views),0) FROM series"),
    activeUsers: scalar("SELECT COUNT(*) FROM users"),
    lastSync: lastSyncRow?.t ? String(lastSyncRow.t) : null,
  };
}

export function getAllSitemapEntries(): { slug: string; type: MediaType; updatedAt: string }[] {
  if (catalogOnly) return openFilms.map(m=>({slug:m.slug,type:m.media_type,updatedAt:m.created_at}));
  const db = getKinoDb();
  const m = db
    .prepare("SELECT slug, updated_at FROM movies WHERE is_published = 1")
    .all()
    .map((r) => ({ slug: String(r.slug), type: "movie" as const, updatedAt: String(r.updated_at) }));
  const s = db
    .prepare("SELECT slug, updated_at FROM series WHERE is_published = 1")
    .all()
    .map((r) => ({ slug: String(r.slug), type: "series" as const, updatedAt: String(r.updated_at) }));
  return [...m, ...s];
}
