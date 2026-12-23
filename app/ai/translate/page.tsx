import Translator from "./translator";

export const metadata = {
  applicationName: "RoyalArm Թարգմանիչ",
  title: { absolute: "RoyalArm Թարգմանիչ | Հայերեն · Անգլերեն · Ռուսերեն" },
  description:
    "Արագ առցանց և օֆլայն թարգմանիչ առանց API բանալիների՝ Google Translate ինտեգրացիայով և ձայնային ընթերցմամբ։",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "https://ai.royalarm.uk/translate",
  },
  icons: {
    icon: [
      { url: "/assets/icon-search-192.png", sizes: "192x192", type: "image/png" },
      { url: "/assets/icon-search-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/assets/icon-search-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    title: "RoyalArm Թարգմանիչ",
    description: "Հայերեն · Անգլերեն · Ռուսերեն թարգմանիչ։",
    url: "https://ai.royalarm.uk/translate",
    siteName: "RoyalArm Search",
    type: "website",
    images: [{ url: "/assets/icon-search-512.png", width: 512, height: 512, alt: "RoyalArm" }],
  },
};

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default function TranslatePage() {
  return <Translator />;
}
