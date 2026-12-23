import { headers } from "next/headers";
import { cinemaOrigin, collection, filmLink } from "../../lib/kino/collection";
import KinoApp from "./kino";

type Props = { searchParams: Promise<{ watch?: string; lang?: string }> };
async function context({ searchParams }: Props) {
  const [query, h] = await Promise.all([searchParams, headers()]);
  const host = (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
  const brand = host.startsWith("film.") ? "RoyalArm Film" : "KinoArm";
  const lang = query.lang === "en" ? ("en" as const) : ("hy" as const);
  const films = collection(lang);
  return {
    brand,
    lang,
    films,
    selected: films.find((f) => f.id === query.watch),
  };
}
export const viewport = { themeColor: "#0b0c10", viewportFit: "cover" };
export async function generateMetadata(props: Props) {
  const { brand, lang, films, selected } = await context(props);
  const title =
    (selected?.title ||
      (lang === "hy"
        ? "Հայկական և համաշխարհային կինո"
        : "Armenian and world cinema")) +
    " | " +
    brand;
  const description =
    selected?.summary ||
    (lang === "hy"
      ? "Դիտեք կարճամետրաժ ֆիլմեր, բացահայտեք հայկական կինոն և կազմեք ձեր դիտացանկը։"
      : "Watch short films, explore Armenian cinema and build your watchlist.");
  const url = cinemaOrigin + filmLink(lang, selected?.id);
  const images = [new URL((selected || films[0]).poster!, cinemaOrigin).href];
  return {
    applicationName: brand,
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [192, 512].map((n) => ({
        url: "/assets/icon-kino-" + n + ".png",
        sizes: n + "x" + n,
        type: "image/png",
      })),
      apple: "/assets/icon-kino-192.png",
    },
    appleWebApp: {
      capable: true,
      title: brand,
      statusBarStyle: "black-translucent",
    },
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: {
        hy: cinemaOrigin + filmLink("hy", selected?.id),
        en: cinemaOrigin + filmLink("en", selected?.id),
      },
    },
    openGraph: {
      title,
      description,
      url,
      images,
      siteName: brand,
      locale: lang === "hy" ? "hy_AM" : "en_US",
      type: selected ? "video.movie" : "website",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function KinoPage(props: Props) {
  const { brand, lang, films, selected } = await context(props);
  const movies = films.map((f) => ({
    "@type": "Movie",
    name: f.title,
    url: cinemaOrigin + filmLink(lang, f.id),
    image: new URL(f.poster!, cinemaOrigin).href,
    description: f.summary,
  }));
  const data = selected
    ? movies.find((m) => m.name === selected.title)
    : {
        "@type": "ItemList",
        itemListElement: movies.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item,
        })),
      };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            ...data,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <KinoApp siteName={brand} initialLang={lang} initialId={selected?.id} />
    </>
  );
}
