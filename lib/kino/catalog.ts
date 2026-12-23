import "server-only";
import { cached, endpoint, getJSON } from "../../app/api/search/sources";
import { detectTextLang, translateText } from "../translate";

export type KinoTab = "popular" | "armenian" | "movies" | "series" | "free";

export type KinoItem = {
  id: string;
  title: string;
  year?: number | string;
  kind: "movie" | "series";
  genre?: string;
  cast?: string;
  summary: string;
  poster?: string;
  url: string;
  freeWatch?: boolean;
};

// Minimal in-memory discovery without database bloat.
// When the MySQL storage server is connected later, plug its query adapter here.
function clean(s = "", max = 220) {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const ADULT_FILTER = /\b(porn|xxx|sex|erotic|bikini|nude|playboy)\b/i;

function slugFirstChar(q: string) {
  const c = q.toLowerCase().replace(/[^a-z0-9]/g, "")[0];
  return c || "_";
}

function imdbQueryUrl(q: string) {
  const slug = encodeURIComponent(q.toLowerCase().trim().replace(/\s+/g, "_").slice(0, 60));
  return endpoint("imdb", { c: slugFirstChar(q), q: slug });
}

async function fetchImdbSuggest(query: string): Promise<KinoItem[]> {
  const data = await getJSON<any>(imdbQueryUrl(query), { timeout: 3500 }).catch(() => null);
  const rows = Array.isArray(data?.d) ? data.d : [];
  const out: KinoItem[] = [];
  for (const r of rows) {
    if (!r?.id || !r?.l || !String(r.id).startsWith("tt")) continue;
    if (r.qid !== "movie" && r.qid !== "tvSeries" && r.qid !== "tvMiniSeries") continue;
    if (ADULT_FILTER.test(r.l)) continue;
    const rawPoster = typeof r.i?.imageUrl === "string" ? r.i.imageUrl : "";
    const poster = rawPoster ? rawPoster.replace(/\._V1_.*\./, "._V1_SX480.") : undefined;
    out.push({
      id: r.id,
      title: clean(r.l, 100),
      year: r.y,
      kind: r.qid === "movie" ? "movie" : "series",
      cast: r.s ? clean(r.s, 90) : undefined,
      summary: "",
      poster,
      url: `https://www.imdb.com/title/${r.id}/`,
    });
  }
  return out.slice(0, 12);
}

async function fetchTvMazeSearch(query: string): Promise<KinoItem[]> {
  const rows = await getJSON<any[]>(endpoint("tvmaze") + encodeURIComponent(query), { timeout: 3500 }).catch(() => []);
  if (!Array.isArray(rows)) return [];
  return rows
    .slice(0, 8)
    .filter((row) => row?.show?.name && !ADULT_FILTER.test(row.show.name))
    .map((row) => {
      const sh = row.show;
      return {
        id: "tv-" + sh.id,
        title: clean(sh.name, 100),
        year: sh.premiered ? sh.premiered.slice(0, 4) : undefined,
        kind: "series" as const,
        genre: Array.isArray(sh.genres) ? sh.genres.slice(0, 2).join(" · ") : undefined,
        summary: clean(sh.summary || "", 210),
        poster: sh.image?.medium || sh.image?.original || undefined,
        url: sh.officialSite || sh.url || "https://www.tvmaze.com",
      };
    });
}

async function fetchArchiveFree(query: string): Promise<KinoItem[]> {
  const q = query
    ? `mediatype:movies AND (${query.replace(/[()":]/g, " ")}) AND -collection:adult_films`
    : "mediatype:movies AND collection:(feature_films OR sci_fi_horror) AND -collection:adult_films";
  const data = await getJSON<any>(
    endpoint("archive") + encodeURIComponent(q) + "&sort[]=downloads+desc",
    { timeout: 4000 },
  ).catch(() => null);
  const docs = Array.isArray(data?.response?.docs) ? data.response.docs : [];
  return docs
    .filter((d: any) => d?.identifier && d?.title && !ADULT_FILTER.test(String(d.title)))
    .slice(0, 10)
    .map((d: any) => ({
      id: "ar-" + d.identifier,
      title: clean(String(d.title), 100),
      year: d.year,
      kind: "movie" as const,
      summary: clean(Array.isArray(d.description) ? d.description[0] : String(d.description || ""), 210),
      poster: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
      url: `https://archive.org/details/${encodeURIComponent(d.identifier)}`,
      freeWatch: true,
    }));
}

async function fetchWikiFilms(query: string, lang: "hy" | "en", armenianCatalog = false): Promise<KinoItem[]> {
  const base = endpoint("wiki", { l: lang });
  const url = armenianCatalog
    ? base +
      "action=query&generator=search&gsrlimit=18&gsrsearch=" +
      encodeURIComponent('incategory:"Հայկական ֆիլմեր"') +
      "&prop=extracts%7Cpageimages%7Cinfo&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=480&inprop=url"
    : base +
      "action=query&generator=search&gsrlimit=8&gsrsearch=" +
      encodeURIComponent(lang === "hy" ? `${query} ֆիլմ` : `${query} film`) +
      "&prop=extracts%7Cpageimages%7Cinfo&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=480&inprop=url";

  const data = await getJSON<any>(url, { timeout: 3800 }).catch(() => null);
  const pages = Array.isArray(data?.query?.pages) ? data.query.pages : [];
  return pages
    .filter(
      (p: any) =>
        p?.title &&
        !/\d{4}-\d{4}|թթ\.|կատեգորիա|ցանկ|disambiguation|^Հայֆիլմ$|^List of /i.test(p.title) &&
        (armenianCatalog || /ֆիլմ|film|movie|cinema|series/i.test((p.extract || "") + " " + p.title)),
    )
    .slice(0, 12)
    .map((p: any) => ({
      id: `wk-${lang}-${p.pageid}`,
      title: clean(p.title.replace(/\s*\(.*?\)\s*/g, ""), 100),
      year: p.extract?.match(/\b(19\d\d|20[0-2]\d)\b/)?.[0],
      kind: /սերիալ|series/i.test(p.extract || "") ? ("series" as const) : ("movie" as const),
      summary: clean(p.extract || "", 210),
      poster: p.thumbnail?.source,
      url: p.canonicalurl || p.fullurl,
    }));
}

async function fetchPopularFeed(): Promise<KinoItem[]> {
  const seeds = ["dune", "interstellar", "oppenheimer", "inception", "gladiator", "spirited away", "coco", "parasite"];
  const [imLists, tvRows] = await Promise.all([
    Promise.all(seeds.map((s) => fetchImdbSuggest(s).then((arr) =>
      arr.filter((film) => film.kind === "movie" && film.title.toLowerCase() === s).slice(0, 1)
    ))),
    getJSON<any[]>(endpoint("tvmazePop"), { timeout: 3500 }).catch(() => []),
  ]);
  const out: KinoItem[] = [];
  for (const grp of imLists) out.push(...grp);
  if (Array.isArray(tvRows)) {
    for (const sh of tvRows.slice(0, 8)) {
      if (!sh?.name || ADULT_FILTER.test(sh.name)) continue;
      out.push({
        id: "tv-" + sh.id,
        title: clean(sh.name, 100),
        year: sh.premiered ? sh.premiered.slice(0, 4) : undefined,
        kind: "series",
        genre: Array.isArray(sh.genres) ? sh.genres.slice(0, 2).join(" · ") : undefined,
        summary: clean(sh.summary || "", 200),
        poster: sh.image?.medium,
        url: sh.officialSite || sh.url || "https://www.tvmaze.com",
      });
    }
  }
  return out;
}

async function localizeItems(items: KinoItem[], lang: "hy" | "en"): Promise<KinoItem[]> {
  const target = lang === "hy" ? "hy" : "en";
  return Promise.all(
    items.slice(0, 18).map(async (item) => {
      const next = { ...item };
      if (next.summary && detectTextLang(next.summary) !== target) {
        const res = await translateText({ text: next.summary, target }).catch(() => null);
        if (res?.translated) next.summary = res.translated;
      }
      if (next.genre && lang === "hy" && detectTextLang(next.genre) !== "hy") {
        const res = await translateText({ text: next.genre, source: "en", target: "hy" }).catch(() => null);
        if (res?.translated) next.genre = res.translated;
      }
      return next;
    }),
  );
}

export async function discoverMovies(opts: {
  q?: string;
  tab?: KinoTab;
  lang?: "hy" | "en";
}): Promise<KinoItem[]> {
  const q = (opts.q ?? "").trim().slice(0, 120);
  const tab: KinoTab = opts.tab ?? "popular";
  const lang: "hy" | "en" = opts.lang === "en" ? "en" : "hy";

  return cached(`kino:${tab}:${lang}:${q}`, 6e5, async () => {
    let raw: KinoItem[] = [];

    if (!q) {
      if (tab === "armenian") raw = await fetchWikiFilms("", "hy", true);
      else if (tab === "free") raw = await fetchArchiveFree("");
      else if (tab === "series") {
        const pop = await fetchPopularFeed();
        raw = pop.filter((i) => i.kind === "series");
      } else if (tab === "movies") {
        const [pop, ar] = await Promise.all([fetchPopularFeed(), fetchArchiveFree("")]);
        raw = [...pop.filter((i) => i.kind === "movie"), ...ar];
      } else {
        raw = await fetchPopularFeed();
      }
    } else {
      let enQuery = q;
      if (detectTextLang(q) !== "en") {
        const tr = await translateText({ text: q, target: "en" }).catch(() => null);
        if (tr?.translated) enQuery = tr.translated;
      }

      if (tab === "armenian") {
        raw = await fetchWikiFilms(q, "hy", false);
      } else if (tab === "free") {
        raw = await fetchArchiveFree(enQuery);
      } else if (tab === "series") {
        const [im, tv] = await Promise.all([fetchImdbSuggest(enQuery), fetchTvMazeSearch(enQuery)]);
        raw = [...im.filter((x) => x.kind === "series"), ...tv];
      } else {
        const [im, wk, tv, ar] = await Promise.all([
          fetchImdbSuggest(enQuery),
          fetchWikiFilms(q, lang, false),
          fetchTvMazeSearch(enQuery),
          fetchArchiveFree(enQuery),
        ]);
        raw = tab === "movies" ? [...im, ...wk, ...ar].filter((x) => x.kind === "movie") : [...im, ...wk, ...tv, ...ar];
      }
    }

    const seen = new Set<string>();
    const deduped = raw.filter((item) => {
      const k = item.title.toLowerCase().replace(/[^a-z0-9\u0531-\u058F]/gi, "");
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    return localizeItems(deduped, lang);
  });
}
