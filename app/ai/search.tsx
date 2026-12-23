"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Code2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  LocateFixed,
  MapPin,
  Moon,
  Newspaper,
  Puzzle,
  Search,
  ShieldCheck,
  Sun,
  Wind,
  X,
} from "lucide-react";
import { autocorrect } from "./fixes";
import Sky, { Scene } from "./sky";
import s from "./search.module.css";

type Kind = "web" | "ref" | "science" | "news" | "code" | "image";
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
};
type Panel = {
  title: string;
  description?: string;
  extract: string;
  image?: string;
  url: string;
  website?: string;
};
type Weather = {
  city: string | null;
  temp: number;
  feels: number;
  wind: number;
  humidity: number;
  max: number;
  min: number;
  day: boolean;
  scene: Scene;
  label: string;
};

const CITIES = [
  { name: "Երևան", lat: 40.1792, lon: 44.4991 },
  { name: "Գյումրի", lat: 40.7942, lon: 43.8453 },
  { name: "Վանաձոր", lat: 40.8128, lon: 44.4883 },
  { name: "Ջերմուկ", lat: 39.8417, lon: 45.6697 },
];

const SCENES: { id: Scene; label: string }[] = [
  { id: "clear", label: "Պարզ" },
  { id: "partly", label: "Ամպամած" },
  { id: "rain", label: "Անձրև" },
  { id: "snow", label: "Ձյուն" },
  { id: "storm", label: "Ամպրոպ" },
  { id: "fog", label: "Մառախուղ" },
];

const KIND_LABELS: { id: "" | Kind; label: string }[] = [
  { id: "", label: "Բոլորը" },
  { id: "web", label: "Վեբ" },
  { id: "ref", label: "Տեղեկանք" },
  { id: "science", label: "Գիտություն" },
  { id: "news", label: "Լուրեր" },
  { id: "image", label: "Նկարներ" },
  { id: "code", label: "Կոդ" },
];

const EXAMPLES = ["Երևան", "Մարս", "Climate change", "TypeScript generics"];

function WeatherIcon({ scene, day, size = 16 }: { scene: Scene; day: boolean; size?: number }) {
  if (scene === "clear") return day ? <Sun size={size} /> : <Moon size={size} />;
  if (scene === "partly") return day ? <CloudSun size={size} /> : <CloudMoon size={size} />;
  if (scene === "rain") return <CloudRain size={size} />;
  if (scene === "snow") return <CloudSnow size={size} />;
  if (scene === "storm") return <CloudLightning size={size} />;
  if (scene === "fog") return <CloudFog size={size} />;
  return <Cloud size={size} />;
}

function KindIcon({ kind }: { kind: Kind }) {
  if (kind === "science") return <FlaskConical size={13} />;
  if (kind === "news") return <Newspaper size={13} />;
  if (kind === "code") return <Code2 size={13} />;
  if (kind === "ref") return <BookOpen size={13} />;
  if (kind === "image") return <ImageIcon size={13} />;
  return <Globe size={13} />;
}

export default function RoyalArmSearch() {
  const [value, setValue] = useState("");
  const [term, setTerm] = useState("");
  const [rawMode, setRawMode] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [original, setOriginal] = useState("");
  const [correctedFrom, setCorrectedFrom] = useState("");
  const [translated, setTranslated] = useState<string | null>(null);
  const [checkedSources, setCheckedSources] = useState(0);
  const [took, setTook] = useState(0);

  const [options, setOptions] = useState<string[]>([]);
  const [completion, setCompletion] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [menuOpen, setMenuOpen] = useState(false);

  const [hits, setHits] = useState<Hit[]>([]);
  const [images, setImages] = useState<Hit[]>([]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [filter, setFilter] = useState<"" | Kind>("");
  const [status, setStatus] = useState<"" | "loading" | "done" | "partial" | "error">("");

  const [weather, setWeather] = useState<Weather>({
    city: "Երևան",
    temp: 14,
    feels: 13,
    wind: 7,
    humidity: 52,
    max: 17,
    min: 6,
    day: true,
    scene: "partly",
    label: "Մասամբ ամպամած",
  });
  const [sceneOverride, setSceneOverride] = useState<Scene | null>(null);
  const [dayOverride, setDayOverride] = useState<boolean | null>(null);
  const [wxOpen, setWxOpen] = useState(false);
  const [chromeOpen, setChromeOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const q = value.trim();
  const clientFix = useMemo(() => autocorrect(q), [q]);

  const activeScene = sceneOverride ?? weather.scene;
  const activeDay = dayOverride ?? weather.day;
  const isDark = !activeDay || activeScene === "rain" || activeScene === "storm";

  const ghostRest = useMemo(() => {
    if (!value || value.endsWith(" ")) return "";
    const candidate =
      (activeIdx >= 0 && options[activeIdx]) ||
      completion ||
      options.find((opt) => opt.toLowerCase().startsWith(value.toLowerCase()) && opt.length > value.length);
    if (!candidate || !candidate.toLowerCase().startsWith(value.toLowerCase())) return "";
    return candidate.slice(value.length);
  }, [value, activeIdx, options, completion]);

  function syncUrl(nextTerm: string) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextTerm) url.searchParams.set("q", nextTerm);
    else url.searchParams.delete("q");
    if (url.toString() !== window.location.href) window.history.pushState({}, "", url);
  }

  function runSearch(text: string, raw = false, pushHistory = true) {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    const next = raw ? cleaned : autocorrect(cleaned);
    setOriginal(cleaned);
    setCorrectedFrom(next !== cleaned ? cleaned : "");
    setValue(next);
    setRawMode(raw);
    setMenuOpen(false);
    setFilter("");
    if (pushHistory) syncUrl(next);
    if (term === next) setAttempt((n) => n + 1);
    setTerm(next);
  }

  function resetHome() {
    setTerm("");
    setValue("");
    setHits([]);
    setImages([]);
    setPanel(null);
    setStatus("");
    setCorrectedFrom("");
    setTranslated(null);
    setMenuOpen(false);
    syncUrl("");
    inputRef.current?.focus();
  }

  // Sync initial ?q= parameter and browser Back/Forward navigation.
  useEffect(() => {
    const applyFromUrl = () => {
      const param = new URLSearchParams(window.location.search).get("q")?.trim() || "";
      if (param) runSearch(param, false, false);
      else {
        setTerm("");
        setStatus("");
      }
    };
    applyFromUrl();
    window.addEventListener("popstate", applyFromUrl);
    return () => window.removeEventListener("popstate", applyFromUrl);
  }, []);

  // Fetch initial weather based on IP headers / default Yerevan.
  async function loadWeather(url = "/api/weather") {
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      setWeather(data);
    } catch {}
  }

  useEffect(() => {
    loadWeather();
  }, []);

  function locateWeather() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSceneOverride(null);
        setDayOverride(null);
        loadWeather(
          `/api/weather?lat=${pos.coords.latitude.toFixed(4)}&lon=${pos.coords.longitude.toFixed(4)}&city=${encodeURIComponent("Իմ տեղանքը")}`,
        );
      },
      () => {},
      { timeout: 6000 },
    );
  }

  // Live suggestions & inline text continuation while typing.
  useEffect(() => {
    setOptions([]);
    setCompletion(null);
    setActiveIdx(-1);
    if (!menuOpen || q.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/search?suggest=1&q=" + encodeURIComponent(clientFix || q), {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (ctrl.signal.aborted) return;
        const merged = [
          ...(data.fix && data.fix.toLowerCase() !== q.toLowerCase() ? [data.fix] : []),
          ...(clientFix && clientFix.toLowerCase() !== q.toLowerCase() ? [clientFix] : []),
          ...(Array.isArray(data.list) ? data.list : []),
        ];
        const unique = [...new Set(merged)].filter((v) => v.toLowerCase() !== q.toLowerCase()).slice(0, 7);
        setOptions(unique);
        setCompletion(data.completion || null);
      } catch {}
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, clientFix, menuOpen]);

  // Execute global high-trust search.
  useEffect(() => {
    if (!term) return;
    const ctrl = new AbortController();
    setStatus("loading");
    setHits([]);
    setImages([]);
    setPanel(null);
    setTranslated(null);
    fetch(`/api/search?q=${encodeURIComponent(term)}${rawMode ? "&raw=1" : ""}`, {
      signal: ctrl.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (ctrl.signal.aborted) return;
        setHits(data.hits ?? []);
        setImages(data.images ?? []);
        setPanel(data.panel ?? null);
        setTranslated(data.translated ?? null);
        setCheckedSources(data.checked ?? 0);
        setTook(data.took ?? 0);
        if (data.corrected) {
          setCorrectedFrom(original || term);
          setValue(data.term);
        }
        setStatus(data.partial ? "partial" : "done");
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setStatus("error");
      });
    return () => ctrl.abort();
  }, [term, rawMode, attempt]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { "": hits.length, image: images.length };
    for (const h of hits) map[h.kind] = (map[h.kind] ?? 0) + 1;
    return map;
  }, [hits, images]);

  const visibleHits = useMemo(
    () => (filter && filter !== "image" ? hits.filter((h) => h.kind === filter) : hits),
    [hits, filter],
  );

  const searchTemplate =
    typeof window !== "undefined" ? `${window.location.origin}/?q=%s` : "https://ai.royalarm.uk/?q=%s";

  function copyTemplate() {
    navigator.clipboard?.writeText(searchTemplate);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleInputChange(nextVal: string) {
    // Instant word-level autocorrect as soon as user finishes a word with a space.
    if (nextVal.endsWith(" ") && nextVal.length > value.length) {
      const fixed = autocorrect(nextVal.slice(0, -1)) + " ";
      setValue(fixed);
    } else {
      setValue(nextVal);
    }
    setMenuOpen(true);
  }

  function renderSearchBox() {
    return (
      <form
        className={s.searchBar}
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(options[activeIdx] ?? value);
        }}
      >
        <Search size={20} style={{ color: "var(--muted)", flexShrink: 0 }} />
        <div className={s.inputWrap}>
          {ghostRest && (
            <div className={s.ghostMirror} aria-hidden="true">
              <span className={s.ghostTyped}>{value}</span>
              <span className={s.ghostRest}>{ghostRest}</span>
            </div>
          )}
          <input
            ref={inputRef}
            className={s.input}
            aria-label="Որոնում"
            placeholder="Որոնեք աշխարհի վստահելի աղբյուրներում…"
            spellCheck
            autoComplete="off"
            maxLength={200}
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => setMenuOpen(true)}
            onBlur={() => setTimeout(() => setMenuOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMenuOpen(false);
              if (e.key === "Tab" && !e.shiftKey && (ghostRest || options.length)) {
                e.preventDefault();
                const completed = ghostRest ? value + ghostRest : options[Math.max(activeIdx, 0)];
                setValue(completed + " ");
                setActiveIdx(-1);
                return;
              }
              if (
                e.key === "ArrowRight" &&
                ghostRest &&
                inputRef.current?.selectionStart === value.length
              ) {
                e.preventDefault();
                setValue(value + ghostRest);
                return;
              }
              if (!menuOpen || !options.length) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx(
                  (activeIdx + (e.key === "ArrowDown" ? 1 : options.length - 1) + options.length) %
                    options.length,
                );
              }
            }}
          />
        </div>
        {value && (
          <button
            type="button"
            className={s.iconBtn}
            aria-label="Մաքրել"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        )}
        <button className={s.goBtn} aria-label="Որոնել">
          <ArrowRight size={19} />
        </button>

        {menuOpen && options.length > 0 && (
          <div className={s.menu} role="listbox">
            {options.map((opt, idx) => (
              <button
                type="button"
                key={opt}
                role="option"
                aria-selected={activeIdx === idx}
                className={`${s.menuItem} ${activeIdx === idx ? s.menuSelected : ""}`}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => runSearch(opt)}
              >
                <span>{opt}</span>
                {opt.toLowerCase() === clientFix.toLowerCase() && clientFix.toLowerCase() !== q.toLowerCase() ? (
                  <span className={s.menuTag}>Ուղղում</span>
                ) : opt.toLowerCase().startsWith(value.toLowerCase()) ? (
                  <span className={s.menuTag}>Tab ⇥</span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </form>
    );
  }

  return (
    <main
      id="main-content"
      lang="hy"
      className={s.page}
      data-scene={activeScene}
      data-day={String(activeDay)}
      data-dark={String(isDark)}
    >
      <Sky scene={activeScene} day={activeDay} />

      <header className={s.topbar}>
        <div className={s.topActions}>
          <a href="https://royalarm.uk" className={s.pill}>
            ← RoyalArm
          </a>
          <span className={s.pill}>
            <ShieldCheck size={15} style={{ color: "var(--trust)" }} /> Միայն բարձր հավաստիություն
          </span>
        </div>

        <div className={s.topActions}>
          <div className={s.weatherWrap}>
            <button
              type="button"
              className={s.pill}
              aria-expanded={wxOpen}
              onClick={() => setWxOpen((v) => !v)}
            >
              <WeatherIcon scene={activeScene} day={activeDay} />
              <span>{weather.city || "Եղանակ"}</span>
              <strong>{weather.temp}°C</strong>
            </button>

            {wxOpen && (
              <div className={s.weatherPop}>
                <div className={s.wxStats}>
                  <div>
                    <div style={{ fontWeight: 700, color: "var(--ink)" }}>
                      {weather.city || "Ընթացիկ տեղանք"} · {weather.label}
                    </div>
                    <div>
                      <Wind size={12} style={{ display: "inline", verticalAlign: "-2px" }} /> {weather.wind} կմ/ժ ·{" "}
                      {weather.humidity}% · {weather.min}° / {weather.max}°
                    </div>
                  </div>
                  <strong>{weather.temp}°</strong>
                </div>

                <div className={s.wxGrid}>
                  <button type="button" className={s.wxChip} onClick={locateWeather}>
                    <LocateFixed size={12} /> Իմ տեղանքը
                  </button>
                  {CITIES.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className={s.wxChip}
                      aria-pressed={weather.city === c.name && !sceneOverride}
                      onClick={() => {
                        setSceneOverride(null);
                        setDayOverride(null);
                        loadWeather(`/api/weather?lat=${c.lat}&lon=${c.lon}&city=${encodeURIComponent(c.name)}`);
                      }}
                    >
                      <MapPin size={11} /> {c.name}
                    </button>
                  ))}
                </div>

                <div className={s.wxGrid}>
                  {SCENES.map((sc) => (
                    <button
                      type="button"
                      key={sc.id}
                      className={s.wxChip}
                      aria-pressed={activeScene === sc.id}
                      onClick={() => setSceneOverride(sc.id)}
                    >
                      {sc.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={s.wxChip}
                    aria-pressed={!activeDay}
                    onClick={() => setDayOverride((v) => !(v ?? weather.day))}
                  >
                    {activeDay ? "Ցերեկ" : "Գիշեր"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button type="button" className={s.pill} onClick={() => setChromeOpen(true)}>
            <Puzzle size={15} /> Chrome ներդիր
          </button>
        </div>
      </header>

      <section className={s.stage}>
        {!term ? (
          <div className={s.home}>
            <button type="button" className={s.brandBtn} onClick={resetHome}>
              <Compass size={42} style={{ color: "var(--accent)" }} />
              <span>
                RoyalArm <span className={s.brandAccent}>Search</span>
              </span>
            </button>
            <p className={s.subtitle}>
              Համաշխարհային որոնում միայն ստուգված պաշտոնական, գիտական և վստահելի կայքերից
            </p>

            {renderSearchBox()}

            <div className={s.quickRow}>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className={s.quickChip} onClick={() => runSearch(ex)}>
                  {ex} <ArrowUpRight size={14} />
                </button>
              ))}
            </div>

            <div className={s.hintRow}>
              <span>
                <span className={s.kbd}>Tab</span> կամ <span className={s.kbd}>→</span>՝ շարունակել տեքստը
              </span>
              <span>Ավտոմատ ուղղում հայերեն, անգլերեն և ռուսերեն</span>
            </div>
          </div>
        ) : (
          <div>
            <div className={s.resultsTop}>
              <button type="button" className={s.brandBtn} onClick={resetHome} aria-label="Գլխավոր էջ">
                <Compass size={26} style={{ color: "var(--accent)" }} />
                <span>
                  RoyalArm <span className={s.brandAccent}>Search</span>
                </span>
              </button>
              {renderSearchBox()}
            </div>

            <div className={s.tabs} role="tablist" aria-label="Աղբյուրի տեսակ">
              {KIND_LABELS.filter((t) => t.id === "" || (counts[t.id] ?? 0) > 0).map((t) => (
                <button
                  key={t.id || "all"}
                  type="button"
                  className={s.tabBtn}
                  aria-pressed={filter === t.id}
                  onClick={() => setFilter(t.id)}
                >
                  {t.id ? <KindIcon kind={t.id} /> : <Layers size={13} />}
                  {t.label} ({counts[t.id] ?? 0})
                </button>
              ))}
            </div>

            <div className={s.metaBanner} role="status">
              {status === "loading" && <span>Որոնում ենք համաշխարհային վստահելի հարթակներում…</span>}
              {status === "error" && <span>Չհաջողվեց կապվել որոնման աղբյուրներին։ Փորձեք կրկին։</span>}
              {(status === "done" || status === "partial") && (
                <span>
                  Ստուգվեց {checkedSources} համաշխարհային հարթակ ({(took / 1000).toFixed(2)} վրկ) ·{" "}
                  {hits.length} հավաստի արդյունք
                  {status === "partial" ? " · որոշ հարթակներ ժամանակավորապես չպատասխանեցին" : ""}
                </span>
              )}
              {correctedFrom && correctedFrom.toLowerCase() !== term.toLowerCase() && (
                <span>
                  · Ուղղված է «{correctedFrom}»-ից →{" "}
                  <button type="button" className={s.inlineLink} onClick={() => runSearch(correctedFrom, true)}>
                    որոնել «{correctedFrom}»
                  </button>
                </span>
              )}
              {translated && <span>· Միջազգային որոնում՝ «{translated}»</span>}
            </div>

            <div className={s.resultsGrid}>
              <div className={s.hitList}>
                {filter === "image" ? (
                  <div className={s.imageStrip}>
                    {images.map((img) => (
                      <a key={img.url + img.thumb} href={img.url} target="_blank" rel="noopener noreferrer" className={s.imageCard}>
                        <img src={img.thumb} alt={img.title} loading="lazy" />
                        <span>{img.title}</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <>
                    {!filter && images.length > 0 && (
                      <div className={s.imageStrip}>
                        {images.slice(0, 4).map((img) => (
                          <a key={img.url + img.thumb} href={img.url} target="_blank" rel="noopener noreferrer" className={s.imageCard}>
                            <img src={img.thumb} alt={img.title} loading="lazy" />
                            <span>{img.title}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {visibleHits.map((h) => (
                      <article key={h.url} className={s.card}>
                        <div className={s.cardMeta}>
                          <KindIcon kind={h.kind} />
                          <span>{h.host}</span>
                          <span className={s.trustBadge}>
                            <ShieldCheck size={13} /> {h.trust}% վստահելի
                          </span>
                          {h.date && <span>· {h.date}</span>}
                          {h.engines > 1 && <span>· {h.engines} հարթակ</span>}
                        </div>
                        <a href={h.url} target="_blank" rel="noopener noreferrer" className={s.cardTitle}>
                          {h.title}
                        </a>
                        {h.snippet && <p className={s.cardSnippet}>{h.snippet}</p>}
                      </article>
                    ))}

                    {status !== "loading" && status !== "error" && visibleHits.length === 0 && (
                      <div className={s.card}>
                        Հավաստի արդյունք չգտնվեց։ Փորձեք ճշգրտել հարցումը կամ գրել անգլերեն անվանումը։
                      </div>
                    )}
                  </>
                )}
              </div>

              {panel && (
                <aside className={s.panel} aria-label="Համառոտ տեղեկանք">
                  {panel.image && <img src={panel.image} alt={panel.title} className={s.panelImg} />}
                  <div>
                    <h2 className={s.panelTitle}>{panel.title}</h2>
                    {panel.description && <p className={s.panelSub}>{panel.description}</p>}
                  </div>
                  <p className={s.panelExtract}>{panel.extract}</p>
                  <div className={s.panelActions}>
                    {panel.website && (
                      <a href={panel.website} target="_blank" rel="noopener noreferrer" className={s.primaryBtn}>
                        Պաշտոնական կայք <ExternalLink size={14} />
                      </a>
                    )}
                    <a href={panel.url} target="_blank" rel="noopener noreferrer" className={s.pill}>
                      Ամբողջական հոդված ↗
                    </a>
                  </div>
                </aside>
              )}
            </div>
          </div>
        )}
      </section>

      {chromeOpen && (
        <div className={s.modalBackdrop} onClick={() => setChromeOpen(false)}>
          <div className={s.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h2>
                <Puzzle size={20} style={{ color: "var(--accent)" }} /> Միացնել Google Chrome-ին
              </h2>
              <button type="button" className={s.iconBtn} aria-label="Փակել" onClick={() => setChromeOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className={s.modalBox}>
              <h3>1. Chrome Նոր Ներդիր (Weather Tab Search)</h3>
              <p>
                Ներբեռնեք Chrome ընդլայնումը, որպեսզի ամեն նոր բացվող ներդիրում (New Tab) բացվի RoyalArm
                Search-ի եղանակային դիզայնով էջը և արագ <code>ra</code> հրամանը հասցեագոտում։
              </p>
              <a href="/downloads/royalarm-search-chrome-tab.zip" download className={s.primaryBtn}>
                <Download size={16} /> Ներբեռնել Chrome Tab ընդլայնումը (.zip)
              </a>
              <ol>
                <li>Բացեք արխիվը (Extract) որևէ պանակում։</li>
                <li>
                  Chrome-ում բացեք <code>chrome://extensions</code> և միացրեք <b>Developer mode</b>։
                </li>
                <li>
                  Սեղմեք <b>Load unpacked</b> և ընտրեք պանակը։
                </li>
              </ol>
            </div>

            <div className={s.modalBox}>
              <h3>2. Chrome Հասցեագոտու Որոնիչ (Tab-to-Search)</h3>
              <p>
                OpenSearch-ն արդեն միացված է այս էջում։ Կարող եք նաև ավելացնել որպես հիմնական որոնիչ{" "}
                <code>chrome://settings/searchEngines</code> բաժնում.
              </p>
              <div className={s.copyRow}>
                <code>{searchTemplate}</code>
                <button type="button" className={s.pill} onClick={copyTemplate}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Պատճենված է" : "Պատճենել"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className={s.footer}>
        RoyalArm Search · Համաշխարհային ստուգված աղբյուրներ, գիտական շտեմարաններ, պաշտոնական կայքեր և կենդանի եղանակ
      </footer>
    </main>
  );
}
