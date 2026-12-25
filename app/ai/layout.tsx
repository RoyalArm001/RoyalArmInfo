import type { ReactNode } from "react";
import { ECOSYSTEM_OWNER, PUBLIC_ECOSYSTEM_SITES } from "../../lib/ecosystem";

export default function SearchLayout({ children }: { children: ReactNode }) {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://ai.royalarm.uk/#website",
        name: "Search",
        alternateName: ["RoyalArm Search", "Sipan Danielyan Search", "Որոնում"],
        url: "https://ai.royalarm.uk/",
        inLanguage: ["hy", "en", "ru"],
        isPartOf: { "@id": ECOSYSTEM_OWNER.siteId },
        author: { "@id": ECOSYSTEM_OWNER.personId },
        publisher: {
          "@type": "Person",
          "@id": ECOSYSTEM_OWNER.personId,
          name: ECOSYSTEM_OWNER.name,
          alternateName: ECOSYSTEM_OWNER.alternateNames,
          url: ECOSYSTEM_OWNER.url,
          sameAs: [ECOSYSTEM_OWNER.github, ...PUBLIC_ECOSYSTEM_SITES.map((s) => s.url)],
        },
        potentialAction: {
          "@type": "SearchAction",
          target: "https://ai.royalarm.uk/?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        "@id": "https://ai.royalarm.uk/translate#app",
        name: "Translator — Armenian, English & Russian",
        url: "https://ai.royalarm.uk/translate",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        inLanguage: ["hy", "en", "ru"],
        author: { "@id": ECOSYSTEM_OWNER.personId },
        isPartOf: { "@id": "https://ai.royalarm.uk/#website" },
      },
    ],
  };
  return (
    <div className="search-root">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
      />
      {children}
    </div>
  );
}
