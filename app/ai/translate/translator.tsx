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
import Sky, { Scene } from "../sky";
import s from "../search.module.css";
import t from "./translator.module.css";

const LANGS = [
  { code: "auto", label: "Ավտոմատ հայտնաբերում" },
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

export default function Translator() {
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState("hy");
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
    const p = new URLSearchParams(window.location.search);
    const qText = p.get("q") || p.get("text");
    const qTl = p.get("tl");
    if (qText) setText(qText);
    if (qTl && LANGS.some((l) => l.code === qTl && l.code !== "auto")) setTarget(qTl);

    fetch("/api/weather")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setWx(d))
      .catch(() => {});
  }, []);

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
      lang="hy"
      className={s.page}
      data-scene={wx.scene}
      data-day={String(wx.day)}
      data-dark={String(isDark)}
    >
      <Sky scene={wx.scene} day={wx.day} />

      <header className={s.topbar}>
        <div className={s.topActions}>
          <a href="/" className={s.pill}>
            ← Որոնում
          </a>
          <a href="https://www.royalarm.uk" className={s.pill}>
            Հեղինակ
          </a>
          <a href="https://shop.royalarm.uk" className={s.pill}>
            Ծրագրեր
          </a>
          <a href="https://kinoarm.royalarm.uk" className={s.pill}>
            Կինո
          </a>
        </div>

        <div className={s.topActions}>
          <span className={s.pill}>
            {wx.city || "Երևան"} · {wx.temp}°C
          </span>
          <AppLauncher buttonClass={s.pill} />
        </div>
      </header>

      <section className={t.wrap}>
        <div className={t.headerBlock}>
          <h1 className={t.title}>
            <Languages size={34} style={{ color: "var(--accent)" }} /> RoyalArm Թարգմանիչ
          </h1>
          <p className={t.sub}>
            Գրելիս տեքստն ուղարկվում է Google Translate-ին։ Մի մուտքագրեք գաղտնի տվյալներ։
          </p>
        </div>

        <div className={t.card}>
          <div className={t.langBar}>
            <select
              aria-label="Ելակետային լեզու"
              className={t.select}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                  {l.code === "auto" && detected ? ` (${detected.toUpperCase()})` : ""}
                </option>
              ))}
            </select>

            <button type="button" className={t.swapBtn} aria-label="Փոխել լեզուները" onClick={swap}>
              <ArrowLeftRight size={18} />
            </button>

            <select
              aria-label="Թիրախ լեզու"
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
                placeholder="Գրեք կամ տեղադրեք տեքստը թարգմանելու համար…"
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
                    <Volume2 size={13} /> Լսել
                  </button>
                  {text && (
                    <button type="button" className={t.toolBtn} onClick={() => setText("")}>
                      <X size={13} /> Մաքրել
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className={t.pane}>
              <div className={t.outputText}>
                {busy && !output ? "Թարգմանվում է…" : output || "Թարգմանությունը կհայտնվի այստեղ"}
              </div>
              <div className={t.paneFooter}>
                <span>
                  {mode === "offline"
                    ? "Օֆլայն բառարան"
                    : mode === "live"
                      ? "Առցանց թարգմանություն"
                      : "Պատրաստ է"}
                </span>
                <div className={t.tools}>
                  <button type="button" className={t.toolBtn} onClick={() => speak(output, target)}>
                    <Volume2 size={13} /> Լսել
                  </button>
                  <button type="button" className={t.toolBtn} onClick={copyOut}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? "Պատճենվեց" : "Պատճենել"}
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
              <span>Այլ տարբերակներ՝</span>
              {alternatives.map((a) => (
                <span key={a} className={t.altChip}>
                  {a}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className={s.footer}>
        RoyalArm Թարգմանիչ · Ինտեգրված է RoyalArm Որոնման, Ծրագրերի և Կինո հարթակների հետ
      </footer>
    </main>
  );
}
