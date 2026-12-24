"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  ArrowUpRight,
  AppWindow,
  Download,
  Film,
  Globe2,
  Heart,
  Home,
  Search,
  User,
} from "lucide-react";
import { adClient } from "../../../lib/kino/ads";
import AppLauncher from "../../ai/app-launcher";
import { useKino } from "./KinoProvider";

export default function KinoShell({ children }: { children: ReactNode }) {
  const { basePath, siteName, lang, setLang, installPrompt, promptInstall } = useKino();
  const pathname = usePathname() || "";
  // Wait for KinoProvider to restore the visitor's language before requesting ads.
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const publicPage = !/^\/(?:kino\/)?(?:admin|profile|favorites|history)(?:\/|$)/.test(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 28);
      setShowTop(y > 320);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const L =
    lang === "en"
      ? {
          home: "Home",
          movies: "Movies",
          series: "Series",
          cartoons: "Cartoons",
          dramas: "Dramas",
          albums: "Albums",
          anime: "Anime",
          armenian: "Armenian",
          genres: "Genres",
          search: "Search",
          favorites: "Favorites",
          profile: "Profile",
          admin: "Admin",
          install: "Install App",
          top: "Back to top",
        }
      : lang === "ru"
        ? {
            home: "Главная",
            movies: "Фильмы",
            series: "Сериалы",
            cartoons: "Мультфильмы",
            dramas: "Драмы",
            albums: "Альбомы",
            anime: "Аниме",
            armenian: "Армянские",
            genres: "Жанры",
            search: "Поиск",
            favorites: "Избранное",
            profile: "Профиль",
            admin: "Админ",
            install: "Установить",
            top: "Наверх",
          }
        : {
            home: "Գլխավոր",
            movies: "Ֆիլմեր",
            series: "Սերիալներ",
            cartoons: "Մուլտֆիլմեր",
            dramas: "Դրամաներ",
            albums: "Ալբոմներ",
            anime: "Անիմե",
            armenian: "Հայկական",
            genres: "Ժանրեր",
            search: "Որոնում",
            favorites: "Ընտրյալներ",
            profile: "Պրոֆիլ",
            admin: "Ադմին",
            install: "Տեղադրել",
            top: "Վերև",
          };

  const p = (sub: string) => `${basePath}${sub}` || "/";
  const active = (sub: string) => {
    const target = p(sub);
    if (sub === "/") return pathname === "/" || pathname === "/kino";
    return pathname === target || pathname.startsWith(target + "/");
  };

  const nextLang = () => setLang(lang === "hy" ? "en" : lang === "en" ? "ru" : "hy");
  const langLabel = lang === "hy" ? "ՀՅ" : lang === "en" ? "EN" : "RU";

  return (
    <>
      <header className={`kn-header ${scrolled ? "is-scrolled" : ""}`}>
        <a href={p("/")} className="kn-brand" aria-label={siteName}>
          <svg viewBox="0 0 36 36" width="28" height="28" fill="#e50914" aria-hidden="true">
            <path d="M3 5a3 3 0 0 1 4.5-2.6L32 16a2.3 2.3 0 0 1 0 4L7.5 33.6A3 3 0 0 1 3 31V22l7-4-7-4Z" />
            <path d="M14 12v12l10-6Z" fill="#09090d" />
          </svg>
          <span>Kino<b>Arm</b></span>
        </a>

        <nav className="kn-nav" aria-label="Main">
          <a href={p("/")} className={active("/") ? "is-active" : ""}>
            {L.home}
          </a>
          <a href={p("/movies")} className={active("/movies") ? "is-active" : ""}>
            {L.movies}
          </a>
          <a href={p("/series")} className={active("/series") ? "is-active" : ""}>
            {L.series}
          </a>
          <a href={p("/cartoons")} className={active("/cartoons") ? "is-active" : ""}>
            {L.cartoons}
          </a>
          <a href={p("/genre/drama")} className={active("/genre/drama") ? "is-active" : ""}>
            {L.dramas}
          </a>
          <a href={p("/collections")} className={active("/collections") ? "is-active" : ""}>
            {L.albums}
          </a>
          <a href={p("/anime")} className={active("/anime") ? "is-active" : ""}>
            {L.anime}
          </a>
          <a href={p("/armenian")} className={active("/armenian") ? "is-active" : ""}>
            {L.armenian}
          </a>
          <a href={p("/genres")} className={active("/genres") ? "is-active" : ""}>
            {L.genres}
          </a>
        </nav>

        <div className="kn-tools">
          <a href={p("/search")} className="kn-icon-btn" aria-label={L.search} title={L.search}>
            <Search size={17} />
          </a>
          <a href={p("/favorites")} className="kn-icon-btn" aria-label={L.favorites} title={L.favorites}>
            <Heart size={17} />
          </a>
          <button type="button" className="kn-lang-pill" onClick={nextLang} aria-label="Language">
            <Globe2 size={14} />
            {langLabel}
          </button>
          <AppLauncher buttonClass="kn-icon-btn" lang={lang} iconOnly />
        </div>
      </header>

      {children}

      {publicPage && lang === "hy" && (
        <aside className="kn-promo" aria-label="Գովազդ">
          <AppWindow size={29} aria-hidden />
          <div><small>Գովազդ</small><strong>Ծրագրեր և տեղադրման ուղեցույցներ</strong></div>
          <a href="https://shop.royalarm.uk/">Բացել կատալոգը <ArrowUpRight size={17} aria-hidden /></a>
        </aside>
      )}
      {publicPage && ready && lang !== "hy" && (
        <script async data-kino-ads="" crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`} />
      )}

      <footer className="kn-footer">
        <a href="https://www.royalarm.uk/">{lang === "hy" ? "Գլխավոր կայք" : "Main website"}</a>
        <a href="https://ai.royalarm.uk/">Search</a>
        <a href="https://ai.royalarm.uk/translate">Translator</a>
        <a href="https://shop.royalarm.uk/">Software</a>
        <a href="https://armeng.royalarm.uk/">HayLingo</a>
        <a href={p("/trending")}>Trending</a>
        <a href={p("/latest")}>Latest</a>
        <a href={p("/top")}>TOP</a>
        <a href={p("/history")}>History</a>
        <a href={p("/admin")}>{L.admin}</a>
        {installPrompt && (
          <button type="button" className="kn-pill" onClick={promptInstall}>
            <Download size={14} /> {L.install}
          </button>
        )}
      </footer>

      <nav className="kn-bottom-nav" aria-label="Mobile navigation">
        <a href={p("/")} className={`kn-bnav-item ${active("/") ? "is-active" : ""}`}>
          <Home size={20} />
          <span>{L.home}</span>
        </a>
        <a href={p("/search")} className={`kn-bnav-item ${active("/search") ? "is-active" : ""}`}>
          <Search size={20} />
          <span>{L.search}</span>
        </a>
        <a href={p("/movies")} className={`kn-bnav-item ${active("/movies") ? "is-active" : ""}`}>
          <Film size={20} />
          <span>{L.movies}</span>
        </a>
        <a href={p("/favorites")} className={`kn-bnav-item ${active("/favorites") ? "is-active" : ""}`}>
          <Heart size={20} />
          <span>{L.favorites}</span>
        </a>
        <a href={p("/profile")} className={`kn-bnav-item ${active("/profile") ? "is-active" : ""}`}>
          <User size={20} />
          <span>{L.profile}</span>
        </a>
      </nav>

      <button
        type="button"
        className={`kn-scroll-top ${showTop ? "is-visible" : ""}`}
        aria-label={L.top}
        title={L.top}
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        <ArrowUp size={19} strokeWidth={2.4} />
      </button>
    </>
  );
}
