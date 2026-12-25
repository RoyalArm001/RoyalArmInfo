// Shared official ecosystem directory for cross-site SEO structured data.
export const ECOSYSTEM_OWNER = {
  name: "Sipan Danielyan",
  brand: "RoyalArm",
  alternateNames: [
    "Sipan Danielyan",
    "Սիփան Դանիելյան",
    "Сипан Даниелян",
    "RoyalArm",
    "RoyalArmInfo",
  ],
  url: "https://www.royalarm.uk/",
  personId: "https://www.royalarm.uk/#person",
  siteId: "https://www.royalarm.uk/#website",
  github: "https://github.com/RoyalArm001",
  email: "royalarm001@gmail.com",
};

export type EcosystemLang = "hy" | "en" | "ru";

export interface EcosystemSiteEntry {
  readonly key: string;
  readonly name: string;
  readonly url: string;
  readonly languages: readonly EcosystemLang[];
  readonly description: string;
  readonly brand?: string;
  readonly title?: Readonly<Record<EcosystemLang, string>>;
  readonly localizedDescription?: Readonly<Record<EcosystemLang, string>>;
  /** True when hosted as an independent external subdomain (never proxied or iframed). */
  readonly standalone?: boolean;
  /** Set false to exclude from public search-engine structured data (privacy-sensitive apps). */
  readonly publicIndex?: boolean;
}

export const ECOSYSTEM_SITES: readonly EcosystemSiteEntry[] = [
  {
    key: "portfolio",
    name: "Sipan Danielyan — Official Portfolio",
    url: "https://www.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    description:
      "IT Infrastructure & Network Specialist and Web Developer in Armenia (Sipan Danielyan / RoyalArm).",
  },
  {
    key: "search",
    name: "Search — Trusted Global Search",
    url: "https://ai.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    description:
      "Fast multilingual search across official, scientific, news, and software sources.",
  },
  {
    key: "translate",
    name: "Translator — Armenian, English & Russian",
    url: "https://ai.royalarm.uk/translate",
    languages: ["hy", "en", "ru"],
    description:
      "Online Armenian, English, and Russian translator with voice playback.",
  },
  {
    key: "software",
    name: "Software Catalog",
    url: "https://shop.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    description:
      "Curated desktop software catalog with installation guides and official links.",
  },
  {
    key: "it",
    name: "IT Support & Specialists",
    url: "https://it.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    description:
      "Remote and on-site IT support, service requests, and specialist directory.",
  },
  {
    key: "haylingo",
    name: "HayLingo — English Learning",
    url: "https://armeng.royalarm.uk/",
    languages: ["hy", "en"],
    description:
      "Interactive Armenian-to-English learning platform and PWA.",
  },
  {
    key: "kinoarm",
    name: "KinoArm",
    url: "https://kinoarm.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    description:
      "Online catalog for movies, cartoons, anime, drama, and curated collections.",
  },
  {
    key: "film",
    name: "Film",
    url: "https://film.royalarm.uk/",
    languages: ["en", "hy", "ru"],
    description:
      "English-first mirror of the KinoArm movie, animation, and collection catalog.",
  },
  {
    key: "genealogy",
    brand: "RoyalArm GEN",
    name: "RoyalArm GEN — Family Tree",
    url: "https://gen.royalarm.uk/",
    languages: ["hy", "en", "ru"],
    title: {
      hy: "Տոհմածառ",
      en: "Family Tree",
      ru: "Родословная",
    },
    localizedDescription: {
      hy: "Ստեղծեք և ուսումնասիրեք ձեր ընտանեկան տոհմածառը։",
      en: "Create and explore your family tree.",
      ru: "Создавайте и исследуйте своё семейное древо.",
    },
    description: "Create and explore your family tree.",
    standalone: true,
    publicIndex: false,
  },
] as const;

export const GENEALOGY_APP = ECOSYSTEM_SITES.find((site) => site.key === "genealogy")!;

export const PUBLIC_ECOSYSTEM_SITES = ECOSYSTEM_SITES.filter(
  (site) => site.publicIndex !== false,
);

export const ECOSYSTEM_KEYWORDS = [
  "Sipan Danielyan",
  "Սիփան Դանիելյան",
  "Сипан Даниелян",
  "RoyalArm",
  "royalarm.uk",
  "թարգմանիչ",
  "translator",
  "переводчик",
  "որոնում",
  "search",
  "поиск",
  "ծրագրեր",
  "software catalog",
  "KinoArm",
  "HayLingo",
  "IT Support Armenia",
];
