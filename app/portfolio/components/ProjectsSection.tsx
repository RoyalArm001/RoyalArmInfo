"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Layers, X } from "lucide-react";
import { PROJECT_CATEGORIES, PROJECTS, UI_COPY } from "../data";
import type { Lang, ProjectCategoryId, ProjectItem } from "../types";
import ProjectBlueprint from "./ProjectBlueprint";

interface ProjectsSectionProps {
  lang: Lang;
}

export default function ProjectsSection({ lang }: ProjectsSectionProps) {
  const [filter, setFilter] = useState<ProjectCategoryId>("all");
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const t = UI_COPY[lang];

  const visibleProjects =
    filter === "all" ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <section
      id="projects"
      className="sd-section mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="sd-kicker">{t.projectsKicker}</span>
          <h2 className="mt-2 text-[clamp(1.5rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[#E5E7EB]">
            {t.projectsTitle}
          </h2>
          <p className="mt-2 max-w-[68ch] text-[14px] text-[#7D8999]">
            {t.projectsSub}
          </p>
        </div>
        <span className="sd-mono inline-flex items-center gap-1.5 text-[11px] text-[#7D8999]">
          <Layers className="h-3.5 w-3.5 text-[#55C9A5]" />
          {visibleProjects.length} / {PROJECTS.length}
        </span>
      </div>

      {/* Category Filter Bar */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        {PROJECT_CATEGORIES.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`sd-mono rounded-[2px] border px-2.5 py-1.5 text-[10px] tracking-[0.06em] transition-colors ${
                active
                  ? "border-[#55C9A5] bg-[#55C9A5]/15 text-[#55C9A5]"
                  : "border-[#1A2432] bg-[#0A1018] text-[#7D8999] hover:border-[#2C3E54] hover:text-[#E5E7EB]"
              }`}
            >
              {cat.label[lang]}
            </button>
          );
        })}
      </div>

      {/* Bento Project Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {visibleProjects.map((project) => (
            <motion.article
              layout
              key={project.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="sd-card group flex flex-col overflow-hidden"
            >
              <ProjectBlueprint kind={project.blueprint} code={project.code} />

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <span className="sd-mono text-[9px] tracking-[0.12em] text-[#55C9A5]">
                    {PROJECT_CATEGORIES.find((c) => c.id === project.category)?.label[lang]}
                  </span>
                  <h3 className="mt-1.5 text-[14px] font-semibold leading-[1.35] text-[#E5E7EB]">
                    {project.title[lang]}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-[1.6] text-[#7D8999]">
                    {project.summary[lang]}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#1A2432]">
                  <div className="mb-3 flex flex-wrap gap-1">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="sd-mono rounded-[1px] border border-[#1A2432] bg-[#0D1520] px-1.5 py-0.5 text-[9.5px] text-[#9AA6B5]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelected(project)}
                    className="sd-mono flex w-full items-center justify-between rounded-[2px] border border-[#1A2432] bg-[#0D1520] px-3 py-1.5 text-[10.5px] tracking-[0.06em] text-[#E5E7EB] transition-colors group-hover:border-[#55C9A5]/50 group-hover:text-[#55C9A5]"
                  >
                    <span>{t.openCase}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>

      {/* Case Study Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020408]/85 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="sd-card sd-card-accent sd-noc-scroll max-h-[88svh] w-full max-w-[740px] overflow-y-auto bg-[#0A1018]"
            >
              <div className="flex items-center justify-between border-b border-[#1A2432] bg-[#0D1520] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="sd-mono text-[11px] font-semibold text-[#55C9A5]">
                    {selected.code}
                  </span>
                  <span className="sd-mono rounded-[1px] border border-[#D4A756]/35 px-1.5 py-0.5 text-[9px] text-[#D4A756]">
                    {selected.statusLabel[lang]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="sd-mono inline-flex items-center gap-1 rounded-[2px] border border-[#1A2432] px-2.5 py-1 text-[10px] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#E5E7EB]"
                  aria-label={t.closeLabel}
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{t.closeLabel}</span>
                </button>
              </div>

              <ProjectBlueprint kind={selected.blueprint} code={selected.code} />

              <div className="space-y-5 p-6">
                <div>
                  <span className="sd-mono text-[10px] tracking-[0.14em] text-[#55C9A5]">
                    {PROJECT_CATEGORIES.find((c) => c.id === selected.category)?.label[lang]}
                  </span>
                  <h3 id="case-study-title" className="mt-1 text-[20px] font-bold text-[#E5E7EB]">
                    {selected.title[lang]}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-[1.65] text-[#7D8999]">
                    {selected.summary[lang]}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[2px] border border-[#1A2432] bg-[#0D1520] p-4">
                    <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#55C9A5]">
                      {t.caseScope}
                    </h4>
                    <p className="mt-2 text-[13px] leading-[1.6] text-[#C5CCD6]">
                      {selected.caseStudy.scope[lang]}
                    </p>
                  </div>
                  <div className="rounded-[2px] border border-[#1A2432] bg-[#0D1520] p-4">
                    <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#55C9A5]">
                      {t.caseArch}
                    </h4>
                    <p className="mt-2 text-[13px] leading-[1.6] text-[#C5CCD6]">
                      {selected.caseStudy.architecture[lang]}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[2px] border border-[#1A2432] bg-[#060A10] p-4">
                    <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
                      {t.caseComp}
                    </h4>
                    <ul className="mt-2.5 space-y-1.5">
                      {selected.caseStudy.components[lang].map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[12.5px] text-[#E5E7EB]">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#55C9A5]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-[2px] border border-[#1A2432] bg-[#060A10] p-4">
                    <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
                      {t.caseDeliv}
                    </h4>
                    <ul className="mt-2.5 space-y-1.5">
                      {selected.caseStudy.deliverables[lang].map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[12.5px] text-[#E5E7EB]">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#55C9A5]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#1A2432]">
                  {selected.stack.map((tech) => (
                    <span
                      key={tech}
                      className="sd-mono rounded-[2px] border border-[#55C9A5]/30 bg-[#55C9A5]/10 px-2 py-0.5 text-[10px] text-[#55C9A5]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
