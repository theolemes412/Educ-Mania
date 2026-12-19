import React, { useEffect, useMemo, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { CLASSIFICATION_SETS, SEQUENCE_SETS } from '../../data/extraChallenges';
import { DIFFICULTY_CONFIG, computeStars, shuffle } from '../../core/utils';
import { sound } from '../../core/audio';
import { ArrowDown, ArrowUp } from 'lucide-react';

export const AssociacaoGame: React.FC<GameEngineProps> = ({ difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pairs = useMemo(() => shuffle(terms).slice(0, 5), [terms]);
  const rightCol = useMemo(() => shuffle(pairs), [pairs]);
  const [leftSel, setLeftSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState(0);
  const [startTime] = useState(() => Date.now());

  const clickRight = (id: string) => {
    if (!leftSel || matched.includes(id)) return;
    if (leftSel === id) {
      const next = [...matched, id];
      setMatched(next);
      setLeftSel(null);
      sound.playCorrect();
      if (next.length >= pairs.length) {
        sound.playVictory();
        const acc = pairs.length / (pairs.length + wrong);
        onFinish({
          completed: true,
          score: Math.round(Math.max(150, pairs.length * 140 - wrong * 30) * cfg.scoreMult),
          correctCount: pairs.length,
          wrongCount: wrong,
          maxCombo: pairs.length,
          timeSec: Math.round((Date.now() - startTime) / 1000),
          stars: computeStars(acc, true),
          records: pairs.map((p) => ({ questionId: p.id, enunciado: p.termo, selectedLabel: p.definicao, correctLabel: p.definicao, correct: true, explicacao: `${p.termo}: ${p.definicao}.` })),
        });
      }
    } else {
      setWrong((w) => w + 1);
      setLeftSel(null);
      sound.playWrong();
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-3">
      <div className="flex justify-between font-mono text-sm text-slate-500">
        <span>Pares ligados: {matched.length}/{pairs.length}</span>
        <span>Erros: {wrong}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          {pairs.map((p) => {
            const done = matched.includes(p.id);
            return (
              <button key={p.id} type="button" disabled={done} onClick={() => { setLeftSel(p.id); sound.playClick(); }} className={`w-full text-left px-4 py-3.5 rounded-xl border-2 border-b-4 font-display font-bold text-sm cursor-pointer ${done ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 opacity-60' : leftSel === p.id ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}`}>
                {p.termo}
              </button>
            );
          })}
        </div>
        <div className="space-y-2.5">
          {rightCol.map((p) => {
            const done = matched.includes(p.id);
            return (
              <button key={p.id} type="button" disabled={done || !leftSel} onClick={() => clickRight(p.id)} className={`w-full text-left px-4 py-3.5 rounded-xl border-2 border-b-4 text-xs sm:text-sm cursor-pointer ${done ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 opacity-60' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-400'}`}>
                {p.definicao}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CombineParesGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pairCount = difficulty === 'facil' ? 4 : 6;
  const pairs = useMemo(() => shuffle(terms).slice(0, pairCount), [terms, pairCount]);
  const cards = useMemo(
    () =>
      shuffle([
        ...pairs.map((p) => ({ uid: `${p.id}-a`, pairId: p.id, text: p.termo, isTerm: true })),
        ...pairs.map((p) => ({ uid: `${p.id}-b`, pairId: p.id, text: p.definicao, isTerm: false })),
      ]),
    [pairs]
  );

  const [flipped, setFlipped] = useState<string[]>([]);
  const [solved, setSolved] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [startTime] = useState(() => Date.now());

  const clickCard = (uid: string) => {
    if (flipped.length >= 2 || flipped.includes(uid)) return;
    const card = cards.find((c) => c.uid === uid)!;
    if (solved.includes(card.pairId)) return;
    sound.playClick();
    const next = [...flipped, uid];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [c1, c2] = next.map((id) => cards.find((c) => c.uid === id)!);
      if (c1.pairId === c2.pairId) {
        const ns = [...solved, c1.pairId];
        setSolved(ns);
        setFlipped([]);
        sound.playCorrect();
        if (ns.length >= pairCount) {
          sound.playVictory();
          const eff = Math.min(1, (pairCount * 1.4) / Math.max(pairCount, moves + 1));
          onFinish({
            completed: true,
            score: Math.round(Math.max(200, pairCount * 150 - Math.max(0, moves + 1 - pairCount) * 20) * cfg.scoreMult),
            correctCount: pairCount,
            wrongCount: Math.max(0, moves + 1 - pairCount),
            maxCombo: pairCount,
            timeSec: Math.round((Date.now() - startTime) / 1000),
            stars: computeStars(eff, true),
            records: pairs.map((p) => ({ questionId: p.id, enunciado: p.termo, selectedLabel: p.definicao, correctLabel: p.definicao, correct: true, explicacao: `${p.termo}: ${p.definicao}.` })),
          });
        }
      } else {
        window.setTimeout(() => setFlipped([]), 850);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-3">
      <div className="flex justify-between font-mono text-sm text-slate-500">
        <span>Pares: {solved.length}/{pairCount}</span>
        <span>Tentativas: {moves}</span>
      </div>
      <div className={`grid gap-3 ${pairCount === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'}`}>
        {cards.map((c) => {
          const open = flipped.includes(c.uid) || solved.includes(c.pairId);
          return (
            <button
              key={c.uid}
              type="button"
              onClick={() => clickCard(c.uid)}
              style={!open ? { backgroundColor: area.color } : undefined}
              className={`h-28 p-2.5 rounded-xl border-2 border-b-4 text-center flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                open ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600' : 'text-white border-black/25'
              } ${solved.includes(c.pairId) ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30' : ''}`}
            >
              {open ? (
                <span className={c.isTerm ? 'font-display font-bold text-sm' : 'text-[11px] sm:text-xs leading-tight'}>{c.text}</span>
              ) : (
                <span className="font-display font-bold text-2xl">?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ClassificacaoGame: React.FC<GameEngineProps> = ({ area, difficulty, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const set = useMemo(() => shuffle(CLASSIFICATION_SETS[area.id])[0], [area.id]);
  const [items] = useState(() => shuffle(set.itens));
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [selectedItem, setSelectedItem] = useState<string | null>(items[0]?.texto ?? null);
  const [checked, setChecked] = useState(false);
  const [startTime] = useState(() => Date.now());

  const assign = (catIdx: number) => {
    if (!selectedItem || checked) return;
    sound.playClick();
    const next = { ...placed, [selectedItem]: catIdx };
    setPlaced(next);
    const remaining = items.find((it) => it.texto !== selectedItem && next[it.texto] === undefined);
    setSelectedItem(remaining?.texto ?? null);
  };

  const verify = () => {
    setChecked(true);
    let ok = 0;
    const records: AnsweredRecord[] = items.map((it) => {
      const right = placed[it.texto] === it.categoria;
      if (right) ok++;
      return { questionId: `dyn-${it.texto}`, enunciado: it.texto, selectedLabel: set.categorias[placed[it.texto] ?? 0], correctLabel: set.categorias[it.categoria], correct: right, explicacao: it.explicacao };
    });
    if (ok >= items.length / 2) sound.playCorrect();
    else sound.playWrong();
    window.setTimeout(() => {
      const acc = ok / items.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ok * 110 * cfg.scoreMult), correctCount: ok, wrongCount: items.length - ok, maxCombo: ok, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
    }, 800);
  };

  const unplaced = items.filter((it) => placed[it.texto] === undefined);

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      <h3 className="font-display font-bold text-xl">{set.titulo}</h3>
      <p className="text-xs text-slate-500">Selecione um item abaixo e clique no grupo correspondente.</p>
      <div className="flex flex-wrap gap-2 min-h-[48px] p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70">
        {unplaced.map((it) => (
          <button key={it.texto} type="button" onClick={() => setSelectedItem(it.texto)} className={`px-3 py-1.5 rounded-lg border-2 text-sm font-medium cursor-pointer ${selectedItem === it.texto ? 'bg-slate-900 text-white border-slate-900' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'}`}>
            {it.texto}
          </button>
        ))}
        {unplaced.length === 0 && <span className="text-xs text-slate-500 self-center">Todos os itens distribuídos!</span>}
      </div>
      <div className={`grid gap-3 ${set.categorias.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {set.categorias.map((cat, ci) => (
          <button key={cat} type="button" onClick={() => assign(ci)} className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 hover:border-slate-400 min-h-[150px] flex flex-col gap-2 cursor-pointer">
            <span className="font-display font-bold text-base" style={{ color: area.color }}>{cat}</span>
            <div className="flex flex-wrap gap-1.5">
              {items.filter((it) => placed[it.texto] === ci).map((it) => (
                <span key={it.texto} className={`px-2.5 py-1 rounded-md text-xs font-semibold ${!checked ? 'bg-slate-100 dark:bg-slate-800' : it.categoria === ci ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {it.texto}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
      <button type="button" disabled={unplaced.length > 0 || checked} onClick={verify} style={{ backgroundColor: area.color }} className="btn-tactile self-end px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 disabled:opacity-45 cursor-pointer">
        Verificar classificação
      </button>
    </div>
  );
};

export const ClassificacaoRapidaGame: React.FC<GameEngineProps> = ({ area, difficulty, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const set = useMemo(() => CLASSIFICATION_SETS[area.id].find((s) => s.categorias.length === 2) ?? CLASSIFICATION_SETS[area.id][0], [area.id]);
  const items = useMemo(() => shuffle(set.itens), [set]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(difficulty === 'dificil' ? 20 : 30);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const done = (fc: number, fw: number, fr: AnsweredRecord[]) => {
    const acc = fc / items.length;
    onFinish({ completed: acc >= 0.4, score: Math.round((fc * 110 + timeLeft * 5) * cfg.scoreMult), correctCount: fc, wrongCount: fw, maxCombo: fc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: fr });
  };

  useEffect(() => {
    if (timeLeft <= 0) { done(correct, wrong + (items.length - idx), records); return; }
    const t = window.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  });

  const pick = (ci: number) => {
    const it = items[idx];
    const ok = it.categoria === ci;
    const nr = [...records, { questionId: `dyn-${it.texto}`, enunciado: it.texto, selectedLabel: set.categorias[ci], correctLabel: set.categorias[it.categoria], correct: ok, explicacao: it.explicacao }];
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setCorrect(nc); setWrong(nw);
    if (ok) sound.playCorrect(); else sound.playWrong();
    if (idx + 1 >= items.length) done(nc, nw, nr);
    else setIdx((i) => i + 1);
  };

  return (
    <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-5 text-center">
      <div className="flex justify-between font-mono text-sm tabular-nums text-slate-500">
        <span>{idx + 1}/{items.length}</span>
        <span className={timeLeft <= 6 ? 'text-rose-600 font-bold' : ''}>{timeLeft}s</span>
      </div>
      <div className="py-10 px-4 rounded-2xl bg-slate-900 text-white font-display font-bold text-2xl">{items[idx].texto}</div>
      <div className="grid grid-cols-2 gap-3">
        {set.categorias.map((c, ci) => (
          <button key={c} type="button" onClick={() => pick(ci)} style={{ backgroundColor: ci === 0 ? '#1D6FE2' : '#E11D48' }} className="btn-tactile py-3.5 px-3 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
            {c}
          </button>
        ))}
      </div>
    </div>
  );
};

export const OrdemClassificacaoGame: React.FC<GameEngineProps> = ({ area, difficulty, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const set = useMemo(() => shuffle(SEQUENCE_SETS[area.id])[0], [area.id]);
  const [list, setList] = useState<string[]>(() => shuffle(set.itensOrdenados));
  const [checked, setChecked] = useState(false);
  const [startTime] = useState(() => Date.now());

  const swap = (i: number, j: number) => {
    if (j < 0 || j >= list.length || checked) return;
    sound.playKeyTick();
    const copy = [...list];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    setList(copy);
  };

  const verify = () => {
    setChecked(true);
    let ok = 0;
    list.forEach((v, i) => { if (v === set.itensOrdenados[i]) ok++; });
    if (ok === list.length) sound.playVictory();
    else sound.playWrong();
    window.setTimeout(() => {
      const acc = ok / list.length;
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(ok * 160 * cfg.scoreMult),
        correctCount: ok,
        wrongCount: list.length - ok,
        maxCombo: ok,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records: [{ questionId: set.id, enunciado: set.titulo, selectedLabel: list.join(' → '), correctLabel: set.itensOrdenados.join(' → '), correct: ok === list.length, explicacao: set.explicacao }],
      });
    }, 900);
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4">
      <div>
        <h3 className="font-display font-bold text-xl">{set.titulo}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{set.instrucao}</p>
      </div>
      <div className="space-y-2">
        {list.map((item, i) => {
          const right = checked && item === set.itensOrdenados[i];
          return (
            <div key={item} className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 ${!checked ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' : right ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-rose-50 border-rose-500 text-rose-900'}`}>
              <span className="text-sm font-semibold"><strong className="font-mono mr-2">{i + 1}.</strong>{item}</span>
              <div className="flex gap-1">
                <button type="button" disabled={i === 0 || checked} onClick={() => swap(i, i - 1)} aria-label="Subir" className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-600 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
                <button type="button" disabled={i === list.length - 1 || checked} onClick={() => swap(i, i + 1)} aria-label="Descer" className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-600 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" disabled={checked} onClick={verify} style={{ backgroundColor: area.color }} className="btn-tactile self-end px-6 py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 cursor-pointer">
        Confirmar ordem
      </button>
    </div>
  );
};

export const FlashcardsGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const deck = useMemo(() => shuffle(terms).slice(0, 6), [terms]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knew, setKnew] = useState(0);
  const [review, setReview] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = deck[idx];

  const rate = (ok: boolean) => {
    const nr = [...records, { questionId: cur.id, enunciado: cur.termo, selectedLabel: ok ? 'Já dominava' : 'Revisar depois', correctLabel: cur.definicao, correct: ok, explicacao: `${cur.termo}: ${cur.definicao}.` }];
    const nk = ok ? knew + 1 : knew;
    const nrv = ok ? review : review + 1;
    setRecords(nr); setKnew(nk); setReview(nrv);
    if (ok) sound.playCorrect(); else sound.playClick();
    if (idx + 1 >= deck.length) {
      onFinish({ completed: true, score: Math.round((nk * 120 + nrv * 40) * cfg.scoreMult), correctCount: nk, wrongCount: nrv, maxCombo: nk, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(nk / deck.length, true), records: nr });
      return;
    }
    setIdx((i) => i + 1);
    setFlipped(false);
  };

  return (
    <div className="max-w-lg mx-auto flex flex-col gap-4 text-center">
      <p className="font-mono text-sm text-slate-500">Cartão {idx + 1}/{deck.length} · Clique para virar</p>
      <button type="button" onClick={() => { setFlipped((f) => !f); sound.playClick(); }} className="min-h-[220px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-700 p-8 flex flex-col items-center justify-center gap-2 cursor-pointer">
        <span className="text-xs font-semibold text-slate-400">{flipped ? 'VERSO (DEFINIÇÃO)' : 'FRENTE (CONCEITO)'}</span>
        <span className={flipped ? 'text-lg font-medium leading-relaxed' : 'font-display font-bold text-3xl'} style={!flipped ? { color: area.color } : undefined}>
          {flipped ? cur.definicao : cur.termo}
        </span>
      </button>
      {flipped && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => rate(false)} className="btn-tactile py-3 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-b-4 border-amber-700 cursor-pointer">Revisar depois</button>
          <button type="button" onClick={() => rate(true)} className="btn-tactile py-3 rounded-xl bg-emerald-600 text-white font-display font-bold text-sm border-b-4 border-emerald-800 cursor-pointer">Já sabia!</button>
        </div>
      )}
    </div>
  );
};

export const AssistaMemorizeGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const seqLen = difficulty === 'facil' ? 4 : 5;
  const seq = useMemo(() => shuffle(terms).slice(0, seqLen), [terms, seqLen]);
  const options = useMemo(() => shuffle(seq), [seq]);
  const [countdown, setCountdown] = useState(5);
  const [picked, setPicked] = useState<string[]>([]);
  const [startTime] = useState(() => Date.now());

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  const choose = (termo: string) => {
    if (countdown > 0 || picked.includes(termo)) return;
    const next = [...picked, termo];
    setPicked(next);
    sound.playClick();
    if (next.length >= seq.length) {
      let ok = 0;
      next.forEach((v, i) => { if (v === seq[i].termo) ok++; });
      const acc = ok / seq.length;
      if (acc >= 0.6) sound.playVictory(); else sound.playWrong();
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(ok * 160 * cfg.scoreMult),
        correctCount: ok,
        wrongCount: seq.length - ok,
        maxCombo: ok,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records: [{ questionId: 'dyn-mem', enunciado: 'Sequência memorizada', selectedLabel: next.join(' → '), correctLabel: seq.map((s) => s.termo).join(' → '), correct: ok === seq.length, explicacao: 'A atenção à ordem fortalece a memória de trabalho.' }],
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4 text-center">
      {countdown > 0 ? (
        <>
          <h3 className="font-display font-bold text-xl">Memorize a ordem ({countdown}s)</h3>
          <div className="flex flex-wrap justify-center gap-2.5">
            {seq.map((s, i) => (
              <div key={s.id} style={{ backgroundColor: area.color }} className="px-4 py-3 rounded-xl text-white font-display font-bold text-sm">
                {i + 1}. {s.termo}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h3 className="font-display font-bold text-xl">Reconstrua a sequência ({picked.length}/{seq.length})</h3>
          <div className="flex flex-wrap justify-center gap-2 min-h-[44px]">
            {picked.map((p, i) => <span key={p} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">{i + 1}. {p}</span>)}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {options.map((o) => (
              <button key={o.id} type="button" disabled={picked.includes(o.termo)} onClick={() => choose(o.termo)} className="py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 font-display font-bold text-sm disabled:opacity-35 cursor-pointer hover:border-slate-400">
                {o.termo}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const VirePecasGame: React.FC<GameEngineProps> = ({ area, difficulty, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const set = useMemo(() => CLASSIFICATION_SETS[area.id][0], [area.id]);
  const targetCat = 0;
  const tiles = useMemo(() => shuffle(set.itens).slice(0, 6), [set]);
  const totalTargets = tiles.filter((t) => t.categoria === targetCat).length;
  const [revealed, setRevealed] = useState<string[]>([]);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [startTime] = useState(() => Date.now());

  const flip = (texto: string, isTarget: boolean) => {
    if (revealed.includes(texto)) return;
    const next = [...revealed, texto];
    setRevealed(next);
    const nc = isTarget ? correct + 1 : correct;
    const nw = isTarget ? wrong : wrong + 1;
    setCorrect(nc); setWrong(nw);
    if (isTarget) sound.playCorrect(); else sound.playWrong();
    if (nc >= totalTargets || nw >= 3) {
      const won = nc >= totalTargets;
      onFinish({
        completed: won,
        score: Math.round(Math.max(100, nc * 180 - nw * 40) * cfg.scoreMult),
        correctCount: nc,
        wrongCount: nw,
        maxCombo: nc,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(nc / Math.max(1, nc + nw), won),
        records: tiles.filter((t) => next.includes(t.texto)).map((t) => ({ questionId: `dyn-${t.texto}`, enunciado: t.texto, selectedLabel: set.categorias[targetCat], correctLabel: set.categorias[t.categoria], correct: t.categoria === targetCat, explicacao: t.explicacao })),
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-4 text-center">
      <h3 className="font-display font-bold text-xl">Encontre apenas: <span style={{ color: area.color }}>{set.categorias[targetCat]}</span></h3>
      <p className="text-xs font-mono text-slate-500">Encontrados {correct}/{totalTargets} · Erros {wrong}/3</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {tiles.map((t) => {
          const open = revealed.includes(t.texto);
          const hit = t.categoria === targetCat;
          return (
            <button key={t.texto} type="button" onClick={() => flip(t.texto, hit)} className={`h-24 rounded-xl border-2 border-b-4 p-3 font-display font-bold text-sm cursor-pointer ${!open ? 'bg-slate-800 text-white border-slate-950 hover:bg-slate-700' : hit ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-rose-50 border-rose-500 text-rose-900'}`}>
              {t.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
};
