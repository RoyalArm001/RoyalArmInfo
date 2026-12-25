import type { ProjectItem } from "../types";

export const infrastructureProject: ProjectItem = {
  id: "project-infrastructure-slot",
  number: "06",
  category: "INFRASTRUCTURE",
  name: {
    hy: "Ենթակառուցվածքի նախագիծ — Նմուշ (կավելացվի)",
    en: "Infrastructure Project — Placeholder",
    ru: "Инфраструктурный проект — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ համալիր ՏՏ ենթակառուցվածքի նախագծի համար։",
    en: "Editable slot reserved for a real end-to-end IT infrastructure case study.",
    ru: "Редактируемая карточка для комплексного инфраструктурного проекта.",
  },
  tags: ["TAG_PENDING"],
  screenshot: null,
  liveUrl: null,
  githubUrl: null,
  demoUrl: null,
  isPlaceholder: true,
  architectureKind: "network",
  architectureImage: null,
  architectureNodes: [
    { id: "edge", label: "PERIMETER", sublabel: "WAN / VPN" },
    { id: "core", label: "NETWORK", sublabel: "Switches / WiFi" },
    { id: "compute", label: "SERVERS", sublabel: "VMs / Services" },
    { id: "backup", label: "BACKUP", sublabel: "Recovery" },
  ],
  caseStudy: {
    overview: {
      hy: "Համալիր ՏՏ ենթակառուցվածքի ընդհանուր նկարագրություն։",
      en: "Overview of the infrastructure design and goals.",
      ru: "Обзор архитектуры и целей инфраструктурного проекта.",
    },
    whatICreated: {
      hy: "Կնկարագրվեն ներդրված ենթակառուցվածքային բաղադրիչները։",
      en: "Infrastructure layers designed, configured, and delivered.",
      ru: "Спроектированные и внедренные уровни инфраструктуры.",
    },
    problem: {
      hy: "Նախագծի մեկնարկային խնդիրներն ու պահանջները։",
      en: "Initial architectural requirements and constraints.",
      ru: "Исходные требования и ограничения проекта.",
    },
    solution: {
      hy: "Ընտրված ինտեգրված ենթակառուցվածքային լուծումը։",
      en: "Integrated infrastructure solution implemented.",
      ru: "Реализованное комплексное инфраструктурное решение.",
    },
    howIBuiltIt: {
      hy: "Փուլային ներդրում, փաստաթղթավորում և ստուգում։",
      en: "Phased rollout, documentation, and verification process.",
      ru: "Поэтапное внедрение, документация и проверка.",
    },
    challengesAndSolutions: {
      hy: ["Ներդրման ընթացքում առաջացած խնդիրներն ու լուծումները կավելացվեն այստեղ։"],
      en: ["Implementation challenges and resolutions will be listed here."],
      ru: ["Сложности внедрения и решения будут перечислены здесь."],
    },
    finalResult: {
      hy: "Արդյունքների ամփոփում՝ առանց գաղտնի տվյալների։",
      en: "Verified final result without confidential details.",
      ru: "Подтвержденный итог без конфиденциальных данных.",
    },
  },
  gallery: [
    {
      id: "infra-gal-1",
      src: null,
      kind: "diagram",
      caption: {
        hy: "Ենթակառուցվածքի սխեմա (կավելացվի)",
        en: "Infrastructure diagram (pending)",
        ru: "Схема инфраструктуры (ожидается)",
      },
    },
  ],
};
