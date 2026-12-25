"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import WelcomeHeader, { type WelcomeLang } from "./WelcomeHeader";
import WelcomeTopologyBg from "./WelcomeTopologyBg";
import ProfileSection from "../profile/ProfileSection";
import CertificatesSection from "../certificates/CertificatesSection";
import ContactSection from "../contact/ContactSection";
import ProjectsSection from "../projects/ProjectsSection";
import PortfolioFooter from "../projects/PortfolioFooter";
import "./welcome.css";

const HERO_COPY: Record<
  WelcomeLang,
  {
    greeting: string;
    initLine: string;
    statusLabel: string;
    statusOnline: string;
    name: string;
    rolePrimary: string;
    roleSecondary: string;
    scrollLabel: string;
    scrollAria: string;
  }
> = {
  hy: {
    greeting: "Բարի գալուստ",
    initLine: "ՀԱՄԱԿԱՐԳԸ ՊԱՏՐԱՍՏ Է",
    statusLabel: "ԿԱՐԳԱՎԻՃԱԿ՝",
    statusOnline: "ԱԿՏԻՎ",
    name: "ՍԻՊԱՆ ԴԱՆԻԵԼՅԱՆ",
    rolePrimary: "ՏՏ ենթակառուցվածքների և ցանցերի մասնագետ",
    roleSecondary: "Վեբ ծրագրավորող",
    scrollLabel: "ԻՋՆԵԼ",
    scrollAria: "Իջնել անձնական պրոֆիլի բաժին",
  },
  en: {
    greeting: "Welcome",
    initLine: "SYSTEM INITIALIZED",
    statusLabel: "STATUS:",
    statusOnline: "ONLINE",
    name: "SIPAN DANIELYAN",
    rolePrimary: "IT Infrastructure & Network Specialist",
    roleSecondary: "Web Developer",
    scrollLabel: "SCROLL",
    scrollAria: "Scroll down to personal profile",
  },
  ru: {
    greeting: "Добро пожаловать",
    initLine: "СИСТЕМА ИНИЦИАЛИЗИРОВАНА",
    statusLabel: "СТАТУС:",
    statusOnline: "ОНЛАЙН",
    name: "СИПАН ДАНИЕЛЯН",
    rolePrimary: "Специалист по ИТ-инфраструктуре и сетям",
    roleSecondary: "Веб-разработчик",
    scrollLabel: "ВНИЗ",
    scrollAria: "Перейти к разделу профиля",
  },
};

export default function WelcomeExperience({
  initialLang,
}: {
  initialLang?: WelcomeLang;
} = {}) {
  const [lang, setLang] = useState<WelcomeLang>(initialLang ?? "hy");
  const [activeSection, setActiveSection] = useState<string>("home");

  useEffect(() => {
    if (initialLang) {
      setLang(initialLang);
      return;
    }
    try {
      const saved = localStorage.getItem("sd-portfolio-lang");
      if (saved === "hy" || saved === "en" || saved === "ru") {
        setLang(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [initialLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("sd-portfolio-lang", lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    const ids = ["home", "about", "certificates", "contact", "projects"];
    const updateActive = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (atBottom) {
        setActiveSection(ids[ids.length - 1]);
        return;
      }
      const probeY = 180;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= probeY) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  const handleScrollDown = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("about");
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const hero = HERO_COPY[lang];

  return (
    <>
      <WelcomeHeader lang={lang} activeSection={activeSection} onLangChange={setLang} />

      <main id="main-content" className="sd-w-main">
        <section
          id="home"
          className="sd-w-hero"
          aria-label={hero.greeting}
          data-welcome-section="true"
          data-welcome-lang={lang}
        >
          <WelcomeTopologyBg />

          {/* Subtle corner registration brackets */}
          <span className="sd-w-corner sd-w-corner-tl" aria-hidden="true" />
          <span className="sd-w-corner sd-w-corner-tr" aria-hidden="true" />
          <span className="sd-w-corner sd-w-corner-bl" aria-hidden="true" />
          <span className="sd-w-corner sd-w-corner-br" aria-hidden="true" />

          <div className="sd-w-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="sd-w-terminal"
              role="status"
              aria-live="polite"
            >
              <span className="sd-w-term-line" lang={lang}>
                <span className="sd-w-prompt">&gt;</span> {hero.initLine}
              </span>
              <span className="sd-w-term-line" lang={lang}>
                <span className="sd-w-prompt">&gt;</span> {hero.statusLabel}{" "}
                <span className="sd-w-status-online">
                  <span className="sd-w-status-dot" aria-hidden="true" />
                  {hero.statusOnline}
                </span>
                <span className="sd-w-caret" aria-hidden="true" />
              </span>
            </motion.div>

            <motion.h1
              key={lang}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="sd-w-heading"
              lang={lang}
            >
              {hero.greeting}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, scaleX: 0.5 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="sd-w-rule"
              aria-hidden="true"
            />

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="sd-w-name"
              lang={lang}
            >
              {hero.name}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="sd-w-roles"
              lang={lang}
            >
              <span>{hero.rolePrimary}</span>
              <span>{hero.roleSecondary}</span>
            </motion.div>
          </div>

          <motion.a
            href="#about"
            onClick={handleScrollDown}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.48 }}
            className="sd-w-scroll sd-w-scroll-link"
            aria-label={hero.scrollAria}
          >
            <span className="sd-w-scroll-label" lang={lang}>
              {hero.scrollLabel}
            </span>
            <span className="sd-w-scroll-track" aria-hidden="true">
              <span className="sd-w-scroll-pulse" />
            </span>
          </motion.a>
        </section>

        <ProfileSection lang={lang} />
        <CertificatesSection lang={lang} />
        <ContactSection lang={lang} />
        <ProjectsSection lang={lang} />
      </main>
      <PortfolioFooter lang={lang} />
    </>
  );
}
