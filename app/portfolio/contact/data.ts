import type { WelcomeLang } from "../welcome/WelcomeHeader";

export interface ContactConfig {
  email: string | null;
  phone: string | null;
  telegram: string | null;
  whatsapp: string | null;
  linkedin: string | null;
  github: string | null;
  cvFileUrl: string | null;
  cvFileName: string;
}

// Editable configuration — fill in real contact details and PDF CV path when ready.
// Example: cvFileUrl: "/assets/cv/sipan-danielyan-cv.pdf"
// Unavailable entries (null) are gracefully disabled with no broken links.
export const CONTACT_CONFIG: ContactConfig = {
  email: null,
  phone: null,
  telegram: null,
  whatsapp: null,
  linkedin: null,
  github: null,
  cvFileUrl: null,
  cvFileName: "Sipan-Danielyan-CV.pdf",
};

export interface ContactEntryDef {
  key: "email" | "phone" | "telegram" | "whatsapp" | "linkedin" | "github";
  label: Record<WelcomeLang, string>;
  hrefPrefix?: string;
}

export const CONTACT_ENTRIES: ContactEntryDef[] = [
  { key: "email", label: { hy: "ԷԼ. ՓՈՍՏ", en: "EMAIL", ru: "ЭЛ. ПОЧТА" }, hrefPrefix: "mailto:" },
  { key: "phone", label: { hy: "ՀԵՌԱԽՈՍ", en: "PHONE", ru: "ТЕЛЕФОН" }, hrefPrefix: "tel:" },
  { key: "telegram", label: { hy: "TELEGRAM", en: "TELEGRAM", ru: "TELEGRAM" } },
  { key: "whatsapp", label: { hy: "WHATSAPP", en: "WHATSAPP", ru: "WHATSAPP" } },
  { key: "linkedin", label: { hy: "LINKEDIN", en: "LINKEDIN", ru: "LINKEDIN" } },
  { key: "github", label: { hy: "GITHUB", en: "GITHUB", ru: "GITHUB" } },
];

export const CONTACT_COPY: Record<
  WelcomeLang,
  {
    sectionAria: string;
    channelsAria: string;
    kicker: string;
    cvKicker: string;
    cvName: string;
    cvRolePrimary: string;
    cvRoleSecondary: string;
    heading: string;
    subtitle: string;
    pending: string;
    viewCv: string;
    downloadCv: string;
    cvPendingNote: string;
    cvReadyNote: string;
    cvModalTitle: string;
    cvPlaceholderTitle: string;
    cvPlaceholderDesc: string;
    closeAria: string;
  }
> = {
  hy: {
    sectionAria: "Կապ և CV",
    channelsAria: "Կապի ուղիներ",
    kicker: "// ԿԱՊ",
    cvKicker: "// ԻՆՔՆԱԿԵՆՍԱԳՐԱԿԱՆ (CV)",
    cvName: "ՍԻՓԱՆ ԴԱՆԻԵԼՅԱՆ",
    cvRolePrimary: "ՏՏ ենթակառուցվածքների և ցանցերի մասնագետ",
    cvRoleSecondary: "Վեբ ծրագրավորող",
    heading: "Եկեք աշխատենք միասին։",
    subtitle: "Կապի տվյալները կավելացվեն հաստատումից հետո։",
    pending: "ՍՊԱՍՎՈՒՄ Է",
    viewCv: "ԴԻՏԵԼ CV",
    downloadCv: "ՆԵՐԲԵՌՆԵԼ CV",
    cvPendingNote: "CV PDF ֆայլը դեռ միացված չէ (կավելացվի data.ts-ում)։",
    cvReadyNote: "PDF տարբերակը պատրաստ է դիտելու և ներբեռնելու համար։",
    cvModalTitle: "Ինքնակենսագրական — PDF նախադիտում",
    cvPlaceholderTitle: "CV PDF ֆայլը դեռ չի տրամադրվել",
    cvPlaceholderDesc:
      "Տեղադրեք իրական PDF ֆայլը public/assets/cv/ պանակում և նշեք ուղին app/portfolio/contact/data.ts ֆայլի cvFileUrl դաշտում։",
    closeAria: "Փակել CV դիտարկիչը",
  },
  en: {
    sectionAria: "Contact and CV",
    channelsAria: "Contact channels",
    kicker: "// CONTACT",
    cvKicker: "// CURRICULUM VITAE",
    cvName: "SIPAN DANIELYAN",
    cvRolePrimary: "IT Infrastructure & Network Specialist",
    cvRoleSecondary: "Web Developer",
    heading: "Let's work together.",
    subtitle: "Contact details will be enabled once provided.",
    pending: "PENDING",
    viewCv: "VIEW CV",
    downloadCv: "DOWNLOAD CV",
    cvPendingNote: "CV PDF file is not linked yet (configure cvFileUrl in data.ts).",
    cvReadyNote: "PDF version is ready for preview and direct download.",
    cvModalTitle: "Curriculum Vitae — PDF Preview",
    cvPlaceholderTitle: "CV PDF file not provided yet",
    cvPlaceholderDesc:
      "Place your PDF in public/assets/cv/ and set cvFileUrl inside app/portfolio/contact/data.ts.",
    closeAria: "Close CV preview",
  },
  ru: {
    sectionAria: "Контакты и резюме",
    channelsAria: "Способы связи",
    kicker: "// КОНТАКТЫ",
    cvKicker: "// РЕЗЮМЕ (CV)",
    cvName: "СИПАН ДАНИЕЛЯН",
    cvRolePrimary: "Специалист по ИТ-инфраструктуре и сетям",
    cvRoleSecondary: "Веб-разработчик",
    heading: "Давайте работать вместе.",
    subtitle: "Контактные данные будут доступны после добавления.",
    pending: "ОЖИДАЕТСЯ",
    viewCv: "ОТКРЫТЬ CV",
    downloadCv: "СКАЧАТЬ CV",
    cvPendingNote: "PDF-файл резюме еще не подключен (укажите cvFileUrl в data.ts).",
    cvReadyNote: "PDF-версия готова к просмотру и скачиванию.",
    cvModalTitle: "Резюме — просмотр PDF",
    cvPlaceholderTitle: "PDF-файл CV еще не добавлен",
    cvPlaceholderDesc:
      "Поместите ваш PDF в public/assets/cv/ и укажите путь в поле cvFileUrl файла app/portfolio/contact/data.ts.",
    closeAria: "Закрыть просмотр CV",
  },
};
