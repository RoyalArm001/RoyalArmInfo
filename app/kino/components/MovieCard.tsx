"use client";

import { useState } from "react";
import { Heart, Star } from "lucide-react";
import { mediaHref, pickTitle, type MediaCard } from "../../../lib/kino/types";
import { useKino } from "./KinoProvider";

export default function MovieCard({ item, rank }: { item: MediaCard; rank?: number }) {
  const { basePath, lang, isFavorite, toggleFavorite } = useKino();
  const [broken, setBroken] = useState(false);
  const title = pickTitle(item, lang);
  const saved = isFavorite(item.slug);
  const href = mediaHref(item, basePath);

  const cardInner = (
    <article className="kn-card">
      <div className="kn-poster-wrap">
        <a href={href} aria-label={title}>
          {item.poster_url && !broken ? (
            <img src={item.poster_url} alt={title} loading="lazy" onError={() => setBroken(true)} />
          ) : (
            <div className="kn-poster-fallback">{title}</div>
          )}
        </a>
        <div className="kn-card-badges">
          {item.rating != null ? (
            <span className="kn-chip-rate">
              <Star size={10} fill="currentColor" /> {item.rating.toFixed(1)}
            </span>
          ) : (
            <span />
          )}
          {item.is_playable && item.best_quality && <span className="kn-chip-qual">{item.best_quality}</span>}
        </div>
        <button
          type="button"
          className={`kn-card-fav ${saved ? "is-saved" : ""}`}
          aria-label={saved ? "Remove favorite" : "Add favorite"}
          aria-pressed={saved}
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(item);
          }}
        >
          <Heart size={14} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <a href={href} className="kn-card-title">
        {title}
      </a>
      <span className="kn-card-sub">
        {[
          item.release_year,
          item.age_rating,
          item.media_type === "series"
            ? lang === "en"
              ? "Series"
              : lang === "ru"
                ? "Сериал"
                : "Սերիալ"
            : item.is_playable
              ? item.languages[0]?.toUpperCase()
              : lang === "en"
                ? "Catalog"
                : lang === "ru"
                  ? "Каталог"
                  : "Արխիվ",
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </article>
  );

  if (rank != null) {
    return (
      <div className="kn-card-top10">
        <span className="kn-rank">{rank}</span>
        {cardInner}
      </div>
    );
  }
  return cardInner;
}
