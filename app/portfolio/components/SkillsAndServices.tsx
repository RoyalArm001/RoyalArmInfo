"use client";

import { motion } from "framer-motion";
import {
  Code2,
  Compass,
  Lock,
  Network,
  Server,
  Shield,
  SlidersHorizontal,
  Terminal,
} from "lucide-react";
import { SERVICES, SKILL_GROUPS, UI_COPY } from "../data";
import type { Lang, ServiceItem } from "../types";

const SERVICE_ICON_MAP: Record<ServiceItem["icon"], typeof Network> = {
  network: Network,
  sliders: SlidersHorizontal,
  server: Server,
  shield: Shield,
  lock: Lock,
  code: Code2,
  terminal: Terminal,
  compass: Compass,
};

export default function SkillsAndServices({ lang }: { lang: Lang }) {
  const t = UI_COPY[lang];

  return (
    <section
      id="stack"
      className="sd-section mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-16"
    >
      {/* Technical Skills */}
      <div className="mb-6 flex flex-col gap-2">
        <span className="sd-kicker">{t.stackKicker}</span>
        <h2 className="text-[clamp(1.5rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[#E5E7EB]">
          {t.stackTitle}
        </h2>
        <p className="max-w-[64ch] text-[14px] text-[#7D8999]">{t.stackSub}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {SKILL_GROUPS.map((group, idx) => (
          <motion.div
            key={group.id}
            initial={{ opacity: 0.92, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.3, delay: idx * 0.04 }}
            className="sd-card sd-crosshairs flex flex-col justify-between p-5"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#1A2432] pb-3">
                <h3 className="text-[15px] font-semibold text-[#E5E7EB]">
                  {group.title[lang]}
                </h3>
                <span className="sd-mono rounded-[1px] border border-[#55C9A5]/35 bg-[#55C9A5]/10 px-2 py-0.5 text-[9.5px] tracking-[0.12em] text-[#55C9A5]">
                  {group.code}
                </span>
              </div>
              <p className="mt-3 text-[12.5px] leading-[1.6] text-[#7D8999]">
                {group.description[lang]}
              </p>
            </div>

            {/* Clean dashboard skill chips — zero invented percentages */}
            <div className="mt-5 grid grid-cols-2 gap-2">
              {group.items.map((item) => (
                <div
                  key={item}
                  className="sd-mono flex items-center gap-2 rounded-[2px] border border-[#1A2432] bg-[#0D1520] px-2.5 py-2 text-[11px] text-[#E5E7EB] transition-colors hover:border-[#55C9A5]/45"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#55C9A5]/80" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Services Bento Grid */}
      <div className="mt-12">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#1A2432] pb-3">
          <h3 className="text-[clamp(1.25rem,2.2vw,1.65rem)] font-bold tracking-[-0.02em] text-[#E5E7EB]">
            {t.servicesTitle}
          </h3>
          <span className="sd-mono text-[10px] tracking-[0.14em] text-[#55C9A5]">
            {SERVICES.length} MODULES
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((service, idx) => {
            const Icon = SERVICE_ICON_MAP[service.icon];
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0.92, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.28, delay: idx * 0.025 }}
                className="sd-card group flex flex-col justify-between p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#1A2432] bg-[#0D1520] text-[#55C9A5] transition-colors group-hover:border-[#55C9A5]/50">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="sd-mono text-[9.5px] tracking-[0.12em] text-[#7D8999]">
                      {service.code}
                    </span>
                  </div>
                  <h4 className="mt-3.5 text-[14px] font-semibold text-[#E5E7EB]">
                    {service.title[lang]}
                  </h4>
                  <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[#7D8999]">
                    {service.description[lang]}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
