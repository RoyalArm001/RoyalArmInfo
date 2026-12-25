"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { jetbrainsMono } from "../fonts";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { CERTIFICATES_COPY, type CertificateItem } from "./data";

interface CertificateViewerProps {
  items: CertificateItem[];
  activeIndex: number;
  lang: WelcomeLang;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}

const ZOOM_MIN = 1;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.5;

export default function CertificateViewer({
  items,
  activeIndex,
  lang,
  onClose,
  onChangeIndex,
}: CertificateViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [mounted, setMounted] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const item = items[activeIndex];
  const copy = CERTIFICATES_COPY[lang];
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < items.length - 1;
  const isPdfOnly = Boolean(item.pdfUrl && !item.previewImage);

  useEffect(() => {
    setZoom(1);
  }, [activeIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && hasPrev) {
        e.preventDefault();
        onChangeIndex(activeIndex - 1);
      } else if (e.key === "ArrowRight" && hasNext) {
        e.preventDefault();
        onChangeIndex(activeIndex + 1);
      } else if ((e.key === "+" || e.key === "=") && !isPdfOnly) {
        e.preventDefault();
        setZoom((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))));
      } else if (e.key === "-" && !isPdfOnly) {
        e.preventDefault();
        setZoom((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))));
      } else if (e.key === "0" && !isPdfOnly) {
        e.preventDefault();
        setZoom(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, hasNext, hasPrev, isPdfOnly, onChangeIndex, onClose]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoom > 1) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoom > 1 || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (delta > 56 && hasPrev) onChangeIndex(activeIndex - 1);
    else if (delta < -56 && hasNext) onChangeIndex(activeIndex + 1);
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className={`sd-c-modal ${jetbrainsMono.variable}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.title[lang]}
      data-cert-viewer="true"
      data-cert-index={String(activeIndex)}
      data-cert-zoom={String(zoom)}
    >
      <div className="sd-c-modal-backdrop" onClick={onClose} aria-hidden="true" />

      <div className="sd-c-modal-shell">
        <div className="sd-c-modal-top">
          <div className="sd-c-modal-title-group">
            <span className="sd-c-modal-slot">
              {item.slot} // {String(activeIndex + 1).padStart(2, "0")}/
              {String(items.length).padStart(2, "0")}
            </span>
            <h3 className="sd-c-modal-title" lang={lang}>
              {item.title[lang]}
            </h3>
          </div>

          <div className="sd-c-modal-controls">
            {!isPdfOnly && (
              <div className="sd-c-zoom-group" role="group" aria-label="Zoom controls">
                <button
                  type="button"
                  className="sd-c-icon-btn"
                  onClick={() =>
                    setZoom((z) => Math.max(ZOOM_MIN, Number((z - ZOOM_STEP).toFixed(2))))
                  }
                  disabled={zoom <= ZOOM_MIN}
                  aria-label={copy.zoomOutAria}
                  data-zoom-out="true"
                >
                  <ZoomOut size={15} strokeWidth={1.75} />
                </button>
                <span className="sd-c-zoom-readout">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  className="sd-c-icon-btn"
                  onClick={() =>
                    setZoom((z) => Math.min(ZOOM_MAX, Number((z + ZOOM_STEP).toFixed(2))))
                  }
                  disabled={zoom >= ZOOM_MAX}
                  aria-label={copy.zoomInAria}
                  data-zoom-in="true"
                >
                  <ZoomIn size={15} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="sd-c-icon-btn"
                  onClick={() => setZoom(1)}
                  disabled={zoom === 1}
                  aria-label={copy.zoomResetAria}
                  data-zoom-reset="true"
                >
                  <RotateCcw size={14} strokeWidth={1.75} />
                </button>
              </div>
            )}

            {item.pdfUrl && (
              <a
                href={item.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-c-modal-link"
              >
                <FileText size={14} strokeWidth={1.75} />
                <span>{copy.openPdf}</span>
              </a>
            )}

            <button
              ref={closeBtnRef}
              type="button"
              className="sd-c-icon-btn sd-c-close-btn"
              onClick={onClose}
              aria-label={copy.closeAria}
              data-cert-close="true"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div
          className="sd-c-modal-stage"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            className="sd-c-stage-arrow sd-c-stage-prev"
            onClick={() => hasPrev && onChangeIndex(activeIndex - 1)}
            disabled={!hasPrev}
            aria-label={copy.prevAria}
            data-viewer-prev="true"
          >
            <ChevronLeft size={20} strokeWidth={1.75} />
          </button>

          <div className="sd-c-stage-viewport">
            {item.pdfUrl ? (
              <iframe
                src={item.pdfUrl}
                title={item.title[lang]}
                className="sd-c-pdf-frame"
              />
            ) : item.previewImage ? (
              <div className="sd-c-zoom-canvas">
                <img
                  src={item.previewImage}
                  alt={item.title[lang]}
                  className="sd-c-viewer-img"
                  style={{ transform: `scale(${zoom})` }}
                  onClick={() => setZoom((z) => (z === 1 ? 1.5 : 1))}
                />
              </div>
            ) : (
              <div className="sd-c-zoom-canvas">
                <div
                  className="sd-c-viewer-placeholder"
                  style={{ transform: `scale(${zoom})` }}
                  onClick={() => setZoom((z) => (z === 1 ? 1.5 : 1))}
                >
                  <span className="sd-c-vp-brk sd-c-vp-tl" aria-hidden="true" />
                  <span className="sd-c-vp-brk sd-c-vp-tr" aria-hidden="true" />
                  <span className="sd-c-vp-brk sd-c-vp-bl" aria-hidden="true" />
                  <span className="sd-c-vp-brk sd-c-vp-br" aria-hidden="true" />
                  <FileText size={36} strokeWidth={1.25} className="sd-c-vp-icon" />
                  <span className="sd-c-vp-badge">{copy.placeholderBadge} // {item.slot}</span>
                  <p className="sd-c-vp-title" lang={lang}>
                    {item.title[lang]}
                  </p>
                  <p className="sd-c-vp-hint" lang={lang}>
                    {copy.placeholderHint}
                  </p>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sd-c-stage-arrow sd-c-stage-next"
            onClick={() => hasNext && onChangeIndex(activeIndex + 1)}
            disabled={!hasNext}
            aria-label={copy.nextAria}
            data-viewer-next="true"
          >
            <ChevronRight size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div className="sd-c-modal-foot">
          <div className="sd-c-meta-strip">
            <span>
              <strong>{copy.issuerLabel}:</strong> {item.issuer[lang]}
            </span>
            <span>
              <strong>{copy.dateLabel}:</strong> {item.issueDate ?? copy.pendingValue}
            </span>
            <span>
              <strong>{copy.idLabel}:</strong> {item.credentialId ?? copy.pendingValue}
            </span>
          </div>

          {item.verificationUrl && (
            <a
              href={item.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sd-c-verify-link"
            >
              <span>{copy.verifyLabel}</span>
              <ExternalLink size={13} strokeWidth={1.75} />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
