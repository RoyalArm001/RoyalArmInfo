"use client";

import { motion } from "framer-motion";
import { ArrowRight, Download, Globe, MapPin, Terminal } from "lucide-react";
import { PORTRAIT, PROFILE, UI_COPY } from "../data";
import type { Lang } from "../types";

interface HeroProps {
  lang: Lang;
}

export default function Hero({ lang }: HeroProps) {
  const t = UI_COPY[lang];

  return (
    <section id="home" className="sd-section mx-auto max-w-[1360px] px-4 pt-5 pb-6 sm:px-6 sm:pt-7 sm:pb-8">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Left Main Console Bento Panel */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="sd-card sd-crosshairs flex flex-col justify-between p-5 sm:p-8 lg:col-span-8 lg:p-9"
        >
          <div>
            {/* Terminal init line */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#1A2432] pb-3.5">
              <div className="sd-mono flex items-center gap-2 text-[11px] text-[#7D8999] break-all">
                <Terminal className="h-3.5 w-3.5 shrink-0 text-[#55C9A5]" />
                <span>
                  <span className="text-[#55C9A5]">{t.heroInit}</span>
                  <span className="sd-cursor" aria-hidden="true" />
                </span>
              </div>
              <span className="sd-mono inline-flex items-center gap-2 rounded-[2px] border border-[#55C9A5]/30 bg-[#55C9A5]/10 px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-[#55C9A5]">
                <span className="sd-pulse-dot" aria-hidden="true" />
                {t.statusValue}
              </span>
            </div>

            {/* Name */}
            <p className="sd-mono mb-3 text-[12px] font-semibold tracking-[0.22em] text-[#55C9A5] sm:text-[13px]">
              {PROFILE.displayName[lang]}
            </p>

            {/* Primary Heading */}
            <h1
              className={`max-w-[18ch] font-bold text-[#E5E7EB] ${
                lang === "hy"
                  ? "text-[clamp(1.85rem,3.6vw,3.1rem)] leading-[1.16] tracking-[-0.005em]"
                  : "text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.07] tracking-[-0.03em]"
              }`}
            >
              {t.heroLines.map((line, i) => (
                <span
                  key={line}
                  className={i === 2 ? "block text-[#55C9A5]" : "block"}
                >
                  {line}
                </span>
              ))}
            </h1>

            {/* Subtitle Role */}
            <p className="sd-mono mt-5 border-l-2 border-[#55C9A5] pl-3.5 text-[12px] font-medium tracking-[0.04em] text-[#E5E7EB]/90 sm:text-[13px]">
              {PROFILE.role[lang]}
            </p>

            {/* Concise description */}
            <p className="mt-4 max-w-[62ch] text-[14px] leading-[1.7] text-[#7D8999] sm:text-[15px]">
              {t.heroSummary}
            </p>
          </div>

          {/* Actions + Quick Meta */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#1A2432] pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="sd-mono inline-flex items-center gap-2 rounded-[2px] border border-[#55C9A5] bg-[#55C9A5] px-5 py-2.5 text-[12px] font-semibold tracking-[0.08em] text-[#05080D] transition-all hover:bg-[#6bd4b3] hover:shadow-[0_0_24px_rgba(85,201,165,0.28)]"
              >
                <span>{t.btnWork}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={PROFILE.cvUrls[lang]}
                className="sd-mono inline-flex items-center gap-2 rounded-[2px] border border-[#243447] bg-[#0D1520] px-5 py-2.5 text-[12px] font-medium tracking-[0.08em] text-[#E5E7EB] transition-colors hover:border-[#55C9A5]/60 hover:text-[#55C9A5]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.btnCv}</span>
              </a>
            </div>

            <div className="sd-mono flex flex-wrap items-center gap-4 text-[11px] text-[#7D8999]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#55C9A5]" />
                {PROFILE.location[lang]}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#55C9A5]" />
                {t.langValue}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right Portrait & Technical Info Bento Panel */}
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="sd-card sd-crosshairs flex flex-col overflow-hidden lg:col-span-4"
        >
          {/* Frame header */}
          <div className="flex items-center justify-between border-b border-[#1A2432] bg-[#0D1520] px-4 py-2.5">
            <span className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
              {t.portraitBadge}
            </span>
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2A3B4F]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#2A3B4F]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#55C9A5]" />
            </span>
          </div>

          {/* Portrait Container */}
          <div className="sd-portrait-grid relative flex-1 min-h-[260px] sm:min-h-[300px] overflow-hidden bg-[#070C12]">
            <img
              src={PORTRAIT}
              alt={`${PROFILE.fullName} — ${PROFILE.role[lang]}`}
              width={566}
              height={775}
              className="h-full w-full object-cover object-[50%_20%] brightness-[0.94] contrast-[1.05]"
            />
            {/* Subtle dark NOC vignette so portrait blends seamlessly */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(5,8,13,0.18) 0%, transparent 45%, rgba(5,8,13,0.88) 100%)",
              }}
            />
            <div className="sd-mono absolute bottom-3 left-3 right-3 flex items-center justify-between border border-[#1A2432] bg-[#05080D]/85 px-3 py-1.5 text-[10px] backdrop-blur-sm">
              <span className="text-[#E5E7EB] font-semibold tracking-[0.08em]">
                {PROFILE.fullName.toUpperCase()}
              </span>
              <span className="text-[#55C9A5] tracking-[0.12em]">AM // 2026</span>
            </div>
          </div>

          {/* Compact Technical Info Panel */}
          <dl className="grid grid-cols-2 gap-px border-t border-[#1A2432] bg-[#1A2432]">
            <div className="bg-[#0A1018] px-4 py-3">
              <dt className="sd-mono text-[9px] tracking-[0.14em] text-[#7D8999]">
                {t.statusLabel}
              </dt>
              <dd className="sd-mono mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#55C9A5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#55C9A5]" />
                {t.statusValue}
              </dd>
            </div>
            <div className="bg-[#0A1018] px-4 py-3">
              <dt className="sd-mono text-[9px] tracking-[0.14em] text-[#7D8999]">
                {t.locationLabel}
              </dt>
              <dd className="sd-mono mt-1 text-[11px] font-semibold text-[#E5E7EB]">
                {PROFILE.location[lang]}
              </dd>
            </div>
            <div className="bg-[#0A1018] px-4 py-3">
              <dt className="sd-mono text-[9px] tracking-[0.14em] text-[#7D8999]">
                {t.focusLabel}
              </dt>
              <dd className="sd-mono mt-1 text-[11px] font-medium text-[#E5E7EB]">
                {t.focusValue}
              </dd>
            </div>
            <div className="bg-[#0A1018] px-4 py-3">
              <dt className="sd-mono text-[9px] tracking-[0.14em] text-[#7D8999]">
                {t.langLabel}
              </dt>
              <dd className="sd-mono mt-1 text-[11px] font-medium text-[#E5E7EB]">
                {t.langValue}
              </dd>
            </div>
          </dl>
        </motion.aside>
      </div>

      {/* Bottom 4-Cell Bento Telemetry Strip */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {t.telemetryStrip.map((item, idx) => (
          <motion.div
            key={item.k}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.14 + idx * 0.04 }}
            className="sd-card px-4 py-3.5"
          >
            <div className="sd-mono text-[10px] tracking-[0.14em] text-[#55C9A5]">
              {item.k}
            </div>
            <div className="sd-mono mt-1.5 text-[11px] text-[#E5E7EB]/90">
              {item.v}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
