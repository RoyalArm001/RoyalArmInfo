"use client";

import { ChevronRight } from "lucide-react";
import type { MediaCard } from "../../../lib/kino/types";
import { useKino } from "./KinoProvider";
import MovieCard from "./MovieCard";

export default function MovieShelf({
  title,
  items,
  moreHref,
  top10 = false,
}: {
  title: string;
  items: MediaCard[];
  moreHref?: string;
  top10?: boolean;
}) {
  const { basePath, lang } = useKino();
  if (!items.length) return null;
  const moreLabel = lang === "en" ? "See all" : lang === "ru" ? "Все" : "Բոլորը";

  return (
    <section className="kn-shelf">
      <div className="kn-shelf-head">
        <h2 className="kn-shelf-title">{title}</h2>
        {moreHref && (
          <a href={`${basePath}${moreHref}`} className="kn-shelf-more">
            {moreLabel} <ChevronRight size={16} />
          </a>
        )}
      </div>
      <div className={`kn-carousel ${top10 ? "is-top10" : ""}`}>
        {items.map((item, idx) => (
          <MovieCard key={`${item.media_type}-${item.id}`} item={item} rank={top10 ? idx + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}
