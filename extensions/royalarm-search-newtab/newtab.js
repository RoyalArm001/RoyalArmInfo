(() => {
  "use strict";

  const LANG_KEY = "royalarm_newtab_lang";
  const HISTORY_KEY = "royalarm_newtab_history";
  const BASE = "https://ai.royalarm.uk";

  const COPY = {
    hy: {
      subtitle: "Համաշխարհային վստահելի որոնում · Թարգմանիչ · Ծրագրեր · Կինո",
      placeholder: "Որոնեք վստահելի աղբյուրներում...",
      searchLabel: "Որոնում",
      appsTitle: "RoyalArm Հավելվածներ",
      hint: "Enter՝ որոնելու համար · /՝ արագ անցում որոնման դաշտ",
      footNote: "Ակնթարթային New Tab · Առանց գրանցման և տվյալների հավաքման",
      clearHint: "Վերջին",
    },
    en: {
      subtitle: "Trusted Global Search · Translator · Software · Cinema",
      placeholder: "Search trusted sources worldwide...",
      searchLabel: "Search",
      appsTitle: "RoyalArm Apps",
      hint: "Press Enter to search · Press / to focus input",
      footNote: "Instant New Tab · Zero tracking or redirects",
      clearHint: "Recent",
    },
    ru: {
      subtitle: "Надёжный мировой поиск · Переводчик · Программы · Кино",
      placeholder: "Поиск по проверенным источникам...",
      searchLabel: "Поиск",
      appsTitle: "Приложения RoyalArm",
      hint: "Enter — поиск · / — фокус на строку поиска",
      footNote: "Мгновенная новая вкладка · Без отслеживания и редиректов",
      clearHint: "Недавнее",
    },
  };

  const APPS = [
    { id: "search", hy: "Որոնում", en: "Search", ru: "Поиск", short: "S", color: "#0284c7", href: `${BASE}/` },
    { id: "translate", hy: "Թարգմանիչ", en: "Translate", ru: "Переводчик", short: "T", color: "#2563eb", href: `${BASE}/translate` },
    { id: "software", hy: "Ծրագրեր", en: "Software", ru: "Программы", short: "SW", color: "#059669", href: "https://shop.royalarm.uk/" },
    { id: "kinoarm", hy: "ԿինոArm", en: "KinoArm", ru: "KinoArm", short: "K", color: "#e11d48", href: "https://kinoarm.royalarm.uk/" },
    { id: "film", hy: "Film", en: "Film", ru: "Film", short: "F", color: "#c026d3", href: "https://film.royalarm.uk/" },
    { id: "it", hy: "Օգնություն", en: "IT Help", ru: "Помощь", short: "IT", color: "#0d9488", href: "https://it.royalarm.uk/" },
    { id: "haylingo", hy: "HayLingo", en: "HayLingo", ru: "HayLingo", short: "HL", color: "#4f46e5", href: "https://armeng.royalarm.uk/" },
    { id: "genealogy", hy: "Տոհմածառ", en: "Family Tree", ru: "Родословная", short: "G", color: "#10b981", href: "https://gen.royalarm.uk/" },
    { id: "portfolio", hy: "Գլխավոր", en: "Portfolio", ru: "Главная", short: "RA", color: "#334155", href: "https://www.royalarm.uk/" },
  ];

  const input = document.getElementById("search-input");
  const form = document.getElementById("search-form");
  const submitBtn = document.getElementById("search-submit");
  const subtitle = document.getElementById("subtitle");
  const hint = document.getElementById("hint");
  const footNote = document.getElementById("foot-note");
  const openLive = document.getElementById("open-live");
  const clockEl = document.getElementById("clock");
  const quickLinksEl = document.getElementById("quick-links");
  const suggestionsEl = document.getElementById("suggestions");
  const launcherBtn = document.getElementById("launcher-btn");
  const launcherMenu = document.getElementById("launcher-menu");
  const launcherTitle = document.getElementById("launcher-title");
  const launcherGrid = document.getElementById("launcher-grid");

  function detectLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "hy" || saved === "en" || saved === "ru") return saved;
    } catch {
      // ignore storage restrictions
    }
    const nav = (navigator.language || "hy").toLowerCase();
    if (nav.startsWith("ru")) return "ru";
    if (nav.startsWith("en")) return "en";
    return "hy";
  }

  let lang = detectLang();

  function loadHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((v) => typeof v === "string" && v.trim()).slice(0, 8) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(query) {
    const clean = query.trim();
    if (!clean) return;
    const next = [clean, ...loadHistory().filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function renderApps() {
    launcherTitle.textContent = COPY[lang].appsTitle;
    launcherGrid.innerHTML = "";
    APPS.forEach((app) => {
      const a = document.createElement("a");
      a.className = "app-item";
      a.setAttribute("role", "menuitem");
      a.href = app.id === "search" ? `${BASE}/${lang}` : app.id === "translate" ? `${BASE}/${lang}/translate` : app.href;
      const badge = document.createElement("span");
      badge.className = "app-badge";
      badge.style.background = app.color;
      badge.textContent = app.short;
      const label = document.createElement("span");
      label.textContent = app[lang];
      a.append(badge, label);
      launcherGrid.append(a);
    });

    quickLinksEl.innerHTML = "";
    APPS.slice(1, 6).forEach((app) => {
      const a = document.createElement("a");
      a.className = "quick-chip";
      a.href = app.id === "translate" ? `${BASE}/${lang}/translate` : app.href;
      a.textContent = app[lang];
      quickLinksEl.append(a);
    });
  }

  function applyLang(next) {
    lang = next;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    const t = COPY[lang];
    subtitle.textContent = t.subtitle;
    input.placeholder = t.placeholder;
    input.setAttribute("aria-label", t.searchLabel);
    submitBtn.setAttribute("aria-label", t.searchLabel);
    launcherBtn.setAttribute("aria-label", t.appsTitle);
    hint.textContent = t.hint;
    footNote.textContent = t.footNote;
    openLive.href = `${BASE}/${lang}`;
    openLive.textContent = `ai.royalarm.uk/${lang}`;
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang") === lang));
    });
    renderApps();
  }

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    clockEl.textContent = `${hh}:${mm}`;
  }

  function renderSuggestions() {
    const q = input.value.trim().toLowerCase();
    const items = loadHistory().filter((h) => !q || h.toLowerCase().includes(q)).slice(0, 5);
    if (!items.length) {
      suggestionsEl.hidden = true;
      suggestionsEl.innerHTML = "";
      return;
    }
    suggestionsEl.innerHTML = "";
    items.forEach((text) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-item";
      btn.setAttribute("role", "option");
      const label = document.createElement("span");
      label.textContent = text;
      const tag = document.createElement("small");
      tag.style.opacity = "0.55";
      tag.textContent = COPY[lang].clearHint;
      btn.append(label, tag);
      btn.addEventListener("click", () => {
        input.value = text;
        submitSearch(text);
      });
      suggestionsEl.append(btn);
    });
    suggestionsEl.hidden = false;
  }

  function submitSearch(raw) {
    const query = raw.trim();
    if (!query) {
      input.focus();
      return;
    }
    saveHistory(query);
    suggestionsEl.hidden = true;
    const target = `${BASE}/${lang}?q=${encodeURIComponent(query)}`;
    window.location.assign(target);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitSearch(input.value);
  });

  input.addEventListener("focus", renderSuggestions);
  input.addEventListener("input", renderSuggestions);

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-lang");
      if (next === "hy" || next === "en" || next === "ru") applyLang(next);
    });
  });

  launcherBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = launcherMenu.hidden;
    launcherMenu.hidden = !next;
    launcherBtn.setAttribute("aria-expanded", String(next));
  });

  document.addEventListener("click", (e) => {
    if (!launcherMenu.hidden && !launcherMenu.contains(e.target) && !launcherBtn.contains(e.target)) {
      launcherMenu.hidden = true;
      launcherBtn.setAttribute("aria-expanded", "false");
    }
    if (!suggestionsEl.hidden && !form.contains(e.target)) {
      suggestionsEl.hidden = true;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      launcherMenu.hidden = true;
      launcherBtn.setAttribute("aria-expanded", "false");
      suggestionsEl.hidden = true;
    } else if (e.key === "/" && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
  });

  applyLang(lang);
  updateClock();
  window.setInterval(updateClock, 30_000);
})();
