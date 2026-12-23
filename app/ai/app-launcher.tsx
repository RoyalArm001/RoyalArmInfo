"use client";

import { useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Compass,
  ExternalLink,
  Film,
  Headphones,
  Languages,
  LayoutGrid,
  PackageSearch,
  UserCheck,
} from "lucide-react";
import st from "./app-launcher.module.css";

const APPS = [
  { hy: "Որոնում", en: "Search", href: "https://ai.royalarm.uk/", icon: Compass, color: "#0284c7" },
  { hy: "Թարգմանիչ", en: "Translate", href: "https://ai.royalarm.uk/translate", icon: Languages, color: "#2563eb" },
  { hy: "Ծրագրեր", en: "Software", href: "https://shop.royalarm.uk/", icon: PackageSearch, color: "#059669" },
  { hy: "ԿինոArm", en: "KinoArm", href: "https://kinoarm.royalarm.uk/", icon: Clapperboard, color: "#e11d48" },
  { hy: "Film", en: "Film", href: "https://film.royalarm.uk/", icon: Film, color: "#c026d3" },
  { hy: "Օգնություն", en: "IT Help", href: "https://it.royalarm.uk/", icon: Headphones, color: "#0d9488" },
];

export default function AppLauncher({
  buttonClass,
  lang = "hy",
  light = false,
  iconOnly = false,
}: {
  buttonClass?: string;
  lang?: "hy" | "en";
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
        aria-label={lang === "hy" ? "RoyalArm ծառայություններ" : "RoyalArm apps"}
        aria-expanded={open}
        title={lang === "hy" ? "Հավելվածներ" : "Apps"}
        onClick={() => setOpen((v) => !v)}
      >
        <LayoutGrid size={17} />
        {!iconOnly && <span>{lang === "hy" ? "Հավելվածներ" : "Apps"}</span>}
      </button>

      {open && (
        <div role="menu" className={`${st.panel} ${light ? st.panelLight : ""}`}>
          <div className={st.heading}>
            {lang === "hy" ? "RoyalArm Համակարգ" : "RoyalArm Ecosystem"}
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
                  <span className={st.label}>{lang === "hy" ? item.hy : item.en}</span>
                </a>
              );
            })}
          </div>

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
              <UserCheck size={18} />
            </span>
            <span className={st.authorText}>
              <span className={st.authorName}>
                {lang === "hy" ? "Հեղինակ · Սիփան Դանիելյան" : "Author · Sipan Danielyan"}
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
