import type { ReactNode } from "react";

export default function SearchLayout({ children }: { children: ReactNode }) {
  const site = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Search",
    url: "https://ai.royalarm.uk/",
    inLanguage: ["hy", "en", "ru"],
  };
  return (
    <div className="search-root">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(site) }} />
      {children}
    </div>
  );
}
