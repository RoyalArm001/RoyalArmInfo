"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";

export type WelcomeLang = "hy" | "en" | "ru";

interface WelcomeHeaderProps {
  lang: WelcomeLang;
  activeSection?: string;
  onLangChange: (next: WelcomeLang) => void;
}

const NAV_ITEMS = [
  { id: "home", label: "01_HOME" },
  { id: "about", label: "02_ABOUT" },
  { id: "certificates", label: "03_CERTIFICATES" },
  { id: "contact", label: "04_CONTACT" },
  { id: "projects", label: "05_PROJECTS" },
] as const;

const LANGS: { id: WelcomeLang; label: string }[] = [
  { id: "hy", label: "HY" },
  { id: "en", label: "EN" },
  { id: "ru", label: "RU" },
];

export default function WelcomeHeader({
  lang,
  activeSection = "home",
  onLangChange,
}: WelcomeHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    setMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    // Future sections are not mounted in Phase 05 yet; avoid dead anchor jumps.
    e.preventDefault();
  };

  return (
    <header className="sd-w-header" data-welcome-header="true">
      <div className="sd-w-header-inner">
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, "home")}
          className="sd-w-brand"
          aria-label="Sipan Danielyan — Home"
        >
          <span className="sd-w-logo">SD</span>
          <span className="sd-w-brand-text">SIPAN DANIELYAN</span>
        </a>

        <nav className="sd-w-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeSection;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`sd-w-nav-link ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="sd-w-header-right">
          <div className="sd-w-lang" role="group" aria-label="Language selector">
            {LANGS.map((entry) => {
              const active = entry.id === lang;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onLangChange(entry.id)}
                  aria-pressed={active}
                  data-lang-btn={entry.id}
                  className={`sd-w-lang-btn ${active ? "is-active" : ""}`}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="sd-w-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={16} strokeWidth={1.75} /> : <Menu size={16} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="sd-w-drawer" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeSection;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`sd-w-drawer-link ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
