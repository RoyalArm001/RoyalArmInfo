import portfolioHtml from "../index.html";
import MatrixRain from "./portfolio/MatrixRain";
import SkillDepth from "./portfolio/SkillDepth";
import Hero from "./portfolio/Hero";
import PortfolioInteractions from "./portfolio/PortfolioInteractions";
import PortfolioNavigation from "./portfolio/PortfolioNavigation";
import "./portfolio/portfolio.css";
import "./portfolio/skills-depth.css";

export const metadata = {
  metadataBase: new URL("https://www.royalarm.uk"),
  applicationName: "Sipan Danielyan — RoyalArm",
  title: "Sipan Danielyan | IT Support & Network Engineering in Armenia",
  description:
    "Sipan Danielyan (Սիփան Դանիելյան) provides IT support in Armenia, including network installation, server administration, CCTV and remote troubleshooting.",
  keywords: [
    "Sipan Danielyan",
    "Սիփան Դանիելյան",
    "Сипан Даниелян",
    "royalarm.uk",
    "Sipan Danielyan Armenia",
    "Sipan Danielyan IT",
    "IT Technician Armenia",
    "network engineer Armenia",
    "Hikvision",
    "server installation",
    "website developer",
    "IT support Armenia",
    "ՏՏ սպասարկում Հայաստանում",
    "ցանցերի տեղադրում",
    "սերվերների սպասարկում",
    "տեսախցիկների տեղադրում",
    "remote IT support Armenia",
    "Proxmox Armenia",
    "TrueNAS Armenia",
    "Nextcloud Armenia",
    "Zabbix Armenia",
  ],
  authors: [{ name: "Sipan Danielyan", url: "https://www.royalarm.uk" }],
  creator: "Sipan Danielyan",
  publisher: "Sipan Danielyan",
  openGraph: {
    title: "Sipan Danielyan (Սիփան Դանիելյան) | IT Support & Network Engineer Armenia",
    description:
      "Official portfolio and IT infrastructure hub of Sipan Danielyan: networks, servers, Proxmox, TrueNAS, CCTV, monitoring systems, and Search.",
    url: "https://www.royalarm.uk",
    siteName: "Sipan Danielyan — RoyalArm",
    locale: "en_US",
    type: "profile",
    firstName: "Sipan",
    lastName: "Danielyan",
    username: "RoyalArm",
    images: [
      {
        url: "/assets/images/Sipan-Danielyan-2026.jpg",
        width: 566,
        height: 775,
        alt: "Sipan Danielyan — IT Technician and Network Engineer in Armenia",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sipan Danielyan (Սիփան Դանիելյան) | IT & Network Engineer Armenia",
    description: "Official website of Sipan Danielyan: networks, servers, CCTV, monitoring, software, and Search.",
    images: ["/assets/images/Sipan-Danielyan-2026.jpg"],
  },
  alternates: { canonical: "https://www.royalarm.uk/" },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": "https://www.royalarm.uk/#profilepage",
      url: "https://www.royalarm.uk",
      name: "Sipan Danielyan (Սիփան Դանիելյան) — Official Portfolio & IT Engineering Hub",
      isPartOf: { "@id": "https://www.royalarm.uk/#website" },
      about: { "@id": "https://www.royalarm.uk/#person" },
      mainEntity: { "@id": "https://www.royalarm.uk/#person" },
    },
    {
      "@type": "Person",
      "@id": "https://www.royalarm.uk/#person",
      name: "Sipan Danielyan",
      givenName: "Sipan",
      familyName: "Danielyan",
      url: "https://www.royalarm.uk",
      mainEntityOfPage: { "@id": "https://www.royalarm.uk/#profilepage" },
      image: "https://www.royalarm.uk/assets/images/Sipan-Danielyan-2026.jpg",
      alternateName: ["Սիփան Դանիելյան", "Сипан Даниелян", "RoyalArm"],
      description:
        "Sipan Danielyan is an IT Technician and Network Engineer in Armenia specializing in enterprise networks, Linux/Windows servers, Proxmox VE, TrueNAS, Nextcloud, Hikvision CCTV, and search/systems engineering.",
      jobTitle: ["IT Technician", "Network Engineer", "Systems Administrator"],
      worksFor: { "@type": "Organization", name: "Mota-Engil" },
      knowsLanguage: ["hy", "en", "ru"],
      sameAs: ["https://www.royalarm.uk/cv/en", "https://www.royalarm.uk/cv/hy"],
      email: "mailto:royalarm001@gmail.com",
      telephone: "+37491733633",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Jermuk",
        addressCountry: "AM",
      },
      knowsAbout: [
        "IT support",
        "Network engineering",
        "Server administration",
        "Proxmox VE",
        "TrueNAS",
        "Nextcloud",
        "Hikvision CCTV",
        "DitakNet",
        "Zabbix",
        "Nagios",
        "Netdata",
        "Docker",
        "Linux server administration",
        "C# and .NET",
        "Web development",
      ],
    },
    {
      "@type": "ProfessionalService",
      "@id": "https://www.royalarm.uk/#service",
      name: "Sipan Danielyan IT Services",
      url: "https://www.royalarm.uk",
      image: "https://www.royalarm.uk/assets/images/Sipan-Danielyan-2026.jpg",
      telephone: "+37491733633",
      email: "royalarm001@gmail.com",
      priceRange: "$",
      areaServed: { "@type": "Country", name: "Armenia" },
      founder: { "@id": "https://www.royalarm.uk/#person" },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Jermuk",
        addressCountry: "AM",
      },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "IT services in Armenia",
        itemListElement: [
          "Remote IT support",
          "Network installation and configuration",
          "Server installation and maintenance",
          "Proxmox, TrueNAS and Nextcloud",
          "Hikvision CCTV installation",
          "Monitoring server installation",
          "Website and software development",
          "IT Support app access and support",
        ].map((name) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://www.royalarm.uk/#website",
      url: "https://www.royalarm.uk",
      name: "Sipan Danielyan — RoyalArm",
      inLanguage: ["en", "hy", "ru"],
      publisher: { "@id": "https://www.royalarm.uk/#person" },
    },
  ],
};

function getPortfolioMarkup(source) {
  const body = source.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "";

  return body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(
      /<!-- Add a real (?:LinkedIn|GitHub) URL before making this item visible\. -->\s*<li class="hidden">[\s\S]*?<\/li>/gi,
      ""
    )
    .replace(
      /<!-- Add a real (?:LinkedIn|GitHub) URL before making this link visible\. -->\s*<a[^>]*class="group hidden"[^>]*>[\s\S]*?<\/a>/gi,
      ""
    )
    .replace(/<!-- Contact Section -->[\s\S]*?<\/section>/i, "")
    .replace(
      /(\s)(src|href)="(?![a-z][a-z0-9+.-]*:|#|\/)([^"]+)"/gi,
      '$1$2="/$3"'
    );
}

export default function HomePage() {
  const markup = getPortfolioMarkup(portfolioHtml);
  const [, content] = markup.split(/<!-- Hero Section -->[\s\S]*?<!-- About Me Section -->/);
  return (
    <main id="main-content" className="portfolio-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <MatrixRain />
      <PortfolioNavigation />
      <Hero />
      <div className="portfolio-markup" dangerouslySetInnerHTML={{ __html: content }} />
      <SkillDepth />
      <PortfolioInteractions />
    </main>
  );
}
