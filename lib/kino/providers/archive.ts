import { cleanText, fetchJsonSafe, type CatalogProvider, type ImportedItem } from "./types";

const ADULT_RE = /\b(porn|xxx|sex|erotic|nude|bikini|playboy|hentai|adult)\b/i;

type ArchiveDoc = {
  identifier?: string;
  title?: string | string[];
  description?: string | string[];
  year?: number | string;
  licenseurl?: string;
  subject?: string | string[];
  creator?: string | string[];
  language?: string | string[];
  runtime?: string;
};

function parseMinutes(rt?: string): number | null {
  if (!rt) return null;
  const parts = String(rt).split(":").map(Number);
  if (parts.some(Number.isNaN)) return null;
  if (parts.length === 3) return parts[0] * 60 + parts[1];
  if (parts.length === 2) return parts[0];
  return parts[0] > 0 && parts[0] < 400 ? parts[0] : null;
}

async function queryArchive(q: string, category: "movie" | "cartoon", limit = 16): Promise<ImportedItem[]> {
  const fields = ["identifier", "title", "description", "year", "licenseurl", "subject", "creator", "language", "runtime"]
    .map((f) => `fl[]=${f}`)
    .join("&");
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q + ' AND (licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/zero/1.0/")')}&${fields}&sort[]=downloads+desc&rows=${limit}&output=json`;
  const data = await fetchJsonSafe<{ response?: { docs?: ArchiveDoc[] } }>(url, 10000);
  const docs = Array.isArray(data?.response?.docs) ? data.response!.docs! : [];
  const items: ImportedItem[] = [];

  for (const d of docs) {
    const id = d.identifier ? String(d.identifier).trim() : "";
    if (!/^[\w.-]+$/.test(id) || !/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/.test(d.licenseurl || "")) continue;
    // Uploaders can assign CC0 to works they do not own. Require operator review as well.
    const approved = (process.env.KINO_ARCHIVE_IDS || "").split(",").map(x => x.trim());
    if (!approved.includes(id)) continue;
    const titleRaw = Array.isArray(d.title) ? d.title[0] : d.title;
    const title = cleanText(titleRaw, 120);
    if (!id || !title || title.length < 2 || ADULT_RE.test(title)) continue;
    const descRaw = Array.isArray(d.description) ? d.description[0] : d.description;
    const subjRaw = Array.isArray(d.subject) ? d.subject.join(" ") : String(d.subject || "");
    if (ADULT_RE.test(subjRaw) || ADULT_RE.test(String(descRaw || ""))) continue;

    const yearNum = Number(String(d.year || "").match(/\b(19\d\d|20[0-2]\d)\b/)?.[0] || "");
    const year = Number.isFinite(yearNum) && yearNum >= 1900 && yearNum <= 2030 ? yearNum : null;
    const creator = Array.isArray(d.creator) ? d.creator[0] : d.creator;
    const langRaw = Array.isArray(d.language) ? d.language[0] : String(d.language || "");
    const isRu = /rus/i.test(langRaw);
    const isHy = /arm|hye/i.test(langRaw);
    if (!isHy && !isRu && !/^(en|eng|english)$/i.test(langRaw)) continue;
    const lang: "hy" | "ru" | "en" = isHy ? "hy" : isRu ? "ru" : "en";

    const genres: string[] = category === "cartoon" ? ["animation", "comedy", "classic"] : ["classic"];
    if (/sci.?fi|space|robot|alien/i.test(subjRaw + " " + title)) genres.push("sci-fi");
    if (/horror|monster|dracula|zombie|night of the living/i.test(subjRaw + " " + title)) genres.push("horror");
    if (/comedy|chaplin|keaton/i.test(subjRaw + " " + title)) genres.push("comedy");
    if (/drama/i.test(subjRaw)) genres.push("drama");
    if (/adventure/i.test(subjRaw)) genres.push("adventure");

    items.push({
      media_type: "movie",
      external_id: id,
      provider_slug: "archive-org",
      title_hy: title,
      title_en: title,
      title_ru: isRu ? title : null,
      original_title: title,
      description_hy: cleanText(descRaw || "Հասարակական սեփականություն (Internet Archive)՝ ազատ և օրինական դիտման համար։", 650),
      description_en: cleanText(descRaw || "Public-domain film hosted on the Internet Archive for free streaming.", 650),
      poster_url: `https://archive.org/services/img/${encodeURIComponent(id)}`,
      backdrop_url: `https://archive.org/services/img/${encodeURIComponent(id)}`,
      release_year: year,
      duration_min: parseMinutes(d.runtime),
      director: creator ? cleanText(creator, 80) : null,
      imdb_rating: null,
      category,
      languages: [lang],
      genres: [...new Set(genres)],
      sources: [
        {
          label: "Internet Archive · CC0",
          source_type: "embed",
          url: `https://archive.org/embed/${encodeURIComponent(id)}`,
          language: lang,
          quality: "Auto",
          priority: 5,
        },
      ],
    });
  }
  return items;
}

export const archiveProvider: CatalogProvider = {
  slug: "archive-org",
  name: "Internet Archive (Public Domain & CC)",
  requiresKey: true,
  envKey: "KINO_ARCHIVE_IDS",
  isConfigured: () => Boolean(process.env.KINO_ARCHIVE_IDS),
  async discover(): Promise<ImportedItem[]> {
    const [features, cartoons] = await Promise.all([
      queryArchive(
        "mediatype:movies AND collection:(feature_films OR sci_fi_horror) AND format:MPEG4 AND -collection:adult_films",
        "movie",
        18,
      ),
      queryArchive(
        "mediatype:movies AND collection:(animationandcartoons OR classic_cartoons) AND format:MPEG4 AND -collection:adult_films",
        "cartoon",
        10,
      ),
    ]);
    return [...features, ...cartoons];
  },
};
