"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Activity, Code2, Layers, MapPin, Network, Server, ShieldCheck } from "lucide-react";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { useRevealInView } from "../shared/useRevealInView";
import {
  PROFILE_BIO,
  PROFILE_HIGHLIGHT_TERMS,
  PROFILE_INFO_CARDS,
  PROFILE_NAME,
  PROFILE_PORTRAIT_SRC,
  PROFILE_UI,
  type InfoCardIcon,
} from "./data";
import "./profile.css";

interface ProfileSectionProps {
  lang: WelcomeLang;
}

const CHAR_DELAY_MS = 18;

function renderHighlighted(text: string): ReactNode[] {
  if (!text) return [];
  const escaped = PROFILE_HIGHLIGHT_TERMS.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(pattern);
  return parts.map((part, idx) => {
    const isHit = PROFILE_HIGHLIGHT_TERMS.some(
      (term) => term.toLowerCase() === part.toLowerCase(),
    );
    return isHit ? (
      <span key={idx} className="sd-p-kw">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    );
  });
}

function CardGlyph({ name }: { name: InfoCardIcon }) {
  const props = { size: 16, strokeWidth: 1.75, "aria-hidden": true as const };
  switch (name) {
    case "network":
      return <Network {...props} />;
    case "server":
      return <Server {...props} />;
    case "layers":
      return <Layers {...props} />;
    case "code":
      return <Code2 {...props} />;
    case "shield":
      return <ShieldCheck {...props} />;
  }
}

export default function ProfileSection({ lang }: ProfileSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useRevealInView(sectionRef);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [typedCount, setTypedCount] = useState(0);

  const paragraphs = PROFILE_BIO[lang];
  const fullText = useMemo(() => paragraphs.join("\n\n"), [paragraphs]);
  const fullChars = useMemo(() => Array.from(fullText), [fullText]);
  const p1Chars = useMemo(() => Array.from(paragraphs[0]), [paragraphs]);
  const splitIndex = p1Chars.length + 2;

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

  const visibleP1 = fullChars.slice(0, Math.min(typedCount, p1Chars.length)).join("");
  const visibleP2 =
    typedCount > splitIndex ? fullChars.slice(splitIndex, typedCount).join("") : "";
  const isTypingP1 = inView && typedCount < p1Chars.length;
  const isTypingP2 = inView && typedCount >= p1Chars.length;

  const ui = PROFILE_UI[lang];

  return (
    <section
      ref={sectionRef}
      id="about"
      className="sd-p-section"
      aria-label={ui.sectionAria}
      data-profile-section="true"
      data-profile-lang={lang}
      data-typing-done={String(typedCount >= fullChars.length)}
    >
      <div className="sd-p-inner">
        <div className="sd-p-grid">
          {/* LEFT COLUMN — ANIMATED BIOGRAPHY WITH KEYWORD HIGHLIGHTS */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="sd-p-card sd-p-about"
          >
            <span className="sd-p-kicker" lang={lang}>
              <span className="sd-p-prompt">&gt;</span> {ui.whoAmI}
            </span>

            <h2 className="sd-p-name" lang={lang}>
              {PROFILE_NAME[lang]}
            </h2>

            <p className="sd-p-role-line" lang={lang}>
              {ui.roleLine}
            </p>

            <div className="sd-p-rule" aria-hidden="true" />

            <div className="sd-p-bio" lang={lang} aria-hidden="true">
              <p className="sd-p-bio-line">
                {renderHighlighted(visibleP1)}
                {isTypingP1 && <span className="sd-p-caret" />}
              </p>
              <p className="sd-p-bio-line sd-p-bio-second">
                {renderHighlighted(visibleP2)}
                {isTypingP2 && <span className="sd-p-caret" />}
              </p>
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

          {/* CENTER COLUMN — PORTRAIT WITH SCANNING ANIMATION */}
          <motion.figure
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="sd-p-portrait-col"
          >
            <div className="sd-p-id-frame">
              <span className="sd-p-brk sd-p-brk-tl" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-tr" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-bl" aria-hidden="true" />
              <span className="sd-p-brk sd-p-brk-br" aria-hidden="true" />

              <div className="sd-p-id-head" aria-hidden="true">
                <span>ID // SD-01</span>
                <span className="sd-p-id-indicator" lang={lang}>
                  <span className="sd-p-dot" />
                  {ui.activeBadge}
                </span>
              </div>

              <div className="sd-p-portrait-stage">
                <div className="sd-p-portrait-glow" aria-hidden="true" />
                <div className="sd-p-scan-line" aria-hidden="true" />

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
                  />
                )}
              </div>

              <figcaption className="sd-p-id-foot">
                <span lang={lang}>{ui.subject}</span>
                <span className="sd-p-id-meta">HY / AM</span>
              </figcaption>
            </div>
          </motion.figure>

          {/* RIGHT COLUMN — ANIMATED PROFESSIONAL INFO CARDS */}
          <aside
            className="sd-p-cards-col"
            aria-label={ui.domainsAria}
          >
            <div className="sd-p-cards-head">
              <span className="sd-p-kicker" lang={lang}>
                <span className="sd-p-prompt">&gt;</span> {ui.coreDomains}
              </span>
              <div className="sd-p-meta-badges">
                <span className="sd-p-badge" lang={lang}>
                  <MapPin size={12} aria-hidden="true" />
                  {ui.location}
                </span>
                <span className="sd-p-badge sd-p-badge-online" lang={lang}>
                  <Activity size={12} aria-hidden="true" />
                  {ui.status}
                </span>
              </div>
            </div>

            <div className="sd-p-domain-list">
              {PROFILE_INFO_CARDS.map((card, idx) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={inView ? { opacity: 1, x: 0 } : { opacity: 0, x: 16 }}
                  transition={{
                    duration: 0.45,
                    delay: 0.1 + idx * 0.065,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="sd-p-domain-card"
                >
                  <div className="sd-p-domain-icon">
                    <CardGlyph name={card.icon} />
                  </div>
                  <div className="sd-p-domain-copy">
                    <h3 className="sd-p-domain-title" lang={lang}>
                      {card.title[lang]}
                    </h3>
                    <p className="sd-p-domain-sub" lang={lang}>
                      {card.subtitle[lang]}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
