import "server-only";
import { headers } from "next/headers";
import type { Lang } from "./types";

export async function getKinoContext(): Promise<{
  basePath: string;
  origin: string;
  siteName: string;
  defaultLang: Lang;
}> {
  const h = await headers();
  const rawHost = h.get("x-site-host") || h.get("x-forwarded-host")?.split(",")[0] || h.get("host") || "";
  const host = rawHost.trim().toLowerCase().split(":")[0];
  const isFilm = host.startsWith("film.");
  const isKinoSub = host.startsWith("kinoarm.") || isFilm;
  return {
    basePath: isKinoSub ? "" : "/kino",
    origin: isFilm ? "https://film.royalarm.uk" : "https://kinoarm.royalarm.uk",
    siteName: "KinoArm",
    defaultLang: isFilm ? "en" : "hy",
  };
}
