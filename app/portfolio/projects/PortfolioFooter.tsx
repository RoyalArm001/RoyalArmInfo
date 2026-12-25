"use client";

import { ArrowUp } from "lucide-react";
import type { WelcomeLang } from "../welcome/WelcomeHeader";

const FOOTER_LABELS: Record<WelcomeLang, { status: string; top: string }> = {
  hy: { status: "ՀԱՄԱԿԱՐԳԸ ԱԿՏԻՎ Է", top: "ՎԵՐԵՎ" },
  en: { status: "SYSTEM ONLINE", top: "BACK TO TOP" },
  ru: { status: "СИСТЕМА ОНЛАЙН", top: "НАВЕРХ" },
};

export default function PortfolioFooter({ lang = "hy" }: { lang?: WelcomeLang }) {
  const labels = FOOTER_LABELS[lang];
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="sd-pr-footer" data-portfolio-footer="true" data-footer-lang={lang}>
      <div className="sd-pr-footer-inner">
        <span className="sd-pr-foot-copy">&copy; Sipan Danielyan</span>

        <span className="sd-pr-foot-status">
          <span className="sd-pr-foot-dot" aria-hidden="true" />
          {labels.status}
        </span>

        <button
          type="button"
          className="sd-pr-back-top"
          onClick={scrollToTop}
          data-back-to-top="true"
        >
          <span>{labels.top}</span>
          <ArrowUp size={13} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
