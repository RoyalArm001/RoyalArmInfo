import { crawlRules } from "../lib/crawl";

export default function robots() {
  return {
    rules: crawlRules,
    sitemap: "https://www.royalarm.uk/sitemap.xml",
  };
}
