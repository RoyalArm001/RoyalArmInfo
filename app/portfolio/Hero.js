"use client";

import { useEffect, useState } from "react";
import { PAGE_COPY, PORTRAIT } from "./engineer-data";
import SignalField from "./SignalField";

export default function Hero({ lang = "hy" }) {
  const copy = PAGE_COPY[lang] || PAGE_COPY.hy;
  const cvHref = lang === "hy" ? "/cv/hy" : "/cv/en";
  const [stage, setStage] = useState("intro");
  const [typedChars, setTypedChars] = useState(0);
  const totalChars = copy.dossierLines.reduce((sum, item) => sum + item.text.length, 0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("compact");
      setTypedChars(9999);
      return undefined;
    }

    let shrinkTimer = 0;
    let started = false;
    const beginSequence = () => {
      if (started) return;
      started = true;
      shrinkTimer = window.setTimeout(() => setStage("compact"), 750);
    };

    if (!document.documentElement.classList.contains("entry-loader-lock")) {
      beginSequence();
    }
    const observer = new MutationObserver(() => {
      if (!document.documentElement.classList.contains("entry-loader-lock")) {
        beginSequence();
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const fallbackTimer = window.setTimeout(beginSequence, 1600);

    return () => {
      observer.disconnect();
      window.clearTimeout(shrinkTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    if (stage !== "compact") return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTypedChars(totalChars);
      return undefined;
    }
    setTypedChars(0);
    let current = 0;
    const interval = window.setInterval(() => {
      current += 2;
      setTypedChars(current);
      if (current >= totalChars) window.clearInterval(interval);
    }, 18);
    return () => window.clearInterval(interval);
  }, [stage, lang, totalChars]);

  let remaining = typedChars;

  return (
    <section
      id="home"
      className={`systems-hero${stage === "compact" ? " is-compact" : " is-intro"}`}
      aria-labelledby="hero-heading"
    >
      <div className="systems-intro">
        <p className="systems-role">{copy.role} · {copy.city}</p>
        <h1 id="hero-heading" className="welcome-heading" data-no-translate="">
          <span className="welcome-word">{copy.firstName}</span>{" "}
          <span className="royalarm-word">{copy.lastName}</span>
        </h1>
        <p className="systems-summary">{copy.summary}</p>
        <div className="systems-links">
          <a href="#software">
            {copy.heroBtnPrimary} <span aria-hidden="true">↗</span>
          </a>
          <a href={cvHref} hrefLang={lang === "hy" ? "hy" : "en"}>
            {copy.heroBtnCv}
          </a>
          <a href="/service-request">{copy.heroBtnRequest}</a>
        </div>
      </div>

      <div className="official-hero-right">
        <aside className="hero-live-brief is-visible" data-no-translate="" aria-label={copy.dossierBadge}>
          <div className="official-dossier-top">
            <img
              src={PORTRAIT}
              width="566"
              height="775"
              fetchPriority="high"
              alt={`${copy.name} — ${copy.role}`}
              className="official-dossier-avatar"
            />
            <div className="official-dossier-meta">
              <span className="hero-brief-badge">
                <i className="hero-brief-dot" />
                {copy.dossierBadge}
              </span>
              <strong>{copy.name}</strong>
              <span>{copy.role}</span>
            </div>
            <span className="hero-brief-status">{copy.dossierStatus}</span>
          </div>

          <ul className="hero-brief-list">
            {copy.dossierLines.map((item, idx) => {
              const visibleCount = Math.max(0, Math.min(item.text.length, remaining));
              remaining -= visibleCount;
              const isTypingLine = stage === "compact" && visibleCount > 0 && visibleCount < item.text.length;
              const isLastFinished =
                stage === "compact" && idx === copy.dossierLines.length - 1 && visibleCount === item.text.length;

              return (
                <li
                  key={item.tag}
                  className={`hero-brief-item${visibleCount > 0 ? " is-active" : ""}`}
                >
                  <span className="hero-brief-tag">{item.tag}</span>
                  <p className="hero-brief-text">
                    <span>{item.text.slice(0, visibleCount)}</span>
                    {(isTypingLine || isLastFinished) && (
                      <span className="hero-brief-cursor" aria-hidden="true">▍</span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      <SignalField />
    </section>
  );
}
