"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clapperboard,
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
  GraduationCap,
  Headphones,
  Image as ImageIcon,
  Languages,
  Layers,
  LocateFixed,
  MapPin,
  Mountain,
  Droplets,
  Moon,
  Newspaper,
  PackageSearch,
  Search,
  ShieldCheck,
  Sun,
  House,
  Wind,
  X,
} from "lucide-react";
import { InstallEventCapture, MobileInstallGuide, mobileText, useSearchInstall } from "./mobile-install";
import AppLauncher from "./app-launcher";
import { autocorrect, suggestFuzzyCorrection } from "./fixes";
import {
  detectBrowserLang,
  LANG_META,
  LANG_STORAGE_KEY,
  localizeCity,
  SEARCH_I18N,
  SUPPORTED_LANGS,
  type BrowserId,
  type Lang,
  type SearchKind as Kind,
} from "./i18n";
import Sky, { Scene } from "./sky";
import { cities, useWeather } from "./use-weather";
import s from "./search.module.css";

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
const SCENE_IDS: Scene[] = ["clear", "partly", "rain", "snow", "storm", "fog"];
const KIND_IDS: ("" | Kind)[] = ["", "software", "web", "ref", "science", "news", "image", "code"];

const BROWSER_NAMES: Record<BrowserId, string> = {
  chrome: "Chrome / Brave",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  safari: "Safari",
};

function detectBrowser(): BrowserId {
  if (typeof navigator === "undefined") return "chrome";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("edg/")) return "edge";
  if (ua.includes("firefox/")) return "firefox";
  if (ua.includes("safari/") && !ua.includes("chrome/") && !ua.includes("chromium/")) return "safari";
  return "chrome";
}

function BrowserBadgeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="3.6" fill="currentColor" />
      <path d="M12 8.4h8.8M8.9 13.8L4.6 6.2M15.1 13.8L10.8 21.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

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
  if (kind === "software") return <PackageSearch size={13} />;
  if (kind === "science") return <FlaskConical size={13} />;
  if (kind === "news") return <Newspaper size={13} />;
  if (kind === "code") return <Code2 size={13} />;
  if (kind === "ref") return <BookOpen size={13} />;
  if (kind === "image") return <ImageIcon size={13} />;
  return <Globe size={13} />;
}

export default function RoyalArmSearch({ initialLang }: { initialLang?: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang ?? "hy");
  const [langOpen, setLangOpen] = useState(false);
  const t = SEARCH_I18N[lang];

  const [value, setValue] = useState("");
  const [term, setTerm] = useState("");
  const [softwareMode, setSoftwareMode] = useState(false);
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

  const { weather, message: wxMessage, failed: wxFailed, choice, choose } = useWeather();
  const rawPlace = weather?.city || choice.city?.name || "";
  const place = rawPlace ? localizeCity(rawPlace, lang) : t.weather.fallbackBtn;
  const [sceneOverride, setSceneOverride] = useState<Scene | null>(null);
  const [dayOverride, setDayOverride] = useState<boolean | null>(null);
  const [wxOpen, setWxOpen] = useState(false);
  const [isWindows, setIsWindows] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupStep, setSetupStep] = useState(0);
  const [browserTab, setBrowserTab] = useState<BrowserId>("chrome");
  const [promptDismissed, setPromptDismissed] = useState(true);
  const [copiedKey, setCopiedKey] = useState("");
  const setup = useSearchInstall();
  const phone = mobileText[lang];
  const installLabel = setup.canPrompt ? phone.install : phone.add;
  const [publicOrigin, setPublicOrigin] = useState("https://ai.royalarm.uk");
  const [localRoutes, setLocalRoutes] = useState(false);
  const langPrefix = localRoutes ? "/ai" : "";
  const translateHref = `${langPrefix}/${lang}/translate`;
  const kinoHref = localRoutes ? "/kino" : "https://kinoarm.royalarm.uk/";
  const learnHref = localRoutes ? "/armeng" : "https://armeng.royalarm.uk/";
  const helpHref = localRoutes ? "/it" : "https://it.royalarm.uk/";
  const shopHref = localRoutes ? "/shop" : "https://shop.royalarm.uk/";

  const inputRef = useRef<HTMLInputElement>(null);
  const wxRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const blurTimer = useRef<number | null>(null);
  const softwareModeRef = useRef(false);
  softwareModeRef.current = softwareMode;

  const q = value.trim();
  const clientFix = useMemo(() => {
    const direct = autocorrect(q);
    return suggestFuzzyCorrection(direct) ?? direct;
  }, [q]);

  const activeScene = sceneOverride ?? weather?.scene ?? "partly";
  const activeDay = dayOverride ?? weather?.day ?? true;
  const isDark = !activeDay || activeScene === "rain" || activeScene === "storm";

  const ghostRest = useMemo(() => {
    if (!value || value.endsWith(" ")) return "";
    const candidate =
      (activeIdx >= 0 && options[activeIdx]) ||
      options.find((opt) => opt.toLowerCase().startsWith(value.toLowerCase()) && opt.length > value.length) ||
      completion;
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

  function runSearch(text: string, raw = false, pushHistory = true, defaultFilter: "" | Kind = "") {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    const direct = raw ? cleaned : autocorrect(cleaned);
    const next = raw ? cleaned : suggestFuzzyCorrection(direct) ?? direct;
    setOriginal(cleaned);
    setCorrectedFrom(next.toLowerCase() !== cleaned.toLowerCase() ? cleaned : "");
    setValue(next);
    setRawMode(raw);
    setMenuOpen(false);
    setFilter(defaultFilter);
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
    setSoftwareMode(false);
    syncUrl("");
    inputRef.current?.focus();
  }

  useEffect(() => {
    const h = window.location.hostname;
    setLocalRoutes(/^\/ai(\/|$)/.test(window.location.pathname) && !h.startsWith("ai."));
    if (!initialLang) {
      setLang(detectBrowserLang());
    }
    if (h && !h.startsWith("localhost") && !h.startsWith("127.0.0.1")) {
      setPublicOrigin(window.location.origin);
    }
    setBrowserTab(detectBrowser());
    setIsWindows(/Windows NT/i.test(navigator.userAgent));
    try {
      setPromptDismissed(localStorage.getItem("ra-default-search-dismissed") === "1");
    } catch {
      setPromptDismissed(false);
    }

    const applyFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const param = sp.get("q")?.trim() || "";
      const modeParam = sp.get("mode") === "software" ? "software" : "";
      if (modeParam) setSoftwareMode(true);
      if (param) runSearch(param, false, false, modeParam);
      else {
        setTerm("");
        setStatus("");
      }
    };
    applyFromUrl();
    window.addEventListener("popstate", applyFromUrl);

    return () => {
      window.removeEventListener("popstate", applyFromUrl);
      if (blurTimer.current) window.clearTimeout(blurTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!wxOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wxRef.current && !wxRef.current.contains(e.target as Node)) setWxOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWxOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [wxOpen]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
  }, [lang, t.pageTitle]);

  useEffect(() => {
    if (!langOpen) return;
    const onDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [langOpen]);

  useEffect(() => {
    if (!setupOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSetupOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setupOpen]);

  function selectPlace(city?: (typeof cities)[number]) {
    setSceneOverride(null);
    setDayOverride(null);
    choose({ city });
  }

  useEffect(() => {
    setOptions([]);
    setCompletion(null);
    setActiveIdx(-1);
    if (!menuOpen || q.length < 2) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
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
    }, 90);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, clientFix, menuOpen]);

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
        const list: Hit[] = data.hits ?? [];
        setHits(list);
        setImages(data.images ?? []);
        setPanel(data.panel ?? null);
        setTranslated(data.translated ?? null);
        setCheckedSources(data.checked ?? 0);
        setTook(data.took ?? 0);
        if (softwareModeRef.current && list.some((h) => h.kind === "software")) {
          setFilter("software");
        }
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

  const homeUrl = `${publicOrigin}/`;
  const searchTemplate = `${publicOrigin}/?q=%s`;

  function copyValue(key: string, val: string) {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 2000);
  }

  function dismissPrompt() {
    setPromptDismissed(true);
    try {
      localStorage.setItem("ra-default-search-dismissed", "1");
    } catch {}
  }

  function openSetup() {
    if (setup.platform) {
      void setup.install();
    } else {
      setSetupStep(0);
      setSetupOpen(true);
    }
  }

  function handleInputChange(nextVal: string) {
    if (nextVal.endsWith(" ") && nextVal.length > value.length) {
      const fixed = autocorrect(nextVal.slice(0, -1)) + " ";
      setValue(fixed);
    } else {
      setValue(nextVal);
    }
    setMenuOpen(true);
  }

  function activateSoftwareSearch() {
    setSoftwareMode((prev) => {
      const next = !prev;
      if (next && q) runSearch(q, false, true, "software");
      else inputRef.current?.focus();
      return next;
    });
  }

  function renderSearchBox() {
    return (
      <div className={s.searchShell}>
        <form
          className={s.searchBar}
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(options[activeIdx] ?? value, false, true, softwareMode ? "software" : "");
          }}
        >
          <Search size={19} style={{ color: "var(--muted)", flexShrink: 0 }} />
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
              aria-label={t.searchAria}
              placeholder={softwareMode ? t.softwarePlaceholder : t.placeholder}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              maxLength={200}
              value={value}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => setMenuOpen(true)}
              onBlur={() => {
                if (blurTimer.current) window.clearTimeout(blurTimer.current);
                blurTimer.current = window.setTimeout(() => setMenuOpen(false), 140);
              }}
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
              aria-label={t.clearAria}
              onClick={() => {
                setValue("");
                inputRef.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          )}
          <button className={s.goBtn} aria-label={t.submitAria}>
            <ArrowRight size={19} />
          </button>
        </form>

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
                onClick={() => runSearch(opt, false, true, softwareMode ? "software" : "")}
              >
                <span className={s.menuItemLeft}>
                  <Search size={14} style={{ opacity: 0.55, flexShrink: 0 }} />
                  <span>{opt}</span>
                </span>
                {opt.toLowerCase() === clientFix.toLowerCase() && clientFix.toLowerCase() !== q.toLowerCase() ? (
                  <span className={s.menuTag}>{t.correctionTag}</span>
                ) : opt.toLowerCase().startsWith(value.toLowerCase()) ? (
                  <span className={s.menuTag}>Tab ⇥</span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <main
      id="main-content"
      lang={lang}
      className={s.page}
      data-scene={activeScene}
      data-day={String(activeDay)}
      data-dark={String(isDark)}
    >
      <InstallEventCapture />
      <Sky scene={activeScene} day={activeDay} />

      <header className={s.topbar}>
        <div className={s.topGroup}>
          <a href="https://www.royalarm.uk" className={s.pill} title={t.quick.home}>
            <ArrowLeft size={14} />
            <span>{t.quick.home}</span>
          </a>
        </div>

        <div className={s.topGroup}>
          <div ref={wxRef} className={s.weatherWrap}>
            <button
              type="button"
              className={`${s.pill} ${s.weatherButton}`}
              aria-expanded={wxOpen}
              aria-controls={wxOpen ? "weather-details" : undefined}
              onClick={() => setWxOpen((v) => !v)}
            >
              {weather ? <WeatherIcon scene={weather.scene} day={weather.day} /> : <MapPin size={15} />}
              <span>{place}</span>
              <strong>{weather ? weather.temp + "°C" : wxFailed ? "—" : "…"}</strong>
            </button>

            {wxOpen && (
              <div className={s.weatherPop} id="weather-details" role="region" aria-label={t.weather.regionAria}>
                {weather ? (
                  <>
                    <div className={s.wxStats}>
                      <div>
                        <div className={s.wxPlace}>
                          <MapPin size={16} /> {place}
                        </div>
                        <div className={s.wxElevation}>
                          <Mountain size={15} />
                          {weather.elevation == null
                            ? t.weather.unknownElev
                            : t.weather.elev(weather.elevation)}
                        </div>
                      </div>
                      <strong>{weather.temp}°C</strong>
                    </div>
                    <div className={s.wxNow}>
                      <span>
                        {t.weather.scenes[weather.scene] || weather.label}
                        {weather.feels != null && ` · ${t.weather.feels(weather.feels)}`}
                      </span>
                      {weather.wind != null && (
                        <span>
                          <Wind size={14} /> {t.weather.wind(weather.wind)}
                        </span>
                      )}
                      {weather.humidity != null && (
                        <span>
                          <Droplets size={14} /> {t.weather.humidity(weather.humidity)}
                        </span>
                      )}
                    </div>
                    <div className={s.wxDays}>
                      {weather.days.map((d, index) => (
                        <div key={d.date} className={s.wxDay}>
                          <div>
                            <b>{index ? t.weather.tomorrow : t.weather.today}</b>
                            <time dateTime={d.date}>
                              {d.date.slice(8)}.{d.date.slice(5, 7)}
                            </time>
                          </div>
                          <div>
                            <WeatherIcon scene={d.scene} day size={19} /> {t.weather.scenes[d.scene] || d.label}
                          </div>
                          <div>
                            <span>
                              {t.weather.min} <b>{d.min}°</b>
                            </span>
                            <span>
                              {t.weather.max} <b>{d.max}°</b>
                            </span>
                          </div>
                          {d.rainChance != null && <span>{t.weather.rainChance(d.rainChance)}</span>}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  !wxFailed && <div role="status">{t.weather.loading}</div>
                )}
                {wxMessage && lang === "hy" && (
                  <div className={s.wxNote} role="status">
                    {wxMessage}
                  </div>
                )}

                <div className={s.wxGrid}>
                  <button
                    type="button"
                    className={s.wxChip}
                    onClick={() => selectPlace()}
                    aria-pressed={!choice.city && weather?.source === "coordinates"}
                  >
                    <LocateFixed size={12} /> {t.weather.myLocation}
                  </button>
                  {cities.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className={s.wxChip}
                      aria-pressed={choice.city?.name === c.name}
                      onClick={() => selectPlace(c)}
                    >
                      <MapPin size={11} /> {localizeCity(c.name, lang)}
                    </button>
                  ))}
                </div>

                <details className={s.wxAppearance}>
                  <summary>{t.weather.bgSettings}</summary>
                  <div className={s.wxGrid}>
                    <button
                      type="button"
                      className={s.wxChip}
                      aria-pressed={sceneOverride == null && dayOverride == null}
                      onClick={() => {
                        setSceneOverride(null);
                        setDayOverride(null);
                      }}
                    >
                      {t.weather.autoWeather}
                    </button>
                    {SCENE_IDS.map((scId) => (
                      <button
                        type="button"
                        key={scId}
                        className={s.wxChip}
                        aria-pressed={sceneOverride === scId}
                        onClick={() => setSceneOverride(scId)}
                      >
                        {t.weather.scenes[scId]}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={s.wxChip}
                      aria-pressed={!activeDay}
                      onClick={() => setDayOverride((v) => !(v ?? weather?.day ?? true))}
                    >
                      {activeDay ? t.weather.day : t.weather.night}
                    </button>
                  </div>
                </details>
                <div className={s.wxNote}>
                  {t.weather.srcWeather}{" "}
                  <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                    Open-Meteo
                  </a>
                  {" · "}
                  {t.weather.srcLocation}{" "}
                  <a href="https://www.bigdatacloud.com/" target="_blank" rel="noreferrer">
                    BigDataCloud
                  </a>
                </div>
              </div>
            )}
          </div>

          {!(setup.platform && setup.installed) && (
            <button
              type="button"
              className={s.pill}
              aria-label={setup.platform ? installLabel : t.makeDefault}
              disabled={setup.pending}
              onClick={openSetup}
            >
              {setup.platform ? <Download size={17} /> : <BrowserBadgeIcon size={15} />}
              <span className={s.hideSm}>{setup.platform ? installLabel : t.makeDefault}</span>
            </button>
          )}

          <div ref={langRef} className={s.langWrap}>
            <button
              type="button"
              className={s.pill}
              aria-expanded={langOpen}
              aria-label={t.langAria}
              onClick={() => setLangOpen((v) => !v)}
            >
              <Globe size={15} />
              <span>{LANG_META[lang].short}</span>
            </button>
            {langOpen && (
              <div className={s.langMenu} role="menu" aria-label={t.langAria}>
                {SUPPORTED_LANGS.map((code) => {
                  const href = `${langPrefix}/${code}${term ? `?q=${encodeURIComponent(term)}` : ""}`;
                  return (
                    <a
                      key={code}
                      href={href}
                      role="menuitem"
                      className={`${s.langOption} ${lang === code ? s.langOptionActive : ""}`}
                      onClick={() => {
                        try {
                          localStorage.setItem(LANG_STORAGE_KEY, code);
                        } catch {}
                        setLang(code);
                        setLangOpen(false);
                      }}
                    >
                      <span>{LANG_META[code].native}</span>
                      <span>{LANG_META[code].short}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <AppLauncher buttonClass={s.pill} lang={lang} light={!isDark} iconOnly />
        </div>
      </header>

      <section className={s.stage}>
        {!term ? (
          <div className={s.home}>
            <h1 style={{ margin: 0, lineHeight: 1 }}>
              <button type="button" className={s.brandBtn} onClick={resetHome}>
                <Compass size={42} style={{ color: "var(--accent)" }} />
                <span>
                  <span className={s.brandAccent}>{t.quick.search}</span>
                </span>
              </button>
            </h1>
            <p className={s.subtitle}>{t.subtitle}</p>

            {renderSearchBox()}

            <div className={s.quickRow}>
              <button
                type="button"
                className={`${s.quickChip} ${!softwareMode ? s.quickChipActive : ""}`}
                onClick={() => {
                  setSoftwareMode(false);
                  inputRef.current?.focus();
                }}
              >
                <Search size={14} /> {t.quick.search}
              </button>
              <button
                type="button"
                className={`${s.quickChip} ${softwareMode ? s.quickChipActive : ""}`}
                onClick={activateSoftwareSearch}
              >
                <PackageSearch size={14} /> {t.quick.software}
              </button>
              <a href={translateHref} className={s.quickChip}>
                <Languages size={14} /> {t.quick.translate}
              </a>
              <a href={kinoHref} className={s.quickChip}>
                <Clapperboard size={14} /> {t.quick.cinema}
              </a>
              <a href={helpHref} className={s.quickChip}>
                <Headphones size={14} /> {t.quick.help}
              </a>
              <a href="https://www.royalarm.uk" className={s.quickChip}>
                <House size={14} /> {t.quick.home}
              </a>
            </div>

            <div className={s.hintRow}>
              <span>
                <span className={s.kbd}>Tab</span> {t.hint.or} <span className={s.kbd}>→</span>
                {t.hint.continueText}
              </span>
              <span>{t.hint.rightBadge}</span>
            </div>

            {setup.platform && !promptDismissed && !setup.installed && !setup.declined && (
              <div className={s.mobilePromo}>
                <img src="/assets/icon-search-192.png" alt="" width={44} height={44} />
                <div className={s.promptText}>
                  <span className={s.promptTitle}>{phone.title}</span>
                  <span className={s.promptSub} aria-live="polite">{setup.pending ? phone.confirm : phone.sub}</span>
                </div>
                <button type="button" className={s.iconBtn} aria-label={t.prompt.close} onClick={dismissPrompt}>
                  <X size={17} />
                </button>
                <button type="button" className={s.primaryBtn} onClick={openSetup} disabled={setup.pending}>
                  <Download size={16} /> {installLabel}
                </button>
              </div>
            )}
            {!setup.platform && !promptDismissed && (
              <div className={s.promptBanner}>
                <div className={s.promptInfo}>
                  <BrowserBadgeIcon size={24} />
                  <div className={s.promptText}>
                    <span className={s.promptTitle}>{t.prompt.title(BROWSER_NAMES[browserTab])}</span>
                    <span className={s.promptSub}>{t.prompt.sub}</span>
                  </div>
                </div>
                <div className={s.promptActions}>
                  <button
                    type="button"
                    className={s.primaryBtn}
                    onClick={() => {
                      setSetupStep(0);
                      setSetupOpen(true);
                    }}
                  >
                    {t.prompt.enableNow}
                  </button>
                  <button type="button" className={s.iconBtn} aria-label={t.prompt.close} onClick={dismissPrompt}>
                    <X size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className={s.resultsTop}>
              <button type="button" className={s.brandBtn} onClick={resetHome} aria-label={t.quick.home}>
                <Compass size={25} style={{ color: "var(--accent)" }} />
                <span>
                  <span className={s.brandAccent}>{t.quick.search}</span>
                </span>
              </button>
              {renderSearchBox()}
            </div>

            <div className={s.tabs} role="tablist" aria-label={t.results.tabsAria}>
              {KIND_IDS.filter((id) => id === "" || (counts[id] ?? 0) > 0).map((id) => (
                <button
                  key={id || "all"}
                  type="button"
                  className={s.tabBtn}
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {id ? <KindIcon kind={id} /> : <Layers size={13} />}
                  {t.kinds[id]} ({counts[id] ?? 0})
                </button>
              ))}
            </div>

            <div className={s.metaBanner} role="status">
              {status === "loading" && <span>{t.results.loading}</span>}
              {status === "error" && <span>{t.results.error}</span>}
              {(status === "done" || status === "partial") && (
                <span>{t.results.summary(hits.length, checkedSources, (took / 1000).toFixed(2))}</span>
              )}
              {correctedFrom && correctedFrom.toLowerCase() !== term.toLowerCase() && (
                <span>
                  · {t.results.corrected(correctedFrom)} →{" "}
                  <button type="button" className={s.inlineLink} onClick={() => runSearch(correctedFrom, true)}>
                    {t.results.searchRaw(correctedFrom)}
                  </button>
                </span>
              )}
              {translated && <span>· {t.results.intl(translated)}</span>}
              <a href={`${translateHref}?q=${encodeURIComponent(term)}`} className={s.inlineLink}>
                {t.results.translateLink}
              </a>
            </div>

            <div className={`${s.resultsGrid} ${panel ? "" : s.resultsGridFull}`}>
              <div className={s.hitList}>
                {filter === "image" ? (
                  <div className={s.imageStrip}>
                    {images.map((img) => (
                      <a
                        key={img.url + img.thumb}
                        href={img.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={s.imageCard}
                      >
                        <img src={img.thumb} alt={img.title} loading="lazy" />
                        <span>{img.title}</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <>
                    {!filter && images.length >= 2 && (
                      <div className={s.imageStrip}>
                        {images.slice(0, 4).map((img) => (
                          <a
                            key={img.url + img.thumb}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={s.imageCard}
                          >
                            <img src={img.thumb} alt={img.title} loading="lazy" />
                            <span>{img.title}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {visibleHits.map((h) => (
                      <article key={h.url} className={s.card}>
                        <div className={s.cardRow}>
                          {h.thumb && h.kind === "software" && (
                            <img src={h.thumb} alt="" className={s.cardThumb} loading="lazy" />
                          )}
                          <div className={s.cardBody}>
                            <div className={s.cardMeta}>
                              <KindIcon kind={h.kind} />
                              <span>{h.host}</span>
                              <span className={s.trustBadge}>
                                <ShieldCheck size={12} /> {h.trust}%
                              </span>
                              {h.date && <span>· {h.date}</span>}
                              {h.engines > 1 && <span>· {t.results.sources(h.engines)}</span>}
                            </div>
                            <a href={h.url} target="_blank" rel="noopener noreferrer" className={s.cardTitle}>
                              {h.title}
                            </a>
                            {h.snippet && <p className={s.cardSnippet}>{h.snippet}</p>}
                          </div>
                        </div>
                      </article>
                    ))}

                    {status !== "loading" && status !== "error" && visibleHits.length === 0 && (
                      <div className={s.card}>{t.results.empty}</div>
                    )}
                  </>
                )}
              </div>

              {panel && (
                <aside className={s.panel} aria-label={t.results.panelAria}>
                  {panel.image && <img src={panel.image} alt={panel.title} className={s.panelImg} />}
                  <div>
                    <h2 className={s.panelTitle}>{panel.title}</h2>
                    {panel.description && <p className={s.panelSub}>{panel.description}</p>}
                  </div>
                  <p className={s.panelExtract}>{panel.extract}</p>
                  <div className={s.panelActions}>
                    {panel.website && (
                      <a href={panel.website} target="_blank" rel="noopener noreferrer" className={s.primaryBtn}>
                        {t.results.officialSite} <ExternalLink size={14} />
                      </a>
                    )}
                    <a href={panel.url} target="_blank" rel="noopener noreferrer" className={s.pill}>
                      {t.results.fullArticle}
                    </a>
                  </div>
                </aside>
              )}
            </div>
          </div>
        )}
      </section>

      {setup.platform && setup.guide && !setup.installed && <MobileInstallGuide lang={lang} setup={setup} />}

      {!setup.platform && setupOpen &&
        (() => {
          const totalSteps = browserTab === "safari" ? 2 : 3;
          const step = Math.min(setupStep, totalSteps - 1);
          const isLast = step === totalSteps - 1;
          const showWindows = isWindows && browserTab !== "safari" && step < 2;
          const installerUrl = "/api/search/windows?lang=" + lang;
          const extensionUrl = "/downloads/RoyalArm-Search-NewTab-Extension.zip";
          const extPage =
            browserTab === "edge"
              ? "edge://extensions"
              : "chrome://extensions";
          const settingsStartup =
            browserTab === "edge"
              ? "edge://settings/startHomeNTP"
              : browserTab === "firefox"
                ? "about:preferences#home"
                : "chrome://settings/onStartup";
          const settingsSearch =
            browserTab === "edge"
              ? "edge://settings/searchEngines"
              : browserTab === "firefox"
                ? "about:preferences#search"
                : "chrome://settings/searchEngines";

          return (
            <div className={s.modalBackdrop} onClick={() => setSetupOpen(false)}>
              <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="setup-title" onClick={(e) => e.stopPropagation()}>
                <div className={s.modalHeader}>
                  <h2 id="setup-title">
                    <BrowserBadgeIcon size={20} /> {t.wizard.title}
                  </h2>
                  <button
                    type="button"
                    className={s.iconBtn}
                    aria-label={t.wizard.close}
                    onClick={() => setSetupOpen(false)}
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className={s.browserTabs} role="tablist">
                  {(["chrome", "edge", "firefox", "safari"] as BrowserId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={s.wxChip}
                      aria-pressed={browserTab === id}
                      onClick={() => {
                        setBrowserTab(id);
                        setSetupStep(0);
                      }}
                    >
                      {BROWSER_NAMES[id]}
                    </button>
                  ))}
                </div>

                {showWindows && (
                  <section className={s.windowsSetup} aria-labelledby="windows-setup-title">
                    <h3 id="windows-setup-title">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path d="M0 0h7.3v7.3H0zM8.7 0H16v7.3H8.7zM0 8.7h7.3V16H0zm8.7 0H16V16H8.7z" />
                      </svg>
                      {t.wizard.windows.title}
                    </h3>
                    <p>
                      {lang === "en"
                        ? `To make Ctrl+T and "+" open RoyalArm Search instantly in Chrome, Edge, or Brave: click Install RoyalArm Search, extract the ZIP, open ${extPage}, enable Developer mode, and click Load unpacked.`
                        : lang === "ru"
                          ? `Чтобы Ctrl+T и кнопка «+» мгновенно открывали RoyalArm Search в Chrome, Edge или Brave: нажмите «Установить RoyalArm Search», распакуйте ZIP, откройте ${extPage}, включите режим разработчика и нажмите «Загрузить распакованное».`
                          : `Որպեսզի Ctrl+T-ը և «+» կոճակը ակնթարթորեն բացեն RoyalArm Search-ը Chrome, Edge կամ Brave բրաուզերներում՝ սեղմեք «Տեղադրել RoyalArm Search», բացեք ZIP արխիվը, մտեք ${extPage}, միացրեք Developer mode-ը և սեղմեք Load unpacked։`}
                    </p>
                    <div className={s.windowsActions}>
                      <a className={s.primaryBtn} href={extensionUrl} download="RoyalArm-Search-NewTab-Extension.zip">
                        <Download size={16} />{" "}
                        {lang === "en"
                          ? "Install RoyalArm Search"
                          : lang === "ru"
                            ? "Установить RoyalArm Search"
                            : "Տեղադրել RoyalArm Search"}
                      </a>
                      <a href={installerUrl} download="Search-Setup.cmd">
                        <Download size={15} /> {t.wizard.windows.download}
                      </a>
                      <a href={installerUrl + "&preview=1"} target="_blank" rel="noopener noreferrer">
                        <Code2 size={15} /> {t.wizard.windows.preview}
                      </a>
                    </div>
                    <p>
                      {lang === "en"
                        ? "Default search engine setup is a separate optional user-approved step (Step 3). No browser policies or registry settings are modified."
                        : lang === "ru"
                          ? "Поиск по умолчанию в адресной строке настраивается отдельно по желанию (Шаг 3). Политики браузера и реестр Windows не изменяются."
                          : "Հասցեագոտու հիմնական որոնիչը կարգավորվում է առանձին՝ ըստ Ձեր ցանկության (Քայլ 3)։ Բրաուզերի քաղաքականություններն ու Windows ռեեստրը չեն փոխվում։"}
                    </p>
                  </section>
                )}

                <div className={s.wizardBody}>
                  {step === 0 && (
                    <div className={s.modalBox}>
                      <span className={s.stepBadge}>{t.wizard.stepOf(1, totalSteps)}</span>
                      <h3>{t.wizard.step1Title}</h3>
                      <p>{t.wizard.step1Text}</p>
                      {setup.canPrompt ? (
                        <button type="button" className={s.primaryBtn} onClick={setup.install}>
                          <Download size={16} /> {t.wizard.installBtn}
                        </button>
                      ) : browserTab === "safari" ? (
                        <p>
                          <b>{t.wizard.safariHintPrefix}</b> Share → <b>{t.wizard.safariHintAction}</b>
                        </p>
                      ) : (
                        <p>
                          {t.wizard.menuHintPrefix} <b>Install page as app</b> / <b>Add to Home Screen</b>
                        </p>
                      )}
                    </div>
                  )}

                  {step === 1 && (
                    <div className={s.modalBox}>
                      <span className={s.stepBadge}>{t.wizard.stepOf(2, totalSteps)}</span>
                      <h3>{browserTab === "safari" ? t.wizard.step2SafariTitle : t.wizard.step2Title}</h3>
                      {showWindows && <strong className={s.manualLabel}>{t.wizard.windows.manual}</strong>}
                      {browserTab === "safari" ? (
                        <ol>
                          <li>{t.wizard.step2SafariLi1}</li>
                          <li>{t.wizard.step2SafariLi2}</li>
                        </ol>
                      ) : (
                        <ol>
                          <li>
                            {t.wizard.step2Li1Prefix} <code>{settingsStartup}</code> {t.wizard.step2Li1Suffix}
                          </li>
                          <li>
                            {t.wizard.step2Li2Prefix} <b>Open a specific page</b> / <b>Custom URL</b>
                          </li>
                          <li>{t.wizard.step2Li3}</li>
                        </ol>
                      )}
                      <div className={s.copyRow}>
                        <code>{homeUrl}</code>
                        <button type="button" className={s.pill} onClick={() => copyValue("home", homeUrl)}>
                          {copiedKey === "home" ? <Check size={14} /> : <Copy size={14} />}
                          {copiedKey === "home" ? t.wizard.copied : t.wizard.copy}
                        </button>
                      </div>
                      {browserTab !== "safari" && (
                        <div className={s.copyRow}>
                          <code>{settingsStartup}</code>
                          <button
                            type="button"
                            className={s.pill}
                            onClick={() => copyValue("startup", settingsStartup)}
                          >
                            {copiedKey === "startup" ? <Check size={14} /> : <Copy size={14} />}
                            {copiedKey === "startup" ? t.wizard.copied : t.wizard.copy}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && browserTab !== "safari" && (
                    <div className={s.modalBox}>
                      <span className={s.stepBadge}>{t.wizard.stepOf(3, totalSteps)}</span>
                      <h3>
                        {lang === "en"
                          ? `${t.wizard.step3Title} (Optional)`
                          : lang === "ru"
                            ? `${t.wizard.step3Title} (по желанию)`
                            : `${t.wizard.step3Title} (ըստ ցանկության)`}
                      </h3>
                      {browserTab === "firefox" ? (
                        <ol>
                          <li>{t.wizard.step3FfLi1}</li>
                          <li>
                            {t.wizard.step3FfLi2Prefix} <code>{settingsSearch}</code> {t.wizard.step3FfLi2Mid}{" "}
                            <b>Search</b>
                          </li>
                        </ol>
                      ) : (
                        <ol>
                          <li>
                            {t.wizard.step2Li1Prefix} <code>{settingsSearch}</code> {t.wizard.step2Li1Suffix}
                          </li>
                          <li>
                            <b>Site search</b> → <b>Add</b> → {t.wizard.step3CrLi2}
                          </li>
                          <li>
                            {t.wizard.step3CrLi3} <b>Make default</b>
                          </li>
                        </ol>
                      )}
                      <div className={s.copyRow}>
                        <code>{searchTemplate}</code>
                        <button type="button" className={s.pill} onClick={() => copyValue("tpl", searchTemplate)}>
                          {copiedKey === "tpl" ? <Check size={14} /> : <Copy size={14} />}
                          {copiedKey === "tpl" ? t.wizard.copied : t.wizard.copy}
                        </button>
                      </div>
                      <div className={s.copyRow}>
                        <code>{settingsSearch}</code>
                        <button type="button" className={s.pill} onClick={() => copyValue("se", settingsSearch)}>
                          {copiedKey === "se" ? <Check size={14} /> : <Copy size={14} />}
                          {copiedKey === "se" ? t.wizard.copied : t.wizard.copy}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className={s.wizardNav}>
                  <button
                    type="button"
                    className={s.pill}
                    disabled={step === 0}
                    style={{ opacity: step === 0 ? 0.45 : 1 }}
                    onClick={() => setSetupStep((n) => Math.max(0, n - 1))}
                  >
                    <ArrowLeft size={14} /> {t.wizard.prev}
                  </button>

                  <div className={s.wizardDots} aria-hidden="true">
                    {Array.from({ length: totalSteps }, (_, i) => (
                      <span key={i} className={`${s.wizardDot} ${i === step ? s.wizardDotActive : ""}`} />
                    ))}
                  </div>

                  {isLast ? (
                    <button type="button" className={s.primaryBtn} onClick={() => setSetupOpen(false)}>
                      <Check size={14} /> {t.wizard.done}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={s.primaryBtn}
                      onClick={() => setSetupStep((n) => Math.min(totalSteps - 1, n + 1))}
                    >
                      {t.wizard.next} <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      <footer className={s.footer}>
        <nav aria-label={t.footerAria}>
          <a href="https://www.royalarm.uk/">
            <House size={16} /> {t.footerHome}
          </a>
          <button
            type="button"
            onClick={() => {
              resetHome();
              window.scrollTo(0, 0);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
          >
            <Search size={16} /> {t.quick.search}
          </button>
          <a href={translateHref}>
            <Languages size={16} /> {t.quick.translate}
          </a>
          <a href={shopHref}>
            <PackageSearch size={16} /> {t.kinds.software}
          </a>
          <a href={kinoHref}>
            <Clapperboard size={16} /> {t.quick.cinema}
          </a>
          <a href={learnHref}>
            <GraduationCap size={16} /> {t.quick.learn}
          </a>
          <a href={helpHref}>
            <Headphones size={16} /> {t.quick.help}
          </a>
        </nav>
      </footer>
    </main>
  );
}
