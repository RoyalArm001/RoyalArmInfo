"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, Eye, FileText } from "lucide-react";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { useRevealInView } from "../shared/useRevealInView";
import CertificateViewer from "./CertificateViewer";
import { CERTIFICATES, CERTIFICATES_COPY } from "./data";
import "./certificates.css";

interface CertificatesSectionProps {
  lang: WelcomeLang;
}

export default function CertificatesSection({ lang }: CertificatesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useRevealInView(sectionRef);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastTriggerIdxRef = useRef<number | null>(null);

  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const copy = CERTIFICATES_COPY[lang];

  const syncBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    syncBounds();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", syncBounds, { passive: true });
    window.addEventListener("resize", syncBounds);
    return () => {
      el.removeEventListener("scroll", syncBounds);
      window.removeEventListener("resize", syncBounds);
    };
  }, [syncBounds]);

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".sd-c-card");
    const step = card ? card.offsetWidth + 20 : Math.round(el.clientWidth * 0.8);
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByCard(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByCard(1);
    }
  };

  const openViewer = (idx: number) => {
    lastTriggerIdxRef.current = idx;
    setViewerIndex(idx);
  };

  const closeViewer = () => {
    setViewerIndex(null);
    const idx = lastTriggerIdxRef.current;
    if (idx !== null) {
      window.requestAnimationFrame(() => triggerRefs.current[idx]?.focus());
    }
  };

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="sd-c-section"
      aria-label="Professional certificates"
      data-certificates-section="true"
      data-certificates-lang={lang}
    >
      <div className="sd-c-inner">
        <div className="sd-c-head">
          <div className="sd-c-heading-block">
            <span className="sd-c-kicker">// CERTIFICATIONS</span>
            <h2 className="sd-c-heading" lang={lang}>
              {copy.heading}
            </h2>
          </div>

          <div className="sd-c-arrows" role="group" aria-label="Gallery navigation">
            <button
              type="button"
              className="sd-c-arrow-btn"
              onClick={() => scrollByCard(-1)}
              disabled={!canPrev}
              aria-label={copy.prevAria}
              data-gallery-prev="true"
            >
              <ChevronLeft size={18} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="sd-c-arrow-btn"
              onClick={() => scrollByCard(1)}
              disabled={!canNext}
              aria-label={copy.nextAria}
              data-gallery-next="true"
            >
              <ChevronRight size={18} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="sd-c-track"
          tabIndex={0}
          role="region"
          aria-label="Horizontal certificate gallery"
          onKeyDown={handleTrackKeyDown}
        >
          {CERTIFICATES.map((cert, idx) => (
            <motion.article
              key={cert.id}
              initial={{ opacity: 0, y: 18 }}
              animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{ duration: 0.48, delay: Math.min(idx * 0.06, 0.24), ease: [0.22, 1, 0.36, 1] }}
              className="sd-c-card"
              data-cert-card={cert.slot}
            >
              <button
                type="button"
                className="sd-c-preview"
                onClick={() => openViewer(idx)}
                aria-label={`${copy.viewBtn}: ${cert.title[lang]}`}
              >
                {cert.previewImage ? (
                  <img
                    src={cert.previewImage}
                    alt={cert.title[lang]}
                    className="sd-c-preview-img"
                    loading="lazy"
                  />
                ) : (
                  <div className="sd-c-preview-placeholder">
                    <span className="sd-c-ph-grid" aria-hidden="true" />
                    <FileText size={28} strokeWidth={1.25} className="sd-c-ph-icon" />
                    <span className="sd-c-ph-tag">
                      {cert.pdfUrl ? "PDF READY" : `${copy.placeholderBadge} // ${cert.slot}`}
                    </span>
                  </div>
                )}

                <span className="sd-c-slot-badge">{cert.slot}</span>
              </button>

              <div className="sd-c-body">
                <h3 className="sd-c-title" lang={lang}>
                  {cert.title[lang]}
                </h3>
                <p className="sd-c-issuer" lang={lang}>
                  {cert.issuer[lang]}
                </p>

                <dl className="sd-c-meta">
                  <div className="sd-c-meta-row">
                    <dt>{copy.dateLabel}</dt>
                    <dd>{cert.issueDate ?? copy.pendingValue}</dd>
                  </div>
                  <div className="sd-c-meta-row">
                    <dt>{copy.idLabel}</dt>
                    <dd>{cert.credentialId ?? copy.pendingValue}</dd>
                  </div>
                </dl>

                <div className="sd-c-actions">
                  <button
                    ref={(el) => {
                      triggerRefs.current[idx] = el;
                    }}
                    type="button"
                    className="sd-c-view-btn"
                    onClick={() => openViewer(idx)}
                    data-view-cert={cert.slot}
                  >
                    <Eye size={14} strokeWidth={1.75} />
                    <span>{copy.viewBtn}</span>
                  </button>

                  {cert.verificationUrl ? (
                    <a
                      href={cert.verificationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sd-c-verify-icon"
                      aria-label={`${copy.verifyLabel}: ${cert.title[lang]}`}
                      title={copy.verifyLabel}
                    >
                      <ExternalLink size={14} strokeWidth={1.75} />
                    </a>
                  ) : (
                    <span className="sd-c-verify-pending" title="Verification URL pending">
                      URL: —
                    </span>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {viewerIndex !== null && (
        <CertificateViewer
          items={CERTIFICATES}
          activeIndex={viewerIndex}
          lang={lang}
          onClose={closeViewer}
          onChangeIndex={setViewerIndex}
        />
      )}
    </section>
  );
}
