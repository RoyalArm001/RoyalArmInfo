"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, EllipsisVertical, PlusSquare, Share, X } from "lucide-react";
import type { Lang } from "./i18n";
import s from "./search.module.css";

type Platform = "android" | "ios";
type InstallRequest = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Chromium can offer installation after parsing the manifest but before hydration.
// Only static code is rendered here. The hook takes over as soon as React mounts.
export function InstallEventCapture() {
  return <script dangerouslySetInnerHTML={{__html: `
    window.__searchCapture = function (event) {
      event.preventDefault();
      window.__searchPending = event;
    };
    window.addEventListener("beforeinstallprompt", window.__searchCapture, { once: true });
  `}} />;
}

export const mobileText = {
  hy: {
    title: "Որոնումը՝ ձեր գլխավոր էկրանին",
    sub: "Բացեք որոնումը մեկ հպումով՝ հավելվածի պատկերակից։",
    add: "Ավելացնել գլխավոր էկրանին",
    install: "Տեղադրել",
    confirm: "Հաստատեք տեղադրումը հեռախոսում։",
    ios: "Սեղմեք բրաուզերի «Կիսվել» (Share) կոճակը։ Եթե այն չեք տեսնում, բացեք «…» մենյուն։",
    android: "Բացեք բրաուզերի մենյուն (⋮ կամ ☰)։",
    choose: "Ընտրեք «Ավելացնել գլխավոր էկրանին» (Add to Home Screen)։",
    iosDone: "Եթե կա «Open as Web App» տարբերակը, միացրեք այն և սեղմեք «Ավելացնել» (Add)։",
    androidDone: "Սեղմեք «Տեղադրել» (Install) կամ «Ավելացնել» (Add) և հաստատեք։",
    outside: "Եթե այդ կետը չկա, հղումը բացեք այս բրաուզերով՝",
    embedded: "Բացեք էջը հավելվածից դուրս։ Պատճենեք հղումը և տեղադրեք այն այստեղ՝",
    copy: "Պատճենել հղումը",
    copied: "Հղումը պատճենվեց",
    close: "Փակել",
  },
  en: {
    title: "Search on your home screen",
    sub: "Open Search with one tap from the app icon.",
    add: "Add to home screen",
    install: "Install",
    confirm: "Confirm installation on your device.",
    ios: "Tap Share in the browser toolbar. If it’s hidden, open the … menu.",
    android: "Open the browser menu (⋮ or ☰).",
    choose: "Choose Add to Home Screen.",
    iosDone: "Turn on Open as Web App if available, then tap Add.",
    androidDone: "Tap Install or Add and confirm.",
    outside: "If the option is missing, open the link in",
    embedded: "To install outside this app, copy the link and open it in",
    copy: "Copy link",
    copied: "Link copied",
    close: "Close",
  },
  ru: {
    title: "Поиск на главном экране",
    sub: "Открывайте поиск одним касанием значка приложения.",
    add: "На главный экран",
    install: "Установить",
    confirm: "Подтвердите установку на устройстве.",
    ios: "Нажмите «Поделиться» в браузере. Если кнопки нет, откройте меню «…».",
    android: "Откройте меню браузера (⋮ или ☰).",
    choose: "Выберите «Добавить на главный экран» или «На экран Домой».",
    iosDone: "Включите «Открывать как веб-приложение», если доступно, и нажмите «Добавить».",
    androidDone: "Нажмите «Установить» или «Добавить» и подтвердите.",
    outside: "Если такого пункта нет, откройте ссылку в",
    embedded: "Для установки скопируйте ссылку и откройте её в",
    copy: "Копировать ссылку",
    copied: "Ссылка скопирована",
    close: "Закрыть",
  },
};

export function useSearchInstall() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [embedded, setEmbedded] = useState(false);
  const [request, setRequest] = useState<InstallRequest | null>(null);
  const [installed, setInstalled] = useState(false);
  const [pending, setPending] = useState(false);
  const [guide, setGuide] = useState(false);
  const [declined, setDeclined] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPod|iPad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setPlatform(ios ? "ios" : /Android/i.test(ua) ? "android" : null);
    setEmbedded(/FBAN|FBAV|Instagram|Telegram|TikTok|Line\/|; wv\)/i.test(ua));
    const mode = matchMedia("(display-mode: standalone), (display-mode: window-controls-overlay)");
    const finish = () => {
      try { localStorage.setItem("search-installed", "1"); } catch {}
      setInstalled(true);
      setRequest(null);
      setGuide(false);
    };
    const checkMode = () => {
      if (mode.matches || (navigator as Navigator & { standalone?: boolean }).standalone) finish();
    };
    const ready = (event: Event) => {
      event.preventDefault();
      // A fresh event means the browser can offer installation again.
      try {
        if (localStorage.getItem("search-installed") === "1") {
          localStorage.removeItem("search-installed");
          setDeclined(false);
        }
      } catch {}
      setRequest(event as InstallRequest);
    };
    try { setDeclined(localStorage.getItem("search-installed") === "1"); } catch {}
    checkMode();
    mode.addEventListener("change", checkMode);
    const early = window as Window & {
      __searchCapture?: EventListener;
      __searchPending?: InstallRequest;
    };
    window.addEventListener("beforeinstallprompt", ready);
    if (early.__searchCapture) {
      window.removeEventListener("beforeinstallprompt", early.__searchCapture);
      delete early.__searchCapture;
    }
    if (early.__searchPending) {
      ready(early.__searchPending);
      delete early.__searchPending;
    }
    window.addEventListener("appinstalled", finish);
    return () => {
      mode.removeEventListener("change", checkMode);
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", finish);
    };
  }, []);

  async function install() {
    if (busy.current || installed) return;
    if (!request) {
      if (platform) setGuide(true);
      return;
    }
    // The browser consumes this event once and requires a direct user gesture.
    busy.current = true;
    setPending(true);
    setRequest(null);
    setGuide(false);
    try {
      await request.prompt();
      const result = await request.userChoice;
      if (result.outcome === "accepted") setInstalled(true);
      else setDeclined(true);
    } catch {
      if (platform) setGuide(true);
    } finally {
      setPending(false);
      busy.current = false;
    }
  }

  return { platform, embedded, installed, pending, declined, guide, setGuide, canPrompt: !!request, install };
}

export function MobileInstallGuide({ lang, setup }: { lang: Lang; setup: ReturnType<typeof useSearchInstall> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copy, setCopy] = useState<"ready" | "copied" | "manual">("ready");
  const t = mobileText[lang];
  const ios = setup.platform === "ios";
  const address = "https://ai.royalarm.uk/" + lang;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(address);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  }

  return (
    <dialog ref={dialog} className={s.mobileSheet} aria-labelledby="install-title"
      onCancel={() => setup.setGuide(false)}
      onClick={event => { if (event.target === dialog.current) setup.setGuide(false); }}>
      <div className={s.sheetContent}>
        <div className={s.sheetHead}>
          <img src="/assets/icon-search-192.png" alt="" width={44} height={44} />
          <div>
            <h2 id="install-title">{t.add}</h2>
            <span>ai.royalarm.uk</span>
          </div>
          <button type="button" className={s.iconBtn} aria-label={t.close} onClick={() => setup.setGuide(false)}>
            <X size={20} />
          </button>
        </div>
        {setup.canPrompt ? (
          <button type="button" className={s.primaryBtn} onClick={setup.install}>
            <Download size={18} /> {t.install}
          </button>
        ) : (
          <>
            {!setup.embedded && (
              <ol className={s.installSteps}>
                <li>{ios ? <Share /> : <EllipsisVertical />}<span>{ios ? t.ios : t.android}</span></li>
                <li><PlusSquare /><span>{t.choose}</span></li>
                <li><Check /><span>{ios ? t.iosDone : t.androidDone}</span></li>
              </ol>
            )}
            <p>{setup.embedded ? t.embedded : t.outside} <strong>{ios ? "Safari" : "Chrome"}</strong></p>
            {copy === "manual" ? (
              <input readOnly aria-label={t.copy} value={address} onFocus={event => event.target.select()} />
            ) : (
              <button type="button" className={s.pill} onClick={copyLink} aria-live="polite">
                {copy === "copied" ? <Check size={16} /> : <Copy size={16} />}
                {copy === "copied" ? t.copied : t.copy}
              </button>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
