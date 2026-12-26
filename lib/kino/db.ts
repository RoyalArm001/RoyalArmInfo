import "server-only";
import fs from "node:fs";
import path from "node:path";

type SqliteDb = {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
  };
  close(): void;
};

const DB_PATH = process.env.KINO_DB_PATH || path.join(process.cwd(), "data", "kino", "kinoarm.db");

// Cloudflare Workers provides a read-only /bundle, without a durable local SQLite file.
export const catalogOnly = process.env.KINO_CATALOG_ONLY === "1" ||
  process.cwd() === "/bundle" || (Boolean(process.env.VERCEL) && !process.env.KINO_DB_PATH);

declare global {
  // eslint-disable-next-line no-var
  var __kinoDb: SqliteDb | undefined;
  // eslint-disable-next-line no-var
  var __kinoSeeded: boolean | undefined;
}

export function slugify(input: string, year?: number | null): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0531-\u058F\u0400-\u04FF]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  const safe = base || "title";
  return year ? `${safe}-${year}` : safe;
}

const DEFAULT_GENRES = [
  ["action", "Մարտաֆիլմ", "Action", "Боевик"],
  ["adventure", "Արկածային", "Adventure", "Приключения"],
  ["animation", "Անիմացիա", "Animation", "Анимация"],
  ["anime", "Անիմե", "Anime", "Аниме"],
  ["comedy", "Կատակերգություն", "Comedy", "Комедия"],
  ["crime", "Քրեական", "Crime", "Криминал"],
  ["documentary", "Վավերագրական", "Documentary", "Документальный"],
  ["drama", "Դրամա", "Drama", "Драма"],
  ["family", "Ընտանեկան", "Family", "Семейный"],
  ["fantasy", "Ֆենթեզի", "Fantasy", "Фэнтези"],
  ["history", "Պատմական", "History", "История"],
  ["horror", "Սարսափ", "Horror", "Ужасы"],
  ["mystery", "Դետեկտիվ", "Mystery", "Детектив"],
  ["romance", "Ռոմանտիկ", "Romance", "Мелодрама"],
  ["sci-fi", "Գիտաֆանտաստիկ", "Sci-Fi", "Фантастика"],
  ["thriller", "Թրիլլեր", "Thriller", "Триллер"],
  ["war", "Պատերազմական", "War", "Военный"],
  ["short", "Կարճամետրաժ", "Short", "Короткометражка"],
  ["classic", "Դասական", "Classic", "Классика"],
] as const;

const DEFAULT_PROVIDERS = [
  { name: "Licensed catalog", slug: "partner", kind: "hybrid", base_url: "",
    enabled: 1, requires_key: 1, env_key: "KINO_FEED_URL", rate_limit_ms: 500, health_status: "needs_key" },
  {
    name: "Blender Studio Open Movies (CC BY)",
    slug: "blender-open",
    kind: "hybrid",
    base_url: "https://studio.blender.org",
    enabled: 1,
    requires_key: 0,
    env_key: null,
    rate_limit_ms: 200,
    health_status: "healthy",
  },
  {
    name: "Internet Archive (Public Domain & CC)",
    slug: "archive-org",
    kind: "hybrid",
    base_url: "https://archive.org",
    enabled: 1,
    requires_key: 1,
    env_key: "KINO_ARCHIVE_IDS",
    rate_limit_ms: 600,
    health_status: "needs_key",
  },
  {
    name: "TVmaze Series Catalog",
    slug: "tvmaze",
    kind: "metadata",
    base_url: "https://api.tvmaze.com",
    enabled: 1,
    requires_key: 0,
    env_key: null,
    rate_limit_ms: 500,
    health_status: "healthy",
  },
  {
    name: "Armenian Cinema Heritage (Wikipedia)",
    slug: "armenian-wiki",
    kind: "metadata",
    base_url: "https://hy.wikipedia.org",
    enabled: 1,
    requires_key: 0,
    env_key: null,
    rate_limit_ms: 600,
    health_status: "healthy",
  },
  {
    name: "TMDB API (Movies, Series, Trailers)",
    slug: "tmdb",
    kind: "metadata",
    base_url: "https://api.themoviedb.org/3",
    enabled: 1,
    requires_key: 1,
    env_key: "TMDB_API_KEY",
    rate_limit_ms: 350,
    health_status: "needs_key",
  },
  {
    name: "Wikidata Film Metadata (CC0)",
    slug: "wikidata",
    kind: "metadata",
    base_url: "https://query.wikidata.org",
    enabled: 1,
    requires_key: 0,
    env_key: null,
    rate_limit_ms: 800,
    health_status: "healthy",
  },
  {
    name: "OMDb API (IMDb Ratings & Metadata)",
    slug: "omdb",
    kind: "metadata",
    base_url: "https://www.omdbapi.com",
    enabled: 1,
    requires_key: 1,
    env_key: "OMDB_API_KEY",
    rate_limit_ms: 400,
    health_status: "needs_key",
  },
] as const;

const SCHEMA_SQL = `
PRAGMA busy_timeout = 5000;
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS daily_views (day TEXT, media_type TEXT, media_id INTEGER, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,media_type,media_id));

CREATE TABLE IF NOT EXISTS genres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_hy TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_ru TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'hybrid',
  base_url TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  requires_key INTEGER NOT NULL DEFAULT 0,
  env_key TEXT,
  rate_limit_ms INTEGER NOT NULL DEFAULT 500,
  health_status TEXT NOT NULL DEFAULT 'unknown',
  last_sync_at TEXT,
  last_error TEXT,
  config_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS movies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_hy TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_ru TEXT,
  original_title TEXT,
  description_hy TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  poster_url TEXT,
  backdrop_url TEXT,
  release_year INTEGER,
  country TEXT,
  duration_min INTEGER,
  age_rating TEXT,
  imdb_rating REAL,
  tmdb_rating REAL,
  rating REAL,
  director TEXT,
  trailer_url TEXT,
  category TEXT NOT NULL DEFAULT 'movie',
  languages_json TEXT NOT NULL DEFAULT '["en"]',
  best_quality TEXT,
  tmdb_id INTEGER UNIQUE,
  imdb_id TEXT UNIQUE,
  provider_name TEXT,
  external_id TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  is_playable INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movies_category ON movies(category, is_published, is_playable);
CREATE INDEX IF NOT EXISTS idx_movies_rating ON movies(rating DESC);
CREATE INDEX IF NOT EXISTS idx_movies_views ON movies(views DESC);
CREATE INDEX IF NOT EXISTS idx_movies_year ON movies(release_year DESC);
CREATE INDEX IF NOT EXISTS idx_movies_created ON movies(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movies_provider_ext ON movies(provider_name, external_id);

CREATE TABLE IF NOT EXISTS series (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_hy TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_ru TEXT,
  original_title TEXT,
  description_hy TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  poster_url TEXT,
  backdrop_url TEXT,
  release_year INTEGER,
  country TEXT,
  duration_min INTEGER,
  age_rating TEXT,
  imdb_rating REAL,
  tmdb_rating REAL,
  rating REAL,
  director TEXT,
  trailer_url TEXT,
  status TEXT DEFAULT 'Returning Series',
  languages_json TEXT NOT NULL DEFAULT '["en"]',
  best_quality TEXT,
  tmdb_id INTEGER UNIQUE,
  imdb_id TEXT UNIQUE,
  provider_name TEXT,
  external_id TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  is_playable INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_series_rating ON series(rating DESC);
CREATE INDEX IF NOT EXISTS idx_series_views ON series(views DESC);
CREATE INDEX IF NOT EXISTS idx_series_provider_ext ON series(provider_name, external_id);

CREATE TABLE IF NOT EXISTS seasons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL,
  title TEXT,
  overview TEXT,
  poster_url TEXT,
  UNIQUE(series_id, season_number)
);

CREATE TABLE IF NOT EXISTS episodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL,
  episode_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  overview TEXT,
  duration_min INTEGER,
  still_url TEXT,
  video_url TEXT,
  embed_url TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  quality TEXT NOT NULL DEFAULT 'Auto',
  UNIQUE(series_id, season_number, episode_number)
);

CREATE TABLE IF NOT EXISTS video_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'episode')),
  media_id INTEGER NOT NULL,
  provider_id INTEGER REFERENCES providers(id) ON DELETE SET NULL,
  label TEXT NOT NULL DEFAULT 'Player 1',
  source_type TEXT NOT NULL CHECK(source_type IN ('embed', 'hls', 'mp4')),
  url TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  quality TEXT NOT NULL DEFAULT 'Auto',
  subtitles_json TEXT NOT NULL DEFAULT '[]',
  priority INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'broken', 'checking')),
  last_checked_at TEXT,
  fail_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(media_type, media_id, url)
);

CREATE INDEX IF NOT EXISTS idx_sources_lookup ON video_sources(media_type, media_id, status, priority);

CREATE TABLE IF NOT EXISTS movie_genres (
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'series')),
  media_id INTEGER NOT NULL,
  genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY(media_type, media_id, genre_id)
);

CREATE INDEX IF NOT EXISTS idx_movie_genres_genre ON movie_genres(genre_id, media_type);

CREATE TABLE IF NOT EXISTS actors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'series')),
  media_id INTEGER NOT NULL,
  role_name TEXT,
  photo_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_actors_media ON actors(media_type, media_id);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
  preferred_lang TEXT NOT NULL DEFAULT 'hy',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'series')),
  media_id INTEGER NOT NULL,
  slug TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, media_type, media_id)
);

CREATE TABLE IF NOT EXISTS watch_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'series')),
  media_id INTEGER NOT NULL,
  season_number INTEGER,
  episode_number INTEGER,
  progress_sec REAL NOT NULL DEFAULT 0,
  duration_sec REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, media_type, media_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'series')),
  media_id INTEGER NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 10)),
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_comments_media ON comments(media_type, media_id, created_at DESC);

CREATE TABLE IF NOT EXISTS import_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_slug TEXT NOT NULL,
  job_type TEXT NOT NULL DEFAULT 'auto_sync',
  status TEXT NOT NULL DEFAULT 'queued',
  items_found INTEGER NOT NULL DEFAULT 0,
  items_imported INTEGER NOT NULL DEFAULT 0,
  items_updated INTEGER NOT NULL DEFAULT 0,
  items_skipped INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS import_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER REFERENCES import_jobs(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  meta_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS broken_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER REFERENCES video_sources(id) ON DELETE SET NULL,
  media_type TEXT NOT NULL,
  media_id INTEGER NOT NULL,
  url TEXT NOT NULL,
  reason TEXT,
  reported_by TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const BLENDER_SEED = [
  {
    slug: "spring-2019",
    external_id: "spring",
    video: "WhWc3b3KhnY",
    year: 2019,
    min: 8,
    title_hy: "Գարուն",
    title_en: "Spring",
    title_ru: "Весна",
    desc_hy: "Հովիվ աղջիկն ու իր շունը բարձրանում են մառախլապատ լեռները՝ արթնացնելու գարունը պահող հին ոգիներին։",
    desc_en: "A shepherd girl and her dog climb into the mist to wake the ancient spirits that hold the key to spring.",
    genre: ["animation", "fantasy", "short"],
    category: "cartoon",
    director: "Andy Goralczyk",
    country: "Netherlands",
    featured: 1,
  },
  {
    slug: "sintel-2010",
    external_id: "sintel",
    video: "eRsGyueVLvQ",
    year: 2010,
    min: 15,
    title_hy: "Սինթել",
    title_en: "Sintel",
    title_ru: "Синтел",
    desc_hy: "Փոքրիկ վիշապին գտնելու համար Սինթելը հեռանում է ծննդավայրից։ Ճանապարհը նրան տանում է դեպի ձյունածածկ լեռներն ու մի ցավալի գաղտնիք։",
    desc_en: "Searching for a little dragon, Sintel ventures far from home into snowbound mountains and a painful discovery.",
    genre: ["animation", "adventure", "fantasy", "short"],
    category: "cartoon",
    director: "Colin Levy",
    country: "Netherlands",
    featured: 1,
  },
  {
    slug: "tears-of-steel-2012",
    external_id: "tears-of-steel",
    video: "R6MlUcmOul8",
    year: 2012,
    min: 12,
    title_hy: "Պողպատե արցունքներ",
    title_en: "Tears of Steel",
    title_ru: "Слёзы стали",
    desc_hy: "Ամստերդամում մի խումբ գիտնականներ փորձում են վերականգնել անցյալի մի պահ՝ ապագան փոխելու համար։",
    desc_en: "In Amsterdam, a team of scientists tries to recreate a moment from the past to change the future.",
    genre: ["sci-fi", "action", "short"],
    category: "movie",
    director: "Ian Hubert",
    country: "Netherlands",
    featured: 1,
  },
  {
    slug: "cosmos-laundromat-2015",
    external_id: "cosmos-laundromat",
    video: "Y-rmzh0PI3c",
    year: 2015,
    min: 12,
    title_hy: "Տիեզերական լվացքատուն",
    title_en: "Cosmos Laundromat",
    title_ru: "Космическая прачечная",
    desc_hy: "Մի հեռավոր կղզում Ֆրանկ անունով ոչխարին անծանոթն առաջարկում է նոր կյանք։ Ժամանակը հաշվում է նրա վզից կախված ժամացույցը։",
    desc_en: "On a remote island, a stranger offers Franck the sheep another life. A timer around his neck starts ticking.",
    genre: ["animation", "fantasy", "drama", "short"],
    category: "cartoon",
    director: "Mathieu Auvray",
    country: "Netherlands",
    featured: 1,
  },
  {
    slug: "charge-2022",
    external_id: "charge",
    video: "UXqq0ZvbOnk",
    year: 2022,
    min: 4,
    title_hy: "Լիցք",
    title_en: "Charge",
    title_ru: "Заряд",
    desc_hy: "Էներգիա փնտրող ծերունին մտնում է ռոբոտների գործարան, որտեղ նրան սպասում է անսպասելի հակառակորդ։",
    desc_en: "Desperate for power, an old man enters a robot factory and finds an unexpected opponent.",
    genre: ["animation", "sci-fi", "action", "short"],
    category: "anime",
    director: "Hjalti Hjalmarsson",
    country: "Netherlands",
    featured: 0,
  },
  {
    slug: "wing-it-2023",
    external_id: "wing-it",
    video: "u9lj-c29dxI",
    year: 2023,
    min: 4,
    title_hy: "Դեպի տիեզերք",
    title_en: "Wing It!",
    title_ru: "В космос!",
    desc_hy: "Գյուտարար կատվի հերթական փորձը շան խաղաղ կեսօրը վերածում է տիեզերական արկածի։",
    desc_en: "An inventor cat’s latest experiment sends a dog’s quiet afternoon spinning into outer space.",
    genre: ["animation", "comedy", "family", "short"],
    category: "cartoon",
    director: "Rik Schutte",
    country: "Netherlands",
    featured: 0,
  },
  {
    slug: "sprite-fright-2021",
    external_id: "sprite-fright",
    video: "_cMxraX_5RE",
    year: 2021,
    min: 11,
    title_hy: "Անտառի ոգիները",
    title_en: "Sprite Fright",
    title_ru: "Лесные духи",
    desc_hy: "Անտառում ճամբարած ընկերները հայտնաբերում են, որ տեղացի փոքրիկ արարածները խիստ են վերաբերվում անկոչ հյուրերին։",
    desc_en: "A group of campers discover just how seriously the forest’s tiny inhabitants take uninvited guests.",
    genre: ["animation", "horror", "comedy", "short"],
    category: "cartoon",
    director: "Matthew Luhn",
    country: "Netherlands",
    featured: 0,
  },
  {
    slug: "big-buck-bunny-2008",
    external_id: "big-buck-bunny",
    video: "aqz-KE-bpKQ",
    year: 2008,
    min: 10,
    title_hy: "Մեծ նապաստակը",
    title_en: "Big Buck Bunny",
    title_ru: "Большой кролик Бак",
    desc_hy: "Երեք չարաճճի կրծողներ խանգարում են հսկա նապաստակի հանգիստը։ Նա որոշում է դաս տալ նրանց։",
    desc_en: "Three mischievous rodents disturb a giant rabbit’s peaceful morning. He decides to teach them a lesson.",
    genre: ["animation", "comedy", "family", "short"],
    category: "cartoon",
    director: "Sacha Goedegebure",
    country: "Netherlands",
    featured: 0,
  },
];

// Upgrade the original preview database without removing accounts, saved lists, or real views.
function upgradePreview(db: SqliteDb) {
  if (db.prepare("SELECT 1 FROM settings WHERE key='verified_catalog_v2'").get()) return;
  const previewViews: Record<string,number> = {
    spring:1240, sintel:1890, "tears-of-steel":1560, "cosmos-laundromat":980,
    charge:1120, "wing-it":870, "sprite-fright":910, "big-buck-bunny":1450,
  };
  const fix = db.prepare(`UPDATE movies SET views=MAX(views-?,0), age_rating=NULL, best_quality=NULL,
    rating=CASE WHEN imdb_id IS NULL AND tmdb_id IS NULL THEN NULL ELSE rating END,
    imdb_rating=CASE WHEN imdb_id IS NULL THEN NULL ELSE imdb_rating END,
    trailer_url=NULL WHERE provider_name='blender-open' AND external_id=? AND views>=?
    AND trailer_url LIKE 'https://www.youtube-nocookie.com/embed/%'`);
  for (const [id, n] of Object.entries(previewViews)) fix.run(n,id,n);
  db.exec(`
    UPDATE video_sources SET label='Blender Studio (YouTube)',quality='Auto' WHERE label='Blender Studio HD (YouTube)';
    UPDATE movies SET is_published=0,is_playable=0,age_rating=NULL,rating=NULL,best_quality=NULL WHERE provider_name='archive-org';
    UPDATE video_sources SET status='checking' WHERE provider_id IN (SELECT id FROM providers WHERE slug='archive-org');
    UPDATE movies SET is_published=0,age_rating=NULL,rating=NULL,best_quality=NULL WHERE provider_name='armenian-wiki' AND is_playable=0;
    UPDATE series SET is_published=0,age_rating=NULL,imdb_rating=NULL,best_quality=NULL WHERE provider_name='tvmaze' AND is_playable=0;
    UPDATE providers SET requires_key=1, env_key='KINO_ARCHIVE_IDS',health_status='needs_key' WHERE slug='archive-org';
    INSERT INTO settings(key,value_json) VALUES ('verified_catalog_v2','true');
  `);
}

function seedBase(db: SqliteDb) {
  const insGenre = db.prepare(
    "INSERT OR IGNORE INTO genres (slug, name_hy, name_en, name_ru) VALUES (?, ?, ?, ?)",
  );
  for (const [slug, hy, en, ru] of DEFAULT_GENRES) insGenre.run(slug, hy, en, ru);

  const insProv = db.prepare(
    `INSERT OR IGNORE INTO providers
     (name, slug, kind, base_url, enabled, requires_key, env_key, rate_limit_ms, health_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const p of DEFAULT_PROVIDERS) {
    insProv.run(p.name, p.slug, p.kind, p.base_url, p.enabled, p.requires_key, p.env_key, p.rate_limit_ms, p.health_status);
  }

  db.prepare(
    "INSERT OR IGNORE INTO settings (key, value_json) VALUES (?, ?)",
  ).run("sync_interval_hours", JSON.stringify(6));
  db.prepare(
    "INSERT OR IGNORE INTO settings (key, value_json) VALUES (?, ?)",
  ).run("auto_sync_enabled", JSON.stringify(true));

  // Run once so a deleted movie or a removed source stays deleted.
  if (db.prepare("SELECT 1 FROM settings WHERE key = 'starter_catalog_v1'").get()) return;
  const blenderProv = db.prepare("SELECT id FROM providers WHERE slug = 'blender-open'").get();
  const provId = blenderProv ? Number(blenderProv.id) : null;

  const insMovie = db.prepare(`
    INSERT OR IGNORE INTO movies
    (slug, title_hy, title_en, title_ru, original_title, description_hy, description_en,
     poster_url, backdrop_url, release_year, country, duration_min, age_rating,
     imdb_rating, rating, director, trailer_url, category, languages_json, best_quality,
     provider_name, external_id, views, is_featured, is_published, is_playable)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `);
  const insSrc = db.prepare(`
    INSERT OR IGNORE INTO video_sources
    (media_type, media_id, provider_id, label, source_type, url, language, quality, priority, status, last_checked_at)
    VALUES ('movie', ?, ?, ?, 'embed', ?, 'en', 'Auto', 1, 'active', NULL)
  `);
  const insLinkGenre = db.prepare(
    "INSERT OR IGNORE INTO movie_genres (media_type, media_id, genre_id) VALUES ('movie', ?, ?)",
  );

  for (const f of BLENDER_SEED) {
    const poster = `/assets/kino/${f.external_id}.webp`;
    const embed = `https://www.youtube-nocookie.com/embed/${f.video}?rel=0&modestbranding=1`;
    insMovie.run(
      f.slug,
      f.title_hy,
      f.title_en,
      f.title_ru,
      f.title_en,
      f.desc_hy,
      f.desc_en,
      poster,
      poster,
      f.year,
      f.country,
      f.min,
      null,
      null,
      null,
      f.director,
      null,
      f.category,
      JSON.stringify(["en"]),
      null,
      "blender-open",
      f.external_id,
      0,
      f.featured,
    );
    const row = db.prepare("SELECT id FROM movies WHERE slug = ?").get(f.slug);
    if (!row) continue;
    const movieId = Number(row.id);
    insSrc.run(movieId, provId, "Blender Studio (YouTube)", embed);
    for (const gs of f.genre) {
      const gRow = db.prepare("SELECT id FROM genres WHERE slug = ?").get(gs);
      if (gRow) insLinkGenre.run(movieId, Number(gRow.id));
    }
  }
  db.prepare("INSERT OR IGNORE INTO settings(key,value_json) VALUES ('starter_catalog_v1','true')").run();
}

export function getKinoDb(): SqliteDb {
  if (!global.__kinoDb) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(DB_PATH) as SqliteDb;
    db.exec(SCHEMA_SQL);
    global.__kinoDb = db;
  }
  if (!global.__kinoSeeded) {
    global.__kinoDb.exec("BEGIN IMMEDIATE");
    try {
      upgradePreview(global.__kinoDb);
      seedBase(global.__kinoDb);
      global.__kinoDb.exec("COMMIT");
      global.__kinoSeeded = true;
    } catch (error) {
      global.__kinoDb.exec("ROLLBACK");
      throw error;
    }
  }
  return global.__kinoDb;
}

export function refreshProviderEnvHealth(db = getKinoDb()) {
  const tmdbReady = Boolean(process.env.TMDB_API_KEY || process.env.TMDB_READ_TOKEN);
  const omdbReady = Boolean(process.env.OMDB_API_KEY);
  db.prepare("UPDATE providers SET health_status = ? WHERE slug = 'tmdb' AND health_status IN ('needs_key', 'healthy')").run(
    tmdbReady ? "healthy" : "needs_key",
  );
  db.prepare("UPDATE providers SET health_status = ? WHERE slug = 'omdb' AND health_status IN ('needs_key', 'healthy')").run(
    omdbReady ? "healthy" : "needs_key",
  );
}
