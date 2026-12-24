"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { NAV_ITEMS, PROFILE, ROUTE_PATHS, UI_COPY } from "../data";
import type { Lang, SectionId } from "../types";

interface HeaderProps {
  lang: Lang;
  activeSection: SectionId;
  onLangChange: (next: Lang) => void;
}

const LANGS: { id: Lang; label: string }[] = [
  { id: "hy", label: "HY" },
  { id: "en", label: "EN" },
  { id: "ru", label: "RU" },
];

export default function Header({ lang, activeSection, onLangChange }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = UI_COPY[lang];

  return (
    <header className="sticky top-0 z-50 border-b border-[#1A2432] bg-[#05080D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Personal Logo */}
        <a
          href="#home"
          onClick={() => setMenuOpen(false)}
          className="group flex items-center gap-2.5 shrink-0"
          aria-label="Sipan Danielyan — Home"
        >
          <span className="sd-mono flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#55C9A5]/50 bg-[#0A1018] text-[12px] font-bold tracking-[0.08em] text-[#55C9A5] transition-colors group-hover:border-[#55C9A5] group-hover:bg-[#55C9A5]/10">
            {PROFILE.monogram}
          </span>
          <span className="hidden sm:flex flex-col leading-none">
            <span className="sd-mono text-[11px] font-semibold tracking-[0.12em] text-[#E5E7EB]">
              SIPAN.DANIELYAN
            </span>
            <span className="sd-mono mt-0.5 text-[9px] tracking-[0.14em] text-[#7D8999]">
              NOC // PORTFOLIO
            </span>
          </span>
        </a>

        {/* Desktop Technical Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-label={item.aria[lang]}
                className={`sd-mono relative px-2.5 py-1.5 text-[11px] tracking-[0.08em] transition-colors rounded-[2px] border ${
                  active
                    ? "border-[#55C9A5]/40 bg-[#55C9A5]/10 text-[#55C9A5]"
                    : "border-transparent text-[#7D8999] hover:border-[#1A2432] hover:bg-[#0A1018] hover:text-[#E5E7EB]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Language Switcher + Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center rounded-[2px] border border-[#1A2432] bg-[#0A1018] p-0.5"
            role="group"
            aria-label="Language switcher"
          >
            {LANGS.map((l) => {
              const isActive = l.id === lang;
              return (
                <Link
                  key={l.id}
                  href={ROUTE_PATHS[l.id]}
                  onClick={() => onLangChange(l.id)}
                  hrefLang={l.id}
                  aria-current={isActive ? "true" : undefined}
                  className={`sd-mono px-2 py-1 text-[10px] font-semibold tracking-[0.1em] rounded-[1px] transition-colors ${
                    isActive
                      ? "bg-[#55C9A5] text-[#05080D]"
                      : "text-[#7D8999] hover:text-[#E5E7EB]"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#1A2432] bg-[#0A1018] text-[#E5E7EB] transition-colors hover:border-[#55C9A5]/50 lg:hidden"
            aria-label={t.menuAria}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <nav
          className="border-t border-[#1A2432] bg-[#05080D] px-4 py-3 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className={`sd-mono flex items-center justify-between rounded-[2px] border px-3 py-2 text-[11px] tracking-[0.06em] transition-colors ${
                    active
                      ? "border-[#55C9A5]/45 bg-[#55C9A5]/10 text-[#55C9A5]"
                      : "border-[#1A2432] bg-[#0A1018] text-[#E5E7EB]"
                  }`}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
