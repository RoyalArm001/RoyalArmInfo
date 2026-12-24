"use client";

import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { NAV_ITEMS } from "./data";
import { inter, jetbrainsMono } from "./fonts";
import Header from "./components/Header";
import Hero from "./components/Hero";
import AboutSection from "./components/AboutSection";
import ProjectsSection from "./components/ProjectsSection";
import NetworkTopology from "./components/NetworkTopology";
import SkillsAndServices from "./components/SkillsAndServices";
import TerminalSection from "./components/TerminalSection";
import ContactSection from "./components/ContactSection";
import type { Lang, SectionId } from "./types";
import "./noc.css";

interface PortfolioProps {
  initialLang?: Lang;
  structuredData?: Record<string, unknown>;
}

export default function Portfolio({ initialLang = "en", structuredData }: PortfolioProps) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [activeSection, setActiveSection] = useState<SectionId>("home");

  useEffect(() => {
    setLang(initialLang);
  }, [initialLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
  }, [lang]);

  useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id);
    const observers: IntersectionObserver[] = [];

    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          }
        },
        { rootMargin: "-30% 0px -55% 0px", threshold: 0.01 },
      );
      obs.observe(el);
      observers.push(obs);
    }

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`sd-noc-root ${inter.variable} ${jetbrainsMono.variable}`}
        data-portfolio-lang={lang}
      >
        {structuredData && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
            }}
          />
        )}

        <Header lang={lang} activeSection={activeSection} onLangChange={setLang} />

        <main id="main-content">
          <Hero lang={lang} />
          <AboutSection lang={lang} />
          <ProjectsSection lang={lang} />
          <NetworkTopology lang={lang} />
          <SkillsAndServices lang={lang} />
          <TerminalSection lang={lang} />
          <ContactSection lang={lang} onLangChange={setLang} />
        </main>
      </div>
    </MotionConfig>
  );
}
