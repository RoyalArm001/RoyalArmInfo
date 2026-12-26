import { cleanText, fetchJsonSafe, type CatalogProvider, type ImportedItem } from "./types";

type SparqlBinding = Record<string, { value?: string }>;

const SPARQL_QUERY = `
SELECT DISTINCT ?item ?itemLabel ?desc ?pubDate ?imdb ?countryLabel ?genreLabel WHERE {
  {
    ?item wdt:P31 wd:Q11424; wdt:P495 wd:Q399.
  } UNION {
    ?item wdt:P31 wd:Q202866; wdt:P577 ?pubDate.
    FILTER(?pubDate >= "2020-01-01T00:00:00Z"^^xsd:dateTime)
  } UNION {
    ?item wdt:P31 wd:Q93204; wdt:P577 ?pubDate.
    FILTER(?pubDate >= "2022-01-01T00:00:00Z"^^xsd:dateTime)
  }
  OPTIONAL { ?item wdt:P577 ?pubDate. }
  OPTIONAL { ?item wdt:P345 ?imdb. }
  OPTIONAL { ?item wdt:P495 ?country. }
  OPTIONAL { ?item wdt:P136 ?genre. }
  OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en"). }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "hy,en,ru". }
}
LIMIT 24
`;

export const wikidataProvider: CatalogProvider = {
  slug: "wikidata",
  name: "Wikidata Film Metadata (CC0)",
  requiresKey: false,
  isConfigured: () => true,
  async discover(): Promise<ImportedItem[]> {
    const url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(SPARQL_QUERY);
    const data = await fetchJsonSafe<{ results?: { bindings?: SparqlBinding[] } }>(url, 9000);
    const rows = Array.isArray(data?.results?.bindings) ? data!.results!.bindings! : [];

    const seen = new Set<string>();
    const items: ImportedItem[] = [];
    for (const r of rows) {
      const uri = r.item?.value || "";
      const qid = uri.match(/Q\d+$/)?.[0];
      if (!qid || seen.has(qid)) continue;
      seen.add(qid);

      const title = cleanText(r.itemLabel?.value || "", 120);
      if (!title || /^Q\d+$/.test(title)) continue;
      const year = Number(r.pubDate?.value?.slice(0, 4)) || null;
      const country = cleanText(r.countryLabel?.value || "", 80) || null;
      const genreText = (r.genreLabel?.value || "").toLowerCase();
      const isCartoon = /animat|cartoon|մուլտ/.test(genreText);
      const isDoc = /documentary|վավերագր/.test(genreText);
      const isHy = /armenia|հայաստան/i.test(country || "");
      const genres: string[] = [];
      if (isCartoon) genres.push("animation", "family");
      if (isDoc) genres.push("documentary");
      if (!genres.length) genres.push("drama");

      items.push({
        media_type: "movie",
        external_id: `wd-${qid}`,
        provider_slug: "wikidata",
        title_hy: title,
        title_en: title,
        original_title: title,
        description_hy: cleanText(r.desc?.value || "", 600),
        description_en: cleanText(r.desc?.value || "", 600),
        release_year: year && year >= 1900 && year <= 2030 ? year : null,
        country,
        imdb_id: r.imdb?.value && /^tt\d+$/.test(r.imdb.value) ? r.imdb.value : null,
        category: isHy ? "armenian" : isCartoon ? "cartoon" : isDoc ? "documentary" : "movie",
        languages: isHy ? ["hy"] : ["en"],
        genres,
        // Metadata discovery only — never attaches unauthorized playback links.
        sources: [],
      });
    }
    return items.slice(0, 20);
  },
};
