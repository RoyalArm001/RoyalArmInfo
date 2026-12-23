"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  X,
  Compass,
  ShieldCheck,
} from "lucide-react";
import s from "./search.module.css";

const fixes: Record<string, string> = {
  որոման: "որոնման",
  որոնաման: "որոնման",
  ինֆորմացիաա: "ինֆորմացիա",
  հայասատան: "Հայաստան",
  հայստան: "Հայաստան",
  երեվան: "Երևան",
  երևն: "Երևան",
  տիեզեք: "տիեզերք",
  պատմույուն: "պատմություն",
  շաունակություն: "շարունակություն",
  շաորւնակույուն: "շարունակություն",
  armneia: "Armenia",
  yervan: "Yerevan",
  scince: "science",
  climte: "climate",
};
function correct(q: string) {
  return q.replace(/\p{L}+/gu, (w) =>
    Object.hasOwn(fixes, w.toLowerCase()) ? fixes[w.toLowerCase()] : w,
  );
}
type Hit = { title: string; url: string; source: string; detail: string };
export default function Finder() {
  const [value, set] = useState(""),
    [term, submit] = useState(""),
    [attempt, retry] = useState(0),
    [original, remember] = useState(""),
    [filter, choose] = useState("");
  const [options, suggest] = useState<string[]>([]),
    [active, select] = useState(-1),
    [open, show] = useState(false);
  const [hits, update] = useState<Hit[]>([]),
    [status, report] = useState(""),
    [translation, translate] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const q = value.trim(),
    fixed = correct(q);
  function run(text: string, raw = false) {
    const t = text.trim();
    if (!t) return;
    const next = raw ? t : correct(t);
    remember(next !== t ? t : "");
    set(next);
    show(false);
    choose("");
    if (term === next) retry((n) => n + 1);
    submit(next);
  }
  useEffect(() => {
    suggest([]);
    select(-1);
    if (!open || fixed.length < 2) return;
    const c = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await fetch(
          "/api/search?suggest=1&q=" + encodeURIComponent(fixed),
          { signal: c.signal },
        ).then((r) => r.json());
        if (!c.signal.aborted)
          suggest(
            [...new Set<string>([...(fixed !== q ? [fixed] : []), ...data])]
              .filter((v) => v !== q && v.length <= 160)
              .slice(0, 5),
          );
      } catch {}
    }, 300);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [fixed, q, open]);
  useEffect(() => {
    update([]);
    translate("");
    if (!term) return;
    const c = new AbortController();
    report("loading");
    fetch("/api/search?q=" + encodeURIComponent(term), { signal: c.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (c.signal.aborted) return;
        update(data.hits);
        translate(data.translated);
        report(data.partial ? "partial" : "done");
      })
      .catch(() => {
        if (!c.signal.aborted) report("error");
      });
    return () => c.abort();
  }, [term, attempt]);
  return (
    <main id="main-content" lang="hy" className={s.page}>
      <header>
        <a href="https://royalarm.uk">← RoyalArm</a>
        <span>
          <ShieldCheck size={17} /> Ընտրված աղբյուրներ
        </span>
      </header>
      <section className={term ? s.results : s.home}>
        <button
          className={s.brand}
          onClick={() => {
            submit("");
            set("");
            show(false);
            input.current?.focus();
          }}
          aria-label="Սկիզբ"
        >
          <Compass strokeWidth={1.7} />
          RoyalArm <b>Search</b>
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(options[active] ?? value);
          }}
        >
          <Search size={22} />
          <input
            ref={input}
            aria-label="Որոնում"
            placeholder="Ի՞նչ եք փնտրում"
            spellCheck
            autoComplete="off"
            maxLength={160}
            value={value}
            onChange={(e) => {
              set(e.target.value);
              show(true);
            }}
            onFocus={() => show(true)}
            onBlur={() => show(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") show(false);
              if (!open || !options.length) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                select(
                  (active +
                    (e.key === "ArrowDown" ? 1 : options.length - 1) +
                    options.length) %
                    options.length,
                );
              }
              if (e.key === "Tab" && !e.shiftKey) {
                e.preventDefault();
                set(options[Math.max(active, 0)]);
                show(false);
              }
            }}
          />
          {value && (
            <button
              type="button"
              aria-label="Մաքրել"
              onClick={() => {
                set("");
                input.current?.focus();
              }}
            >
              <X size={19} />
            </button>
          )}
          <button className={s.go} aria-label="Որոնել">
            <ArrowRight />
          </button>
          {open && options.length > 0 && (
            <div className={s.menu}>
              {options.map((v, i) => (
                <button
                  type="button"
                  key={v}
                  className={active === i ? s.selected : ""}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => run(v)}
                >
                  {v === fixed ? "Ուղղում · " : ""}
                  {v}
                </button>
              ))}
            </div>
          )}
        </form>
        {!term ? (
          <>
            <div className={s.chips}>
              {["Երևան", "Մարս", "Արեգակնային համակարգ"].map((v) => (
                <button key={v} onClick={() => run(v)}>
                  {v}
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
            <p>Գրեք առնվազն երկու տառ։ Tab ստեղնով լրացրեք առաջարկը։</p>
          </>
        ) : (
          <>
            {original && (
              <p>
                Ուղղված է։{" "}
                <button onClick={() => run(original, true)}>
                  Որոնել «{original}»
                </button>
              </p>
            )}
            {translation && translation !== term && (
              <p>Միջազգային աղբյուրներում՝ {translation}</p>
            )}
            {hits.length > 0 && (
              <div className={s.chips}>
                {["", ...new Set(hits.map((h) => h.source))].map((f) => (
                  <button
                    key={f}
                    aria-pressed={filter === f}
                    onClick={() => choose(f)}
                  >
                    {f || "Բոլորը"}
                  </button>
                ))}
              </div>
            )}
            <p role="status">
              {status === "loading"
                ? "Որոնում ենք…"
                : status === "error"
                  ? "Չհաջողվեց կապվել աղբյուրներին։"
                  : (status === "partial"
                      ? "Որոշ աղբյուրներ անհասանելի են։ "
                      : "") +
                    (hits.length
                      ? ""
                      : "Արդյունք չկա։ Փորձեք այլ բառեր կամ անգլերեն անվանումը։")}
            </p>
            {hits
              .filter((h) => !filter || h.source === filter)
              .map((h) => (
                <article key={h.url}>
                  <small>{new URL(h.url).hostname}</small>
                  <a href={h.url} target="_blank" rel="noopener noreferrer">
                    {h.title} ↗
                  </a>
                  <div>{h.detail}</div>
                </article>
              ))}
          </>
        )}
      </section>
      <footer>
        Հուշումները՝ Վիքիպեդիայից · Արդյունքները՝ ընտրված կայքերից, NASA-ից և
        PubMed-ից՝ Europe PMC-ի միջոցով։
      </footer>
    </main>
  );
}
