"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SelectedLanguage } from "../stateMachine";

export const LANGUAGE_STORAGE_KEY = "sd-portfolio-lang";

export interface LanguageOption {
  /** Internal locale identifier (hy | en | ru). */
  locale: SelectedLanguage;
  /** Visible display code (AM for Armenian, EN for English, RU for Russian). */
  code: "AM" | "EN" | "RU";
  label: string;
  flagSrc: string;
  ariaLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    locale: "hy",
    code: "AM",
    label: "Հայերեն",
    flagSrc: "/assets/flags/am.svg",
    ariaLabel: "Armenian — Հայերեն (AM)",
  },
  {
    locale: "en",
    code: "EN",
    label: "English",
    flagSrc: "/assets/flags/en.svg",
    ariaLabel: "English (EN)",
  },
  {
    locale: "ru",
    code: "RU",
    label: "Русский",
    flagSrc: "/assets/flags/ru.svg",
    ariaLabel: "Russian — Русский (RU)",
  },
];

interface MonitorLanguageUIProps {
  onSelect: (locale: SelectedLanguage) => void;
  variant?: "monitor" | "fallback";
}

export default function MonitorLanguageUI({
  onSelect,
  variant = "monitor",
}: MonitorLanguageUIProps) {
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [chosen, setChosen] = useState<SelectedLanguage | null>(null);
  const [closing, setClosing] = useState(false);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    // Auto-focus first option once rendered for instant keyboard navigation.
    const id = window.setTimeout(() => {
      if (variant === "monitor" && btnRefs.current[0]) {
        btnRefs.current[0].focus({ preventScroll: true });
      }
    }, 350);
    return () => window.clearTimeout(id);
  }, [variant]);

  const handleChoose = (locale: SelectedLanguage) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setChosen(locale);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
    } catch {
      // ignore storage quota/privacy restrictions
    }
    // 1) Highlight selected flag & confirmation badge (0–520ms)
    // 2) Smoothly close the language window (520–760ms)
    // 3) Trigger the server restart sequence (760ms)
    const tClose = window.setTimeout(() => setClosing(true), 520);
    const tDone = window.setTimeout(() => onSelect(locale), 760);
    timersRef.current.push(tClose, tDone);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = (focusedIdx + 1) % LANGUAGE_OPTIONS.length;
      setFocusedIdx(next);
      btnRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prev = (focusedIdx - 1 + LANGUAGE_OPTIONS.length) % LANGUAGE_OPTIONS.length;
      setFocusedIdx(prev);
      btnRefs.current[prev]?.focus();
    }
  };

  return (
    <div
      className={`sd-lang-os ${variant === "fallback" ? "is-fallback" : "is-monitor"} ${
        closing ? "is-closing" : ""
      }`}
      role="dialog"
      aria-modal="false"
      aria-label="System initialization language selection"
      data-language-selection-panel="true"
      data-lang-variant={variant}
      data-lang-chosen={chosen ?? ""}
      data-lang-closing={String(closing)}
      onKeyDown={handleKeyDown}
    >
      <div className="sd-lang-os-head">
        <span className="sd-lang-os-dot" aria-hidden="true" />
        <span className="sd-lang-os-sys">ROYALARM // SYSTEM INITIALIZATION</span>
        <span className="sd-lang-os-state" aria-hidden="true">
          {chosen ? "CONFIRMED" : "WAIT"}
        </span>
      </div>

      <div className="sd-lang-os-titles">
        <p className="sd-lang-os-title-en">SELECT LANGUAGE</p>
        <p className="sd-lang-os-title-hy" lang="hy">ԸՆՏՐԵՔ ԼԵԶՈՒՆ</p>
        <p className="sd-lang-os-title-ru" lang="ru">ВЫБЕРИТЕ ЯЗЫК</p>
      </div>

      <div className="sd-lang-os-grid" role="group" aria-label="Available languages">
        {LANGUAGE_OPTIONS.map((opt, idx) => {
          const isSelected = chosen === opt.locale;
          const isActive = focusedIdx === idx;
          return (
            <button
              key={opt.locale}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              className={`sd-lang-card ${isSelected ? "is-selected" : ""} ${
                isActive ? "is-active" : ""
              }`}
              data-lang-select={opt.locale}
              data-lang-code={opt.code}
              aria-label={opt.ariaLabel}
              aria-pressed={isSelected}
              onMouseEnter={() => setFocusedIdx(idx)}
              onFocus={() => setFocusedIdx(idx)}
              onClick={() => handleChoose(opt.locale)}
            >
              <span className="sd-lang-indicator" aria-hidden="true" />
              <span className="sd-lang-flag-wrap" aria-hidden="true">
                <img
                  src={opt.flagSrc}
                  alt=""
                  className="sd-lang-flag"
                  width={48}
                  height={32}
                  draggable={false}
                />
              </span>
              <span className="sd-lang-code">{opt.code}</span>
              <span className="sd-lang-name" lang={opt.locale}>
                {opt.label}
              </span>
              {isSelected && (
                <span className="sd-lang-confirmed-badge" role="status" aria-live="polite">
                  {opt.locale === "hy"
                    ? "✓ ՀԱՍՏԱՏՎԵՑ"
                    : opt.locale === "ru"
                      ? "✓ ОК"
                      : "✓ OK"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="sd-lang-os-foot" aria-hidden="true">
        <span>LOCALE: {(chosen ?? LANGUAGE_OPTIONS[focusedIdx].locale).toUpperCase()}</span>
        <span>CLICK OR ENTER TO INITIALIZE</span>
      </div>
    </div>
  );
}
