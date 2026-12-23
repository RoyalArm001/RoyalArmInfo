import "server-only";
import { cached, endpoint, getJSON } from "../app/api/search/sources";

export const SUPPORTED_LANGS = new Set(["auto", "hy", "en", "ru", "fr", "de", "es", "it", "zh", "ar", "fa", "ka"]);

// Local offline dictionary so common words/phrases work even without upstream connectivity.
const LOCAL_DICT: [string, string, string][] = [
  ["բարև", "hello", "привет"],
  ["բարի լույս", "good morning", "доброе утро"],
  ["բարի երեկո", "good evening", "добрый вечер"],
  ["շնորհակալություն", "thank you", "спасибо"],
  ["խնդրեմ", "you are welcome", "пожалуйста"],
  ["այո", "yes", "да"],
  ["ոչ", "no", "нет"],
  ["որոնում", "search", "поиск"],
  ["թարգմանիչ", "translator", "переводчик"],
  ["թարգմանություն", "translation", "перевод"],
  ["օգնություն", "help", "помощь"],
  ["հեղինակ", "author", "автор"],
  ["ծրագիր", "program", "программа"],
  ["ծրագրեր", "software", "программы"],
  ["կինո", "cinema", "кино"],
  ["ֆիլմ", "movie", "фильм"],
  ["ֆիլմեր", "movies", "фильмы"],
  ["սերիալ", "series", "сериал"],
  ["եղանակ", "weather", "погода"],
  ["արև", "sun", "солнце"],
  ["անձրև", "rain", "дождь"],
  ["ձյուն", "snow", "снег"],
  ["հայաստան", "Armenia", "Армения"],
  ["երևան", "Yerevan", "Ереван"],
  ["տեղեկատվություն", "information", "информация"],
  ["համակարգիչ", "computer", "компьютер"],
  ["ինտերնետ", "internet", "интернет"],
  ["անվտանգություն", "security", "безопасность"],
  ["ցանց", "network", "сеть"],
  ["սերվեր", "server", "сервер"],
  ["բացել", "open", "открыть"],
  ["ներբեռնել", "download", "скачать"],
  ["դիտել", "watch", "смотреть"],
  ["նոր", "new", "новый"],
  ["լավագույն", "best", "лучший"],
];

export function detectTextLang(text: string): string {
  if (/[\u0531-\u058F]/.test(text)) return "hy";
  if (/[\u0400-\u04FF]/.test(text)) return "ru";
  if (/[\u10A0-\u10FF]/.test(text)) return "ka";
  if (/[\u0600-\u06FF]/.test(text)) return /[پچژگ]/.test(text) ? "fa" : "ar";
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh";
  return "en";
}

function localFallback(text: string, source: string, target: string): string | null {
  const idxOf = (l: string) => (l === "hy" ? 0 : l === "en" ? 1 : l === "ru" ? 2 : -1);
  const srcIdx = idxOf(source);
  const dstIdx = idxOf(target);
  if (srcIdx === -1 || dstIdx === -1) return null;

  const lower = text.trim().toLowerCase();
  const exact = LOCAL_DICT.find((row) => row[srcIdx].toLowerCase() === lower);
  if (exact) return exact[dstIdx];

  let changed = false;
  const translated = text.replace(/\p{L}+/gu, (word) => {
    const hit = LOCAL_DICT.find((row) => row[srcIdx].toLowerCase() === word.toLowerCase());
    if (!hit) return word;
    changed = true;
    return hit[dstIdx];
  });
  return changed ? translated : null;
}

export type TranslationResult = {
  translated: string;
  detectedLang: string;
  alternatives: string[];
  mode: "live" | "offline" | "identity";
};

export async function translateText(input: {
  text: string;
  source?: string;
  target: string;
}): Promise<TranslationResult> {
  const text = input.text.trim().slice(0, 4000);
  const rawSource = input.source && SUPPORTED_LANGS.has(input.source) ? input.source : "auto";
  const target = SUPPORTED_LANGS.has(input.target) && input.target !== "auto" ? input.target : "hy";
  const detected = rawSource === "auto" ? detectTextLang(text) : rawSource;

  if (!text) {
    return { translated: "", detectedLang: detected, alternatives: [], mode: "identity" };
  }
  if (detected === target && rawSource !== "auto") {
    return { translated: text, detectedLang: detected, alternatives: [], mode: "identity" };
  }

  return cached(`tr:${rawSource}:${target}:${text}`, 36e5, async () => {
    // 1. Primary public zero-key translation engine.
    try {
      const data = await getJSON<any>(
        endpoint("tr1", { s: rawSource, t: target }) + encodeURIComponent(text),
        { timeout: 4000 },
      );
      const chunks = Array.isArray(data?.[0]) ? data[0] : [];
      const joined = chunks.map((c: any) => (Array.isArray(c) ? c[0] ?? "" : "")).join("").trim();
      const langOut = typeof data?.[2] === "string" ? data[2] : detected;
      const alts: string[] = [];
      if (Array.isArray(data?.[1])) {
        for (const group of data[1]) {
          if (Array.isArray(group?.[1])) {
            for (const word of group[1].slice(0, 4)) {
              if (typeof word === "string" && word !== joined && !alts.includes(word)) alts.push(word);
            }
          }
        }
      }
      if (joined) {
        return {
          translated: joined,
          detectedLang: langOut,
          alternatives: alts.slice(0, 6),
          mode: "live",
        };
      }
    } catch {}

    // Built-in offline fallback dictionary.
    const offline = localFallback(text, detected, target);
    return {
      translated: offline ?? text,
      detectedLang: detected,
      alternatives: [],
      mode: "offline",
    };
  });
}
