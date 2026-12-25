import type { Metadata } from "next";
import { ECOSYSTEM_KEYWORDS, ECOSYSTEM_OWNER, PUBLIC_ECOSYSTEM_SITES } from "../../lib/ecosystem";
import { adClient } from "../../lib/kino/ads";
import { BASE_URL, HREFLANG_MAP, PORTRAIT, PROFILE, ROUTE_PATHS, SERVICES, UI_COPY } from "./data";
import type { Lang } from "./types";

const LOCALE_MAP: Record<Lang, string> = {
  hy: "hy_AM",
  en: "en_US",
  ru: "ru_RU",
};

export function portfolioMetadata(lang: Lang = "en"): Metadata {
  const safeLang: Lang = UI_COPY[lang] ? lang : "en";
  const t = UI_COPY[safeLang];
  const url = BASE_URL + ROUTE_PATHS[safeLang];
  const alternateLocale = (Object.entries(LOCALE_MAP) as [Lang, string][])
    .filter(([k]) => k !== safeLang)
    .map(([, v]) => v);

  return {
    metadataBase: new URL(BASE_URL),
    applicationName: PROFILE.fullName,
    title: t.seoTitle,
    description: t.seoDesc,
    keywords: Array.from(
      new Set([
        ...ECOSYSTEM_KEYWORDS,
        "IT Infrastructure",
        "Network Specialist",
        "Web Developer",
        "Armenia",
        "MikroTik",
        "UniFi",
        "OpenWrt",
        "Proxmox",
        "TrueNAS",
        "Tailscale",
        "Cloudflare",
        "TypeScript",
      ]),
    ),
    authors: [{ name: PROFILE.fullName, url: BASE_URL }],
    creator: PROFILE.fullName,
    publisher: PROFILE.fullName,
    alternates: { canonical: url, languages: HREFLANG_MAP },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    other: { "google-adsense-account": adClient },
    openGraph: {
      type: "profile",
      title: t.seoTitle,
      description: t.seoDesc,
      url,
      siteName: PROFILE.fullName,
      locale: LOCALE_MAP[safeLang],
      alternateLocale,
      firstName: "Sipan",
      lastName: "Danielyan",
      images: [
        {
          url: PORTRAIT,
          width: 566,
          height: 775,
          alt: `${PROFILE.fullName} — ${PROFILE.role[safeLang]}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t.seoTitle,
      description: t.seoDesc,
      images: [PORTRAIT],
    },
  };
}

export function portfolioStructuredData(lang: Lang = "en") {
  const safeLang: Lang = UI_COPY[lang] ? lang : "en";
  const t = UI_COPY[safeLang];
  const url = BASE_URL + ROUTE_PATHS[safeLang];
  const personId = BASE_URL + "/#person";
  const siteId = BASE_URL + "/#website";
  const profileId = url + "#profilepage";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        url: BASE_URL + "/",
        name: `${PROFILE.fullName} — ${ECOSYSTEM_OWNER.brand}`,
        alternateName: ECOSYSTEM_OWNER.alternateNames,
        inLanguage: ["en", "hy", "ru"],
        publisher: { "@id": personId },
        hasPart: PUBLIC_ECOSYSTEM_SITES.filter((s) => s.key !== "portfolio").map((s) => ({
          "@type": "WebSite",
          name: s.name,
          url: s.url,
          description: s.description,
          inLanguage: s.languages,
        })),
      },
      {
        "@type": "ProfilePage",
        "@id": profileId,
        url,
        name: t.seoTitle,
        description: t.seoDesc,
        inLanguage: safeLang,
        isPartOf: { "@id": siteId },
        about: { "@id": personId },
        mainEntity: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: PROFILE.fullName,
        givenName: "Sipan",
        familyName: "Danielyan",
        alternateName: ["Սիպան Դանիելյան", "Сипан Даниелян"],
        url: BASE_URL + "/",
        mainEntityOfPage: { "@id": profileId },
        image: BASE_URL + PORTRAIT,
        description: t.seoDesc,
        jobTitle: ["IT Infrastructure & Network Specialist", "Web Developer"],
        knowsLanguage: ["hy", "en", "ru"],
        sameAs: [
          PROFILE.github,
          ...PUBLIC_ECOSYSTEM_SITES.filter((s) => s.key !== "portfolio").map((s) => s.url),
        ],
        email: `mailto:${PROFILE.email}`,
        address: {
          "@type": "PostalAddress",
          addressCountry: "AM",
        },
        knowsAbout: [
          "MikroTik",
          "UniFi",
          "OpenWrt",
          "VLAN",
          "Routing & Switching",
          "VPN",
          "TCP/IP",
          "Linux",
          "Windows Server",
          "Active Directory",
          "Proxmox",
          "TrueNAS",
          "Docker",
          "Cloudflare",
          "Tailscale",
          "TypeScript",
          "Python",
          "PHP",
          "MySQL",
          "REST API",
        ],
      },
      {
        "@type": "ItemList",
        name: t.servicesTitle,
        itemListElement: SERVICES.map((s, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: s.title[safeLang],
          description: s.description[safeLang],
        })),
      },
    ],
  };
}
