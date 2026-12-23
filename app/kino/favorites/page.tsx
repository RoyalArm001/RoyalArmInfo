"use client";

import { Heart } from "lucide-react";
import type { MediaCard } from "../../../lib/kino/types";
import { useKino } from "../components/KinoProvider";
import MovieCard from "../components/MovieCard";

export default function FavoritesPage() {
  const { favorites, lang } = useKino();
  const cards: MediaCard[] = favorites.map((f) => ({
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

  return (
    <main className="kn-main" id="main-content">
      <div className="kn-page-head">
        <h1>{lang === "en" ? "Favorites" : lang === "ru" ? "Избранное" : "Ընտրյալներ"}</h1>
        <p>{cards.length} {lang === "en" ? "saved titles" : lang === "ru" ? "сохранено" : "պահպանված ֆիլմ"}</p>
      </div>
      {cards.length ? (
        <div className="kn-grid">
          {cards.map((c) => (
            <MovieCard key={c.slug} item={c} />
          ))}
        </div>
      ) : (
        <div className="kn-empty">
          <Heart size={36} />
          <span>{lang === "en" ? "Tap the heart on any movie to save it here." : lang === "ru" ? "Нажмите на сердечко, чтобы добавить фильм." : "Սեղմեք սրտիկը ցանկացած ֆիլմի վրա՝ այստեղ պահելու համար։"}</span>
        </div>
      )}
    </main>
  );
}
