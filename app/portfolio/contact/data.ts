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
  label: string;
  hrefPrefix?: string;
}

export const CONTACT_ENTRIES: ContactEntryDef[] = [
  { key: "email", label: "EMAIL", hrefPrefix: "mailto:" },
  { key: "phone", label: "PHONE", hrefPrefix: "tel:" },
  { key: "telegram", label: "TELEGRAM" },
  { key: "whatsapp", label: "WHATSAPP" },
  { key: "linkedin", label: "LINKEDIN" },
  { key: "github", label: "GITHUB" },
];

export const CONTACT_COPY: Record<
  WelcomeLang,
  {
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
    heading: "Եկեք աշխատենք միասին։",
    subtitle: "Կապի տվյալները կավելացվեն հաստատումից հետո։",
    pending: "PENDING",
    viewCv: "VIEW CV",
    downloadCv: "DOWNLOAD CV",
    cvPendingNote: "CV PDF ֆայլը դեռ միացված չէ (կավելացվի data.ts-ում)։",
    cvReadyNote: "PDF տարբերակը պատրաստ է դիտելու և ներբեռնելու համար։",
    cvModalTitle: "Curriculum Vitae — PDF Preview",
    cvPlaceholderTitle: "CV PDF ֆայլը դեռ չի տրամադրվել",
    cvPlaceholderDesc:
      "Տեղադրեք իրական PDF ֆայլը public/assets/cv/ պանակում և նշեք ուղին app/portfolio/contact/data.ts ֆայլի cvFileUrl դաշտում։",
    closeAria: "Փակել CV դիտարկիչը",
  },
  en: {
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
    heading: "Давайте работать вместе.",
    subtitle: "Контактные данные будут доступны после добавления.",
    pending: "PENDING",
    viewCv: "VIEW CV",
    downloadCv: "DOWNLOAD CV",
    cvPendingNote: "PDF-файл резюме еще не подключен (укажите cvFileUrl в data.ts).",
    cvReadyNote: "PDF-версия готова к просмотру и скачиванию.",
    cvModalTitle: "Curriculum Vitae — PDF Preview",
    cvPlaceholderTitle: "PDF-файл CV еще не добавлен",
    cvPlaceholderDesc:
      "Поместите ваш PDF в public/assets/cv/ и укажите путь в поле cvFileUrl файла app/portfolio/contact/data.ts.",
    closeAria: "Закрыть просмотр CV",
  },
};
