import { NextRequest } from "next/server";
import openFilms from "../../../lib/kino/open-films.json";
import { getAiProvidersStatus } from "../../../lib/search/ai";
import {
  cachedTiered,
  recordProviderCall,
  recordSearchLatency,
  recordSuggestLatency,
} from "../../../lib/search/cache";
import { freshnessBoost, parseQuery, type ParsedQuery } from "../../../lib/search/intent";
import { isAllowedOrigin } from "../../../lib/security";
import { PRODUCTS } from "../../../lib/shopData";
import { autocorrect, isKnownTerm, suggestFuzzyCorrection } from "../../ai/fixes";
import { endpoint, getJSON } from "./sources";
import { MIN_TRUST, hostOf, normalize, trustOf } from "./trust";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Kind =
  | "web"
  | "ref"
  | "science"
  | "news"
  | "code"
  | "software"
  | "image"
  | "video"
  | "map"
  | "shopping"
  | "movie";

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

type WeatherCard = {
  city: string;
  temp: number;
  feels: number | null;
  wind: number | null;
  humidity: number | null;
  scene: string;
  day: boolean;
  min: number | null;
  max: number | null;
};

const enc = encodeURIComponent;

function clean(s = "", max = 300) {
  return String(s)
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
  software: 11,
  movie: 10,
  web: 6,
  ref: 5,
  map: 6,
  shopping: 4,
  video: 4,
  news: 3,
  code: 2,
  science: -2,
  image: 0,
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

function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin");
  if (origin && isAllowedOrigin(origin)) {
    return { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
  }
  return {};
}

async function tracked<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  try {
    const val = await fn();
    recordProviderCall(name, Date.now() - t0, "ok");
    return val;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordProviderCall(name, Date.now() - t0, /timeout|abort/i.test(msg) ? "timeout" : "err");
    throw err;
  }
}

function wikiPages(q: string, lang: string, limit = 6) {
  return tracked(`wiki-${lang}`, () =>
    getJSON<any>(
      endpoint("wiki", { l: lang }) +
        "action=query&generator=search&gsrlimit=" +
        limit +
        "&gsrsearch=" +
        enc(q) +
        "&prop=extracts%7Cpageimages%7Cpageprops%7Cdescription%7Clanglinks%7Cinfo%7Cextlinks" +
        "&exintro=1&explaintext=1&exsentences=3&exlimit=max&piprop=thumbnail&pithumbsize=480" +
        "&ppprop=wikibase_item%7Cdisambiguation&lllang=en&lllimit=max&inprop=url&ellimit=max&elprotocol=https",
      { timeout: 1700 },
    ).then((d) =>
      ((d?.query?.pages ?? []) as any[])
        .filter((p) => !p.pageprops || !("disambiguation" in p.pageprops))
        .sort((a, b) => (a.index ?? 99) - (b.index ?? 99)),
    ),
  );
}

function stripTitle(t: string) {
  return t.replace(/\s*\(.*?\)\s*/g, "").toLowerCase();
}

function safePath(u: string) {
  try {
    return decodeURI(new URL(u).pathname).slice(0, 120);
  } catch {
    return "";
  }
}

function sceneFromWmo(code: number): string {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

// Local instant dictionaries (zero latency)
const PRODUCT_WORDS = Array.from(
  new Set(
    (PRODUCTS as any[])
      .flatMap((p) => String(p.title || p.name || "").split(/\s+/))
      .filter((w) => w.length >= 4 && /^[\p{L}]+$/u.test(w)),
  ),
);

const KINO_FILMS = openFilms as any[];

const LOCAL_SUGGESTIONS = [
  "Եղանակը Երևանում",
  "Samsung S25 Ultra գինը Հայաստանում",
  "Ինչպես կարգավորել MikroTik",
  "OpenWrt WiFi Bridge",
  "Chevrolet Volt P0420",
  "լավագույն մուլտֆիլմեր",
  "ֆիլմեր հայերենով",
  "HayLingo անգլերեն սովորել",
  "RoyalArm Թարգմանիչ",
  "Sipan Danielyan",
  "KinoArm",
  "Software Catalog",
  "Microsoft Windows 11",
  "Google Chrome download",
  "Proxmox VE setup",
  "Docker Compose",
  "Cloudflare Tunnel",
  "Python tutorial",
  "погода в Ереване",
  "лучшие мультфильмы",
];

// ----------------------------------------------------------------- suggest --
async function suggest(q: string, lang: string) {
  const t0 = Date.now();
  const { value } = await cachedTiered(
    "sg:" + lang + ":" + q.toLowerCase(),
    3_600_000,
    async () => {
      const fix = autocorrect(q);
      const fuzzy = suggestFuzzyCorrection(fix, PRODUCT_WORDS);
      const base = (fuzzy ?? fix).length >= 2 ? (fuzzy ?? fix) : q;
      const ql = base.toLowerCase();

      const seen = new Set<string>([q.toLowerCase()]);
      const localList: string[] = [];
      const push = (v: string) => {
        const c = clean(v, 100);
        if (c && !seen.has(c.toLowerCase())) {
          seen.add(c.toLowerCase());
          localList.push(c);
        }
      };

      if (fuzzy && fuzzy.toLowerCase() !== q.toLowerCase()) push(fuzzy);
      for (const s of LOCAL_SUGGESTIONS) {
        if (localList.length >= 6) break;
        if (s.toLowerCase().includes(ql)) push(s);
      }
      for (const p of PRODUCTS as any[]) {
        if (localList.length >= 7) break;
        const n = String(p.title || p.name || "");
        if (n && n.toLowerCase().includes(ql)) push(n);
      }
      for (const f of KINO_FILMS) {
        if (localList.length >= 8) break;
        const name = lang === "hy" ? f.title_hy : lang === "ru" ? f.title_ru || f.title_en : f.title_en;
        if (name && String(name).toLowerCase().includes(ql)) push(String(name));
      }

      // Fast remote autocomplete capped at 210ms so suggest stays snappy (<250ms target).
      const remoteP = Promise.allSettled([
        getJSON<any>(endpoint("ac1", { l: lang }) + enc(base), { timeout: 650 }).then((d) => d?.[1]),
        getJSON<any>(
          endpoint("wiki", { l: lang }) + "action=opensearch&limit=5&redirects=resolve&search=" + enc(base),
          { timeout: 650 },
        ).then((d) => d?.[1]),
      ]);

      const raced = await Promise.race([
        remoteP,
        new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 210)),
      ]);

      if (Array.isArray(raced)) {
        for (const r of raced) {
          if (r.status === "fulfilled" && Array.isArray(r.value)) {
            for (const item of r.value) {
              if (localList.length >= 8) break;
              if (typeof item === "string") push(item);
            }
          }
        }
      } else {
        // Warm cache in background without blocking the user
        void remoteP.then(() => {}).catch(() => {});
      }

      const completion =
        localList.find((v) => v.toLowerCase().startsWith(ql) && v.length > base.length) ?? null;
      return {
        list: localList.slice(0, 8),
        fix: fuzzy ?? (fix !== q ? fix : null),
        completion,
      };
    },
    { useRedis: true, staleMs: 86_400_000 },
  );
  recordSuggestLatency(Date.now() - t0);
  return value;
}

// ------------------------------------------------------------ ecosystem hits --
function addEcosystemHits(
  parsed: ParsedQuery,
  term: string,
  add: (h: Omit<Hit, "host" | "trust" | "engines">, pos: number, opts?: { trust?: number; loose?: boolean; boost?: number }) => void,
) {
  const softTerms = tokens(term);
  const softIntent = parsed.intents.includes("software");
  const movieIntent = parsed.intents.includes("movies");

  // 1. Software Catalog (shop.royalarm.uk)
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
    .slice(0, softIntent ? 10 : 5)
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

  // 2. KinoArm Movies, Cartoons & Series (never leaks gen.royalarm.uk!)
  const wantCartoon = /(մուլտ|cartoon|anim|мульт)/i.test(term);
  const wantHy = /(հայերեն|հայկական|armenian)/i.test(term);
  const filmHits: { f: any; s: number }[] = [];
  for (const f of KINO_FILMS) {
    const titleHy = String(f.title_hy || "");
    const titleEn = String(f.title_en || "");
    const hay = [
      titleHy,
      titleEn,
      f.title_ru,
      f.category,
      f.description_hy,
      f.description_en,
      ...(Array.isArray(f.genres) ? f.genres : []),
      ...(Array.isArray(f.languages) ? f.languages : []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    let sc = 0;
    if (titleEn.toLowerCase().includes(term.toLowerCase()) || titleHy.toLowerCase().includes(term.toLowerCase())) sc += 32;
    for (const w of softTerms) {
      if (hay.includes(w)) sc += 8;
    }
    if (wantCartoon && (f.category === "cartoon" || f.category === "anime" || (f.genres || []).includes("animation"))) sc += 25;
    if (wantHy && (f.category === "armenian" || (f.languages || []).includes("hy"))) sc += 20;
    if (movieIntent && sc === 0) sc = 5;
    if (sc >= (movieIntent ? 5 : 14)) filmHits.push({ f, s: sc });
  }
  filmHits
    .sort((a, b) => b.s - a.s || Number(b.f.rating || 0) - Number(a.f.rating || 0))
    .slice(0, movieIntent ? 10 : 4)
    .forEach(({ f, s }, i) => {
      const typePath = f.media_type === "series" ? "series" : "movie";
      const title = parsed.lang === "hy" ? f.title_hy || f.title_en : parsed.lang === "ru" ? f.title_ru || f.title_en : f.title_en;
      add(
        {
          title: `${title}${f.release_year ? ` (${f.release_year})` : ""} — KinoArm`,
          url: `https://kinoarm.royalarm.uk/${typePath}/${f.slug}`,
          snippet: clean(
            (parsed.lang === "hy" ? f.description_hy : f.description_en) || f.description_en || "",
            240,
          ),
          kind: "movie",
          thumb: typeof f.poster_url === "string" && f.poster_url.startsWith("https://") ? f.poster_url : undefined,
          date: f.release_year ? String(f.release_year) : undefined,
          official: true,
        },
        i,
        { trust: 98, loose: true, boost: Math.min(s, 32) },
      );
    });

  // 3. Direct Ecosystem Cards by intent (gen.royalarm.uk STRICTLY excluded!)
  if (/(sipan|danielyan|սիփան|դանիելյան|сипан|даниелян|royalarm|haylingo|kinoarm)/i.test(term)) {
    const eco: Omit<Hit, "host" | "trust" | "engines">[] = [
      { title: "Sipan Danielyan — Official Portfolio", url: "https://www.royalarm.uk/", snippet: "IT Infrastructure & Network Specialist | Web Developer in Armenia.", kind: "web", official: true },
      { title: "RoyalArm Search", url: "https://ai.royalarm.uk/", snippet: "Multilingual search across official, scientific, news, software, and cinema sources.", kind: "web", official: true },
      { title: "RoyalArm Translator (HY / EN / RU)", url: "https://ai.royalarm.uk/translate", snippet: "Translate text between Armenian, English, and Russian with voice playback.", kind: "web", official: true },
      { title: "Software Catalog", url: "https://shop.royalarm.uk/", snippet: "Curated software catalog with official links and guides.", kind: "software", official: true },
      { title: "KinoArm — Movies, Cartoons & Series", url: "https://kinoarm.royalarm.uk/", snippet: "Browse cartoons, dramas, anime, Armenian films, and themed albums.", kind: "movie", official: true },
      { title: "HayLingo — English Learning", url: "https://armeng.royalarm.uk/", snippet: "Interactive Armenian-to-English learning platform.", kind: "web", official: true },
      { title: "IT Support & Specialists", url: "https://it.royalarm.uk/", snippet: "Remote and on-site IT support and specialist directory.", kind: "web", official: true },
    ];
    eco.forEach((c, i) => add(c, i, { trust: 99, loose: true, boost: 42 }));
  } else {
    if (parsed.intents.includes("translate")) {
      add(
        {
          title: "Թարգմանիչ (Հայերեն · Անգլերեն · Ռուսերեն)",
          url: `https://ai.royalarm.uk/translate?q=${enc(term)}`,
          snippet: "Անմիջապես թարգմանեք տեքստը ձայնային ընթերցմամբ։",
          kind: "web",
          official: true,
        },
        0,
        { trust: 99, loose: true, boost: 35 },
      );
    }
    if (parsed.intents.includes("it_support")) {
      add(
        {
          title: "IT Support & Specialists — ՏՏ օգնություն Հայաստանում",
          url: "https://it.royalarm.uk/",
          snippet: "Ցանցերի (MikroTik, OpenWrt, UniFi), սերվերների և տեխնիկական աջակցության մասնագետներ։",
          kind: "web",
          official: true,
        },
        1,
        { trust: 98, loose: true, boost: 22 },
      );
    }
    if (parsed.intents.includes("education")) {
      add(
        {
          title: "HayLingo — Անգլերենի ինտերակտիվ ուսուցում",
          url: "https://armeng.royalarm.uk/",
          snippet: "Սովորեք անգլերեն հայերեն բացատրություններով, թեստերով և PWA հավելվածով։",
          kind: "web",
          official: true,
        },
        0,
        { trust: 98, loose: true, boost: 30 },
      );
    }
  }

  // 4. Verified official lookup shortcuts for specialized queries (NO fabricated prices!)
  if (parsed.intents.includes("shopping")) {
    const qClean = enc(parsed.englishHint || term);
    const shops: [string, string, string][] = [
      ["Zigzag Armenia — Որոնել", `https://www.zigzag.am/am/catalogsearch/result/?q=${qClean}`, "Պաշտոնական տեխնիկայի խանութ Հայաստանում — ստուգեք ընթացիկ գինը։"],
      ["Vega Armenia — Որոնել", `https://vega.am/am/search?search=${qClean}`, "Ստուգեք մոդելի առկայությունը և գինը Հայաստանում։"],
      ["Eldorado Armenia — Որոնել", `https://eldorado.am/catalogsearch/result/?q=${qClean}`, "Էլեկտրոնիկայի առկայություն և ընթացիկ գներ։"],
    ];
    if (/samsung/i.test(term)) {
      shops.unshift(["Samsung Official", "https://www.samsung.com/am/", "Samsung-ի պաշտոնական բնութագրեր և մոդելներ։"]);
    }
    if (/iphone|apple|macbook/i.test(term)) {
      shops.unshift(["Apple Official", "https://www.apple.com/", "Apple-ի պաշտոնական բնութագրեր։"]);
    }
    shops.forEach(([title, url, snippet], i) =>
      add({ title, url, snippet, kind: "shopping", official: i === 0 }, i, { trust: 84, loose: true, boost: 22 }),
    );
  }
  if (/mikrotik/i.test(term)) {
    add(
      {
        title: "MikroTik RouterOS — Official Documentation",
        url: "https://help.mikrotik.com/docs/",
        snippet: "Official MikroTik RouterOS configuration guides, VLAN, routing, firewall, and wireless setup.",
        kind: "web",
        official: true,
      },
      0,
      { trust: 92, loose: true, boost: 32 },
    );
  }
  if (/openwrt/i.test(term)) {
    add(
      {
        title: "OpenWrt — Official WiFi & Wireless Bridge Guide",
        url: "https://openwrt.org/docs/guide-user/network/wifi/start",
        snippet: "Official OpenWrt documentation for wireless bridge, relayd, WDS, AP/STA, and network setup.",
        kind: "web",
        official: true,
      },
      0,
      { trust: 92, loose: true, boost: 32 },
    );
  }
  if (/p0420/i.test(term)) {
    add(
      {
        title: "OBD-Codes: P0420 Catalyst System Efficiency Below Threshold",
        url: "https://www.obd-codes.com/p0420",
        snippet: "Causes, symptoms, diagnostic steps, and oxygen sensor / catalytic converter checks for code P0420.",
        kind: "ref",
        official: true,
      },
      0,
      { trust: 86, loose: true, boost: 30 },
    );
    add(
      {
        title: "RepairPal — P0420 Diagnostic Guide",
        url: "https://repairpal.com/obd-ii-code-p0420",
        snippet: "Common causes and repair guidance for P0420 engine diagnostic code.",
        kind: "ref",
      },
      1,
      { trust: 84, loose: true, boost: 24 },
    );
  }
  if (parsed.intents.includes("movies")) {
    add(
      {
        title: "KinoArm — Ֆիլմեր, մուլտֆիլմեր, սերիալներ և ալբոմներ",
        url: wantCartoon ? "https://kinoarm.royalarm.uk/cartoons" : wantHy ? "https://kinoarm.royalarm.uk/armenian" : "https://kinoarm.royalarm.uk/",
        snippet: "Դիտեք բաց աղբյուրներից ստուգված ֆիլմեր, մուլտֆիլմեր, անիմե և հայկական կինոարխիվ։",
        kind: "movie",
        official: true,
      },
      0,
      { trust: 98, loose: true, boost: 28 },
    );
  }
}

function buildRelated(term: string, parsed: ParsedQuery, hits: Hit[]) {
  const searches: string[] = [];
  const pushS = (s: string) => {
    const c = clean(s, 80);
    if (c && c.toLowerCase() !== term.toLowerCase() && !searches.includes(c)) searches.push(c);
  };
  if (parsed.englishHint && parsed.englishHint.toLowerCase() !== term.toLowerCase()) pushS(parsed.englishHint);
  if (parsed.intents.includes("movies")) {
    pushS("լավագույն մուլտֆիլմեր");
    pushS("ֆիլմեր հայերենով");
  }
  if (parsed.intents.includes("it_support")) {
    pushS("MikroTik VLAN configuration");
    pushS("OpenWrt WiFi Bridge");
  }
  for (const h of hits.slice(0, 6)) {
    const short = h.title.split(/[—–|·]/)[0].trim();
    if (short.length >= 4 && short.length <= 50) pushS(short);
    if (searches.length >= 6) break;
  }

  const questions: { q: string; a: string; url: string }[] = [];
  for (const h of hits.filter((x) => x.snippet && x.snippet.length >= 40).slice(0, 4)) {
    const short = h.title.split(/[—–|·]/)[0].trim().slice(0, 64);
    const q =
      parsed.lang === "hy"
        ? `Ի՞նչ է «${short}»-ը։`
        : parsed.lang === "ru"
          ? `Что такое «${short}»?`
          : `What is ${short}?`;
    questions.push({ q, a: h.snippet, url: h.url });
  }
  return { relatedSearches: searches.slice(0, 6), relatedQuestions: questions.slice(0, 4) };
}

// ------------------------------------------------------------------ execute --
async function executeSearch(
  original: string,
  raw: boolean,
  page: number,
  onFast?: (snapshot: Record<string, unknown>) => void,
) {
  const started = Date.now();
  const parsed = parseQuery(original);
  const localFix = raw ? parsed.clean : autocorrect(parsed.clean);
  const localFuzzy = raw ? null : suggestFuzzyCorrection(localFix, PRODUCT_WORDS);
  const term = localFuzzy ?? localFix;
  const corrected = term.toLowerCase() !== parsed.clean.toLowerCase() ? term : null;
  const searchKey = parsed.englishHint || term;
  const latinSearch = /^[\p{Script=Latin}\p{N}\s\p{P}]+$/u.test(searchKey);
  const sets = [tokens(term), tokens(searchKey), parsed.transliterated ? tokens(parsed.transliterated) : []].filter(
    (s) => s.length > 0,
  );

  const hits = new Map<string, Hit>();
  const images: Hit[] = [];
  let panel: Panel | null = null;
  let weatherCard: WeatherCard | null = null;

  function add(
    h: Omit<Hit, "host" | "trust" | "engines">,
    pos: number,
    opts: { trust?: number; loose?: boolean; boost?: number } = {},
  ) {
    const host = hostOf(h.url);
    if (!host || host === "gen.royalarm.uk" || host.endsWith(".gen.royalarm.uk")) return;
    if (parsed.siteFilter && host !== parsed.siteFilter && !host.endsWith("." + parsed.siteFilter)) return;
    const trust = Math.max(trustOf(h.url), opts.trust ?? 0);
    if (trust < MIN_TRUST) return;
    const hay = `${h.title} ${h.snippet} ${h.url}`.toLowerCase();
    if (parsed.phrases.length && !parsed.phrases.every((ph) => hay.includes(ph))) return;
    const rel = relevance(hay, sets);
    if (!opts.loose && rel === 0) return;

    const key = normalize(h.url);
    const prev = hits.get(key);
    const score =
      trust * 0.5 +
      rel * 32 +
      Math.max(0, 10 - pos * 1.2) +
      (h.official ? 12 : 0) +
      KIND_BOOST[h.kind] +
      freshnessBoost(h.date) +
      (opts.boost ?? 0);
    if (prev) {
      prev.engines++;
      prev.score = Math.max(prev.score!, score) + 9;
      if (!prev.snippet && h.snippet) prev.snippet = h.snippet;
      if (!prev.thumb && h.thumb) prev.thumb = h.thumb;
      if (!prev.date && h.date) prev.date = h.date;
      return;
    }
    hits.set(key, { ...h, host, trust, engines: 1, score });
  }

  function addImage(h: Omit<Hit, "host" | "trust" | "engines" | "kind">, trust = 90) {
    if (!h.thumb || images.some((i) => i.thumb === h.thumb)) return;
    if (relevance(`${h.title} ${h.snippet}`, sets) === 0) return;
    images.push({ ...h, kind: "image", host: hostOf(h.url), trust, engines: 1 });
  }

  // Tier 0: Instant ecosystem, software, KinoArm & intent cards (0ms network!)
  addEcosystemHits(parsed, term, add);

  if (onFast) {
    const fastList = [...hits.values()].sort((a, b) => b.score! - a.score!).slice(0, 12);
    onFast({
      stage: "fast",
      q: original,
      term,
      corrected,
      translated: searchKey !== term ? searchKey : null,
      lang: parsed.lang,
      intents: parsed.intents,
      hits: fastList.map(({ score, ...h }) => h),
      images: [],
      panel: null,
      weatherCard: null,
      took: Date.now() - started,
    });
  }

  // Tier 1: Parallel external providers with tight timeouts & safe fallback
  const jobs: Promise<unknown>[] = [];
  const jobNames: string[] = [];
  const pushJob = (name: string, p: Promise<unknown>) => {
    jobNames.push(name);
    jobs.push(p);
  };

  // 1. Primary Wikipedia
  pushJob(
    "wiki",
    wikiPages(term, parsed.lang, 5).then((pages) => {
      pages.forEach((p: any, i: number) => {
        const url = p.canonicalurl || p.fullurl;
        if (!url) return;
        add(
          { title: p.title, url, snippet: clean(p.extract, 320), kind: "ref", thumb: p.thumbnail?.source },
          i,
          { loose: true, boost: i === 0 ? 7 : 0 },
        );
      });
      const top = pages[0];
      if (top && !panel && !parsed.intents.includes("weather") && relevance(stripTitle(top.title), sets) >= 0.4) {
        panel = {
          title: top.title,
          description: top.description,
          extract: clean(top.extract, 700),
          image: top.thumbnail?.source,
          url: top.canonicalurl || top.fullurl,
        };
      }
      if (top?.pageprops?.wikibase_item) {
        return tracked("wikidata", () =>
          getJSON<any>(endpoint("wd") + top.pageprops.wikibase_item, { timeout: 1100 }).then((wd) => {
            const site = wd.entities?.[top.pageprops.wikibase_item]?.claims?.P856?.[0]?.mainsnak?.datavalue?.value;
            if (site && panel) {
              panel.website = site;
              add({ title: `${top.title} — Official Site`, url: site, snippet: hostOf(site), kind: "web", official: true }, 0, {
                trust: 90,
                loose: true,
              });
            }
          }),
        ).catch(() => {});
      }
    }),
  );

  // 2. English Wikipedia fallback when query is non-English
  if (parsed.lang !== "en" && searchKey !== term) {
    pushJob(
      "wiki-en",
      wikiPages(searchKey, "en", 3).then((pages) => {
        pages.forEach((p: any, i: number) => {
          const url = p.canonicalurl || p.fullurl;
          if (!url) return;
          add({ title: p.title, url, snippet: clean(p.extract, 320), kind: "ref", thumb: p.thumbnail?.source }, i + 2, { loose: true });
        });
        if (!panel && !parsed.intents.includes("weather") && pages[0]) {
          panel = {
            title: pages[0].title,
            description: pages[0].description,
            extract: clean(pages[0].extract, 700),
            image: pages[0].thumbnail?.source,
            url: pages[0].canonicalurl || pages[0].fullurl,
          };
        }
      }),
    );
  }

  // 3. Weather instant card when weather intent detected
  if (parsed.weatherCity) {
    const wc = parsed.weatherCity;
    pushJob(
      "weather",
      tracked("weather", () => {
        const u = new URL(endpoint("sky"));
        u.searchParams.set("latitude", String(wc.lat));
        u.searchParams.set("longitude", String(wc.lon));
        u.searchParams.set("forecast_days", "2");
        return getJSON<any>(u.href, { timeout: 1600 }).then((d) => {
          if (Number.isFinite(d?.current?.temperature_2m)) {
            weatherCard = {
              city: wc.name,
              temp: Math.round(d.current.temperature_2m),
              feels: Number.isFinite(d.current.apparent_temperature) ? Math.round(d.current.apparent_temperature) : null,
              wind: Number.isFinite(d.current.wind_speed_10m) ? Math.round(d.current.wind_speed_10m) : null,
              humidity: Number.isFinite(d.current.relative_humidity_2m) ? Math.round(d.current.relative_humidity_2m) : null,
              scene: sceneFromWmo(Number(d.current.weather_code ?? 0)),
              day: Boolean(d.current.is_day),
              min: Number.isFinite(d.daily?.temperature_2m_min?.[0]) ? Math.round(d.daily.temperature_2m_min[0]) : null,
              max: Number.isFinite(d.daily?.temperature_2m_max?.[0]) ? Math.round(d.daily.temperature_2m_max[0]) : null,
            };
            add(
              {
                title: `${wc.name} — եղանակը (${weatherCard.temp}°C)`,
                url: "https://open-meteo.com/",
                snippet: `Նվազ․ ${weatherCard.min ?? "—"}° / Առավ․ ${weatherCard.max ?? "—"}° · Քամի ${weatherCard.wind ?? "—"} կմ/ժ · Խոնավություն ${weatherCard.humidity ?? "—"}%`,
                kind: "ref",
                official: true,
              },
              0,
              { trust: 92, loose: true, boost: 35 },
            );
          }
        });
      }),
    );
  }

  // 4. Instant Answers (DuckDuckGo)
  pushJob(
    "instant",
    tracked("instant", () =>
      getJSON<any>(endpoint("ia") + enc(searchKey), { timeout: 1400 }).then((d) => {
        if (d?.AbstractURL && d?.AbstractText)
          add({ title: d.Heading || searchKey, url: d.AbstractURL, snippet: clean(d.AbstractText), kind: "ref" }, 1, { loose: true });
        for (const r of (d?.Results ?? []).slice(0, 2)) {
          if (r.FirstURL)
            add({ title: clean(r.Text) || searchKey, url: r.FirstURL, snippet: hostOf(r.FirstURL), kind: "web", official: true }, 0, { trust: 88, loose: true });
        }
      }),
    ),
  );

  // 5. GitHub Repositories (for code/tech/general latin)
  if (latinSearch) {
    pushJob(
      "github",
      tracked("github", () =>
        getJSON<any>(endpoint("github") + enc(searchKey), {
          timeout: 1600,
          headers: { Accept: "application/vnd.github+json" },
        }).then((d) => {
          (d?.items ?? []).slice(0, 5).forEach((repo: any, i: number) => {
            if (!repo?.html_url || !repo?.full_name) return;
            add(
              {
                title: `${repo.full_name} — GitHub`,
                url: repo.html_url,
                snippet: [clean(repo.description || "", 180), repo.stargazers_count ? `★ ${repo.stargazers_count}` : "", repo.language || ""].filter(Boolean).join(" · "),
                kind: "code",
                date: typeof repo.pushed_at === "string" ? repo.pushed_at.slice(0, 10) : undefined,
              },
              i + 1,
              { trust: 78, loose: true, boost: 4 },
            );
          });
        }),
      ),
    );
  }

  // 6. StackOverflow accepted answers
  if (latinSearch && (parsed.intents.includes("code") || parsed.intents.includes("it_support") || parsed.intents.includes("general"))) {
    pushJob(
      "stackoverflow",
      tracked("stackoverflow", () =>
        getJSON<any>(endpoint("code") + enc(searchKey), { timeout: 1500 }).then((d) =>
          (d?.items ?? [])
            .filter((r: any) => r.score >= 0)
            .slice(0, 5)
            .forEach((r: any, i: number) =>
              add(
                {
                  title: clean(r.title),
                  url: r.link,
                  snippet: [r.score + " միավոր", r.answer_count + " պատասխան", (r.tags ?? []).slice(0, 4).join(", ")].join(" · "),
                  kind: "code",
                },
                i + 2,
              ),
            ),
        ),
      ),
    );
  }

  // 7. Science: OpenAlex + Crossref
  if (!parsed.intents.includes("weather") && !parsed.intents.includes("movies")) {
    pushJob(
      "openalex",
      tracked("openalex", () =>
        getJSON<any>(endpoint("sci1") + enc(searchKey), { timeout: 1600 }).then((d) =>
          (d?.results ?? []).slice(0, 5).forEach((r: any, i: number) => {
            const landing = r.primary_location?.landing_page_url;
            const url = r.doi || (landing && trustOf(landing) >= MIN_TRUST ? landing : null);
            if (!url || !r.display_name) return;
            add(
              {
                title: clean(r.display_name),
                url,
                snippet: [r.primary_location?.source?.display_name, r.publication_year, r.cited_by_count ? `${r.cited_by_count} citations` : ""].filter(Boolean).join(" · "),
                kind: "science",
                date: r.publication_year ? String(r.publication_year) : undefined,
              },
              i + 2,
              { trust: r.doi ? 88 : 0 },
            );
          }),
        ),
      ),
    );
    if (latinSearch && parsed.intents.includes("science")) {
      pushJob(
        "crossref",
        tracked("crossref", () =>
          getJSON<any>(endpoint("crossref") + enc(searchKey), { timeout: 1600 }).then((d) =>
            (d?.message?.items ?? []).slice(0, 4).forEach((r: any, i: number) => {
              const title = clean(Array.isArray(r.title) ? r.title[0] : r.title || "", 200);
              const url = r.DOI ? `https://doi.org/${r.DOI}` : null;
              if (!title || !url) return;
              const yr = r.issued?.["date-parts"]?.[0]?.[0];
              add(
                {
                  title,
                  url,
                  snippet: [Array.isArray(r["container-title"]) ? r["container-title"][0] : "", yr].filter(Boolean).join(" · "),
                  kind: "science",
                  date: yr ? String(yr) : undefined,
                },
                i + 3,
                { trust: 90 },
              );
            }),
          ),
        ),
      );
    }
  }

  // 8. Movies/Cartoons live discovery via TVmaze
  if (parsed.intents.includes("movies")) {
    const qMov = /(մուլտ|cartoon|anim)/i.test(term) ? "animation" : searchKey;
    pushJob(
      "tvmaze",
      tracked("tvmaze", () =>
        getJSON<any>(endpoint("tvmaze") + enc(qMov), { timeout: 1500 }).then((d) => {
          (Array.isArray(d) ? d : []).slice(0, 6).forEach((row: any, i: number) => {
            const s = row?.show;
            if (!s?.url || !s?.name) return;
            add(
              {
                title: `${clean(s.name, 120)}${s.premiered ? ` (${s.premiered.slice(0, 4)})` : ""} — TVmaze`,
                url: s.url.replace(/^http:/, "https:"),
                snippet: [Array.isArray(s.genres) ? s.genres.join(", ") : "", s.rating?.average ? `★ ${s.rating.average}` : "", clean(s.summary || "", 160)].filter(Boolean).join(" · "),
                kind: "movie",
                thumb: s.image?.medium?.replace(/^http:/, "https:") || undefined,
                date: s.premiered ? s.premiered.slice(0, 4) : undefined,
              },
              i + 2,
              { trust: 80, loose: true, boost: 10 },
            );
          });
        }),
      ),
    );
  }

  // 9. Maps via OpenStreetMap Nominatim (when map/location intent or weather city)
  if (parsed.intents.includes("maps") || parsed.intents.includes("weather")) {
    const mq = parsed.weatherCity?.name || searchKey;
    pushJob(
      "osm",
      tracked("osm", () =>
        getJSON<any>(endpoint("osm") + enc(mq), { timeout: 1500 }).then((rows) => {
          (Array.isArray(rows) ? rows : []).slice(0, 3).forEach((r: any, i: number) => {
            if (!r?.lat || !r?.lon || !r?.display_name) return;
            add(
              {
                title: clean(String(r.display_name).split(",").slice(0, 3).join(", "), 120),
                url: `https://www.openstreetmap.org/?mlat=${enc(r.lat)}&mlon=${enc(r.lon)}#map=12/${enc(r.lat)}/${enc(r.lon)}`,
                snippet: clean(r.display_name, 220),
                kind: "map",
              },
              i,
              { trust: 86, loose: true, boost: 8 },
            );
          });
        }),
      ),
    );
  }

  // 10. News (GDELT)
  const newsTerms = searchKey.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter((w) => w.length >= 3);
  if (newsTerms.length && latinSearch && !parsed.intents.includes("movies")) {
    pushJob(
      "news",
      tracked("news", () =>
        getJSON<any>(endpoint("news") + enc(newsTerms.length > 1 ? '"' + newsTerms.join(" ") + '"' : newsTerms[0]), {
          timeout: 1500,
        }).then((d) => {
          let n = 0;
          for (const a of d?.articles ?? []) {
            if (n >= 6 || trustOf(a.url) < MIN_TRUST) continue;
            const s = String(a.seendate ?? "");
            const date = s.length >= 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : undefined;
            add({ title: clean(a.title), url: a.url, snippet: [a.domain, a.sourcecountry].filter(Boolean).join(" · "), kind: "news", date, thumb: a.socialimage || undefined }, n++ + 1);
          }
        }),
      ),
    );
  }

  // 11. Optional key-gated global web search engines (Brave, Google CSE, Mojeek, SearXNG Hub)
  const braveKey = process.env.BRAVE_SEARCH_API_KEY || process.env.SEARCH_KEY_A;
  if (braveKey) {
    pushJob(
      "brave",
      tracked("brave", () =>
        getJSON<any>(endpoint("w1") + enc(term), {
          timeout: 2200,
          headers: { "X-Subscription-Token": braveKey },
        }).then((d) =>
          (d?.web?.results ?? []).forEach((r: any, i: number) =>
            add({ title: clean(r.title), url: r.url, snippet: clean(r.description), kind: "web", date: r.page_age }, i, { loose: true, boost: 8 }),
          ),
        ),
      ),
    );
  }
  const googleKey = process.env.GOOGLE_CSE_KEY || process.env.SEARCH_KEY_B;
  const googleCx = process.env.GOOGLE_CSE_CX || process.env.SEARCH_CX_B;
  if (googleKey && googleCx) {
    pushJob(
      "google-cse",
      tracked("google-cse", () =>
        getJSON<any>(endpoint("w2", { k: enc(googleKey), x: enc(googleCx) }) + enc(term), { timeout: 2200 }).then((d) =>
          (d?.items ?? []).forEach((r: any, i: number) =>
            add({ title: clean(r.title), url: r.link, snippet: clean(r.snippet), kind: "web" }, i, { loose: true, boost: 8 }),
          ),
        ),
      ),
    );
  }
  const hub = process.env.SEARCH_HUB_URL;
  if (hub) {
    pushJob(
      "hub",
      tracked("hub", () =>
        getJSON<any>(`${hub.replace(/\/$/, "")}/search?format=json&language=${parsed.lang}&q=${enc(term)}`, { timeout: 2600 }).then((d) =>
          (d?.results ?? []).forEach((r: any, i: number) =>
            add({ title: clean(r.title), url: r.url, snippet: clean(r.content), kind: "web", date: r.publishedDate }, i, {
              boost: Math.min(((r.engines?.length ?? 1) - 1) * 6, 20),
            }),
          ),
        ),
      ),
    );
  }

  // 12. Free image libraries (Wikimedia Commons + NASA)
  pushJob(
    "commons",
    tracked("commons", () =>
      getJSON<any>(endpoint("commons") + enc(searchKey), { timeout: 1500 }).then((d) =>
        ((d?.query?.pages ?? []) as any[])
          .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
          .forEach((p) => {
            const ii = p.imageinfo?.[0];
            if (ii?.thumburl && /\.(jpe?g|png|webp|gif|svg)$/i.test(p.title))
              addImage({ title: p.title.replace(/^File:|\.\w+$/g, ""), url: ii.descriptionurl, snippet: "", thumb: ii.thumburl }, 86);
          }),
      ),
    ),
  );
  if (latinSearch) {
    pushJob(
      "nasa",
      tracked("nasa", () =>
        getJSON<any>(endpoint("space") + enc(searchKey), { timeout: 1400 }).then((d) =>
          (d?.collection?.items ?? []).forEach((item: any) => {
            const m = item.data?.[0];
            if (!m?.nasa_id || !item.links?.[0]?.href) return;
            const title = clean(m.title, 120);
            if (relevance(title, sets) === 0) return;
            addImage({ title, url: "https://images.nasa.gov/details/" + enc(m.nasa_id), snippet: clean(m.description, 200), thumb: item.links[0].href }, 97);
          }),
        ),
      ),
    );
  }

  // Tight soft deadline (2.0s) so slow providers never stall first useful results!
  let timedOut = false;
  const raced = await Promise.race([
    Promise.allSettled(jobs),
    new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 2000)),
  ]);
  const failed =
    raced === "timeout"
      ? ((timedOut = true), 1)
      : raced.filter((r) => r.status === "rejected").length;

  const sortedAll = [...hits.values()].sort((a, b) => b.score! - a.score!).map(({ score, ...h }) => h);
  const pageSize = 24;
  const startIdx = (Math.max(1, page) - 1) * pageSize;
  const pagedHits = sortedAll.slice(startIdx, startIdx + pageSize);
  const { relatedSearches, relatedQuestions } = buildRelated(term, parsed, sortedAll);

  return {
    stage: "final",
    q: original,
    term,
    corrected,
    translated: searchKey !== term ? searchKey : null,
    lang: parsed.lang,
    intents: parsed.intents,
    siteFilter: parsed.siteFilter,
    hits: pagedHits,
    totalHits: sortedAll.length,
    page,
    hasMore: sortedAll.length > startIdx + pageSize,
    images: images.slice(0, 18),
    panel,
    weatherCard,
    relatedSearches,
    relatedQuestions,
    aiAvailable: getAiProvidersStatus().some((p) => p.configured),
    partial: failed > 0 || timedOut,
    checked: jobs.length + 1,
    providers: jobNames,
    took: Date.now() - started,
  };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = params.get("q")?.replace(/\s+/g, " ").trim();
  const cors = corsHeaders(req);
  if (!q || q.length > 200) {
    return Response.json({ error: "Invalid query" }, { status: 400, headers: cors });
  }
  const parsed = parseQuery(q);

  if (params.has("suggest")) {
    const data = await suggest(q, parsed.lang).catch(() => ({ list: [] as string[], fix: null, completion: null }));
    const body = params.get("fmt") === "os" ? [q, data.list] : data;
    return Response.json(body, {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600",
        ...cors,
      },
    });
  }

  const raw = params.get("raw") === "1";
  const page = Math.max(1, Math.min(5, Number(params.get("page") || 1) || 1));
  const stream = params.get("stream") === "1";
  const cacheKey = `v3:${raw ? 1 : 0}:p${page}:${q.toLowerCase()}`;

  if (stream) {
    const encoder = new TextEncoder();
    const t0 = Date.now();
    const readable = new ReadableStream({
      async start(controller) {
        const send = (obj: unknown) => {
          try {
            controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
          } catch {}
        };
        try {
          const { value, cacheHit } = await cachedTiered(
            cacheKey,
            600_000,
            () => executeSearch(q, raw, page, (fast) => send(fast)),
            { useRedis: true, staleMs: 1_800_000 },
          );
          recordSearchLatency(Date.now() - t0, cacheHit);
          send({ ...value, cacheHit, took: cacheHit ? Date.now() - t0 : value.took });
        } catch {
          send({ stage: "error", error: "Search unavailable" });
        } finally {
          try {
            controller.close();
          } catch {}
        }
      },
    });
    return new Response(readable, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        ...cors,
      },
    });
  }

  const t0 = Date.now();
  try {
    const { value, cacheHit } = await cachedTiered(
      cacheKey,
      600_000,
      () => executeSearch(q, raw, page),
      { useRedis: true, staleMs: 1_800_000 },
    );
    recordSearchLatency(Date.now() - t0, cacheHit);
    return Response.json(
      { ...value, cacheHit, took: cacheHit ? Date.now() - t0 : value.took },
      {
        headers: {
          "Cache-Control": "public, max-age=120, s-maxage=600, stale-while-revalidate=3600",
          ...cors,
        },
      },
    );
  } catch {
    return Response.json({ error: "Search unavailable" }, { status: 503, headers: cors });
  }
}
