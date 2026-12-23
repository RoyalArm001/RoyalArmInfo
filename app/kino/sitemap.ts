import { cinemaOrigin, collection, filmLink } from "../../lib/kino/collection";

export default function sitemap() {
  return (["hy", "en"] as const).flatMap((lang) => [
    { url: cinemaOrigin + filmLink(lang) },
    ...collection(lang).map((f) => ({
      url: cinemaOrigin + filmLink(lang, f.id),
    })),
  ]);
}
