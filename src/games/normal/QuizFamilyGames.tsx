import React, { useEffect, useMemo, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { DIFFICULTY_CONFIG, comboMultiplier, computeStars, shuffle } from '../../core/utils';
import { sound } from '../../core/audio';
import { Check, CheckCircle2, Clock, Coins, Lightbulb, SkipForward, Tv, X, XCircle } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionarioGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(cfg.timeSec);
  const [hintsLeft, setHintsLeft] = useState(cfg.hintsAllowed);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  useEffect(() => {
    if (selected !== null) return;
    if (timeLeft <= 0) {
      pick(-1);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selected !== null) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
        return;
      }
      const k = ['1', '2', '3', '4'].indexOf(e.key);
      if (k !== -1) pick(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const pick = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const ok = choice === q.correta;
    setRecords((r) => [
      ...r,
      {
        questionId: q.id,
        enunciado: q.enunciado,
        selectedLabel: choice >= 0 ? q.alternativas[choice] : 'Tempo esgotado',
        correctLabel: q.alternativas[q.correta],
        correct: ok,
        explicacao: q.explicacao,
        subtopico: q.subtopico,
      },
    ]);
    if (ok) {
      const nc = combo + 1;
      setCombo(nc);
      setMaxCombo((m) => Math.max(m, nc));
      setCorrect((c) => c + 1);
      setScore((s) => s + (q.pontos + timeLeft * 3) * comboMultiplier(nc));
      sound.playCombo(nc);
    } else {
      setCombo(0);
      setWrong((w) => w + 1);
      sound.playWrong();
    }
  };

  const next = () => {
    if (idx + 1 >= list.length) {
      const acc = correct / Math.max(1, list.length);
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(score * cfg.scoreMult),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records,
      });
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
    setTimeLeft(cfg.timeSec);
    setShowHint(false);
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
        <span>Questão {idx + 1}/{list.length} · {q.subtopico}</span>
        <div className="flex items-center gap-4">
          <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
          <span className={`inline-flex items-center gap-1 font-bold ${timeLeft <= 6 ? 'text-rose-600' : ''}`}>
            <Clock className="w-4 h-4" /> {timeLeft}s
          </span>
        </div>
      </div>

      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full transition-all duration-300" style={{ width: `${((idx + (selected !== null ? 1 : 0)) / list.length) * 100}%`, backgroundColor: area.color }} />
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6">
        <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white leading-snug mb-4">{q.enunciado}</h3>

        {selected === null && hintsLeft > 0 && !showHint && (
          <button
            type="button"
            onClick={() => { setShowHint(true); setHintsLeft((h) => h - 1); sound.playClick(); }}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Usar dica ({hintsLeft} restante{hintsLeft > 1 ? 's' : ''})
          </button>
        )}
        {showHint && (
          <p className="mb-4 text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3.5 py-2">
            Dica: {q.dica}
          </p>
        )}

        <div className="grid grid-cols-1 gap-2.5">
          {q.alternativas.map((alt, i) => {
            let cls = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-400';
            if (selected !== null) {
              if (i === q.correta) cls = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200';
              else if (i === selected) cls = 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200';
              else cls = 'opacity-50 border-slate-200 dark:border-slate-700';
            }
            return (
              <button key={i} type="button" disabled={selected !== null} onClick={() => pick(i)} className={`text-left px-4 py-3.5 rounded-xl border-2 border-b-4 flex items-center gap-3 cursor-pointer ${cls}`}>
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0">{LETTERS[i]}</span>
                <span className="text-sm sm:text-base font-medium">{alt}</span>
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-col gap-3">
            <div className="flex items-start gap-2.5 text-sm">
              {selected === q.correta ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
              <div>
                <p className="font-bold">{selected === q.correta ? 'Excelente!' : 'Atenção à explicação:'}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">{q.explicacao}</p>
              </div>
            </div>
            <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile w-full py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
              {idx + 1 >= list.length ? 'Ver resultado' : 'Próxima questão'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const VerdadeiroFalsoGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const items = useMemo(
    () =>
      questions.slice(0, cfg.questionCount + 2).map((q) => {
        const isTrue = Math.random() < 0.5;
        const shown = isTrue
          ? q.alternativas[q.correta]
          : shuffle(q.alternativas.filter((_, i) => i !== q.correta))[0];
        return { q, isTrue, shown };
      }),
    [questions, cfg.questionCount]
  );

  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(14);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = items[idx];

  useEffect(() => {
    if (picked !== null) return;
    if (timeLeft <= 0) { answer(!cur.isTrue, true); return; }
    const t = window.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  });

  const answer = (val: boolean, timeout = false) => {
    if (picked !== null) return;
    setPicked(val);
    const ok = !timeout && val === cur.isTrue;
    setRecords((r) => [
      ...r,
      {
        questionId: cur.q.id,
        enunciado: `${cur.q.enunciado} (${cur.shown})`,
        selectedLabel: timeout ? 'Tempo esgotado' : val ? 'Verdadeiro' : 'Falso',
        correctLabel: cur.isTrue ? 'Verdadeiro' : `Falso (correto: ${cur.q.alternativas[cur.q.correta]})`,
        correct: ok,
        explicacao: cur.q.explicacao,
      },
    ]);
    if (ok) {
      const nc = combo + 1;
      setCombo(nc);
      setMaxCombo((m) => Math.max(m, nc));
      setCorrect((c) => c + 1);
      setScore((s) => s + (100 + timeLeft * 5) * comboMultiplier(nc));
      sound.playCombo(nc);
    } else {
      setCombo(0);
      setWrong((w) => w + 1);
      sound.playWrong();
    }
  };

  const next = () => {
    if (idx + 1 >= items.length) {
      const acc = correct / items.length;
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(score * cfg.scoreMult),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records,
      });
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    setTimeLeft(difficulty === 'dificil' ? 10 : 14);
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-4 text-center">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300">
        <span>Afirmação {idx + 1}/{items.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts {combo >= 2 ? `· x${comboMultiplier(combo)}` : ''}</span>
        <span className={timeLeft <= 4 ? 'text-rose-600 font-bold' : ''}>{timeLeft}s</span>
      </div>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{cur.q.enunciado}</p>
        <p className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white py-3 px-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          “{cur.shown}”
        </p>
        <div className="grid grid-cols-2 gap-3 mt-5">
          <button type="button" disabled={picked !== null} onClick={() => answer(true)} className="btn-tactile py-4 rounded-xl bg-emerald-600 text-white font-display font-bold text-base border-b-4 border-emerald-800 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            <Check className="w-5 h-5" /> Verdadeiro
          </button>
          <button type="button" disabled={picked !== null} onClick={() => answer(false)} className="btn-tactile py-4 rounded-xl bg-rose-600 text-white font-display font-bold text-base border-b-4 border-rose-800 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            <X className="w-5 h-5" /> Falso
          </button>
        </div>
        {picked !== null && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 text-left space-y-3">
            <p className="text-sm font-bold">{picked === cur.isTrue ? 'Correto!' : `Incorreto — resposta correta: ${cur.q.alternativas[cur.q.correta]}`}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">{cur.q.explicacao}</p>
            <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile w-full py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
              Continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const GameShowGame: React.FC<GameEngineProps> = ({ difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const ladder = [200, 400, 800, 1500, 3000];
  const list = questions.slice(0, ladder.length + 1);
  const [step, setStep] = useState(0);
  const [qCursor, setQCursor] = useState(0);
  const [hidden, setHidden] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [prize, setPrize] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[qCursor % list.length];

  const apply5050 = () => {
    if (used5050 || selected !== null) return;
    const wrongs = shuffle([0, 1, 2, 3].filter((i) => i !== q.correta)).slice(0, 2);
    setHidden(wrongs);
    setUsed5050(true);
    sound.playPowerup();
  };

  const applySkip = () => {
    if (usedSkip || selected !== null) return;
    setUsedSkip(true);
    setQCursor((c) => c + 1);
    setHidden([]);
    sound.playClick();
  };

  const pick = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const ok = i === q.correta;
    const nr = [...records, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[i], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }];
    setRecords(nr);
    if (ok) {
      sound.playVictory();
      setPrize(ladder[step]);
      setCorrect((c) => c + 1);
    } else {
      sound.playDefeat();
      setWrong((w) => w + 1);
    }
  };

  const next = () => {
    const wonAll = selected === q.correta && step + 1 >= ladder.length;
    const lost = selected !== q.correta;
    if (wonAll || lost) {
      const ok = wonAll || step >= 2;
      onFinish({
        completed: ok,
        score: Math.round((lost ? Math.round(prize * 0.5) : prize) * cfg.scoreMult * 0.5),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo: correct,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(correct / ladder.length, ok),
        records,
        bonusLabel: wonAll ? 'Campeão do Programa!' : `Chegou ao degrau ${step + 1}/${ladder.length}`,
      });
      return;
    }
    setStep((s) => s + 1);
    setQCursor((c) => c + 1);
    setHidden([]);
    setSelected(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
      <div className="lg:col-span-3 rounded-2xl bg-[#10132E] text-white border-4 border-amber-400 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className="inline-flex items-center gap-2 font-display font-bold text-amber-300 text-sm">
            <Tv className="w-4 h-4" /> SHOW DO CONHECIMENTO · Valendo {ladder[step]} pts
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={used5050 || selected !== null} onClick={apply5050} className="px-3 py-1 rounded-lg bg-indigo-600 disabled:opacity-40 text-xs font-bold cursor-pointer">50/50</button>
            <button type="button" disabled={usedSkip || selected !== null} onClick={applySkip} className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <SkipForward className="w-3.5 h-3.5" /> Pular
            </button>
          </div>
        </div>
        <h3 className="font-display font-bold text-xl leading-snug mb-5">{q.enunciado}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.alternativas.map((alt, i) => {
            if (hidden.includes(i)) return <div key={i} className="rounded-xl border border-indigo-800/40 h-14 bg-indigo-950/30" />;
            let cls = 'bg-indigo-900/70 border-indigo-500 hover:bg-indigo-800';
            if (selected !== null) {
              if (i === q.correta) cls = 'bg-emerald-600 border-emerald-300';
              else if (i === selected) cls = 'bg-rose-600 border-rose-300';
            }
            return (
              <button key={i} type="button" disabled={selected !== null} onClick={() => pick(i)} className={`text-left px-4 py-3 rounded-xl border-2 font-medium text-sm flex items-center gap-3 cursor-pointer ${cls}`}>
                <span className="font-mono font-bold text-amber-300">{LETTERS[i]}:</span>
                <span>{alt}</span>
              </button>
            );
          })}
        </div>
        {selected !== null && (
          <div className="mt-5 pt-4 border-t border-indigo-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-indigo-100">{q.explicacao}</p>
            <button type="button" onClick={next} className="btn-tactile px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-sm border-b-4 border-amber-700 shrink-0 cursor-pointer">
              {selected !== q.correta || step + 1 >= ladder.length ? 'Encerrar programa' : 'Próxima pergunta'}
            </button>
          </div>
        )}
      </div>
      <div className="rounded-2xl bg-slate-900 text-white border-2 border-slate-700 p-4 flex flex-col-reverse justify-center gap-2 font-mono tabular-nums">
        {ladder.map((val, i) => (
          <div key={val} className={`px-3 py-2 rounded-lg text-sm flex justify-between ${i === step ? 'bg-amber-400 text-slate-950 font-bold' : i < step ? 'bg-emerald-900/60 text-emerald-300' : 'text-slate-400'}`}>
            <span>{i + 1}º</span>
            <span>{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RiscoRecompensaGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const [idx, setIdx] = useState(0);
  const [bank, setBank] = useState(300);
  const [bet, setBet] = useState(100);
  const [betLocked, setBetLocked] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  const pick = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const ok = i === q.correta;
    setRecords((r) => [...r, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[i], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }]);
    if (ok) {
      setBank((b) => b + bet);
      setCorrect((c) => c + 1);
      sound.playCoin();
    } else {
      setBank((b) => Math.max(50, b - bet));
      setWrong((w) => w + 1);
      sound.playWrong();
    }
  };

  const next = () => {
    if (idx + 1 >= list.length) {
      const acc = correct / list.length;
      onFinish({
        completed: bank >= 200 || acc >= 0.4,
        score: Math.round(bank * cfg.scoreMult),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo: correct,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, bank >= 200 || acc >= 0.4),
        records,
        bonusLabel: `Banca final: ${bank} pts`,
      });
      return;
    }
    setIdx((i) => i + 1);
    setBetLocked(false);
    setBet(Math.min(100, bank));
    setSelected(null);
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between font-mono text-sm tabular-nums">
        <span>Rodada {idx + 1}/{list.length} · Tema: {q.subtopico}</span>
        <span className="font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1"><Coins className="w-4 h-4" /> Banca {bank}</span>
      </div>
      {!betLocked ? (
        <div className="space-y-4 py-3 text-center">
          <h3 className="font-display font-bold text-xl">Quanto você aposta neste tema ({q.subtopico})?</h3>
          <div className="flex flex-wrap justify-center gap-2">
            {[50, 100, 200, bank].filter((v, i, a) => v <= bank && a.indexOf(v) === i).map((val) => (
              <button key={val} type="button" onClick={() => setBet(val)} className={`px-4 py-2 rounded-xl border-2 font-mono font-bold text-sm cursor-pointer ${bet === val ? 'bg-amber-400 border-amber-600 text-slate-950' : 'border-slate-200 dark:border-slate-700'}`}>
                {val === bank ? `Tudo (${val})` : val}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => { setBetLocked(true); sound.playClick(); }} style={{ backgroundColor: area.color }} className="btn-tactile px-6 py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
            Confirmar aposta de {bet} pts
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400">Em jogo: +{bet} ou −{bet} pts</p>
          <h3 className="font-display font-bold text-lg">{q.enunciado}</h3>
          <div className="grid gap-2">
            {q.alternativas.map((alt, i) => (
              <button key={i} type="button" disabled={selected !== null} onClick={() => pick(i)} className={`text-left px-4 py-3 rounded-xl border-2 text-sm font-medium cursor-pointer ${selected === null ? 'border-slate-200 dark:border-slate-700 hover:border-slate-400' : i === q.correta ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500' : i === selected ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500' : 'opacity-50 border-slate-200 dark:border-slate-700'}`}>
                <strong className="font-mono mr-2">{LETTERS[i]})</strong>{alt}
              </button>
            ))}
          </div>
          {selected !== null && (
            <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
              {idx + 1 >= list.length ? 'Finalizar banca' : 'Próxima aposta'}
            </button>
          )}
        </>
      )}
    </div>
  );
};

export const ParSemParGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pairs = useMemo(() => {
    const chosen = shuffle(terms).slice(0, cfg.questionCount + 2);
    return chosen.map((t, i) => {
      const match = Math.random() < 0.5;
      const other = chosen[(i + 1) % chosen.length];
      return { term: t, shownDef: match ? t.definicao : other.definicao, match };
    });
  }, [terms, cfg.questionCount]);

  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = pairs[idx];

  const decide = (isPair: boolean) => {
    if (feedback) return;
    const ok = isPair === cur.match;
    setRecords((r) => [...r, { questionId: cur.term.id, enunciado: `${cur.term.termo} ↔ ${cur.shownDef}`, selectedLabel: isPair ? 'É par' : 'Não é par', correctLabel: cur.match ? 'É par' : `Não é par (${cur.term.definicao})`, correct: ok, explicacao: `${cur.term.termo}: ${cur.term.definicao}.` }]);
    if (ok) { setScore((s) => s + 130); setCorrect((c) => c + 1); sound.playCorrect(); setFeedback('Correto!'); }
    else { setWrong((w) => w + 1); sound.playWrong(); setFeedback(`Incorreto! ${cur.term.termo}: ${cur.term.definicao}.`); }
  };

  const next = () => {
    if (idx + 1 >= pairs.length) {
      const acc = correct / pairs.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(score * cfg.scoreMult), correctCount: correct, wrongCount: wrong, maxCombo: correct, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
      return;
    }
    setIdx((i) => i + 1);
    setFeedback(null);
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300">
        <span>Dupla {idx + 1}/{pairs.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900 text-white p-8 flex items-center justify-center text-center border-2 border-slate-700 min-h-[160px]">
          <span className="font-display font-bold text-2xl">{cur.term.termo}</span>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-8 flex items-center justify-center text-center border-2 border-slate-200 dark:border-slate-700 min-h-[160px]">
          <span className="text-base font-medium leading-relaxed">{cur.shownDef}</span>
        </div>
      </div>
      {!feedback ? (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => decide(false)} className="btn-tactile py-3.5 rounded-xl bg-rose-600 text-white font-display font-bold border-b-4 border-rose-800 cursor-pointer">Não combina</button>
          <button type="button" onClick={() => decide(true)} className="btn-tactile py-3.5 rounded-xl bg-emerald-600 text-white font-display font-bold border-b-4 border-emerald-800 cursor-pointer">Forma par!</button>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold">{feedback}</p>
          <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile px-5 py-2 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">Próxima</button>
        </div>
      )}
    </div>
  );
};
