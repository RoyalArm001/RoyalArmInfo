"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Heart, Play, Share2, Star } from "lucide-react";
import { pickDescription, pickGenreName, pickTitle, type CommentRow, type MediaDetail } from "../../../lib/kino/types";
import { useKino } from "./KinoProvider";
import KinoPlayer from "./KinoPlayer";
import MovieShelf from "./MovieShelf";

export default function DetailClient({ detail }: { detail: MediaDetail }) {
  const { catalogOnly, basePath, lang, isFavorite, toggleFavorite, history, recordHistory, user, notify } = useKino();
  const [comments, setComments] = useState<CommentRow[]>(detail.comments);
  const [author, setAuthor] = useState(user?.display_name || "");
  const [commentBody, setCommentBody] = useState("");
  const [rating, setRating] = useState("9");
  const [submitting, setSubmitting] = useState(false);

  const saved = isFavorite(detail.slug);
  const title = pickTitle(detail, lang);
  const desc = pickDescription(detail, lang);

  const [resume, setResume] = useState<number | null>(null);
  const lastSave = useRef(0);
  useEffect(() => {
    const previous = history.find(item => item.slug === detail.slug);
    if (previous && resume === null) {
      setResume(previous.duration_sec - previous.progress_sec > 8 ? previous.progress_sec : 0);
    }
  }, [history, detail.slug, resume]);

  useEffect(() => {
    if (!catalogOnly) void fetch("/api/kino/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ media_type: detail.media_type, media_id: detail.id }),
    }).catch(() => {});
  }, [detail.id, detail.media_type]);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim() || (!user && !author.trim())) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/kino/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media_type: detail.media_type,
          media_id: detail.id,
          author_name: author.trim(),
          body: commentBody.trim(),
          rating: Number(rating),
        }),
      });
      const data = await res.json();
      if (res.ok && data.comment) {
        setComments((prev) => [data.comment, ...prev]);
        setCommentBody("");
        notify(lang === "en" ? "Comment added" : lang === "ru" ? "Комментарий добавлен" : "Մեկնաբանությունը ավելացվեց");
      } else {
        notify(data.error || "Error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        notify(lang === "en" ? "Link copied" : lang === "ru" ? "Ссылка скопирована" : "Հղումը պատճենվեց");
      }
    } catch {}
  }

  const L =
    lang === "en"
      ? {
          back: "Back",
          watch: "Watch now",
          fav: "Favorites",
          share: "Share",
          director: "Director",
          country: "Country",
          actors: "Cast",
          comments: "Comments",
          yourName: "Your name",
          commentPlaceholder: "Share your thoughts…",
          send: "Post comment",
          similar: "Similar titles",
          episodes: "Episodes",
          min: "min",
        }
      : lang === "ru"
        ? {
            back: "Назад",
            watch: "Смотреть сейчас",
            fav: "В избранное",
            share: "Поделиться",
            director: "Режиссёр",
            country: "Страна",
            actors: "Актёры",
            comments: "Комментарии",
            yourName: "Ваше имя",
            commentPlaceholder: "Оставьте отзыв…",
            send: "Отправить",
            similar: "Похожие фильмы",
            episodes: "Серии",
            min: "мин",
          }
        : {
            back: "Հետ",
            watch: "Դիտել հիմա",
            fav: "Ընտրյալներ",
            share: "Կիսվել",
            director: "Ռեժիսոր",
            country: "Երկիր",
            actors: "Դերասաններ",
            comments: "Մեկնաբանություններ",
            yourName: "Ձեր անունը",
            commentPlaceholder: "Գրեք Ձեր կարծիքը…",
            send: "Ուղարկել",
            similar: "Նմանատիպ ֆիլմեր",
            episodes: "Սերիաներ",
            min: "րոպե",
          };

  return (
    <main id="main-content">
      <section className="kn-detail-hero">
        {(detail.backdrop_url || detail.poster_url) && (
          <img src={detail.backdrop_url || detail.poster_url!} alt="" className="kn-detail-backdrop" />
        )}
        <div className="kn-detail-scrim" />
        <div className="kn-detail-inner">
          <div className="kn-detail-poster">
            {detail.poster_url ? (
              <img src={detail.poster_url} alt={title} />
            ) : (
              <div className="kn-poster-fallback">{title}</div>
            )}
          </div>

          <div className="kn-detail-info">
            <a href={basePath || "/"} className="kn-pill" style={{ width: "fit-content" }}>
              <ArrowLeft size={14} /> {L.back}
            </a>
            <h1>{title}</h1>
            {detail.original_title && detail.original_title !== title && (
              <div className="kn-orig-title">{detail.original_title}</div>
            )}

            <div className="kn-meta-row">
              {detail.rating != null && (
                <span className="kn-badge-rating">
                  <Star size={14} fill="currentColor" /> {detail.rating.toFixed(1)}
                </span>
              )}
              {detail.imdb_rating != null && <span className="kn-badge">IMDb {detail.imdb_rating.toFixed(1)}</span>}
              {detail.tmdb_rating != null && <span className="kn-badge">TMDB {detail.tmdb_rating.toFixed(1)}</span>}
              {detail.release_year && <span className="kn-badge">{detail.release_year}</span>}
              {detail.duration_min && <span className="kn-badge">{detail.duration_min} {L.min}</span>}
              {detail.age_rating && <span className="kn-badge">{detail.age_rating}</span>}
              {detail.best_quality && <span className="kn-badge kn-badge-red">{detail.best_quality}</span>}
              {detail.languages.map((lc) => (
                <span key={lc} className="kn-badge">
                  {lc.toUpperCase()}
                </span>
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {detail.genres.map((g) => (
                <a key={g.slug} href={`${basePath}/genre/${g.slug}`} className="kn-pill">
                  {pickGenreName(g, lang)}
                </a>
              ))}
            </div>

            {desc && <p style={{ margin: 0, lineHeight: 1.65, color: "#dce0eb" }}>{desc}</p>}

            <div style={{ display: "grid", gap: 4, fontSize: 13.5, color: "var(--kn-muted)" }}>
              {detail.director && (
                <div>
                  <strong style={{ color: "#fff" }}>{L.director}:</strong> {detail.director}
                </div>
              )}
              {detail.country && (
                <div>
                  <strong style={{ color: "#fff" }}>{L.country}:</strong> {detail.country}
                </div>
              )}
              {detail.actors.length > 0 && (
                <div>
                  <strong style={{ color: "#fff" }}>{L.actors}:</strong> {detail.actors.map((a) => a.name).join(", ")}
                </div>
              )}
            </div>

            <div className="kn-actions">
              {detail.sources.length > 0 && (
                <a href="#player" className="kn-btn kn-btn-primary">
                  <Play size={16} fill="currentColor" /> {L.watch}
                </a>
              )}
              <button type="button" className="kn-btn kn-btn-secondary" onClick={() => toggleFavorite(detail)}>
                {saved ? <Check size={16} /> : <Heart size={16} />} {L.fav}
              </button>
              <button type="button" className="kn-btn kn-btn-secondary" onClick={share}>
                <Share2 size={16} /> {L.share}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="kn-detail-body">
        {detail.provider_name === "blender-open" && <small>
          © <a href={"https://studio.blender.org/projects/"+encodeURIComponent(detail.external_id || "")+"/"} target="_blank" rel="noopener noreferrer">Blender Studio</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>
        </small>}
        {detail.provider_name === "tvmaze" && <small><a href={"https://www.tvmaze.com/shows/"+detail.external_id?.replace("tvmaze-","")}>TVmaze</a> · CC BY-SA</small>}
        {detail.provider_name === "armenian-wiki" && <small><a href={"https://hy.wikipedia.org/?curid="+detail.external_id?.replace("wk-hy-","")}>Վիքիպեդիա</a> · CC BY-SA</small>}
        {detail.media_type === "movie" && <KinoPlayer
          mediaType={detail.media_type}
          mediaId={detail.id}
          title={title}
          sources={detail.sources}
          trailerUrl={detail.trailer_url}
          initialTimeSec={resume ?? 0}
          onProgress={(sec, dur) => {
            if (Date.now() - lastSave.current < 5000 || !Number.isFinite(dur)) return;
            lastSave.current = Date.now();
            if (resume === null) setResume(0);
            recordHistory(detail, sec, dur);
          }}
        />}

        {detail.media_type === "series" && detail.episodes && detail.episodes.length > 0 && (
          <section className="kn-panel-card">
            <h2 style={{ margin: 0, fontSize: 20 }}>{L.episodes}</h2>
            <div style={{ display: "grid", gap: 8 }}>
              {detail.episodes.map((ep) => (
                <a
                  key={ep.id}
                  href={`${basePath}/series/${detail.slug}/season/${ep.season_number}/episode/${ep.episode_number}`}
                  className="kn-pill"
                  style={{ borderRadius: 12, justifyContent: "space-between", padding: "12px 14px" }}
                >
                  <span>
                    S{ep.season_number}E{ep.episode_number} — {ep.title}
                  </span>
                  <Play size={14} />
                </a>
              ))}
            </div>
          </section>
        )}

        {!catalogOnly && <section className="kn-panel-card">
          <h2 style={{ margin: 0, fontSize: 20 }}>
            {L.comments} ({comments.length})
          </h2>
          <form onSubmit={submitComment} style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
              {!user && (
                <input
                  className="kn-input"
                  placeholder={L.yourName}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                />
              )}
              <select className="kn-select" style={{ width: 92 }} value={rating} onChange={(e) => setRating(e.target.value)}>
                {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    ★ {n}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="kn-textarea"
              rows={3}
              placeholder={L.commentPlaceholder}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              required
            />
            <button type="submit" disabled={submitting} className="kn-btn kn-btn-primary" style={{ width: "fit-content" }}>
              {L.send}
            </button>
          </form>

          <div style={{ display: "grid", gap: 10 }}>
            {comments.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "var(--kn-surface-2)",
                  border: "1px solid var(--kn-border)",
                  display: "grid",
                  gap: 4,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <strong>{c.author_name}</strong>
                  {c.rating && <span style={{ color: "var(--kn-gold)", fontWeight: 700 }}>★ {c.rating}/10</span>}
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: "#dce0eb" }}>{c.body}</p>
              </div>
            ))}
          </div>
        </section>}
      </div>

      {detail.similar.length > 0 && <MovieShelf title={L.similar} items={detail.similar} />}
    </main>
  );
}
