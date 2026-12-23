import { DatabaseSync } from "node:sqlite";
import path from "node:path";

// Standalone CLI/cron runner: node scripts/kino-sync.mjs
// Calls the local running server's sync endpoint or inspects DB stats directly.
const dbPath = process.env.KINO_DB_PATH || path.join(process.cwd(), "data", "kino", "kinoarm.db");
const origin = process.env.KINO_ORIGIN || "http://127.0.0.1:3000";

async function main() {
  const secret = process.env.KINO_SYNC_SECRET || "";
  if (secret) {
    const res = await fetch(`${origin}/api/kino/admin/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-kino-sync-secret": secret },
      body: JSON.stringify({ action: "sync" }),
    });
    console.log("SYNC_HTTP", res.status, await res.text());
    return;
  }

  const db = new DatabaseSync(dbPath);
  const movies = db.prepare("SELECT COUNT(*) AS c FROM movies").get();
  const series = db.prepare("SELECT COUNT(*) AS c FROM series").get();
  const sources = db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status = 'active'").get();
  console.log("KINO_DB_STATUS", { dbPath, movies: movies?.c, series: series?.c, activeSources: sources?.c });
  console.log("Tip: Set KINO_SYNC_SECRET and trigger POST /api/kino/admin/import from cron or use /admin UI.");
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
