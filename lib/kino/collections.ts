import type { Lang, MediaCard } from "./types";

export interface KinoCollection {
  slug: string;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  badge: string;
  accent: string;
  match: (item: MediaCard) => boolean;
}

export const KINO_COLLECTIONS: KinoCollection[] = [
  {
    slug: "family-kids",
    badge: "0+",
    accent: "#10b981",
    title: {
      hy: "Ընտանեկան և մանկական մուլտֆիլմեր",
      en: "Family & Kids Cartoons",
      ru: "Семейные и детские мультфильмы",
    },
    subtitle: {
      hy: "Բարի, զվարճալի և անվտանգ անիմացիոն ֆիլմեր բոլոր տարիքների համար։",
      en: "Lighthearted animated shorts suitable for all ages.",
      ru: "Добрые и весёлые мультфильмы для всей семьи.",
    },
    match: (item) =>
      item.age_rating === "0+" ||
      (item.category === "cartoon" && item.genres.some((g) => g.slug === "family")),
  },
  {
    slug: "dramas-stories",
    badge: "DRAMA",
    accent: "#6366f1",
    title: {
      hy: "Դրամաներ և խորիմաստ պատմություններ",
      en: "Dramas & Deep Stories",
      ru: "Драмы и глубокие истории",
    },
    subtitle: {
      hy: "Հուզիչ դրամաներ, փիլիսոփայական ֆանտաստիկա և մթնոլորտային պատմություններ։",
      en: "Atmospheric drama, fantasy, and thought-provoking storytelling.",
      ru: "Атмосферные драмы, фантастика и выразительные истории.",
    },
    match: (item) => item.genres.some((g) => g.slug === "drama"),
  },
  {
    slug: "action-adventure",
    badge: "ACTION",
    accent: "#f97316",
    title: {
      hy: "Արկածային և մարտաֆիլմեր",
      en: "Action & Adventure",
      ru: "Экшн и приключения",
    },
    subtitle: {
      hy: "Դինամիկ գիտաֆանտաստիկա, մարտաֆիլմեր և արկածային ֆիլմեր։",
      en: "Fast-paced sci-fi, action, and adventure picks.",
      ru: "Динамичная фантастика, боевики и приключения.",
    },
    match: (item) =>
      item.genres.some((g) => g.slug === "action" || g.slug === "adventure" || g.slug === "sci-fi"),
  },
  {
    slug: "dark-fantasy",
    badge: "12+ / 16+",
    accent: "#e11d48",
    title: {
      hy: "Մռայլ ֆենթըզի և թրիլլեր",
      en: "Dark Fantasy & Thrills",
      ru: "Тёмное фэнтези и триллеры",
    },
    subtitle: {
      hy: "Ավելի մեծ տարիքային խմբի համար նախատեսված լարված և ֆենթըզի աշխատանքներ։",
      en: "Moody fantasy and horror-leaning animated films for older viewers.",
      ru: "Мрачное фэнтези и напряжённые ленты для старших зрителей.",
    },
    match: (item) =>
      item.age_rating === "16+" ||
      item.genres.some((g) => g.slug === "horror" || g.slug === "fantasy"),
  },
  {
    slug: "all-animations",
    badge: "ALBUM",
    accent: "#0ea5e9",
    title: {
      hy: "Բոլոր մուլտֆիլմերը մեկ ալբոմում",
      en: "Complete Animation Album",
      ru: "Весь альбом анимации",
    },
    subtitle: {
      hy: "Բաց լիցենզիայով հասանելի բոլոր մուլտֆիլմերն ու անիմե ֆիլմերը։",
      en: "Every verified open-license animated film and anime short in one place.",
      ru: "Все доступные анимационные и аниме-ленты в одном альбоме.",
    },
    match: (item) =>
      item.category === "cartoon" ||
      item.category === "anime" ||
      item.genres.some((g) => g.slug === "animation"),
  },
];

export const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"] as const;
