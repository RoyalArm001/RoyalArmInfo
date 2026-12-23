"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Download,
  ExternalLink,
  Globe2,
  Languages,
  Play,
  Search,
  Share2,
  X,
} from "lucide-react";
import {
  collection,
  filmLink,
  type Language,
  type Film,
} from "../../lib/kino/collection";
import type { KinoTab } from "../../lib/kino/catalog";
import AppLauncher from "../ai/app-launcher";
import s from "./kino.module.css";

type Section = KinoTab | "saved";
type InstallEvent = Event & { prompt: () => Promise<void> };
const storageKey = "kino-saved";
const labels = {
  hy: {
    popular: "Գլխավոր",
    movies: "Ֆիլմեր",
    series: "Սերիալներ",
    armenian: "Հայկական կինո",
    free: "Անվճար դիտում",
    saved: "Իմ ցանկը",
  },
  en: {
    popular: "Home",
    movies: "Movies",
    series: "Series",
    armenian: "Armenian cinema",
    free: "Watch free",
    saved: "My list",
  },
};
function useFeed(tab: Section, lang: Language, q: string, enabled: boolean) {
  const [items, set] = useState<Film[]>([]);
  const [status, report] = useState<"loading" | "done" | "error">("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    set([]);
    if (!enabled) {
      report("done");
      return;
    }
    const request = new AbortController();
    report("loading");
    fetch("/api/kino?" + new URLSearchParams({ tab, lang, q }), {
      signal: request.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!request.signal.aborted) {
          set(data.items);
          report("done");
        }
      })
      .catch(() => {
        if (!request.signal.aborted) report("error");
      });
    return () => request.abort();
  }, [tab, lang, q, enabled, attempt]);
  return { items, status, retry: () => retry((n) => n + 1) };
}

function Poster({ film }: { film: Film }) {
  const [broken, fail] = useState(false);
  return film.poster && !broken ? (
    <img src={film.poster} loading="lazy" alt="" onError={() => fail(true)} />
  ) : (
    <span className={s.missing}>
      <Clapperboard />
      {film.title}
    </span>
  );
}
function Shelf({
  title,
  films,
  wide = false,
  open,
  save,
  saved,
  lang,
  grid = false,
}: {
  title: string;
  films: Film[];
  wide?: boolean;
  open: (film: Film) => void;
  save: (film: Film) => void;
  saved: Film[];
  lang: Language;
  grid?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  const hy = lang === "hy";
  if (!films.length) return null;
  return (
    <section className={s.section}>
      <div className={s.heading}>
        <h2>{title}</h2>
        {!grid && (
          <div className={s.arrows}>
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                aria-label={
                  (dir < 0
                    ? hy
                      ? "Նախորդ"
                      : "Previous"
                    : hy
                      ? "Հաջորդ"
                      : "Next") +
                  " · " +
                  title
                }
                onClick={() =>
                  row.current?.scrollBy({
                    left: dir * row.current.clientWidth * 0.82,
                  })
                }
              >
                {dir < 0 ? <ChevronLeft /> : <ChevronRight />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div
        ref={row}
        className={[s.row, wide ? s.wide : "", grid ? s.grid : ""].join(" ")}
      >
        {films.map((f) => {
          const marked = saved.some((m) => m.id === f.id);
          return (
            <article className={s.card} key={f.id}>
              <button className={s.tile} onClick={() => open(f)}>
                <span className={s.poster}>
                  <Poster film={f} />
                  {f.video && (
                    <>
                      <span className={s.play}>
                        <Play size={14} fill="currentColor" />
                      </span>
                      <span className={s.duration}>
                        {f.minutes} {hy ? "ր" : "min"}
                      </span>
                    </>
                  )}
                </span>
                <strong>{f.title}</strong>
                <small>
                  {[
                    f.year,
                    f.genre ||
                      (f.kind === "movie"
                        ? hy
                          ? "Ֆիլմ"
                          : "Movie"
                        : hy
                          ? "Սերիալ"
                          : "Series"),
                  ]
                    .filter(Boolean)
                    .join("  ·  ")}
                </small>
              </button>
              <button
                className={s.mark}
                onClick={() => save(f)}
                aria-pressed={marked}
                aria-label={labels[lang].saved + " · " + f.title}
              >
                <Bookmark size={17} fill={marked ? "currentColor" : "none"} />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function KinoApp({
  siteName,
  initialLang,
  initialId,
}: {
  siteName: string;
  initialLang: Language;
  initialId?: string;
}) {
  const [lang, setLang] = useState(initialLang);
  const hy = lang === "hy",
    t = labels[lang];
  const films = collection(lang);
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState<Section>("popular");
  const [input, type] = useState(""),
    [query, search] = useState("");
  const [saved, setSaved] = useState<Film[]>([]);
  const [recent, setRecent] = useState<Film[]>([]);
  const [installed, setInstalled] = useState(false);
  const [notice, tell] = useState("");
  const [selected, select] = useState<Film | undefined>(
    films.find((f) => f.id === initialId),
  );
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const home = tab === "popular" && !query;
  const feed = useFeed(tab, lang, query, tab !== "saved");
  const local = useFeed("armenian", lang, "", home);
  const feature = films[slide];
  const featured = films.slice(0, 4);
  const marked = saved.some((f) => f.id === feature.id);
  const other = collection(hy ? "en" : "hy");
  const shortList = films.filter((f, i) =>
    [f.title, other[i].title, f.genre]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const library = saved
    .map((f) => films.find((m) => m.id === f.id) || f)
    .filter((f) => f.title.toLowerCase().includes(query.toLowerCase()));
  const visible = tab === "saved" ? library : feed.items;
  const shorts =
    tab === "popular" || tab === "free" || tab === "movies" ? shortList : [];
  useEffect(() => {
    try {
      function read(key: string): Film[] {
        const list = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(list)
          ? list
              .filter(
                (f) =>
                  f?.id &&
                  typeof f.title === "string" &&
                  /^https:\/\//.test(f.url),
              )
              .map(
                (f) => films.find((m) => m.video && m.video === f.video) || f,
              )
          : [];
      }
      setSaved(read(storageKey));
      setRecent(read("kino-recent"));
    } catch {}
    const params = new URLSearchParams(location.search);
    const section = params.get("tab");
    if (section && Object.hasOwn(labels.hy, section))
      setTab(section as Section);
    const term = params.get("q")?.slice(0, 120) || "";
    type(term);
    search(term);
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const finish = () => {
      setInstall(null);
      setInstalled(true);
    };
    window.addEventListener("appinstalled", finish);
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", finish);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => tell(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const el = dialog.current;
    if (!selected || !el) return;
    el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, [selected]);
  function sync(section: Section, term: string, next = lang) {
    const params = new URLSearchParams();
    if (next === "en") params.set("lang", next);
    if (section !== "popular") params.set("tab", section);
    if (term) params.set("q", term);
    window.history.replaceState(
      null,
      "",
      location.pathname + (params.size ? "?" + params : ""),
    );
  }
  function change(section: Section) {
    sync(section, "");
    setTab(section);
    type("");
    search("");
    window.scrollTo(0, 0);
  }
  function language() {
    const next = hy ? "en" : "hy";
    setLang(next);
    sync(tab, query, next);
  }
  function save(f: Film) {
    const next = saved.some((m) => m.id === f.id)
      ? saved.filter((m) => m.id !== f.id)
      : [f, ...saved];
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      tell(
        hy
          ? "Ցանկը հասանելի է միայն այս էջում"
          : "List available only until you leave",
      );
    }
  }
  async function share(f: Film) {
    const url = f.video
      ? location.origin + location.pathname + filmLink(lang, f.id)
      : f.url;
    try {
      if (navigator.share) await navigator.share({ title: f.title, url });
      else {
        await navigator.clipboard.writeText(url);
        tell(hy ? "Հղումը պատճենվեց" : "Link copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError")
        window.prompt(hy ? "Պատճենեք հղումը" : "Copy link", url);
    }
  }
  function close() {
    select(undefined);
    if (initialId) sync(tab, query);
  }
  function open(f: Film) {
    select(f);
    const next = [f, ...recent.filter((m) => m.id !== f.id)].slice(0, 8);
    setRecent(next);
    try {
      localStorage.setItem("kino-recent", JSON.stringify(next));
    } catch {}
  }
  const props = { lang, saved, open, save };
  const shareButton = (f: Film) => (
    <button
      className={s.round}
      onClick={() => share(f)}
      aria-label={hy ? "Կիսվել" : "Share"}
    >
      <Share2 size={18} />
    </button>
  );
  const toast = notice && (
    <span role="status" className={s.toast}>
      {notice}
    </span>
  );
  return (
    <main className={s.page} id="main-content" lang={lang}>
      <header className={s.header}>
        <button
          className={s.brand}
          onClick={() => change("popular")}
          aria-label={siteName}
        >
          <svg
            viewBox="0 0 36 36"
            width="35"
            height="35"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M3 5a3 3 0 0 1 4.5-2.6L32 16a2.3 2.3 0 0 1 0 4L7.5 33.6A3 3 0 0 1 3 31V22l7-4-7-4Z" />
            <path d="M14 12v12l10-6Z" fill="#0b0c10" />
          </svg>
          {siteName === "KinoArm" ? (
            <>
              Kino<b>Arm</b>
            </>
          ) : (
            <>
              RoyalArm<b>Film</b>
            </>
          )}
        </button>
        <nav>
          {(["popular", "movies", "series", "armenian", "free"] as const).map(
            (id) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => change(id)}
              >
                {t[id]}
              </button>
            ),
          )}
        </nav>
        <div className={s.tools}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(input.trim());
              sync(tab, input.trim());
              window.scrollTo(0, 0);
            }}
          >
            <button aria-label={hy ? "Որոնել" : "Search"}>
              <Search size={18} />
            </button>
            <input
              aria-label={hy ? "Ֆիլմի անվանում" : "Title"}
              spellCheck={false}
              placeholder={hy ? "Որոնել…" : "Search…"}
              maxLength={120}
              value={input}
              onChange={(e) => {
                type(e.target.value);
                if (!e.target.value) {
                  search("");
                  sync(tab, "");
                }
              }}
            />
            {input && (
              <button
                type="button"
                aria-label={hy ? "Մաքրել" : "Clear"}
                onClick={() => {
                  type("");
                  search("");
                  sync(tab, "");
                }}
              >
                <X size={16} />
              </button>
            )}
          </form>
          <button
            className={s.library}
            aria-pressed={tab === "saved"}
            title={t.saved}
            aria-label={t.saved}
            onClick={() => change("saved")}
          >
            <Bookmark size={21} />
            {saved.length > 0 && <sup>{saved.length}</sup>}
          </button>
          <button
            className={s.lang}
            onClick={language}
            aria-label={hy ? "English" : "Հայերեն"}
          >
            <Globe2 size={17} />
            {hy ? "EN" : "ՀՅ"}
          </button>
          <AppLauncher buttonClass={s.launcher} {...{ lang, iconOnly: true }} />
        </div>
      </header>
      {home ? (
        <section className={s.hero}>
          <img
            key={feature.id}
            className={s.scene}
            src={feature.poster}
            alt=""
            fetchPriority="high"
          />
          <div className={s.intro} key={slide}>
            <div className={s.kicker}>
              {hy ? "Խմբագրի ընտրությունը" : "Editor's pick"}
            </div>
            <h1 data-long={feature.title.length > 10}>{feature.title}</h1>
            <div className={s.meta}>
              {feature.year}
              <i />
              {feature.genre}
              <i />
              {feature.minutes} {hy ? "րոպե" : "min"}
              <span>HD</span>
            </div>
            <p>{feature.summary}</p>
            <div className={s.actions}>
              <button className={s.primary} onClick={() => open(feature)}>
                <Play fill="currentColor" size={18} />
                {hy ? "Դիտել հիմա" : "Watch now"}
              </button>
              <button
                className={s.secondary}
                aria-pressed={marked}
                onClick={() => save(feature)}
              >
                {marked ? <Check size={19} /> : <Bookmark size={18} />}{" "}
                {t.saved}
              </button>
              {shareButton(feature)}
            </div>
          </div>
          <div className={s.picker}>
            {featured.map((f, i) => (
              <button
                key={f.id}
                aria-label={f.title}
                aria-pressed={i === slide}
                onClick={() => setSlide(i)}
              >
                <img src={f.poster} alt="" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className={s.category}>
          <button onClick={() => change("popular")}>
            <ArrowLeft size={16} /> {t.popular}
          </button>
          <h1>{query ? "«" + query + "»" : t[tab]}</h1>
          {tab === "saved" && (
            <p>{hy ? "Պահված է այս դիտարկիչում" : "Saved in this browser"}</p>
          )}
        </div>
      )}
      <div className={s.content}>
        {home ? (
          <>
            <Shelf
              {...props}
              wide
              title={hy ? "Դիտեք անվճար" : "Watch for free"}
              films={films.filter((f) => f.id !== feature.id)}
            />
            <Shelf
              {...props}
              title={t.movies}
              films={visible.filter((f) => f.kind === "movie")}
            />
            <Shelf {...props} title={t.armenian} films={local.items} />
            <Shelf
              {...props}
              title={t.series}
              films={visible.filter((f) => f.kind === "series")}
            />
            <Shelf
              {...props}
              title={hy ? "Վերջերս բացված" : "Recently opened"}
              films={recent.map((f) => films.find((m) => m.id === f.id) || f)}
            />
          </>
        ) : (
          <>
            <Shelf
              {...props}
              grid
              wide
              title={hy ? "Դիտել այստեղ" : "Watch here"}
              films={shorts}
            />
            <Shelf
              {...props}
              grid
              title={
                tab === "saved"
                  ? hy
                    ? "Պահված ֆիլմեր"
                    : "Saved titles"
                  : hy
                    ? "Կատալոգ"
                    : "Catalogue"
              }
              films={visible}
            />
          </>
        )}
        {tab !== "saved" && feed.status === "loading" ? (
          <div role="status" className={s.loading}>
            {hy ? "Բեռնում ենք ֆիլմերը…" : "Loading titles…"}
          </div>
        ) : feed.status === "error" && tab !== "saved" ? (
          <button className={s.secondary} onClick={feed.retry}>
            {hy ? "Կրկին փորձել" : "Retry"}
          </button>
        ) : (
          !visible.length &&
          !shorts.length && (
            <div role="status" className={s.empty}>
              <Clapperboard size={38} />
              {tab === "saved" && !query
                ? hy
                  ? "Սեղմեք էջանիշը՝ ֆիլմն այստեղ պահելու համար։"
                  : "Bookmark a film to find it here."
                : hy
                  ? "Արդյունք չկա։ Փորձեք այլ անվանում։"
                  : "No matches. Try another title."}
            </div>
          )
        )}
      </div>
      {selected && (
        <dialog
          ref={dialog}
          className={s.dialog}
          aria-label={selected.title}
          onCancel={close}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div>
            <div className={s.dialogTop}>
              <strong>{siteName}</strong>
              <button aria-label={hy ? "Փակել" : "Close"} onClick={close}>
                <X />
              </button>
            </div>
            {selected.video && (
              <iframe
                allowFullScreen
                allow="autoplay; fullscreen; picture-in-picture"
                src={
                  "https://www.youtube-nocookie.com/embed/" +
                  selected.video +
                  "?autoplay=1"
                }
                title={selected.title}
              />
            )}
            <div className={s.details}>
              {!selected.video && selected.poster && (
                <img src={selected.poster} alt="" />
              )}
              <div>
                <h2>{selected.title}</h2>
                <small>
                  {[selected.year, selected.genre, selected.cast]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <p>{selected.summary}</p>
                <div className={s.actions}>
                  <a
                    className={s.primary}
                    href={selected.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {selected.video ? "YouTube" : hy ? "Աղբյուր" : "Source"}
                    <ExternalLink size={16} />
                  </a>
                  <button
                    aria-label={t.saved}
                    className={s.round}
                    aria-pressed={saved.some((f) => f.id === selected.id)}
                    onClick={() => save(selected)}
                  >
                    <Bookmark size={18} />
                  </button>
                  {shareButton(selected)}
                  {selected.summary && (
                    <a
                      className={s.round}
                      aria-label={hy ? "Թարգմանել" : "Translate"}
                      target="_blank"
                      rel="noopener noreferrer"
                      href={
                        "https://ai.royalarm.uk/translate?tl=" +
                        (hy ? "en" : "hy") +
                        "&q=" +
                        encodeURIComponent(selected.summary)
                      }
                    >
                      <Languages size={18} />
                    </a>
                  )}
                </div>
                {selected.video && (
                  <a
                    className={s.credit}
                    href={
                      "https://studio.blender.org/films/" + selected.id + "/"
                    }
                  >
                    © Blender Foundation · Blender Studio ↗
                  </a>
                )}
              </div>
            </div>
            {toast}
          </div>
        </dialog>
      )}
      {!selected && toast}
      <footer>
        <a href="https://royalarm.uk/">RoyalArm</a>
        <a href="https://ai.royalarm.uk/">{hy ? "Որոնում" : "Search"}</a>
        <a href="https://ai.royalarm.uk/translate">
          {hy ? "Թարգմանիչ" : "Translate"}
        </a>
        <a href="https://shop.royalarm.uk/">{hy ? "Ծրագրեր" : "Software"}</a>
        {!installed && (
          <button
            onClick={() => {
              if (install) {
                install.prompt();
                setInstall(null);
              } else
                tell(
                  hy
                    ? "Դիտարկիչի մենյուից ընտրեք «Ավելացնել հիմնական էկրանին»"
                    : "Select Add to Home Screen in your browser menu",
                );
            }}
          >
            <Download size={16} />
            {hy ? "Տեղադրել" : "Install"}
          </button>
        )}
        <span>
          <a href="https://studio.blender.org/films/">© Blender Foundation</a> ·{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a> ·{" "}
          <a href="https://www.tvmaze.com/">TVmaze</a> ·{" "}
          <a href="https://hy.wikipedia.org/">Wikipedia</a>
        </span>
      </footer>
    </main>
  );
}
