export type SearchIntent =
  | "weather"
  | "movies"
  | "software"
  | "translate"
  | "it_support"
  | "education"
  | "code"
  | "science"
  | "news"
  | "maps"
  | "shopping"
  | "general";

export type ParsedQuery = {
  raw: string;
  clean: string;
  lang: string;
  siteFilter: string | null;
  phrases: string[];
  transliterated: string | null;
  englishHint: string | null;
  intents: SearchIntent[];
  weatherCity: { name: string; lat: number; lon: number } | null;
};

const HY_MAP: Record<string, string> = {
  ա: "a", բ: "b", գ: "g", դ: "d", ե: "e", զ: "z", է: "e", ը: "y", թ: "t", ժ: "zh",
  ի: "i", լ: "l", խ: "kh", ծ: "ts", կ: "k", հ: "h", ձ: "dz", ղ: "gh", ճ: "ch", մ: "m",
  յ: "y", ն: "n", շ: "sh", ո: "o", չ: "ch", պ: "p", ջ: "j", ռ: "r", ս: "s", վ: "v",
  տ: "t", ր: "r", ց: "ts", ու: "u", փ: "p", ք: "k", և: "ev", օ: "o", ֆ: "f",
};

const RU_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

const WEATHER_CITIES: { match: RegExp; name: string; lat: number; lon: number }[] = [
  { match: /(yerevan|երևան|երեւան|ереван)/i, name: "Երևան", lat: 40.1792, lon: 44.4991 },
  { match: /(gyumri|գյումրի|гюмри)/i, name: "Գյումրի", lat: 40.7894, lon: 43.8475 },
  { match: /(vanadzor|վանաձոր|ванадзор)/i, name: "Վանաձոր", lat: 40.8128, lon: 44.4883 },
  { match: /(dilijan|դիլիջան|дилижан)/i, name: "Դիլիջան", lat: 40.741, lon: 44.863 },
  { match: /(jermuk|ջերմուկ|джермук)/i, name: "Ջերմուկ", lat: 39.8417, lon: 45.6722 },
  { match: /(sevan|սևան|սեւան|севан)/i, name: "Սևան", lat: 40.55, lon: 44.95 },
  { match: /(kapan|կապան|капан)/i, name: "Կապան", lat: 39.2076, lon: 46.4058 },
  { match: /(moscow|մոսկվա|москв)/i, name: "Մոսկվա", lat: 55.7558, lon: 37.6173 },
  { match: /(london|լոնդոն|лондон)/i, name: "Լոնդոն", lat: 51.5072, lon: -0.1276 },
  { match: /(paris|փարիզ|париж)/i, name: "Փարիզ", lat: 48.8566, lon: 2.3522 },
  { match: /(tbilisi|թբիլիսի|тбилиси)/i, name: "Թբիլիսի", lat: 41.7151, lon: 44.8271 },
];

const PHRASE_HINTS: [RegExp, string][] = [
  [/եղանակը?\s+(երևանում|երեւանում)/i, "weather Yerevan Armenia"],
  [/եղանակ/i, "weather forecast"],
  [/погода/i, "weather forecast"],
  [/գինը?\s+հայաստանում/i, "price Armenia"],
  [/հայաստանում/i, "Armenia"],
  [/ինչպես կարգավորել/i, "how to configure setup"],
  [/как настроить/i, "how to configure setup"],
  [/լավագույն մուլտֆիլմեր/i, "best animated movies cartoons"],
  [/մուլտֆիլմ/i, "animated cartoons"],
  [/мультфильм/i, "animated cartoons"],
  [/ֆիլմեր հայերենով|հայկական ֆիլմ/i, "Armenian movies cinema"],
  [/թարգմանիչ|թարգմանել/i, "translator translate"],
  [/переводчик|перевести/i, "translator translate"],
  [/ծրագրեր|ծրագիր|ներբեռնել/i, "software download"],
  [/հայլինգո|անգլերեն սովորել/i, "learn English"],
  [/քարտեզ|հասցե|որտեղ է/i, "map location"],
  [/նորություններ|լուրեր/i, "news"],
];

export function detectQueryLang(q: string): string {
  if (/[\u0531-\u058F]/.test(q)) return "hy";
  if (/[\u0400-\u04FF]/.test(q)) return /[ієїґ]/i.test(q) ? "uk" : "ru";
  if (/[\u10A0-\u10FF]/.test(q)) return "ka";
  if (/[\u0370-\u03FF]/.test(q)) return "el";
  if (/[\u0590-\u05FF]/.test(q)) return "he";
  if (/[\u0600-\u06FF]/.test(q)) return /[پچژگ]/.test(q) ? "fa" : "ar";
  if (/[\u3040-\u30FF]/.test(q)) return "ja";
  if (/[\uAC00-\uD7AF]/.test(q)) return "ko";
  if (/[\u4E00-\u9FFF]/.test(q)) return "zh";
  if (/[ğşı]/i.test(q)) return "tr";
  if (/[ßäö]/i.test(q)) return "de";
  if (/[ñ¿¡]/i.test(q)) return "es";
  if (/[éèêçàù]/i.test(q)) return "fr";
  return "en";
}

export function transliterateToLatin(input: string): string | null {
  if (!/[\u0531-\u058F\u0400-\u04FF]/.test(input)) return null;
  let out = input.replace(/ու/gi, "u");
  let res = "";
  for (const ch of out) {
    const low = ch.toLowerCase();
    if (Object.hasOwn(HY_MAP, low)) res += HY_MAP[low];
    else if (Object.hasOwn(RU_MAP, low)) res += RU_MAP[low];
    else res += ch;
  }
  const clean = res.replace(/\s+/g, " ").trim();
  return clean && clean !== input ? clean : null;
}

export function buildEnglishHint(q: string): string | null {
  let out = q;
  let matched = false;
  for (const [re, rep] of PHRASE_HINTS) {
    if (re.test(out)) {
      out = out.replace(re, ` ${rep} `);
      matched = true;
    }
  }
  // Keep any latin words / model numbers (e.g. MikroTik, Samsung S25 Ultra, P0420)
  const latinParts = out.match(/[A-Za-z0-9][A-Za-z0-9._+-]*/g) ?? [];
  if (!matched && !latinParts.length) return null;
  const combined = [...new Set(latinParts)].join(" ").trim();
  return combined.length >= 2 ? combined : null;
}

export function parseQuery(rawInput: string): ParsedQuery {
  const raw = rawInput.replace(/\s+/g, " ").trim().slice(0, 200);
  const siteMatch = raw.match(/(?:^|\s)site:([a-z0-9.-]+\.[a-z]{2,})(?=\s|$)/i);
  const siteFilter = siteMatch ? siteMatch[1].toLowerCase().replace(/^www\./, "") : null;
  const phrases: string[] = [];
  const phraseRe = /"([^"]{2,80})"/g;
  let pm: RegExpExecArray | null;
  while ((pm = phraseRe.exec(raw)) !== null) phrases.push(pm[1].toLowerCase().trim());

  const clean = raw
    .replace(/(?:^|\s)site:[a-z0-9.-]+\.[a-z]{2,}(?=\s|$)/gi, " ")
    .replace(/"/g, " ")
    .replace(/\s+/g, " ")
    .trim() || raw;

  const lang = detectQueryLang(clean);
  const transliterated = transliterateToLatin(clean);
  const englishHint = lang !== "en" ? buildEnglishHint(clean) : null;
  const l = clean.toLowerCase();

  const intents: SearchIntent[] = [];
  let weatherCity: ParsedQuery["weatherCity"] = null;
  if (/(եղանակ|weather|forecast|погод|температур|ջերմաստիճան)/i.test(l)) {
    intents.push("weather");
    const c = WEATHER_CITIES.find((x) => x.match.test(l)) || WEATHER_CITIES[0];
    weatherCity = { name: c.name, lat: c.lat, lon: c.lon };
  }
  if (/(ֆիլմ|կինո|մուլտ|անիմե|դրամա|սերիալ|movie|film|cartoon|anim|anime|series|drama|kinoarm|фил[ь]?м|мульт|сериал|аниме)/i.test(l)) {
    intents.push("movies");
  }
  if (/(ծրագ|բրաուզեր|օֆիս|antivirus|software|app|program|browser|download|windows|linux|скачат|програм|софт)/i.test(l)) {
    intents.push("software");
  }
  if (/(թարգման|translat|перевод|перевест|dict|բառարան)/i.test(l)) {
    intents.push("translate");
  }
  if (/(mikrotik|openwrt|router|vpn|fortinet|unifi|proxmox|truenas|cisco|wireguard|ssh|vlan|firewall|մասնագետ|օգնություն|it support|համակարգչ|սերվեր|настроит|починить|сеть|p0420|obd|diagnostic|կոդը|սխալ)/i.test(l)) {
    intents.push("it_support");
  }
  if (/(անգլերեն|սովորել|դասեր|haylingo|armeng|learn english|grammar|quiz|учить английский)/i.test(l)) {
    intents.push("education");
  }
  if (/(github|javascript|typescript|python|react|nextjs|node\.?js|docker|sql|api|error|exception|code|regex|css|html|p0420|wifi bridge|openwrt|mikrotik)/i.test(l)) {
    intents.push("code");
  }
  if (/(science|research|study|paper|doi|journal|physics|biology|medicine|գիտ|հետազոտ|բժշկ|նյարդ|науч|исслед)/i.test(l)) {
    intents.push("science");
  }
  if (/(news|today|latest|նորություն|լուրեր|новост|сегодня|armenia news|yerevan news)/i.test(l)) {
    intents.push("news");
  }
  if (/(map|maps|location|street|city|address|քարտեզ|հասցե|փողոց|որտեղ է|карта|адрес|где находится)/i.test(l)) {
    intents.push("maps");
  }
  if (/(գին|գներ|արժեք|գնել|խանութ|price|cost|buy|shop|ultra|pro max|iphone|samsung|laptop|цена|купить|стоимость)/i.test(l)) {
    intents.push("shopping");
  }
  if (!intents.length) intents.push("general");

  return { raw, clean, lang, siteFilter, phrases, transliterated, englishHint, intents, weatherCity };
}

export function freshnessBoost(dateStr?: string): number {
  if (!dateStr) return 0;
  const ts = Date.parse(dateStr);
  if (!Number.isFinite(ts)) {
    const yr = Number(dateStr.match(/\b(19|20)\d{2}\b/)?.[0]);
    if (!yr) return 0;
    const ageY = new Date().getFullYear() - yr;
    return ageY <= 1 ? 6 : ageY <= 3 ? 3 : 0;
  }
  const days = (Date.now() - ts) / 86_400_000;
  if (days < 0) return 2;
  if (days <= 7) return 10;
  if (days <= 30) return 7;
  if (days <= 180) return 4;
  if (days <= 365) return 2;
  return 0;
}
