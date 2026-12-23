"use client";

import { useEffect, useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import type { MediaCard } from "../../../lib/kino/types";
import { useKino } from "../components/KinoProvider";
import MovieCard from "../components/MovieCard";

export default function SearchPage() {
  const { lang } = useKino();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "series" | "armenian" | "cartoons" | "anime">("all");
  const [items, setItems] = useState<MediaCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/kino?${new URLSearchParams({ q: q.trim(), tab, limit: "40" })}`,
          { signal: ctrl.signal },
        );
        const data = await res.json();
        if (!ctrl.signal.aborted) setItems(data.items || []);
      } catch {
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, tab]);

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
