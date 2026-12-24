import { adClient } from "../../lib/kino/ads";
import { badges, base, copy, languages, paths, portrait, software } from "./profile";

const SEO_KEYWORDS = {
  en: [
    "Sipan Danielyan",
    "Սիփան Դանիելյան",
    "Сипан Даниелян",
    "royalarm.uk",
    "Network Engineer Armenia",
    "IT Technician Armenia",
    "Systems Administrator Armenia",
    "IT support Armenia",
    "Remote IT support Armenia",
    "FortiGate Armenia",
    "MikroTik Armenia",
    "Proxmox VE Armenia",
    "TrueNAS Armenia",
    "Nextcloud Armenia",
    "Zabbix monitoring",
    "DitakNet Monitoring",
    "Patch Panel Studio",
    "Network Explorer",
    "Hikvision CCTV installation Armenia",
    "Windows Server Active Directory",
    "C# desktop tools",
    "Fortinet NSE certified Armenia",
  ],
  hy: [
    "Սիփան Դանիելյան",
    "Sipan Danielyan",
    "royalarm.uk",
    "ցանցային ինժեներ Հայաստան",
    "ՏՏ տեխնիկ Հայաստան",
    "ՏՏ սպասարկում Հայաստանում",
    "ցանցերի տեղադրում",
    "սերվերների սպասարկում",
    "տեսախցիկների տեղադրում",
    "Hikvision CCTV Հայաստան",
    "Proxmox VE",
    "TrueNAS",
    "Nextcloud",
    "FortiGate",
    "MikroTik",
    "Zabbix",
    "DitakNet",
    "հեռակա ՏՏ աջակցություն",
  ],
  ru: [
    "Сипан Даниелян",
    "Sipan Danielyan",
    "royalarm.uk",
    "сетевой инженер Армения",
    "ИТ-техник Армения",
    "ИТ-поддержка Армения",
    "настройка сетей Армения",
    "администрирование серверов",
    "Proxmox VE",
    "TrueNAS",
    "Nextcloud",
    "FortiGate",
    "MikroTik",
    "Zabbix",
    "DitakNet",
    "видеонаблюдение Hikvision",
    "разработка ПО C#",
  ],
};

const SEO_DESCRIPTIONS = {
  en: "Official website of Sipan Danielyan — IT Technician & Network Engineer in Armenia. Built monitoring and network software (DitakNet, Patch Panel Studio, Network Explorer), MikroTik/FortiGate networks, Proxmox VE, TrueNAS, Nextcloud, Hikvision CCTV, and remote IT support.",
  hy: "Սիփան Դանիելյանի պաշտոնական էջը՝ ՏՏ տեխնիկ և ցանցային ինժեներ Հայաստանում։ Մշակած ծրագրեր (DitakNet, Patch Panel Studio, Network Explorer), MikroTik/FortiGate ցանցեր, Proxmox VE, TrueNAS, Nextcloud, Hikvision տեսահսկում և հեռակա ՏՏ սպասարկում։",
  ru: "Официальный сайт Сипана Даниеляна — ИТ-техника и сетевого инженера в Армении. Разработанные программы (DitakNet, Patch Panel Studio, Network Explorer), сети MikroTik/FortiGate, Proxmox VE, TrueNAS, Nextcloud, CCTV Hikvision и удалённая ИТ-поддержка.",
};

const LOCALE_MAP = { en: "en_US", hy: "hy_AM", ru: "ru_RU" };

export function portfolioMetadata(lang = "en") {
  const t = copy[lang] || copy.en;
  const url = base + (paths[lang] || "/");
  const description = SEO_DESCRIPTIONS[lang] || SEO_DESCRIPTIONS.en;
  const title = t.title;
  const alternateLocale = Object.entries(LOCALE_MAP)
    .filter(([k]) => k !== lang)
    .map(([, v]) => v);

  return {
    metadataBase: new URL(base),
    applicationName: "Sipan Danielyan — RoyalArm",
    title,
    description,
    keywords: SEO_KEYWORDS[lang] || SEO_KEYWORDS.en,
    authors: [{ name: "Sipan Danielyan", url: base }],
    creator: "Sipan Danielyan",
    publisher: "Sipan Danielyan",
    alternates: { canonical: url, languages },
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
    // Verify the apex domain for AdSense without serving ads on the portfolio.
    other: { "google-adsense-account": adClient },
    openGraph: {
      type: "profile",
      title,
      description,
      url,
      siteName: "Sipan Danielyan — RoyalArm",
      locale: LOCALE_MAP[lang] || "en_US",
      alternateLocale,
      firstName: "Sipan",
      lastName: "Danielyan",
      username: "RoyalArm",
      images: [
        {
          url: portrait,
          width: 566,
          height: 775,
          alt: "Sipan Danielyan — IT Technician and Network Engineer in Armenia",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [portrait],
    },
  };
}

export function portfolioStructuredData(lang = "en") {
  const t = copy[lang] || copy.en;
  const url = base + (paths[lang] || "/");
  const description = SEO_DESCRIPTIONS[lang] || SEO_DESCRIPTIONS.en;
  const personId = base + "/#person";
  const siteId = base + "/#website";
  const profileId = url + "#profilepage";
  const softwareId = url + "#software";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        url: base + "/",
        name: "Sipan Danielyan — RoyalArm",
        inLanguage: ["en", "hy", "ru"],
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": profileId,
        url,
        name: t.title,
        description,
        inLanguage: lang,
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
        alternateName: ["Սիփան Դանիելյան", "Сипан Даниелян", "Sipan Danielyan", "RoyalArm"],
        url: base + "/",
        mainEntityOfPage: { "@id": profileId },
        image: base + portrait,
        description,
        jobTitle: ["IT Technician", "Network Engineer", "Systems Administrator"],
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
        sameAs: [badges, base + "/cv/en", base + "/cv/hy"],
        email: "mailto:royalarm001@gmail.com",
        telephone: "+37491733633",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Yerevan",
          addressCountry: "AM",
        },
        knowsAbout: [
          "IT support",
          "Network engineering",
          "Server administration",
          "FortiGate",
          "MikroTik",
          "Aruba",
          "UniFi",
          "VLAN and VPN",
          "Proxmox VE",
          "TrueNAS",
          "Nextcloud",
          "Windows Server",
          "Active Directory",
          "Linux server administration",
          "Hikvision CCTV",
          "Dahua CCTV",
          "DitakNet",
          "Zabbix",
          "Nagios",
          "Netdata",
          "Docker",
          "C# and .NET",
          "JavaScript",
          "Next.js",
        ],
      },
      {
        "@type": "ProfessionalService",
        "@id": base + "/#service",
        name: "Sipan Danielyan IT Services",
        url: base + "/",
        image: base + portrait,
        telephone: "+37491733633",
        email: "royalarm001@gmail.com",
        priceRange: "$",
        areaServed: { "@type": "Country", name: "Armenia" },
        founder: { "@id": personId },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Yerevan",
          addressCountry: "AM",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "IT & Network Engineering Services in Armenia",
          itemListElement: [
            "Remote IT support",
            "Network installation and configuration (MikroTik, FortiGate, UniFi, Aruba)",
            "Server installation and maintenance (Windows Server, Active Directory, Linux)",
            "Proxmox VE, TrueNAS and Nextcloud deployment",
            "Hikvision and Dahua CCTV installation",
            "Monitoring server installation (DitakNet, Zabbix, Nagios, Netdata)",
            "Website and C# desktop software development",
            "IT Support specialist platform",
          ].map((name) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name },
          })),
        },
      },
      {
        "@type": "ItemList",
        "@id": softwareId,
        name: t.tools,
        itemListElement: software.map((app, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "SoftwareApplication",
            name: app.title,
            description: app[lang] || app.en,
            url: app.url,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Web / Windows / Linux",
            author: { "@id": personId },
          },
        })),
      },
    ],
  };
}
