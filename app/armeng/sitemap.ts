import type { MetadataRoute } from "next";
import { SITE_URL } from "../../features/armeng/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL }];
}
