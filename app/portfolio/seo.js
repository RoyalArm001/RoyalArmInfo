import { base, paths, languages, badges, portrait, software, copy } from "./profile";
import { adClient } from "../../lib/kino/ads";

export function profileMetadata(lang) {
  const { name, title, intro: description } = copy[lang];
  const url = base + paths[lang];
  return {
    title, description, authors: [{ name, url }], creator: name, publisher: name,
    applicationName: name, appleWebApp: { capable: true, title: name },
    alternates: { canonical: url, languages },
    // Verify the apex domain without serving ads on the portfolio.
    other: { "google-adsense-account": adClient },
    openGraph: {
      type: "profile", title, description, url, siteName: name,
      locale: { en: "en_US", hy: "hy_AM", ru: "ru_RU" }[lang],
      images: [{ url: base + portrait, width: 566, height: 775, alt: name }],
    },
    twitter: { card: "summary", title, description, images: [base + portrait] },
  };
}

export function profileGraph(lang) {
  const { name, title, intro, role, tools } = copy[lang];
  const url = base + paths[lang];
  const person = { "@id": base + "/#person" };
  const site = { "@id": base + "/#website" };
  const projects = { "@id": url + "#projects" };
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", ...site, url: base + "/", name: "Sipan Danielyan", inLanguage: Object.keys(paths), publisher: person },
      {
        "@type": "ProfilePage", "@id": url + "#profile", url, name: title, description: intro,
        isPartOf: site, mainEntity: person, inLanguage: lang, mentions: projects,
      },
      {
        "@type": "Person", ...person, name, alternateName: Object.values(copy).map(t => t.name).filter(n => n !== name),
        image: base + portrait, url: base + "/", sameAs: [badges], jobTitle: role,
        email: "royalarm001@gmail.com", telephone: "+37491733633",
        worksFor: ["Mota-Engil", "SmartTech"].map(name => ({ "@type": "Organization", name })),
        knowsLanguage: ["hy", "ru", "en"],
        knowsAbout: ["Network engineering", "FortiGate", "Proxmox VE", "Windows Server", "TrueNAS", "Zabbix", "CCTV", "C#", "Next.js"],
      },
      {
        "@type": "ItemList", ...projects, name: tools,
        itemListElement: software.map((app, i) => ({
          "@type": "ListItem", position: i + 1,
          item: { "@type": "SoftwareApplication", name: app.title, description: app[lang], url: app.url, applicationCategory: "UtilitiesApplication" },
        })),
      },
    ],
  };
}
