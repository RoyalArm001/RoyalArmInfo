import type { Metadata } from "next";
import { ensureKinoScheduler } from "../../lib/kino/importer";
import { getHomeCatalog } from "../../lib/kino/queries";
import { getKinoContext } from "../../lib/kino/server-context";
import HomeClient from "./components/HomeClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getKinoContext();
  const isEn = ctx.defaultLang === "en";
  return {
    title: {
      absolute: isEn
        ? `${ctx.siteName} — Online Cinema | Movies, Series, Cartoons & Anime`
        : `${ctx.siteName} — Օնլայն Կինոթատրոն | Ֆիլմեր, Սերիալներ, Մուլտֆիլմեր և Անիմե`,
    },
    description: isEn
      ? "Stream movies, classic cinema, cartoons, anime, and TV series online with multiple player sources and mobile app support."
      : "Դիտեք ֆիլմեր, սերիալներ, մուլտֆիլմեր, անիմե և հայկական կինո օնլայն՝ բազմաթիվ աղբյուրներով և բջջային հավելվածի հարմարավետությամբ։",
    manifest: "/manifest.webmanifest",
    alternates: { canonical: `${ctx.origin}/` },
    openGraph: {
      title: ctx.siteName,
      description: isEn ? "Online Cinema Platform" : "Հայկական օնլայն կինոթատրոն",
      url: `${ctx.origin}/`,
      siteName: ctx.siteName,
      images: [ctx.origin + "/assets/kino/spring.webp"],
      type: "website",
    },
  };
}

export default function KinoHomePage() {
  ensureKinoScheduler();
  const catalog = getHomeCatalog();
  return <HomeClient catalog={catalog} />;
}
