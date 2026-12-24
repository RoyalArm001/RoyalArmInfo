import { KINO_COLLECTIONS } from "../../../lib/kino/collections";
import { queryMovies } from "../../../lib/kino/queries";
import { getKinoContext } from "../../../lib/kino/server-context";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const { basePath, defaultLang } = await getKinoContext();
  const { items } = queryMovies({ playableOnly: true, limit: 100 });
  const heading =
    defaultLang === "en"
      ? "Albums & Collections"
      : defaultLang === "ru"
        ? "Альбомы и подборки"
        : "Ալբոմներ և հավաքածուներ";
  const sub =
    defaultLang === "en"
      ? "Curated thematic playlists across cartoons, dramas, action, and age groups."
      : defaultLang === "ru"
        ? "Тематические подборки мультфильмов, драм и фильмов по возрасту."
        : "Թեմատիկ հավաքածուներ՝ մուլտֆիլմեր, դրամաներ, արկածներ և տարիքային խմբեր։";

  return (
    <main className="kn-main" id="main-content">
      <div className="kn-page-head">
        <h1>{heading}</h1>
        <p>{sub}</p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        {KINO_COLLECTIONS.map((col) => {
          const matches = items.filter(col.match);
          const cover = matches[0]?.poster_url || matches[0]?.backdrop_url;
          return (
            <a
              key={col.slug}
              href={`${basePath}/collections/${col.slug}`}
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                minHeight: 190,
                padding: 18,
                borderRadius: 16,
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.12)",
                background: cover
                  ? `linear-gradient(180deg, rgba(9,9,13,0.22) 0%, rgba(9,9,13,0.92) 92%), url(${cover}) center/cover`
                  : `linear-gradient(135deg, ${col.accent}44, #14141b)`,
                color: "#fff",
                textDecoration: "none",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 12,
                  left: 12,
                  padding: "3px 9px",
                  borderRadius: 999,
                  background: col.accent,
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                }}
              >
                {col.badge} · {matches.length}
              </span>
              <strong style={{ fontSize: 18, lineHeight: 1.25 }}>
                {col.title[defaultLang]}
              </strong>
              <span style={{ marginTop: 6, fontSize: 13, color: "rgba(255,255,255,0.78)" }}>
                {col.subtitle[defaultLang]}
              </span>
            </a>
          );
        })}
      </div>
    </main>
  );
}
