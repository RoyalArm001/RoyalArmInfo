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

export const FILTER_LABELS: Record<WelcomeLang, Record<FilterCategory, string>> = {
  hy: {
    ALL: "ԲՈԼՈՐԸ",
    WEBSITES: "ԿԱՅՔԵՐ",
    SOFTWARE: "ԾՐԱԳՐԵՐ",
    NETWORKING: "ՑԱՆՑԵՐ",
    SERVERS: "ՍԵՐՎԵՐՆԵՐ",
    AUTOMATION: "ԱՎՏՈՄԱՏԱՑՈՒՄ",
    INFRASTRUCTURE: "ԵՆԹԱԿԱՌՈՒՑՎԱԾՔ",
  },
  en: {
    ALL: "ALL",
    WEBSITES: "WEBSITES",
    SOFTWARE: "SOFTWARE",
    NETWORKING: "NETWORKING",
    SERVERS: "SERVERS",
    AUTOMATION: "AUTOMATION",
    INFRASTRUCTURE: "INFRASTRUCTURE",
  },
  ru: {
    ALL: "ВСЕ",
    WEBSITES: "САЙТЫ",
    SOFTWARE: "ПРОГРАММЫ",
    NETWORKING: "СЕТИ",
    SERVERS: "СЕРВЕРЫ",
    AUTOMATION: "АВТОМАТИЗАЦИЯ",
    INFRASTRUCTURE: "ИНФРАСТРУКТУРА",
  },
};

export const PROJECTS_COPY: Record<
  WelcomeLang,
  {
    kicker: string;
    sectionAria: string;
    filtersAria: string;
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
    kicker: "// ԻՄ ՆԱԽԱԳԾԵՐԸ",
    sectionAria: "Նախագծեր և մանրամասներ",
    filtersAria: "Նախագծերի կատեգորիաների զտիչներ",
    heading: "Իմ իրականացրած նախագծերը",
    subtitle:
      "Նախագծերի քարտերն ու case study-ները այժմ պատրաստված են որպես խմբագրելի նմուշներ՝ առանց հորինված տվյալների։",
    viewDetails: "Մանրամասներ",
    liveWebsite: "Բացել կայքը",
    github: "GitHub",
    placeholderBadge: "ԽՄԲԱԳՐԵԼԻ ՆՄՈՒՇ",
    noScreenshot: "ՆԿԱՐԸ // ՍՊԱՍՎՈՒՄ Է",
    emptyState: "Այս կատեգորիայում նախագծեր դեռ ավելացված չեն։",
    openDemo: "Դիտել դեմոն",
    closeAria: "Փակել նախագծի մանրամասները",
    sections: {
      overview: "01. Նախագծի նկարագիր",
      whatICreated: "02. Ինչ եմ ստեղծել",
      problem: "03. Խնդիրը",
      solution: "04. Իմ լուծումը",
      howIBuiltIt: "05. Ինչպես եմ կառուցել",
      technologies: "06. Օգտագործված տեխնոլոգիաներ",
      architecture: "07. Համակարգի ճարտարապետություն",
      gallery: "08. Պատկերներ և պատկերասրահ",
      challenges: "09. Մարտահրավերներ և լուծումներ",
      result: "10. Վերջնական արդյունք",
    },
    backToTop: "ՎԵՐԵՎ",
  },
  en: {
    kicker: "// MY_PROJECTS",
    sectionAria: "Projects and case studies",
    filtersAria: "Project category filters",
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
    kicker: "// МОИ ПРОЕКТЫ",
    sectionAria: "Проекты и кейсы",
    filtersAria: "Фильтры категорий проектов",
    heading: "Реализованные проекты",
    subtitle:
      "Карточки проектов и кейсы подготовлены как редактируемые шаблоны без вымышленных данных.",
    viewDetails: "Подробнее",
    liveWebsite: "Открыть сайт",
    github: "GitHub",
    placeholderBadge: "РЕДАКТИРУЕМЫЙ СЛОТ",
    noScreenshot: "СКРИНШОТ // ОЖИДАЕТСЯ",
    emptyState: "В этой категории пока нет добавленных проектов.",
    openDemo: "Открыть демо",
    closeAria: "Закрыть описание проекта",
    sections: {
      overview: "01. Обзор проекта",
      whatICreated: "02. Что было создано",
      problem: "03. Проблема",
      solution: "04. Мое решение",
      howIBuiltIt: "05. Как я это построил",
      technologies: "06. Технологии",
      architecture: "07. Архитектура системы",
      gallery: "08. Скриншоты и галерея",
      challenges: "09. Задачи и решения",
      result: "10. Итоговый результат",
    },
    backToTop: "НАВЕРХ",
  },
};
