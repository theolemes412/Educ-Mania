import React, { useMemo, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { DIFFICULTY_CONFIG, computeStars, normalizeText, shuffle, stripAccentsUpper } from '../../core/utils';
import { sound } from '../../core/audio';
import { TYPED_PROMPTS_BY_AREA } from '../../data/typedPrompts';
import { HelpCircle, Lightbulb, RotateCcw, Volume2 } from 'lucide-react';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const AnagramaGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = useMemo(() => shuffle(terms.filter((t) => stripAccentsUpper(t.termo).length >= 4 && stripAccentsUpper(t.termo).length <= 10)).slice(0, 4), [terms]);
  const [idx, setIdx] = useState(0);
  const target = stripAccentsUpper(list[idx].termo);
  const [pool, setPool] = useState<{ ch: string; id: number; used: boolean }[]>(() =>
    shuffle(target.split('')).map((ch, i) => ({ ch, id: i, used: false }))
  );
  const [built, setBuilt] = useState<{ ch: string; id: number }[]>([]);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const loadWord = (nextIdx: number) => {
    const w = stripAccentsUpper(list[nextIdx].termo);
    setIdx(nextIdx);
    setPool(shuffle(w.split('')).map((ch, i) => ({ ch, id: i, used: false })));
    setBuilt([]);
    setStatus(null);
  };

  const addTile = (tileId: number) => {
    if (status) return;
    const t = pool.find((p) => p.id === tileId);
    if (!t || t.used) return;
    sound.playKeyTick();
    setPool((prev) => prev.map((p) => (p.id === tileId ? { ...p, used: true } : p)));
    setBuilt((prev) => [...prev, { ch: t.ch, id: t.id }]);
  };

  const removeTile = (tileId: number) => {
    if (status) return;
    setBuilt((prev) => prev.filter((b) => b.id !== tileId));
    setPool((prev) => prev.map((p) => (p.id === tileId ? { ...p, used: false } : p)));
  };

  const check = () => {
    const word = built.map((b) => b.ch).join('');
    const ok = word === target;
    setRecords((r) => [...r, { questionId: list[idx].id, enunciado: list[idx].definicao, selectedLabel: word || '(vazio)', correctLabel: target, correct: ok, explicacao: `${list[idx].termo}: ${list[idx].definicao}.` }]);
    if (ok) { setScore((s) => s + 180); setCorrect((c) => c + 1); sound.playCorrect(); setStatus('Palavra correta!'); }
    else { setWrong((w) => w + 1); sound.playWrong(); setStatus(`Resposta correta: ${target}`); }
  };

  const next = () => {
    if (idx + 1 >= list.length) {
      const acc = correct / list.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(score * cfg.scoreMult), correctCount: correct, wrongCount: wrong, maxCombo: correct, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
      return;
    }
    loadWord(idx + 1);
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-5 text-center">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-500">
        <span>Palavra {idx + 1}/{list.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-1">Dica: {list[idx].dica}</p>
        <h3 className="font-display font-bold text-lg">{list[idx].definicao}</h3>
      </div>
      <div className="flex flex-wrap justify-center gap-2 min-h-[54px] p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600">
        {built.map((b) => (
          <button key={b.id} type="button" onClick={() => removeTile(b.id)} className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-mono font-bold text-lg border-b-4 border-indigo-900 cursor-pointer">
            {b.ch}
          </button>
        ))}
        {Array.from({ length: Math.max(0, target.length - built.length) }).map((_, i) => (
          <div key={i} className="w-11 h-11 rounded-xl border-2 border-slate-200 dark:border-slate-700" />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {pool.map((p) => (
          <button key={p.id} type="button" disabled={p.used || !!status} onClick={() => addTile(p.id)} className={`w-11 h-11 rounded-xl font-mono font-bold text-lg border-2 border-b-4 cursor-pointer ${p.used ? 'opacity-25 bg-slate-200 dark:bg-slate-800 border-slate-300' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-slate-500'}`}>
            {p.ch}
          </button>
        ))}
      </div>
      {!status ? (
        <div className="flex justify-center gap-3">
          <button type="button" onClick={() => { setBuilt([]); setPool((p) => p.map((x) => ({ ...x, used: false }))); }} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <RotateCcw className="w-4 h-4" /> Limpar
          </button>
          <button type="button" disabled={built.length < target.length} onClick={check} style={{ backgroundColor: area.color }} className="btn-tactile px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 disabled:opacity-45 cursor-pointer">
            Verificar
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="font-bold text-sm">{status}</p>
          <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
            {idx + 1 >= list.length ? 'Ver resultado' : 'Próxima palavra'}
          </button>
        </div>
      )}
    </div>
  );
};

export const DesembaralheGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = useMemo(() => shuffle(terms).slice(0, 4), [terms]);
  const [idx, setIdx] = useState(0);
  const words = useMemo(() => list[idx].definicao.split(' '), [list, idx]);
  const [pool, setPool] = useState<{ w: string; id: number; used: boolean }[]>(() => shuffle(words.map((w, id) => ({ w, id, used: false }))));
  const [built, setBuilt] = useState<{ w: string; id: number }[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const load = (n: number) => {
    const ws = list[n].definicao.split(' ');
    setIdx(n);
    setPool(shuffle(ws.map((w, id) => ({ w, id, used: false }))));
    setBuilt([]);
    setStatus(null);
  };

  const check = () => {
    const attempt = built.map((b) => b.w).join(' ');
    const target = list[idx].definicao;
    const ok = normalizeText(attempt) === normalizeText(target);
    setRecords((r) => [...r, { questionId: list[idx].id, enunciado: `Defina: ${list[idx].termo}`, selectedLabel: attempt, correctLabel: target, correct: ok, explicacao: `${list[idx].termo}: ${target}.` }]);
    if (ok) { setScore((s) => s + 180); setCorrect((c) => c + 1); sound.playCorrect(); setStatus('Frase montada corretamente!'); }
    else { setWrong((w) => w + 1); sound.playWrong(); setStatus(`Ordem correta: ${target}`); }
  };

  const next = () => {
    if (idx + 1 >= list.length) {
      const acc = correct / list.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(score * cfg.scoreMult), correctCount: correct, wrongCount: wrong, maxCombo: correct, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
      return;
    }
    load(idx + 1);
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-500">
        <span>Frase {idx + 1}/{list.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <h3 className="font-display font-bold text-xl">Monte a definição de: <span style={{ color: area.color }}>{list[idx].termo}</span></h3>
      <div className="min-h-[72px] p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 flex flex-wrap gap-2">
        {built.map((b) => (
          <button key={b.id} type="button" disabled={!!status} onClick={() => { setBuilt((p) => p.filter((x) => x.id !== b.id)); setPool((p) => p.map((x) => (x.id === b.id ? { ...x, used: false } : x))); }} className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            {b.w}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {pool.map((p) => (
          <button key={p.id} type="button" disabled={p.used || !!status} onClick={() => { sound.playKeyTick(); setPool((x) => x.map((k) => (k.id === p.id ? { ...k, used: true } : k))); setBuilt((x) => [...x, { w: p.w, id: p.id }]); }} className={`px-3 py-1.5 rounded-lg border-2 border-b-4 text-sm font-medium cursor-pointer ${p.used ? 'opacity-25' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'}`}>
            {p.w}
          </button>
        ))}
      </div>
      {!status ? (
        <button type="button" disabled={built.length < pool.length} onClick={check} style={{ backgroundColor: area.color }} className="btn-tactile self-end px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 disabled:opacity-45 cursor-pointer">Verificar frase</button>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
          <p className="text-sm font-semibold">{status}</p>
          <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile px-5 py-2 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">Próxima</button>
        </div>
      )}
    </div>
  );
};

export const CompleteFraseGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const rounds = useMemo(() => {
    const picked = shuffle(terms).slice(0, cfg.questionCount);
    return picked.map((t) => {
      const distractors = shuffle(terms.filter((x) => x.id !== t.id)).slice(0, 3).map((x) => x.termo);
      return { t, options: shuffle([t.termo, ...distractors]) };
    });
  }, [terms, cfg.questionCount]);

  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = rounds[idx];

  const pick = (opt: string) => {
    if (choice) return;
    setChoice(opt);
    const ok = opt === cur.t.termo;
    setRecords((r) => [...r, { questionId: cur.t.id, enunciado: `_____ : ${cur.t.definicao}`, selectedLabel: opt, correctLabel: cur.t.termo, correct: ok, explicacao: `${cur.t.termo} — ${cur.t.definicao}.` }]);
    if (ok) { setScore((s) => s + 140); setCorrect((c) => c + 1); sound.playCorrect(); }
    else { setWrong((w) => w + 1); sound.playWrong(); }
  };

  const next = () => {
    if (idx + 1 >= rounds.length) {
      const acc = correct / rounds.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(score * cfg.scoreMult), correctCount: correct, wrongCount: wrong, maxCombo: correct, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
      return;
    }
    setIdx((i) => i + 1);
    setChoice(null);
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-5">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-500">
        <span>Lacuna {idx + 1}/{rounds.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <p className="font-display font-bold text-xl leading-relaxed">
        Chama-se{' '}
        <span className="inline-block min-w-[120px] text-center px-3 py-0.5 mx-1 rounded-lg border-b-4 border-slate-400 bg-slate-100 dark:bg-slate-800" style={choice ? { borderColor: choice === cur.t.termo ? '#16A34A' : '#E11D48' } : undefined}>
          {choice ?? '________'}
        </span>{' '}
        o conceito definido como: {cur.t.definicao.toLowerCase()}.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {cur.options.map((opt) => (
          <button key={opt} type="button" disabled={!!choice} onClick={() => pick(opt)} className={`py-3 px-4 rounded-xl border-2 border-b-4 font-display font-bold text-sm cursor-pointer ${!choice ? 'border-slate-200 dark:border-slate-700 hover:border-slate-400' : opt === cur.t.termo ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500' : opt === choice ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500' : 'opacity-50 border-slate-200 dark:border-slate-700'}`}>
            {opt}
          </button>
        ))}
      </div>
      {choice && (
        <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">Continuar</button>
      )}
    </div>
  );
};

export const DigiteRespostaGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const basePrompts = useMemo(() => shuffle(TYPED_PROMPTS_BY_AREA[area.id]), [area.id]);
  const totalRounds = Math.min(basePrompts.length, difficulty === 'facil' ? 5 : difficulty === 'medio' ? 6 : 7);

  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [revealFirst, setRevealFirst] = useState(difficulty === 'facil');
  const [spaceWarning, setSpaceWarning] = useState(false);
  const [lives, setLives] = useState(cfg.lives);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const cur = basePrompts[idx % basePrompts.length];
  const targetNorm = stripAccentsUpper(cur.resposta);
  const typedClean = stripAccentsUpper(val).replace(/[^A-Z]/g, '');

  const handleChange = (raw: string) => {
    const hasSpace = /\s/.test(raw);
    setSpaceWarning(hasSpace);
    // Keep only single word characters (letters, optional accents) so it's clear only 1 word is allowed
    const single = raw.replace(/\s+/g, '');
    setVal(single);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null) return;
    const cleaned = val.trim();
    if (!cleaned) return;
    const ok = normalizeText(cleaned) === normalizeText(cur.resposta);
    setChecked(ok);
    setSpaceWarning(false);
    setRecords((r) => [
      ...r,
      {
        questionId: cur.id,
        enunciado: cur.pergunta,
        selectedLabel: cleaned.toUpperCase(),
        correctLabel: cur.resposta,
        correct: ok,
        explicacao: `${cur.resposta}: ${cur.descricao}`,
        subtopico: cur.categoria,
      },
    ]);
    if (ok) {
      const bonus = showHint ? 150 : 200;
      setScore((s) => s + bonus);
      setCorrect((c) => c + 1);
      sound.playCorrect();
    } else {
      setWrong((w) => w + 1);
      setLives((l) => Math.max(0, l - 1));
      sound.playWrong();
    }
  };

  const next = () => {
    if (endless && lives <= 0) {
      const acc = correct / Math.max(1, correct + wrong);
      onFinish({
        completed: false,
        score: Math.round(score * cfg.scoreMult),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo: correct,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, false),
        records,
        bonusLabel: `Arcade Livre · ${correct} palavras acertadas`,
      });
      return;
    }
    if (!endless && idx + 1 >= totalRounds) {
      const acc = correct / totalRounds;
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(score * cfg.scoreMult),
        correctCount: correct,
        wrongCount: wrong,
        maxCombo: correct,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records,
      });
      return;
    }
    setIdx((i) => i + 1);
    setVal('');
    setChecked(null);
    setShowHint(false);
    setRevealFirst(difficulty === 'facil');
    setSpaceWarning(false);
  };

  return (
    <form
      onSubmit={submit}
      className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
    >
      {/* Header Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: area.softBg, color: area.textColor }}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px]"
          >
            {cur.categoria}
          </span>
          <span className="font-mono text-slate-500">
            {endless ? `Palavra #${idx + 1}` : `Pergunta ${idx + 1}/${totalRounds}`}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          {endless && (
            <span className="text-rose-500 tracking-widest">{'♥'.repeat(Math.max(0, lives))}</span>
          )}
          <span className="font-bold text-slate-900 dark:text-white">
            {Math.round(score * cfg.scoreMult)} pts
          </span>
        </div>
      </div>

      {/* Explicit Single-Word Rule Callout */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
        <span className="font-bold inline-flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 shrink-0" />
          A resposta é SOMENTE 1 PALAVRA (sem espaços; acentos opcionais).
        </span>
        <span className="font-mono font-bold shrink-0">{targetNorm.length} letras</span>
      </div>

      {/* Well-Developed Question */}
      <h3 className="font-display font-bold text-lg sm:text-xl leading-snug text-slate-950 dark:text-white">
        {cur.pergunta}
      </h3>

      {/* Rich Description & Concrete Context */}
      <div className="space-y-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        <p>
          <strong className="text-slate-900 dark:text-white">Descrição:</strong> {cur.descricao}
        </p>
        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
          <strong className="text-slate-800 dark:text-slate-100">Contexto:</strong> {cur.contexto}
        </p>
      </div>

      {/* Visual Letter Slots */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 py-1" aria-label={`Palavra com ${targetNorm.length} letras`}>
        {targetNorm.split('').map((expectedChar, i) => {
          const typedChar = typedClean[i];
          const isHintFirst = i === 0 && revealFirst && !typedChar;
          const display = typedChar || (isHintFirst ? expectedChar : '');
          const slotStyle =
            checked === true
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
              : checked === false
                ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                : typedChar
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-slate-950 dark:text-white'
                  : isHintFirst
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/60 text-transparent';
          return (
            <span
              key={i}
              className={`w-7 h-9 sm:w-8 sm:h-10 rounded-lg border-2 font-mono font-bold text-base sm:text-lg flex items-center justify-center uppercase transition-colors ${slotStyle}`}
            >
              {checked === false ? expectedChar : display || '_'}
            </span>
          );
        })}
      </div>

      {/* Optional Hint Controls */}
      {checked === null && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint(true)}
            disabled={showHint}
            className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            {showHint ? 'Dica exibida' : 'Ver dica da palavra'}
          </button>
          {!revealFirst && (
            <button
              type="button"
              onClick={() => setRevealFirst(true)}
              className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Revelar 1ª letra ({targetNorm[0]})
            </button>
          )}
        </div>
      )}

      {showHint && checked === null && (
        <p className="text-xs sm:text-sm text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-xl px-3.5 py-2">
          <strong>Dica:</strong> {cur.dica}
        </p>
      )}

      {/* Single-Word Input Field */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>Digite uma única palavra:</span>
          <span>
            {typedClean.length}/{targetNorm.length} letras
          </span>
        </div>
        <input
          type="text"
          value={val}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          disabled={checked !== null}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Escreva a única palavra aqui..."
          className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-base sm:text-lg font-mono uppercase tracking-wider focus:outline-none focus:border-blue-600"
        />
        {spaceWarning && (
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Espaço removido automaticamente: a resposta deve ser somente uma palavra.
          </p>
        )}
      </div>

      {checked === null ? (
        <button
          type="submit"
          disabled={!val.trim()}
          style={{ backgroundColor: area.color }}
          className="btn-tactile py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer disabled:opacity-45"
        >
          Confirmar palavra
        </button>
      ) : (
        <div className="space-y-3">
          <div
            className={`rounded-xl p-3.5 border text-sm ${
              checked
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
            }`}
          >
            <p className="font-bold">
              {checked ? `Correto! A palavra é ${cur.resposta}.` : `Incorreto. A palavra esperada era ${cur.resposta}.`}
            </p>
            <p className="text-xs mt-1 opacity-90">{cur.descricao}</p>
          </div>
          <button
            type="button"
            onClick={next}
            style={{ backgroundColor: area.color }}
            className="btn-tactile w-full py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer"
          >
            {endless && lives <= 0
              ? 'Ver resultado'
              : !endless && idx + 1 >= totalRounds
                ? 'Ver resultado final'
                : 'Próxima pergunta'}
          </button>
        </div>
      )}
    </form>
  );
};

export const SoletrandoGame: React.FC<GameEngineProps> = (props) => {
  const { area, difficulty, terms, onFinish } = props;
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = useMemo(() => shuffle(terms).slice(0, 4), [terms]);
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = list[idx];

  const speak = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(cur.termo.toLowerCase());
      u.lang = 'pt-BR';
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null || !val.trim()) return;
    const ok = normalizeText(val) === normalizeText(cur.termo);
    setChecked(ok);
    setRecords((r) => [...r, { questionId: cur.id, enunciado: `Soletrar: ${cur.definicao}`, selectedLabel: val, correctLabel: cur.termo, correct: ok, explicacao: `${cur.termo}: ${cur.definicao}.` }]);
    if (ok) { setScore((s) => s + 180); setCorrect((c) => c + 1); sound.playCorrect(); }
    else { setWrong((w) => w + 1); sound.playWrong(); }
  };

  const next = () => {
    if (idx + 1 >= list.length) {
      const acc = correct / list.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(score * cfg.scoreMult), correctCount: correct, wrongCount: wrong, maxCombo: correct, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
      return;
    }
    setIdx((i) => i + 1);
    setVal('');
    setChecked(null);
  };

  return (
    <form onSubmit={submit} className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4 text-center">
      <div className="flex justify-between font-mono text-sm text-slate-500">
        <span>Palavra {idx + 1}/{list.length}</span>
        <span>{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <button type="button" onClick={speak} style={{ backgroundColor: area.color }} className="btn-tactile mx-auto px-6 py-4 rounded-2xl text-white font-display font-bold inline-flex items-center gap-2 border-b-4 border-black/25 cursor-pointer">
        <Volume2 className="w-5 h-5" /> Ouvir pronúncia
      </button>
      <p className="text-sm text-slate-600 dark:text-slate-300">Definição: <strong>{cur.definicao}</strong></p>
      <p className="text-xs font-mono text-slate-500">
        Pista visual: {cur.termo[0]} {'_ '.repeat(Math.max(1, cur.termo.length - 2))} {cur.termo[cur.termo.length - 1]} ({cur.termo.length} letras)
      </p>
      <input type="text" value={val} disabled={checked !== null} onChange={(e) => setVal(e.target.value)} placeholder="Soletre a palavra aqui..." className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-center font-mono text-lg uppercase" />
      {checked === null ? (
        <button type="submit" style={{ backgroundColor: area.color }} className="btn-tactile py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">Conferir grafia</button>
      ) : (
        <div className="space-y-2">
          <p className={`text-sm font-bold ${checked ? 'text-emerald-600' : 'text-rose-600'}`}>{checked ? 'Grafia perfeita!' : `Grafia correta: ${cur.termo}`}</p>
          <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile w-full py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">Próxima</button>
        </div>
      )}
    </form>
  );
};

export const ForcaGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = useMemo(() => shuffle(terms.filter((t) => stripAccentsUpper(t.termo).length <= 12)).slice(0, 3), [terms]);
  const [idx, setIdx] = useState(0);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrongRounds, setWrongRounds] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const word = stripAccentsUpper(list[idx].termo);
  const misses = guessed.filter((l) => !word.includes(l)).length;
  const maxMisses = 6;
  const wonRound = word.split('').every((ch) => guessed.includes(ch));
  const lostRound = misses >= maxMisses;
  const roundOver = wonRound || lostRound;

  const guess = (ch: string) => {
    if (roundOver || guessed.includes(ch)) return;
    const next = [...guessed, ch];
    setGuessed(next);
    if (word.includes(ch)) sound.playCorrect();
    else sound.playWrong();
  };

  const next = () => {
    const nr = [...records, { questionId: list[idx].id, enunciado: list[idx].definicao, selectedLabel: wonRound ? word : 'Não descoberta', correctLabel: word, correct: wonRound, explicacao: `${list[idx].termo}: ${list[idx].definicao}.` }];
    const ns = wonRound ? score + (220 - misses * 20) : score;
    const nc = wonRound ? correct + 1 : correct;
    const nw = wonRound ? wrongRounds : wrongRounds + 1;
    setRecords(nr);
    setScore(ns);
    setCorrect(nc);
    setWrongRounds(nw);

    if (idx + 1 >= list.length) {
      const acc = nc / list.length;
      onFinish({ completed: acc >= 0.34, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.34), records: nr });
      return;
    }
    setIdx((i) => i + 1);
    setGuessed([]);
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col items-center gap-4">
      <div className="w-full flex justify-between font-mono text-sm text-slate-500">
        <span>Palavra {idx + 1}/{list.length}</span>
        <span>Erros {misses}/{maxMisses}</span>
      </div>
      <svg width="140" height="130" viewBox="0 0 140 130" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="4" fill="none" strokeLinecap="round">
        <line x1="20" y1="120" x2="100" y2="120" />
        <line x1="40" y1="120" x2="40" y2="15" />
        <line x1="40" y1="15" x2="95" y2="15" />
        <line x1="95" y1="15" x2="95" y2="30" />
        {misses >= 1 && <circle cx="95" cy="42" r="12" />}
        {misses >= 2 && <line x1="95" y1="54" x2="95" y2="85" />}
        {misses >= 3 && <line x1="95" y1="62" x2="76" y2="76" />}
        {misses >= 4 && <line x1="95" y1="62" x2="114" y2="76" />}
        {misses >= 5 && <line x1="95" y1="85" x2="80" y2="106" />}
        {misses >= 6 && <line x1="95" y1="85" x2="110" y2="106" />}
      </svg>
      <p className="text-center text-sm sm:text-base font-medium">{list[idx].definicao}</p>
      <div className="flex flex-wrap justify-center gap-2 font-mono text-2xl font-bold">
        {word.split('').map((ch, i) => (
          <span key={i} className="w-9 h-11 border-b-4 border-slate-400 flex items-center justify-center">
            {guessed.includes(ch) || lostRound ? ch : ''}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5 max-w-lg">
        {ALPHABET.map((ch) => {
          const used = guessed.includes(ch);
          const hit = used && word.includes(ch);
          return (
            <button key={ch} type="button" disabled={used || roundOver} onClick={() => guess(ch)} className={`w-9 h-10 rounded-lg font-mono font-bold text-sm border cursor-pointer ${!used ? 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:bg-slate-200' : hit ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-rose-100 dark:bg-rose-950/50 text-rose-500 border-rose-300 opacity-60'}`}>
              {ch}
            </button>
          );
        })}
      </div>
      {roundOver && (
        <button type="button" onClick={next} style={{ backgroundColor: area.color }} className="btn-tactile px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
          {wonRound ? 'Acertou! Continuar' : `Era ${word} · Continuar`}
        </button>
      )}
    </div>
  );
};

export const CacaPalavrasGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const size = 10;
  const puzzle = useMemo(() => {
    const selected = shuffle(terms.filter((t) => stripAccentsUpper(t.termo).length >= 4 && stripAccentsUpper(t.termo).length <= 8)).slice(0, 4);
    const grid = Array.from({ length: size }, () => Array<string>(size).fill(''));
    const placed: { word: string; def: string; cells: string[] }[] = [];

    selected.forEach((t, idx) => {
      const w = stripAccentsUpper(t.termo);
      const horiz = idx % 2 === 0;
      for (let tries = 0; tries < 60; tries++) {
        const r = Math.floor(Math.random() * (horiz ? size : size - w.length));
        const c = Math.floor(Math.random() * (horiz ? size - w.length : size));
        let ok = true;
        const cells: string[] = [];
        for (let k = 0; k < w.length; k++) {
          const rr = horiz ? r : r + k;
          const cc = horiz ? c + k : c;
          if (grid[rr][cc] && grid[rr][cc] !== w[k]) { ok = false; break; }
          cells.push(`${rr},${cc}`);
        }
        if (ok) {
          for (let k = 0; k < w.length; k++) {
            const rr = horiz ? r : r + k;
            const cc = horiz ? c + k : c;
            grid[rr][cc] = w[k];
          }
          placed.push({ word: w, def: t.definicao, cells });
          break;
        }
      }
    });
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!grid[r][c]) grid[r][c] = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
    }
    return { grid, placed };
  }, [terms]);

  const [anchor, setAnchor] = useState<[number, number] | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const [foundCells, setFoundCells] = useState<Set<string>>(new Set());
  const [startTime] = useState(() => Date.now());

  const clickCell = (r: number, c: number) => {
    if (!anchor) {
      setAnchor([r, c]);
      sound.playKeyTick();
      return;
    }
    const [r0, c0] = anchor;
    setAnchor(null);
    if (r0 !== r && c0 !== c) return;
    const dr = Math.sign(r - r0);
    const dc = Math.sign(c - c0);
    const len = Math.max(Math.abs(r - r0), Math.abs(c - c0)) + 1;
    let str = '';
    const cells: string[] = [];
    for (let k = 0; k < len; k++) {
      const rr = r0 + dr * k;
      const cc = c0 + dc * k;
      str += puzzle.grid[rr][cc];
      cells.push(`${rr},${cc}`);
    }
    const rev = str.split('').reverse().join('');
    const match = puzzle.placed.find((p) => !found.includes(p.word) && (p.word === str || p.word === rev));
    if (match) {
      const nextFound = [...found, match.word];
      const nextCells = new Set(foundCells);
      cells.forEach((x) => nextCells.add(x));
      setFound(nextFound);
      setFoundCells(nextCells);
      sound.playCorrect();
      if (nextFound.length >= puzzle.placed.length) {
        sound.playVictory();
        onFinish({
          completed: true,
          score: Math.round(nextFound.length * 190 * cfg.scoreMult),
          correctCount: nextFound.length,
          wrongCount: 0,
          maxCombo: nextFound.length,
          timeSec: Math.round((Date.now() - startTime) / 1000),
          stars: 3,
          records: puzzle.placed.map((p) => ({ questionId: `dyn-${p.word}`, enunciado: p.def, selectedLabel: p.word, correctLabel: p.word, correct: true, explicacao: `${p.word}: ${p.def}.` })),
        });
      }
    } else {
      sound.playWrong();
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-3xl mx-auto">
      <div className="md:col-span-2 grid grid-cols-10 gap-1 p-3 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 select-none">
        {puzzle.grid.map((row, r) =>
          row.map((ch, c) => {
            const key = `${r},${c}`;
            const isFound = foundCells.has(key);
            const isAnchor = anchor && anchor[0] === r && anchor[1] === c;
            return (
              <button
                key={key}
                type="button"
                onClick={() => clickCell(r, c)}
                className={`aspect-square rounded-md font-mono font-bold text-sm sm:text-base flex items-center justify-center cursor-pointer transition-colors ${
                  isFound ? 'bg-emerald-500 text-white' : isAnchor ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {ch}
              </button>
            );
          })
        )}
      </div>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-3">
        <p className="font-display font-bold text-base">Encontre ({found.length}/{puzzle.placed.length})</p>
        <p className="text-xs text-slate-500">Clique na primeira e depois na última letra (horizontal ou vertical).</p>
        <ul className="space-y-2 text-xs">
          {puzzle.placed.map((p) => {
            const done = found.includes(p.word);
            return (
              <li key={p.word} className={`p-2 rounded-lg border ${done ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 line-through' : 'border-slate-200 dark:border-slate-700'}`}>
                <p className="font-mono font-bold">{done ? p.word : `${p.word[0]}${'•'.repeat(p.word.length - 1)} (${p.word.length})`}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">{p.def}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export const PalavrasCruzadasGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const entries = useMemo(() => shuffle(terms.filter((t) => stripAccentsUpper(t.termo).length <= 9)).slice(0, 4), [terms]);
  const [answers, setAnswers] = useState<string[]>(() => entries.map(() => ''));
  const [checked, setChecked] = useState(false);
  const [startTime] = useState(() => Date.now());

  const verify = () => {
    setChecked(true);
    let okCount = 0;
    const records: AnsweredRecord[] = entries.map((e, i) => {
      const target = stripAccentsUpper(e.termo);
      const user = stripAccentsUpper(answers[i]);
      const ok = user === target;
      if (ok) okCount++;
      return { questionId: e.id, enunciado: e.definicao, selectedLabel: user || '(vazio)', correctLabel: target, correct: ok, explicacao: `${e.termo}: ${e.definicao}.` };
    });
    if (okCount >= 2) sound.playCorrect();
    else sound.playWrong();
    window.setTimeout(() => {
      const acc = okCount / entries.length;
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(okCount * 200 * cfg.scoreMult),
        correctCount: okCount,
        wrongCount: entries.length - okCount,
        maxCombo: okCount,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records,
      });
    }, 850);
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4">
      <p className="font-display font-bold text-lg">Preencha os termos horizontais com base nas pistas:</p>
      <div className="space-y-4">
        {entries.map((e, i) => {
          const target = stripAccentsUpper(e.termo);
          const cur = stripAccentsUpper(answers[i]);
          const ok = checked && cur === target;
          return (
            <div key={e.id} className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                <span className="font-mono font-bold mr-1.5">{i + 1}.</span>
                {e.definicao} <span className="text-xs text-slate-500">({target.length} letras · começa com {target[0]})</span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {target.split('').map((_, ci) => (
                  <div key={ci} className={`w-9 h-10 rounded-lg border-2 font-mono font-bold text-base flex items-center justify-center ${checked ? (ok ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-rose-50 border-rose-500 text-rose-800') : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600'}`}>
                    {cur[ci] ?? ''}
                  </div>
                ))}
                <input
                  type="text"
                  maxLength={target.length}
                  disabled={checked}
                  value={answers[i]}
                  onChange={(ev) => {
                    const next = [...answers];
                    next[i] = ev.target.value;
                    setAnswers(next);
                  }}
                  placeholder="Digitar…"
                  className="ml-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-sm uppercase w-36"
                />
              </div>
              {checked && !ok && <p className="text-xs text-rose-600 font-mono">Correto: {target}</p>}
            </div>
          );
        })}
      </div>
      <button type="button" disabled={checked} onClick={verify} style={{ backgroundColor: area.color }} className="btn-tactile self-end px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
        Conferir cruzadas
      </button>
    </div>
  );
};
