"use client";

import { AGE_RATINGS, KINO_COLLECTIONS } from "../../../lib/kino/collections";
import { pickGenreName, type HomeCatalog, type MediaCard } from "../../../lib/kino/types";
import HeroSlider from "./HeroSlider";
import { useKino } from "./KinoProvider";
import MovieShelf from "./MovieShelf";

export default function HomeClient({ catalog }: { catalog: HomeCatalog }) {
  const { basePath, lang, history, favorites } = useKino();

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
          popularHy: "Popular in Armenia",
          kids: "Children’s Collection",
          docs: "Documentaries",
          kdrama: "Korean Dramas",
          favs: "Favorites",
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
            popularHy: "Популярное в Армении",
            kids: "Детская коллекция",
            docs: "Документальные",
            kdrama: "Корейские дорамы",
            favs: "Избранное",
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
            popularHy: "Հայաստանում հայտնի",
            kids: "Մանկական հավաքածու",
            docs: "Վավերագրական",
            kdrama: "Կորեական դրամաներ",
            favs: "Ընտրյալներ",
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

  const favoriteItems: MediaCard[] = favorites.slice(0, 12).map((f) => ({
    id: typeof f.id === "number" ? f.id : 0,
    media_type: f.media_type,
    slug: f.slug,
    title_hy: f.title_hy,
    title_en: f.title_en,
    title_ru: f.title_ru ?? null,
    original_title: null,
    description_hy: "",
    description_en: "",
    poster_url: f.poster_url,
    backdrop_url: f.poster_url,
    release_year: f.release_year,
    country: null,
    duration_min: null,
    age_rating: null,
    imdb_rating: null,
    tmdb_rating: null,
    rating: f.rating,
    category: f.media_type === "series" ? "series" : "movie",
    languages: ["hy"],
    best_quality: "HD",
    views: 0,
    is_featured: false,
    is_playable: true,
    genres: [],
    created_at: "",
  }));

  const pool = [...catalog.latest, ...catalog.topRated, ...catalog.cartoons, ...catalog.series, ...catalog.armenianCinema];
  const dedupe = (arr: MediaCard[]) => {
    const s = new Set<string>();
    return arr.filter((x) => (s.has(x.slug) ? false : (s.add(x.slug), true)));
  };
  const kidsItems = dedupe(
    pool.filter((x) => x.category === "cartoon" || ["G", "PG", "0+", "6+"].includes(String(x.age_rating || "")) || x.genres?.some((g) => ["animation", "family"].includes(g.slug))),
  ).slice(0, 12);
  const docItems = dedupe(
    pool.filter((x) => x.category === "documentary" || x.genres?.some((g) => g.slug === "documentary")),
  ).slice(0, 12);
  const kdramaItems = dedupe(
    pool.filter((x) => /korea|կորեա|коре/i.test(String(x.country || "")) || x.genres?.some((g) => g.slug === "drama")),
  ).slice(0, 12);
  const popularHy = dedupe([...catalog.armenianDubbed, ...catalog.armenianCinema, ...catalog.top10]).slice(0, 12);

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
        {favoriteItems.length > 0 && <MovieShelf title={L.favs} items={favoriteItems} moreHref="/favorites" />}
        <MovieShelf title={L.latest} items={catalog.latest} moreHref="/latest" />
        <MovieShelf title={L.top10} items={catalog.top10} moreHref="/top" top10 />
        {popularHy.length > 0 && <MovieShelf title={L.popularHy} items={popularHy} moreHref="/trending" />}
        <MovieShelf title={L.most} items={catalog.mostViewed} moreHref="/trending" />
        <MovieShelf title={L.hyDub} items={catalog.armenianDubbed} moreHref="/armenian" />
        <MovieShelf title={L.cartoons} items={catalog.cartoons} moreHref="/cartoons" />
        {kidsItems.length > 0 && <MovieShelf title={L.kids} items={kidsItems} moreHref="/search?age=6%2B" />}
        <MovieShelf title={L.anime} items={catalog.anime} moreHref="/anime" />
        {docItems.length > 0 && <MovieShelf title={L.docs} items={docItems} moreHref="/genre/documentary" />}
        {kdramaItems.length > 0 && <MovieShelf title={L.kdrama} items={kdramaItems} moreHref="/genre/drama" />}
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
