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
  Headphones,
  Image as ImageIcon,
  Languages,
  Layers,
  LocateFixed,
  MapPin,
  Moon,
  Newspaper,
  PackageSearch,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  Wind,
  X,
} from "lucide-react";
import AppLauncher from "./app-launcher";
import { autocorrect } from "./fixes";
import Sky, { Scene } from "./sky";
import s from "./search.module.css";

type Kind = "web" | "ref" | "science" | "news" | "code" | "software" | "image";
type BrowserId = "chrome" | "edge" | "firefox" | "safari";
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
  { id: "software", label: "Ծրագրեր" },
  { id: "web", label: "Վեբ" },
  { id: "ref", label: "Տեղեկանք" },
  { id: "science", label: "Գիտություն" },
  { id: "news", label: "Լուրեր" },
  { id: "image", label: "Նկարներ" },
  { id: "code", label: "Կոդ" },
];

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

export default function RoyalArmSearch() {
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
  const [setupOpen, setSetupOpen] = useState(false);
  const [browserTab, setBrowserTab] = useState<BrowserId>("chrome");
  const [promptDismissed, setPromptDismissed] = useState(true);
  const [copiedKey, setCopiedKey] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [publicOrigin, setPublicOrigin] = useState("https://ai.royalarm.uk");

  const inputRef = useRef<HTMLInputElement>(null);
  const wxRef = useRef<HTMLDivElement>(null);
  const blurTimer = useRef<number | null>(null);
  const softwareModeRef = useRef(false);
  softwareModeRef.current = softwareMode;

  const q = value.trim();
  const clientFix = useMemo(() => autocorrect(q), [q]);

  const activeScene = sceneOverride ?? weather.scene;
  const activeDay = dayOverride ?? weather.day;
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
    const next = raw ? cleaned : autocorrect(cleaned);
    setOriginal(cleaned);
    setCorrectedFrom(next !== cleaned ? cleaned : "");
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
    if (h && !h.startsWith("localhost") && !h.startsWith("127.0.0.1")) {
      setPublicOrigin(window.location.origin);
    }
    setBrowserTab(detectBrowser());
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

    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    return () => {
      window.removeEventListener("popstate", applyFromUrl);
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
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
    if (!setupOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSetupOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setupOpen]);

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
    }, 120);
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

  async function installPwa() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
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
              aria-label="Որոնում"
              placeholder={
                softwareMode
                  ? "Որոնեք ծրագիր (Chrome, VLC, 7-Zip, VS Code…)"
                  : "Որոնեք վստահելի աղբյուրներում…"
              }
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
                  <span className={s.menuTag}>Ուղղում</span>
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
      lang="hy"
      className={s.page}
      data-scene={activeScene}
      data-day={String(activeDay)}
      data-dark={String(isDark)}
    >
      <Sky scene={activeScene} day={activeDay} />

      <header className={s.topbar}>
        <div className={s.topGroup}>
          <a href="https://www.royalarm.uk" className={s.pill} title="RoyalArm">
            <ArrowLeft size={14} />
            <span>RoyalArm</span>
          </a>
        </div>

        <div className={s.topGroup}>
          <div ref={wxRef} className={s.weatherWrap}>
            <button
              type="button"
              className={s.pill}
              aria-expanded={wxOpen}
              onClick={() => setWxOpen((v) => !v)}
            >
              <WeatherIcon scene={activeScene} day={activeDay} />
              <span className={s.hideSm}>{weather.city || "Երևան"}</span>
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

          <button type="button" className={s.pill} onClick={() => setSetupOpen(true)}>
            <BrowserBadgeIcon size={15} />
            <span className={s.hideSm}>Դարձնել հիմնական</span>
          </button>

          <AppLauncher buttonClass={s.pill} light={!isDark} iconOnly />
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
              Համաշխարհային վստահելի որոնում · Թարգմանիչ · Ծրագրեր · Կինո և Օգնություն
            </p>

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
                <Search size={14} /> Որոնում
              </button>
              <button
                type="button"
                className={`${s.quickChip} ${softwareMode ? s.quickChipActive : ""}`}
                onClick={activateSoftwareSearch}
              >
                <PackageSearch size={14} /> Ծրագրային որոնում
              </button>
              <a href="/translate" className={s.quickChip}>
                <Languages size={14} /> Թարգմանիչ
              </a>
              <a href="https://kinoarm.royalarm.uk" className={s.quickChip}>
                <Clapperboard size={14} /> Կինո
              </a>
              <a href="https://it.royalarm.uk" className={s.quickChip}>
                <Headphones size={14} /> Օգնություն
              </a>
              <a href="https://www.royalarm.uk" className={s.quickChip}>
                <UserCheck size={14} /> Հեղինակ
              </a>
            </div>

            <div className={s.hintRow}>
              <span>
                <span className={s.kbd}>Tab</span> կամ <span className={s.kbd}>→</span>՝ շարունակել տեքստը
              </span>
              <span>Ավտոմատ ուղղում և վստահելի աղբյուրներ</span>
            </div>

            {!promptDismissed && (
              <div className={s.promptBanner}>
                <div className={s.promptInfo}>
                  <BrowserBadgeIcon size={24} />
                  <div className={s.promptText}>
                    <span className={s.promptTitle}>
                      Ընտրեք RoyalArm Search-ը որպես {BROWSER_NAMES[browserTab]}-ի հիմնական որոնիչ
                    </span>
                    <span className={s.promptSub}>
                      Թող բրաուզերը բացելիս և հասցեագոտուց որոնելիս բացվի Ձեր որոնման էջը։
                    </span>
                  </div>
                </div>
                <div className={s.promptActions}>
                  <button type="button" className={s.primaryBtn} onClick={() => setSetupOpen(true)}>
                    Միացնել հիմա
                  </button>
                  <button
                    type="button"
                    className={s.iconBtn}
                    aria-label="Փակել հուշումը"
                    onClick={dismissPrompt}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className={s.resultsTop}>
              <button type="button" className={s.brandBtn} onClick={resetHome} aria-label="Գլխավոր էջ">
                <Compass size={25} style={{ color: "var(--accent)" }} />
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
              {status === "loading" && <span>Որոնում ենք վստահելի հարթակներում…</span>}
              {status === "error" && <span>Չհաջողվեց կապվել որոնման աղբյուրներին։ Փորձեք կրկին։</span>}
              {(status === "done" || status === "partial") && (
                <span>
                  {hits.length} արդյունք · {checkedSources} հարթակ · {(took / 1000).toFixed(2)} վրկ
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
              <a href={`/translate?q=${encodeURIComponent(term)}`} className={s.inlineLink}>
                Թարգմանել →
              </a>
            </div>

            <div className={`${s.resultsGrid} ${panel ? "" : s.resultsGridFull}`}>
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
                    {!filter && images.length >= 2 && (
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
                              {h.engines > 1 && <span>· {h.engines} աղբյուր</span>}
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

      {setupOpen && (
        <div className={s.modalBackdrop} onClick={() => setSetupOpen(false)}>
          <div className={s.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h2>
                <BrowserBadgeIcon size={20} /> Դարձնել հիմնական որոնման էջ
              </h2>
              <button type="button" className={s.iconBtn} aria-label="Փակել" onClick={() => setSetupOpen(false)}>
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
                  onClick={() => setBrowserTab(id)}
                >
                  {BROWSER_NAMES[id]}
                </button>
              ))}
            </div>

            {browserTab === "chrome" && (
              <>
                <div className={s.modalBox}>
                  <h3>1. Chrome-ը բացելիս միանգամից բացվի RoyalArm Search-ը</h3>
                  <ol>
                    <li>Բացեք <code>chrome://settings/onStartup</code>։</li>
                    <li>Ընտրեք <b>Open a specific page or set of pages</b> → <b>Add a new page</b>։</li>
                    <li>Տեղադրեք հղումը և պահպանեք․</li>
                  </ol>
                  <div className={s.copyRow}>
                    <code>{homeUrl}</code>
                    <button type="button" className={s.pill} onClick={() => copyValue("home", homeUrl)}>
                      {copiedKey === "home" ? <Check size={14} /> : <Copy size={14} />}
                      {copiedKey === "home" ? "Պատճենվեց" : "Պատճենել"}
                    </button>
                  </div>
                  <div className={s.copyRow}>
                    <code>chrome://settings/onStartup</code>
                    <button type="button" className={s.pill} onClick={() => copyValue("startup", "chrome://settings/onStartup")}>
                      {copiedKey === "startup" ? <Check size={14} /> : <Copy size={14} />}
                      {copiedKey === "startup" ? "Պատճենվեց" : "Պատճենել"}
                    </button>
                  </div>
                </div>

                <div className={s.modalBox}>
                  <h3>2. Հասցեագոտու հիմնական որոնիչ (OpenSearch)</h3>
                  <ol>
                    <li>Բացեք <code>chrome://settings/searchEngines</code>։</li>
                    <li><b>Site search</b> բաժնում սեղմեք <b>Add</b> և տեղադրեք URL-ը․</li>
                    <li>Կողքի ⋮ մենյուից ընտրեք <b>Make default</b>։</li>
                  </ol>
                  <div className={s.copyRow}>
                    <code>{searchTemplate}</code>
                    <button type="button" className={s.pill} onClick={() => copyValue("tpl", searchTemplate)}>
                      {copiedKey === "tpl" ? <Check size={14} /> : <Copy size={14} />}
                      {copiedKey === "tpl" ? "Պատճենվեց" : "Պատճենել"}
                    </button>
                  </div>
                </div>
              </>
            )}

            {browserTab === "edge" && (
              <div className={s.modalBox}>
                <h3>Microsoft Edge-ում միացնել որպես հիմնական որոնիչ</h3>
                <ol>
                  <li>Բացեք <code>edge://settings/searchEngines</code>։</li>
                  <li>Սեղմեք <b>Add</b> և URL դաշտում տեղադրեք ստորևի հղումը։</li>
                  <li>⋮ մենյուից ընտրեք <b>Make default</b>։</li>
                </ol>
                <div className={s.copyRow}>
                  <code>{searchTemplate}</code>
                  <button type="button" className={s.pill} onClick={() => copyValue("edge", searchTemplate)}>
                    {copiedKey === "edge" ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === "edge" ? "Պատճենվեց" : "Պատճենել"}
                  </button>
                </div>
              </div>
            )}

            {browserTab === "firefox" && (
              <div className={s.modalBox}>
                <h3>Firefox-ում ավտոմատ ավելացում (OpenSearch)</h3>
                <ol>
                  <li>Այս էջում սեղմեք Firefox-ի հասցեագոտու աջ կողմում հայտնվող որոնման պատկերակի <b>+</b> կոճակը։</li>
                  <li>Բացեք <code>about:preferences#search</code> և <b>Default Search Engine</b> ցանկից ընտրեք <b>RoyalArm Search</b>։</li>
                </ol>
                <div className={s.copyRow}>
                  <code>about:preferences#search</code>
                  <button type="button" className={s.pill} onClick={() => copyValue("ff", "about:preferences#search")}>
                    {copiedKey === "ff" ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === "ff" ? "Պատճենվեց" : "Պատճենել"}
                  </button>
                </div>
              </div>
            )}

            {browserTab === "safari" && (
              <div className={s.modalBox}>
                <h3>Safari / iPhone / Mac</h3>
                <ol>
                  <li><b>Mac Safari:</b> Settings → General → <b>Homepage</b> դաշտում տեղադրեք <code>{homeUrl}</code>։</li>
                  <li><b>iPhone / iPad:</b> Share → <b>Add to Home Screen</b> (կբացվի որպես հավելված)։</li>
                </ol>
                <div className={s.copyRow}>
                  <code>{homeUrl}</code>
                  <button type="button" className={s.pill} onClick={() => copyValue("sf", homeUrl)}>
                    {copiedKey === "sf" ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === "sf" ? "Պատճենվեց" : "Պատճենել"}
                  </button>
                </div>
              </div>
            )}

            <div className={s.modalBox}>
              <h3>Տեղադրել որպես առանձին հավելված (PWA)</h3>
              <p>
                Բրաուզերները անվտանգության նպատակով թույլ չեն տալիս կայքին առանց Ձեր համաձայնության փոխել հիմնական որոնիչը, բայց կարող եք տեղադրել RoyalArm Search-ը 1 քլիքով․
              </p>
              {installPrompt ? (
                <button type="button" className={s.primaryBtn} onClick={installPwa}>
                  <Download size={16} /> Տեղադրել RoyalArm Search
                </button>
              ) : (
                <p>
                  Բրաուզերի մենյու (⋮) → <b>Install page as app</b> / <b>Add to Home Screen</b>։
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className={s.footer}>
        RoyalArm Search · Հեղինակ՝ Սիփան Դանիելյան · Որոնում, Թարգմանիչ, Ծրագրեր, Կինո և Օգնություն
      </footer>
    </main>
  );
}
