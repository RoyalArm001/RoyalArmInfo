import type { WelcomeLang } from "../welcome/WelcomeHeader";
import type { FilterCategory } from "./types";

export const PROJECT_FILTERS: FilterCategory[] = [
  "ALL",
  "WEBSITES",
  "SOFTWARE",
  "NETWORKING",
  "SERVERS",
  "AUTOMATION",
  "INFRASTRUCTURE",
];

export const PROJECTS_COPY: Record<
  WelcomeLang,
  {
    heading: string;
    subtitle: string;
    viewDetails: string;
    liveWebsite: string;
    github: string;
    placeholderBadge: string;
    noScreenshot: string;
    emptyState: string;
    openDemo: string;
    closeAria: string;
    sections: {
      overview: string;
      whatICreated: string;
      problem: string;
      solution: string;
      howIBuiltIt: string;
      technologies: string;
      architecture: string;
      gallery: string;
      challenges: string;
      result: string;
    };
    backToTop: string;
  }
> = {
  hy: {
    heading: "Իմ իրականացրած նախագծերը",
    subtitle:
      "Նախագծերի քարտերն ու case study-ները այժմ պատրաստված են որպես խմբագրելի նմուշներ՝ առանց հորինված տվյալների։",
    viewDetails: "View Details",
    liveWebsite: "Live Website",
    github: "GitHub",
    placeholderBadge: "EDITABLE SLOT",
    noScreenshot: "SCREENSHOT // PENDING",
    emptyState: "Այս կատեգորիայում նախագծեր դեռ ավելացված չեն։",
    openDemo: "Դիտել դեմոն",
    closeAria: "Փակել նախագծի մանրամասները",
    sections: {
      overview: "01. Project Overview",
      whatICreated: "02. What I Created",
      problem: "03. The Problem",
      solution: "04. My Solution",
      howIBuiltIt: "05. How I Built It",
      technologies: "06. Technologies Used",
      architecture: "07. System Architecture",
      gallery: "08. Screenshots and Gallery",
      challenges: "09. Challenges and Solutions",
      result: "10. Final Result",
    },
    backToTop: "BACK TO TOP",
  },
  en: {
    heading: "My Projects",
    subtitle:
      "Project cards and case studies are prepared as editable placeholder slots with no fabricated details.",
    viewDetails: "View Details",
    liveWebsite: "Live Website",
    github: "GitHub",
    placeholderBadge: "EDITABLE SLOT",
    noScreenshot: "SCREENSHOT // PENDING",
    emptyState: "No projects have been added to this category yet.",
    openDemo: "Open Demo",
    closeAria: "Close project details",
    sections: {
      overview: "01. Project Overview",
      whatICreated: "02. What I Created",
      problem: "03. The Problem",
      solution: "04. My Solution",
      howIBuiltIt: "05. How I Built It",
      technologies: "06. Technologies Used",
      architecture: "07. System Architecture",
      gallery: "08. Screenshots and Gallery",
      challenges: "09. Challenges and Solutions",
      result: "10. Final Result",
    },
    backToTop: "BACK TO TOP",
  },
  ru: {
    heading: "Реализованные проекты",
    subtitle:
      "Карточки проектов и кейсы подготовлены как редактируемые шаблоны без вымышленных данных.",
    viewDetails: "View Details",
    liveWebsite: "Live Website",
    github: "GitHub",
    placeholderBadge: "EDITABLE SLOT",
    noScreenshot: "SCREENSHOT // PENDING",
    emptyState: "В этой категории пока нет добавленных проектов.",
    openDemo: "Открыть демо",
    closeAria: "Закрыть описание проекта",
    sections: {
      overview: "01. Project Overview",
      whatICreated: "02. What I Created",
      problem: "03. The Problem",
      solution: "04. My Solution",
      howIBuiltIt: "05. How I Built It",
      technologies: "06. Technologies Used",
      architecture: "07. System Architecture",
      gallery: "08. Screenshots and Gallery",
      challenges: "09. Challenges and Solutions",
      result: "10. Final Result",
    },
    backToTop: "BACK TO TOP",
  },
};
