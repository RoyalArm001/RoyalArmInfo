"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Copy,
  ExternalLink,
  Languages,
  Volume2,
  X,
} from "lucide-react";
import AppLauncher from "../app-launcher";
import {
  detectBrowserLang,
  LANG_META,
  LANG_STORAGE_KEY,
  localizeCity,
  SEARCH_I18N,
  SUPPORTED_LANGS,
  type Lang,
} from "../i18n";
import Sky, { Scene } from "../sky";
import s from "../search.module.css";
import t from "./translator.module.css";

const AUTO_LABEL: Record<Lang, string> = {
  hy: "Ավտոմատ հայտնաբերում",
  en: "Auto-detect",
  ru: "Автоопределение",
};

const TR_UI: Record<
  Lang,
  {
    backSearch: string;
    heading: string;
    sub: string;
    srcAria: string;
    swapAria: string;
    dstAria: string;
    placeholder: string;
    listen: string;
    clear: string;
    translating: string;
    emptyOut: string;
    modeOffline: string;
    modeLive: string;
    modeReady: string;
    copy: string;
    copied: string;
    alts: string;
    footer: string;
  }
> = {
  hy: {
    backSearch: "← Որոնում",
    heading: "Թարգմանիչ",
    sub: "Գրելիս տեքստն ուղարկվում է Google Translate-ին։ Մի մուտքագրեք գաղտնի տվյալներ։",
    srcAria: "Ելակետային լեզու",
    swapAria: "Փոխել լեզուները",
    dstAria: "Թիրախ լեզու",
    placeholder: "Գրեք կամ տեղադրեք տեքստը թարգմանելու համար…",
    listen: "Լսել",
    clear: "Մաքրել",
    translating: "Թարգմանվում է…",
    emptyOut: "Թարգմանությունը կհայտնվի այստեղ",
    modeOffline: "Օֆլայն բառարան",
    modeLive: "Առցանց թարգմանություն",
    modeReady: "Պատրաստ է",
    copy: "Պատճենել",
    copied: "Պատճենվեց",
    alts: "Այլ տարբերակներ՝",
    footer: "Գլխավոր էջ",
  },
  en: {
    backSearch: "← Search",
    heading: "Translator",
    sub: "Text is sent to Google Translate as you type. Do not enter sensitive information.",
    srcAria: "Source language",
    swapAria: "Swap languages",
    dstAria: "Target language",
    placeholder: "Type or paste text to translate…",
    listen: "Listen",
    clear: "Clear",
    translating: "Translating…",
    emptyOut: "Translation will appear here",
    modeOffline: "Offline dictionary",
    modeLive: "Online translation",
    modeReady: "Ready",
    copy: "Copy",
    copied: "Copied",
    alts: "Alternatives:",
    footer: "Home",
  },
  ru: {
    backSearch: "← Поиск",
    heading: "Переводчик",
    sub: "При вводе текст отправляется в Google Translate. Не вводите конфиденциальные данные.",
    srcAria: "Исходный язык",
    swapAria: "Поменять языки",
    dstAria: "Целевой язык",
    placeholder: "Введите или вставьте текст для перевода…",
    listen: "Слушать",
    clear: "Очистить",
    translating: "Переводим…",
    emptyOut: "Перевод появится здесь",
    modeOffline: "Офлайн-словарь",
    modeLive: "Онлайн-перевод",
    modeReady: "Готово",
    copy: "Копировать",
    copied: "Скопировано",
    alts: "Другие варианты:",
    footer: "Главная",
  },
};

const LANGS = [
  { code: "auto", label: "Auto" },
  { code: "hy", label: "Հայերեն" },
  { code: "en", label: "English" },
  { code: "ru", label: "Русский" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "fa", label: "فارسی" },
  { code: "ka", label: "ქართული" },
];

const QUICK_LOCAL: Record<string, [string, string, string]> = {
  hello: ["բարև", "hello", "привет"],
  "thank you": ["շնորհակալություն", "thank you", "спасибо"],
  բարև: ["բարև", "hello", "привет"],
  շնորհակալություն: ["շնորհակալություն", "thank you", "спасибо"],
  որոնում: ["որոնում", "search", "поиск"],
  կինո: ["կինո", "cinema", "кино"],
  ծրագիր: ["ծրագիր", "software", "программа"],
  եղանակ: ["եղանակ", "weather", "погода"],
};

function instantOffline(text: string, target: string) {
  const idx = target === "hy" ? 0 : target === "en" ? 1 : target === "ru" ? 2 : -1;
  if (idx === -1) return "";
  const hit = QUICK_LOCAL[text.trim().toLowerCase()];
  return hit ? hit[idx] : "";
}

export default function Translator({ initialLang }: { initialLang?: Lang }) {
  const [uiLang, setUiLang] = useState<Lang>(initialLang ?? "hy");
  const [localRoutes, setLocalRoutes] = useState(false);
  const tr = TR_UI[uiLang];
  const langPrefix = localRoutes ? "/ai" : "";
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState<string>(initialLang ?? "hy");
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [detected, setDetected] = useState("");
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [mode, setMode] = useState<"live" | "offline" | "identity" | "">("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const [wx, setWx] = useState<{ city: string | null; temp: number; day: boolean; scene: Scene }>({
    city: "Երևան",
    temp: 14,
    day: true,
    scene: "partly",
  });

  useEffect(() => {
    const h = window.location.hostname;
    setLocalRoutes(/^\/ai(\/|$)/.test(window.location.pathname) && !h.startsWith("ai."));
    if (!initialLang) {
      const detectedUi = detectBrowserLang();
      setUiLang(detectedUi);
      const p0 = new URLSearchParams(window.location.search);
      if (!p0.get("tl")) setTarget(detectedUi);
    }
    const p = new URLSearchParams(window.location.search);
    const qText = p.get("q") || p.get("text");
    const qTl = p.get("tl");
    if (qText) setText(qText);
    if (qTl && LANGS.some((l) => l.code === qTl && l.code !== "auto")) setTarget(qTl);

    fetch("/api/weather")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setWx(d))
      .catch(() => {});
  }, [initialLang]);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.title = SEARCH_I18N[uiLang].translateTitle;
  }, [uiLang]);

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setOutput("");
      setAlternatives([]);
      setDetected("");
      setMode("");
      return;
    }

    const offlinePre = instantOffline(trimmed, target);
    if (offlinePre) setOutput(offlinePre);

    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed, source, target }),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (ctrl.signal.aborted) return;
        setOutput(data.translated || "");
        setDetected(data.detectedLang || "");
        setAlternatives(data.alternatives ?? []);
        setMode(data.mode || "live");
      } catch {
        if (!ctrl.signal.aborted) {
          setOutput(offlinePre || trimmed);
          setMode("offline");
        }
      } finally {
        if (!ctrl.signal.aborted) setBusy(false);
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [text, source, target]);

  const googleUrl = useMemo(() => {
    const sl = source === "auto" ? "auto" : source;
    return `https://translate.google.com/?sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(target)}&text=${encodeURIComponent(text.trim())}&op=translate`;
  }, [source, target, text]);

  function swap() {
    const nextSrc = target;
    const nextDst = source === "auto" ? detected || "en" : source;
    setSource(nextSrc);
    setTarget(nextDst === "auto" ? "en" : nextDst);
    if (output) setText(output);
  }

  function speak(content: string, lang: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !content) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(content);
    utter.lang = lang === "hy" ? "hy-AM" : lang === "ru" ? "ru-RU" : "en-US";
    window.speechSynthesis.speak(utter);
  }

  function copyOut() {
    if (!output) return;
    navigator.clipboard?.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const isDark = !wx.day || wx.scene === "rain" || wx.scene === "storm";

  return (
    <main
      id="main-content"
      lang={uiLang}
      className={s.page}
      data-scene={wx.scene}
      data-day={String(wx.day)}
      data-dark={String(isDark)}
    >
      <Sky scene={wx.scene} day={wx.day} />

      <header className={s.topbar}>
        <div className={s.topGroup}>
          <a href={`${langPrefix}/${uiLang}`} className={s.pill}>
            <strong style={{fontSize:13}}>{tr.backSearch}</strong>
          </a>
        </div>

        <div className={s.topGroup}>
          <span className={s.pill}>
            <span className={s.hideSm}>{localizeCity(wx.city || "Երևան", uiLang)} ·</span> <strong>{wx.temp}°C</strong>
          </span>
          <a
            href={`${langPrefix}/${SUPPORTED_LANGS[(SUPPORTED_LANGS.indexOf(uiLang) + 1) % SUPPORTED_LANGS.length]}/translate`}
            className={s.pill}
            onClick={() => {
              const next = SUPPORTED_LANGS[(SUPPORTED_LANGS.indexOf(uiLang) + 1) % SUPPORTED_LANGS.length];
              try {
                localStorage.setItem(LANG_STORAGE_KEY, next);
              } catch {}
            }}
          >
            {LANG_META[uiLang].short}
          </a>
          <AppLauncher buttonClass={s.pill} lang={uiLang} light={!isDark} iconOnly />
        </div>
      </header>

      <section className={t.wrap}>
        <div className={t.headerBlock}>
          <h1 className={t.title}>
            <Languages size={34} style={{ color: "var(--accent)" }} /> {tr.heading}
          </h1>
          <p className={t.sub}>{tr.sub}</p>
        </div>

        <div className={t.card}>
          <div className={t.langBar}>
            <select
              aria-label={tr.srcAria}
              className={t.select}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code === "auto" ? AUTO_LABEL[uiLang] : l.label}
                  {l.code === "auto" && detected ? ` (${detected.toUpperCase()})` : ""}
                </option>
              ))}
            </select>

            <button type="button" className={t.swapBtn} aria-label={tr.swapAria} onClick={swap}>
              <ArrowLeftRight size={18} />
            </button>

            <select
              aria-label={tr.dstAria}
              className={t.select}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              {LANGS.filter((l) => l.code !== "auto").map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className={t.panes}>
            <div className={t.pane}>
              <textarea
                className={t.textarea}
                placeholder={tr.placeholder}
                value={text}
                maxLength={4000}
                onChange={(e) => setText(e.target.value)}
              />
              <div className={t.paneFooter}>
                <span>{text.length} / 4000</span>
                <div className={t.tools}>
                  <button
                    type="button"
                    className={t.toolBtn}
                    onClick={() => speak(text, source === "auto" ? detected || "en" : source)}
                  >
                    <Volume2 size={13} /> {tr.listen}
                  </button>
                  {text && (
                    <button type="button" className={t.toolBtn} onClick={() => setText("")}>
                      <X size={13} /> {tr.clear}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className={t.pane}>
              <div className={t.outputText}>
                {busy && !output ? tr.translating : output || tr.emptyOut}
              </div>
              <div className={t.paneFooter}>
                <span>
                  {mode === "offline"
                    ? tr.modeOffline
                    : mode === "live"
                      ? tr.modeLive
                      : tr.modeReady}
                </span>
                <div className={t.tools}>
                  <button type="button" className={t.toolBtn} onClick={() => speak(output, target)}>
                    <Volume2 size={13} /> {tr.listen}
                  </button>
                  <button type="button" className={t.toolBtn} onClick={copyOut}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? tr.copied : tr.copy}
                  </button>
                  <a href={googleUrl} target="_blank" rel="noopener noreferrer" className={t.toolBtn}>
                    Google Translate <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {alternatives.length > 0 && (
            <div className={t.alts}>
              <span>{tr.alts}</span>
              {alternatives.map((a) => (
                <span key={a} className={t.altChip}>
                  {a}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer
        className={s.footer}
        style={{
          textAlign: "center",
          fontSize: 12.5,
          color: "rgba(241, 247, 254, 0.88)",
          textShadow: "0 1px 8px rgba(4, 12, 24, 0.42)",
        }}
      >
        <a href="https://www.royalarm.uk/">{tr.footer}</a>
      </footer>
    </main>
  );
}
