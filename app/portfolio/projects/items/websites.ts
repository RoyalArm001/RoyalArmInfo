import type { ProjectItem } from "../types";

// Editable placeholder — replace with real project details, screenshots, and links.
export const websitesProject: ProjectItem = {
  id: "project-website-slot",
  number: "01",
  category: "WEBSITES",
  name: {
    hy: "Վեբ նախագիծ — Նմուշ (կավելացվի)",
    en: "Website Project — Placeholder",
    ru: "Веб-проект — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ վեբ կայքի կամ հարթակի ներկայացման համար։",
    en: "Editable slot reserved for a real website or web platform case study.",
    ru: "Редактируемая карточка для реального веб-сайта или веб-платформы.",
  },
  tags: ["TAG_PENDING"],
  screenshot: null,
  liveUrl: null,
  githubUrl: null,
  demoUrl: null,
  isPlaceholder: true,
  architectureKind: "web",
  architectureImage: null,
  architectureNodes: [
    { id: "client", label: "CLIENT", sublabel: "Browser / PWA" },
    { id: "edge", label: "CDN / TLS", sublabel: "Edge Layer" },
    { id: "app", label: "WEB APP", sublabel: "Frontend / SSR" },
    { id: "api", label: "API / DB", sublabel: "Backend Data" },
  ],
  caseStudy: {
    overview: {
      hy: "Այստեղ կտեղադրվի նախագծի ընդհանուր նկարագրությունը, նպատակը և հիմնական գործառույթները։",
      en: "Project overview, purpose, and core scope will be added here.",
      ru: "Здесь будет размещено общее описание проекта, его цель и задачи.",
    },
    whatICreated: {
      hy: "Այստեղ կնկարագրվի՝ կոնկրետ ինչ է մշակվել և ստեղծվել նախագծի շրջանակում։",
      en: "Summary of the exact interfaces, services, or deliverables built.",
      ru: "Описание созданных интерфейсов, сервисов и функциональности.",
    },
    problem: {
      hy: "Խնդիրը կամ պահանջը, որի լուծման համար ստեղծվել է նախագիծը։",
      en: "The operational or user problem this project was designed to address.",
      ru: "Задача или проблема, для решения которой создан проект.",
    },
    solution: {
      hy: "Ընտրված մոտեցումը և տեխնիկական լուծումը։",
      en: "The chosen technical approach and implemented solution.",
      ru: "Выбранный технический подход и реализованное решение.",
    },
    howIBuiltIt: {
      hy: "Մշակման փուլերը, կառուցվածքը և տեղադրման ընթացքը։",
      en: "Development stages, structure, and deployment workflow.",
      ru: "Этапы разработки, архитектура и процесс развертывания.",
    },
    challengesAndSolutions: {
      hy: ["Տեխնիկական մարտահրավերների և լուծումների ցանկը կավելացվի այստեղ։"],
      en: ["Documented technical challenges and how they were resolved will be added here."],
      ru: ["Список технических сложностей и решений будет добавлен здесь."],
    },
    finalResult: {
      hy: "Վերջնական արդյունքի նկարագրությունը (առանց չստուգված թվերի կամ վիճակագրության)։",
      en: "Final verified outcome summary (no fabricated metrics).",
      ru: "Описание итогового результата без вымышленной статистики.",
    },
  },
  gallery: [
    {
      id: "web-gal-1",
      src: null,
      kind: "image",
      caption: {
        hy: "Գլխավոր էջի սքրինշոթ (կավելացվի)",
        en: "Homepage screenshot (pending)",
        ru: "Скриншот главной страницы (ожидается)",
      },
    },
    {
      id: "web-gal-2",
      src: null,
      kind: "diagram",
      caption: {
        hy: "Ճարտարապետության սխեմա (կավելացվի)",
        en: "Architecture diagram (pending)",
        ru: "Схема архитектуры (ожидается)",
      },
    },
  ],
};
