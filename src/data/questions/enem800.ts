import rawBank from './enem800Raw.json';
import { AreaId, Difficulty, Question, TermPair } from '../../types/game';

interface RawEnemItem {
  id: string;
  tema: string;
  assunto: string;
  pergunta: string;
  resposta: string;
  dificuldade: 'facil' | 'media' | 'dificil';
  tamanho: 'curta' | 'grande';
  tipo: 'direta' | 'aplicacao' | 'compreensao' | 'analise' | 'objetiva';
}

interface RawEnemBank {
  perguntas: RawEnemItem[];
}

const TEMA_TO_AREA: Record<string, AreaId> = {
  tecnologia: 'tecnologia',
  'conhecimentos gerais': 'conhecimentos-gerais',
  'matemática (conceitos)': 'matematica',
  'saúde e bem estar': 'saude',
};

const DIFF_TO_LEVEL: Record<RawEnemItem['dificuldade'], Difficulty> = {
  facil: 'facil',
  media: 'medio',
  dificil: 'dificil',
};

function seededPick<T>(arr: T[], count: number, seed: number): T[] {
  const copy = [...arr];
  let s = seed >>> 0;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, count);
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function capFirst(text: string): string {
  const t = text.trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function trimSentence(text: string, maxLen = 110): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]+$/, '') + '…';
}

function cleanDefinitionWithoutTerm(def: string, term: string): string {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^\\s*(?:o\\s+|a\\s+|os\\s+|as\\s+|um\\s+|uma\\s+|no\\s+|na\\s+)?${escaped}\\b[\\s,:–—-]*`, 'i');
  let out = def.replace(re, '').trim();
  out = out.replace(/^é\s+/i, '').trim();
  return capFirst(out || def);
}

function buildEnemData() {
  const items = (rawBank as RawEnemBank).perguntas ?? [];
  const byAreaAndType = new Map<string, RawEnemItem[]>();
  const subjectsByArea = new Map<AreaId, string[]>();
  const subjectDefByArea = new Map<AreaId, Map<string, string>>();

  for (const item of items) {
    const area = TEMA_TO_AREA[item.tema];
    if (!area) continue;
    const key = `${area}::${item.tipo}`;
    const list = byAreaAndType.get(key) ?? [];
    list.push(item);
    byAreaAndType.set(key, list);

    if (!subjectsByArea.has(area)) subjectsByArea.set(area, []);
    if (!subjectDefByArea.has(area)) subjectDefByArea.set(area, new Map());
    const defMap = subjectDefByArea.get(area)!;
    if (!defMap.has(item.assunto)) {
      subjectsByArea.get(area)!.push(item.assunto);
      defMap.set(item.assunto, item.resposta);
    }
  }

  const questionsByArea: Record<AreaId, Question[]> = {
    tecnologia: [],
    'conhecimentos-gerais': [],
    matematica: [],
    saude: [],
  };

  const termsByArea: Record<AreaId, TermPair[]> = {
    tecnologia: [],
    'conhecimentos-gerais': [],
    matematica: [],
    saude: [],
  };

  // Build TermPairs for all 40 unique subjects per area
  (['tecnologia', 'conhecimentos-gerais', 'matematica', 'saude'] as AreaId[]).forEach((area) => {
    const defMap = subjectDefByArea.get(area);
    if (!defMap) return;
    let idx = 1;
    defMap.forEach((def, assunto) => {
      termsByArea[area].push({
        id: `enem-term-${area}-${idx++}`,
        area,
        termo: capFirst(assunto),
        definicao: def,
        dica: `Conceito de nível ENEM/concursos (${assunto.length} caracteres).`,
      });
    });
  });

  // Assign subjects across Units 1..6 evenly inside each area
  const subjectUnitMap = new Map<string, number>();
  (['tecnologia', 'conhecimentos-gerais', 'matematica', 'saude'] as AreaId[]).forEach((area) => {
    const list = subjectsByArea.get(area) ?? [];
    list.forEach((subj, idx) => {
      subjectUnitMap.set(`${area}::${subj}`, (idx % 6) + 1);
    });
  });

  for (const item of items) {
    const area = TEMA_TO_AREA[item.tema];
    if (!area) continue;
    const seed = hashStr(item.id);
    const nivel = DIFF_TO_LEVEL[item.dificuldade];
    const unidade = subjectUnitMap.get(`${area}::${item.assunto}`) ?? 1;
    const allSubjects = (subjectsByArea.get(area) ?? []).filter((s) => s !== item.assunto);
    const sameTypePool = (byAreaAndType.get(`${area}::${item.tipo}`) ?? []).filter(
      (p) => p.assunto !== item.assunto
    );

    let enunciado = item.pergunta;
    let correctText = item.resposta;
    let distractors: string[] = [];

    if (item.tipo === 'direta') {
      // Crisp concept identification from definition — great for Racing, Invaders, Pong, Quiz!
      const clue = trimSentence(cleanDefinitionWithoutTerm(item.resposta, item.assunto), 145);
      enunciado = `Qual conceito corresponde à definição: "${clue}"?`;
      correctText = capFirst(item.assunto);
      distractors = seededPick(allSubjects, 3, seed).map(capFirst);
    } else if (item.tipo === 'aplicacao') {
      // Crisp concept identification from real-world context
      const clue = trimSentence(item.resposta, 150);
      enunciado = `A qual conceito se refere esta situação: "${clue}"?`;
      correctText = capFirst(item.assunto);
      distractors = seededPick(allSubjects, 3, seed + 17).map(capFirst);
    } else if (item.tipo === 'objetiva') {
      enunciado = item.pergunta;
      correctText = trimSentence(cleanDefinitionWithoutTerm(item.resposta, item.assunto), 118);
      distractors = seededPick(sameTypePool, 3, seed + 31).map((p) =>
        trimSentence(cleanDefinitionWithoutTerm(p.resposta, p.assunto), 118)
      );
    } else if (item.tipo === 'analise') {
      enunciado = `Ao avaliar uma situação sobre ${item.assunto}, qual princípio deve orientar a análise?`;
      correctText = trimSentence(
        item.resposta.replace(/^A análise deve considerar a definição e os limites do conceito:\s*/i, ''),
        120
      );
      distractors = seededPick(sameTypePool, 3, seed + 53).map((p) =>
        trimSentence(
          p.resposta.replace(/^A análise deve considerar a definição e os limites do conceito:\s*/i, ''),
          120
        )
      );
    } else {
      // compreensao
      enunciado = `Qual afirmação explica corretamente a importância de ${item.assunto}?`;
      const parts = item.resposta.split('. ');
      const concise = parts.length > 1 ? parts.slice(0, 2).join('. ') : item.resposta;
      correctText = trimSentence(cleanDefinitionWithoutTerm(concise, item.assunto), 122);
      distractors = seededPick(sameTypePool, 3, seed + 71).map((p) => {
        const ps = p.resposta.split('. ');
        const c = ps.length > 1 ? ps.slice(0, 2).join('. ') : p.resposta;
        return trimSentence(cleanDefinitionWithoutTerm(c, p.assunto), 122);
      });
    }

    // Guarantee exactly 4 unique non-empty options
    const cleanDistractors = Array.from(new Set(distractors.filter((d) => d && d !== correctText)));
    while (cleanDistractors.length < 3) {
      const extra = capFirst(allSubjects[(cleanDistractors.length + seed) % allSubjects.length] ?? 'Conceito geral');
      if (extra !== correctText && !cleanDistractors.includes(extra)) {
        cleanDistractors.push(extra);
      } else {
        cleanDistractors.push(`Alternativa ${cleanDistractors.length + 1}`);
      }
    }

    const pos = seed % 4;
    const alts: string[] = [...cleanDistractors.slice(0, 3)];
    alts.splice(pos, 0, correctText);

    questionsByArea[area].push({
      id: `enem-${item.id.toLowerCase()}`,
      area,
      unidade,
      subtopico: capFirst(item.assunto),
      nivel,
      enunciado,
      alternativas: [alts[0], alts[1], alts[2], alts[3]],
      correta: pos,
      dica: `Relacionado ao tema "${capFirst(item.assunto)}" (${item.tipo}).`,
      explicacao: item.resposta,
      termo: capFirst(item.assunto),
      definicaoCurta: trimSentence(item.resposta, 100),
      pontos: nivel === 'facil' ? 100 : nivel === 'medio' ? 150 : 200,
    });
  }

  return { questionsByArea, termsByArea };
}

const BUILT = buildEnemData();
export const ENEM_QUESTIONS_BY_AREA = BUILT.questionsByArea;
export const ENEM_TERMS_BY_AREA = BUILT.termsByArea;
export const ENEM_ALL_QUESTIONS: Question[] = [
  ...BUILT.questionsByArea.tecnologia,
  ...BUILT.questionsByArea['conhecimentos-gerais'],
  ...BUILT.questionsByArea.matematica,
  ...BUILT.questionsByArea.saude,
];
