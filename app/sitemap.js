import { base, languages as profileLanguages, paths, portrait } from "./portfolio/profile";

export default function sitemap() {
  const cvLanguages = { en: base + "/cv/en", hy: base + "/cv/hy" };
  return [
    ...Object.entries(paths).map(([lang, path]) => ({
      url: base + path,
      changeFrequency: "weekly",
      priority: lang === "en" ? 1 : 0.9,
      images: [base + portrait],
      alternates: { languages: profileLanguages },
    })),
    { url: base + "/service-request", changeFrequency: "monthly", priority: 0.8 },
    { url: base + "/shopblog", changeFrequency: "weekly", priority: 0.6 },
    ...Object.values(cvLanguages).map((url) => ({
      url,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: { languages: cvLanguages },
    })),
  ];
}
