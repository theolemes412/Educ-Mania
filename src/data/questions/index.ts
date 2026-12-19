import { AreaId, Difficulty, Question, TermPair } from '../../types/game';
import { TECNOLOGIA_QUESTIONS, TECNOLOGIA_TERMS } from './tecnologia';
import { CONHECIMENTOS_GERAIS_QUESTIONS, CONHECIMENTOS_GERAIS_TERMS } from './conhecimentosGerais';
import { MATEMATICA_QUESTIONS, MATEMATICA_TERMS } from './matematica';
import { SAUDE_QUESTIONS, SAUDE_TERMS } from './saude';
import { ENEM_QUESTIONS_BY_AREA, ENEM_TERMS_BY_AREA } from './enem800';
import { ENEM_ALT_QUESTIONS_BY_AREA, ENEM_ALT_TERMS_BY_AREA } from './enem800Alt';
import { shuffle } from '../../core/utils';

export const QUESTIONS_BY_AREA: Record<AreaId, Question[]> = {
  tecnologia: [...TECNOLOGIA_QUESTIONS, ...ENEM_QUESTIONS_BY_AREA.tecnologia, ...ENEM_ALT_QUESTIONS_BY_AREA.tecnologia],
  'conhecimentos-gerais': [
    ...CONHECIMENTOS_GERAIS_QUESTIONS,
    ...ENEM_QUESTIONS_BY_AREA['conhecimentos-gerais'],
    ...ENEM_ALT_QUESTIONS_BY_AREA['conhecimentos-gerais'],
  ],
  matematica: [...MATEMATICA_QUESTIONS, ...ENEM_QUESTIONS_BY_AREA.matematica, ...ENEM_ALT_QUESTIONS_BY_AREA.matematica],
  saude: [...SAUDE_QUESTIONS, ...ENEM_QUESTIONS_BY_AREA.saude, ...ENEM_ALT_QUESTIONS_BY_AREA.saude],
};

export const TERMS_BY_AREA: Record<AreaId, TermPair[]> = {
  tecnologia: [...TECNOLOGIA_TERMS, ...ENEM_TERMS_BY_AREA.tecnologia, ...ENEM_ALT_TERMS_BY_AREA.tecnologia],
  'conhecimentos-gerais': [
    ...CONHECIMENTOS_GERAIS_TERMS,
    ...ENEM_TERMS_BY_AREA['conhecimentos-gerais'],
    ...ENEM_ALT_TERMS_BY_AREA['conhecimentos-gerais'],
  ],
  matematica: [...MATEMATICA_TERMS, ...ENEM_TERMS_BY_AREA.matematica, ...ENEM_ALT_TERMS_BY_AREA.matematica],
  saude: [...SAUDE_TERMS, ...ENEM_TERMS_BY_AREA.saude, ...ENEM_ALT_TERMS_BY_AREA.saude],
};

export const ALL_QUESTIONS: Question[] = [
  ...QUESTIONS_BY_AREA.tecnologia,
  ...QUESTIONS_BY_AREA['conhecimentos-gerais'],
  ...QUESTIONS_BY_AREA.matematica,
  ...QUESTIONS_BY_AREA.saude,
];

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

// Anti-repeat decks kept per session so every match and every Arcade round draws fresh unseen questions
const usedQuestionIdsByBucket = new Map<string, Set<string>>();

export function resetQuestionDecks(): void {
  usedQuestionIdsByBucket.clear();
}

/**
 * Picks a freshly shuffled batch of questions prioritizing unseen items,
 * matching unit & difficulty, smoothly refilling and cycling the deck once exhausted.
 */
export function selectQuestions(
  area: AreaId,
  unitNumber: number | null,
  difficulty: Difficulty,
  count: number
): Question[] {
  const pool = QUESTIONS_BY_AREA[area] ?? [];
  const bucketKey = `${area}::${unitNumber ?? 'all'}::${difficulty}`;
  let usedSet = usedQuestionIdsByBucket.get(bucketKey);
  if (!usedSet) {
    usedSet = new Set<string>();
    usedQuestionIdsByBucket.set(bucketKey, usedSet);
  }

  // If almost the entire pool for this area has been served, start a clean cycle
  const remainingUnseenCount = pool.filter((q) => !usedSet!.has(q.id)).length;
  if (remainingUnseenCount < count) {
    usedSet.clear();
  }

  const freshFirst = (arr: Question[]) => {
    const unseen = shuffle(arr.filter((q) => !usedSet!.has(q.id)));
    const seen = shuffle(arr.filter((q) => usedSet!.has(q.id)));
    return [...unseen, ...seen];
  };

  const tier1 = freshFirst(pool.filter((q) => (unitNumber ? q.unidade === unitNumber : true) && q.nivel === difficulty));
  const tier2 = freshFirst(pool.filter((q) => (unitNumber ? q.unidade === unitNumber : true) && q.nivel !== difficulty));
  const tier3 = freshFirst(pool.filter((q) => (unitNumber ? q.unidade !== unitNumber : false) && q.nivel === difficulty));
  const tier4 = freshFirst(pool.filter((q) => (unitNumber ? q.unidade !== unitNumber : false) && q.nivel !== difficulty));

  const combined: Question[] = [];
  const picked = new Set<string>();
  for (const q of [...tier1, ...tier2, ...tier3, ...tier4]) {
    if (!picked.has(q.id)) {
      picked.add(q.id);
      usedSet.add(q.id);
      combined.push(q);
      if (combined.length >= count) break;
    }
  }

  // Shuffle final order AND option order on every run so players cannot memorize position or sequence
  return shuffle(combined).map((q) => randomizeOptions(q));
}

export function selectShuffledTerms(area: AreaId, count?: number): TermPair[] {
  const list = shuffle([...(TERMS_BY_AREA[area] ?? [])]);
  return count ? list.slice(0, count) : list;
}

export function randomizeOptions(q: Question): Question {
  const tagged = q.alternativas.map((text, idx) => ({ text, isCorrect: idx === q.correta }));
  const mixed = shuffle(tagged);
  return {
    ...q,
    alternativas: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
    correta: mixed.findIndex((t) => t.isCorrect),
  };
}

