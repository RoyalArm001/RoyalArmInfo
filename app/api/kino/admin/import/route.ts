import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { isKinoAdmin } from "../../../../../lib/kino/auth";
import { importByImdbId, importByTmdbId, runAutoSync, runCatalogHygiene, runHealthCheck } from "../../../../../lib/kino/importer";

function hasCronSecret(req: NextRequest): boolean {
  const configured = process.env.KINO_SYNC_SECRET;
  const given = req.headers.get("x-kino-sync-secret");
  if (!configured || !given) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!isKinoAdmin(req) && !hasCronSecret(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const b = await req.json().catch(() => ({}));
  const action = String(b?.action || "sync");

  if (action === "bulk") {
    const ids = [...new Set<string>(String(b.ids || "").split(/[\s,;]+/).filter(Boolean))];
    if (!ids.length || ids.length > 25 || ids.some(id => !/^(tt)?[0-9]{1,12}$/.test(id))) {
      return Response.json({error:"Մուտքագրեք մինչև 25 TMDB կամ IMDb համար։"}, {status:400});
    }
    const results = [];
    for (const id of ids) {
      results.push(id.startsWith("tt") ? await importByImdbId(id) : await importByTmdbId(Number(id)));
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    return Response.json({ok: results.every(x=>x.ok), results, error: results.find(x=>!x.ok)?.error});
  }
  if (action === "tmdb") {
    const id = Number(b?.tmdb_id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid tmdb_id" }, { status: 400 });
    const res = await importByTmdbId(id, b?.media_type === "series" ? "series" : "movie");
    return Response.json(res, { status: res.ok ? 200 : 400 });
  }
  if (action === "imdb") {
    const imdb = String(b?.imdb_id || "").trim();
    if (!/^tt\d+$/.test(imdb)) return Response.json({ error: "Invalid imdb_id (e.g. tt0816692)" }, { status: 400 });
    const res = await importByImdbId(imdb);
    return Response.json(res, { status: res.ok ? 200 : 400 });
  }
  if (action === "health") {
    const res = await runHealthCheck(40);
    return Response.json({ ok: true, ...res });
  }
  if (action === "hygiene") {
    const res = runCatalogHygiene();
    return Response.json(res);
  }
  const res = await runAutoSync(b?.provider_slug ? String(b.provider_slug) : undefined);
  return Response.json(res);
}
