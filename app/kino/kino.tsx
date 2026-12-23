"use client";

import { useEffect, useState } from "react";
import { Clapperboard, Download, ExternalLink, Film, Globe, Languages, Search, X } from "lucide-react";
import AppLauncher from "../ai/app-launcher";
import s from "./kino.module.css";

type Lang = "hy" | "en";
type Tab = "popular" | "armenian" | "movies" | "series" | "free";
type KinoItem = {
  video?: string;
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

const COPY = {
  hy: {
    subtitle: "Գտեք ֆիլմեր և սերիալներ հայերեն կամ անգլերեն։",
    placeholder: "Որոնեք ֆիլմ կամ սերիալ (օր.՝ Interstellar, Գիքոր, Dune)…",
    search: "Որոնել",
    loading: "Գտնում ենք ֆիլմեր…",
    empty: "Արդյունք չգտնվեց։ Փորձեք այլ անվանում։",
    movie: "Ֆիլմ",
    series: "Սերիալ",
    free: "Անվճար",
    open: "Բացել էջը",
    translate: "Թարգմանել RoyalArm-ում",
    install: "Տեղադրել PWA",
    tabs: [
      { id: "popular" as Tab, label: "Հանրաճանաչ" },
      { id: "armenian" as Tab, label: "Հայկական ֆիլմեր" },
      { id: "movies" as Tab, label: "Ֆիլմեր" },
      { id: "series" as Tab, label: "Սերիալներ" },
      { id: "free" as Tab, label: "Անվճար դիտում" },
    ],
  },
  en: {
    subtitle: "Find films and series in Armenian or English.",
    placeholder: "Search movies or series (e.g. Interstellar, Inception, Gikor)…",
    search: "Search",
    loading: "Finding movies…",
    empty: "No movies found. Try another title.",
    movie: "Movie",
    series: "Series",
    free: "Watch Free",
    open: "Open Page",
    translate: "Translate in RoyalArm",
    install: "Install PWA",
    tabs: [
      { id: "popular" as Tab, label: "Popular" },
      { id: "armenian" as Tab, label: "Armenian Films" },
      { id: "movies" as Tab, label: "Movies" },
      { id: "series" as Tab, label: "Series" },
      { id: "free" as Tab, label: "Watch Free" },
    ],
  },
};

export default function KinoApp({ siteName }: { siteName: string }) {
  const [lang, setLang] = useState<Lang>("hy");
  const [tab, setTab] = useState<Tab>("popular");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [remote, setItems] = useState<KinoItem[]>([]);
  const shorts: KinoItem[] = [
    ["WhWc3b3KhnY","Spring","Գարուն","2019"],
    ["eRsGyueVLvQ","Sintel","Սինթել","2010"],
    ["aqz-KE-bpKQ","Big Buck Bunny","Մեծ նապաստակը","2008"],
    ["R6MlUcmOul8","Tears of Steel","Պողպատե արցունքներ","2012"],
    ["Y-rmzh0PI3c","Cosmos Laundromat","Տիեզերական լվացքատուն","2015"],
  ].filter(([,en,hy]) => (en+" "+hy).toLowerCase().includes(query.trim().toLowerCase()))
    .map(([video,en,hy,year]) => ({
      id: video, video, year, kind: "movie", freeWatch: true,
      title: lang === "hy" ? hy : en, summary: en + " · Blender Studio",
      poster: "https://i.ytimg.com/vi/"+video+"/hqdefault.jpg",
      url: "https://www.youtube.com/watch?v="+video,
    }));
  const items = tab === "series" || tab === "armenian" ? remote : [...shorts, ...remote];
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<KinoItem | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const t = COPY[lang];

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setItems([]);
    setLoading(true);
    fetch(`/api/kino?tab=${tab}&lang=${lang}&q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        if (!ctrl.signal.aborted) {
          setItems(d.items ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [tab, lang, query]);

  return (
    <main id="main-content" lang={lang} className={s.page}>
      <header className={s.topbar}>
        <div className={s.row}>
          <a href="/" className={s.brand}>
            {siteName.includes("Film") ? <Film size={24} style={{ color: "#fb7185" }} /> : <Clapperboard size={24} style={{ color: "#fb7185" }} />}
            <span>
              {siteName.includes("Film") ? (
                <>
                  RoyalArm <b>Film</b>
                </>
              ) : (
                <>
                  Kino<b>Arm</b>
                </>
              )}
            </span>
          </a>
          <a href="https://ai.royalarm.uk/" className={s.pill}>
            {lang === "hy" ? "Որոնում" : "Search"}
          </a>
          <a href="https://ai.royalarm.uk/translate" className={s.pill}>
            {lang === "hy" ? "Թարգմանիչ" : "Translator"}
          </a>
          <a href="https://shop.royalarm.uk/" className={s.pill}>
            {lang === "hy" ? "Ծրագրեր" : "Software"}
          </a>
          <a href="https://www.royalarm.uk/" className={s.pill}>
            {lang === "hy" ? "Հեղինակ" : "Author"}
          </a>
        </div>

        <div className={s.row}>
          {installPrompt && (
            <button
              type="button"
              className={s.pill}
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
            >
              <Download size={14} /> {t.install}
            </button>
          )}
          <button
            type="button"
            className={s.pill}
            onClick={() => setLang((l) => (l === "hy" ? "en" : "hy"))}
            aria-label="Language"
          >
            <Globe size={14} /> {lang === "hy" ? "Հայ → EN" : "EN → Հայ"}
          </button>
          <AppLauncher buttonClass={s.pill} />
        </div>
      </header>

      <section className={s.hero}>
        <div>
          <h1>{siteName}</h1>
          <p>{t.subtitle}</p>
        </div>

        <form
          className={s.searchBar}
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(input.trim());
          }}
        >
          <Search size={19} style={{ color: "#9bb0c9", flexShrink: 0 }} />
          <input
            className={s.searchInput}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.placeholder}
            aria-label={t.search}
          />
          {input && (
            <button
              type="button"
              className={s.pill}
              onClick={() => {
                setInput("");
                setQuery("");
              }}
              aria-label="Clear"
            >
              <X size={15} />
            </button>
          )}
          <button className={s.goBtn} type="submit">
            {t.search}
          </button>
        </form>

        <div className={s.tabs}>
          {t.tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              className={s.tab}
              aria-pressed={tab === tb.id}
              onClick={() => setTab(tb.id)}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </section>

      <div className={s.status} role="status">
        {loading ? t.loading : items.length === 0 ? t.empty : `${items.length} ${lang === "hy" ? "ֆիլմ / սերիալ" : "titles"}`}
      </div>

      <section className={s.grid}>
        {items.map((item) => (
          <button key={item.id} type="button" className={s.card} onClick={() => setSelected(item)}>
            <div className={s.posterWrap}>
              {item.poster ? (
                <img src={item.poster} alt={item.title} loading="lazy" />
              ) : (
                <Clapperboard size={44} style={{ color: "#475569" }} />
              )}
              <span className={s.badge}>{item.kind === "movie" ? t.movie : t.series}</span>
              {item.freeWatch && <span className={`${s.badge} ${s.freeBadge}`}>{t.free}</span>}
            </div>
            <div className={s.cardBody}>
              <h2 className={s.cardTitle}>{item.title}</h2>
              <div className={s.cardMeta}>
                {[item.year, item.genre, item.cast].filter(Boolean).join(" · ")}
              </div>
              {item.summary && <p className={s.cardSum}>{item.summary}</p>}
            </div>
          </button>
        ))}
      </section>

      {selected && (
        <div className={s.modalBg} onClick={() => setSelected(null)}>
          <div className={s.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {selected.poster ? (
              <img src={selected.poster} alt={selected.title} className={s.modalPoster} />
            ) : (
              <div className={s.modalPoster} style={{ display: "grid", placeItems: "center" }}>
                <Clapperboard size={48} />
              </div>
            )}
            <div className={s.modalBody}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "10px" }}>
                <h2 style={{ margin: 0, fontSize: "22px" }}>{selected.title}</h2>
                <button type="button" className={s.pill} onClick={() => setSelected(null)} aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <div className={s.cardMeta}>
                {[selected.kind === "movie" ? t.movie : t.series, selected.year, selected.genre, selected.cast]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <p style={{ margin: "6px 0", fontSize: "14px", color: "#dbe6f5" }}>
                {selected.video && <iframe title={selected.title} allowFullScreen style={{width:"100%", aspectRatio:"16/9", border:0}} src={"https://www.youtube-nocookie.com/embed/"+selected.video} />}
                {selected.summary || (lang === "hy" ? "Մանրամասները հասանելի են աղբյուրի էջում։" : "Details available on the source page.")}
              </p>
              <div className={s.row} style={{ marginTop: "8px" }}>
                <a href={selected.url} target="_blank" rel="noopener noreferrer" className={s.goBtn} style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  {t.open} <ExternalLink size={14} />
                </a>
                {selected.summary && (
                  <a
                    href={`https://ai.royalarm.uk/translate?q=${encodeURIComponent(selected.summary)}&tl=${lang === "hy" ? "en" : "hy"}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={s.pill}
                  >
                    <Languages size={14} /> {t.translate}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className={s.footer}>
        {siteName} · kinoarm.royalarm.uk &amp; film.royalarm.uk · RoyalArm Network
      </footer>
    </main>
  );
}
