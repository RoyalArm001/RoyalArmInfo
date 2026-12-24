"use client";

import { useEffect, useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { AGE_RATINGS } from "../../../lib/kino/collections";
import type { MediaCard } from "../../../lib/kino/types";
import { useKino } from "../components/KinoProvider";
import MovieCard from "../components/MovieCard";

export default function SearchPage() {
  const { lang } = useKino();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "series" | "armenian" | "cartoons" | "anime">("all");
  const [age, setAge] = useState("");
  const [items, setItems] = useState<MediaCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("age")) setAge(sp.get("age") || "");
    if (sp.get("q")) setQ(sp.get("q") || "");
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: q.trim(), tab, limit: "40" });
        if (age) params.set("age", age);
        const res = await fetch(
          `/api/kino?${params}`,
          { signal: ctrl.signal },
        );
        const data = await res.json();
        if (!ctrl.signal.aborted) setItems(data.items || []);
      } catch {
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, tab, age]);

  return (
    <main className="kn-main" id="main-content">
      <div className="kn-page-head">
        <h1>{lang === "en" ? "Search Catalog" : lang === "ru" ? "Поиск по каталогу" : "Որոնում կատալոգում"}</h1>
        <div style={{ display: "flex", gap: 8, maxWidth: 640 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <SearchIcon
              size={17}
              style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--kn-muted)" }}
            />
            <input
              className="kn-input"
              style={{ paddingLeft: 40 }}
              placeholder={lang === "en" ? "Movie or series title…" : lang === "ru" ? "Название фильма или сериала…" : "Ֆիլմի կամ սերիալի անվանումը…"}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          </div>
        </div>
      </div>

      <div className="kn-genre-pills">
        {[
          ["all", lang === "en" ? "Movies" : lang === "ru" ? "Фильмы" : "Ֆիլմեր"],
          ["series", lang === "en" ? "Series" : lang === "ru" ? "Сериалы" : "Սերիալներ"],
          ["cartoons", lang === "en" ? "Cartoons" : lang === "ru" ? "Мультфильмы" : "Մուլտֆիլմեր"],
          ["anime", lang === "en" ? "Anime" : lang === "ru" ? "Аниме" : "Անիմե"],
          ["armenian", lang === "en" ? "Armenian" : lang === "ru" ? "Армянские" : "Հայկական"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`kn-pill ${tab === id ? "is-active" : ""}`}
            onClick={() => setTab(id as typeof tab)}
          >
            {label}
          </button>
        ))}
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

      {loading ? (
        <div className="kn-skeleton">{lang === "en" ? "Searching…" : lang === "ru" ? "Поиск…" : "Որոնվում է…"}</div>
      ) : items.length ? (
        <div className="kn-grid">
          {items.map((it) => (
            <MovieCard key={`${it.media_type}-${it.id}`} item={it} />
          ))}
        </div>
      ) : (
        <div className="kn-empty">{lang === "en" ? "No results found." : lang === "ru" ? "Ничего не найдено." : "Արդյունք չգտնվեց։"}</div>
      )}
    </main>
  );
}
