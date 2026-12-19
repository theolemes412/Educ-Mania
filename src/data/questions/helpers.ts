import { AreaId, Difficulty, Question, TermPair } from '../../types/game';

export type RawQ = [
  number, // unidade (1..6)
  string, // subtopico
  Difficulty,
  string, // enunciado
  [string, string, string, string], // alternativas
  number, // correta (0..3)
  string, // dica
  string, // explicacao
  string?, // termo opcional (sem espaços longos)
  string?, // definicaoCurta opcional
];

export function buildQuestions(area: AreaId, prefix: string, rows: RawQ[]): Question[] {
  return rows.map((r, idx) => ({
    id: `${prefix}-${String(idx + 1).padStart(3, '0')}`,
    area,
    unidade: r[0],
    subtopico: r[1],
    nivel: r[2],
    enunciado: r[3],
    alternativas: r[4],
    correta: r[5],
    dica: r[6],
    explicacao: r[7],
    termo: r[8],
    definicaoCurta: r[9],
    pontos: r[2] === 'facil' ? 100 : r[2] === 'medio' ? 140 : 180,
  }));
}

export function extractTerms(area: AreaId, questions: Question[], extra: [string, string, string][]): TermPair[] {
  const map = new Map<string, TermPair>();
  extra.forEach(([termo, definicao, dica], i) => {
    map.set(termo.toUpperCase(), {
      id: `${area}-term-e${i}`,
      area,
      termo,
      definicao,
      dica,
    });
  });
  questions.forEach((q) => {
    if (q.termo && q.definicaoCurta && !map.has(q.termo.toUpperCase())) {
      map.set(q.termo.toUpperCase(), {
        id: `${q.id}-t`,
        area,
        termo: q.termo,
        definicao: q.definicaoCurta,
        dica: q.dica,
      });
    }
  });
  return Array.from(map.values());
}
