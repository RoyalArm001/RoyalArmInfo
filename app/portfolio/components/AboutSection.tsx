"use client";

import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { UI_COPY } from "../data";
import type { Lang } from "../types";

interface AboutSectionProps {
  lang: Lang;
}

export default function AboutSection({ lang }: AboutSectionProps) {
  const t = UI_COPY[lang];

  return (
    <section
      id="about"
      className="sd-section mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-6 flex flex-col gap-2">
        <span className="sd-kicker">{t.aboutKicker}</span>
        <h2 className="text-[clamp(1.5rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[#E5E7EB]">
          {t.aboutTitle}
        </h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Main narrative card */}
        <motion.div
          initial={{ opacity: 0.92, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.35 }}
          className="sd-card sd-crosshairs flex flex-col justify-between p-6 sm:p-7 lg:col-span-5"
        >
          <p className="text-[14px] leading-[1.78] text-[#C5CCD6] sm:text-[15px]">
            {t.aboutBody}
          </p>

          <div className="mt-6 flex items-start gap-2.5 rounded-[2px] border border-[#1A2432] bg-[#0D1520] px-3.5 py-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#55C9A5]" />
            <p className="sd-mono text-[11px] leading-[1.55] text-[#7D8999]">
              {t.aboutNote}
            </p>
          </div>
        </motion.div>

        {/* Three discipline pillars */}
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          {t.aboutPillars.map((pillar, idx) => (
            <motion.div
              key={pillar.code}
              initial={{ opacity: 0.92, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="sd-card flex flex-col justify-between p-5"
            >
              <div>
                <span className="sd-mono inline-block rounded-[2px] border border-[#55C9A5]/30 bg-[#55C9A5]/10 px-2 py-0.5 text-[10px] tracking-[0.12em] text-[#55C9A5]">
                  {pillar.code}
                </span>
                <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-[#E5E7EB]">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-[#7D8999]">
                  {pillar.text}
                </p>
              </div>
              <div className="mt-6 h-[1px] w-full bg-gradient-to-r from-[#55C9A5]/50 to-transparent" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
