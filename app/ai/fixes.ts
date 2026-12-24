// High-confidence typo fixes + fast local Damerau-Levenshtein fuzzy matcher
// shared by the browser (instant autocorrect while typing) and server search.
export const FIXES: Record<string, string> = {
  // Armenian typos
  որոման: "որոնման",
  որոնաման: "որոնման",
  որոնմամ: "որոնման",
  ինֆորմացիաա: "ինֆորմացիա",
  ինֆորմացա: "ինֆորմացիա",
  հայասատան: "Հայաստան",
  հայստան: "Հայաստան",
  հայաստն: "Հայաստան",
  երեվան: "Երևան",
  երևն: "Երևան",
  երեւան: "Երևան",
  գյումրը: "Գյումրի",
  տիեզեք: "տիեզերք",
  պատմույուն: "պատմություն",
  շաունակություն: "շարունակություն",
  շաորւնակույուն: "շարունակություն",
  եղանկ: "եղանակ",
  եղանակաին: "եղանակային",
  անբողջական: "ամբողջական",
  անբողջ: "ամբողջ",
  աշխաորւոմ: "աշխարհում",
  աշխարում: "աշխարհում",
  աշխար: "աշխարհ",
  հավաստույուն: "հավաստիություն",
  ֆունկիցա: "ֆունկցիա",
  ֆունկցա: "ֆունկցիա",
  թարգմանչ: "թարգմանիչ",
  թրգմանչական: "թարգմանչական",
  թարգմանույուն: "թարգմանություն",
  դռամա: "դրամա",
  դռամաներ: "դրամաներ",
  մուլտֆիլմր: "մուլտֆիլմեր",
  կոնո: "կինո",
  սիփա: "Սիփան",
  դանելյան: "Դանիելյան",
  դնաիելյան: "Դանիելյան",
  // English / brand / tech typos
  dnaielyan: "Danielyan",
  danielya: "Danielyan",
  danelyan: "Danielyan",
  spian: "Sipan",
  royalm: "RoyalArm",
  royalarmm: "RoyalArm",
  royalar: "RoyalArm",
  kinoam: "KinoArm",
  knoarm: "KinoArm",
  hayling: "HayLingo",
  armneia: "Armenia",
  armenai: "Armenia",
  yervan: "Yerevan",
  yerevn: "Yerevan",
  gogle: "Google",
  gooogle: "Google",
  goole: "Google",
  youutbe: "YouTube",
  youtbe: "YouTube",
  chrom: "Chrome",
  chorme: "Chrome",
  firefx: "Firefox",
  firfox: "Firefox",
  windwos: "Windows",
  widnows: "Windows",
  linxu: "Linux",
  ubunutu: "Ubuntu",
  mikrotk: "MikroTik",
  mirkotik: "MikroTik",
  proxmoc: "Proxmox",
  promox: "Proxmox",
  trunas: "TrueNAS",
  fortint: "Fortinet",
  tailscal: "Tailscale",
  cloudflar: "Cloudflare",
  transalte: "translate",
  translater: "translator",
  scince: "science",
  sience: "science",
  climte: "climate",
  wether: "weather",
  weahter: "weather",
  teh: "the",
  recieve: "receive",
  definately: "definitely",
  seperate: "separate",
  goverment: "government",
  enviroment: "environment",
  wikipeda: "wikipedia",
  wikpedia: "Wikipedia",
  javscript: "JavaScript",
  javascirpt: "JavaScript",
  typescirpt: "TypeScript",
  pyhton: "Python",
  pytohn: "Python",
  downlaod: "download",
  softwrae: "software",
  sofware: "software",
  antivrius: "antivirus",
  broswer: "browser",
  movis: "movies",
  carton: "cartoon",
  cartons: "cartoons",
  // Russian typos
  ереван: "Ереван",
  армения: "Армения",
  погада: "погода",
  переводчк: "переводчик",
  даниеля: "Даниелян",
  мультфилм: "мультфильм",
  скачат: "скачать",
  програмы: "программы",
};

const FUZZY_VOCAB = [
  "Sipan", "Danielyan", "RoyalArm", "KinoArm", "HayLingo", "Armenia", "Yerevan",
  "Google", "Gmail", "YouTube", "Chrome", "Firefox", "Brave", "Edge", "Windows",
  "Linux", "Ubuntu", "Android", "MikroTik", "UniFi", "OpenWrt", "Fortinet",
  "Proxmox", "TrueNAS", "Docker", "Cloudflare", "Tailscale", "Python",
  "JavaScript", "TypeScript", "Wikipedia", "GitHub", "Translate", "Translator",
  "Weather", "Science", "Software", "Download", "Antivirus", "Browser",
  "Movies", "Cartoons", "Animation", "Drama", "Anime", "Series", "Network",
  "Firewall", "Blender", "VLC", "Telegram", "Discord", "Photoshop",
  "Սիփան", "Դանիելյան", "Հայաստան", "Երևան", "Գյումրի", "եղանակ", "որոնում",
  "թարգմանիչ", "ծրագրեր", "կինո", "ֆիլմեր", "մուլտֆիլմեր", "դրամա", "անիմե",
  "Сипан", "Даниелян", "Армения", "Ереван", "погода", "переводчик", "фильмы",
  "мультфильмы", "программы", "поиск",
];

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

export function isKnownTerm(word: string, extraWords: string[] = []): boolean {
  const lw = word.toLowerCase();
  if (Object.values(FIXES).some((v) => v.toLowerCase() === lw)) return true;
  if (FUZZY_VOCAB.some((v) => v.toLowerCase() === lw)) return true;
  return extraWords.some((v) => v.toLowerCase() === lw);
}

export function autocorrect(text: string): string {
  return text.replace(/\p{L}+/gu, (w) => {
    const hit = FIXES[w.toLowerCase()];
    if (!hit) return w;
    return w[0] !== w[0].toLowerCase() ? hit[0].toUpperCase() + hit.slice(1) : hit;
  });
}

export function suggestFuzzyCorrection(text: string, extraWords: string[] = []): string | null {
  const vocab = extraWords.length ? [...FUZZY_VOCAB, ...extraWords] : FUZZY_VOCAB;
  const lowerVocab = new Map<string, string>();
  for (const v of vocab) {
    const k = v.toLowerCase();
    if (!lowerVocab.has(k)) lowerVocab.set(k, v);
  }
  let changed = false;
  const out = text.replace(/\p{L}{4,}/gu, (word) => {
    const lw = word.toLowerCase();
    if (lowerVocab.has(lw) || FIXES[lw]) {
      const fixed = FIXES[lw];
      if (fixed && fixed.toLowerCase() !== lw) {
        changed = true;
        return fixed;
      }
      return word;
    }
    const maxDist = lw.length >= 8 ? 2 : 1;
    let bestWord = word;
    let bestDist = maxDist + 1;
    for (const [candL, candOrig] of lowerVocab) {
      if (Math.abs(candL.length - lw.length) > maxDist) continue;
      if (candL[0] !== lw[0] && candL[1] !== lw[1]) continue;
      const d = damerauLevenshtein(lw, candL);
      if (d > 0 && d < bestDist) {
        bestDist = d;
        bestWord = candOrig;
      }
    }
    if (bestWord !== word) changed = true;
    return bestWord;
  });
  return changed && out.toLowerCase() !== text.toLowerCase() ? out : null;
}
