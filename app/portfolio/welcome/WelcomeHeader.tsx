"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";

export type WelcomeLang = "hy" | "en" | "ru";

interface WelcomeHeaderProps {
  lang: WelcomeLang;
  activeSection?: string;
  onLangChange: (next: WelcomeLang) => void;
}

const NAV_LABELS: Record<WelcomeLang, { id: string; label: string }[]> = {
  hy: [
    { id: "home", label: "01_ԳԼԽԱՎՈՐ" },
    { id: "about", label: "02_ԻՄ ՄԱՍԻՆ" },
    { id: "certificates", label: "03_ՎԿԱՅԱԿԱՆՆԵՐ" },
    { id: "contact", label: "04_ԿԱՊ" },
    { id: "projects", label: "05_ՆԱԽԱԳԾԵՐ" },
  ],
  en: [
    { id: "home", label: "01_HOME" },
    { id: "about", label: "02_ABOUT" },
    { id: "certificates", label: "03_CERTIFICATES" },
    { id: "contact", label: "04_CONTACT" },
    { id: "projects", label: "05_PROJECTS" },
  ],
  ru: [
    { id: "home", label: "01_ГЛАВНАЯ" },
    { id: "about", label: "02_ОБО МНЕ" },
    { id: "certificates", label: "03_СЕРТИФИКАТЫ" },
    { id: "contact", label: "04_КОНТАКТЫ" },
    { id: "projects", label: "05_ПРОЕКТЫ" },
  ],
};

const HEADER_COPY: Record<
  WelcomeLang,
  {
    brand: string;
    brandAria: string;
    navAria: string;
    mobileNavAria: string;
    langAria: string;
    openMenuAria: string;
    closeMenuAria: string;
  }
> = {
  hy: {
    brand: "ՍԻՓԱՆ ԴԱՆԻԵԼՅԱՆ",
    brandAria: "Սիփան Դանիելյան — Գլխավոր",
    navAria: "Հիմնական նավիգացիա",
    mobileNavAria: "Բջջային նավիգացիա",
    langAria: "Լեզվի ընտրիչ",
    openMenuAria: "Բացել նավիգացիայի մենյուն",
    closeMenuAria: "Փակել նավիգացիայի մենյուն",
  },
  en: {
    brand: "SIPAN DANIELYAN",
    brandAria: "Sipan Danielyan — Home",
    navAria: "Primary navigation",
    mobileNavAria: "Mobile navigation",
    langAria: "Language selector",
    openMenuAria: "Open navigation menu",
    closeMenuAria: "Close navigation menu",
  },
  ru: {
    brand: "СИПАН ДАНИЕЛЯН",
    brandAria: "Сипан Даниелян — Главная",
    navAria: "Основная навигация",
    mobileNavAria: "Мобильная навигация",
    langAria: "Выбор языка",
    openMenuAria: "Открыть меню навигации",
    closeMenuAria: "Закрыть меню навигации",
  },
};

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
  const navItems = NAV_LABELS[lang];
  const copy = HEADER_COPY[lang];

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
    <header className="sd-w-header" data-welcome-header="true" data-header-lang={lang}>
      <div className="sd-w-header-inner">
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, "home")}
          className="sd-w-brand"
          aria-label={copy.brandAria}
        >
          <span className="sd-w-logo">SD</span>
          <span className="sd-w-brand-text" lang={lang}>
            {copy.brand}
          </span>
        </a>

        <nav className="sd-w-nav" aria-label={copy.navAria}>
          {navItems.map((item) => {
            const active = item.id === activeSection;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`sd-w-nav-link ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                lang={lang}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="sd-w-header-right">
          <div className="sd-w-lang" role="group" aria-label={copy.langAria}>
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
            aria-label={menuOpen ? copy.closeMenuAria : copy.openMenuAria}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={16} strokeWidth={1.75} /> : <Menu size={16} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="sd-w-drawer" aria-label={copy.mobileNavAria}>
          {navItems.map((item) => {
            const active = item.id === activeSection;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`sd-w-drawer-link ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                lang={lang}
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
