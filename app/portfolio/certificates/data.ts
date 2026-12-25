import type { WelcomeLang } from "../welcome/WelcomeHeader";

export interface CertificateItem {
  id: string;
  slot: string;
  title: Record<WelcomeLang, string>;
  issuer: Record<WelcomeLang, string>;
  issueDate: string | null;
  credentialId: string | null;
  verificationUrl: string | null;
  previewImage: string | null;
  pdfUrl: string | null;
  isPlaceholder: boolean;
}

// Editable certificates data file.
// Replace each placeholder entry with real certificate details, preview image, or PDF path
// (e.g. previewImage: "/assets/certificates/cert-01.png", pdfUrl: "/assets/certificates/cert-01.pdf").
// Do not add unverified credentials or links.
export const CERTIFICATES: CertificateItem[] = [
  {
    id: "cert-slot-01",
    slot: "CERT_01",
    title: {
      hy: "Սերտիֆիկատի անվանում — 01 (Նմուշ)",
      en: "Certificate Title — 01 (Placeholder)",
      ru: "Название сертификата — 01 (Заглушка)",
    },
    issuer: {
      hy: "Թողարկող կազմակերպություն (կավելացվի)",
      en: "Issuing Organization (Pending)",
      ru: "Организация-эмитент (ожидается)",
    },
    issueDate: null,
    credentialId: null,
    verificationUrl: null,
    previewImage: null,
    pdfUrl: null,
    isPlaceholder: true,
  },
  {
    id: "cert-slot-02",
    slot: "CERT_02",
    title: {
      hy: "Սերտիֆիկատի անվանում — 02 (Նմուշ)",
      en: "Certificate Title — 02 (Placeholder)",
      ru: "Название сертификата — 02 (Заглушка)",
    },
    issuer: {
      hy: "Թողարկող կազմակերպություն (կավելացվի)",
      en: "Issuing Organization (Pending)",
      ru: "Организация-эмитент (ожидается)",
    },
    issueDate: null,
    credentialId: null,
    verificationUrl: null,
    previewImage: null,
    pdfUrl: null,
    isPlaceholder: true,
  },
  {
    id: "cert-slot-03",
    slot: "CERT_03",
    title: {
      hy: "Սերտիֆիկատի անվանում — 03 (Նմուշ)",
      en: "Certificate Title — 03 (Placeholder)",
      ru: "Название сертификата — 03 (Заглушка)",
    },
    issuer: {
      hy: "Թողարկող կազմակերպություն (կավելացվի)",
      en: "Issuing Organization (Pending)",
      ru: "Организация-эмитент (ожидается)",
    },
    issueDate: null,
    credentialId: null,
    verificationUrl: null,
    previewImage: null,
    pdfUrl: null,
    isPlaceholder: true,
  },
  {
    id: "cert-slot-04",
    slot: "CERT_04",
    title: {
      hy: "Սերտիֆիկատի անվանում — 04 (Նմուշ)",
      en: "Certificate Title — 04 (Placeholder)",
      ru: "Название сертификата — 04 (Заглушка)",
    },
    issuer: {
      hy: "Թողարկող կազմակերպություն (կավելացվի)",
      en: "Issuing Organization (Pending)",
      ru: "Организация-эмитент (ожидается)",
    },
    issueDate: null,
    credentialId: null,
    verificationUrl: null,
    previewImage: null,
    pdfUrl: null,
    isPlaceholder: true,
  },
];

export const CERTIFICATES_COPY: Record<
  WelcomeLang,
  {
    kicker: string;
    heading: string;
    sectionAria: string;
    galleryNavAria: string;
    galleryAria: string;
    viewBtn: string;
    verifyLabel: string;
    dateLabel: string;
    idLabel: string;
    issuerLabel: string;
    pendingValue: string;
    placeholderBadge: string;
    pdfReady: string;
    placeholderHint: string;
    openPdf: string;
    closeAria: string;
    prevAria: string;
    nextAria: string;
    zoomInAria: string;
    zoomOutAria: string;
    zoomResetAria: string;
  }
> = {
  hy: {
    kicker: "// ՎԿԱՅԱԿԱՆՆԵՐ",
    heading: "Մասնագիտական սերտիֆիկատներ",
    sectionAria: "Մասնագիտական սերտիֆիկատներ",
    galleryNavAria: "Պատկերասրահի նավիգացիա",
    galleryAria: "Սերտիֆիկատների հորիզոնական պատկերասրահ",
    viewBtn: "Դիտել սերտիֆիկատը",
    verifyLabel: "Ստուգել հավաստագիրը",
    dateLabel: "ԱՄՍԱԹԻՎ",
    idLabel: "ՀԱՎԱՍՏԱԳՐԻ ID",
    issuerLabel: "ԹՈՂԱՐԿՈՂ",
    pendingValue: "ՍՊԱՍՎՈՒՄ Է",
    placeholderBadge: "ՆՄՈՒՇ",
    pdfReady: "PDF ՊԱՏՐԱՍՏ Է",
    placeholderHint: "Տեղապահ քարտ — կփոխարինվի իրական սերտիֆիկատի պատկերով կամ PDF ֆայլով։",
    openPdf: "Բացել PDF",
    closeAria: "Փակել դիտարկիչը",
    prevAria: "Նախորդ սերտիֆիկատը",
    nextAria: "Հաջորդ սերտիֆիկատը",
    zoomInAria: "Մեծացնել",
    zoomOutAria: "Փոքրացնել",
    zoomResetAria: "Վերակայել չափը",
  },
  en: {
    kicker: "// CERTIFICATIONS",
    heading: "Professional Certificates",
    sectionAria: "Professional certificates",
    galleryNavAria: "Gallery navigation",
    galleryAria: "Horizontal certificate gallery",
    viewBtn: "View Certificate",
    verifyLabel: "Verify Credential",
    dateLabel: "DATE",
    idLabel: "CREDENTIAL_ID",
    issuerLabel: "ISSUER",
    pendingValue: "PENDING",
    placeholderBadge: "PLACEHOLDER",
    pdfReady: "PDF READY",
    placeholderHint: "Placeholder slot — replace with an actual certificate image or PDF file.",
    openPdf: "Open PDF",
    closeAria: "Close viewer",
    prevAria: "Previous certificate",
    nextAria: "Next certificate",
    zoomInAria: "Zoom in",
    zoomOutAria: "Zoom out",
    zoomResetAria: "Reset zoom",
  },
  ru: {
    kicker: "// СЕРТИФИКАТЫ",
    heading: "Профессиональные сертификаты",
    sectionAria: "Профессиональные сертификаты",
    galleryNavAria: "Навигация по галерее",
    galleryAria: "Горизонтальная галерея сертификатов",
    viewBtn: "Открыть сертификат",
    verifyLabel: "Проверить сертификат",
    dateLabel: "ДАТА",
    idLabel: "ID СЕРТИФИКАТА",
    issuerLabel: "ЭМИТЕНТ",
    pendingValue: "ОЖИДАЕТСЯ",
    placeholderBadge: "ЗАГЛУШКА",
    pdfReady: "PDF ГОТОВ",
    placeholderHint: "Заглушка — будет заменена на изображение или PDF реального сертификата.",
    openPdf: "Открыть PDF",
    closeAria: "Закрыть просмотр",
    prevAria: "Предыдущий сертификат",
    nextAria: "Следующий сертификат",
    zoomInAria: "Увеличить",
    zoomOutAria: "Уменьшить",
    zoomResetAria: "Сбросить масштаб",
  },
};
