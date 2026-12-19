import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps, Question } from '../../types/game';
import { DIFFICULTY_CONFIG, computeStars, shuffle } from '../../core/utils';
import { sound } from '../../core/audio';
import { generateMathProblem } from '../../core/mathGen';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { TouchDpad } from '../shared/ArcadeControls';
import { Gift, Layers, RotateCw } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'];
const COLORS = ['#2563EB', '#D97706', '#16A34A', '#E11D48'];

export const RoletaGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const segments = [
    { label: 'x1 Normal', mult: 1, bonus: 0, color: '#2563EB' },
    { label: 'x2 Dobro', mult: 2, bonus: 0, color: '#16A34A' },
    { label: '+100 Bônus', mult: 1, bonus: 100, color: '#D97706' },
    { label: 'x3 Triplo', mult: 3, bonus: 0, color: '#E11D48' },
    { label: 'x1 Normal', mult: 1, bonus: 0, color: '#6366F1' },
    { label: 'x2 Dobro', mult: 2, bonus: 50, color: '#0D9488' },
  ];
  const totalSpins = 4;
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [activeSeg, setActiveSeg] = useState<(typeof segments)[number] | null>(null);
  const [activeQ, setActiveQ] = useState<Question | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const spin = () => {
    if (spinning || activeQ) return;
    setSpinning(true);
    sound.playPowerup();
    const chosen = Math.floor(Math.random() * segments.length);
    const slice = 360 / segments.length;
    const targetDeg = angle + 1080 + (360 - (chosen * slice + slice / 2));
    setAngle(targetDeg);
    window.setTimeout(() => {
      setSpinning(false);
      setActiveSeg(segments[chosen]);
      setActiveQ(questions[spinCount % questions.length]);
    }, 1500);
  };

  const resolve = (ok: boolean, rec: AnsweredRecord) => {
    const nr = [...records, rec];
    const gain = ok ? (120 * (activeSeg?.mult ?? 1) + (activeSeg?.bonus ?? 0)) : 0;
    const ns = score + gain;
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    const nextSpin = spinCount + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw); setSpinCount(nextSpin);
    setActiveQ(null);
    if (nextSpin >= totalSpins) {
      const acc = nc / totalSpins;
      onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
    }
  };

  return (
    <div className="max-w-lg mx-auto flex flex-col items-center gap-4 text-center">
      <div className="w-full flex justify-between font-mono text-sm text-slate-500">
        <span>Giro {Math.min(spinCount + 1, totalSpins)}/{totalSpins}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <div className="relative">
        <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-slate-900 dark:border-t-white mx-auto -mb-2 relative z-10" />
        <svg width="260" height="260" viewBox="0 0 200 200" style={{ transform: `rotate(${angle}deg)`, transition: 'transform 1.5s cubic-bezier(0.15, 0.85, 0.25, 1)' }}>
          {segments.map((seg, i) => {
            const start = (i * 2 * Math.PI) / segments.length - Math.PI / 2;
            const end = ((i + 1) * 2 * Math.PI) / segments.length - Math.PI / 2;
            const x1 = 100 + 95 * Math.cos(start);
            const y1 = 100 + 95 * Math.sin(start);
            const x2 = 100 + 95 * Math.cos(end);
            const y2 = 100 + 95 * Math.sin(end);
            const mid = (start + end) / 2;
            const tx = 100 + 60 * Math.cos(mid);
            const ty = 100 + 60 * Math.sin(mid);
            return (
              <g key={i}>
                <path d={`M100,100 L${x1},${y1} A95,95 0 0,1 ${x2},${y2} Z`} fill={seg.color} stroke="#FFFFFF" strokeWidth="2" />
                <text x={tx} y={ty} fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${(mid * 180) / Math.PI}, ${tx}, ${ty})`}>
                  {seg.label}
                </text>
              </g>
            );
          })}
          <circle cx="100" cy="100" r="16" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      </div>
      <button type="button" disabled={spinning} onClick={spin} style={{ backgroundColor: area.color }} className="btn-tactile px-7 py-3.5 rounded-xl text-white font-display font-bold border-b-4 border-black/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50">
        <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
        {spinning ? 'Girando…' : 'Girar Roleta'}
      </button>
      {activeQ && <QuestionModalOverlay question={activeQ} difficulty={difficulty} title={`Sorteado: ${activeSeg?.label}`} accentColor={area.color} onResolve={resolve} />}
    </div>
  );
};

export const AbraCaixaGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const boxes = useMemo(() => {
    const raw: { id: number; kind: 'quiz' | 'bonus'; q?: Question; bonus?: number }[] = [
      { id: 0, kind: 'quiz', q: questions[0] },
      { id: 1, kind: 'quiz', q: questions[1] },
      { id: 2, kind: 'bonus', bonus: 120 },
      { id: 3, kind: 'quiz', q: questions[2] },
      { id: 4, kind: 'quiz', q: questions[3] },
      { id: 5, kind: 'bonus', bonus: 80 },
    ];
    return shuffle(raw);
  }, [questions]);
  const [opened, setOpened] = useState<number[]>([]);
  const [active, setActive] = useState<Question | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [banner, setBanner] = useState('Escolha uma caixa misteriosa para abrir!');
  const [startTime] = useState(() => Date.now());

  const checkDone = (nextOpened: number[], ns: number, nc: number, nw: number, nr: AnsweredRecord[]) => {
    if (nextOpened.length >= boxes.length) {
      const acc = nc / Math.max(1, nc + nw);
      window.setTimeout(() => {
        onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
      }, 500);
    }
  };

  const openBox = (b: (typeof boxes)[number]) => {
    if (opened.includes(b.id) || active) return;
    const nextOpened = [...opened, b.id];
    setOpened(nextOpened);
    if (b.kind === 'bonus') {
      sound.playChest();
      const ns = score + (b.bonus ?? 100);
      setScore(ns);
      setBanner(`Caixa premiada! +${b.bonus} pontos bônus!`);
      checkDone(nextOpened, ns, correct, wrong, records);
    } else if (b.q) {
      sound.playClick();
      setActive(b.q);
    }
  };

  const resolve = (ok: boolean, rec: AnsweredRecord) => {
    const nr = [...records, rec];
    const ns = score + (ok ? 160 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    setActive(null);
    setBanner(ok ? 'Caixa conquistada! +160 pts.' : 'Escolha a próxima caixa.');
    checkDone(opened, ns, nc, nw, nr);
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4 text-center">
      <div className="flex justify-between font-mono text-sm text-slate-500">
        <span>Abertas {opened.length}/{boxes.length}</span>
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <p className="font-medium text-sm text-slate-700 dark:text-slate-200">{banner}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {boxes.map((b, i) => {
          const isOpen = opened.includes(b.id);
          return (
            <button key={b.id} type="button" disabled={isOpen} onClick={() => openBox(b)} style={!isOpen ? { backgroundColor: COLORS[i % COLORS.length] } : undefined} className={`btn-tactile h-32 rounded-2xl border-b-4 flex flex-col items-center justify-center gap-2 cursor-pointer ${isOpen ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400' : 'text-white border-black/30'}`}>
              <Gift className="w-8 h-8" />
              <span className="font-display font-bold text-sm">{isOpen ? (b.kind === 'bonus' ? `+${b.bonus}` : 'Aberta') : `Caixa ${i + 1}`}</span>
            </button>
          );
        })}
      </div>
      {active && <QuestionModalOverlay question={active} difficulty={difficulty} title="Desafio da Caixa" accentColor={area.color} onResolve={resolve} />}
    </div>
  );
};

export const CartasAleatoriasGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const deck = useMemo(() => shuffle(questions).slice(0, 5), [questions]);
  const [idx, setIdx] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const resolve = (ok: boolean, rec: AnsweredRecord) => {
    const nr = [...records, rec];
    const ns = score + (ok ? 160 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    setDrawn(false);
    if (idx + 1 >= deck.length) {
      const acc = nc / deck.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div className="max-w-md mx-auto flex flex-col items-center gap-5 text-center py-4">
      <p className="font-mono text-sm text-slate-500">Cartas restantes: {deck.length - idx} · {Math.round(score * cfg.scoreMult)} pts</p>
      <button type="button" onClick={() => { sound.playClick(); setDrawn(true); }} style={{ backgroundColor: area.color }} className="btn-tactile w-56 h-76 rounded-3xl border-4 border-white shadow-2xl border-b-8 border-b-black/30 text-white flex flex-col items-center justify-center gap-3 cursor-pointer">
        <Layers className="w-12 h-12" />
        <span className="font-display font-bold text-xl">Sacar Carta</span>
        <span className="font-mono text-xs opacity-85">#{idx + 1} de {deck.length}</span>
      </button>
      {drawn && <QuestionModalOverlay question={deck[idx]} difficulty={difficulty} title={`Carta #${idx + 1}`} accentColor={area.color} onResolve={resolve} />}
    </div>
  );
};

export const EstouraBaloesGame: React.FC<GameEngineProps> = ({ difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const [idx, setIdx] = useState(0);
  const [offsets, setOffsets] = useState([12, 34, 22, 42]);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  useEffect(() => {
    const t = window.setInterval(() => {
      setOffsets((prev) => prev.map((v, i) => (v + (1.2 + i * 0.28) * cfg.speedMult) % 100));
    }, 60);
    return () => window.clearInterval(t);
  }, [cfg.speedMult]);

  const pop = (i: number) => {
    if (msg) return;
    const ok = i === q.correta;
    const nr = [...records, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[i], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }];
    const ns = score + (ok ? 160 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    if (ok) { sound.playCorrect(); setMsg({ ok: true, text: 'Estouro certeiro!' }); }
    else { sound.playExplosion(); setMsg({ ok: false, text: `Era ${LETTERS[q.correta]}!` }); }

    window.setTimeout(() => {
      setMsg(null);
      if (idx + 1 >= list.length) {
        const acc = nc / list.length;
        onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
      } else {
        setIdx((v) => v + 1);
      }
    }, 520);
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-b from-sky-600 via-sky-400 to-sky-200 select-none">
      {/* Subtle floating clouds inside sky */}
      <div className="pointer-events-none absolute inset-0 opacity-35">
        <div className="absolute top-[16%] left-[8%] w-36 h-12 rounded-full bg-white" />
        <div className="absolute top-[28%] right-[12%] w-48 h-14 rounded-full bg-white" />
        <div className="absolute top-[60%] left-[22%] w-32 h-10 rounded-full bg-white" />
      </div>

      {/* Minimal in-sky HUD + floating question banner */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-col gap-2">
        <div className="flex items-center gap-4 font-arcade text-[10px] sm:text-xs text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          <span>PTS {Math.round(score * cfg.scoreMult)}</span>
          <span>{idx + 1}/{list.length}</span>
        </div>
        <h3 className="font-display font-extrabold text-sm sm:text-xl md:text-2xl text-white text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)] max-w-4xl mx-auto leading-snug px-2">
          {q.enunciado}
        </h3>
      </div>

      {/* Balloons filling the full sky viewport */}
      <div className="w-full h-full grid grid-cols-2 sm:grid-cols-4 gap-3 px-4 pt-28 pb-6 relative z-10">
        {q.alternativas.map((alt, i) => (
          <div key={i} className="relative h-full">
            <button
              type="button"
              onClick={() => pop(i)}
              style={{
                backgroundColor: COLORS[i],
                bottom: `${(offsets[i] % 56) + 8}%`,
              }}
              className="absolute left-1/2 -translate-x-1/2 w-full max-w-[200px] min-h-[120px] sm:min-h-[146px] rounded-[50%] text-white p-4 shadow-2xl border-b-8 border-black/25 flex flex-col items-center justify-center text-center cursor-pointer active:scale-90 transition-transform"
            >
              <span className="font-arcade text-[10px] mb-1 opacity-90">{LETTERS[i]}</span>
              <span className="text-xs sm:text-sm font-bold leading-tight">{alt}</span>
              {/* Balloon string */}
              <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-0.5 h-10 bg-white/75" />
            </button>
          </div>
        ))}
      </div>

      {msg && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className={`px-6 py-3 rounded-2xl font-arcade text-xs sm:text-sm text-white shadow-2xl animate-pop-in ${msg.ok ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {msg.text}
          </div>
        </div>
      )}
    </div>
  );
};

export const ToupeirasGame: React.FC<GameEngineProps> = ({ difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const [idx, setIdx] = useState(0);
  const [holes, setHoles] = useState<(number | null)[]>(() => Array(9).fill(null));
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  useEffect(() => {
    const place = () => {
      const next: (number | null)[] = Array(9).fill(null);
      const slots = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4);
      slots.forEach((s, i) => { next[s] = i; });
      setHoles(next);
    };
    place();
    const t = window.setInterval(place, difficulty === 'dificil' ? 1800 : difficulty === 'medio' ? 2400 : 3200);
    return () => window.clearInterval(t);
  }, [idx, difficulty]);

  const whack = (optIdx: number | null) => {
    if (optIdx === null) return;
    const ok = optIdx === q.correta;
    const nr = [...records, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[optIdx], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }];
    const ns = score + (ok ? 170 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    if (ok) sound.playCorrect(); else sound.playWrong();
    if (idx + 1 >= list.length) {
      const acc = nc / list.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
    } else {
      setIdx((v) => v + 1);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-gradient-to-b from-emerald-600 via-emerald-700 to-emerald-900 p-3 sm:p-6 pt-12 overflow-hidden select-none">
      {/* In-field HUD + question */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex items-center gap-4 font-arcade text-[10px] sm:text-xs text-amber-200 drop-shadow">
        <span>PTS {Math.round(score * cfg.scoreMult)}</span>
        <span>{idx + 1}/{list.length}</span>
      </div>

      <h3 className="font-display font-extrabold text-sm sm:text-xl md:text-2xl text-white text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] mb-4 max-w-4xl mx-auto leading-snug">
        {q.enunciado}
      </h3>

      {/* Full-viewport 3x3 grass burrows with answer text right inside each mole */}
      <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-3 gap-3 sm:gap-5 w-full">
        {holes.map((opt, hi) => (
          <button
            key={hi}
            type="button"
            onClick={() => whack(opt)}
            className="rounded-3xl bg-stone-950/90 border-4 border-emerald-950 shadow-inner flex items-end justify-center p-2 cursor-pointer overflow-hidden relative"
          >
            {opt !== null && (
              <div
                style={{ backgroundColor: COLORS[opt] }}
                className="w-full h-[88%] rounded-t-[2.2rem] text-white px-2.5 py-2 flex flex-col items-center justify-center text-center border-2 border-white/80 shadow-xl animate-pop-in"
              >
                <span className="font-arcade text-[9px] sm:text-[10px] mb-1 opacity-90">{LETTERS[opt]}</span>
                <span className="text-[11px] sm:text-sm font-bold leading-tight line-clamp-3">{q.alternativas[opt]}</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export const FrutasVoadorasGame: React.FC<GameEngineProps> = (props) => {
  const { difficulty, questions, onFinish } = props;
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const [idx, setIdx] = useState(0);
  const [tick, setTick] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  useEffect(() => {
    const t = window.setInterval(() => setTick((v) => v + 1), 45);
    return () => window.clearInterval(t);
  }, []);

  const hit = (i: number) => {
    const ok = i === q.correta;
    const nr = [...records, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[i], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }];
    const ns = score + (ok ? 170 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
    if (ok) sound.playCoin(); else sound.playWrong();
    if (idx + 1 >= list.length) {
      const acc = nc / list.length;
      onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
    } else setIdx((v) => v + 1);
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-tr from-stone-950 via-amber-900 to-orange-700 select-none">
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex items-center gap-4 font-arcade text-[10px] sm:text-xs text-amber-300">
        <span>PTS {Math.round(score * cfg.scoreMult)}</span>
        <span>{idx + 1}/{list.length}</span>
      </div>
      <div className="pointer-events-none fixed top-11 inset-x-4 z-20">
        <h3 className="font-display font-extrabold text-sm sm:text-xl md:text-2xl text-white text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] max-w-4xl mx-auto leading-snug">
          {q.enunciado}
        </h3>
      </div>

      {[0, 1, 2, 3].map((i) => {
        const phase = ((tick * 0.014 * cfg.speedMult + i * 0.25) % 1);
        const x = 10 + phase * 80;
        const y = 80 - Math.sin(phase * Math.PI) * 52;
        return (
          <button
            key={i}
            type="button"
            onClick={() => hit(i)}
            style={{ left: `${x}%`, top: `${y}%`, backgroundColor: COLORS[i] }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-32 sm:w-40 sm:h-40 rounded-full text-white p-3 border-4 border-white shadow-2xl flex flex-col items-center justify-center text-center cursor-pointer active:scale-75 transition-transform"
          >
            <span className="font-arcade text-[9px] mb-1 opacity-90">{LETTERS[i]}</span>
            <span className="text-[11px] sm:text-xs font-bold leading-tight line-clamp-4">{q.alternativas[i]}</span>
          </button>
        );
      })}
    </div>
  );
};

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 2): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else cur = t;
  }
  const rest = text.slice(lines.join(' ').length).trim();
  if (rest) {
    let last = rest;
    while (ctx.measureText(last).width > maxW && last.length > 4) last = last.slice(0, -2) + '…';
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

export const AviaoGame: React.FC<GameEngineProps> = ({ difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, cfg.questionCount);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ref = useRef({ w: 960, h: 600, lane: 1, py: 220, gateX: 980, round: 0, score: 0, correct: 0, wrong: 0, records: [] as AnsweredRecord[], start: Date.now(), done: false });

  const setLane = (d: number) => {
    ref.current.lane = Math.max(0, Math.min(3, ref.current.lane + d));
    sound.playKeyTick();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setLane(-1); }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setLane(1); }
      if (['1', '2', '3', '4'].includes(e.key)) { ref.current.lane = Number(e.key) - 1; sound.playKeyTick(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const ry = (e.clientY - rect.top - 96) / Math.max(1, rect.height - 96);
    if (ry >= 0) {
      ref.current.lane = Math.max(0, Math.min(3, Math.floor(ry * 4)));
      sound.playKeyTick();
    }
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(280, Math.floor(rect.height));
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ref.current.w = w;
      ref.current.h = h;
      if (ref.current.gateX > w) ref.current.gateX = w - 20;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = ref.current;
      const W = s.w;
      const H = s.h;
      const topPad = 96;
      const laneH = (H - topPad) / 4;

      if (!s.done) {
        const ty = topPad + s.lane * laneH + laneH / 2;
        s.py += (ty - s.py) * Math.min(1, dt * 14);
        s.gateX -= (W * 0.14) * cfg.speedMult * dt;
        if (s.gateX <= 125) {
          const q = list[s.round];
          const ok = s.lane === q.correta;
          s.records.push({ questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[s.lane], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao });
          if (ok) { s.correct++; s.score += 170; sound.playCorrect(); }
          else { s.wrong++; sound.playWrong(); }
          s.round++;
          s.gateX = W + 40;
          if (s.round >= list.length) {
            s.done = true;
            const acc = s.correct / list.length;
            onFinish({ completed: acc >= 0.4, score: Math.round(s.score * cfg.scoreMult), correctCount: s.correct, wrongCount: s.wrong, maxCombo: s.correct, timeSec: Math.round((Date.now() - s.start) / 1000), stars: computeStars(acc, acc >= 0.4), records: s.records });
          }
        }
      }

      // Sky gradient filling 100% viewport
      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, '#0369a1');
      sg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);

      // Moving clouds
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 260 - now * 0.05) % (W + 200) + (W + 200)) % (W + 200) - 100;
        const cy = 120 + (i % 4) * 110;
        ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.arc(cx + 26, cy - 6, 28, 0, Math.PI * 2); ctx.arc(cx + 52, cy, 22, 0, Math.PI * 2); ctx.fill();
      }

      // Subtle flight lane lines
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.setLineDash([10, 12]);
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(0, topPad + i * laneH); ctx.lineTo(W, topPad + i * laneH); ctx.stroke();
      }
      ctx.setLineDash([]);

      const q = list[Math.min(s.round, list.length - 1)];
      if (q) {
        // In-sky HUD + question banner
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px "Press Start 2P", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`PTS ${Math.round(s.score * cfg.scoreMult)}`, 14, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`VOO ${Math.min(s.round + 1, list.length)}/${list.length}`, 14, 42);

        ctx.font = 'bold 16px system-ui, sans-serif';
        const qLines = wrapCanvasLines(ctx, q.enunciado, Math.min(W - 40, 860), 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        qLines.forEach((l, i) => ctx.fillText(l, W / 2, 62 + i * 20));
        ctx.shadowBlur = 0;

        // 4 sky gates with FULL answer text inside each cloud-gate!
        const gateW = Math.min(280, Math.max(170, W * 0.25));
        for (let i = 0; i < 4; i++) {
          const gy = topPad + i * laneH + 8;
          const gh = laneH - 16;
          const gx = Math.max(150, s.gateX - gateW / 2);
          ctx.fillStyle = s.lane === i ? COLORS[i] : 'rgba(15,23,42,0.72)';
          ctx.strokeStyle = COLORS[i];
          ctx.lineWidth = s.lane === i ? 4 : 2.5;
          ctx.fillRect(gx, gy, gateW, gh);
          ctx.strokeRect(gx, gy, gateW, gh);

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px "Press Start 2P", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(LETTERS[i], gx + 10, gy + 18);

          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          const aLines = wrapCanvasLines(ctx, q.alternativas[i], gateW - 22, 3);
          const sy = gy + gh / 2 - ((aLines.length - 1) * 16) / 2 + 6;
          aLines.forEach((l, idx) => ctx.fillText(l, gx + gateW / 2, sy + idx * 16));
        }
      }

      // Retro Biplane
      ctx.save();
      ctx.translate(82, s.py);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-32, -12, 60, 24);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-12, -28, 18, 56);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(28, -16, 6, 32);
      ctx.restore();

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [cfg.scoreMult, cfg.speedMult, list, onFinish]);

  return (
    <div ref={wrapRef} className="w-full h-full relative bg-sky-700 overflow-hidden">
      <canvas ref={canvasRef} onPointerDown={handlePointer} className="block w-full h-full cursor-pointer touch-none" />
      <div className="fixed bottom-4 right-4 z-20 sm:hidden">
        <TouchDpad verticalOnly onDir={(d) => setLane(d === 'up' ? -1 : 1)} />
      </div>
    </div>
  );
};

export const LabirintoRapidoGame: React.FC<GameEngineProps> = ({ area, difficulty, questions, onFinish }) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const list = questions.slice(0, 4);
  const grid = [
    '111111111',
    '1A00000B1',
    '101101101',
    '100000001',
    '101010101',
    '1C00000D1',
    '111111111',
  ];
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState({ x: 4, y: 3 });
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());
  const q = list[idx];

  const move = (dir: 'up' | 'down' | 'left' | 'right') => {
    const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    const nx = pos.x + dx;
    const ny = pos.y + dy;
    const ch = grid[ny]?.[nx];
    if (!ch || ch === '1') return;
    sound.playKeyTick();
    setPos({ x: nx, y: ny });
    const pIdx = LETTERS.indexOf(ch);
    if (pIdx !== -1) {
      const ok = pIdx === q.correta;
      const nr = [...records, { questionId: q.id, enunciado: q.enunciado, selectedLabel: q.alternativas[pIdx], correctLabel: q.alternativas[q.correta], correct: ok, explicacao: q.explicacao }];
      const ns = score + (ok ? 180 : 0);
      const nc = ok ? correct + 1 : correct;
      const nw = ok ? wrong : wrong + 1;
      setRecords(nr); setScore(ns); setCorrect(nc); setWrong(nw);
      if (ok) sound.playCorrect(); else sound.playWrong();
      setPos({ x: 4, y: 3 });
      if (idx + 1 >= list.length) {
        const acc = nc / list.length;
        onFinish({ completed: acc >= 0.4, score: Math.round(ns * cfg.scoreMult), correctCount: nc, wrongCount: nw, maxCombo: nc, timeSec: Math.round((Date.now() - startTime) / 1000), stars: computeStars(acc, acc >= 0.4), records: nr });
      } else setIdx((v) => v + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move('up'); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move('down'); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move('left'); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move('right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="w-full h-full flex flex-col items-center justify-between bg-[#070514] text-[#f4e9d0] p-3 pt-12 pb-3 overflow-hidden select-none">
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex items-center gap-4 font-arcade text-[10px] sm:text-xs">
        <span className="text-[#ffb000]">PTS {Math.round(score * cfg.scoreMult)}</span>
        <span className="text-[#00e5ff]">{idx + 1}/{list.length}</span>
      </div>

      {/* Embedded question & compact legend inside dark arena */}
      <div className="w-full max-w-4xl text-center">
        <p className="font-display font-bold text-sm sm:text-lg text-white leading-snug mb-2">{q.enunciado}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] sm:text-xs">
          {q.alternativas.map((a, i) => (
            <div key={i} style={{ borderColor: COLORS[i] }} className="px-2 py-1 rounded-lg border bg-black/50 text-left truncate">
              <strong style={{ color: COLORS[i] }}>{LETTERS[i]}:</strong> {a}
            </div>
          ))}
        </div>
      </div>

      {/* Large Maze filling the viewport */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center py-2">
        <div className="grid grid-cols-9 grid-rows-7 gap-1.5 p-2 rounded-2xl bg-slate-950 border-4 border-indigo-500/60 w-full max-w-3xl h-full max-h-[62dvh]">
          {grid.map((row, r) =>
            row.split('').map((ch, c) => {
              const isPlayer = pos.x === c && pos.y === r;
              const pIdx = LETTERS.indexOf(ch);
              return (
                <div
                  key={`${r}-${c}`}
                  className={`rounded-lg flex items-center justify-center font-arcade text-xs sm:text-base ${ch === '1' ? 'bg-indigo-800/90 border border-indigo-400/40' : 'bg-slate-900/90'}`}
                  style={pIdx !== -1 ? { backgroundColor: COLORS[pIdx], color: '#fff' } : undefined}
                >
                  {isPlayer ? <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-full border-4 border-white shadow-lg" style={{ backgroundColor: area.color }} /> : pIdx !== -1 ? ch : ''}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="sm:hidden">
        <TouchDpad onDir={move} />
      </div>
    </div>
  );
};

export const GeradorMatematicoGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const totalQ = 6;
  const [idx, setIdx] = useState(0);
  const [cur, setCur] = useState(() => generateMathProblem(difficulty, 1));
  const [lives, setLives] = useState(cfg.lives);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [startTime] = useState(() => Date.now());

  const pick = (valText: string) => {
    const ok = valText === cur.answerText;
    const nr: AnsweredRecord[] = [
      ...records,
      {
        questionId: `gen-${idx}`,
        enunciado: cur.label,
        selectedLabel: valText,
        correctLabel: cur.answerText,
        correct: ok,
        explicacao: cur.explanation,
      },
    ];
    const ns = score + (ok ? 150 : 0);
    const nc = ok ? correct + 1 : correct;
    const nw = ok ? wrong : wrong + 1;
    const nl = ok ? lives : Math.max(0, lives - 1);
    setRecords(nr);
    setScore(ns);
    setCorrect(nc);
    setWrong(nw);
    setLives(nl);
    if (ok) sound.playCorrect();
    else sound.playWrong();

    if (endless && nl <= 0) {
      const acc = nc / Math.max(1, nc + nw);
      onFinish({
        completed: false,
        score: Math.round(ns * cfg.scoreMult),
        correctCount: nc,
        wrongCount: nw,
        maxCombo: nc,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, false),
        records: nr,
        bonusLabel: `Arcade Livre · ${nc} contas acertadas`,
      });
      return;
    }
    if (!endless && idx + 1 >= totalQ) {
      const acc = nc / totalQ;
      onFinish({
        completed: acc >= 0.4,
        score: Math.round(ns * cfg.scoreMult),
        correctCount: nc,
        wrongCount: nw,
        maxCombo: nc,
        timeSec: Math.round((Date.now() - startTime) / 1000),
        stars: computeStars(acc, acc >= 0.4),
        records: nr,
      });
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    const nextLevel = 1 + Math.floor(nextIdx / 3);
    setCur(generateMathProblem(difficulty, nextLevel));
  };

  return (
    <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-5 text-center">
      <div className="flex justify-between items-center font-mono text-sm text-slate-500">
        <span>{endless ? `Conta #${idx + 1}` : `Desafio ${idx + 1}/${totalQ}`}</span>
        {endless && (
          <span className="text-rose-500 tracking-widest">{'♥'.repeat(Math.max(0, lives))}</span>
        )}
        <span className="font-bold text-slate-900 dark:text-white">{Math.round(score * cfg.scoreMult)} pts</span>
      </div>
      <div className="py-10 px-4 rounded-2xl bg-slate-900 text-white font-mono font-bold text-2xl sm:text-3xl">
        {cur.label}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {cur.options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => pick(o)}
            style={{ borderColor: area.color }}
            className="btn-tactile py-4 rounded-xl border-2 border-b-4 font-mono font-bold text-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
};
