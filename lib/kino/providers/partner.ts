import { cleanText, fetchJsonSafe, isSafeEmbedUrl, isSafeHttpsUrl, type CatalogProvider, type ImportedItem } from "./types";

export const partnerProvider: CatalogProvider = {
  slug: "partner", name: "Licensed catalog", requiresKey: true, envKey: "KINO_FEED_URL",
  isConfigured: () => !!process.env.KINO_FEED_URL,
  async discover() {
    const url = process.env.KINO_FEED_URL;
    if (!isSafeHttpsUrl(url) || url.startsWith("/")) throw Error("HTTPS feed URL required");
    const token = process.env.KINO_FEED_TOKEN;
    const data = await fetchJsonSafe<{items: ImportedItem[]}>(url, 12000, token ? {Authorization:"Bearer "+token} : {});
    if (!Array.isArray(data.items)) throw Error("Expected feed.items array");
    const result: ImportedItem[] = [];
    for (const row of data.items.slice(0,250)) {
      if (!row || !row.external_id || !(row.title_hy || row.title_en)) continue;
      const item: ImportedItem = {
        provider_slug: "partner", external_id: cleanText(row.external_id,120),
        media_type: row.media_type === "series" ? "series" : "movie",
        title_hy: cleanText(row.title_hy || row.title_en,160),
        title_en: cleanText(row.title_en || row.title_hy,160),
        title_ru: cleanText(row.title_ru,160) || null,
        description_hy: cleanText(row.description_hy,2500), description_en: cleanText(row.description_en,2500),
        country: cleanText(row.country,90), director: cleanText(row.director,160),
        release_year: Number(row.release_year) || null, duration_min: Number(row.duration_min) || null,
        tmdb_id: Number(row.tmdb_id) || null, imdb_id: /^tt\d+$/.test(row.imdb_id || "") ? row.imdb_id : null,
        poster_url: row.poster_url, backdrop_url: row.backdrop_url,
        trailer_url: row.trailer_url && isSafeEmbedUrl(row.trailer_url) ? row.trailer_url : null,
        category: ["anime","cartoon","armenian"].includes(String(row.category)) ? row.category : "movie",
        actors: Array.isArray(row.actors) ? row.actors.map(x=>cleanText(x,120)) : [],
        genres: Array.isArray(row.genres) ? row.genres.map(x=>cleanText(x,40)) : [],
        sources: Array.isArray(row.sources) ? row.sources.filter(x=>x && ["embed","mp4","hls"].includes(x.source_type)).map(src=>({
          source_type:src.source_type, url:src.url, label:cleanText(src.label,60) || "Player",
          language:src.language === "hy" || src.language === "ru" ? src.language : "en", quality:cleanText(src.quality,20) || "Auto",
        })) : [],
        episodes: Array.isArray(row.episodes) ? row.episodes : [],
      };
      item.languages = [...new Set([...(item.sources || []),...(item.episodes || [])].map(x=>x.language || "en"))];
      result.push(item);
    }
    return result;
  },
};
