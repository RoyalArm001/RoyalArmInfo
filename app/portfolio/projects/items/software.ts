import type { ProjectItem } from "../types";

export const softwareProject: ProjectItem = {
  id: "project-software-slot",
  number: "02",
  category: "SOFTWARE",
  name: {
    hy: "Ծրագրային ապահովում — Նմուշ (կավելացվի)",
    en: "Software Project — Placeholder",
    ru: "Программное обеспечение — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ սոֆթվերային գործիքի կամ հավելվածի ներկայացման համար։",
    en: "Editable slot reserved for a real software tool or application demo.",
    ru: "Редактируемая карточка для реального ПО или приложения.",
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
    { id: "input", label: "INPUT / UI", sublabel: "Desktop / CLI" },
    { id: "core", label: "CORE LOGIC", sublabel: "Modules" },
    { id: "store", label: "STORAGE", sublabel: "Config / Data" },
    { id: "output", label: "OUTPUT", sublabel: "Logs / Reports" },
  ],
  caseStudy: {
    overview: {
      hy: "Ծրագրային նախագծի նկարագրությունը կավելացվի այս դաշտում։",
      en: "Overview of the software project will be added here.",
      ru: "Описание программного проекта будет добавлено здесь.",
    },
    whatICreated: {
      hy: "Նշվելու է՝ ինչ մոդուլներ, գործիքներ կամ ծրագրեր են ստեղծվել։",
      en: "Exact modules, tools, or software components created.",
      ru: "Перечень созданных модулей, инструментов и компонентов.",
    },
    problem: {
      hy: "Խնդրի ձևակերպումը կավելացվի իրական տվյալների հետ։",
      en: "Problem statement to be added with real project details.",
      ru: "Описание задачи будет добавлено вместе с реальными данными.",
    },
    solution: {
      hy: "Կիրառված ծրագրային լուծման նկարագրությունը։",
      en: "Implemented software solution summary.",
      ru: "Описание реализованного программного решения.",
    },
    howIBuiltIt: {
      hy: "Մշակման գործընթացը, տեխնոլոգիաներն ու թեստավորման մեթոդը։",
      en: "Build workflow, implementation approach, and verification process.",
      ru: "Процесс разработки, реализации и тестирования.",
    },
    challengesAndSolutions: {
      hy: ["Հանդիպած խնդիրներն ու կիրառված լուծումները կավելացվեն այստեղ։"],
      en: ["Key challenges and corresponding solutions will be listed here."],
      ru: ["Основные сложности и их решения будут указаны здесь."],
    },
    finalResult: {
      hy: "Վերջնական աշխատանքային արդյունքի ամփոփում։",
      en: "Verified final outcome summary.",
      ru: "Итоговый подтвержденный результат.",
    },
  },
  gallery: [
    {
      id: "sw-gal-1",
      src: null,
      kind: "demo",
      caption: {
        hy: "Ծրագրի դեմո ցուցադրություն (կավելացվի)",
        en: "Software demonstration (pending)",
        ru: "Демонстрация ПО (ожидается)",
      },
    },
  ],
};
