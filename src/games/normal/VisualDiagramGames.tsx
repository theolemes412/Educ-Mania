import React, { useMemo, useState } from 'react';
import { AnsweredRecord, DiagramSet, GameEngineProps } from '../../types/game';
import { DIAGRAM_SETS } from '../../data/extraChallenges';
import { DIFFICULTY_CONFIG, computeStars, shuffle } from '../../core/utils';
import { sound } from '../../core/audio';
import { Eye } from 'lucide-react';

const DiagramSvg: React.FC<{ svgKey: DiagramSet['svgKey'] }> = ({ svgKey }) => {
  if (svgKey === 'cpu-arch') {
    return (
      <svg viewBox="0 0 400 240" className="w-full h-full">
        <rect width="400" height="240" fill="#F1F5F9" />
        <rect x="130" y="25" width="140" height="65" rx="12" fill="#1D6FE2" />
        <rect x="130" y="125" width="140" height="65" rx="12" fill="#0F766E" />
        <rect x="20" y="88" width="85" height="64" rx="10" fill="#334155" />
        <rect x="295" y="88" width="85" height="64" rx="10" fill="#334155" />
        <line x1="105" y1="120" x2="130" y2="120" stroke="#0F172A" strokeWidth="4" />
        <line x1="270" y1="120" x2="295" y2="120" stroke="#0F172A" strokeWidth="4" />
        <line x1="200" y1="90" x2="200" y2="125" stroke="#0F172A" strokeWidth="4" />
      </svg>
    );
  }
  if (svgKey === 'earth-layers') {
    return (
      <svg viewBox="0 0 400 240" className="w-full h-full">
        <rect width="400" height="240" fill="#0F172A" />
        <circle cx="200" cy="128" r="106" fill="#2563EB" stroke="#92400E" strokeWidth="10" />
        <circle cx="200" cy="128" r="82" fill="#EA580C" />
        <circle cx="200" cy="128" r="48" fill="#F59E0B" />
        <circle cx="200" cy="128" r="22" fill="#FEF08A" />
      </svg>
    );
  }
  if (svgKey === 'right-triangle') {
    return (
      <svg viewBox="0 0 400 240" className="w-full h-full">
        <rect width="400" height="240" fill="#F8FAFC" />
        <polygon points="105,40 105,195 310,195" fill="#DCFCE7" stroke="#16A34A" strokeWidth="5" strokeLinejoin="round" />
        <rect x="105" y="170" width="25" height="25" fill="none" stroke="#117536" strokeWidth="3" />
        <text x="275" y="184" fontSize="18" fontWeight="bold" fill="#117536">θ</text>
      </svg>
    );
  }
  // food-pyramid
  return (
    <svg viewBox="0 0 400 240" className="w-full h-full">
      <rect width="400" height="240" fill="#FFF1F2" />
      <polygon points="200,20 155,70 245,70" fill="#E11D48" />
      <polygon points="155,70 115,120 285,120 245,70" fill="#F97316" />
      <polygon points="115,120 75,170 325,170 285,120" fill="#16A34A" />
      <polygon points="75,170 35,220 365,220 325,170" fill="#0284C7" />
    </svg>
  );
};

export const ImagemLegendaGame: React.FC<GameEngineProps> = ({ area, difficulty, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const diagram = DIAGRAM_SETS[area.id][0];
  const labels = useMemo(() => shuffle(diagram.pins.map((p) => p.label)), [diagram]);
  const [selectedPin, setSelectedPin] = useState<string>(diagram.pins[0].id);
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [startTime] = useState(() => Date.now());

  const placeLabel = (label: string) => {
    if (checked) return;
    sound.playClick();
    const next = { ...assigned };
    Object.keys(next).forEach((k) => { if (next[k] === label) delete next[k]; });
    next[selectedPin] = label;
    setAssigned(next);
    const nextEmpty = diagram.pins.find((p) => p.id !== selectedPin && !next[p.id]);
    if (nextEmpty) setSelectedPin(nextEmpty.id);
  };

  const verify = () => {
    setChecked(true);
    let ok = 0;
    const records: AnsweredRecord[] = diagram.pins.map((p, i) => {
      const right = assigned[p.id] === p.label;
      if (right) ok++;
      return { questionId: `${diagram.id}-${p.id}`, enunciado: `${diagram.titulo} — Marcador ${i + 1}`, selectedLabel: assigned[p.id] ?? '(vazio)', correctLabel: p.label, correct: right, explicacao: p.dica };
    });
    if (ok >= 2) sound.playCorrect(); else sound.playWrong();
    window.setTimeout(() => {
      const acc = ok / diagram.pins.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ok * 180 * cfg.scoreMult), correctCount: ok, wrongCount: diagram.pins.length - ok, maxCombo: ok, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records });
    }, 850);
  };

  const usedLabels = new Set(Object.values(assigned));
  const curPin = diagram.pins.find((p) => p.id === selectedPin);

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      <div>
        <h3 className="font-display font-bold text-xl">{diagram.titulo}</h3>
        <p className="text-xs text-slate-500">{diagram.subtitulo}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="relative aspect-[5/3] rounded-2xl overflow-hidden border-2 border-slate-300 dark:border-slate-700">
          <DiagramSvg svgKey={diagram.svgKey} />
          {diagram.pins.map((p, i) => {
            const val = assigned[p.id];
            const isSel = selectedPin === p.id;
            const right = checked && val === p.label;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPin(p.id)}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono font-bold text-xs border-2 cursor-pointer transition-transform ${
                  checked ? (right ? 'bg-emerald-600 text-white border-white' : 'bg-rose-600 text-white border-white') : isSel ? 'bg-amber-400 text-slate-950 border-slate-900 scale-125' : val ? 'bg-slate-900 text-white border-white' : 'bg-white text-slate-900 border-slate-900'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4">
          {curPin && !checked && (
            <p className="text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
              Marcador <strong>{diagram.pins.indexOf(curPin) + 1}</strong>: {curPin.dica}
            </p>
          )}
          <div className="space-y-2">
            {labels.map((lbl) => (
              <button key={lbl} type="button" disabled={checked} onClick={() => placeLabel(lbl)} className={`w-full text-left px-3.5 py-2.5 rounded-xl border-2 text-sm font-semibold cursor-pointer ${usedLabels.has(lbl) ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 opacity-65' : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'}`}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="text-xs space-y-1 pt-2 border-t border-slate-200 dark:border-slate-700">
            {diagram.pins.map((p, i) => (
              <div key={p.id} className="flex justify-between">
                <span className="font-mono font-bold">#{i + 1}:</span>
                <span className="text-slate-600 dark:text-slate-300">{assigned[p.id] ?? '—'}</span>
              </div>
            ))}
          </div>
          <button type="button" disabled={Object.keys(assigned).length < diagram.pins.length || checked} onClick={verify} style={{ backgroundColor: area.color }} className="btn-tactile py-2.5 rounded-xl text-white font-display font-bold text-sm border-b-4 border-black/25 disabled:opacity-45 cursor-pointer">
            Confirmar legendas
          </button>
        </div>
      </div>
    </div>
  );
};

export const QuizRevelacaoGame: React.FC<GameEngineProps> = ({ area, difficulty, terms, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const rounds = useMemo(() => {
    return shuffle(terms).slice(0, 4).map((t) => {
      const others = shuffle(terms.filter((x) => x.id !== t.id)).slice(0, 3).map((x) => x.termo);
      return { t, options: shuffle([t.termo, ...others]) };
    });
  }, [terms]);

  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([4]);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const cur = rounds[idx];
  const potential = Math.max(80, 260 - revealed.length * 20);

  const revealTile = (i: number) => {
    if (revealed.includes(i)) return;
    sound.playKeyTick();
    setRevealed((r) => [...r, i]);
  };

  const pick = (opt: string) => {
    const ok = opt === cur.t.termo;
    const nr = [...records, { questionId: cur.t.id, enunciado: cur.t.definicao, selectedLabel: opt, correctLabel: cur.t.termo, correct: ok, explicacao: `${cur.t.termo}: ${cur.t.definicao}.` }];
    const ns = score + (ok ? potential : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    if (ok) sound.playCorrect(); else sound.playWrong();
    if (idx + 1 >= rounds.length) {
      const acc = nc / rounds.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
    } else {
      setIdx((v) => v + 1);
      setRevealed([4]);
    }
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-4 text-center">
      <div className="flex justify-between font-mono text-sm text-slate-500">
        <span>Carta {idx + 1}/{rounds.length}</span>
        <span className="font-bold text-amber-600 dark:text-amber-400">Valendo {potential} pts</span>
      </div>
      <div className="relative rounded-2xl overflow-hidden border-2 border-slate-300 dark:border-slate-700 p-8 min-h-[170px] flex flex-col items-center justify-center bg-white dark:bg-slate-900">
        <p className="text-xs font-mono text-slate-500 mb-1">Dica: {cur.t.dica}</p>
        <p className="font-display font-bold text-lg sm:text-xl leading-snug">{cur.t.definicao}</p>
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, i) =>
            revealed.includes(i) ? (
              <div key={i} />
            ) : (
              <button key={i} type="button" onClick={() => revealTile(i)} style={{ backgroundColor: area.color }} className="border border-white/40 flex items-center justify-center text-white hover:brightness-110 cursor-pointer" aria-label={`Revelar bloco ${i + 1}`}>
                <Eye className="w-4 h-4 opacity-80" />
              </button>
            )
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {cur.options.map((o) => (
          <button key={o} type="button" onClick={() => pick(o)} className="btn-tactile py-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-700 font-display font-bold text-sm cursor-pointer hover:border-slate-400">
            {o}
          </button>
        ))}
      </div>
    </div>
  );
};
