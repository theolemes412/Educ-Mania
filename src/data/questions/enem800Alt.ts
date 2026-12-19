import rawBank from './enem800AltRaw.json';
import { AreaId, Difficulty, Question, TermPair } from '../../types/game';

interface RawAltOption {
  letra: 'A' | 'B' | 'C' | 'D';
  texto: string;
}

interface RawEnemAltItem {
  id: string;
  tema: string;
  assunto: string;
  pergunta: string;
  alternativas: RawAltOption[];
  resposta_correta: 'A' | 'B' | 'C' | 'D';
  gabarito: string;
  explicacao: string;
  dificuldade: 'facil' | 'media' | 'dificil';
  tamanho?: 'curta' | 'grande';
  tipo?: string;
}

interface RawEnemAltBank {
  perguntas: RawEnemAltItem[];
}

const TEMA_TO_AREA: Record<string, AreaId> = {
  tecnologia: 'tecnologia',
  'conhecimentos gerais': 'conhecimentos-gerais',
  'matemática (conceitos)': 'matematica',
  'saúde e bem estar': 'saude',
};

const DIFF_TO_LEVEL: Record<RawEnemAltItem['dificuldade'], Difficulty> = {
  facil: 'facil',
  media: 'medio',
  dificil: 'dificil',
};

const AREA_ORDER: AreaId[] = ['tecnologia', 'conhecimentos-gerais', 'matematica', 'saude'];

function capFirst(text: string): string {
  const t = text.trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function trimSentence(text: string, maxLen = 100): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]+$/, '') + '…';
}

function sanitizeId(rawId: string): string {
  return rawId
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildEnemAltData() {
  const items = (rawBank as RawEnemAltBank).perguntas ?? [];
  const subjectsByArea = new Map<AreaId, string[]>();
  const subjectInfoByArea = new Map<AreaId, Map<string, { explicacao: string; gabarito: string }>>();

  for (const item of items) {
    const area = TEMA_TO_AREA[item.tema];
    if (!area) continue;

    if (!subjectsByArea.has(area)) subjectsByArea.set(area, []);
    if (!subjectInfoByArea.has(area)) subjectInfoByArea.set(area, new Map());

    const infoMap = subjectInfoByArea.get(area)!;
    if (!infoMap.has(item.assunto)) {
      subjectsByArea.get(area)!.push(item.assunto);
      infoMap.set(item.assunto, {
        explicacao: item.explicacao,
        gabarito: item.gabarito,
      });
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

  // Build 1 TermPair per unique subject (80 total: 20 per area)
  AREA_ORDER.forEach((area) => {
    const infoMap = subjectInfoByArea.get(area);
    if (!infoMap) return;
    let idx = 1;
    infoMap.forEach((info, assunto) => {
      termsByArea[area].push({
        id: `enem2-term-${area}-${idx++}`,
        area,
        termo: capFirst(assunto),
        definicao: info.explicacao,
        dica: `Conceito essencial de nível ENEM/concursos (${assunto.length} caracteres).`,
      });
    });
  });

  // Spread subjects evenly across Units 1..6 inside each area
  const subjectUnitMap = new Map<string, number>();
  AREA_ORDER.forEach((area) => {
    const list = subjectsByArea.get(area) ?? [];
    list.forEach((subj, idx) => {
      subjectUnitMap.set(`${area}::${subj}`, (idx % 6) + 1);
    });
  });

  for (const item of items) {
    const area = TEMA_TO_AREA[item.tema];
    if (!area || !Array.isArray(item.alternativas) || item.alternativas.length !== 4) continue;

    const nivel = DIFF_TO_LEVEL[item.dificuldade] ?? 'medio';
    const unidade = subjectUnitMap.get(`${area}::${item.assunto}`) ?? 1;
    const altTexts = item.alternativas.map((alt) => alt.texto);

    let correta = item.alternativas.findIndex((alt) => alt.letra === item.resposta_correta);
    if (correta < 0) {
      correta = item.alternativas.findIndex(
        (alt) => alt.texto.trim().toLowerCase() === item.gabarito.trim().toLowerCase()
      );
    }
    if (correta < 0) continue;

    questionsByArea[area].push({
      id: `enem2-${sanitizeId(item.id)}`,
      area,
      unidade,
      subtopico: capFirst(item.assunto),
      nivel,
      enunciado: item.pergunta,
      alternativas: [altTexts[0], altTexts[1], altTexts[2], altTexts[3]],
      correta,
      dica: `Analise o conceito central desta questão (${capFirst(item.tema)}).`,
      explicacao: item.explicacao,
      termo: capFirst(item.assunto),
      definicaoCurta: trimSentence(item.explicacao, 100),
      pontos: nivel === 'facil' ? 100 : nivel === 'medio' ? 150 : 200,
    });
  }

  return { questionsByArea, termsByArea };
}

const BUILT = buildEnemAltData();
export const ENEM_ALT_QUESTIONS_BY_AREA = BUILT.questionsByArea;
export const ENEM_ALT_TERMS_BY_AREA = BUILT.termsByArea;
export const ENEM_ALT_ALL_QUESTIONS: Question[] = [
  ...BUILT.questionsByArea.tecnologia,
  ...BUILT.questionsByArea['conhecimentos-gerais'],
  ...BUILT.questionsByArea.matematica,
  ...BUILT.questionsByArea.saude,
];
