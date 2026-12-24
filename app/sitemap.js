import { base, languages as profileLanguages, paths, portrait } from "./portfolio/profile";

export default function sitemap() {
  const languages = { en: base + "/cv/en", hy: base + "/cv/hy" };
  return [
    ...Object.values(paths).map(path => ({
      url: base + path, images: [base + portrait], alternates: { languages: profileLanguages },
    })),
    { url: base + "/service-request" },
    { url: base + "/shopblog" },
    ...Object.values(languages).map(url => ({ url, alternates: { languages } })),
  ];
}
