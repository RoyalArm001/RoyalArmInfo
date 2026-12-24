"use client";

import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  Clapperboard,
  Compass,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  GraduationCap,
  HardDrive,
  Headphones,
  House,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  Mail,
  MapPin,
  Newspaper,
  PackageSearch,
  Search,
  Sparkles,
  Video,
} from "lucide-react";
import st from "./app-launcher.module.css";

function YouTubeGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.44A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95C6.07 19.2 12 19.2 12 19.2s5.93 0 7.64-.44a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z" />
    </svg>
  );
}

const APPS = [
  { hy: "Որոնում", en: "Search", ru: "Поиск", href: "https://ai.royalarm.uk/", icon: Compass, color: "#0284c7" },
  { hy: "Թարգմանիչ", en: "Translate", ru: "Переводчик", href: "https://ai.royalarm.uk/translate", icon: Languages, color: "#2563eb" },
  { hy: "Ծրագրեր", en: "Software", ru: "Программы", href: "https://shop.royalarm.uk/", icon: PackageSearch, color: "#059669" },
  { hy: "ԿինոArm", en: "KinoArm", ru: "KinoArm", href: "https://kinoarm.royalarm.uk/", icon: Clapperboard, color: "#e11d48" },
  { hy: "Film", en: "Film", ru: "Film", href: "https://film.royalarm.uk/", icon: Film, color: "#c026d3" },
  { hy: "Օգնություն", en: "IT Help", ru: "Помощь", href: "https://it.royalarm.uk/", icon: Headphones, color: "#0d9488" },
];

const GOOGLE_TOOLS = [
  { name: "Search", href: "https://www.google.com/", icon: Search, color: "#4285F4" },
  { name: "Gmail", href: "https://mail.google.com/", icon: Mail, color: "#EA4335" },
  { name: "Drive", href: "https://drive.google.com/", icon: HardDrive, color: "#0F9D58" },
  { name: "Gemini", href: "https://gemini.google.com/", icon: Sparkles, color: "#6366F1" },
  { name: "Maps", href: "https://maps.google.com/", icon: MapPin, color: "#34A853" },
  { name: "Calendar", href: "https://calendar.google.com/", icon: Calendar, color: "#1A73E8" },
  { name: "Photos", href: "https://photos.google.com/", icon: ImageIcon, color: "#F59E0B" },
  { name: "News", href: "https://news.google.com/", icon: Newspaper, color: "#0284C7" },
  { name: "YouTube", href: "https://www.youtube.com/", icon: YouTubeGlyph, color: "#DC2626" },
  { name: "Translate", href: "https://translate.google.com/", icon: Languages, color: "#2563EB" },
  { name: "Docs", href: "https://docs.google.com/", icon: FileText, color: "#3B82F6" },
  { name: "Sheets", href: "https://sheets.google.com/", icon: FileSpreadsheet, color: "#16A34A" },
  { name: "Meet", href: "https://meet.google.com/", icon: Video, color: "#0D9488" },
];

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
        aria-label={
          lang === "ru" ? "Сервисы" : lang === "en" ? "Apps" : "Ծառայություններ"
        }
        aria-expanded={open}
        title={lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}
        onClick={() => setOpen((v) => !v)}
      >
        <LayoutGrid size={17} />
        {!iconOnly && <span>{lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}</span>}
      </button>

      {open && (
        <div role="menu" className={`${st.panel} ${light ? st.panelLight : ""}`}>
          <div className={st.heading}>
            {lang === "ru" ? "Приложения" : lang === "en" ? "Apps" : "Հավելվածներ"}
          </div>

          <div className={st.grid}>
            {APPS.map((item) => {
              const Icon = item.icon;
              return (
                <a key={item.href} href={item.href} role="menuitem" className={st.item}>
                  <span
                    className={st.iconBox}
                    style={{ background: item.color, boxShadow: `0 6px 18px ${item.color}44` }}
                  >
                    <Icon size={20} />
                  </span>
                  <span className={st.label}>{item[lang]}</span>
                </a>
              );
            })}
          </div>

          <div className={st.divider} />

          <div className={st.heading}>
            {lang === "ru" ? "Инструменты Google" : lang === "en" ? "Google Tools" : "Google գործիքներ"}
          </div>

          <div className={st.grid}>
            {GOOGLE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <a
                  key={tool.href}
                  href={tool.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  className={st.item}
                >
                  <span
                    className={st.iconBox}
                    style={{ background: tool.color, boxShadow: `0 5px 14px ${tool.color}38` }}
                  >
                    <Icon size={18} />
                  </span>
                  <span className={st.label}>{tool.name}</span>
                </a>
              );
            })}
          </div>

          <div className={st.divider} />

          <a href="https://armeng.royalarm.uk/" role="menuitem" className={st.authorCard}>
            <span
              className={st.iconBox}
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: "linear-gradient(135deg, #4f46e5, #10b981)",
              }}
            >
              <GraduationCap size={18} />
            </span>
            <span className={st.authorText}>
              <span className={st.authorName}>
                {lang === "ru" ? "Обучение · HayLingo" : lang === "en" ? "Learn · HayLingo" : "Ուսուցում · HayLingo"}
              </span>
              <span className={st.authorSub}>armeng.royalarm.uk</span>
            </span>
            <ExternalLink size={14} style={{ marginLeft: "auto", opacity: 0.6 }} />
          </a>

          <a href="https://www.royalarm.uk/" role="menuitem" className={st.authorCard}>
            <span
              className={st.iconBox}
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: "linear-gradient(135deg, #4f46e5, #0ea5e9)",
              }}
            >
              <House size={18} />
            </span>
            <span className={st.authorText}>
              <span className={st.authorName}>
                {lang === "ru" ? "Главная" : lang === "en" ? "Home" : "Գլխավոր էջ"}
              </span>
              <span className={st.authorSub}>royalarm.uk</span>
            </span>
            <ExternalLink size={14} style={{ marginLeft: "auto", opacity: 0.6 }} />
          </a>
        </div>
      )}
    </div>
  );
}
