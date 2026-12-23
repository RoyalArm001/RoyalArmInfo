# KinoArm deployment

The cinema uses the same Next.js application on kinoarm.royalarm.uk (Armenian by default) and film.royalarm.uk (English by default). Use /kino locally. The two hostnames have separate browser storage and cookies.

## Persistent server

Use Node.js 22.13 or later with node:sqlite enabled, a single long-running Next.js server and a writable persistent directory. Configure server variables before startup. Run npm ci, npm run build and npm start. Use the root /admin on either cinema hostname or /kino/admin locally.

| Variable | Purpose |
| --- | --- |
| KINO_DB_PATH | Absolute SQLite filename on persistent storage. Defaults to data/kino/kinoarm.db. Retain its WAL and SHM files. |
| ROYALARM_IT_ADMIN_PASSWORD and ROYALARM_IT_SESSION_SECRET | Existing administrator login and server-side signing secret. |
| KINO_SESSION_SECRET | Independent random signing secret for cinema accounts. Falls back to the portfolio secret. Set this to retain sessions across restarts. |
| TMDB_READ_TOKEN or TMDB_API_KEY | TMDB metadata and trailers. |
| OMDB_API_KEY | OMDb metadata by IMDb ID. |
| KINO_MEDIA_HOSTS | Comma-separated, exact HTTPS hostnames approved for licensed players, HLS or MP4. Use only trusted public origins. |
| KINO_FEED_URL and optional KINO_FEED_TOKEN | HTTPS catalog endpoint supplied by an authorized partner. The token is sent as Bearer. |
| KINO_ARCHIVE_IDS | Comma-separated operator-reviewed Internet Archive identifiers. The provider also checks for CC0. Leave empty until rights are confirmed. |
| KINO_SYNC_SECRET and KINO_ORIGIN | Optional external scheduling via node scripts/kino-sync.mjs. Use a private local origin or trusted HTTPS endpoint. |

The schema and migrations run on first database access. Take a SQLite online backup before upgrades. The server checks for a due import after the cinema home or catalog is first requested, then checks once per minute. The default interval is six hours. Provider jobs, errors and player reports appear in the administrator dashboard. Metadata-only entries remain drafts until a poster and verified source are attached. A successful reachability check cannot guarantee playback in every region.

The licensed endpoint returns a JSON object with an items array (up to 250 per run). Use the ImportedItem, ImportedEpisode and VideoCandidate fields in lib/kino/providers/types.ts. Send a stable external_id, media_type, title_hy or title_en, release_year, poster_url, genre slugs and sources or episodes. A movie source includes url, source_type (embed, hls or mp4), language, label and quality. For a series each episode needs positive season_number and episode_number, title and an embed_url or video_url. Supply direct HLS URLs containing .m3u8. Direct servers need HEAD support, accurate content types and CORS for browser playback. Players and subtitle files remain hosted by the provider.

## Read-only hosting

KINO_CATALOG_ONLY=1 serves the bundled public Blender Studio catalog. This mode also applies to the read-only /bundle runtime and Vercel without persistent storage. Public pages, search, embedded playback and device-local favorites and progress work without a database. Server accounts, comments, cross-device sync, administrative changes, scheduled imports and aggregate view counts require a persistent server. No account records or credentials belong in lib/kino/open-films.json.

The open films are linked from [Blender Studio](https://studio.blender.org/films/). [TVmaze](https://www.tvmaze.com/api) and Armenian Wikipedia provide metadata. TMDB and OMDb require credentials and do not grant streaming rights. Enable other providers only with permission for the intended use.
