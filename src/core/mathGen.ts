import { Difficulty, Question } from '../types/game';
import { shuffle } from './utils';

export interface MathProblem {
  expression: string;
  label: string;
  answer: number;
  answerText: string;
  op: '+' | '-' | '×' | '÷' | '²' | '%' | 'expr';
  explanation: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: number;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function buildDistractors(answer: number, difficulty: Difficulty): [string, string, string, string] {
  const vals = new Set<number>([answer]);
  const spread =
    difficulty === 'facil' ? 6 : difficulty === 'medio' ? 12 : Math.max(15, Math.round(Math.abs(answer) * 0.25));

  let attempts = 0;
  while (vals.size < 4 && attempts < 40) {
    attempts++;
    const delta = randInt(1, Math.max(3, spread)) * (Math.random() < 0.5 ? -1 : 1);
    const cand = answer + delta;
    if (cand >= 0 || answer < 0) {
      vals.add(cand);
    }
  }
  let fallback = 1;
  while (vals.size < 4) {
    vals.add(Math.max(0, answer + fallback));
    fallback++;
  }
  const shuffled = shuffle(Array.from(vals)).map(String);
  return [shuffled[0], shuffled[1], shuffled[2], shuffled[3]];
}

/**
 * Dynamically generates an exact, verified arithmetic/math problem scaled by difficulty and level.
 * Every answer is guaranteed to match the generated expression with zero rounding errors.
 */
export function generateMathProblem(difficulty: Difficulty, level = 1): MathProblem {
  const lvl = Math.max(1, Math.min(10, Math.floor(level)));
  const roll = Math.random();

  let expression = '';
  let answer = 0;
  let op: MathProblem['op'] = '+';
  let explanation = '';
  let hint = '';

  if (difficulty === 'facil') {
    const cap = Math.min(30, 12 + lvl * 2);
    if (roll < 0.42) {
      const a = randInt(2, cap);
      const b = randInt(1, cap);
      answer = a + b;
      expression = `${a} + ${b}`;
      op = '+';
      hint = `Some ${b} unidades a partir de ${a}.`;
      explanation = `${a} + ${b} = ${answer}.`;
    } else if (roll < 0.8) {
      const a = randInt(5, cap + 8);
      const b = randInt(1, a - 1);
      answer = a - b;
      expression = `${a} − ${b}`;
      op = '-';
      hint = `Subtraia ${b} de ${a}.`;
      explanation = `${a} − ${b} = ${answer}.`;
    } else {
      const a = randInt(2, Math.min(8, 3 + lvl));
      const b = randInt(2, Math.min(6, 3 + Math.floor(lvl / 2)));
      answer = a * b;
      expression = `${a} × ${b}`;
      op = '×';
      hint = `Some o número ${a} exatamente ${b} vezes.`;
      explanation = `${a} × ${b} = ${answer}.`;
    }
  } else if (difficulty === 'medio') {
    const addCap = Math.min(80, 28 + lvl * 5);
    if (roll < 0.25) {
      const a = randInt(12, addCap);
      const b = randInt(8, addCap);
      answer = a + b;
      expression = `${a} + ${b}`;
      op = '+';
      hint = `Separe dezenas e unidades para somar mais rápido.`;
      explanation = `${a} + ${b} = ${answer}.`;
    } else if (roll < 0.48) {
      const a = randInt(20, addCap + 15);
      const b = randInt(6, a - 2);
      answer = a - b;
      expression = `${a} − ${b}`;
      op = '-';
      hint = `Conte quanto falta de ${b} para chegar em ${a}.`;
      explanation = `${a} − ${b} = ${answer}.`;
    } else if (roll < 0.74) {
      const a = randInt(3, Math.min(12, 7 + lvl));
      const b = randInt(3, Math.min(12, 6 + lvl));
      answer = a * b;
      expression = `${a} × ${b}`;
      op = '×';
      hint = `Tabuada de ${a} multiplicada por ${b}.`;
      explanation = `${a} × ${b} = ${answer}.`;
    } else {
      const b = randInt(2, Math.min(12, 5 + lvl));
      const q = randInt(2, Math.min(12, 6 + lvl));
      const a = b * q;
      answer = q;
      expression = `${a} ÷ ${b}`;
      op = '÷';
      hint = `Qual número multiplicado por ${b} dá ${a}?`;
      explanation = `${a} ÷ ${b} = ${answer}, pois ${b} × ${answer} = ${a}.`;
    }
  } else {
    // difícil: larger ops, exact division, squares, percentages, and order of operations
    if (roll < 0.22) {
      const a = randInt(25, 95 + lvl * 8);
      const b = randInt(18, 85 + lvl * 6);
      answer = a + b;
      expression = `${a} + ${b}`;
      op = '+';
      hint = `Some dezenas e unidades separadamente.`;
      explanation = `${a} + ${b} = ${answer}.`;
    } else if (roll < 0.38) {
      const a = randInt(6, 15 + Math.floor(lvl / 2));
      const b = randInt(4, 12);
      answer = a * b;
      expression = `${a} × ${b}`;
      op = '×';
      hint = `Quebre ${a} em dezena + unidade para multiplicar por ${b}.`;
      explanation = `${a} × ${b} = ${answer}.`;
    } else if (roll < 0.56) {
      const b = randInt(4, 15);
      const q = randInt(5, 16 + lvl);
      const a = b * q;
      answer = q;
      expression = `${a} ÷ ${b}`;
      op = '÷';
      hint = `Pense no inverso: ${b} × ? = ${a}.`;
      explanation = `${a} ÷ ${b} = ${answer}.`;
    } else if (roll < 0.72) {
      const a = randInt(4, Math.min(18, 10 + lvl));
      answer = a * a;
      expression = `${a}²`;
      op = '²';
      hint = `Elevar ao quadrado é multiplicar ${a} por ele mesmo.`;
      explanation = `${a}² = ${a} × ${a} = ${answer}.`;
    } else if (roll < 0.86) {
      const pcts = [10, 20, 25, 50];
      const pct = pcts[randInt(0, pcts.length - 1)];
      const mult = pct === 25 ? 4 : pct === 20 ? 5 : pct === 50 ? 2 : 10;
      const base = randInt(2, 12 + lvl) * mult * (pct === 10 ? 1 : 2);
      answer = (base * pct) / 100;
      expression = `${pct}% de ${base}`;
      op = '%';
      hint = `${pct}% corresponde a dividir ${base} por ${100 / pct}.`;
      explanation = `${pct}% de ${base} = (${pct}/100) × ${base} = ${answer}.`;
    } else {
      const a = randInt(3, 15);
      const b = randInt(2, 9);
      const c = randInt(2, 8);
      if (Math.random() < 0.5) {
        answer = a + b * c;
        expression = `${a} + ${b} × ${c}`;
        hint = `Resolva a multiplicação antes da adição.`;
        explanation = `${b} × ${c} = ${b * c}; depois ${a} + ${b * c} = ${answer}.`;
      } else {
        answer = (a + b) * c;
        expression = `(${a} + ${b}) × ${c}`;
        hint = `Resolva primeiro o que está dentro dos parênteses.`;
        explanation = `(${a} + ${b}) = ${a + b}; depois ${a + b} × ${c} = ${answer}.`;
      }
      op = 'expr';
    }
  }

  const options = buildDistractors(answer, difficulty);
  const answerText = String(answer);
  const correctIndex = options.indexOf(answerText);

  return {
    expression,
    label: `${expression} = ?`,
    answer,
    answerText,
    op,
    explanation,
    hint,
    options,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}

export function generateMathQuestion(
  difficulty: Difficulty,
  level = 1,
  idPrefix = 'dyn-mat'
): Question {
  const p = generateMathProblem(difficulty, level);
  return {
    id: `${idPrefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    area: 'matematica',
    unidade: 0,
    subtopico: 'Cálculo dinâmico',
    nivel: difficulty,
    enunciado: `Quanto é ${p.label}`,
    alternativas: p.options,
    correta: p.correctIndex,
    dica: p.hint,
    explicacao: p.explanation,
    pontos: difficulty === 'dificil' ? 160 : difficulty === 'medio' ? 130 : 100,
  };
}
