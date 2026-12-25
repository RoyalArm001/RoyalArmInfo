import type { ProjectItem } from "../types";

export const networkingProject: ProjectItem = {
  id: "project-networking-slot",
  number: "03",
  category: "NETWORKING",
  name: {
    hy: "Ցանցային նախագիծ — Նմուշ (կավելացվի)",
    en: "Networking Project — Placeholder",
    ru: "Сетевой проект — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ ցանցային տոպոլոգիայի և կարգավորման նախագծի համար։",
    en: "Editable slot reserved for a real network topology or routing project.",
    ru: "Редактируемая карточка для реальной сетевой топологии или маршрутизации.",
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
    { id: "isp", label: "ISP", sublabel: "WAN Uplink" },
    { id: "fw", label: "FIREWALL", sublabel: "Security" },
    { id: "core", label: "CORE SWITCH", sublabel: "VLAN / Routing" },
    { id: "lan", label: "ACCESS / WIFI", sublabel: "Endpoints" },
  ],
  caseStudy: {
    overview: {
      hy: "Ցանցային նախագծի ընդհանուր նկարագրություն (առանց գաղտնի տվյալների)։",
      en: "High-level network project overview (no confidential topology details).",
      ru: "Общее описание сетевого проекта без конфиденциальных данных.",
    },
    whatICreated: {
      hy: "Կնկարագրվեն սեգմենտացման, երթուղավորման կամ VPN լուծումները։",
      en: "Summary of segmentation, routing, switching, or VPN architecture.",
      ru: "Описание сегментации, маршрутизации, коммутации и VPN.",
    },
    problem: {
      hy: "Նախկին ցանցի սահմանափակումները կավելացվեն այստեղ։",
      en: "Initial connectivity or reliability constraints will be documented here.",
      ru: "Исходные ограничения сети будут описаны здесь.",
    },
    solution: {
      hy: "Իրականացված անվտանգ ու կառավարվող ցանցային մոտեցումը։",
      en: "Implemented network design and security controls.",
      ru: "Реализованная архитектура и меры безопасности сети.",
    },
    howIBuiltIt: {
      hy: "Կարգավորման և ստուգման հիմնական փուլերը։",
      en: "Configuration, rollout, and validation steps.",
      ru: "Этапы настройки, внедрения и проверки.",
    },
    challengesAndSolutions: {
      hy: ["Տեխնիկական դժվարություններն ու լուծումները կավելացվեն այստեղ։"],
      en: ["Networking challenges and fixes will be added here."],
      ru: ["Сетевые сложности и способы решения будут добавлены здесь."],
    },
    finalResult: {
      hy: "Վերջնական արդյունքի ամփոփում՝ առանց գաղտնի IP-ների կամ հորինված թվերի։",
      en: "Final result summary without confidential IPs or fabricated figures.",
      ru: "Итог без конфиденциальных адресов и вымышленных цифр.",
    },
  },
  gallery: [
    {
      id: "net-gal-1",
      src: null,
      kind: "diagram",
      caption: {
        hy: "Ցանցային տոպոլոգիայի սխեմա (կավելացվի)",
        en: "Network topology diagram (pending)",
        ru: "Схема сетевой топологии (ожидается)",
      },
    },
  ],
};
