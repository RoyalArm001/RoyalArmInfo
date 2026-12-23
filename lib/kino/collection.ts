import type { KinoItem } from "./catalog";
export type Language = "hy" | "en";
export type Film = KinoItem & { video?: string; minutes?: number };

const films = [
  [
    "spring",
    "WhWc3b3KhnY",
    2019,
    8,
    "Գարուն",
    "Spring",
    "Ֆենթեզի",
    "Fantasy",
    "Հովիվ աղջիկն ու իր շունը բարձրանում են մառախլապատ լեռները՝ արթնացնելու գարունը պահող հին ոգիներին։",
    "A shepherd girl and her dog climb into the mist to wake the ancient spirits that hold the key to spring.",
  ],
  [
    "sintel",
    "eRsGyueVLvQ",
    2010,
    15,
    "Սինթել",
    "Sintel",
    "Արկածային",
    "Adventure",
    "Փոքրիկ վիշապին գտնելու համար Սինթելը հեռանում է ծննդավայրից։ Ճանապարհը նրան տանում է դեպի ձյունածածկ լեռներն ու մի ցավալի գաղտնիք։",
    "Searching for a little dragon, Sintel ventures far from home into snowbound mountains and a painful discovery.",
  ],
  [
    "wing-it",
    "u9lj-c29dxI",
    2023,
    4,
    "Դեպի տիեզերք",
    "Wing It!",
    "Կատակերգություն",
    "Comedy",
    "Գյուտարար կատվի հերթական փորձը շան խաղաղ կեսօրը վերածում է տիեզերական արկածի։",
    "An inventor cat’s latest experiment sends a dog’s quiet afternoon spinning into outer space.",
  ],
  [
    "cosmos-laundromat",
    "Y-rmzh0PI3c",
    2015,
    12,
    "Տիեզերական լվացքատուն",
    "Cosmos Laundromat",
    "Ֆենթեզի",
    "Fantasy",
    "Մի հեռավոր կղզում Ֆրանկ անունով ոչխարին անծանոթն առաջարկում է նոր կյանք։ Ժամանակը հաշվում է նրա վզից կախված ժամացույցը։",
    "On a remote island, a stranger offers Franck the sheep another life. A timer around his neck starts ticking.",
  ],
  [
    "charge",
    "UXqq0ZvbOnk",
    2022,
    4,
    "Լիցք",
    "Charge",
    "Գիտաֆանտաստիկ",
    "Science fiction",
    "Էներգիա փնտրող ծերունին մտնում է ռոբոտների գործարան, որտեղ նրան սպասում է անսպասելի հակառակորդ։",
    "Desperate for power, an old man enters a robot factory and finds an unexpected opponent.",
  ],
  [
    "sprite-fright",
    "_cMxraX_5RE",
    2021,
    11,
    "Անտառի ոգիները",
    "Sprite Fright",
    "Սարսափ",
    "Horror",
    "Անտառում ճամբարած ընկերները հայտնաբերում են, որ տեղացի փոքրիկ արարածները խիստ են վերաբերվում անկոչ հյուրերին։",
    "A group of campers discover just how seriously the forest’s tiny inhabitants take uninvited guests.",
  ],
  [
    "big-buck-bunny",
    "aqz-KE-bpKQ",
    2008,
    10,
    "Մեծ նապաստակը",
    "Big Buck Bunny",
    "Կատակերգություն",
    "Comedy",
    "Երեք չարաճճի կրծողներ խանգարում են հսկա նապաստակի հանգիստը։ Նա որոշում է դաս տալ նրանց։",
    "Three mischievous rodents disturb a giant rabbit’s peaceful morning. He decides to teach them a lesson.",
  ],
  [
    "tears-of-steel",
    "R6MlUcmOul8",
    2012,
    12,
    "Պողպատե արցունքներ",
    "Tears of Steel",
    "Գիտաֆանտաստիկ",
    "Science fiction",
    "Ամստերդամում մի խումբ գիտնականներ փորձում են վերականգնել անցյալի մի պահ՝ ապագան փոխելու համար։",
    "In Amsterdam, a team of scientists tries to recreate a moment from the past to change the future.",
  ],
] as const;

export function collection(lang: Language): Film[] {
  const hy = lang === "hy";
  return films.map(
    ([
      id,
      video,
      year,
      minutes,
      title,
      en,
      genre,
      english,
      summary,
      description,
    ]) => ({
      id,
      video,
      year,
      minutes,
      title: hy ? title : en,
      genre: hy ? genre : english,
      summary: hy ? summary : description,
      poster: "/assets/kino/" + id + ".webp",
      url: "https://www.youtube.com/watch?v=" + video,
      kind: "movie",
      freeWatch: true,
    }),
  );
}
export function filmLink(lang: Language, id?: string) {
  const params = new URLSearchParams();
  if (id) params.set("watch", id);
  if (lang === "en") params.set("lang", "en");
  return params.size ? "?" + params.toString() : "";
}
export const cinemaOrigin = "https://kinoarm.royalarm.uk/";
