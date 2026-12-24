"use client";

import { useEffect, useRef, useState } from "react";
import ThemeToggle from "../ThemeToggle";
import { PAGE_COPY, ROUTE_PATHS } from "./engineer-data";

const LANG_OPTIONS = [
  ["hy", "ՀՅ"],
  ["en", "EN"],
  ["ru", "RU"],
];

function NavigationLinks({ links, activeSection }) {
  return (
    <>
      {links.map(([section, label]) => (
        <a
          key={section}
          href={`#${section}`}
          data-nav-section={section}
          className={`site-nav-link${section === activeSection ? " is-active" : ""}`}
          aria-current={section === activeSection ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </>
  );
}

export default function PortfolioNavigation({ lang = "hy" }) {
  const copy = PAGE_COPY[lang] || PAGE_COPY.hy;
  const cvHref = lang === "hy" ? "/cv/hy" : "/cv/en";
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const sections = copy.nav.map(([id]) => document.getElementById(id)).filter(Boolean);
    const desktop = window.matchMedia("(min-width: 1180px)");
    let frame = 0;

    function updateActiveSection() {
      frame = 0;
      const row = navRef.current?.querySelector(".portfolio-nav-row");
      const offset = (row?.offsetHeight || 72) + 48;
      let current = "home";
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= offset) current = section.id;
      });
      setActiveSection(current);
    }
    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(updateActiveSection);
    }
    function closeOnDesktop(event) {
      if (event.matches) setOpen(false);
    }

    updateActiveSection();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [copy.nav]);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButtonRef.current?.focus();
    }
    function closeOutside(event) {
      if (!navRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [open]);

  return (
    <nav
      ref={navRef}
      className="portfolio-navigation"
      data-portfolio-navigation
      aria-label={copy.navAria}
    >
      <div className="portfolio-nav-container">
        <div className="portfolio-nav-row">
          <a href="#home" className="portfolio-nav-brand" onClick={() => setOpen(false)}>
            <span className="portfolio-nav-name">{copy.name}</span>
          </a>

          <div className="portfolio-nav-links">
            <NavigationLinks links={copy.nav} activeSection={activeSection} />
          </div>

          <div className="portfolio-nav-end">
            <div className="official-lang-switch" role="group" aria-label="Language">
              {LANG_OPTIONS.map(([code, label]) => (
                <a
                  key={code}
                  href={ROUTE_PATHS[code]}
                  hrefLang={code}
                  aria-current={lang === code ? "page" : undefined}
                  className={lang === code ? "is-active" : ""}
                >
                  {label}
                </a>
              ))}
            </div>

            <div className="portfolio-nav-actions">
              <a href="/service-request" className="portfolio-nav-request">
                {copy.ctaRequest}
              </a>
              <a href={cvHref} className="portfolio-nav-cv">
                {copy.ctaCv}
              </a>
            </div>

            <ThemeToggle variant="icon" />

            <button
              ref={menuButtonRef}
              id="mobile-menu-toggle"
              type="button"
              className="portfolio-menu-button"
              aria-label={copy.menuAria}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen((v) => !v)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" d={open ? "M6 18L18 6M6 6l12 12" : "M4 8h16M4 16h16"} />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        id="mobile-navigation"
        hidden={!open}
        className="mobile-navigation portfolio-mobile-navigation"
        onClick={(event) => {
          if (event.target.closest("a")) setOpen(false);
        }}
      >
        <div className="portfolio-mobile-links">
          <NavigationLinks links={copy.nav} activeSection={activeSection} />
        </div>
        <div className="portfolio-mobile-actions">
          <a href="/service-request" className="portfolio-nav-request">
            {copy.ctaRequest}
          </a>
          <a href={cvHref} className="portfolio-nav-cv">
            {copy.ctaCv}
          </a>
        </div>
      </div>
    </nav>
  );
}
