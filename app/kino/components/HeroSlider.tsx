"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Info, Play, Plus, Star } from "lucide-react";
import { mediaHref, pickDescription, pickGenreName, pickTitle, type MediaCard } from "../../../lib/kino/types";
import { useKino } from "./KinoProvider";

export default function HeroSlider({ items }: { items: MediaCard[] }) {
  const { basePath, lang, isFavorite, toggleFavorite } = useKino();
  const startX = useRef(0);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (items.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 7500);
    return () => clearInterval(t);
  }, [items.length]);

  if (!items.length) return null;
  const active = items[idx % items.length];
  const saved = isFavorite(active.slug);
  const href = mediaHref(active, basePath);
  const L =
    lang === "en"
      ? { pick: "Featured", watch: "Watch now", list: "My list", info: "Details", min: "min" }
      : lang === "ru"
        ? { pick: "Рекомендуем", watch: "Смотреть", list: "В список", info: "Подробнее", min: "мин" }
        : { pick: "Ընտրված", watch: "Դիտել հիմա", list: "Ցանկ", info: "Մանրամասն", min: "ր" };

  return (
    <section className="kn-hero" onTouchStart={e=>{startX.current=e.touches[0].clientX;}} onTouchEnd={e=>{
      const dx=e.changedTouches[0].clientX-startX.current;
      if (Math.abs(dx)>55) setIdx(i=>(i+items.length+(dx<0 ? 1 : -1))%items.length);
    }}>
      {(active.backdrop_url || active.poster_url) && (
        <img
          key={active.slug}
          src={active.backdrop_url || active.poster_url!}
          alt={pickTitle(active, lang)}
          className="kn-hero-bg"
          fetchPriority="high"
        />
      )}
      <div className="kn-hero-scrim" />
      <div className="kn-hero-content">
        <span className="kn-kicker">{L.pick}</span>
        <h1 className="kn-hero-title">{pickTitle(active, lang)}</h1>
        <div className="kn-meta-row">
          {active.rating != null && (
            <span className="kn-badge-rating">
              <Star size={14} fill="currentColor" /> {active.rating.toFixed(1)}
            </span>
          )}
          {active.release_year && <span>{active.release_year}</span>}
          {active.duration_min && <span>{active.duration_min} {L.min}</span>}
          {active.best_quality && <span className="kn-badge kn-badge-red">{active.best_quality}</span>}
          {active.age_rating && <span className="kn-badge">{active.age_rating}</span>}
          {active.genres.slice(0, 2).map((g) => (
            <span key={g.slug} className="kn-badge">
              {pickGenreName(g, lang)}
            </span>
          ))}
        </div>
        <p className="kn-hero-desc">{pickDescription(active, lang)}</p>
        <div className="kn-actions">
          <a href={`${href}#player`} className="kn-btn kn-btn-primary">
            <Play size={17} fill="currentColor" /> {L.watch}
          </a>
          <button type="button" className="kn-btn kn-btn-secondary" onClick={() => toggleFavorite(active)}>
            {saved ? <Check size={17} /> : <Plus size={17} />} {L.list}
          </button>
          <a href={href} aria-label={L.info} className="kn-btn kn-btn-secondary">
            <Info size={16} /> {L.info}
          </a>
        </div>
      </div>

      {items.length > 1 && (
        <div className="kn-hero-dots" role="tablist" aria-label="Featured slides">
          {items.map((it, i) => (
            <button
              key={it.slug}
              type="button"
              className={`kn-hero-dot ${i === idx ? "is-active" : ""}`}
              aria-label={pickTitle(it, lang)}
              aria-selected={i === idx}
              onClick={() => setIdx(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
