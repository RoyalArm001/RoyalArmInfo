import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../../features/armeng/armeng.css";
import { SITE_URL } from "../../features/armeng/lib/site";
import { APP_VERSION } from "../../features/armeng/lib/pwa";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4f46e5" },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HayLingo — Անգլերենի Ինտերակտիվ Ուսուցում Հայախոսների Համար (A1–C2)",
    template: "%s | HayLingo",
  },
  description:
    "Սովորեք անգլերեն հայերեն բացատրություններով ու տառադարձմամբ։ Դասեր, բառապաշար, ինտերակտիվ վարժություններ, մասնագիտական անգլերեն, ձայնային պարապմունք և ուսումնական օգնական։",
  applicationName: "HayLingo",
  authors: [{ name: "HayLingo", url: SITE_URL }],
  creator: "HayLingo",
  publisher: "HayLingo",
  category: "education",
  keywords: [
    "անգլերենի ուսուցում",
    "սովորել անգլերեն",
    "անգլերեն հայախոսների համար",
    "HayLingo",
    "armeng.royalarm.uk",
    "Learn English for Armenian speakers",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HayLingo",
  },
  openGraph: {
    type: "website",
    locale: "hy_AM",
    url: SITE_URL,
    siteName: "HayLingo",
    title: "HayLingo — Անգլերենի Ինտերակտիվ Ուսուցում Հայախոսների Համար",
    description:
      "Անգլերեն հայախոսների համար՝ դասեր, բառապաշար, վարժություններ, մասնագիտական ուղիներ, ձայնային պարապմունք և ուսումնական օգնական։",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "HayLingo — Անգլերենի Ինտերակտիվ Ուսուցում Հայախոսների Համար",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "HayLingo — Անգլերենի Ինտերակտիվ Ուսուցում Հայախոսների Համար",
    description:
      "Սովորեք անգլերեն հայերեն տառադարձմամբ, ձայնային վարժություններով և 15 մասնագիտական ուղիներով։",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/assets/armeng/favicon.svg", type: "image/svg+xml" },
      { url: "/assets/armeng/icon-192.svg", type: "image/svg+xml" },
      { url: "/icon", sizes: "192x192", type: "image/png" },
    ],
    shortcut: ["/assets/armeng/favicon.svg"],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "HayLingo",
      alternateName: "Անգլերենի Ուսուցում Հայախոսների Համար",
      inLanguage: ["hy-AM", "en-US"],
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "HayLingo",
      url: SITE_URL,
      applicationCategory: "EducationalApplication",
      operatingSystem: "All (Web, Android, iOS, Windows, macOS)",
      softwareVersion: APP_VERSION.replace(/^v/, ""),
      inLanguage: ["hy", "en"],
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course`,
      name: "Անգլերենի Ինտերակտիվ Դասընթաց Հայախոսների Համար (A1–C2)",
      provider: { "@type": "Organization", name: "HayLingo", sameAs: SITE_URL },
      description: "Սովորեք անգլերեն հայերեն բացատրություններով, բառապաշարի և արտասանության վարժություններով։",
      educationalLevel: ["A1", "A2", "B1", "B2", "C1", "C2"],
      availableLanguage: ["hy", "en"],
    },
  ],
};

export default function ArmEngLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="hy" className="armeng-root bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      {children}
    </div>
  );
}
