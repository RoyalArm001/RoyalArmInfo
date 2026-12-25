"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Code2, ExternalLink, Globe, Network } from "lucide-react";
import type { WelcomeLang } from "../welcome/WelcomeHeader";
import { useRevealInView } from "../shared/useRevealInView";
import ProjectCaseStudyModal from "./ProjectCaseStudyModal";
import { FILTER_LABELS, PROJECT_FILTERS, PROJECTS_COPY } from "./meta";
import { PROJECTS, type FilterCategory, type ProjectItem } from "./index";
import "./projects.css";

interface ProjectsSectionProps {
  lang: WelcomeLang;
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

function PreviewIcon({ kind }: { kind: ProjectItem["architectureKind"] }) {
  if (kind === "network") return <Network size={26} strokeWidth={1.3} aria-hidden="true" />;
  if (kind === "software") return <Code2 size={26} strokeWidth={1.3} aria-hidden="true" />;
  return <Globe size={26} strokeWidth={1.3} aria-hidden="true" />;
}

export default function ProjectsSection({ lang }: ProjectsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useRevealInView(sectionRef);
  const [filter, setFilter] = useState<FilterCategory>("ALL");
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastIdRef = useRef<string | null>(null);
  const copy = PROJECTS_COPY[lang];

  const visibleProjects = useMemo(
    () => (filter === "ALL" ? PROJECTS : PROJECTS.filter((p) => p.category === filter)),
    [filter],
  );

  const openProject = (project: ProjectItem) => {
    lastIdRef.current = project.id;
    setActiveProject(project);
  };

  const closeProject = () => {
    setActiveProject(null);
    const id = lastIdRef.current;
    if (id) {
      window.requestAnimationFrame(() => triggerRefs.current[id]?.focus());
    }
  };

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="sd-pr-section"
      aria-label={copy.sectionAria}
      data-projects-section="true"
      data-projects-lang={lang}
      data-active-filter={filter}
    >
      <div className="sd-pr-inner">
        <div className="sd-pr-head">
          <div className="sd-pr-heading-wrap">
            <span className="sd-pr-kicker" lang={lang}>{copy.kicker}</span>
            <h2 className="sd-pr-heading" lang={lang}>
              {copy.heading}
            </h2>
            <p className="sd-pr-subtitle" lang={lang}>
              {copy.subtitle}
            </p>
          </div>

          <div className="sd-pr-filters" role="group" aria-label={copy.filtersAria}>
            {PROJECT_FILTERS.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  aria-pressed={active}
                  data-filter-btn={cat}
                  className={`sd-pr-filter-btn ${active ? "is-active" : ""}`}
                  lang={lang}
                >
                  {FILTER_LABELS[lang][cat]}
                </button>
              );
            })}
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <p className="sd-pr-empty" lang={lang}>
            {copy.emptyState}
          </p>
        ) : (
          <div className="sd-pr-grid">
            {visibleProjects.map((project, idx) => (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.2), ease: [0.22, 1, 0.36, 1] }}
                className="sd-pr-card"
                data-project-card={project.id}
                data-project-category={project.category}
              >
                <button
                  type="button"
                  className="sd-pr-shot"
                  onClick={() => openProject(project)}
                  aria-label={`${copy.viewDetails}: ${project.name[lang]}`}
                >
                  {project.screenshot ? (
                    <img
                      src={project.screenshot}
                      alt={project.name[lang]}
                      className="sd-pr-shot-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="sd-pr-shot-ph">
                      <span className="sd-pr-shot-frame" aria-hidden="true" />
                      <PreviewIcon kind={project.architectureKind} />
                      <span className="sd-pr-shot-label">{copy.noScreenshot}</span>
                    </div>
                  )}

                  <span className="sd-pr-num">{project.number}</span>
                  <span className="sd-pr-cat" lang={lang}>{FILTER_LABELS[lang][project.category]}</span>
                </button>

                <div className="sd-pr-body">
                  <h3 className="sd-pr-title" lang={lang}>
                    {project.name[lang]}
                  </h3>
                  <p className="sd-pr-desc" lang={lang}>
                    {project.shortDescription[lang]}
                  </p>

                  <div className="sd-pr-tags">
                    {project.tags.map((tag) => (
                      <span key={tag} className="sd-pr-tag">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="sd-pr-actions">
                    <button
                      ref={(el) => {
                        triggerRefs.current[project.id] = el;
                      }}
                      type="button"
                      className="sd-pr-details-btn"
                      onClick={() => openProject(project)}
                      data-view-details={project.id}
                    >
                      <span>{copy.viewDetails}</span>
                      <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>

                    <div className="sd-pr-ext-links">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sd-pr-ext-btn"
                          title={copy.liveWebsite}
                          aria-label={`${copy.liveWebsite}: ${project.name[lang]}`}
                        >
                          <ExternalLink size={14} strokeWidth={1.75} />
                        </a>
                      )}
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sd-pr-ext-btn"
                          title={copy.github}
                          aria-label={`${copy.github}: ${project.name[lang]}`}
                        >
                          <GitHubIcon />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {activeProject && (
        <ProjectCaseStudyModal project={activeProject} lang={lang} onClose={closeProject} />
      )}
    </section>
  );
}
