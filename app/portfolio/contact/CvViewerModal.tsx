"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, FileText, X } from "lucide-react";
import { jetbrainsMono } from "../fonts";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { CONTACT_COPY } from "./data";

interface CvViewerModalProps {
  lang: WelcomeLang;
  cvFileUrl: string | null;
  cvFileName: string;
  onClose: () => void;
}

export default function CvViewerModal({
  lang,
  cvFileUrl,
  cvFileName,
  onClose,
}: CvViewerModalProps) {
  const [mounted, setMounted] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const copy = CONTACT_COPY[lang];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={`sd-ct-modal ${jetbrainsMono.variable}`}
      role="dialog"
      aria-modal="true"
      aria-label={copy.cvModalTitle}
      data-cv-modal="true"
    >
      <div className="sd-ct-modal-backdrop" onClick={onClose} aria-hidden="true" />

      <div className="sd-ct-modal-shell">
        <div className="sd-ct-modal-head">
          <div className="sd-ct-modal-title-wrap">
            <span className="sd-ct-modal-kicker">// CURRICULUM VITAE</span>
            <h3 className="sd-ct-modal-title">{copy.cvModalTitle}</h3>
          </div>

          <div className="sd-ct-modal-actions">
            {cvFileUrl && (
              <a
                href={cvFileUrl}
                download={cvFileName}
                className="sd-ct-modal-dl"
              >
                <Download size={14} strokeWidth={1.75} />
                <span>{copy.downloadCv}</span>
              </a>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              className="sd-ct-modal-close"
              onClick={onClose}
              aria-label={copy.closeAria}
              data-cv-close="true"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="sd-ct-modal-body">
          {cvFileUrl ? (
            <iframe
              src={cvFileUrl}
              title={copy.cvModalTitle}
              className="sd-ct-pdf-frame"
            />
          ) : (
            <div className="sd-ct-cv-placeholder">
              <span className="sd-ct-ph-brk sd-ct-ph-tl" aria-hidden="true" />
              <span className="sd-ct-ph-brk sd-ct-ph-tr" aria-hidden="true" />
              <span className="sd-ct-ph-brk sd-ct-ph-bl" aria-hidden="true" />
              <span className="sd-ct-ph-brk sd-ct-ph-br" aria-hidden="true" />
              <FileText size={38} strokeWidth={1.25} className="sd-ct-ph-icon" />
              <span className="sd-ct-ph-code">PDF // PENDING</span>
              <p className="sd-ct-ph-title" lang={lang}>
                {copy.cvPlaceholderTitle}
              </p>
              <p className="sd-ct-ph-desc" lang={lang}>
                {copy.cvPlaceholderDesc}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
