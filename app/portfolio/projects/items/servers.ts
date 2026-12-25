import type { ProjectItem } from "../types";

export const serversProject: ProjectItem = {
  id: "project-servers-slot",
  number: "04",
  category: "SERVERS",
  name: {
    hy: "Սերվերային նախագիծ — Նմուշ (կավելացվի)",
    en: "Server Project — Placeholder",
    ru: "Серверный проект — Заглушка",
  },
  shortDescription: {
    hy: "Խմբագրելի քարտ սերվերների կամ վիրտուալիզացիայի նախագծի համար։",
    en: "Editable slot reserved for a real server or virtualization deployment.",
    ru: "Редактируемая карточка для реального серверного проекта.",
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
    { id: "host", label: "HYPERVISOR", sublabel: "Compute Node" },
    { id: "vm", label: "VM / DOCKER", sublabel: "Workloads" },
    { id: "nas", label: "STORAGE", sublabel: "RAID / Backup" },
    { id: "mon", label: "MONITORING", sublabel: "Alerts" },
  ],
  caseStudy: {
    overview: {
      hy: "Սերվերային միջավայրի ընդհանուր նկարագրություն։",
      en: "Overview of the server and virtualization environment.",
      ru: "Общее описание серверной среды и виртуализации.",
    },
    whatICreated: {
      hy: "Կնշվեն սերվերային ծառայություններն ու պահեստավորման լուծումները։",
      en: "Details of provisioned services, virtualization, and storage.",
      ru: "Детали развернутых сервисов, виртуализации и хранения.",
    },
    problem: {
      hy: "Առկա սերվերային խնդիրը կավելացվի այստեղ։",
      en: "Operational need or limitation to be documented.",
      ru: "Исходная потребность или ограничение будет добавлено здесь.",
    },
    solution: {
      hy: "Ընտրված սերվերային կառուցվածքը և պահուստավորման սխեման։",
      en: "Chosen server architecture and backup strategy.",
      ru: "Выбранная серверная архитектура и схема резервного копирования.",
    },
    howIBuiltIt: {
      hy: "Տեղադրման, կարգավորման և թեստավորման փուլերը։",
      en: "Deployment, hardening, and validation steps.",
      ru: "Этапы развертывания, защиты и проверки.",
    },
    challengesAndSolutions: {
      hy: ["Տեխնիկական խոչընդոտներն ու լուծումները կավելացվեն այստեղ։"],
      en: ["Server challenges and resolutions will be added here."],
      ru: ["Технические задачи и решения будут добавлены здесь."],
    },
    finalResult: {
      hy: "Վերջնական հաստատված արդյունքի ամփոփում։",
      en: "Verified deployment outcome summary.",
      ru: "Итог внедрения без вымышленных показателей.",
    },
  },
  gallery: [
    {
      id: "srv-gal-1",
      src: null,
      kind: "diagram",
      caption: {
        hy: "Սերվերային սխեմա (կավելացվի)",
        en: "Server layout diagram (pending)",
        ru: "Схема серверной среды (ожидается)",
      },
    },
  ],
};
