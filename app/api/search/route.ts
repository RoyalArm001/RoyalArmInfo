import { NextRequest } from "next/server";
import { PRODUCTS } from "../../../lib/shopData";
import { autocorrect, isKnownTerm, suggestFuzzyCorrection } from "../../ai/fixes";
import { cached, endpoint, getJSON } from "./sources";
import { MIN_TRUST, hostOf, normalize, trustOf } from "./trust";

type Kind = "web" | "ref" | "science" | "news" | "code" | "software" | "image";
type Hit = {
  title: string;
  url: string;
  host: string;
  snippet: string;
  kind: Kind;
  trust: number;
  engines: number;
  date?: string;
  thumb?: string;
  official?: boolean;
  score?: number;
};
type Panel = {
  title: string;
  description?: string;
  extract: string;
  image?: string;
  url: string;
  website?: string;
};

const enc = encodeURIComponent;

function clean(s = "", max = 300) {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&(#39|apos);/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const KIND_BOOST: Record<Kind, number> = {
  software: 10,
  web: 5,
  ref: 4,
  news: 2,
  code: 0,
  science: -5,
  image: 0,
};

function detectLang(q: string) {
  if (/[\u0531-\u058F]/.test(q)) return "hy";
  if (/[\u0400-\u04FF]/.test(q)) return /[ієїґ]/i.test(q) ? "uk" : "ru";
  if (/[\u10A0-\u10FF]/.test(q)) return "ka";
  if (/[\u0370-\u03FF]/.test(q)) return "el";
  if (/[\u0590-\u05FF]/.test(q)) return "he";
  if (/[\u0600-\u06FF]/.test(q)) return /[پچژگ]/.test(q) ? "fa" : "ar";
  if (/[\u3040-\u30FF]/.test(q)) return "ja";
  if (/[\uAC00-\uD7AF]/.test(q)) return "ko";
  if (/[\u4E00-\u9FFF]/.test(q)) return "zh";
  if (/[\u0900-\u097F]/.test(q)) return "hi";
  if (/[ğşı]/i.test(q)) return "tr";
  if (/[ąęłśżź]/i.test(q)) return "pl";
  if (/[ßäö]/i.test(q)) return "de";
  if (/[ñ¿¡]/i.test(q)) return "es";
  if (/[éèêçàù]/i.test(q)) return "fr";
  return "en";
}

const SPELL_LANG: Record<string, string> = {
  en: "en-US",
  ru: "ru-RU",
  uk: "uk-UA",
  de: "de-DE",
  fr: "fr",
  es: "es",
  pl: "pl-PL",
};

function tokens(s: string) {
  return [...new Set(s.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [])];
}

function relevance(text: string, sets: string[][]) {
  const t = text.toLowerCase();
  let best = 0;
  for (const set of sets) {
    if (!set.length) continue;
    const n = set.filter((w) => t.includes(w)).length / set.length;
    if (n > best) best = n;
  }
  return best;
}

async function spellcheck(q: string, lang: string) {
  const code = SPELL_LANG[lang];
  if (!code || q.length < 3) return null;
  return cached("sp:" + lang + q, 864e5, async () => {
    const data = await getJSON<any>(endpoint("spell"), {
      timeout: 1200,
      init: {
        method: "POST",
        body: new URLSearchParams({ text: q, language: code }),
      },
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    let out = q;
    const matches = (data.matches ?? [])
      .filter((m: any) => m.rule?.issueType === "misspelling" && m.replacements?.[0]?.value)
      .sort((a: any, b: any) => b.offset - a.offset);
    for (const m of matches)
      out = out.slice(0, m.offset) + m.replacements[0].value + out.slice(m.offset + m.length);
    return out !== q ? out : null;
  }).catch(() => null);
}

async function wikiSuggestion(q: string, lang: string) {
  const d = await getJSON<any>(
    endpoint("wiki", { l: lang }) +
      "action=query&list=search&srlimit=1&srinfo=suggestion&srprop=&srsearch=" +
      enc(q),
    { timeout: 1100 },
  ).catch(() => null);
  return (d?.query?.searchinfo?.suggestion as string | undefined) ?? null;
}

function wikiPages(q: string, lang: string, limit = 6) {
  return getJSON<any>(
    endpoint("wiki", { l: lang }) +
      "action=query&generator=search&gsrlimit=" +
      limit +
      "&gsrsearch=" +
      enc(q) +
      "&prop=extracts%7Cpageimages%7Cpageprops%7Cdescription%7Clanglinks%7Cinfo%7Cextlinks" +
      "&exintro=1&explaintext=1&exsentences=3&exlimit=max&piprop=thumbnail&pithumbsize=480" +
      "&ppprop=wikibase_item%7Cdisambiguation&lllang=en&lllimit=max&inprop=url&ellimit=max&elprotocol=https",
    { timeout: 2200 },
  ).then((d) =>
    ((d?.query?.pages ?? []) as any[])
      .filter((p) => !p.pageprops || !("disambiguation" in p.pageprops))
      .sort((a, b) => (a.index ?? 99) - (b.index ?? 99)),
  );
}

function safePath(u: string) {
  try {
    return decodeURI(new URL(u).pathname).slice(0, 120);
  } catch {
    return "";
  }
}

function stripTitle(t: string) {
  return t.replace(/\s*\(.*?\)\s*/g, "").toLowerCase();
}

// ---------------------------------------------------------------- suggest --
const PRODUCT_WORDS = Array.from(
  new Set(
    (PRODUCTS as any[])
      .flatMap((p) => String(p.title || p.name || "").split(/\s+/))
      .filter((w) => w.length >= 4 && /^[\p{L}]+$/u.test(w)),
  ),
);

async function suggest(q: string, lang: string) {
  return cached("sg:" + q, 36e5, async () => {
    const fix = autocorrect(q);
    const fuzzy = suggestFuzzyCorrection(fix, PRODUCT_WORDS);
    const base = (fuzzy ?? fix).length >= 2 ? fuzzy ?? fix : q;
    const results = await Promise.allSettled([
      getJSON<any>(endpoint("ac1", { l: lang }) + enc(base), { timeout: 1000 }).then((d) => d[1]),
      getJSON<any>(
        endpoint("wiki", { l: lang }) + "action=opensearch&limit=6&redirects=resolve&search=" + enc(base),
        { timeout: 1000 },
      ).then((d) => d[1]),
      getJSON<any>(endpoint("ac2") + enc(base), { timeout: 1000 }).then((d) => d[1]),
    ]);
    const seen = new Set<string>([q.toLowerCase()]);
    const list: string[] = [];
    if (fuzzy && fuzzy.toLowerCase() !== q.toLowerCase()) {
      seen.add(fuzzy.toLowerCase());
      list.push(fuzzy);
    }
    const ql = base.toLowerCase();
    for (const p of PRODUCTS as any[]) {
      if (list.length >= 3) break;
      const n = String(p.title || p.name || "");
      if (n && n.toLowerCase().includes(ql) && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        list.push(n);
      }
    }
    const lists = results.map((r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []));
    for (let i = 0; i < 8 && list.length < 8; i++)
      for (const l of lists) {
        const v = typeof l[i] === "string" ? clean(l[i], 120) : "";
        if (v && !seen.has(v.toLowerCase())) {
          seen.add(v.toLowerCase());
          list.push(v);
        }
      }
    let corrected: string | null = fuzzy ?? (fix !== q ? fix : null);
    if (!corrected && !list.length && q.length >= 4) corrected = await wikiSuggestion(q, lang);
    const completion = list.find((v) => v.toLowerCase().startsWith(base.toLowerCase()) && v.length > base.length) ?? null;
    return { list: list.slice(0, 8), fix: corrected, completion };
  });
}

// ----------------------------------------------------------------- search --
async function search(original: string, raw: boolean) {
  const started = Date.now();
  const lang = detectLang(original);
  const localFix = raw ? original : autocorrect(original);
  const localFuzzy = raw ? null : suggestFuzzyCorrection(localFix, PRODUCT_WORDS);
  let term = localFuzzy ?? localFix;

  // 1. Run primary encyclopedia + local correction + instant/global jobs in parallel for speed.
  const latinGuess = /^[\p{Script=Latin}\p{N}\s\p{P}]+$/u.test(term);
  const pagesP = wikiPages(term, lang).catch(() => [] as any[]);
  // Skip remote spellcheck when every word is already known (brands, names, tech terms)
  // or when local fuzzy correction already fixed the query (prevents e.g. MikroTik -> Mitotic).
  const words = term.match(/\p{L}{3,}/gu) ?? [];
  const allKnown =
    words.length > 0 && words.every((w) => isKnownTerm(w, PRODUCT_WORDS));
  const spellP =
    raw || allKnown || Boolean(localFuzzy) || localFix !== original
      ? Promise.resolve(null)
      : spellcheck(term, lang);
  const earlyInstantP = getJSON<any>(endpoint("ia") + enc(term), { timeout: 1800 }).catch(() => null);
  const earlySci1P = getJSON<any>(endpoint("sci1") + enc(term), { timeout: 2200 }).catch(() => null);
  const earlyCodeP = latinGuess
    ? getJSON<any>(endpoint("code") + enc(term), { timeout: 1800 }).catch(() => null)
    : Promise.resolve(null);

  const [spelled, initialPages] = await Promise.all([spellP, pagesP]);
  let pages = initialPages;
  if (!raw && !allKnown && !localFuzzy) {
    let next = spelled;
    if (!next && !pages.length && term.length >= 4) {
      next = await wikiSuggestion(term, lang);
    }
    if (next && next.toLowerCase() !== term.toLowerCase()) {
      term = next;
      pages = await wikiPages(term, lang).catch(() => pages);
    }
  }
  const corrected = term !== original ? term : null;
  let translated = term;
  const q0 = term.toLowerCase();
  const bridge =
    pages.find((p: any) => p.langlinks?.[0]?.title && stripTitle(p.title) === q0) ??
    pages.find((p: any) => {
      const t = stripTitle(p.title);
      return p.langlinks?.[0]?.title && (t.includes(q0) || q0.includes(t) || relevance(t, [tokens(q0)]) >= 0.5);
    });
  if (lang !== "en" && bridge) translated = bridge.langlinks[0].title.replace(/\s*\(.*?\)\s*/g, "").trim() || term;
  const latin = /^[\p{Script=Latin}\p{N}\s\p{P}]+$/u.test(translated);
  const sets = [tokens(term), tokens(translated)];

  const hits = new Map<string, Hit>();
  const images: Hit[] = [];
  let panel: Panel | null = null;

  function add(h: Omit<Hit, "host" | "trust" | "engines">, pos: number, opts: { trust?: number; loose?: boolean; boost?: number } = {}) {
    const trust = Math.max(trustOf(h.url), opts.trust ?? 0);
    if (trust < MIN_TRUST) return;
    const rel = relevance(h.title + " " + h.snippet + " " + h.url, sets);
    if (!opts.loose && rel === 0) return;
    const key = normalize(h.url);
    const prev = hits.get(key);
    const score = trust * 0.5 + rel * 30 + Math.max(0, 10 - pos * 1.3) + (h.official ? 12 : 0) + KIND_BOOST[h.kind] + (opts.boost ?? 0);
    if (prev) {
      prev.engines++;
      prev.score = Math.max(prev.score!, score) + 9;
      if (!prev.snippet && h.snippet) prev.snippet = h.snippet;
      if (!prev.thumb && h.thumb) prev.thumb = h.thumb;
      return;
    }
    hits.set(key, { ...h, host: hostOf(h.url), trust, engines: 1, score });
  }
  function addImage(h: Omit<Hit, "host" | "trust" | "engines" | "kind">, trust = 90) {
    if (!h.thumb || images.some((i) => i.thumb === h.thumb)) return;
    if (relevance(h.title + " " + h.snippet, sets) === 0) return;
    images.push({ ...h, kind: "image", host: hostOf(h.url), trust, engines: 1 });
  }

  // Integrated Software Catalog verified software catalog.
  const softTerms = tokens(term);
  const softIntent = /(ծրագ|բրաուզեր|օֆիս|antivirus|software|app|program|browser|download)/i.test(term);
  const softHits: { p: any; s: number }[] = [];
  for (const p of PRODUCTS as any[]) {
    const title = String(p.title || p.name || "");
    const hay = [
      title,
      p.titleHy,
      p.titleRu,
      p.category,
      p.developer,
      p.description,
      p.descriptionHy,
      ...(Array.isArray(p.tags) ? p.tags : []),
      ...(Array.isArray(p.seoKeywords) ? p.seoKeywords : []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const nameL = title.toLowerCase();
    let sc = 0;
    if (nameL === term.toLowerCase()) sc += 45;
    else if (nameL.includes(term.toLowerCase())) sc += 28;
    for (const w of softTerms) {
      if (nameL.includes(w)) sc += 15;
      else if (hay.includes(w)) sc += 6;
    }
    if (softIntent && sc === 0 && (p.ratingValue ?? 0) >= 4.9) sc = 4;
    if (sc >= (softIntent ? 4 : 10)) softHits.push({ p, s: sc });
  }
  softHits
    .sort((a, b) => b.s - a.s)
    .slice(0, softIntent ? 10 : 6)
    .forEach(({ p, s }, i) => {
      const title = String(p.title || p.name || "");
      add(
        {
          title: `${title}${p.version ? " " + p.version : ""} — Software Catalog`,
          url: `https://shop.royalarm.uk/${p.slug}`,
          snippet: clean(p.descriptionHy || p.description || "", 260),
          kind: "software",
          thumb: p.thumbnail || undefined,
          official: true,
        },
        i,
        { trust: 98, loose: true, boost: Math.min(s, 30) },
      );
    });

  // Encyclopedia results + knowledge panel + vetted references.
  pages.forEach((p: any, i: number) => {
    const url = p.canonicalurl || p.fullurl;
    if (!url) return;
    add({ title: p.title, url, snippet: clean(p.extract, 320), kind: "ref", thumb: p.thumbnail?.source }, i, {
      loose: true,
      boost: i === 0 ? 6 : 0,
    });
  });
  const top = bridge ?? pages[0];
  if (top) {
    const seenHosts = new Set<string>();
    for (const link of top.extlinks ?? []) {
      const u = link.url as string;
      const host = hostOf(u);
      if (seenHosts.size >= 4 || seenHosts.has(host) || trustOf(u) < 90) continue;
      seenHosts.add(host);
      add({ title: top.title + " — " + host, url: u, snippet: safePath(u), kind: "web" }, 12, { loose: true });
    }
  }
  if (
    top &&
    relevance(stripTitle(top.title), [tokens(term), tokens(translated)]) >= 0.5 &&
    relevance(term, [tokens(stripTitle(top.title))]) >= 0.5
  )
    panel = {
      title: top.title,
      description: top.description,
      extract: clean(top.extract, 700),
      image: top.thumbnail?.source,
      url: top.canonicalurl || top.fullurl,
    };

  const jobs: Promise<unknown>[] = [];
  const names: string[] = [];
  const job = (p: Promise<unknown>, name = "job" + jobs.length) => {
    names.push(name);
    jobs.push(p);
  };

  if (panel && top?.pageprops?.wikibase_item)
    job(
      getJSON<any>(endpoint("wd") + top.pageprops.wikibase_item, { timeout: 1400 }).then((d) => {
        const site = d.entities?.[top.pageprops.wikibase_item]?.claims?.P856?.[0]?.mainsnak?.datavalue?.value;
        if (site && panel) {
          panel.website = site;
          add({ title: top.title + " — պաշտոնական կայք", url: site, snippet: hostOf(site), kind: "web", official: true }, 0, {
            trust: 90,
            loose: true,
          });
        }
      }),
      "wikidata",
    );

  // English encyclopedia when the query was in another language.
  if (lang !== "en" && translated !== term)
    job(
      wikiPages(translated, "en", 3).then((list) =>
        list.forEach((p: any, i: number) =>
          add({ title: p.title, url: p.canonicalurl || p.fullurl, snippet: clean(p.extract, 320), kind: "ref", thumb: p.thumbnail?.source }, i + 2, {
            loose: true,
          }),
        ),
      ),
      "wiki-en",
    );

  // Instant answers: reuse parallel early fetch when query matches.
  const instantP = translated === term && !corrected ? earlyInstantP : getJSON<any>(endpoint("ia") + enc(translated), { timeout: 1800 });
  job(
    instantP.then((d) => {
      if (!d) return;
      if (d.AbstractURL && d.AbstractText)
        add({ title: d.Heading || translated, url: d.AbstractURL, snippet: clean(d.AbstractText), kind: "ref" }, 1, { loose: true });
      for (const r of (d.Results ?? []).slice(0, 2))
        if (r.FirstURL)
          add({ title: /^official site$/i.test(clean(r.Text)) || !r.Text ? (d.Heading || translated) + " — պաշտոնական կայք" : clean(r.Text), url: r.FirstURL, snippet: hostOf(r.FirstURL), kind: "web", official: true }, 0, {
            trust: 88,
            loose: true,
          });
      if (d.DefinitionURL && d.Definition)
        add({ title: d.Heading || translated, url: d.DefinitionURL, snippet: clean(d.Definition), kind: "ref" }, 3, { loose: true });
      if (panel && !panel.image && d.Image) panel.image = new URL(d.Image, atob("aHR0cHM6Ly9kdWNrZHVja2dvLmNvbQ==")).href;
    }),
    "instant",
  );

  // Optional full-web indexes (enabled by environment keys).
  const kA = process.env.SEARCH_KEY_A || process.env.BRAVE_SEARCH_API_KEY;
  if (kA)
    job(
      getJSON<any>(endpoint("w1") + enc(term), { headers: { "X-Subscription-Token": kA } }).then((d) =>
        (d.web?.results ?? []).forEach((r: any, i: number) =>
          add({ title: clean(r.title), url: r.url, snippet: clean(r.description), kind: "web", date: r.page_age }, i),
        ),
      ),
      "web-a",
    );
  const kB = process.env.SEARCH_KEY_B,
    xB = process.env.SEARCH_CX_B;
  if (kB && xB)
    job(
      getJSON<any>(endpoint("w2", { k: enc(kB), x: enc(xB) }) + enc(term)).then((d) =>
        (d.items ?? []).forEach((r: any, i: number) =>
          add({ title: clean(r.title), url: r.link, snippet: clean(r.snippet), kind: "web" }, i),
        ),
      ),
      "web-b",
    );
  const kC = process.env.SEARCH_KEY_C;
  if (kC)
    job(
      getJSON<any>(endpoint("w3", { k: enc(kC) }) + enc(term)).then((d) =>
        (d.response?.results ?? []).forEach((r: any, i: number) =>
          add({ title: clean(r.title), url: r.url, snippet: clean(r.desc), kind: "web" }, i),
        ),
      ),
      "web-c",
    );
  // Self-hosted metasearch hub: aggregates dozens of global engines at once.
  const hub = process.env.SEARCH_HUB_URL;
  if (hub)
    job(
      getJSON<any>(hub.replace(/\/$/, "") + "/search?format=json&language=" + lang + "&q=" + enc(term), {
        timeout: 5000,
      }).then((d) =>
        (d.results ?? []).forEach((r: any, i: number) => {
          add({ title: clean(r.title), url: r.url, snippet: clean(r.content), kind: "web", date: r.publishedDate }, i, {
            boost: Math.min(((r.engines?.length ?? 1) - 1) * 6, 24),
          });
          if (r.img_src && r.thumbnail_src && trustOf(r.url) >= MIN_TRUST)
            addImage({ title: clean(r.title), url: r.url, snippet: "", thumb: r.thumbnail_src });
        }),
      ),
      "hub",
    );

  // Science: open scholarly graph + biomedical literature (tight timeouts for speed).
  const sci1P = translated === term && !corrected ? earlySci1P : getJSON<any>(endpoint("sci1") + enc(translated), { timeout: 2200 });
  job(
    sci1P.then((d) =>
      (d?.results ?? []).forEach((r: any, i: number) => {
        const landing = r.primary_location?.landing_page_url;
        const url = r.doi || (landing && trustOf(landing) >= MIN_TRUST ? landing : null);
        if (!url || !r.display_name) return;
        add({
          title: clean(r.display_name),
          url,
          snippet: [r.primary_location?.source?.display_name, r.publication_year, r.cited_by_count ? r.cited_by_count + " ցիտում" : ""]
            .filter(Boolean)
            .join(" · "),
          kind: "science",
          date: r.publication_year ? String(r.publication_year) : undefined,
        }, i + 2, { trust: r.doi ? 88 : 0, boost: Math.min(Math.log10((r.cited_by_count ?? 0) + 1) * 3, 9) });
      }),
    ),
    "science-a",
  );
  if (latin)
    job(
      getJSON<any>(
        endpoint("sci2") +
          enc('TITLE_ABS:"' + translated.replaceAll('"', " ") + '" AND SRC:MED AND NOT PUB_TYPE:"Retracted Publication"'),
        { timeout: 2200 },
      ).then((d) =>
        (d.resultList?.result ?? [])
          .filter((r: any) => /^\d+$/.test(r.id))
          .forEach((r: any, i: number) =>
            add({
              title: clean(r.title),
              url: "https://pubmed.ncbi.nlm.nih.gov/" + r.id + "/",
              snippet: [r.journalTitle, r.pubYear, clean(r.authorString, 90)].filter(Boolean).join(" · "),
              kind: "science",
              date: r.pubYear,
            }, i + 3),
          ),
      ),
      "science-b",
    );

  // Worldwide news (65+ languages), kept only for vetted outlets.
  const newsTerms = translated.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter((w) => w.length >= 3);
  if (newsTerms.length && latin)
    job(
      cached("nw:" + newsTerms.join(" "), 6e5, () =>
        getJSON<any>(endpoint("news") + enc(newsTerms.length > 1 ? '"' + newsTerms.join(" ") + '"' : newsTerms[0]), { timeout: 2000 }),
      ).then((d) => {
        let n = 0;
        for (const a of d.articles ?? []) {
          if (n >= 8 || trustOf(a.url) < MIN_TRUST) continue;
          const s = String(a.seendate ?? "");
          const date = s.length >= 8 ? s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 8) : undefined;
          add({ title: clean(a.title), url: a.url, snippet: [a.domain, a.sourcecountry].filter(Boolean).join(" · "), kind: "news", date, thumb: a.socialimage || undefined }, n++ + 1);
        }
      }),
      "news",
    );

  // Programming answers (accepted only).
  if (latin) {
    const codeP = translated === term && !corrected && latinGuess ? earlyCodeP : getJSON<any>(endpoint("code") + enc(translated), { timeout: 1800 });
    job(
      codeP.then((d) =>
        (d?.items ?? [])
          .filter((r: any) => r.score > 0)
          .forEach((r: any, i: number) =>
            add({
              title: clean(r.title),
              url: r.link,
              snippet: [r.score + " միավոր", r.answer_count + " պատասխան", (r.tags ?? []).slice(0, 4).join(", ")].join(" · "),
              kind: "code",
            }, i + 3),
          ),
      ),
      "code",
    );
  }

  // Images: free media library + space agency archive.
  job(
    getJSON<any>(endpoint("commons") + enc(translated), { timeout: 2200 }).then((d) =>
      ((d.query?.pages ?? []) as any[])
        .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
        .forEach((p) => {
          const ii = p.imageinfo?.[0];
          if (ii?.thumburl && /\.(jpe?g|png|webp|gif|svg)$/i.test(p.title))
            addImage({ title: p.title.replace(/^File:|\.\w+$/g, ""), url: ii.descriptionurl, snippet: "", thumb: ii.thumburl }, 86);
        }),
    ),
    "img-a",
  );
  job(
    getJSON<any>(endpoint("space") + enc(translated), { timeout: 2000 }).then((d) =>
      (d.collection?.items ?? []).forEach((item: any) => {
        const m = item.data?.[0];
        if (!m?.nasa_id || !item.links?.[0]?.href) return;
        const title = clean(m.title, 120);
        if (relevance(title, sets) === 0) return;
        addImage({ title, url: "https://images.nasa.gov/details/" + enc(m.nasa_id), snippet: clean(m.description, 200), thumb: item.links[0].href }, 97);
      }),
    ),
    "img-b",
  );

  // Add direct ecosystem cards when searching for Sipan Danielyan / RoyalArm / translator.
  if (/(sipan|danielyan|սիփան|դանիելյան|сипан|даниелян|royalarm|haylingo|kinoarm)/i.test(term)) {
    const ecoCards: Omit<Hit, "host" | "trust" | "engines">[] = [
      { title: "Sipan Danielyan — Official Portfolio (royalarm.uk)", url: "https://www.royalarm.uk/", snippet: "IT Infrastructure & Network Specialist | Web Developer in Armenia.", kind: "web", official: true },
      { title: "Search — Trusted Global Search (ai.royalarm.uk)", url: "https://ai.royalarm.uk/", snippet: "Fast multilingual search across verified sources, science, news, and software.", kind: "web", official: true },
      { title: "Translator — Armenian, English & Russian", url: "https://ai.royalarm.uk/translate", snippet: "Translate text between Armenian, English, and Russian with voice playback.", kind: "web", official: true },
      { title: "Software Catalog (shop.royalarm.uk)", url: "https://shop.royalarm.uk/", snippet: "Curated software catalog with official links and guides.", kind: "software", official: true },
      { title: "KinoArm — Movies, Cartoons & Albums", url: "https://kinoarm.royalarm.uk/", snippet: "Browse cartoons, dramas, anime, age filters, and themed albums.", kind: "web", official: true },
      { title: "HayLingo — English Learning (armeng.royalarm.uk)", url: "https://armeng.royalarm.uk/", snippet: "Interactive Armenian-to-English learning platform.", kind: "web", official: true },
      { title: "IT Support & Specialists (it.royalarm.uk)", url: "https://it.royalarm.uk/", snippet: "Remote and on-site IT support and service requests.", kind: "web", official: true },
    ];
    ecoCards.forEach((c, i) => add(c, i, { trust: 99, loose: true, boost: 45 }));
  }

  // Soft overall deadline so slow upstreams never stall the search UI.
  let timedOut = false;
  const deadline = new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 2800));
  const settledOrTimeout = await Promise.race([Promise.allSettled(jobs), deadline]);
  const failed =
    settledOrTimeout === "timeout"
      ? ((timedOut = true), 1)
      : settledOrTimeout.filter((r) => r.status === "rejected").length;
  if (process.env.NODE_ENV !== "production" && Array.isArray(settledOrTimeout))
    settledOrTimeout.forEach((r, i) => r.status === "rejected" && console.warn("[search] failed:", names[i], String(r.reason)));
  const list = [...hits.values()].sort((a, b) => b.score! - a.score!).slice(0, 48);
  return {
    q: original,
    term,
    corrected,
    translated: translated !== term ? translated : null,
    lang,
    hits: list.map(({ score, ...h }) => h),
    images: images.slice(0, 18),
    panel,
    partial: failed > 0 || timedOut,
    checked: jobs.length + 1,
    took: Date.now() - started,
  };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = params.get("q")?.replace(/\s+/g, " ").trim();
  if (!q || q.length > 200) return Response.json({ error: "Invalid query" }, { status: 400 });
  const lang = detectLang(q);

  if (params.has("suggest")) {
    const data = await suggest(q, lang).catch(() => ({ list: [] as string[], fix: null }));
    const body = params.get("fmt") === "os" ? [q, data.list] : data;
    return Response.json(body, {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  const raw = params.get("raw") === "1";
  try {
    const data = await cached("s:" + (raw ? 1 : 0) + q, 6e5, () => search(q, raw));
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=120, s-maxage=600, stale-while-revalidate=3600" },
    });
  } catch {
    return Response.json({ error: "Search unavailable" }, { status: 503 });
  }
}
