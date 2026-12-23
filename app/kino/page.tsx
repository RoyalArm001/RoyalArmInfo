import { headers } from "next/headers";
import KinoApp from "./kino";

export async function generateMetadata() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
  const isFilm = host.startsWith("film.");
  const brand = isFilm ? "RoyalArm Film" : "KinoArm";
  const canonical = isFilm ? "https://film.royalarm.uk/" : "https://kinoarm.royalarm.uk/";

  return {
    title: { absolute: `${brand} | Ֆիլմեր և Սերիալներ (HY / EN)` },
    description:
      "Երկլեզու կինո հարթակ (Հայերեն և English)՝ արագ որոնում, համաշխարհային ու հայկական ֆիլմեր և սերիալներ։",
    alternates: { canonical },
  };
}

export default async function KinoPage() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
  const siteName = host.startsWith("film.") ? "RoyalArm Film" : "KinoArm";
  return <KinoApp siteName={siteName} />;
}
