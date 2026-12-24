import { adClient } from "../../lib/kino/ads";
import { BASE_URL, CREDLY_URL, HREFLANG_MAP, PAGE_COPY, PORTRAIT, ROUTE_PATHS, SOFTWARE_TOOLS } from "./engineer-data";

const LOCALE_MAP = { hy: "hy_AM", en: "en_US", ru: "ru_RU" };

const KEYWORDS = {
  hy: [
    "Սիփան Դանիելյան",
    "Sipan Danielyan",
    "ցանցային ինժեներ Հայաստան",
    "ՏՏ տեխնիկ Հայաստան",
    "FortiGate",
    "MikroTik",
    "Proxmox VE",
    "TrueNAS",
    "Nextcloud",
    "Windows Server",
    "Active Directory",
    "Zabbix",
    "DitakNet",
    "Hikvision CCTV",
    "Dahua",
    "ՏՏ սպասարկում",
  ],
  en: [
    "Sipan Danielyan",
    "Սիփան Դանիելյան",
    "Network Engineer Armenia",
    "IT Technician Armenia",
    "FortiGate",
    "MikroTik",
    "Proxmox VE",
    "TrueNAS",
    "Nextcloud",
    "Windows Server",
    "Active Directory",
    "Zabbix",
    "DitakNet Monitoring",
    "Patch Panel Studio",
    "Network Explorer",
    "Hikvision CCTV",
    "Fortinet NSE",
  ],
  ru: [
    "Сипан Даниелян",
    "Sipan Danielyan",
    "сетевой инженер Армения",
    "ИТ-техник Армения",
    "FortiGate",
    "MikroTik",
    "Proxmox VE",
    "TrueNAS",
    "Nextcloud",
    "Windows Server",
    "Active Directory",
    "Zabbix",
    "DitakNet",
    "Hikvision CCTV",
    "Dahua",
  ],
};

export function portfolioMetadata(lang = "hy") {
  const safeLang = PAGE_COPY[lang] ? lang : "hy";
  const t = PAGE_COPY[safeLang];
  const url = BASE_URL + ROUTE_PATHS[safeLang];
  const alternateLocale = Object.entries(LOCALE_MAP)
    .filter(([k]) => k !== safeLang)
    .map(([, v]) => v);

  return {
    metadataBase: new URL(BASE_URL),
    applicationName: t.name,
    title: t.seoTitle,
    description: t.seoDesc,
    keywords: KEYWORDS[safeLang],
    authors: [{ name: t.name, url: BASE_URL }],
    creator: t.name,
    publisher: t.name,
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
      siteName: t.name,
      locale: LOCALE_MAP[safeLang],
      alternateLocale,
      firstName: "Sipan",
      lastName: "Danielyan",
      images: [
        {
          url: PORTRAIT,
          width: 566,
          height: 775,
          alt: `${t.name} — ${t.role}`,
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

export function portfolioStructuredData(lang = "hy") {
  const safeLang = PAGE_COPY[lang] ? lang : "hy";
  const t = PAGE_COPY[safeLang];
  const url = BASE_URL + ROUTE_PATHS[safeLang];
  const personId = BASE_URL + "/#person";
  const siteId = BASE_URL + "/#website";
  const profileId = url + "#profilepage";
  const softwareId = url + "#software";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        url: BASE_URL + "/",
        name: t.name,
        inLanguage: ["hy", "en", "ru"],
        publisher: { "@id": personId },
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
        mentions: { "@id": softwareId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: t.name,
        givenName: "Sipan",
        familyName: "Danielyan",
        alternateName: ["Սիփան Դանիելյան", "Sipan Danielyan", "Сипан Даниелян"],
        url: BASE_URL + "/",
        mainEntityOfPage: { "@id": profileId },
        image: BASE_URL + PORTRAIT,
        description: t.seoDesc,
        jobTitle: ["IT Technician", "Network Engineer"],
        worksFor: [
          { "@type": "Organization", name: "Mota-Engil" },
          { "@type": "Organization", name: "SmartTech Building, Engineering and Security Technologies" },
        ],
        hasCredential: [
          { "@type": "EducationalOccupationalCredential", name: "Fortinet NSE 1 Certified in Cybersecurity" },
          { "@type": "EducationalOccupationalCredential", name: "Fortinet NSE 2 Certified in Cybersecurity" },
          { "@type": "EducationalOccupationalCredential", name: "Fortinet NSE 3 Certified in Cybersecurity" },
        ],
        knowsLanguage: ["hy", "ru", "en"],
        sameAs: [CREDLY_URL, BASE_URL + "/cv/hy", BASE_URL + "/cv/en"],
        email: "mailto:royalarm001@gmail.com",
        telephone: "+37491733633",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Yerevan",
          addressCountry: "AM",
        },
        knowsAbout: [
          "FortiGate",
          "MikroTik",
          "Aruba",
          "UniFi",
          "VLAN and VPN",
          "Windows Server",
          "Active Directory",
          "Proxmox VE",
          "TrueNAS",
          "Nextcloud",
          "Linux",
          "DitakNet",
          "Zabbix",
          "Nagios",
          "Netdata",
          "Hikvision CCTV",
          "Dahua CCTV",
          "C# and .NET",
        ],
      },
      {
        "@type": "ProfessionalService",
        "@id": BASE_URL + "/#service",
        name: "Sipan Danielyan IT & Network Engineering",
        url: BASE_URL + "/",
        image: BASE_URL + PORTRAIT,
        telephone: "+37491733633",
        email: "royalarm001@gmail.com",
        areaServed: { "@type": "Country", name: "Armenia" },
        founder: { "@id": personId },
      },
      {
        "@type": "ItemList",
        "@id": softwareId,
        name: t.softwareTitle,
        itemListElement: SOFTWARE_TOOLS.map((app, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "SoftwareApplication",
            name: app.title,
            description: app[safeLang],
            url: app.url,
            applicationCategory: "UtilitiesApplication",
            author: { "@id": personId },
          },
        })),
      },
    ],
  };
}
