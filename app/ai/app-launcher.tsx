"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { LAUNCHER_APPS } from "../../lib/ecosystem";
import st from "./app-launcher.module.css";

const GOOGLE_TOOLS = [
  { name: "Search", href: "https://www.google.com/", logo: "/assets/logos/google/search.svg" },
  { name: "Gmail", href: "https://mail.google.com/", logo: "/assets/logos/google/gmail.svg" },
  { name: "Drive", href: "https://drive.google.com/", logo: "/assets/logos/google/drive.svg" },
  { name: "Gemini", href: "https://gemini.google.com/", logo: "/assets/logos/google/gemini.svg" },
  { name: "Maps", href: "https://maps.google.com/", logo: "/assets/logos/google/maps.svg" },
  { name: "Calendar", href: "https://calendar.google.com/", logo: "/assets/logos/google/calendar.svg" },
  { name: "Photos", href: "https://photos.google.com/", logo: "/assets/logos/google/photos.svg" },
  { name: "News", href: "https://news.google.com/", logo: "/assets/logos/google/news.svg" },
  { name: "YouTube", href: "https://www.youtube.com/", logo: "/assets/logos/google/youtube.svg" },
  { name: "Translate", href: "https://translate.google.com/", logo: "/assets/logos/google/translate.svg" },
  { name: "Docs", href: "https://docs.google.com/", logo: "/assets/logos/google/docs.svg" },
  { name: "Sheets", href: "https://sheets.google.com/", logo: "/assets/logos/google/sheets.svg" },
] as const;

export default function AppLauncher({
  buttonClass,
  lang = "hy",
  light = false,
  iconOnly = false,
}: {
  buttonClass?: string;
  lang?: "hy" | "en" | "ru";
  light?: boolean;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={st.wrap}>
      <button
        type="button"
        className={`${buttonClass ?? ""} ${st.trigger}`}
        aria-label={lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}
        aria-expanded={open}
        data-app-launcher-trigger="true"
        title={lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}
        onClick={() => setOpen((v) => !v)}
      >
        <LayoutGrid size={17} />
        {!iconOnly && <span>{lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}</span>}
      </button>

      {open && (
        <div role="menu" data-app-launcher-panel="true" className={`${st.panel} ${light ? st.panelLight : ""}`}>
          <div className={st.heading}>
            {lang === "ru" ? "Приложения RoyalArm" : lang === "en" ? "RoyalArm Apps" : "RoyalArm Հավելվածներ"}
          </div>

          <div className={st.grid}>
            {LAUNCHER_APPS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                role="menuitem"
                data-app-id={item.id}
                className={st.item}
                onClick={() => setOpen(false)}
              >
                <span className={st.logoWrap}>
                  <img
                    src={item.logo}
                    alt=""
                    width={42}
                    height={42}
                    className={`${st.logoImg} ${item.id === "genealogy" ? st.logoRoundLight : ""}`}
                    loading="eager"
                  />
                </span>
                <span className={st.label}>{item.labels[lang]}</span>
              </a>
            ))}
          </div>

          <div className={st.divider} />

          <div className={st.heading}>
            {lang === "ru" ? "Инструменты Google" : lang === "en" ? "Google Tools" : "Google գործիքներ"}
          </div>

          <div className={st.grid}>
            {GOOGLE_TOOLS.map((tool) => (
              <a
                key={tool.href}
                href={tool.href}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                className={st.item}
                onClick={() => setOpen(false)}
              >
                <span className={st.logoWrap}>
                  <img
                    src={tool.logo}
                    alt=""
                    width={38}
                    height={38}
                    className={st.logoImg}
                    loading="eager"
                  />
                </span>
                <span className={st.label}>{tool.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
