"use client";

import { AGE_RATINGS, KINO_COLLECTIONS } from "../../../lib/kino/collections";
import { pickGenreName, type HomeCatalog, type MediaCard } from "../../../lib/kino/types";
import HeroSlider from "./HeroSlider";
import { useKino } from "./KinoProvider";
import MovieShelf from "./MovieShelf";

export default function HomeClient({ catalog }: { catalog: HomeCatalog }) {
  const { basePath, lang, history } = useKino();

  const L =
    lang === "en"
      ? {
          cont: "Continue Watching",
          latest: "Newly Added",
          most: "Most Viewed",
          top10: "Today’s TOP 10",
          hyDub: "Armenian Audio",
          armenian: "Armenian Cinema Archive",
          russian: "Russian Audio",
          series: "TV Series",
          cartoons: "Cartoons & Animation",
          dramas: "Dramas",
          albums: "Albums & Collections",
          anime: "Anime",
          topRated: "Top Rated",
          recommended: "Recommended For You",
        }
      : lang === "ru"
        ? {
            cont: "Продолжить просмотр",
            latest: "Новые добавления",
            most: "Самые просматриваемые",
            top10: "TOP 10 сегодня",
            hyDub: "На армянском",
            armenian: "Армянское кино",
            russian: "На русском",
            series: "Сериалы",
            cartoons: "Мультфильмы",
            dramas: "Драмы",
            albums: "Альбомы и подборки",
            anime: "Аниме",
            topRated: "Высокий рейтинг",
            recommended: "Рекомендуем",
          }
        : {
            cont: "Շարունակել դիտումը",
            latest: "Նոր ավելացված ֆիլմեր",
            most: "Ամենադիտված ֆիլմեր",
            top10: "Այսօրվա TOP 10",
            hyDub: "Հայերեն թարգմանությամբ",
            armenian: "Հայկական ֆիլմեր",
            russian: "Ռուսերեն ֆիլմեր",
            series: "Սերիալներ",
            cartoons: "Մուլտֆիլմեր",
            dramas: "Դրամաներ",
            albums: "Ալբոմներ և հավաքածուներ",
            anime: "Անիմե",
            topRated: "Բարձր վարկանիշ ունեցող",
            recommended: "Առաջարկվող ֆիլմեր",
          };

  const continueItems: MediaCard[] = history.slice(0, 12).map((h) => ({
    id: typeof h.id === "number" ? h.id : 0,
    media_type: h.media_type,
    slug: h.slug,
    title_hy: h.title_hy,
    title_en: h.title_en,
    title_ru: h.title_ru ?? null,
    original_title: null,
    description_hy: "",
    description_en: "",
    poster_url: h.poster_url,
    backdrop_url: h.poster_url,
    release_year: h.release_year,
    country: null,
    duration_min: null,
    age_rating: null,
    imdb_rating: null,
    tmdb_rating: null,
    rating: h.rating,
    category: h.media_type === "series" ? "series" : "movie",
    languages: ["hy"],
    best_quality: "HD",
    views: 0,
    is_featured: false,
    is_playable: true,
    genres: [],
    created_at: h.updated_at,
  }));

  return (
    <>
      <HeroSlider items={catalog.hero} />
      <main className="kn-main" id="main-content">
        <div className="kn-genre-pills" role="navigation" aria-label="Genres">
          <a href={`${basePath}/cartoons`} className="kn-pill">{L.cartoons}</a>
          <a href={`${basePath}/genre/drama`} className="kn-pill">{L.dramas}</a>
          <a href={`${basePath}/collections`} className="kn-pill">{L.albums}</a>
          {AGE_RATINGS.slice(0, 4).map((r) => (
            <a key={r} href={`${basePath}/search?age=${encodeURIComponent(r)}`} className="kn-pill">
              {r}
            </a>
          ))}
          {catalog.genres.slice(0, 10).map((g) => (
            <a key={g.slug} href={`${basePath}/genre/${g.slug}`} className="kn-pill">
              {pickGenreName(g, lang)}
            </a>
          ))}
        </div>

        <section style={{ margin: "18px 0 28px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={{ fontSize: 20, margin: 0 }}>{L.albums}</h2>
            <a href={`${basePath}/collections`} className="kn-pill">{lang === "en" ? "View all" : lang === "ru" ? "Все" : "Բոլորը"} →</a>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {KINO_COLLECTIONS.map((col) => (
              <a
                key={col.slug}
                href={`${basePath}/collections/${col.slug}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: `linear-gradient(135deg, ${col.accent}24, rgba(20,20,27,0.92))`,
                  color: "#fff",
                  textDecoration: "none",
                }}
              >
                <span style={{ fontSize: 10.5, fontWeight: 800, color: col.accent, letterSpacing: "0.08em" }}>
                  {col.badge}
                </span>
                <strong style={{ fontSize: 15, lineHeight: 1.3 }}>{col.title[lang]}</strong>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.72)" }}>{col.subtitle[lang]}</span>
              </a>
            ))}
          </div>
        </section>

        {continueItems.length > 0 && <MovieShelf title={L.cont} items={continueItems} moreHref="/history" />}
        <MovieShelf title={L.latest} items={catalog.latest} moreHref="/latest" />
        <MovieShelf title={L.top10} items={catalog.top10} moreHref="/top" top10 />
        <MovieShelf title={L.most} items={catalog.mostViewed} moreHref="/trending" />
        <MovieShelf title={L.hyDub} items={catalog.armenianDubbed} moreHref="/armenian" />
        <MovieShelf title={L.cartoons} items={catalog.cartoons} moreHref="/cartoons" />
        <MovieShelf title={L.anime} items={catalog.anime} moreHref="/anime" />
        <MovieShelf title={L.armenian} items={catalog.armenianCinema} moreHref="/armenian" />
        <MovieShelf title={L.russian} items={catalog.russianMovies} moreHref="/movies" />
        <MovieShelf title={L.series} items={catalog.series} moreHref="/series" />
        <MovieShelf title={L.topRated} items={catalog.topRated} moreHref="/top" />
        <MovieShelf title={L.recommended} items={catalog.recommended} moreHref="/movies" />
        {catalog.byGenre.map(({ genre, items }) => (
          <MovieShelf
            key={genre.slug}
            title={pickGenreName(genre, lang)}
            items={items}
            moreHref={`/genre/${genre.slug}`}
          />
        ))}
      </main>
    </>
  );
}
