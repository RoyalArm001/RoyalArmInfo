import Search from "./search";

export const metadata = {
  applicationName: "RoyalArm Search",
  title: { absolute: "RoyalArm Search | Համաշխարհային վստահելի որոնում" },
  description:
    "Որոնեք աշխարհի վստահելի պաշտոնական, գիտական, լրատվական և ծրագրային աղբյուրներում՝ ավտոմատ ուղղմամբ և եղանակային դիզայնով։",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "https://ai.royalarm.uk/",
  },
  icons: {
    icon: [
      { url: "/assets/icon-search-192.png", sizes: "192x192", type: "image/png" },
      { url: "/assets/icon-search-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/assets/icon-search-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "RoyalArm Search",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "RoyalArm Search | Համաշխարհային վստահելի որոնում",
    description: "Որոնում աշխարհի վստահելի աղբյուրներում, թարգմանիչ և ծրագրային շտեմարան։",
    url: "https://ai.royalarm.uk/",
    siteName: "RoyalArm Search",
    locale: "hy_AM",
    type: "website",
    images: [{ url: "/assets/icon-search-512.png", width: 512, height: 512, alt: "RoyalArm Search" }],
  },
  twitter: {
    card: "summary",
    title: "RoyalArm Search",
    description: "Եղանակային դիզայնով համաշխարհային վստահելի որոնում։",
    images: ["/assets/icon-search-512.png"],
  },
};

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default function Page() {
  return (
    <>
      <link
        rel="search"
        type="application/opensearchdescription+xml"
        title="RoyalArm Search"
        href="/opensearch.xml"
      />
      <Search />
    </>
  );
}
