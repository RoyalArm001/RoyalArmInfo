import type { MetadataRoute } from "next";
import { KINO_COLLECTIONS } from "../../lib/kino/collections";
import { getAllSitemapEntries, listGenres } from "../../lib/kino/queries";

export const dynamic = "force-dynamic";

import { catalogOnly, getKinoDb } from "../../lib/kino/db";
import { getKinoContext } from "../../lib/kino/server-context";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin: ORIGIN } = await getKinoContext();
  const staticRoutes = [
    "",
    "/movies",
    "/series",
    "/cartoons",
    "/collections",
    "/anime",
    "/armenian",
    "/genres",
    "/trending",
    "/latest",
    "/top",
    "/search",
  ].map((p) => ({
    url: `${ORIGIN}${p || "/"}`,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.8,
  }));

  const collections = KINO_COLLECTIONS.map((c) => ({
    url: `${ORIGIN}/collections/${encodeURIComponent(c.slug)}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const media = getAllSitemapEntries().map((e) => ({
    url: `${ORIGIN}/${e.type}/${encodeURIComponent(e.slug)}`,
    lastModified: new Date(e.updatedAt.replace(" ", "T") + "Z"),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const genres = listGenres()
    .filter((g) => (g.count || 0) > 0)
    .map((g) => ({
      url: `${ORIGIN}/genre/${encodeURIComponent(g.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

  const episodes = catalogOnly ? [] : getKinoDb().prepare(`SELECT s.slug,e.season_number,e.episode_number FROM episodes e
    JOIN series s ON s.id=e.series_id WHERE s.is_published=1 AND (e.embed_url IS NOT NULL OR e.video_url IS NOT NULL)`)
    .all().map(row => ({url:ORIGIN+"/series/"+encodeURIComponent(String(row.slug))+"/season/"+row.season_number+"/episode/"+row.episode_number}));
  return [...staticRoutes, ...collections, ...media, ...genres, ...episodes];
}
