import type { MetadataRoute } from "next";
import { languageLinks } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return (["search", "translate"] as const).flatMap(page => {
    const languages = languageLinks(page);
    return Object.values(languages).map(url => ({ url, alternates: { languages } }));
  });
}
