"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { useRevealInView } from "../shared/useRevealInView";
import {
  INFO_FIELDS,
  PROFILE_BIO,
  PROFILE_NAME,
  PROFILE_PORTRAIT_SRC,
  SPECIALIZATIONS,
} from "./data";
import "./profile.css";

interface ProfileSectionProps {
  lang: WelcomeLang;
}

const CHAR_DELAY_MS = 18;
const PARAGRAPH_PAUSE_CHARS = 0;

export default function ProfileSection({ lang }: ProfileSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useRevealInView(sectionRef);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [typedCount, setTypedCount] = useState(0);

  const paragraphs = PROFILE_BIO[lang];
  const fullText = useMemo(() => paragraphs.join("\n\n"), [paragraphs]);
  const fullChars = useMemo(() => Array.from(fullText), [fullText]);
  const splitIndex = useMemo(
    () => Array.from(paragraphs[0]).length + 2 + PARAGRAPH_PAUSE_CHARS,
    [paragraphs],
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!inView) return;
    if (prefersReduced) {
      setTypedCount(fullChars.length);
      return;
    }

    setTypedCount(0);
    let cancelled = false;
    let rafId = 0;
    const startAt = performance.now();
    let lastCount = -1;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = Math.max(0, now - startAt);
      const nextCount = Math.min(fullChars.length, Math.floor(elapsed / CHAR_DELAY_MS) + 1);
      if (nextCount !== lastCount) {
        lastCount = nextCount;
        setTypedCount(nextCount);
      }
      if (nextCount < fullChars.length) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [inView, prefersReduced, fullChars]);

  const p1Chars = useMemo(() => Array.from(paragraphs[0]), [paragraphs]);
  const visibleP1 = fullChars.slice(0, Math.min(typedCount, p1Chars.length)).join("");
  const visibleP2 =
    typedCount > splitIndex
      ? fullChars.slice(splitIndex, typedCount).join("")
      : "";
  const isTypingP1 = inView && typedCount < p1Chars.length;
  const isTypingP2 = inView && typedCount >= p1Chars.length;

  return (
    <section
      ref={sectionRef}
      id="about"
      className="sd-p-section"
      aria-label="Personal profile"
      data-profile-section="true"
      data-profile-lang={lang}
      data-typing-done={String(typedCount >= fullChars.length)}
    >
      <div className="sd-p-inner">
        <div className="sd-p-grid">
          {/* LEFT COLUMN — ABOUT ME */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="sd-p-card sd-p-about"
          >
            <span className="sd-p-kicker">
              <span className="sd-p-prompt">&gt;</span> WHO_AM_I
            </span>

            <h2 className="sd-p-name" lang={lang}>
              {PROFILE_NAME[lang]}
            </h2>

            <div className="sd-p-rule" aria-hidden="true" />

            <div className="sd-p-bio" lang={lang} aria-hidden="true">
              <p className="sd-p-bio-line">
                {visibleP1}
                {isTypingP1 && <span className="sd-p-caret" />}
              </p>
              <p className="sd-p-bio-line sd-p-bio-second">
                {visibleP2}
                {isTypingP2 && <span className="sd-p-caret" />}
              </p>
              {/* Invisible full-length sizer prevents vertical layout shift during typing */}
              <div className="sd-p-bio-sizer">
                <p>{paragraphs[0]}</p>
                <p>{paragraphs[1]}</p>
              </div>
            </div>

            <div className="sr-only" lang={lang}>
              <p>{paragraphs[0]}</p>
              <p>{paragraphs[1]}</p>
            </div>
          </motion.article>

          {/* CENTER COLUMN — PORTRAIT */}
          <motion.figure
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="sd-p-portrait-col"
          >
            <div className="sd-p-id-frame">
              {/* Thin turquoise technical corner brackets */}
              <span className="sd-p-brk sd-p-brk-tl" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-tr" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-bl" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-br" aria-hidden="true" />

              <div className="sd-p-id-head" aria-hidden="true">
                <span>ID // SD-01</span>
                <span className="sd-p-id-indicator">
                  <span className="sd-p-dot" />
                  ACTIVE
                </span>
              </div>

              <div className="sd-p-portrait-stage">
                <div className="sd-p-portrait-glow" aria-hidden="true" />

                {PROFILE_PORTRAIT_SRC ? (
                  <img
                    src={PROFILE_PORTRAIT_SRC}
                    alt={PROFILE_NAME[lang]}
                    className="sd-p-portrait-img"
                  />
                ) : (
                  <div
                    className="sd-p-placeholder"
                    role="img"
                    aria-label={`${PROFILE_NAME[lang]} portrait placeholder`}
                  >
                    <svg
                      viewBox="0 0 220 260"
                      className="sd-p-silhouette"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="sdPortraitGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="rgba(85, 201, 165, 0.28)" />
                          <stop offset="55%" stopColor="rgba(125, 137, 153, 0.2)" />
                          <stop offset="100%" stopColor="rgba(10, 16, 24, 0.08)" />
                        </linearGradient>
                      </defs>
                      {/* Subtle technical reticle circles */}
                      <circle
                        cx="110"
                        cy="98"
                        r="62"
                        fill="none"
                        stroke="rgba(85, 201, 165, 0.14)"
                        strokeWidth="1"
                        strokeDasharray="3 6"
                      />
                      <line
                        x1="28"
                        y1="98"
                        x2="192"
                        y2="98"
                        stroke="rgba(26, 36, 50, 0.72)"
                        strokeWidth="1"
                      />
                      <line
                        x1="110"
                        y1="20"
                        x2="110"
                        y2="246"
                        stroke="rgba(26, 36, 50, 0.72)"
                        strokeWidth="1"
                      />
                      {/* Clean geometric portrait silhouette */}
                      <circle
                        cx="110"
                        cy="96"
                        r="38"
                        fill="url(#sdPortraitGrad)"
                        stroke="rgba(85, 201, 165, 0.34)"
                        strokeWidth="1"
                      />
                      <path
                        d="M34 252 C38 192 66 164 110 164 C154 164 182 192 186 252"
                        fill="url(#sdPortraitGrad)"
                        stroke="rgba(85, 201, 165, 0.28)"
                        strokeWidth="1"
                      />
                    </svg>
                    <span className="sd-p-placeholder-tag">PORTRAIT // PLACEHOLDER</span>
                  </div>
                )}
              </div>

              <figcaption className="sd-p-id-foot">
                <span>SUBJECT: S. DANIELYAN</span>
                <span className="sd-p-id-meta">HY / AM</span>
              </figcaption>
            </div>
          </motion.figure>

          {/* RIGHT COLUMN — PROFESSIONAL INFORMATION */}
          <motion.aside
            initial={{ opacity: 0, y: 18 }}
            animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="sd-p-card sd-p-specs"
            aria-label="Professional information"
          >
            <div className="sd-p-spec-group">
              <span className="sd-p-kicker">
                <span className="sd-p-prompt">&gt;</span> ROLE
              </span>
              <p className="sd-p-spec-val">{INFO_FIELDS.role}</p>
            </div>

            <div className="sd-p-spec-group">
              <span className="sd-p-kicker">
                <span className="sd-p-prompt">&gt;</span> DEVELOPMENT
              </span>
              <p className="sd-p-spec-val">{INFO_FIELDS.development}</p>
            </div>

            <div className="sd-p-spec-group">
              <span className="sd-p-kicker">
                <span className="sd-p-prompt">&gt;</span> SPECIALIZATION
              </span>
              <ul className="sd-p-spec-list">
                {SPECIALIZATIONS.map((item) => (
                  <li key={item} className="sd-p-spec-item">
                    <span className="sd-p-bullet" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="sd-p-spec-row-split">
              <div className="sd-p-spec-group sd-p-spec-compact">
                <span className="sd-p-kicker">
                  <span className="sd-p-prompt">&gt;</span> LOCATION
                </span>
                <p className="sd-p-spec-val">{INFO_FIELDS.location}</p>
              </div>

              <div className="sd-p-spec-group sd-p-spec-compact">
                <span className="sd-p-kicker">
                  <span className="sd-p-prompt">&gt;</span> SYSTEM STATUS
                </span>
                <p className="sd-p-spec-online">
                  <span className="sd-p-dot" aria-hidden="true" />
                  {INFO_FIELDS.status}
                </p>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
