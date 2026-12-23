"use client";

import { useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Compass,
  Film,
  Headphones,
  Languages,
  LayoutGrid,
  PackageSearch,
  UserCheck,
} from "lucide-react";

const APPS = [
  { name: "Որոնում", sub: "ai.royalarm.uk", href: "https://ai.royalarm.uk/", icon: Compass, color: "#0284c7" },
  { name: "Թարգմանիչ", sub: "HY · EN · RU", href: "https://ai.royalarm.uk/translate", icon: Languages, color: "#2563eb" },
  { name: "Ծրագրեր", sub: "shop.royalarm.uk", href: "https://shop.royalarm.uk/", icon: PackageSearch, color: "#059669" },
  { name: "ԿինոArm", sub: "kinoarm.royalarm.uk", href: "https://kinoarm.royalarm.uk/", icon: Clapperboard, color: "#e11d48" },
  { name: "Film", sub: "film.royalarm.uk", href: "https://film.royalarm.uk/", icon: Film, color: "#db2777" },
  { name: "Օգնություն", sub: "it.royalarm.uk", href: "https://it.royalarm.uk/", icon: Headphones, color: "#0d9488" },
  { name: "Հեղինակ", sub: "royalarm.uk", href: "https://www.royalarm.uk/", icon: UserCheck, color: "#4f46e5" },
];

export default function AppLauncher({ buttonClass }: { buttonClass?: string }) {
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
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        className={buttonClass}
        aria-label="RoyalArm ծառայություններ"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <LayoutGrid size={16} />
        <span>Հավելվածներ</span>
      </button>

      {open && (
        <div
          role="menu"
          style={{
            position: "absolute",
            top: "calc(100% + 10px)",
            right: 0,
            width: "min(330px, 90vw)",
            padding: "14px",
            borderRadius: "22px",
            border: "1px solid var(--border, rgba(255,255,255,0.18))",
            background: "var(--surface-strong, rgba(15, 23, 42, 0.96))",
            color: "var(--ink, #f8fafc)",
            backdropFilter: "blur(24px)",
            boxShadow: "0 22px 54px rgba(2, 8, 20, 0.42)",
            zIndex: 80,
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 700, opacity: 0.72, marginBottom: "10px", paddingInline: "6px" }}>
            RoyalArm Համակարգ
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "8px",
            }}
          >
            {APPS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  style={{
                    display: "grid",
                    justifyItems: "center",
                    gap: "6px",
                    padding: "10px 6px",
                    borderRadius: "16px",
                    textDecoration: "none",
                    color: "inherit",
                    textAlign: "center",
                    transition: "background 0.16s ease, transform 0.16s ease",
                  }}
                >
                  <span
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "13px",
                      display: "grid",
                      placeItems: "center",
                      background: item.color,
                      color: "#fff",
                      boxShadow: `0 6px 18px ${item.color}55`,
                    }}
                  >
                    <Icon size={20} />
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: 700, lineHeight: 1.2 }}>{item.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
