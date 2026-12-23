import { NextRequest } from "next/server";

const trusted =
  "gov.am parliament.am president.am cba.am armstat.am yerevan.am mfa.am edu.am ysu.am nasa.gov nih.gov cdc.gov noaa.gov who.int un.org unesco.org worldbank.org europa.eu esa.int britannica.com nature.com science.org mit.edu harvard.edu ox.ac.uk developer.mozilla.org support.microsoft.com support.apple.com".split(
    " ",
  );
function approved(url: string) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      trusted.some((d) => u.hostname === d || u.hostname.endsWith("." + d))
    );
  } catch {
    return false;
  }
}
function clean(s = "") {
  return s
    .replace(/<[^>]*>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}
type Hit = { title: string; url: string; source: string; detail: string };
async function read(url: string, key?: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(4500),
    headers: {
      "User-Agent": "RoyalArmSearch/1.0 (https://royalarm.uk)",
      ...(key ? { "X-Subscription-Token": key } : {}),
    },
  });
  if (!res.ok) throw Error("Unavailable");
  return res.json();
}
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  if (!q || q.length > 160)
    return Response.json({ error: "Invalid query" }, { status: 400 });
  const lang = /[ա-ֆԱ-Ֆ]/.test(q) ? "hy" : /[а-яё]/i.test(q) ? "ru" : "en";
  const wiki =
    "https://" + lang + ".wikipedia.org/w/api.php?format=json&action=";
  const term = encodeURIComponent(q);
  if (params.has("suggest")) {
    try {
      const data = await read(
        wiki + "opensearch&limit=6&suggest=1&redirects=resolve&search=" + term,
      );
      if (data[1]?.length || q.length < 4) return Response.json(data[1] ?? []);
      const fallback = await read(
        wiki + "query&list=search&srlimit=1&srinfo=suggestion&srsearch=" + term,
      );
      const suggestion = fallback.query?.searchinfo?.suggestion;
      return Response.json(suggestion ? [suggestion] : []);
    } catch {
      return Response.json([]);
    }
  }
  // Use article titles for language matching and extract only approved destinations.
  const pages = read(
    wiki +
      "query&formatversion=2&generator=search&gsrlimit=4&gsrsearch=" +
      term +
      "&prop=langlinks%7Cextlinks&lllang=en&ellimit=100&elprotocol=https",
  ).then((data) => {
    if (data.error) throw Error("Lookup failed");
    return (data.query?.pages ?? []).sort(
      (a: { index: number }, b: { index: number }) => a.index - b.index,
    );
  });
  const translated =
    lang === "en"
      ? q
      : (await pages
          .then(
            (p) =>
              p.find(
                (a: { title: string }) =>
                  a.title.toLowerCase() === q.toLowerCase() ||
                  a.title.toLowerCase() === q.toLowerCase() + " (մոլորակ)",
              )?.langlinks?.[0]?.title,
          )
          .catch(() => null)) || q;
  const query = encodeURIComponent(translated);
  const jobs: Promise<Hit[]>[] = [
    pages.then((list) => {
      const hits: Hit[] = [];
      for (const page of list)
        for (const link of page.extlinks ?? []) {
          const url = link.url;
          if (approved(url))
            hits.push({
              title: page.title + " · " + new URL(url).hostname,
              url,
              source: "Հղումներ",
              detail:
                "Վիքիպեդիայի հոդվածում նշված աղբյուր · " +
                new URL(url).pathname,
            });
        }
      return hits.slice(0, 8);
    }),
    read(
      "https://images-api.nasa.gov/search?media_type=image&page_size=5&q=" +
        query,
    ).then((data) =>
      data.collection.items.map((item: { data: Record<string, string>[] }) => {
        const d = item.data[0];
        return {
          title: d.title,
          url:
            "https://images.nasa.gov/details/" + encodeURIComponent(d.nasa_id),
          source: "NASA",
          detail: clean(d.description),
        };
      }),
    ),
    read(
      "https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=6&query=" +
        encodeURIComponent(
          'TITLE_ABS:"' +
            translated.replaceAll('"', " ") +
            '" AND SRC:MED AND NOT PUB_TYPE:"Retracted Publication"',
        ),
    ).then((data) =>
      data.resultList.result
        .filter((r: { id: string }) => /^\d+$/.test(r.id))
        .map((r: Record<string, string>) => ({
          title: clean(r.title),
          source: "PubMed",
          url: "https://pubmed.ncbi.nlm.nih.gov/" + r.id + "/",
          detail: [r.journalTitle, r.pubYear, r.authorString]
            .filter(Boolean)
            .join(" · "),
        })),
    ),
  ];
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (key)
    jobs.unshift(
      read(
        "https://api.search.brave.com/res/v1/web/search?count=20&q=" + term,
        key,
      ).then((data) =>
        (data.web?.results ?? [])
          .filter((r: Hit) => approved(r.url))
          .map((r: { url: string; title: string; description: string }) => ({
            title: clean(r.title),
            url: r.url,
            source: "Վեբ",
            detail: clean(r.description),
          })),
      ),
    );
  const results = await Promise.allSettled(jobs);
  const groups = results.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  const hits = new Map<string, Hit>();
  for (let i = 0; i < 20; i++)
    for (const g of groups)
      if (g[i] && !hits.has(g[i].url)) hits.set(g[i].url, g[i]);
  return Response.json(
    {
      hits: [...hits.values()],
      partial: groups.length < jobs.length,
      translated,
    },
    { status: groups.length ? 200 : 503 },
  );
}
