"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Download, Eye, FileText, Mail, Phone } from "lucide-react";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { useRevealInView } from "../shared/useRevealInView";
import CvViewerModal from "./CvViewerModal";
import NetworkGlobeBg from "./NetworkGlobeBg";
import { CONTACT_CONFIG, CONTACT_COPY, CONTACT_ENTRIES, type ContactEntryDef } from "./data";
import "./contact.css";

interface ContactSectionProps {
  lang: WelcomeLang;
}

function ContactIcon({ type }: { type: ContactEntryDef["key"] }) {
  switch (type) {
    case "email":
      return <Mail size={16} strokeWidth={1.7} aria-hidden="true" />;
    case "phone":
      return <Phone size={16} strokeWidth={1.7} aria-hidden="true" />;
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 4L3 11l6.5 2.5L18 7l-6.5 8.5L15 20l6-16Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3Z" />
          <path d="M9.4 9.2c.2-.3.5-.3.7-.2l1 1c.2.2.2.5.1.7l-.5.6a6.4 6.4 0 0 0 2.6 2.6l.6-.5c.2-.1.5-.1.7.1l1 1c.2.2.2.5 0 .7l-.6.7c-.4.4-1 .5-1.6.3a9 9 0 0 1-4.8-4.8c-.2-.6-.1-1.2.3-1.6l.5-.6Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M8 10v6M8 7.5v.01M12 16v-3.5a2 2 0 0 1 4 0V16M12 10v6" />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
        </svg>
      );
  }
}

export default function ContactSection({ lang }: ContactSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useRevealInView(sectionRef);
  const [cvOpen, setCvOpen] = useState(false);
  const viewBtnRef = useRef<HTMLButtonElement>(null);
  const copy = CONTACT_COPY[lang];
  const hasCv = Boolean(CONTACT_CONFIG.cvFileUrl);

  const closeCvModal = () => {
    setCvOpen(false);
    window.requestAnimationFrame(() => viewBtnRef.current?.focus());
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="sd-ct-section"
      aria-label={copy.sectionAria}
      data-contact-section="true"
      data-contact-lang={lang}
    >
      <NetworkGlobeBg />

      <div className="sd-ct-inner">
        <div className="sd-ct-grid">
          {/* LEFT PANEL — CONTACT */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="sd-ct-panel"
          >
            <span className="sd-ct-kicker" lang={lang}>{copy.kicker}</span>
            <h2 className="sd-ct-heading" lang={lang}>
              {copy.heading}
            </h2>
            <p className="sd-ct-subtitle" lang={lang}>
              {copy.subtitle}
            </p>

            <ul className="sd-ct-list" aria-label={copy.channelsAria}>
              {CONTACT_ENTRIES.map((entry) => {
                const raw = CONTACT_CONFIG[entry.key];
                const href = raw
                  ? entry.hrefPrefix
                    ? `${entry.hrefPrefix}${raw}`
                    : raw
                  : null;
                const isExternal = Boolean(href && /^https?:\/\//i.test(href));

                if (href) {
                  return (
                    <li key={entry.key}>
                      <a
                        href={href}
                        target={isExternal ? "_blank" : undefined}
                        rel={isExternal ? "noopener noreferrer" : undefined}
                        className="sd-ct-row is-active"
                        data-contact-item={entry.key}
                      >
                        <span className="sd-ct-row-icon">
                          <ContactIcon type={entry.key} />
                        </span>
                        <span className="sd-ct-row-meta">
                          <span className="sd-ct-row-label" lang={lang}>{entry.label[lang]}</span>
                          <span className="sd-ct-row-value">{raw}</span>
                        </span>
                        <ArrowUpRight size={15} strokeWidth={1.75} className="sd-ct-row-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  );
                }

                return (
                  <li key={entry.key}>
                    <div
                      className="sd-ct-row is-disabled"
                      aria-disabled="true"
                      data-contact-item={entry.key}
                    >
                      <span className="sd-ct-row-icon">
                        <ContactIcon type={entry.key} />
                      </span>
                      <span className="sd-ct-row-meta">
                        <span className="sd-ct-row-label" lang={lang}>{entry.label[lang]}</span>
                        <span className="sd-ct-row-pending" lang={lang}>{copy.pending}</span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>

          {/* RIGHT PANEL — CURRICULUM VITAE */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="sd-ct-panel sd-ct-cv-panel"
          >
            <div className="sd-ct-cv-top">
              <span className="sd-ct-kicker" lang={lang}>{copy.cvKicker}</span>

              <div className="sd-ct-cv-id">
                <div className="sd-ct-cv-doc" aria-hidden="true">
                  <FileText size={26} strokeWidth={1.4} />
                  <span>PDF</span>
                </div>

                <div className="sd-ct-cv-copy">
                  <h3 className="sd-ct-cv-name" lang={lang}>{copy.cvName}</h3>
                  <p className="sd-ct-cv-role" lang={lang}>{copy.cvRolePrimary}</p>
                  <p className="sd-ct-cv-role" lang={lang}>{copy.cvRoleSecondary}</p>
                </div>
              </div>
            </div>

            <div className="sd-ct-cv-status" role="status">
              <span className={`sd-ct-status-dot ${hasCv ? "is-ready" : ""}`} aria-hidden="true" />
              <span lang={lang}>{hasCv ? copy.cvReadyNote : copy.cvPendingNote}</span>
            </div>

            <div className="sd-ct-cv-actions">
              <button
                ref={viewBtnRef}
                type="button"
                className="sd-ct-btn sd-ct-btn-primary"
                onClick={() => setCvOpen(true)}
                data-view-cv="true"
              >
                <Eye size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>[ {copy.viewCv} ]</span>
              </button>

              {hasCv && CONTACT_CONFIG.cvFileUrl ? (
                <a
                  href={CONTACT_CONFIG.cvFileUrl}
                  download={CONTACT_CONFIG.cvFileName}
                  className="sd-ct-btn sd-ct-btn-secondary"
                  data-download-cv="true"
                >
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>[ {copy.downloadCv} ]</span>
                </a>
              ) : (
                <button
                  type="button"
                  className="sd-ct-btn sd-ct-btn-secondary is-disabled"
                  disabled
                  aria-disabled="true"
                  title={copy.cvPendingNote}
                  data-download-cv="true"
                >
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>[ {copy.downloadCv} ]</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {cvOpen && (
        <CvViewerModal
          lang={lang}
          cvFileUrl={CONTACT_CONFIG.cvFileUrl}
          cvFileName={CONTACT_CONFIG.cvFileName}
          onClose={closeCvModal}
        />
      )}
    </section>
  );
}
