import "server-only";
import {
  CEFR_CURATED_LESSONS,
  CEFR_CURATED_VOCABULARY,
  CEFR_PROJECT_TARGETS,
  CefrLevel,
  CefrVocabEntry,
  HAYLINGO_SECTIONS,
} from "../../features/armeng/data/cefr-expanded";
import { VOCABULARY_ITEMS } from "../../features/armeng/data/vocabulary";
import { LESSONS_DATA } from "../../features/armeng/data/lessons";
import { callMainDb, isMainDbConfigured } from "../main-db";

export interface Sm2CardState {
  intervalDays: number;
  repetitions: number;
  easeFactor: number;
  nextReviewAt: number;
}

/**
 * Standard SM-2 Spaced Repetition calculation (quality 0..5).
 */
export function computeSm2Review(prev: Partial<Sm2CardState> | null | undefined, quality: number, now = Date.now()): Sm2CardState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let reps = Number(prev?.repetitions ?? 0);
  let interval = Number(prev?.intervalDays ?? 0);
  let ef = Number(prev?.easeFactor ?? 2.5);

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * ef);
    reps += 1;
  }

  ef = Math.max(1.3, Number((ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)));
  return {
    intervalDays: interval,
    repetitions: reps,
    easeFactor: ef,
    nextReviewAt: now + interval * 24 * 60 * 60 * 1000,
  };
}

export function computeAdaptiveLevel(args: {
  currentLevel: CefrLevel;
  accuracyPct: number;
  completedLessons: number;
}): { recommendedLevel: CefrLevel; action: "level_up" | "reinforce" | "stay"; reasonHy: string } {
  const order: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const idx = Math.max(0, order.indexOf(args.currentLevel));
  if (args.accuracyPct >= 85 && args.completedLessons >= 5 && idx < order.length - 1) {
    const next = order[idx + 1];
    return {
      recommendedLevel: next,
      action: "level_up",
      reasonHy: `Ձեր ճշգրտությունը ${args.accuracyPct}% է — պատրաստ եք անցնել ${next} մակարդակ։`,
    };
  }
  if (args.accuracyPct > 0 && args.accuracyPct < 55 && idx > 0) {
    const prev = order[idx - 1];
    return {
      recommendedLevel: prev,
      action: "reinforce",
      reasonHy: `Ճշգրտությունը ${args.accuracyPct}% է — խորհուրդ է տրվում ամրապնդել ${prev} հիմքերը։`,
    };
  }
  return {
    recommendedLevel: args.currentLevel,
    action: "stay",
    reasonHy: `Շարունակեք ամրապնդել ${args.currentLevel} մակարդակը և կրկնել SM-2 քարտերը։`,
  };
}

function legacyVocabAsCefr(): CefrVocabEntry[] {
  return VOCABULARY_ITEMS.map((v) => ({
    id: v.id,
    word: v.word,
    armenian: v.armenian,
    russian: "",
    pronunciation: v.pronunciation || "",
    ipa: "",
    exampleEn: v.exampleEn || "",
    exampleHy: v.exampleAm || "",
    exampleRu: "",
    level: (["A1", "A2", "B1", "B2", "C1", "C2"].includes(v.level) ? v.level : "A1") as CefrLevel,
    category: (v.category === "IT և Ցանցեր" ? "IT English" : v.category === "Ճանապարհորդություն" ? "Travel English" : v.category === "Աշխատանք" ? "Business English" : "Vocabulary") as CefrVocabEntry["category"],
  }));
}

export async function getMergedCurriculum(filters: {
  level?: string;
  category?: string;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  const builtInMap = new Map<string, CefrVocabEntry>();
  for (const item of [...legacyVocabAsCefr(), ...CEFR_CURATED_VOCABULARY]) {
    const key = `${item.word.toLowerCase()}::${item.level}`;
    builtInMap.set(key, item);
  }

  let dbVocabCount = 0;
  let dbLessonCount = 0;
  let dbConnected = false;
  let dbLessons: Record<string, unknown>[] = [];

  if (isMainDbConfigured()) {
    try {
      const [vRes, lRes] = await Promise.all([
        callMainDb("haylingo.vocab.list", { limit: 500, offset: 0 }),
        callMainDb("haylingo.lessons.list", { limit: 300 }),
      ]);
      dbConnected = true;
      dbVocabCount = Number(vRes?.total ?? 0);
      const dbItems = Array.isArray(vRes?.items) ? (vRes.items as Record<string, unknown>[]) : [];
      for (const r of dbItems) {
        const lvl = String(r.level || "A1") as CefrLevel;
        const entry: CefrVocabEntry = {
          id: String(r.id),
          word: String(r.word),
          armenian: String(r.armenian),
          russian: String(r.russian || ""),
          pronunciation: String(r.pronunciation || ""),
          ipa: String(r.ipa || ""),
          exampleEn: String(r.example_en || ""),
          exampleHy: String(r.example_hy || ""),
          exampleRu: String(r.example_ru || ""),
          level: lvl,
          category: String(r.category || "Vocabulary") as CefrVocabEntry["category"],
          audioUrl: String(r.audio_url || "") || undefined,
        };
        builtInMap.set(`${entry.word.toLowerCase()}::${entry.level}`, entry);
      }
      dbLessons = Array.isArray(lRes?.lessons) ? (lRes.lessons as Record<string, unknown>[]) : [];
      dbLessonCount = dbLessons.length;
    } catch {
      dbConnected = false;
    }
  }

  const allVocab = Array.from(builtInMap.values());
  const byLevel: Record<CefrLevel, { words: number; targetWords: number; lessons: number; targetLessons: number }> = {
    A1: { words: 0, targetWords: CEFR_PROJECT_TARGETS.A1.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.A1.targetLessons },
    A2: { words: 0, targetWords: CEFR_PROJECT_TARGETS.A2.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.A2.targetLessons },
    B1: { words: 0, targetWords: CEFR_PROJECT_TARGETS.B1.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.B1.targetLessons },
    B2: { words: 0, targetWords: CEFR_PROJECT_TARGETS.B2.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.B2.targetLessons },
    C1: { words: 0, targetWords: CEFR_PROJECT_TARGETS.C1.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.C1.targetLessons },
    C2: { words: 0, targetWords: CEFR_PROJECT_TARGETS.C2.targetWords, lessons: 0, targetLessons: CEFR_PROJECT_TARGETS.C2.targetLessons },
  };
  for (const w of allVocab) {
    if (byLevel[w.level]) byLevel[w.level].words += 1;
  }

  const allLessons = [
    ...LESSONS_DATA.map((l) => ({
      id: l.id,
      slug: l.id,
      titleEn: l.titleEn || l.titleAm,
      titleHy: l.titleAm || l.titleEn,
      titleRu: "",
      section: l.categoryId || "Daily Lessons",
      level: (["A1", "A2", "B1", "B2", "C1", "C2"].includes(l.level) ? l.level : "A1") as CefrLevel,
      summaryHy: l.descriptionAm || "",
      source: "builtin",
    })),
    ...CEFR_CURATED_LESSONS.map((l) => ({ ...l, source: "cefr_curated" })),
    ...dbLessons.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      titleEn: String(r.title_en),
      titleHy: String(r.title_hy),
      titleRu: String(r.title_ru || ""),
      section: String(r.section || "Daily Lessons"),
      level: String(r.level || "A1") as CefrLevel,
      summaryHy: String(r.summary_hy || ""),
      source: "mysql",
    })),
  ];

  for (const l of allLessons) {
    if (byLevel[l.level]) byLevel[l.level].lessons += 1;
  }

  const q = (filters.q || "").trim().toLowerCase();
  const filteredVocab = allVocab.filter((w) => {
    if (filters.level && w.level !== filters.level) return false;
    if (filters.category && w.category !== filters.category) return false;
    if (q && !(w.word.toLowerCase().includes(q) || w.armenian.toLowerCase().includes(q) || w.russian.toLowerCase().includes(q))) {
      return false;
    }
    return true;
  });

  const filteredLessons = allLessons.filter((l) => {
    if (filters.level && l.level !== filters.level) return false;
    if (filters.category && l.section !== filters.category) return false;
    if (q && !(l.titleEn.toLowerCase().includes(q) || l.titleHy.toLowerCase().includes(q))) return false;
    return true;
  });

  const offset = Math.max(0, Number(filters.offset || 0));
  const limit = Math.max(1, Math.min(250, Number(filters.limit || 100)));

  return {
    dbConnected,
    dbVocabCount,
    dbLessonCount,
    sections: [...HAYLINGO_SECTIONS],
    totals: {
      vocabulary: allVocab.length,
      lessons: allLessons.length,
      targetVocabulary: 15000,
      targetLessons: 1400,
    },
    byLevel,
    vocabulary: filteredVocab.slice(offset, offset + limit),
    vocabularyFilteredTotal: filteredVocab.length,
    lessons: filteredLessons.slice(0, 200),
    lessonsFilteredTotal: filteredLessons.length,
  };
}
