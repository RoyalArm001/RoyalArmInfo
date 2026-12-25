import type { ProjectItem } from "../types";

export const automationProject: ProjectItem = {
  id: "project-automation-slot",
  number: "05",
  category: "AUTOMATION",
  name: {
    hy: "Ավտոմատացման նախագիծ — Նմուշ (կավելացվի)",
    en: "Automation Project — Placeholder",
    ru: "Проект автоматизации — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ սկրիպտների կամ ՏՏ ավտոմատացման նախագծի համար։",
    en: "Editable slot reserved for a real IT automation script or workflow.",
    ru: "Редактируемая карточка для реального проекта автоматизации ИТ.",
  },
  tags: ["TAG_PENDING"],
  screenshot: null,
  liveUrl: null,
  githubUrl: null,
  demoUrl: null,
  isPlaceholder: true,
  architectureKind: "software",
  architectureImage: null,
  architectureNodes: [
    { id: "trig", label: "TRIGGER", sublabel: "Schedule / Event" },
    { id: "script", label: "RUNNER", sublabel: "Script / API" },
    { id: "target", label: "TARGETS", sublabel: "Nodes / Services" },
    { id: "report", label: "NOTIFY", sublabel: "Status / Log" },
  ],
  caseStudy: {
    overview: {
      hy: "Ավտոմատացման նախագծի համառոտ նկարագրություն։",
      en: "Summary of the automation workflow and scope.",
      ru: "Краткое описание процесса автоматизации.",
    },
    whatICreated: {
      hy: "Նշվելու են գրված սկրիպտները կամ աշխատանքային խողովակաշարերը։",
      en: "Scripts, scheduled jobs, or integrations built.",
      ru: "Созданные скрипты, задания и интеграции.",
    },
    problem: {
      hy: "Կրկնվող ձեռքով գործողությունը, որը պահանջում էր ավտոմատացում։",
      en: "Manual repetitive workflow that needed automation.",
      ru: "Повторяющаяся ручная задача, требовавшая автоматизации.",
    },
    solution: {
      hy: "Մշակված ավտոմատացված լուծումը։",
      en: "Implemented automated solution and safeguards.",
      ru: "Реализованное автоматизированное решение.",
    },
    howIBuiltIt: {
      hy: "Իրականացման և ստուգման փուլերը։",
      en: "Implementation, error handling, and testing steps.",
      ru: "Этапы реализации, обработки ошибок и тестирования.",
    },
    challengesAndSolutions: {
      hy: ["Խնդիրներն ու լուծումները կավելացվեն այստեղ։"],
      en: ["Workflow challenges and fixes will be added here."],
      ru: ["Сложности и решения будут добавлены здесь."],
    },
    finalResult: {
      hy: "Վերջնական արդյունքի նկարագրությունը։",
      en: "Final verified outcome summary.",
      ru: "Итоговый результат без вымышленных метрик.",
    },
  },
  gallery: [
    {
      id: "auto-gal-1",
      src: null,
      kind: "demo",
      caption: {
        hy: "Աշխատանքային հոսքի ցուցադրություն (կավելացվի)",
        en: "Workflow demonstration (pending)",
        ru: "Демонстрация процесса (ожидается)",
      },
    },
  ],
};
