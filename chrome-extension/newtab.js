const ORIGIN = "https://ai.royalarm.uk";

const FIXES = {
  որոման: "որոնման",
  որոնաման: "որոնման",
  հայասատան: "Հայաստան",
  հայստան: "Հայաստան",
  երեվան: "Երևան",
  երևն: "Երևան",
  տիեզեք: "տիեզերք",
  պատմույուն: "պատմություն",
  շաորւնակույուն: "շարունակություն",
  եղանկ: "եղանակ",
  armneia: "Armenia",
  yervan: "Yerevan",
  scince: "science",
  climte: "climate",
  wether: "weather",
};

function autocorrect(text) {
  return text.replace(/\p{L}+/gu, (w) => {
    const hit = FIXES[w.toLowerCase()];
    if (!hit) return w;
    return w[0] !== w[0].toLowerCase() ? hit[0].toUpperCase() + hit.slice(1) : hit;
  });
}

const app = document.getElementById("app");
const wxPill = document.getElementById("wx-pill");
const clock = document.getElementById("clock");
const form = document.getElementById("search-form");
const input = document.getElementById("q");
const ghostTyped = document.getElementById("ghost-typed");
const ghostRest = document.getElementById("ghost-rest");
const menu = document.getElementById("menu");

let suggestions = [];
let completion = "";
let active = -1;
let timer = null;

function tickClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" });
}
tickClock();
setInterval(tickClock, 15000);

fetch(`${ORIGIN}/api/weather`)
  .then((r) => (r.ok ? r.json() : null))
  .then((w) => {
    if (!w) return;
    const isDark = !w.day || w.scene === "rain" || w.scene === "storm";
    app.dataset.scene = w.scene;
    app.dataset.day = String(w.day);
    app.dataset.dark = String(isDark);
    wxPill.textContent = `${w.city || "Երևան"} · ${w.label} · ${w.temp}°C`;
  })
  .catch(() => {});

function updateGhost() {
  const v = input.value;
  if (!v || v.endsWith(" ")) {
    ghostTyped.textContent = "";
    ghostRest.textContent = "";
    return;
  }
  const cand =
    (active >= 0 && suggestions[active]) ||
    completion ||
    suggestions.find((s) => s.toLowerCase().startsWith(v.toLowerCase()) && s.length > v.length) ||
    "";
  if (cand.toLowerCase().startsWith(v.toLowerCase())) {
    ghostTyped.textContent = v;
    ghostRest.textContent = cand.slice(v.length);
  } else {
    ghostTyped.textContent = "";
    ghostRest.textContent = "";
  }
}

function renderMenu() {
  menu.innerHTML = "";
  if (!suggestions.length) {
    menu.hidden = true;
    return;
  }
  menu.hidden = false;
  suggestions.forEach((s, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = s;
    if (i === active) btn.className = "sel";
    btn.addEventListener("pointerdown", (e) => e.preventDefault());
    btn.addEventListener("click", () => submitQuery(s));
    menu.appendChild(btn);
  });
}

function submitQuery(rawText) {
  const next = autocorrect(rawText.trim());
  if (!next) return;
  window.location.href = `${ORIGIN}/?q=${encodeURIComponent(next)}`;
}

input.addEventListener("input", () => {
  if (input.value.endsWith(" ")) input.value = autocorrect(input.value.slice(0, -1)) + " ";
  active = -1;
  updateGhost();
  clearTimeout(timer);
  const q = input.value.trim();
  if (q.length < 2) {
    suggestions = [];
    completion = "";
    renderMenu();
    return;
  }
  timer = setTimeout(async () => {
    try {
      const res = await fetch(`${ORIGIN}/api/search?suggest=1&q=${encodeURIComponent(q)}`);
      if (!res.ok) return;
      const data = await res.json();
      suggestions = Array.isArray(data.list) ? data.list.slice(0, 6) : [];
      completion = data.completion || "";
      updateGhost();
      renderMenu();
    } catch {}
  }, 180);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    suggestions = [];
    renderMenu();
  }
  if ((e.key === "Tab" || (e.key === "ArrowRight" && input.selectionStart === input.value.length)) && ghostRest.textContent) {
    e.preventDefault();
    input.value = input.value + ghostRest.textContent + (e.key === "Tab" ? " " : "");
    updateGhost();
    return;
  }
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length) {
    e.preventDefault();
    active = (active + (e.key === "ArrowDown" ? 1 : suggestions.length - 1) + suggestions.length) % suggestions.length;
    updateGhost();
    renderMenu();
  }
});

input.addEventListener("blur", () => setTimeout(() => (menu.hidden = true), 120));

form.addEventListener("submit", (e) => {
  e.preventDefault();
  submitQuery(active >= 0 && suggestions[active] ? suggestions[active] : input.value);
});
