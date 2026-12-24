"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { KinoUser, Lang, MediaCard, MediaType } from "../../../lib/kino/types";

type SavedEntry = {
  id: number | string;
  slug: string;
  media_type: MediaType;
  title_hy: string;
  title_en: string;
  title_ru?: string | null;
  poster_url: string | null;
  release_year: number | null;
  rating: number | null;
};

type HistoryEntry = SavedEntry & {
  progress_sec: number;
  duration_sec: number;
  season_number?: number | null;
  episode_number?: number | null;
  updated_at: string;
};

type InstallEvent = Event & { prompt: () => Promise<void> };

interface KinoCtx {
  catalogOnly:boolean;
  basePath: string;
  siteName: string;
  lang: Lang;
  setLang: (l: Lang) => void;
  user: KinoUser | null;
  setUser: (u: KinoUser | null) => void;
  isAdmin: boolean;
  favorites: SavedEntry[];
  history: HistoryEntry[];
  isFavorite: (slug: string) => boolean;
  toggleFavorite: (item: MediaCard | SavedEntry) => void;
  recordHistory: (item: MediaCard | SavedEntry, progressSec?: number, durationSec?: number, season?: number, episode?: number) => void;
  installPrompt: InstallEvent | null;
  promptInstall: () => void;
  toast: string;
  notify: (msg: string) => void;
}

const Context = createContext<KinoCtx | null>(null);
const SAVED_KEY = "kino-saved";
const RECENT_KEY = "kino-recent";
const LANG_KEY = "kino-lang";

export function useKino(): KinoCtx {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useKino must be used inside KinoProvider");
  return ctx;
}

function toSaved(item: MediaCard | SavedEntry): SavedEntry {
  return {
    id: item.id,
    slug: item.slug,
    media_type: item.media_type || "movie",
    title_hy: item.title_hy,
    title_en: item.title_en,
    title_ru: item.title_ru ?? null,
    poster_url: item.poster_url ?? null,
    release_year: item.release_year ?? null,
    rating: item.rating ?? null,
  };
}

export default function KinoProvider({
  children,
  catalogOnly,
  basePath,
  siteName,
  defaultLang,
}: {
  children: ReactNode;
  catalogOnly:boolean;
  basePath: string;
  siteName: string;
  defaultLang: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(defaultLang);
  const [user, setUser] = useState<KinoUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [favorites, setFavorites] = useState<SavedEntry[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [installPrompt, setInstallPrompt] = useState<InstallEvent | null>(null);
  const [toast, setToast] = useState("");

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
      // Auto ads inject elements outside React. Start a clean document when leaving supported languages.
      if (next === "hy" && document.querySelector("script[data-kino-ads]")) window.location.reload();
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "hy" || savedLang === "en" || savedLang === "ru") setLangState(savedLang);
      const rawFav = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      if (Array.isArray(rawFav)) {
        setFavorites(
          rawFav
            .filter((x) => x && (x.slug || x.id))
            .map((x) => ({
              id: x.id,
              slug: String(x.slug || x.id),
              media_type: x.media_type === "series" || x.kind === "series" ? "series" : "movie",
              title_hy: String(x.title_hy || x.title || ""),
              title_en: String(x.title_en || x.title || ""),
              title_ru: x.title_ru ?? null,
              poster_url: x.poster_url || x.poster || null,
              release_year: x.release_year || (typeof x.year === "number" ? x.year : null),
              rating: x.rating ?? null,
            })),
        );
      }
      const rawHist = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(rawHist)) {
        setHistory(
          rawHist
            .filter((x) => x && (x.slug || x.id))
            .map((x) => ({
              id: x.id,
              slug: String(x.slug || x.id),
              media_type: x.media_type === "series" || x.kind === "series" ? "series" : "movie",
              title_hy: String(x.title_hy || x.title || ""),
              title_en: String(x.title_en || x.title || ""),
              title_ru: x.title_ru ?? null,
              poster_url: x.poster_url || x.poster || null,
              release_year: x.release_year || (typeof x.year === "number" ? x.year : null),
              rating: x.rating ?? null,
              progress_sec: Number(x.progress_sec || 0),
              duration_sec: Number(x.duration_sec || 0),
              season_number: x.season_number ?? null,
              episode_number: x.episode_number ?? null,
              updated_at: String(x.updated_at || new Date().toISOString()),
            })),
        );
      }
    } catch {}

    if (!catalogOnly) fetch("/api/kino/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setUser(d.user || null);
        setIsAdmin(Boolean(d.isAdmin));
      })
      .catch(() => {});

    const onInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", () => setInstallPrompt(null));
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  useEffect(()=>{
    if (!user) return;
    const ctrl = new AbortController();
    void Promise.all(["favorites","history"].map(async key=>{
      const res = await fetch("/api/kino/"+key,{signal:ctrl.signal,cache:"no-store"});
      if (!res.ok) return;
      const data = await res.json();
      if (!data.authenticated || ctrl.signal.aborted) return;
      if (key === "favorites") setFavorites(data.items);
      else setHistory(data.items);
    })).catch(()=>{});
    return ()=>ctrl.abort();
  },[user?.id]);

  const isFavorite = useCallback((slug: string) => favorites.some((f) => f.slug === slug), [favorites]);

  const toggleFavorite = useCallback(
    (item: MediaCard | SavedEntry) => {
      const entry = toSaved(item);
      setFavorites((prev) => {
        const exists = prev.some((f) => f.slug === entry.slug);
        const next = exists ? prev.filter((f) => f.slug !== entry.slug) : [entry, ...prev];
        try {
          if (!user) localStorage.setItem(SAVED_KEY, JSON.stringify(next));
        } catch {}
        if (user && typeof entry.id === "number") {
          void fetch(
            exists
              ? `/api/kino/favorites?media_type=${entry.media_type}&media_id=${entry.id}`
              : "/api/kino/favorites",
            exists
              ? { method: "DELETE" }
              : {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ media_type: entry.media_type, media_id: entry.id, slug: entry.slug }),
                },
          ).catch(() => {});
        }
        notify(
          exists
            ? lang === "en"
              ? "Removed from favorites"
              : lang === "ru"
                ? "Удалено из избранного"
                : "Հեռացվեց ընտրյալներից"
            : lang === "en"
              ? "Added to favorites"
              : lang === "ru"
                ? "Добавлено в избранное"
                : "Ավելացվեց ընտրյալներում",
        );
        return next;
      });
    },
    [user, lang, notify],
  );

  const recordHistory = useCallback(
    (item: MediaCard | SavedEntry, progressSec = 0, durationSec = 0, season?: number, episode?: number) => {
      const base = toSaved(item);
      const entry: HistoryEntry = {
        ...base,
        progress_sec: progressSec,
        duration_sec: durationSec,
        season_number: season ?? null,
        episode_number: episode ?? null,
        updated_at: new Date().toISOString(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev.filter((h) => h.slug !== entry.slug)].slice(0, 30);
        try {
          if (!user) localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      if (user && typeof base.id === "number") {
        void fetch("/api/kino/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            media_type: base.media_type,
            media_id: base.id,
            progress_sec: progressSec,
            duration_sec: durationSec,
            season_number: season ?? null,
            episode_number: episode ?? null,
          }),
        }).catch(() => {});
      }
    },
    [user],
  );

  const promptInstall = useCallback(() => {
    if (installPrompt) {
      void installPrompt.prompt();
      setInstallPrompt(null);
    } else {
      notify(
        lang === "en"
          ? "Browser menu → Add to Home Screen"
          : lang === "ru"
            ? "Меню браузера → Добавить на экран"
            : "Դիտարկիչի մենյուից ընտրեք «Ավելացնել հիմնական էկրանին»",
      );
    }
  }, [installPrompt, lang, notify]);

  return (
    <Context.Provider
      value={{
        catalogOnly,
        basePath,
        siteName,
        lang,
        setLang,
        user,
        setUser,
        isAdmin,
        favorites,
        history,
        isFavorite,
        toggleFavorite,
        recordHistory,
        installPrompt,
        promptInstall,
        toast,
        notify,
      }}
    >
      {children}
      {toast && (
        <div role="status" className="kn-toast">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
