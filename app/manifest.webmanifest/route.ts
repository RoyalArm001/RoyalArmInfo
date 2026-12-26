import { NextRequest } from "next/server";

type SiteProfile = {
  name: string;
  short_name: string;
  description: string;
  theme_color: string;
  background_color: string;
  lang: string;
  categories: string[];
  icons: { src: string; sizes: string; type: string; purpose: string }[];
  shortcuts?: { name: string; short_name?: string; url: string }[];
};

const DEFAULT_ICONS = [
  { src: "/assets/royalarm-logo-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/assets/royalarm-logo-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
];

function makeIcons(base: string) {
  return [
    { src: `/assets/${base}-192.png`, sizes: "192x192", type: "image/png", purpose: "any maskable" },
    { src: `/assets/${base}-512.png`, sizes: "512x512", type: "image/png", purpose: "any maskable" },
  ];
}

function searchProfile(language: string | null, prefix: string): SiteProfile {
  const lang = language === "en" || language === "ru" ? language : "hy";
  const [name, translator, description] = {
    hy: ["Որոնում", "Թարգմանիչ", "Որոնեք համացանցում, թարգմանեք տեքստեր և ստուգեք եղանակը։"],
    en: ["Search", "Translator", "Search the web, translate text and check local weather."],
    ru: ["Поиск", "Переводчик", "Ищите в интернете, переводите тексты и узнавайте погоду."],
  }[lang];
  return {
    name, short_name: name, description, lang,
    theme_color: "#14385c",
    background_color: "#061020",
    categories: ["utilities", "productivity"],
    icons: makeIcons("icon-search"),
    shortcuts: [
      { name, url: prefix + "/" + lang },
      { name: translator, url: prefix + "/" + lang + "/translate" },
    ],
  };
}

function profileForHost(host: string): SiteProfile {
  if (host.startsWith("kinoarm.")) {
    return {
      name: "KinoArm",
      short_name: "KinoArm",
      description: "Երկլեզու (հայերեն և անգլերեն) կինո և սերիալների հավելված։",
      theme_color: "#e50914",
      background_color: "#070a12",
      lang: "hy",
      categories: ["entertainment", "video"],
      icons: makeIcons("icon-kino"),
      shortcuts: [
        { name: "Հայկական ֆիլմեր", short_name: "Հայկական", url: "/armenian" },
        { name: "Անվճար դիտում", short_name: "Անվճար", url: "/movies" },
        { name: "Իմ ցանկը", short_name: "Ցանկ", url: "/favorites" },
      ],
    };
  }
  if (host.startsWith("film.")) {
    return {
      name: "KinoArm",
      short_name: "Film",
      description: "Bilingual movie & series app (Armenian & English).",
      theme_color: "#e50914",
      background_color: "#070a12",
      lang: "en",
      categories: ["entertainment", "video"],
      icons: makeIcons("icon-kino"),
      shortcuts: [
        { name: "Armenian Films", short_name: "Armenian", url: "/armenian" },
        { name: "Watch Free", short_name: "Free", url: "/movies" },
        { name: "My List", short_name: "My List", url: "/favorites" },
      ],
    };
  }
  if (host.startsWith("shop.")) {
    return {
      name: "Software Catalog",
      short_name: "Shop",
      description: "Verified software catalog and official vendor downloads.",
      theme_color: "#059669",
      background_color: "#0b1120",
      lang: "hy",
      categories: ["utilities", "productivity"],
      icons: makeIcons("icon-shop"),
    };
  }
  if (host.startsWith("armeng.")) {
    return {
      name: "HayLingo — Անգլերենի Ուսուցում",
      short_name: "HayLingo",
      description:
        "Անգլերեն հայախոսների համար՝ հերթական դասապլան, բառապաշար, վարժություններ, մասնագիտական անգլերեն և ձայնային պարապմունք։",
      theme_color: "#4f46e5",
      background_color: "#090d16",
      lang: "hy",
      categories: ["education", "productivity", "books"],
      icons: [
        { src: "/assets/armeng/icon-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
        { src: "/assets/armeng/icon-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "maskable" },
        { src: "/icon", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "any" },
      ],
      shortcuts: [
        { name: "Անգլերենի Դասեր", short_name: "Դասեր", url: "/?tab=lessons" },
        { name: "Ձայնային Պարապմունք", short_name: "Ձայնային", url: "/?tab=voice" },
        { name: "Վարժություններ", short_name: "Վարժություններ", url: "/?tab=exercises" },
        { name: "Ուսումնական օգնական", short_name: "Օգնական", url: "/?tab=teacher" },
      ],
    };
  }
  if (host.startsWith("sysadmin.")) {
    return {
      name: "RoyalArm Control Center",
      short_name: "Control",
      description: "Centralized control app for all RoyalArm websites, apps, users, and services.",
      theme_color: "#ff004f",
      background_color: "#080b10",
      lang: "hy",
      categories: ["utilities", "productivity", "business"],
      icons: [
        { src: "/assets/sysadmin/icon-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
        { src: "/assets/sysadmin/icon-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any maskable" },
      ],
      shortcuts: [
        { name: "App-եր և Վերահսկում", short_name: "App-եր", url: "/?tab=apps" },
        { name: "Օգտատերեր", short_name: "Users", url: "/?tab=users" },
        { name: "Live Մոնիթոր", short_name: "Monitor", url: "/?tab=monitor" },
        { name: "Հայտեր", short_name: "Requests", url: "/?tab=requests" },
      ],
    };
  }
  if (host.startsWith("it.")) {
    return {
      name: "IT Support",
      short_name: "IT Support",
      description: "A mobile web app connecting employers and customers with IT specialists in Armenia.",
      theme_color: "#2563eb",
      background_color: "#020617",
      lang: "en",
      categories: ["business", "utilities"],
      icons: DEFAULT_ICONS,
    };
  }
  return {
    name: "Sipan Danielyan — RoyalArm",
    short_name: "RoyalArm",
    description: "Official portfolio, IT engineering, Search, Shop, and Kino hub by Sipan Danielyan.",
    theme_color: "#111111",
    background_color: "#111111",
    lang: "en",
    categories: ["utilities", "productivity"],
    icons: DEFAULT_ICONS,
  };
}

export async function GET(req: NextRequest) {
  const rawHost = req.headers.get("x-forwarded-host")?.split(",")[0] || req.headers.get("host") || "www.royalarm.uk";
  const host = rawHost.trim().toLowerCase().split(":")[0];
  const params = req.nextUrl.searchParams;
  const localSearch = ["localhost", "127.0.0.1"].includes(host) && params.get("app") === "search";
  const search = host.startsWith("ai.") || localSearch;
  const prefix = localSearch ? "/ai" : "";
  const profile = search ? searchProfile(params.get("lang"), prefix) : profileForHost(host);
  // Every language belongs to one app. Never include a personal query in its launch URL.
  const start = search && params.has("lang") ? prefix + "/" + profile.lang : prefix || "/";

  return Response.json(
    {
      id: prefix || "/",
      ...profile,
      start_url: start,
      scope: prefix || "/",
      display: "standalone",
      display_override: ["window-controls-overlay", "standalone"],
      orientation: "any",
    },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
