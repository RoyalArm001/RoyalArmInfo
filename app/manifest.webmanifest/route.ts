import { NextRequest } from "next/server";

type SiteProfile = {
  name: string;
  short_name: string;
  description: string;
  theme_color: string;
  background_color: string;
  icons: { src: string; sizes: string; type: string; purpose: string }[];
  shortcuts?: { name: string; url: string }[];
};

const DEFAULT_ICONS = [
  { src: "/assets/royalarm-logo-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/assets/royalarm-logo-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
];

function profileForHost(host: string): SiteProfile {
  if (host.startsWith("ai.")) {
    return {
      name: "RoyalArm Search",
      short_name: "RoyalArm Search",
      description: "Եղանակային դիզայնով համաշխարհային վստահելի որոնում, թարգմանիչ և ծրագրերի որոնում։",
      theme_color: "#14385c",
      background_color: "#09192e",
      icons: DEFAULT_ICONS,
      shortcuts: [
        { name: "Որոնում", url: "/" },
        { name: "Թարգմանիչ", url: "/translate" },
      ],
    };
  }
  if (host.startsWith("kinoarm.")) {
    return {
      name: "KinoArm",
      short_name: "KinoArm",
      description: "Երկլեզու (հայերեն և անգլերեն) կինո և սերիալների որոնում։",
      theme_color: "#e11d48",
      background_color: "#090d16",
      icons: DEFAULT_ICONS,
    };
  }
  if (host.startsWith("film.")) {
    return {
      name: "RoyalArm Film",
      short_name: "RoyalArm Film",
      description: "Bilingual movie & series discovery (Armenian & English).",
      theme_color: "#e11d48",
      background_color: "#090d16",
      icons: DEFAULT_ICONS,
    };
  }
  if (host.startsWith("shop.")) {
    return {
      name: "RoyalArm Shop",
      short_name: "RoyalArm Shop",
      description: "Verified software catalog and official vendor downloads curated by RoyalArm.",
      theme_color: "#059669",
      background_color: "#0b1120",
      icons: DEFAULT_ICONS,
    };
  }
  if (host.startsWith("it.")) {
    return {
      name: "RoyalArm IT",
      short_name: "RoyalArm IT",
      description: "A mobile web app connecting employers and customers with IT specialists in Armenia.",
      theme_color: "#2563eb",
      background_color: "#020617",
      icons: DEFAULT_ICONS,
    };
  }
  return {
    name: "Sipan Danielyan — RoyalArm",
    short_name: "RoyalArm",
    description: "Official portfolio, IT engineering, Search, Shop, and Kino hub by Sipan Danielyan.",
    theme_color: "#111111",
    background_color: "#111111",
    icons: DEFAULT_ICONS,
  };
}

export async function GET(req: NextRequest) {
  const rawHost = req.headers.get("x-forwarded-host")?.split(",")[0] || req.headers.get("host") || "www.royalarm.uk";
  const host = rawHost.trim().toLowerCase().split(":")[0];
  const profile = profileForHost(host);

  return Response.json(
    {
      id: "/",
      ...profile,
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "any",
      categories: ["utilities", "productivity"],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
