import { DatabaseSync } from "node:sqlite";
import path from "node:path";

// Standalone CLI/cron runner:
//   node scripts/kino-sync.mjs --mode=discovery|refresh|hygiene|all
const dbPath = process.env.KINO_DB_PATH || path.join(process.cwd(), "data", "kino", "kinoarm.db");
const origin = process.env.KINO_ORIGIN || "http://127.0.0.1:3000";
const modeArg = process.argv.find((a) => a.startsWith("--mode="))?.split("=")[1] || "all";

async function callAction(secret, action) {
  const res = await fetch(`${origin}/api/kino/admin/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-kino-sync-secret": secret },
    body: JSON.stringify({ action }),
  });
  console.log(`ACTION_${action.toUpperCase()}_HTTP`, res.status, await res.text());
}

async function main() {
  const secret = process.env.KINO_SYNC_SECRET || "";
  if (secret) {
    if (modeArg === "discovery" || modeArg === "all") await callAction(secret, "sync");
    if (modeArg === "refresh" || modeArg === "all") await callAction(secret, "health");
    if (modeArg === "hygiene" || modeArg === "all") await callAction(secret, "hygiene");
    return;
  }

  const db = new DatabaseSync(dbPath);
  const movies = db.prepare("SELECT COUNT(*) AS c FROM movies").get();
  const series = db.prepare("SELECT COUNT(*) AS c FROM series").get();
  const sources = db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status = 'active'").get();
  const broken = db.prepare("SELECT COUNT(*) AS c FROM video_sources WHERE status = 'broken'").get();
  console.log("KINO_DB_STATUS", {
    dbPath,
    mode: modeArg,
    movies: movies?.c,
    series: series?.c,
    activeSources: sources?.c,
    brokenSources: broken?.c,
  });
  console.log("Tip: Set KINO_SYNC_SECRET to trigger scheduled discovery (6h), refresh (24h), and hygiene (7d).");
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
