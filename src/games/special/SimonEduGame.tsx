import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { DIFFICULTY_CONFIG, computeStars } from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';

const PADS = [
  { id: 0, label: 'CIANO', color: '#00e5ff', dim: '#083344', key: 'Q' },
  { id: 1, label: 'ÂMBAR', color: '#ffb000', dim: '#451a03', key: 'W' },
  { id: 2, label: 'MAGENTA', color: '#ff2e97', dim: '#500724', key: 'A' },
  { id: 3, label: 'LIMA', color: '#b6ff3c', dim: '#1a2e05', key: 'S' },
];

export const SimonEduGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pool = useMemo(() => questions.slice(0, Math.max(7, questions.length)), [questions]);
  const targetRounds = 7;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [seq, setSeq] = useState<number[]>([]);
  const [round, setRound] = useState(1);
  const [mode, setMode] = useState<'showing' | 'input' | 'quiz'>('showing');
  const [lit, setLit] = useState<number | null>(null);
  const [progress, setProgress] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [status, setStatus] = useState('MEMORIZE A SEQUÊNCIA...');

  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const recordsRef = useRef<AnsweredRecord[]>([]);

  const playSequence = useCallback((items: number[]) => {
    setMode('showing');
    setProgress([]);
    setStatus('OBSERVE AS LUZES...');
    items.forEach((pad, idx) => {
      window.setTimeout(() => {
        setLit(pad);
        sound.playSimonTone(pad);
        window.setTimeout(() => setLit(null), 380);
      }, 450 + idx * 600);
    });
    window.setTimeout(() => {
      setMode('input');
      setStatus('SUA VEZ! REPITA A SEQUÊNCIA.');
    }, 450 + items.length * 600 + 180);
  }, []);

  useEffect(() => {
    const startSeq = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    setSeq(startSeq);
    playSequence(startSeq);
  }, [playSequence]);

  const finishGame = useCallback(
    (completed: boolean, fScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const total = Math.max(1, correctRef.current + wrongRef.current);
      onFinish({
        completed,
        score: Math.round(fScore * cfg.scoreMult),
        correctCount: correctRef.current,
        wrongCount: wrongRef.current,
        maxCombo: round,
        timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        stars: computeStars(correctRef.current / total, completed),
        records: recordsRef.current,
        bonusLabel: endless
          ? `Arcade Livre · Rodadas superadas: ${round}`
          : `Rodadas superadas: ${Math.min(round, targetRounds)}/${targetRounds}`,
      });
    },
    [cfg.scoreMult, endless, onFinish, round, targetRounds]
  );

  const handlePad = (padId: number) => {
    if (mode !== 'input' || finishedRef.current) return;
    setLit(padId);
    sound.playSimonTone(padId);
    window.setTimeout(() => setLit(null), 220);

    const next = [...progress, padId];
    if (padId !== seq[next.length - 1]) {
      sound.playWrong();
      const nl = lives - 1;
      setLives(nl);
      setStatus('SEQUÊNCIA ERRADA!');
      if (nl <= 0) {
        window.setTimeout(() => finishGame(false, score), 600);
      } else {
        window.setTimeout(() => playSequence(seq), 850);
      }
      return;
    }

    setProgress(next);
    if (next.length === seq.length) {
      sound.playPowerup();
      setScore((s) => s + 150);
      setStatus('CHECKPOINT DE CONHECIMENTO!');
      window.setTimeout(() => setMode('quiz'), 520);
    }
  };

  const handleResolveQ = (correct: boolean, rec: AnsweredRecord) => {
    recordsRef.current.push(rec);
    if (correct) {
      correctRef.current += 1;
      const ns = score + 180;
      setScore(ns);
      sound.playCorrect();
      if (!endless && round >= targetRounds) {
        finishGame(true, ns);
        return;
      }
      const nextRound = round + 1;
      const nextSeq = [...seq, Math.floor(Math.random() * 4)];
      setRound(nextRound);
      setSeq(nextSeq);
      playSequence(nextSeq);
    } else {
      wrongRef.current += 1;
      const nl = lives - 1;
      setLives(nl);
      sound.playWrong();
      if (nl <= 0) {
        finishGame(false, score);
        return;
      }
      playSequence(seq);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'input') return;
      const k = e.key.toUpperCase();
      const pad = PADS.find((p) => p.key === k);
      if (pad) handlePad(pad.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const activeQ = pool[(round - 1) % pool.length];

  return (
    <div className="w-full h-full flex flex-col bg-[#070514] text-[#f4e9d0] relative overflow-hidden font-arcade">
      <div className="crt-arcade-overlay" />

      {/* Minimal Top HUD */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#00e5ff]">
            {endless ? `RODADA ${round}` : `RODADA ${round}/${targetRounds}`}
          </span>
        </div>
        <div className="text-[#ff2e97] tracking-widest">
          {'♥'.repeat(Math.max(0, lives))}
        </div>
      </div>

      {/* Status Bar */}
      <div className="pt-12 pb-2 text-center relative z-10 px-4">
        <p className="text-[10px] sm:text-xs text-[#b6ff3c] tracking-wider">{status}</p>
      </div>

      {/* 4 Giant Luminous Neon Pads Filling the Viewport */}
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-3 sm:gap-5 p-3 sm:p-6 pt-2 relative z-10">
        {PADS.map((p) => {
          const active = lit === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={mode !== 'input'}
              onPointerDown={(e) => {
                e.preventDefault();
                handlePad(p.id);
              }}
              style={{
                backgroundColor: active ? p.color : p.dim,
                borderColor: p.color,
                boxShadow: active ? `0 0 60px ${p.color}, inset 0 0 30px rgba(255,255,255,0.4)` : `0 0 18px ${p.color}33`,
              }}
              className="rounded-3xl border-4 flex flex-col items-center justify-center gap-2 transition-all duration-100 cursor-pointer disabled:cursor-default select-none active:scale-[0.98]"
            >
              <span
                style={{ color: active ? '#070514' : p.color }}
                className="text-sm sm:text-xl md:text-2xl font-bold"
              >
                {p.label}
              </span>
              <span
                style={{ color: active ? '#070514' : `${p.color}aa` }}
                className="text-[10px] sm:text-xs font-mono"
              >
                [ {p.key} ]
              </span>
            </button>
          );
        })}
      </div>

      {mode === 'quiz' && activeQ && (
        <QuestionModalOverlay
          question={activeQ}
          difficulty={difficulty}
          title="Checkpoint de Memória!"
          subtitle={`Acerte para avançar na sequência de ${area.name}!`}
          accentColor="#b6ff3c"
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
