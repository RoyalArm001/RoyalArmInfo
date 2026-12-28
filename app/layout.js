import Script from "next/script";
import PwaRegister from "./PwaRegister";
import SiteEntryLoader from "./SiteEntryLoader";
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://www.royalarm.uk"),
  applicationName: "RoyalArm",
  title: "RoyalArm",
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: { icon: "/assets/LogoArm.png", apple: "/assets/royalarm-logo-180.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "RoyalArm",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111111",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname;var h=location.hostname.toLowerCase();var isAi=h.indexOf('ai.')===0||p.indexOf('/ai')===0;var isKino=h.indexOf('kinoarm.')===0||h.indexOf('film.')===0||p.indexOf('/kino')===0||p.indexOf('/film')===0;var isArmEng=h.indexOf('armeng.')===0||p.indexOf('/armeng')===0;var saved=localStorage.getItem('portfolio-theme');var theme=(isAi||isKino)?'dark':(saved==='light'?'light':'dark');if(!isArmEng){document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}if(isAi||isKino||isArmEng||p.indexOf('/admin')===0||p.indexOf('/cv')===0){document.documentElement.dataset.skipEntryLoader='1';}}catch(e){document.documentElement.dataset.theme='dark';}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Armenian:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/css/all.min.css" />
        <link rel="stylesheet" href="/css/aos.css" />
        <link rel="stylesheet" href="/css/styles.css?v=galaxy-themes-20260922" />
      </head>
      <body className="bg-bg text-text">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        {children}
        <aside lang="hy" aria-label="Գաղտնիություն"
          style={{background:"#0a1e24",color:"#d7ece8",padding:"10px 18px",textAlign:"center",fontSize:"13px",lineHeight:1.6}}>
          <a href="/privacy" style={{color:"#99f2d5",textDecoration:"underline"}}>Կանոններ և գաղտնիություն</a>
        </aside>
        <SiteEntryLoader />
        <PwaRegister />
        <Script src="/js/script.js?v=portfolio-navigation-20260920" strategy="afterInteractive" />
      </body>
    </html>
  );
}
