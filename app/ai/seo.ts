import type { Metadata } from "next";
import { ECOSYSTEM_KEYWORDS, ECOSYSTEM_OWNER } from "../../lib/ecosystem";
import { LANG_META, SUPPORTED_LANGS, type Lang } from "./i18n";

const origin = "https://ai.royalarm.uk";
const descriptions = {
  default: {
    search: "Գտեք տեղեկություններ, ծրագրեր և գիտական հոդվածներ։ Որոնման էջը հասանելի է հայերեն, անգլերեն և ռուսերեն։",
    translate: "Ընտրեք թարգմանության ուղղությունը, մուտքագրեք տեքստը և լսեք արդյունքը։ Թարգմանիչն աջակցում է հայերենին, անգլերենին և ռուսերենին։",
  },
  hy: {
    search: "Որոնեք պաշտոնական, գիտական և լրատվական աղբյուրներում։ Գտեք համակարգչային ծրագրեր և ստուգեք տեղական եղանակը։",
    translate: "Թարգմանեք տեքստեր հայերեն, անգլերեն և ռուսերեն։ Լսեք արտասանությունը, փոխեք լեզուների ուղղությունը և պատճենեք թարգմանությունը։",
  },
  en: {
    search: "Search official sources, research publications and news. Find software downloads and check the local weather.",
    translate: "Translate text between Armenian, English and Russian. Listen to pronunciation, swap languages and copy your translation.",
  },
  ru: {
    search: "Ищите информацию в официальных источниках, научных публикациях и новостях. Находите программы и узнавайте местную погоду.",
    translate: "Переводите тексты между армянским, русским и английским языками. Слушайте произношение, меняйте направление перевода и копируйте результат.",
  },
};

type Page = "search" | "translate";
export function languageLinks(page: Page): Record<string, string> {
  const suffix = page === "translate" ? "/translate" : "";
  return {
    "x-default": origin + (suffix || "/"),
    ...Object.fromEntries(SUPPORTED_LANGS.map(lang => [lang, origin + "/" + lang + suffix])),
  };
}

export function searchMetadata(page: Page, language?: Lang): Metadata {
  const lang = language ?? "hy";
  const languages = languageLinks(page);
  const url = languages[language ?? "x-default"];
  const titles = {
    translate: {
      default: "Թարգմանիչ | Առցանց թարգմանություն",
      hy: "Թարգմանիչ | Հայերեն, անգլերեն և ռուսերեն",
      en: "Armenian, English & Russian Translator",
      ru: "Переводчик с армянского, русского и английского",
    },
    search: {
      default: "Առցանց որոնում երեք լեզվով",
      hy: "Տեղեկությունների և ծրագրերի որոնում",
      en: "Search | Web, Research & Software",
      ru: "Поиск информации и программ",
    },
  };
  const title = titles[page][language ?? "default"];
  const description = descriptions[language ?? "default"][page];
  const images = [origin + "/assets/icon-search-512.png"];
  const applicationName = page === "translate"
    ? { hy: "Թարգմանիչ", ru: "Переводчик", en: "Translator" }[lang]
    : { hy: "Որոնում", ru: "Поиск", en: "Search" }[lang];
  return {
    metadataBase: new URL(origin),
    applicationName,
    manifest: "/manifest.webmanifest?app=search" + (language ? "&lang=" + language : ""),
    title: { absolute: title },
    description,
    keywords: [
      ...ECOSYSTEM_KEYWORDS,
      ...(page === "translate"
        ? [
            "Armenian translator",
            "հայերեն թարգմանիչ",
            "армянский переводчик",
            "English to Armenian",
            "Russian to Armenian",
          ]
        : [
            "trusted search",
            "multilingual search",
            "հուսալի որոնում",
            "поиск программ",
          ]),
    ],
    authors: [{ name: ECOSYSTEM_OWNER.name, url: ECOSYSTEM_OWNER.url }],
    creator: ECOSYSTEM_OWNER.name,
    publisher: ECOSYSTEM_OWNER.brand,
    alternates: { canonical: url, languages },
    icons: {
      icon: [192, 512].map(n => ({ url: "/assets/icon-search-" + n + ".png", sizes: n + "x" + n, type: "image/png" })),
      apple: "/assets/icon-search-192.png",
    },
    appleWebApp: { capable: true, title: applicationName, statusBarStyle: "black-translucent" },
    openGraph: { title, description, url, siteName: "Search", locale: LANG_META[lang].locale, type: "website", images },
    twitter: { card: "summary", title, description, images },
  };
}
