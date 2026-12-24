import { BASE_URL, HREFLANG_MAP, PORTRAIT, ROUTE_PATHS } from "./portfolio/engineer-data";

export default function sitemap() {
  const cvLanguages = { hy: BASE_URL + "/cv/hy", en: BASE_URL + "/cv/en" };
  return [
    ...Object.entries(ROUTE_PATHS).map(([lang, path]) => ({
      url: BASE_URL + path,
      changeFrequency: "weekly",
      priority: lang === "hy" ? 1 : 0.9,
      images: [BASE_URL + PORTRAIT],
      alternates: { languages: HREFLANG_MAP },
    })),
    { url: BASE_URL + "/service-request", changeFrequency: "monthly", priority: 0.8 },
    { url: BASE_URL + "/shopblog", changeFrequency: "weekly", priority: 0.6 },
    ...Object.values(cvLanguages).map((url) => ({
      url,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: { languages: cvLanguages },
    })),
  ];
}
