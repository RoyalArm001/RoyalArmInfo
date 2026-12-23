import { cleanText, fetchJsonSafe, type CatalogProvider, type ImportedItem } from "./types";

type WikiPage = {
  pageid: number;
  title: string;
  extract?: string;
  thumbnail?: { source?: string };
  canonicalurl?: string;
};

export const armenianWikiProvider: CatalogProvider = {
  slug: "armenian-wiki",
  name: "Armenian Cinema Heritage (Wikipedia)",
  requiresKey: false,
  isConfigured: () => true,
  async discover(): Promise<ImportedItem[]> {
    const url =
      "https://hy.wikipedia.org/w/api.php?format=json&formatversion=2&action=query&generator=search&gsrlimit=18&gsrsearch=" +
      encodeURIComponent('incategory:"Հայկական ֆիլմեր"') +
      "&prop=extracts%7Cpageimages%7Cinfo&exintro=1&explaintext=1&exsentences=3&piprop=thumbnail&pithumbsize=600&inprop=url";

    const data = await fetchJsonSafe<{ query?: { pages?: WikiPage[] } }>(url, 9000);
    const pages = Array.isArray(data?.query?.pages) ? data.query!.pages! : [];

    return pages
      .filter(
        (p) =>
          p?.pageid &&
          p?.title &&
          !/\d{4}-\d{4}|թթ\.|կատեգորիա|ցանկ|^Հայֆիլմ$/i.test(p.title),
      )
      .slice(0, 14)
      .map((p) => {
        const cleanTitle = cleanText(p.title.replace(/\s*\(.*?\)\s*/g, ""), 120);
        const yearMatch = p.extract?.match(/\b(19\d\d|20[0-2]\d)\b/)?.[0];
        const year = yearMatch ? Number(yearMatch) : null;
        return {
          media_type: "movie",
          external_id: `wk-hy-${p.pageid}`,
          provider_slug: "armenian-wiki",
          title_hy: cleanTitle,
          title_en: cleanTitle,
          original_title: cleanTitle,
          description_hy: cleanText(p.extract || "", 700),
          description_en: cleanText(p.extract || "", 700),
          poster_url: p.thumbnail?.source || null,
          backdrop_url: p.thumbnail?.source || null,
          release_year: year,
          country: "Armenia",
          category: "armenian",
          languages: ["hy"],
          genres: ["classic", "drama"],
          // Metadata catalog only — playable once an authorized player URL is attached in Admin.
          sources: [],
        };
      });
  },
};
