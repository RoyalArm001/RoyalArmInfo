"use client";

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
          {catalog.genres.slice(0, 14).map((g) => (
            <a key={g.slug} href={`${basePath}/genre/${g.slug}`} className="kn-pill">
              {pickGenreName(g, lang)}
            </a>
          ))}
        </div>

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
