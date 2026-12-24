"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import { setPortfolioLanguage } from "../usePortfolioLanguage";
import { paths } from "./profile";

export default function ProfileNav({ lang, labels, languageLabel }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <header data-portfolio-navigation onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
      <div className="sd-wrap sd-bar">
        <a className="sd-logo" href="#home" aria-label="Sipan Danielyan" onClick={() => setOpen(false)}>
          <svg viewBox="0 0 58 38" width="53" height="36" fill="none" aria-hidden="true">
            <path stroke="currentColor" strokeWidth="5.5" d="M28 5H12a7 7 0 0 0 0 14h8a7 7 0 0 1 0 14H3M34 33h5a14 14 0 0 0 0-28h-5v22"/>
          </svg>
        </a>
        <nav id="sd-nav" className={open ? "sd-open" : ""}>
          {["projects", "resume", "skills", "contact"].map((id,i) =>
            <a key={id} href={"#"+id} onClick={() => setOpen(false)}>{labels[i]}</a>)}
        </nav>
        <div className="sd-langs" role="group" aria-label={languageLabel}>
          {Object.entries(paths).map(([code, url]) => <a key={code} href={url} hrefLang={code}
            aria-current={lang === code ? "page" : undefined}
            onClick={() => setPortfolioLanguage(code)}>{code.toUpperCase()}</a>)}
        </div>
        <ThemeToggle variant="icon" />
        <button className="sd-menu" aria-label="Menu" aria-controls="sd-nav" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={22}/> : <Menu size={22}/>}
        </button>
      </div>
    </header>
  );
}
