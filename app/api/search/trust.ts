// Domain reliability model. Scores are 0–100; only results at or above
// MIN_TRUST are shown. Official/government/academic hosts are recognised by
// pattern, everything else must be explicitly listed.
export const MIN_TRUST = 72;

const OFFICIAL =
  /(^|\.)(gov|mil|int|edu)$|(^|\.)(gov|gob|gouv|govt|go|gv|mil|edu|ac|nic)\.[a-z]{2}$/;

const TIERS: [number, string][] = [
  [
    98,
    "royalarm.uk",
  ],
  [
    96,
    // International bodies and Armenian state / academic institutions.
    "who.int un.org unesco.org unicef.org worldbank.org imf.org oecd.org europa.eu esa.int cern.ch iaea.org wto.org ilo.org fao.org icrc.org coe.int osce.org nato.int ipcc.ch unep.org wmo.int iea.org " +
      "parliament.am president.am primeminister.am mfa.am cba.am armstat.am yerevan.am e-gov.am arlis.am court.am cec.am moh.am mod.am police.am mineconomy.am escs.am minfin.am mta.gov.am sci.am ysu.am aua.am ysmu.am polytech.am asue.am " +
      "canada.ca admin.ch bund.de service-public.fr nhs.uk",
  ],
  [
    90,
    // Peer‑reviewed science, standards bodies, major medical references.
    "nature.com science.org cell.com thelancet.com nejm.org bmj.com jamanetwork.com plos.org pnas.org springer.com sciencedirect.com wiley.com tandfonline.com acs.org aps.org iop.org ieee.org acm.org arxiv.org doi.org europepmc.org openalex.org semanticscholar.org jstor.org cambridge.org oup.com cochranelibrary.com " +
      "mayoclinic.org clevelandclinic.org hopkinsmedicine.org britannica.com nationalgeographic.com smithsonianmag.com w3.org ietf.org rfc-editor.org iso.org unicode.org whatwg.org developer.mozilla.org",
  ],
  [
    86,
    // News agencies and public broadcasters with editorial standards.
    "reuters.com apnews.com afp.com bbc.com bbc.co.uk npr.org pbs.org theguardian.com nytimes.com washingtonpost.com wsj.com ft.com economist.com bloomberg.com dw.com france24.com euronews.com rferl.org nhk.or.jp abc.net.au cbc.ca lemonde.fr spiegel.de elpais.com nikkei.com thehindu.com " +
      "armenpress.am azatutyun.am civilnet.am hetq.am evnreport.com arka.am mediamax.am",
  ],
  [
    82,
    // Encyclopedias, archives, maps and official vendor documentation.
    "wikipedia.org wikimedia.org wikidata.org archive.org gutenberg.org openlibrary.org openstreetmap.org crossref.org " +
      "learn.microsoft.com support.microsoft.com support.apple.com apple.com developer.apple.com developer.android.com support.google.com developers.google.com web.dev docs.python.org python.org nodejs.org react.dev nextjs.org kubernetes.io docs.docker.com docker.com postgresql.org git-scm.com docs.github.com rust-lang.org go.dev typescriptlang.org php.net docs.oracle.com developers.cloudflare.com cloudflare.com kernel.org debian.org ubuntu.com wiki.archlinux.org redhat.com " +
      "help.mikrotik.com mikrotik.com cisco.com openwrt.org forum.openwrt.org ui.com fortinet.com proxmox.com truenas.com tailscale.com samsung.com gsmarena.com chevrolet.com gm.com",
  ],
  [
    78,
    "news.am panarmenian.net wiktionary.org imdb.com themoviedb.org tvmaze.com ifixit.com repairpal.com obd-codes.com autozone.com mob.am zigzag.am vega.am eldorado.am",
  ],
  [
    74,
    // Moderated Q&A communities (only accepted answers are requested).
    "stackoverflow.com superuser.com serverfault.com askubuntu.com stackexchange.com github.com",
  ],
];

const table = new Map<string, number>();
for (const [score, list] of TIERS)
  for (const d of list.split(/\s+/)) if (d) table.set(d, score);

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function trustOf(url: string): number {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return 0;
  }
  if (u.protocol !== "https:") return 0;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  // Keep private genealogy records strictly excluded from public search.
  if (host === "gen.royalarm.uk" || host.endsWith(".gen.royalarm.uk")) return 0;
  if (OFFICIAL.test(host)) return 97;
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const s = table.get(parts.slice(i).join("."));
    if (s) return s;
  }
  return 0;
}

export function normalize(url: string) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|fbclid|gclid|ref$|ocid)/.test(k)) u.searchParams.delete(k);
    return (
      u.hostname.replace(/^www\./, "") +
      u.pathname.replace(/\/+$/, "") +
      (u.searchParams.size ? "?" + u.searchParams : "")
    ).toLowerCase();
  } catch {
    return url;
  }
}
