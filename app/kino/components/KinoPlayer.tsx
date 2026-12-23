"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Maximize, PictureInPicture2 } from "lucide-react";
import type { Lang, MediaType, VideoSourceRow } from "../../../lib/kino/types";
import YouTubeFrame from "./YouTubeFrame";
import { useKino } from "./KinoProvider";

const LANG_LABEL: Record<Lang, string> = {
  hy: "Հայերեն",
  ru: "Русский",
  en: "English",
};

export default function KinoPlayer({
  mediaType,
  mediaId,
  title,
  sources,
  trailerUrl,
  onProgress,
  initialTimeSec = 0,
}: {
  mediaType: MediaType;
  mediaId: number;
  title: string;
  sources: VideoSourceRow[];
  trailerUrl?: string | null;
  onProgress?: (sec: number, dur: number) => void;
  initialTimeSec?: number;
}) {
  const { catalogOnly, lang, notify } = useKino();
  const activeSources = useMemo(
    () => sources.filter((s) => s.status === "active"),
    [sources],
  );
  const availLangs = useMemo(
    () => [...new Set(activeSources.map((s) => s.language))],
    [activeSources],
  );
  const [selectedLang, setSelectedLang] = useState<string>("all");
  const filtered = useMemo(
    () => (selectedLang === "all" ? activeSources : activeSources.filter((s) => s.language === selectedLang)),
    [activeSources, selectedLang],
  );
  const [srcIdx, setSrcIdx] = useState(0);
  const [showTrailer, setShowTrailer] = useState(false);
  const [reported, setReported] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hlsError, setHlsError] = useState(false);
  const [levels, setLevels] = useState<number[]>([]);
  const hlsRef = useRef<import("hls.js").default | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const current = showTrailer
    ? trailerUrl
      ? { id: 0, label: "Trailer", source_type: "embed" as const, url: trailerUrl, language: "en" as Lang, quality: "HD" }
      : null
    : filtered[srcIdx] || activeSources[0] || null;

  useEffect(() => {
    setHlsError(false);
    setLevels([]);
    setReported(false);
    const v = videoRef.current;
    if (!v || !current || current.source_type === "embed") return;

    if (current.source_type === "hls" && v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = current.url;
      return;
    }
    let cancelled = false;
    let hlsInstance: { destroy: () => void } | null = null;
    if (current.source_type === "hls" && !v.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (!Hls.isSupported() || !videoRef.current) {
            setHlsError(true);
            return;
          }
          const hls = new Hls({ enableWorker: true });
          hlsRef.current = hls;
          hls.on(Hls.Events.MANIFEST_PARSED, () => setLevels(hls.levels.map(level => level.height)));
          hls.loadSource(current.url);
          hls.attachMedia(videoRef.current);
          hls.on(Hls.Events.ERROR, (_e, data) => {
            if (data.fatal) setHlsError(true);
          });
          hlsInstance = hls;
        })
        .catch(() => setHlsError(true));
    }
    return () => { cancelled = true; hlsRef.current = null; hlsInstance?.destroy(); };
  }, [current?.url, current?.source_type]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    if (hlsError && !showTrailer && srcIdx + 1 < filtered.length) {
      setSrcIdx(srcIdx + 1);
      setHlsError(false);
    }
  }, [hlsError, showTrailer, srcIdx, filtered.length]);

  async function reportBroken() {
    if (!current || current.id === 0) return;
    const response = await fetch("/api/kino/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_id: mediaType === "series" ? null : current.id,
        media_type: mediaType,
        media_id: mediaId,
        url: current.url,
        reason: "User reported broken stream",
      }),
    }).catch(() => null);
    if (!response?.ok) return notify(lang === "hy" ? "Չհաջողվեց ուղարկել" : "Could not submit report");
    setReported(true);
    notify(
      lang === "en"
        ? "Report sent. Thank you!"
        : lang === "ru"
          ? "Сообщение отправлено. Спасибо!"
          : "Հաղորդումն ուղարկված է։ Շնորհակալություն։",
    );
  }

  function nextSource() {
    if (srcIdx + 1 < filtered.length) {
      setSrcIdx(srcIdx + 1);
      setHlsError(false);
    }
  }

  if (!current) {
    return (
      <div className="kn-panel-card" id="player">
        <p style={{ margin: 0, color: "var(--kn-muted)" }}>
          {lang === "en"
            ? "No active video source is currently linked to this title. Add an authorized player URL in Admin Panel."
            : lang === "ru"
              ? "Для этого тайтла пока нет активного видеоисточника. Добавьте разрешённый плеер в админ-панели."
              : "Այս ֆիլմի համար ներկայումս ակտիվ տեսանյութի աղբյուր կցված չէ։ Կարող եք ավելացնել ադմին վահանակում։"}
        </p>
      </div>
    );
  }

  const subtitles: { label: string; lang: string; src: string }[] = (() => {
    if (!("subtitles_json" in current) || !current.subtitles_json) return [];
    try {
      return JSON.parse(current.subtitles_json);
    } catch {
      return [];
    }
  })();

  return (
    <div className="kn-player-shell" id="player">
      <div className="kn-player-bar">
        <div className="kn-player-tabs">
          {filtered.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`kn-src-btn ${!showTrailer && i === srcIdx ? "is-active" : ""}`}
              onClick={() => {
                setShowTrailer(false);
                setSrcIdx(i);
                setHlsError(false);
              }}
            >
              {lang === "hy" ? "Աղբյուր" : "Player"} {i + 1} · {s.quality === "Auto" ? s.language.toUpperCase() : s.quality}
            </button>
          ))}
          {trailerUrl && (
            <button
              type="button"
              className={`kn-src-btn ${showTrailer ? "is-active" : ""}`}
              onClick={() => setShowTrailer(true)}
            >
              {lang === "en" ? "Trailer" : lang === "ru" ? "Трейлер" : "Թրեյլեր"}
            </button>
          )}
        </div>

        <div className="kn-player-tabs">
          {availLangs.length > 1 && (
            <>
              <button
                type="button"
                className={`kn-src-btn ${selectedLang === "all" ? "is-active" : ""}`}
                onClick={() => {
                  setSelectedLang("all");
                  setSrcIdx(0);
                }}
              >
                {lang === "en" ? "All" : lang === "ru" ? "Все" : "Բոլորը"}
              </button>
              {availLangs.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`kn-src-btn ${selectedLang === code ? "is-active" : ""}`}
                  onClick={() => {
                    setSelectedLang(code);
                    setSrcIdx(0);
                  }}
                >
                  {LANG_LABEL[code]}
                </button>
              ))}
            </>
          )}

          {current.source_type !== "embed" && (
            <>
              {levels.length > 1 && <select aria-label="Quality" className="kn-src-btn" defaultValue="-1" onChange={e => {
                if (hlsRef.current) hlsRef.current.currentLevel = Number(e.target.value);
              }}>
                <option value="-1">Auto</option>
                {levels.map((height, index) => <option value={index} key={index}>{height}p</option>)}
              </select>}
              <select
                aria-label="Playback speed"
                className="kn-src-btn"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
              >
                {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                  <option key={r} value={r}>
                    {r}x
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="kn-src-btn"
                aria-label="Picture in Picture"
                onClick={() => {
                  const v = videoRef.current as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> }) | null;
                  if (v?.requestPictureInPicture) void v.requestPictureInPicture().catch(() => {});
                }}
              >
                <PictureInPicture2 size={14} />
              </button>
              <button
                type="button"
                className="kn-src-btn"
                aria-label="Fullscreen"
                onClick={() => {
                  const v = videoRef.current;
                  if (v?.requestFullscreen) void v.requestFullscreen().catch(() => {});
                }}
              >
                <Maximize size={14} />
              </button>
            </>
          )}

          {!catalogOnly && current.id > 0 && (
            <button
              type="button"
              className="kn-src-btn"
              disabled={reported}
              onClick={reportBroken}
              title="Report broken video"
            >
              {reported ? <Check size={13} /> : <AlertTriangle size={13} />}{" "}
              {lang === "en" ? "Report" : lang === "ru" ? "Не работает" : "Չի աշխատում"}
            </button>
          )}
        </div>
      </div>

      <div className="kn-player-frame">
        {!hlsError && current.source_type === "embed" && /^https:\/\/www\.youtube(?:-nocookie)?\.com\//.test(current.url) ? (
          <YouTubeFrame key={current.url} url={current.url} title={title} start={showTrailer ? 0 : initialTimeSec}
            onProgress={showTrailer ? undefined : onProgress} onError={() => setHlsError(true)} />
        ) : !hlsError && current.source_type === "embed" ? (
          <iframe
            key={current.url}
            src={current.url}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation"
          />
        ) : hlsError ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              gap: 12,
              padding: 20,
              textAlign: "center",
            }}
          >
            <p style={{ margin: 0 }}>{lang === "hy" ? "Չհաջողվեց բացել տեսանյութը։" : "Stream failed to load."}</p>
            {srcIdx + 1 < filtered.length && (
              <button type="button" className="kn-btn kn-btn-primary" onClick={nextSource}>
                Try Player {srcIdx + 2}
              </button>
            )}
          </div>
        ) : (
          <video
            ref={videoRef}
            key={current.url}
            src={current.source_type === "mp4" ? current.url : undefined}
            crossOrigin={subtitles.length ? "anonymous" : undefined}
            controls
            playsInline
            onLoadedMetadata={(e) => {
              if (initialTimeSec > 5) e.currentTarget.currentTime = initialTimeSec;
            }}
            onTimeUpdate={(e) => {
              if (onProgress && e.currentTarget.currentTime > 3) {
                onProgress(e.currentTarget.currentTime, e.currentTarget.duration || 0);
              }
            }}
            onError={() => {
              setHlsError(true);
            }}
          >
            {subtitles.map((sub) => (
              <track key={sub.src} kind="subtitles" label={sub.label} srcLang={sub.lang} src={sub.src} />
            ))}
          </video>
        )}
      </div>
    </div>
  );
}
