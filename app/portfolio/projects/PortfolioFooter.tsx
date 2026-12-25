"use client";

import { ArrowUp } from "lucide-react";

export default function PortfolioFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="sd-pr-footer" data-portfolio-footer="true">
      <div className="sd-pr-footer-inner">
        <span className="sd-pr-foot-copy">&copy; Sipan Danielyan</span>

        <span className="sd-pr-foot-status">
          <span className="sd-pr-foot-dot" aria-hidden="true" />
          SYSTEM ONLINE
        </span>

        <button
          type="button"
          className="sd-pr-back-top"
          onClick={scrollToTop}
          data-back-to-top="true"
        >
          <span>BACK TO TOP</span>
          <ArrowUp size={13} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
