"use client";

import { useEffect, useRef, useState } from "react";
import { Clapperboard } from "lucide-react";
import { AGE_RATINGS } from "../../../lib/kino/collections";
import { pickGenreName, type GenreRow, type MediaCard } from "../../../lib/kino/types";
import { useKino } from "./KinoProvider";
import MovieCard from "./MovieCard";

export default function CatalogGridClient({
  title,
  subtitle,
  items,
  genres,
  activeGenre,
  feed,
}: {
  title: string;
  subtitle?: string;
  items: MediaCard[];
  genres?: GenreRow[];
  activeGenre?: string;
  feed?: {tab:string; sort:string; total:number};
}) {
  const { basePath, lang } = useKino();
  const [sort, setSort] = useState<"default" | "rating" | "year" | "views">("default");
  const [age, setAge] = useState<string>("");

  const [more,setMore] = useState<MediaCard[]>([]);
  const [loading,setLoading] = useState(false);
  const [failed,setFailed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const offset = items.length + more.length;
  async function loadNext() {
    if (!feed || loading || offset >= feed.total) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({tab:feed.tab,sort:feed.sort,limit:"24",offset:String(offset)});
      const res = await fetch("/api/kino?" + params);
      const data = await res.json();
      if (!res.ok || !data.items?.length) throw Error();
      setMore(prev => [...prev,...data.items]);
      setFailed(false);
    } catch { setFailed(true); } finally { setLoading(false); }
  }
  useEffect(()=>{
    if (!trigger.current || failed || loading || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) void loadNext();
    },{rootMargin:"240px"});
    observer.observe(trigger.current);
    return () => observer.disconnect();
  },[offset,loading,failed]);
  const sorted = [...items,...more]
    .filter((a) => !age || a.age_rating === age)
    .sort((a, b) => {
    if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sort === "year") return (b.release_year || 0) - (a.release_year || 0);
    if (sort === "views") return (b.views || 0) - (a.views || 0);
    return 0;
  });

  return (
    <main className="kn-main" id="main-content">
      <div className="kn-page-head">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <select
            aria-label="Sort"
            className="kn-select"
            style={{ width: "auto", minWidth: 160 }}
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
          >
            <option value="default">{lang === "en" ? "Default" : lang === "ru" ? "По умолчанию" : "Ըստ լռելյայնի"}</option>
            <option value="rating">{lang === "en" ? "Top Rated" : lang === "ru" ? "По рейтингу" : "Ըստ վարկանիշի"}</option>
            <option value="year">{lang === "en" ? "Newest Year" : lang === "ru" ? "По году" : "Ըստ տարեթվի"}</option>
            <option value="views">{lang === "en" ? "Most Viewed" : lang === "ru" ? "По просмотрам" : "Ամենադիտված"}</option>
          </select>
        </div>
      </div>

      <div className="kn-genre-pills" role="group" aria-label="Age rating filter">
        <button
          type="button"
          className={`kn-pill ${age === "" ? "is-active" : ""}`}
          onClick={() => setAge("")}
        >
          {lang === "en" ? "All ages" : lang === "ru" ? "Все возрасты" : "Բոլոր տարիքները"}
        </button>
        {AGE_RATINGS.map((rating) => (
          <button
            key={rating}
            type="button"
            className={`kn-pill ${age === rating ? "is-active" : ""}`}
            onClick={() => setAge((prev) => (prev === rating ? "" : rating))}
          >
            {rating}
          </button>
        ))}
      </div>

      {genres && genres.length > 0 && (
        <div className="kn-genre-pills">
          {genres.slice(0, 16).map((g) => (
            <a
              key={g.slug}
              href={`${basePath}/genre/${g.slug}`}
              className={`kn-pill ${activeGenre === g.slug ? "is-active" : ""}`}
            >
              {pickGenreName(g, lang)} ({g.count || 0})
            </a>
          ))}
        </div>
      )}

      {sorted.length > 0 ? (
        <div className="kn-grid">
          {sorted.map((it) => (
            <MovieCard key={`${it.media_type}-${it.id}`} item={it} />
          ))}
        </div>
      ) : (
        <div className="kn-empty">
          <Clapperboard size={36} />
          <span>{lang === "en" ? "No titles found in this section yet." : lang === "ru" ? "В этом разделе пока нет фильмов." : "Այս բաժնում դեռ ֆիլմեր չկան։"}</span>
        </div>
      )}
      {feed && offset < feed.total && <button ref={trigger} className="kn-pill" disabled={loading} onClick={loadNext}>
        {loading ? "…" : lang === "hy" ? "Ցույց տալ ավելին" : "Load more"}
      </button>}
    </main>
  );
}
