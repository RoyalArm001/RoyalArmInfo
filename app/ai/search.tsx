"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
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
  Droplets,
  ExternalLink,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  LocateFixed,
  MapPin,
  Mic,
  MicOff,
  Moon,
  Mountain,
  Newspaper,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
  Wind,
  X,
} from "lucide-react";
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
import { InstallEventCapture, MobileInstallGuide, mobileText, useSearchInstall } from "./mobile-install";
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

type WeatherCard = {
  city: string;
  temp: number;
  feels: number | null;
  wind: number | null;
  humidity: number | null;
  scene: Scene;
  day: boolean;
  min: number | null;
  max: number | null;
};

type RelatedQ = { q: string; a: string; url: string };

const SCENE_IDS: Scene[] = ["clear", "partly", "rain", "snow", "storm", "fog"];
const KIND_IDS: ("" | Kind)[] = [
  "",
  "image",
  "video",
  "news",
  "map",
  "shopping",
  "software",
  "movie",
  "science",
  "code",
  "ref",
  "web",
];

const BROWSER_NAMES: Record<BrowserId, string> = {
  chrome: "Chrome / Brave",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  safari: "Safari",
};

type ThemeMode = "auto" | "dark" | "light";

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
  if (kind === "movie") return <Clapperboard size={13} />;
  if (kind === "science") return <FlaskConical size={13} />;
  if (kind === "news") return <Newspaper size={13} />;
  if (kind === "code") return <Code2 size={13} />;
  if (kind === "ref") return <BookOpen size={13} />;
  if (kind === "image") return <ImageIcon size={13} />;
  if (kind === "video") return <Video size={13} />;
  if (kind === "map") return <MapPin size={13} />;
  if (kind === "shopping") return <ShoppingBag size={13} />;
  return <Globe size={13} />;
}

function SiteFavicon({ host }: { host: string }) {
  const ch = (host || "?").replace(/^www\./, "").charAt(0).toUpperCase();
  const hue = (host || "").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className={s.faviconBadge}
      style={{ background: `hsl(${hue} 58% 42%)` }}
      aria-hidden="true"
    >
      {ch}
    </span>
  );
}

export default function RoyalArmSearch({ initialLang }: { initialLang?: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang ?? "hy");
  const [langOpen, setLangOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>("auto");
  const [showWeatherPill, setShowWeatherPill] = useState(true);
  const t = SEARCH_I18N[lang];

  const [value, setValue] = useState("");
  const [term, setTerm] = useState("");
  const [rawMode, setRawMode] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [original, setOriginal] = useState("");
  const [correctedFrom, setCorrectedFrom] = useState("");
  const [translated, setTranslated] = useState<string | null>(null);
  const [checkedSources, setCheckedSources] = useState(0);
  const [took, setTook] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [cacheHit, setCacheHit] = useState(false);

  const [options, setOptions] = useState<string[]>([]);
  const [completion, setCompletion] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchCollapsed, setSearchCollapsed] = useState(false);

  const [hits, setHits] = useState<Hit[]>([]);
  const [images, setImages] = useState<Hit[]>([]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [weatherCard, setWeatherCard] = useState<WeatherCard | null>(null);
  const [relatedSearches, setRelatedSearches] = useState<string[]>([]);
  const [relatedQuestions, setRelatedQuestions] = useState<RelatedQ[]>([]);
  const [filter, setFilter] = useState<"" | Kind>("");
  const [status, setStatus] = useState<"" | "loading" | "streaming" | "done" | "partial" | "error">("");

  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiMeta, setAiMeta] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiFollowUp, setAiFollowUp] = useState("");

  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);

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
  const [copiedKey, setCopiedKey] = useState("");
  const setup = useSearchInstall();
  const phone = mobileText[lang];
  const installLabel = setup.canPrompt ? phone.install : phone.add;
  const [publicOrigin, setPublicOrigin] = useState("https://ai.royalarm.uk");
  const [localRoutes, setLocalRoutes] = useState(false);
  const langPrefix = localRoutes ? "/ai" : "";
  const translateHref = `${langPrefix}/${lang}/translate`;

  const inputRef = useRef<HTMLInputElement>(null);
  const wxRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const blurTimer = useRef<number | null>(null);

  const q = value.trim();
  const clientFix = useMemo(() => {
    const direct = autocorrect(q);
    return suggestFuzzyCorrection(direct) ?? direct;
  }, [q]);

  const activeScene = sceneOverride ?? weather?.scene ?? "partly";
  const activeDay =
    themeMode === "light"
      ? true
      : themeMode === "dark"
        ? false
        : (dayOverride ?? weather?.day ?? true);
  const isDark =
    themeMode === "dark"
      ? true
      : themeMode === "light"
        ? false
        : !activeDay || activeScene === "rain" || activeScene === "storm";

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
    setSearchCollapsed(false);
    setFilter(defaultFilter);
    setPageNum(1);
    setAiAnswer("");
    setAiError("");
    setAiOpen(false);
    inputRef.current?.blur();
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
    setWeatherCard(null);
    setRelatedSearches([]);
    setRelatedQuestions([]);
    setStatus("");
    setCorrectedFrom("");
    setTranslated(null);
    setMenuOpen(false);
    setSearchCollapsed(false);
    setFilter("");
    setAiAnswer("");
    setAiError("");
    setAiOpen(false);
    syncUrl("");
    inputRef.current?.focus();
  }

  useEffect(() => {
    if (!term) {
      setSearchCollapsed(false);
      return;
    }
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 60) {
        setSearchCollapsed(false);
      } else if (y > 90 && y > lastY + 8) {
        setSearchCollapsed(true);
        setMenuOpen(false);
      } else if (y < lastY - 8) {
        setSearchCollapsed(false);
      }
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [term]);

  useEffect(() => {
    const h = window.location.hostname;
    setLocalRoutes(/^\/ai(\/|$)/.test(window.location.pathname) && !h.startsWith("ai."));
    if (!initialLang) setLang(detectBrowserLang());
    if (h && !h.startsWith("localhost") && !h.startsWith("127.0.0.1")) {
      setPublicOrigin(window.location.origin);
    }
    setBrowserTab(detectBrowser());
    setIsWindows(/Windows NT/i.test(navigator.userAgent));
    setVoiceSupported(Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
    try {
      const savedTheme = localStorage.getItem("ra-search-theme") as ThemeMode | null;
      if (savedTheme === "dark" || savedTheme === "light" || savedTheme === "auto") setThemeMode(savedTheme);
      const savedWx = localStorage.getItem("ra-search-weather-pill");
      if (savedWx === "0") setShowWeatherPill(false);
    } catch {}

    const onGlobalKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (e.key === "/" && tag !== "input" && tag !== "textarea" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSearchCollapsed(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onGlobalKey);

    const applyFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const param = sp.get("q")?.trim() || "";
      const modeParam = sp.get("mode") === "software" ? "software" : sp.get("mode") === "image" ? "image" : "";
      if (param) runSearch(param, false, false, modeParam);
      else {
        setTerm("");
        setStatus("");
      }
    };
    applyFromUrl();
    window.addEventListener("popstate", applyFromUrl);

    return () => {
      window.removeEventListener("keydown", onGlobalKey);
      window.removeEventListener("popstate", applyFromUrl);
      if (blurTimer.current) window.clearTimeout(blurTimer.current);
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  useEffect(() => {
    const closeOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wxOpen && wxRef.current && !wxRef.current.contains(target)) setWxOpen(false);
      if (langOpen && langRef.current && !langRef.current.contains(target)) setLangOpen(false);
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(target)) setSettingsOpen(false);
    };
    const closeEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWxOpen(false);
        setLangOpen(false);
        setSettingsOpen(false);
        setSetupOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeEsc);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeEsc);
    };
  }, [wxOpen, langOpen, settingsOpen]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
  }, [lang, t.pageTitle]);

  function setTheme(next: ThemeMode) {
    setThemeMode(next);
    try {
      localStorage.setItem("ra-search-theme", next);
    } catch {}
  }

  function toggleWeatherPill() {
    setShowWeatherPill((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("ra-search-weather-pill", next ? "1" : "0");
      } catch {}
      return next;
    });
  }

  function selectPlace(city?: (typeof cities)[number]) {
    setSceneOverride(null);
    setDayOverride(null);
    choose({ city });
  }

  function toggleVoice() {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = lang === "ru" ? "ru-RU" : lang === "en" ? "en-US" : "hy-AM";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev: any) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || "";
        if (spoken) runSearch(spoken, false, true, filter);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  // Debounced autocomplete with AbortController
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
    }, 80);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, clientFix, menuOpen]);

  // Progressive NDJSON streaming search
  useEffect(() => {
    if (!term) return;
    const ctrl = new AbortController();
    setStatus("loading");
    setHits([]);
    setImages([]);
    setPanel(null);
    setWeatherCard(null);
    setRelatedSearches([]);
    setRelatedQuestions([]);
    setTranslated(null);
    setHasMore(false);
    setCacheHit(false);

    const applyPayload = (data: any) => {
      if (data.stage === "error") {
        setStatus("error");
        return;
      }
      setHits(Array.isArray(data.hits) ? data.hits : []);
      if (Array.isArray(data.images)) setImages(data.images);
      if (data.panel !== undefined) setPanel(data.panel ?? null);
      if (data.weatherCard !== undefined) setWeatherCard(data.weatherCard ?? null);
      if (Array.isArray(data.relatedSearches)) setRelatedSearches(data.relatedSearches);
      if (Array.isArray(data.relatedQuestions)) setRelatedQuestions(data.relatedQuestions);
      if (data.translated !== undefined) setTranslated(data.translated ?? null);
      if (typeof data.checked === "number") setCheckedSources(data.checked);
      if (typeof data.took === "number") setTook(data.took);
      if (typeof data.hasMore === "boolean") setHasMore(data.hasMore);
      if (typeof data.cacheHit === "boolean") setCacheHit(data.cacheHit);
      if (typeof data.aiAvailable === "boolean") setAiAvailable(data.aiAvailable);
      if (data.corrected) {
        setCorrectedFrom(original || term);
        setValue(data.term);
      }
      setStatus(data.stage === "fast" ? "streaming" : data.partial ? "partial" : "done");
    };

    (async () => {
      try {
        const res = await fetch(`/api/search?stream=1&q=${encodeURIComponent(term)}${rawMode ? "&raw=1" : ""}`, {
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) throw new Error();
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value: chunk, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(chunk, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              applyPayload(JSON.parse(line));
            } catch {}
          }
        }
        if (buffer.trim()) {
          try {
            applyPayload(JSON.parse(buffer));
          } catch {}
        }
      } catch {
        if (!ctrl.signal.aborted) setStatus("error");
      }
    })();

    return () => ctrl.abort();
  }, [term, rawMode, attempt]);

  async function loadMoreResults() {
    if (!term || loadingMore || !hasMore) return;
    const nextPage = pageNum + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&page=${nextPage}${rawMode ? "&raw=1" : ""}`);
      if (!res.ok) return;
      const data = await res.json();
      setHits((prev) => {
        const seen = new Set(prev.map((x) => x.url));
        const extra = (data.hits || []).filter((x: Hit) => !seen.has(x.url));
        return [...prev, ...extra];
      });
      setPageNum(nextPage);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingMore(false);
    }
  }

  async function askAi(followUpText?: string) {
    if (!term || aiLoading) return;
    setAiOpen(true);
    setAiLoading(true);
    setAiError("");
    try {
      const res = await fetch("/api/search/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: term,
          lang,
          followUp: followUpText || undefined,
          sources: hits.slice(0, 8).map((h) => ({ title: h.title, url: h.url, snippet: h.snippet })),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setAiError(data.error || "AI պատասխանը հասանելի չէ։");
      } else {
        setAiAnswer(data.answer || "");
        setAiMeta(`${data.provider} · ${data.model}`);
        setAiFollowUp("");
      }
    } catch {
      setAiError("Չհաջողվեց կապվել AI ծառայության հետ։");
    } finally {
      setAiLoading(false);
    }
  }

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

  function openSetup() {
    if (setup.platform) void setup.install();
    else {
      setSetupStep(0);
      setSetupOpen(true);
    }
  }

  function handleInputChange(nextVal: string) {
    if (nextVal.endsWith(" ") && nextVal.length > value.length) {
      setValue(autocorrect(nextVal.slice(0, -1)) + " ");
    } else {
      setValue(nextVal);
    }
    setMenuOpen(true);
  }

  function renderSearchBox() {
    return (
      <div className={s.searchShell}>
        <form
          className={s.searchBar}
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(options[activeIdx] ?? value, false, true, filter === "image" ? "image" : "");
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
              placeholder={t.placeholder}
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
                if (e.key === "ArrowRight" && ghostRest && inputRef.current?.selectionStart === value.length) {
                  e.preventDefault();
                  setValue(value + ghostRest);
                  return;
                }
                if (!menuOpen || !options.length) return;
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIdx((activeIdx + (e.key === "ArrowDown" ? 1 : options.length - 1) + options.length) % options.length);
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
          {voiceSupported && (
            <button
              type="button"
              className={`${s.iconBtn} ${listening ? s.voiceActive : ""}`}
              aria-label={lang === "ru" ? "Голосовой поиск" : lang === "en" ? "Voice search" : "Ձայնային որոնում"}
              title={lang === "ru" ? "Голосовой поиск" : lang === "en" ? "Voice search" : "Ձայնային որոնում"}
              data-voice-btn="true"
              onClick={toggleVoice}
            >
              {listening ? <MicOff size={17} /> : <Mic size={17} />}
            </button>
          )}
          <button
            type="button"
            className={s.iconBtn}
            aria-label={lang === "ru" ? "Поиск картинок" : lang === "en" ? "Image search" : "Նկարների որոնում"}
            title={lang === "ru" ? "Поиск картинок" : lang === "en" ? "Image search" : "Նկարների որոնում"}
            data-image-search-btn="true"
            onClick={() => {
              if (q) runSearch(q, false, true, "image");
              else {
                setFilter("image");
                inputRef.current?.focus();
              }
            }}
          >
            <Camera size={17} />
          </button>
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
                onClick={() => runSearch(opt, false, true, filter === "image" ? "image" : "")}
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
      data-theme={themeMode}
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
          {showWeatherPill && (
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
                            {weather.elevation == null ? t.weather.unknownElev : t.weather.elev(weather.elevation)}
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
                    </div>
                  </details>
                  <div className={s.wxNote}>
                    {t.weather.srcWeather}{" "}
                    <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
                    {" · "}
                    {t.weather.srcLocation}{" "}
                    <a href="https://www.bigdatacloud.com/" target="_blank" rel="noreferrer">BigDataCloud</a>
                  </div>
                </div>
              )}
            </div>
          )}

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

          <div ref={settingsRef} className={s.langWrap}>
            <button
              type="button"
              className={`${s.pill} ${s.iconPill}`}
              aria-expanded={settingsOpen}
              aria-label={lang === "ru" ? "Настройки" : lang === "en" ? "Settings" : "Կարգավորումներ"}
              data-settings-btn="true"
              onClick={() => setSettingsOpen((v) => !v)}
            >
              <SlidersHorizontal size={15} />
            </button>
            {settingsOpen && (
              <div className={s.settingsPop} role="dialog" aria-label="Search settings">
                <div className={s.settingsLabel}>
                  {lang === "ru" ? "Тема" : lang === "en" ? "Theme" : "Թեմա"}
                </div>
                <div className={s.wxGrid}>
                  {(["auto", "light", "dark"] as ThemeMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={s.wxChip}
                      aria-pressed={themeMode === m}
                      onClick={() => setTheme(m)}
                    >
                      {m === "auto"
                        ? (lang === "ru" ? "Авто" : lang === "en" ? "Auto" : "Ավտո")
                        : m === "light"
                          ? (lang === "ru" ? "Светлая" : lang === "en" ? "Light" : "Բաց")
                          : (lang === "ru" ? "Тёмная" : lang === "en" ? "Dark" : "Մուգ")}
                    </button>
                  ))}
                </div>
                <div className={s.settingsLabel}>
                  {lang === "ru" ? "Виджет погоды" : lang === "en" ? "Weather widget" : "Եղանակի վիջեթ"}
                </div>
                <button type="button" className={s.wxChip} aria-pressed={showWeatherPill} onClick={toggleWeatherPill}>
                  {showWeatherPill
                    ? (lang === "ru" ? "Показывать" : lang === "en" ? "Visible" : "Ցուցադրել")
                    : (lang === "ru" ? "Скрыт" : lang === "en" ? "Hidden" : "Թաքցնել")}
                </button>
              </div>
            )}
          </div>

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
                {SUPPORTED_LANGS.map((code) => (
                  <a
                    key={code}
                    href={`${langPrefix}/${code}${term ? `?q=${encodeURIComponent(term)}` : ""}`}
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
                ))}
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
                  RoyalArm <span className={s.brandAccent}>{t.quick.search}</span>
                </span>
              </button>
            </h1>
            <p className={s.subtitle}>{t.subtitle}</p>
            {renderSearchBox()}
          </div>
        ) : (
          <div>
            <div className={`${s.resultsTop} ${searchCollapsed ? s.resultsTopCollapsed : ""}`}>
              <button type="button" className={s.brandBtn} onClick={resetHome} aria-label={t.quick.home}>
                <Compass size={25} style={{ color: "var(--accent)" }} />
                <span>
                  <span className={s.brandAccent}>{t.quick.search}</span>
                </span>
              </button>
              {searchCollapsed ? (
                <button
                  type="button"
                  className={s.collapsedSearchBtn}
                  data-search-expand-btn="true"
                  aria-label={term}
                  title={term}
                  onClick={() => {
                    setSearchCollapsed(false);
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                >
                  <Search size={18} />
                </button>
              ) : (
                <div className={s.resultsSearchWrap}>{renderSearchBox()}</div>
              )}
            </div>

            <div className={s.tabs} role="tablist" aria-label={t.results.tabsAria}>
              {KIND_IDS.filter((id) => {
                if (id === "") return true;
                if (["image", "video", "news", "map", "shopping", "software", "movie", "science"].includes(id)) {
                  return true;
                }
                return (counts[id] ?? 0) > 0;
              }).map((id) => (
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
              {(status === "loading" || status === "streaming") && <span>{t.results.loading}</span>}
              {status === "error" && <span>{t.results.error}</span>}
              {(status === "done" || status === "partial") && (
                <span>
                  {t.results.summary(hits.length, checkedSources, (took / 1000).toFixed(2))}
                  {cacheHit ? " · cache" : ""}
                </span>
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
              <button type="button" className={s.aiTrigger} onClick={() => askAi()} disabled={!hits.length}>
                <Sparkles size={13} /> {lang === "ru" ? "AI ответ" : lang === "en" ? "AI Summary" : "AI ամփոփում"}
              </button>
            </div>

            {weatherCard && !filter && (
              <div className={s.weatherInstant} aria-label="Weather instant result">
                <WeatherIcon scene={weatherCard.scene} day={weatherCard.day} size={34} />
                <div>
                  <strong>
                    {weatherCard.city} · {weatherCard.temp}°C
                  </strong>
                  <div className={s.weatherInstantSub}>
                    {weatherCard.min != null && weatherCard.max != null && `${weatherCard.min}° / ${weatherCard.max}° · `}
                    {weatherCard.feels != null && `${t.weather.feels(weatherCard.feels)} · `}
                    {weatherCard.wind != null && `${t.weather.wind(weatherCard.wind)} · `}
                    {weatherCard.humidity != null && t.weather.humidity(weatherCard.humidity)}
                  </div>
                </div>
              </div>
            )}

            {aiOpen && (
              <section className={s.aiBox} aria-label="AI grounded summary">
                <div className={s.aiHead}>
                  <span>
                    <Sparkles size={15} /> {lang === "ru" ? "AI ответ по найденным источникам" : lang === "en" ? "Grounded AI Summary" : "AI ամփոփում (ըստ աղբյուրների)"}
                    {aiMeta && <small> · {aiMeta}</small>}
                  </span>
                  <button type="button" className={s.iconBtn} onClick={() => setAiOpen(false)} aria-label="Close AI">
                    <X size={16} />
                  </button>
                </div>
                {aiLoading && <p className={s.aiText}>{lang === "ru" ? "Анализируем источники…" : lang === "en" ? "Analyzing retrieved sources…" : "Վերլուծում ենք աղբյուրները…"}</p>}
                {aiError && <p className={s.aiNote}>{aiError}</p>}
                {aiAnswer && <p className={s.aiText}>{aiAnswer}</p>}
                {aiAvailable && (
                  <form
                    className={s.aiFollowForm}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (aiFollowUp.trim()) askAi(aiFollowUp.trim());
                    }}
                  >
                    <input
                      value={aiFollowUp}
                      onChange={(e) => setAiFollowUp(e.target.value)}
                      placeholder={lang === "ru" ? "Уточнить вопрос…" : lang === "en" ? "Ask a follow-up…" : "Հարցրեք ավելի մանրամասն…"}
                    />
                    <button type="submit" className={s.primaryBtn} disabled={aiLoading}>
                      <ArrowRight size={14} />
                    </button>
                  </form>
                )}
              </section>
            )}

            <div className={`${s.resultsGrid} ${panel ? "" : s.resultsGridFull}`}>
              <div className={s.hitList}>
                {filter === "image" ? (
                  images.length > 0 ? (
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
                    <div className={s.card}>{t.results.empty}</div>
                  )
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
                          {h.thumb && (h.kind === "software" || h.kind === "movie") && (
                            <img src={h.thumb} alt="" className={s.cardThumb} loading="lazy" />
                          )}
                          <div className={s.cardBody}>
                            <div className={s.cardMeta}>
                              <SiteFavicon host={h.host} />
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

                    {status !== "loading" && status !== "streaming" && status !== "error" && visibleHits.length === 0 && (
                      <div className={s.card}>{t.results.empty}</div>
                    )}

                    {!filter && hasMore && (
                      <div className={s.loadMoreWrap}>
                        <button type="button" className={s.pill} onClick={loadMoreResults} disabled={loadingMore}>
                          {loadingMore
                            ? (lang === "ru" ? "Загрузка…" : lang === "en" ? "Loading…" : "Բեռնում…")
                            : (lang === "ru" ? "Показать ещё" : lang === "en" ? "Load more results" : "Բեռնել ավելին")}
                        </button>
                      </div>
                    )}

                    {!filter && relatedQuestions.length > 0 && (
                      <section className={s.relatedSection}>
                        <h3>{lang === "ru" ? "Похожие вопросы" : lang === "en" ? "People also ask" : "Հարակից հարցեր"}</h3>
                        {relatedQuestions.map((rq) => (
                          <details key={rq.q} className={s.relatedQ}>
                            <summary>{rq.q}</summary>
                            <p>{rq.a}</p>
                            <a href={rq.url} target="_blank" rel="noopener noreferrer" className={s.inlineLink}>
                              {rq.url.replace(/^https?:\/\//, "").slice(0, 60)} ↗
                            </a>
                          </details>
                        ))}
                      </section>
                    )}

                    {!filter && relatedSearches.length > 0 && (
                      <section className={s.relatedSection}>
                        <h3>{lang === "ru" ? "Похожие запросы" : lang === "en" ? "Related searches" : "Հարակից որոնումներ"}</h3>
                        <div className={s.relatedChips}>
                          {relatedSearches.map((rs) => (
                            <button
                              key={rs}
                              type="button"
                              className={s.wxChip}
                              onClick={() => runSearch(rs)}
                            >
                              <Search size={12} /> {rs}
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>

              {panel && (
                <aside className={s.panel} aria-label={t.results.panelAria}>
                  {panel.image && <img src={panel.image} alt={panel.title} className={s.panelImg} loading="lazy" />}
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
          const extPage = browserTab === "edge" ? "edge://extensions" : "chrome://extensions";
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
                  <button type="button" className={s.iconBtn} aria-label={t.wizard.close} onClick={() => setSetupOpen(false)}>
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
                    <h3 id="windows-setup-title">{t.wizard.windows.title}</h3>
                    <p>
                      {lang === "en"
                        ? `To make Ctrl+T and "+" open RoyalArm Search in Chrome, Edge, or Brave: extract the ZIP, open ${extPage}, enable Developer mode, and click Load unpacked.`
                        : lang === "ru"
                          ? `Чтобы Ctrl+T и «+» открывали RoyalArm Search в Chrome, Edge или Brave: распакуйте ZIP, откройте ${extPage}, включите режим разработчика и нажмите «Загрузить распакованное».`
                          : `Որպեսզի Ctrl+T-ը և «+»-ը բացեն RoyalArm Search-ը Chrome, Edge կամ Brave-ում՝ բացեք ZIP-ը, մտեք ${extPage}, միացրեք Developer mode և սեղմեք Load unpacked։`}
                    </p>
                    <div className={s.windowsActions}>
                      <a className={s.primaryBtn} href={extensionUrl} download="RoyalArm-Search-NewTab-Extension.zip">
                        <Download size={16} />{" "}
                        {lang === "en" ? "Install RoyalArm Search" : lang === "ru" ? "Установить RoyalArm Search" : "Տեղադրել RoyalArm Search"}
                      </a>
                      <a href={installerUrl} download="Search-Setup.cmd">
                        <Download size={15} /> {t.wizard.windows.download}
                      </a>
                      <a href={installerUrl + "&preview=1"} target="_blank" rel="noopener noreferrer">
                        <Code2 size={15} /> {t.wizard.windows.preview}
                      </a>
                    </div>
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
                      ) : (
                        <p>
                          {browserTab === "safari" ? (
                            <>
                              <b>{t.wizard.safariHintPrefix}</b> Share → <b>{t.wizard.safariHintAction}</b>
                            </>
                          ) : (
                            <>
                              {t.wizard.menuHintPrefix} <b>Install page as app</b> / <b>Add to Home Screen</b>
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {step === 1 && (
                    <div className={s.modalBox}>
                      <span className={s.stepBadge}>{t.wizard.stepOf(2, totalSteps)}</span>
                      <h3>{browserTab === "safari" ? t.wizard.step2SafariTitle : t.wizard.step2Title}</h3>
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
                          <button type="button" className={s.pill} onClick={() => copyValue("startup", settingsStartup)}>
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
                      <h3>{t.wizard.step3Title}</h3>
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
                    <button type="button" className={s.primaryBtn} onClick={() => setSetupStep((n) => Math.min(totalSteps - 1, n + 1))}>
                      {t.wizard.next} <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
    </main>
  );
}
