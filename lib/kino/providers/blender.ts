import { cleanText, type CatalogProvider, type ImportedItem } from "./types";

const origin = "https://studio.blender.org";
const translations: Record<string, [string, string]> = {
  singularity: ["Եզակիություն", "Տիեզերական արկած՝ գեղանկարչական ոճով։"],
  "coffee-run": ["Սուրճի հետևից", "Մի բաժակ սուրճը երիտասարդ կնոջը վերադարձնում է անցյալի հուշերին։"],
  hero: ["Հերոսը", "Անսովոր հերոսն անսպասելի փորձության է բախվում։"],
  dailydweebs: ["Փոքրիկ տարօրինակները", "Մի փոքրիկ շան առօրյան լի է զավեշտալի անակնկալներով։"],
  "agent-327": ["Գործակալ 327", "Գաղտնի գործակալը վարսավիրանոցում հայտնվում է ծուղակի մեջ։"],
  "caminandes-3": ["Կամինանդես 3", "Կորոն ու փոքրիկ պինգվինը պայքարում են ձմռան վերջին համեղ պատառի համար։"],
  "glass-half": ["Կիսատ բաժակ", "Երկու արվեստասեր փորձում են համաձայնության գալ պատկերասրահում։"],
  "caminandes-2": ["Կամինանդես 2", "Կորոյի ու հյութեղ կանաչ բույսի միջև էլեկտրական ցանկապատ է։"],
  "elephants-dream": ["Փղերի երազը", "Երկու ուղեկից տարբեր կերպ են ընկալում իրենց շրջապատող հսկա մեխանիզմը։"],
};

async function html(path: string) {
  const res = await fetch(origin + path, {
    signal: AbortSignal.timeout(10000), redirect: "error", cache: "no-store",
    headers: { "User-Agent": "KinoArmCatalog/2.0 (+https://kinoarm.royalarm.uk)" },
  });
  if (!res.ok) throw new Error("Blender Studio HTTP " + res.status);
  return res.text();
}

export const blenderProvider: CatalogProvider = {
  slug: "blender-open",
  name: "Blender Studio",
  requiresKey: false,
  isConfigured: () => true,
  async discover() {
    const listing = await html("/films/");
    const items: ImportedItem[] = [];
    for (const card of listing.split('class="cards-item-content"').slice(1, 51)) {
      const project = card.split("</a>")[0];
      const slug = project.match(/href="\/projects\/([\w-]+)\/"/)?.[1];
      const year = Number(project.match(/class="badge">\s*(\d{4})/)?.[1]);
      if (!slug || !year || year > new Date().getFullYear()) continue;
      await new Promise(resolve => setTimeout(resolve, 250));
      const page = await html("/projects/" + slug + "/").catch(() => "");
      const id = page.match(/data-video="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})\b/)?.[1];
      const title = cleanText(page.match(/property="og:title" content="([^"]+)"/)?.[1], 140).replace(/ - Blender Studio$/, "");
      const poster = page.match(/property="og:image" content="(https:\/\/studio\.blender\.org\/files\/public\/[^"]+)"/)?.[1];
      if (!id || !poster || !title) continue;
      const local = translations[slug];
      items.push({
        provider_slug: "blender-open", external_id: slug, media_type: "movie",
        title_en: title, title_hy: local?.[0] || title, original_title: title,
        description_en: cleanText(page.match(/property="og:description" content="([^"]+)"/)?.[1]),
        description_hy: local?.[1] || "", release_year: year,
        category: slug === "tears-of-steel" ? "movie" : "cartoon",
        poster_url: poster, backdrop_url: poster, languages: ["en"],
        genres: slug === "tears-of-steel" ? ["sci-fi", "short"] : ["animation", "short"],
        sources: [{
          label: "Blender Studio (YouTube)", source_type: "embed", language: "en", quality: "Auto", priority: 1,
          url: "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&modestbranding=1",
        }],
      });
    }
    if (!items.length) throw new Error("No released films with official players found on Blender Studio");
    return items;
  },
};
