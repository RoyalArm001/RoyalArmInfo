"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  ExternalLink,
  Image as ImageIcon,
  Network,
  PlayCircle,
  X,
} from "lucide-react";
import { jetbrainsMono } from "../fonts";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { PROJECTS_COPY, type ProjectItem } from "./index";

interface ProjectCaseStudyModalProps {
  project: ProjectItem;
  lang: WelcomeLang;
  onClose: () => void;
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </svg>
  );
}

export default function ProjectCaseStudyModal({
  project,
  lang,
  onClose,
}: ProjectCaseStudyModalProps) {
  const [mounted, setMounted] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const copy = PROJECTS_COPY[lang];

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
      className={`sd-pr-modal ${jetbrainsMono.variable}`}
      role="dialog"
      aria-modal="true"
      aria-label={project.name[lang]}
      data-case-study-modal="true"
      data-case-study-id={project.id}
    >
      <div className="sd-pr-modal-backdrop" onClick={onClose} aria-hidden="true" />

      <div className="sd-pr-modal-shell">
        <div className="sd-pr-modal-head">
          <div className="sd-pr-modal-head-copy">
            <span className="sd-pr-modal-kicker">
              PRJ_{project.number} // {project.category}
              {project.isPlaceholder ? ` // ${copy.placeholderBadge}` : ""}
            </span>
            <h3 className="sd-pr-modal-title" lang={lang}>
              {project.name[lang]}
            </h3>
          </div>

          <div className="sd-pr-modal-head-actions">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-pr-head-link"
              >
                <ExternalLink size={13} strokeWidth={1.75} />
                <span>{copy.liveWebsite}</span>
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-pr-head-link"
              >
                <GitHubIcon />
                <span>{copy.github}</span>
              </a>
            )}
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-pr-head-link"
              >
                <PlayCircle size={13} strokeWidth={1.75} />
                <span>{copy.openDemo}</span>
              </a>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              className="sd-pr-close-btn"
              onClick={onClose}
              aria-label={copy.closeAria}
              data-case-study-close="true"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="sd-pr-modal-scroll">
          <div className="sd-pr-cs-grid">
            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.overview}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.overview[lang]}</p>
            </section>

            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.whatICreated}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.whatICreated[lang]}</p>
            </section>

            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.problem}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.problem[lang]}</p>
            </section>

            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.solution}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.solution[lang]}</p>
            </section>

            <section className="sd-pr-cs-block sd-pr-cs-wide">
              <h4 className="sd-pr-cs-title">{copy.sections.howIBuiltIt}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.howIBuiltIt[lang]}</p>
            </section>

            <section className="sd-pr-cs-block sd-pr-cs-wide">
              <h4 className="sd-pr-cs-title">{copy.sections.technologies}</h4>
              <div className="sd-pr-cs-tags">
                {project.tags.map((tag) => (
                  <span key={tag} className="sd-pr-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </section>

            <section className="sd-pr-cs-block sd-pr-cs-wide">
              <h4 className="sd-pr-cs-title">{copy.sections.architecture}</h4>
              {project.architectureImage ? (
                <img
                  src={project.architectureImage}
                  alt={copy.sections.architecture}
                  className="sd-pr-arch-img"
                />
              ) : (
                <div className="sd-pr-arch-diagram" aria-label={`Architecture diagram (${project.architectureKind})`}>
                  {project.architectureNodes.map((node, idx) => (
                    <div key={node.id} className="sd-pr-arch-step">
                      <div className="sd-pr-arch-node">
                        <span className="sd-pr-arch-node-label">{node.label}</span>
                        {node.sublabel && (
                          <span className="sd-pr-arch-node-sub">{node.sublabel}</span>
                        )}
                      </div>
                      {idx < project.architectureNodes.length - 1 && (
                        <ArrowRight size={15} strokeWidth={1.6} className="sd-pr-arch-arrow" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="sd-pr-cs-block sd-pr-cs-wide">
              <h4 className="sd-pr-cs-title">{copy.sections.gallery}</h4>
              <div className="sd-pr-gallery">
                {project.gallery.map((media) => (
                  <figure key={media.id} className="sd-pr-gal-item">
                    {media.src ? (
                      <img src={media.src} alt={media.caption[lang]} className="sd-pr-gal-img" />
                    ) : (
                      <div className="sd-pr-gal-ph">
                        {media.kind === "diagram" ? (
                          <Network size={22} strokeWidth={1.35} />
                        ) : media.kind === "demo" ? (
                          <PlayCircle size={22} strokeWidth={1.35} />
                        ) : (
                          <ImageIcon size={22} strokeWidth={1.35} />
                        )}
                        <span>{media.kind.toUpperCase()} // PENDING</span>
                      </div>
                    )}
                    <figcaption className="sd-pr-gal-cap" lang={lang}>
                      {media.caption[lang]}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>

            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.challenges}</h4>
              <ul className="sd-pr-cs-list">
                {project.caseStudy.challengesAndSolutions[lang].map((line, i) => (
                  <li key={i} lang={lang}>
                    <span className="sd-pr-bullet" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="sd-pr-cs-block">
              <h4 className="sd-pr-cs-title">{copy.sections.result}</h4>
              <p className="sd-pr-cs-text" lang={lang}>{project.caseStudy.finalResult[lang]}</p>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
