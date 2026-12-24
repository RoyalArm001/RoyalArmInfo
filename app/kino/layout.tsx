import { headers } from "next/headers";
import type { Metadata } from "next";
import { adClient } from "../../lib/kino/ads";
import { KINO_COLLECTIONS } from "../../lib/kino/collections";
import { catalogOnly } from "../../lib/kino/db";
import { listGenres } from "../../lib/kino/queries";
import type { ReactNode } from "react";
import { getKinoContext } from "../../lib/kino/server-context";
import KinoProvider from "./components/KinoProvider";
import KinoShell from "./components/KinoShell";
import "./kino.css";

export const dynamic = "force-dynamic";

const labels: Record<string, [string, string]> = {
  movies: ["Բոլոր ֆիլմերը","Movies"], series: ["Սերիալներ","Series"], cartoons: ["Մուլտֆիլմեր","Cartoons"],
  collections: ["Ալբոմներ և հավաքածուներ","Albums & Collections"],
  anime: ["Անիմե","Anime"], armenian: ["Հայկական ֆիլմեր","Armenian cinema"], genres: ["Ժանրեր","Genres"],
  trending: ["Ամենադիտված ֆիլմերը","Most viewed"], latest: ["Նոր ավելացված ֆիլմեր","Latest movies"],
  top: ["Բարձր վարկանիշով ֆիլմեր","Top rated"], search: ["Ֆիլմերի որոնում","Search movies"],
  favorites: ["Ընտրյալներ","Favorites"], history: ["Դիտումների պատմություն","Watch history"],
  profile: ["Պրոֆիլ","Profile"], admin: ["Կառավարում","Admin"],
};

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getKinoContext();
  const en = ctx.defaultLang === "en";
  const pathname = (await headers()).get("x-site-path")?.replace(/^\/kino(?=\/|$)/, "") || "/";
  const [, section, slug] = pathname.split("/");
  const genre = section === "genre" ? listGenres().find(g => g.slug === slug) : null;
  const collection = section === "collections" ? KINO_COLLECTIONS.find(c => c.slug === slug) : null;
  const label = genre
    ? (en ? genre.name_en : genre.name_hy)
    : collection
      ? (en ? collection.title.en : collection.title.hy)
      : labels[section]?.[en ? 1 : 0];
  const title = label ? label + " | KinoArm" : "KinoArm";
  const description = en ? `Explore ${label || "the catalog"} on KinoArm. Browse films by genre and watch available titles online.` :
    `${label || "Կինոդարան"} · Բացահայտեք KinoArm-ի ֆիլմերն ու սերիալները, ընտրեք ժանրը և դիտեք առցանց։`;
  const url = ctx.origin + pathname;
  const images = [ctx.origin + "/assets/kino/spring.webp"];
  return {
    metadataBase: new URL(ctx.origin), title: {absolute: title}, description, applicationName: "KinoArm",
    other: { "google-adsense-account": adClient },
    icons: {icon: "/assets/icon-kino-192.png", apple: "/assets/icon-kino-192.png"},
    appleWebApp: {capable:true,title:"KinoArm"}, manifest: "/manifest.webmanifest",
    alternates: {canonical:url, languages:{hy:"https://kinoarm.royalarm.uk"+pathname,en:"https://film.royalarm.uk"+pathname}},
    robots: ["profile","admin","favorites","history"].includes(section) ? {index:false,follow:false} : undefined,
    openGraph:{title,description,url,images,siteName:"KinoArm",type:"website"},
  };
}

export const viewport = {
  themeColor: "#09090d",
  viewportFit: "cover",
};

export default async function KinoLayout({ children }: { children: ReactNode }) {
  const ctx = await getKinoContext();
  return (
    <div className="kino-root">
      <KinoProvider catalogOnly={catalogOnly} basePath={ctx.basePath} siteName={ctx.siteName} defaultLang={ctx.defaultLang}>
        <KinoShell>{children}</KinoShell>
      </KinoProvider>
    </div>
  );
}
