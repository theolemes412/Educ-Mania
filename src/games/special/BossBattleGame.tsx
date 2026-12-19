import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { Flame, Shield, Sparkles } from 'lucide-react';

const BOSS_PIXELS = [
  '000111111000',
  '001111111100',
  '011001100110',
  '111111111111',
  '111011110111',
  '101111111101',
  '101000000101',
  '000110011000',
];

// 8-bit pixel knight sprite (1=armor/main, 2=gold visor/trim, 3=skin, 4=cape/crest, 5=blade)
const HERO_PIXELS = [
  '000444000000',
  '001111100050',
  '001222100050',
  '001333100050',
  '041111110550',
  '441121111100',
  '041111110000',
  '001100110000',
  '001100110000',
  '002200220000',
];

const RUNE_COLORS = ['#00e5ff', '#ffb000', '#ff2e97', '#b6ff3c'];
const LETTERS = ['A', 'B', 'C', 'D'];

export const BossBattleGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pool = useMemo(() => questions.slice(0, 10), [questions]);
  const baseBossHp = difficulty === 'facil' ? 7 : difficulty === 'medio' ? 8 : 10;
  const [bossLevel, setBossLevel] = useState(1);
  const maxBossHp = baseBossHp + (bossLevel - 1) * 2;

  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [bossHp, setBossHp] = useState(maxBossHp);
  const [playerHp, setPlayerHp] = useState(cfg.lives);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [charge, setCharge] = useState(0);
  const [shakeBoss, setShakeBoss] = useState(false);
  const [shakeHero, setShakeHero] = useState(false);
  const [popText, setPopText] = useState<{ text: string; side: 'boss' | 'hero'; ok: boolean } | null>(null);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  // Phase 3 Rune Memory Shield Break
  const [shieldMode, setShieldMode] = useState<'idle' | 'show' | 'input'>('idle');
  const [runeSeq, setRuneSeq] = useState<number[]>([]);
  const [runeLit, setRuneLit] = useState<number | null>(null);
  const [runeProgress, setRuneProgress] = useState<number[]>([]);
  const [shieldDone, setShieldDone] = useState(false);

  const bossRatio = bossHp / maxBossHp;
  const bossPhase = bossRatio > 0.66 ? 1 : bossRatio > 0.33 ? 2 : 3;
  const bossAura =
    bossPhase === 1 ? '#00e5ff' : bossPhase === 2 ? '#ffb000' : '#ff2e97';

  const currentQ = pool[qIdx % pool.length];

  const finishGame = useCallback(
    (
      completed: boolean,
      fScore: number,
      fCorrect: number,
      fWrong: number,
      fMaxCombo: number,
      fRecords: AnsweredRecord[]
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const total = fCorrect + fWrong;
      const acc = total > 0 ? fCorrect / total : completed ? 1 : 0;
      const timeSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onFinish({
        completed,
        score: Math.round(fScore * cfg.scoreMult),
        correctCount: fCorrect,
        wrongCount: fWrong,
        maxCombo: fMaxCombo,
        timeSec,
        stars: computeStars(acc, completed),
        records: fRecords,
        bonusLabel: completed ? `${area.bossName} derrotado!` : 'O chefe resistiu',
      });
    },
    [area.bossName, cfg.scoreMult, onFinish]
  );

  const startRuneShield = useCallback(() => {
    const seq = [0, 1, 2, 3].map(() => Math.floor(Math.random() * 4));
    setRuneSeq(seq);
    setRuneProgress([]);
    setShieldMode('show');
    setPhaseBanner('ESCUDO DE RUNAS!');
    window.setTimeout(() => setPhaseBanner(null), 1300);

    seq.forEach((pad, idx) => {
      window.setTimeout(() => {
        setRuneLit(pad);
        sound.playSimonTone(pad);
        window.setTimeout(() => setRuneLit(null), 380);
      }, 650 + idx * 620);
    });
    window.setTimeout(() => {
      setShieldMode('input');
    }, 650 + seq.length * 620 + 200);
  }, []);

  const handleRunePress = (pad: number) => {
    if (shieldMode !== 'input') return;
    sound.playSimonTone(pad);
    const next = [...runeProgress, pad];
    const expected = runeSeq[next.length - 1];
    if (pad !== expected) {
      sound.playWrong();
      setRuneProgress([]);
      setPlayerHp((h) => Math.max(0, h - 1));
      setPopText({ text: 'FALHA!', side: 'hero', ok: false });
      setShakeHero(true);
      window.setTimeout(() => {
        setShakeHero(false);
        setPopText(null);
        setShieldMode('idle');
        setShieldDone(true);
      }, 700);
      return;
    }
    setRuneProgress(next);
    if (next.length === runeSeq.length) {
      sound.playVictory();
      setShieldMode('idle');
      setShieldDone(true);
      const nextScore = score + 350;
      setScore(nextScore);
      setPopText({ text: 'QUEBRA! -1', side: 'boss', ok: true });
      setShakeBoss(true);
      setBossHp((hp) => {
        const nhp = Math.max(0, hp - 1);
        if (nhp === 0) {
          if (endless) {
            const nextLv = bossLevel + 1;
            setBossLevel(nextLv);
            setShieldDone(false);
            setPhaseBanner(`NOVO CHEFE NV ${nextLv}!`);
            window.setTimeout(() => setPhaseBanner(null), 1500);
            return baseBossHp + (nextLv - 1) * 2;
          }
          finishGame(true, nextScore, correctCount + 1, wrongCount, maxCombo, records);
        }
        return nhp;
      });
      window.setTimeout(() => {
        setShakeBoss(false);
        setPopText(null);
      }, 750);
    }
  };

  const handleAnswer = (idx: number) => {
    if (locked || shieldMode !== 'idle' || finishedRef.current) return;
    setLocked(true);

    const isOk = idx === currentQ.correta;
    const rec: AnsweredRecord = {
      questionId: currentQ.id,
      enunciado: currentQ.enunciado,
      selectedLabel: currentQ.alternativas[idx],
      correctLabel: currentQ.alternativas[currentQ.correta],
      correct: isOk,
      explicacao: currentQ.explicacao,
      subtopico: currentQ.subtopico,
    };
    const nextRecords = [...records, rec];
    setRecords(nextRecords);

    if (isOk) {
      const nCombo = combo + 1;
      const nMax = Math.max(maxCombo, nCombo);
      const nCorrect = correctCount + 1;
      const dmg = charge >= 2 ? 2 : 1;
      const pts = (charge >= 2 ? 280 : 180) * comboMultiplier(nCombo);
      const nScore = score + pts;
      const nHp = Math.max(0, bossHp - dmg);

      setCombo(nCombo);
      setMaxCombo(nMax);
      setCorrectCount(nCorrect);
      setScore(nScore);
      setCharge(charge >= 2 ? 0 : charge + 1);
      setBossHp(nHp);
      setShakeBoss(true);
      setPopText({ text: charge >= 2 ? `ESPECIAL -${dmg}!` : `ATAQUE -${dmg}`, side: 'boss', ok: true });
      sound.playExplosion();
      if (nCombo >= 2) sound.playCombo(nCombo);

      window.setTimeout(() => {
        setShakeBoss(false);
        setPopText(null);
        setLocked(false);
        if (nHp <= 0) {
          if (endless) {
            const nextLv = bossLevel + 1;
            sound.playVictory();
            setBossLevel(nextLv);
            setBossHp(baseBossHp + (nextLv - 1) * 2);
            setScore((s) => s + 400);
            setShieldDone(false);
            setQIdx((q) => q + 1);
            setPhaseBanner(`NOVO CHEFE NV ${nextLv}!`);
            window.setTimeout(() => setPhaseBanner(null), 1500);
          } else {
            finishGame(true, nScore, nCorrect, wrongCount, nMax, nextRecords);
          }
        } else {
          setQIdx((q) => q + 1);
          if (nHp <= Math.ceil(maxBossHp / 3) && !shieldDone) {
            startRuneShield();
          } else if (nHp === Math.ceil((maxBossHp * 2) / 3)) {
            setPhaseBanner('FASE 2 — FÚRIA!');
            window.setTimeout(() => setPhaseBanner(null), 1300);
          }
        }
      }, 720);
    } else {
      const nWrong = wrongCount + 1;
      const nPHp = Math.max(0, playerHp - 1);
      setCombo(0);
      setWrongCount(nWrong);
      setPlayerHp(nPHp);
      setCharge(0);
      setShakeHero(true);
      setPopText({ text: 'CONTRA-ATAQUE!', side: 'hero', ok: false });
      sound.playWrong();

      window.setTimeout(() => {
        setShakeHero(false);
        setPopText(null);
        setLocked(false);
        if (nPHp <= 0) {
          finishGame(false, score, correctCount, nWrong, maxCombo, nextRecords);
        } else {
          setQIdx((q) => q + 1);
        }
      }, 780);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || shieldMode !== 'idle') return;
      if (['1', '2', '3', '4'].includes(e.key)) handleAnswer(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="w-full h-full flex flex-col bg-[#070514] text-[#f4e9d0] relative overflow-hidden font-arcade">
      {/* Starry RPG Parallax Arena Background */}
      <div
        className="flex-1 min-h-0 relative flex flex-col justify-between p-3 sm:p-6 pt-12 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 72% 38%, ${bossAura}33 0%, #0d0a26 42%, #05030e 100%)`,
        }}
      >
        <div className="crt-arcade-overlay" />

        {/* Top Boss HP HUD */}
        <div className="relative z-10 w-full max-w-3xl pr-28 sm:pr-0">
          <div className="flex items-center justify-between text-[9px] sm:text-xs mb-1.5">
            <span style={{ color: bossAura }} className="truncate">
              {area.bossName} {endless ? `NV ${bossLevel} ` : ''}· FASE {bossPhase}
            </span>
            <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          </div>
          <div className="h-4 rounded-sm border-2 border-white/40 bg-black/70 overflow-hidden">
            <div
              style={{ width: `${(bossHp / maxBossHp) * 100}%`, backgroundColor: bossAura }}
              className="h-full transition-all duration-300"
            />
          </div>
        </div>

        {/* Phase Banner */}
        {phaseBanner && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-20 flex justify-center animate-pop-in">
            <div
              style={{ borderColor: bossAura, color: bossAura }}
              className="px-5 py-2.5 border-2 bg-[#070514]/90 text-sm sm:text-xl shadow-2xl"
            >
              {phaseBanner}
            </div>
          </div>
        )}

        {/* Battle Stage: Hero (Left) vs Giant Pixel Boss (Right) */}
        <div className="relative z-10 flex-1 flex items-center justify-around max-w-4xl mx-auto w-full px-2">
          {/* Hero */}
          <div className={`flex flex-col items-center gap-2 transition-transform ${shakeHero ? 'animate-shake' : ''}`}>
            {popText?.side === 'hero' && (
              <span className="text-xs sm:text-sm text-[#ff2e97] animate-pop-in">{popText.text}</span>
            )}
            {/* 8-bit Pixel Art Knight Sprite */}
            <div
              style={{
                filter: `drop-shadow(0 0 18px ${area.color}88) ${charge >= 2 ? 'drop-shadow(0 0 12px #b6ff3c)' : ''}`,
              }}
              className="grid grid-cols-12 gap-0.5 sm:gap-1"
              aria-label="Herói"
            >
              {HERO_PIXELS.flatMap((row, ri) =>
                row.split('').map((ch, ci) => {
                  const color =
                    ch === '1'
                      ? area.color
                      : ch === '2'
                        ? '#ffb000'
                        : ch === '3'
                          ? '#fcd5b5'
                          : ch === '4'
                            ? '#ff2e97'
                            : ch === '5'
                              ? '#e2f1ff'
                              : 'transparent';
                  return (
                    <span
                      key={`${ri}-${ci}`}
                      style={{ backgroundColor: color }}
                      className="w-2 h-2 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-[1px]"
                    />
                  );
                })
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#ff2e97]">
              {'♥'.repeat(Math.max(0, playerHp))}
            </div>
            <div className="flex items-center gap-1 text-[9px] text-[#b6ff3c]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{charge >= 2 ? 'ESPECIAL!' : `CARGA ${charge}/2`}</span>
            </div>
          </div>

          {/* Giant Pixel Art Boss */}
          <div className={`flex flex-col items-center gap-2 transition-transform ${shakeBoss ? 'animate-shake scale-95' : ''}`}>
            {popText?.side === 'boss' && (
              <span className="text-xs sm:text-sm text-[#b6ff3c] animate-pop-in">{popText.text}</span>
            )}
            <div
              style={{ filter: `drop-shadow(0 0 24px ${bossAura})` }}
              className="grid grid-cols-12 gap-0.5 sm:gap-1"
            >
              {BOSS_PIXELS.flatMap((row, ri) =>
                row.split('').map((ch, ci) => (
                  <span
                    key={`${ri}-${ci}`}
                    style={{ backgroundColor: ch === '1' ? bossAura : 'transparent' }}
                    className="w-2.5 h-2.5 sm:w-4 sm:h-4 md:w-5 md:h-5 rounded-[1px]"
                  />
                ))
              )}
            </div>
            <p className="text-[9px] sm:text-[10px] text-slate-300 font-mono">{area.bossTitle}</p>
          </div>
        </div>

        {/* Classic RPG Bottom Command Menu */}
        <div className="relative z-10 w-full max-w-5xl mx-auto rounded-2xl border-4 border-[#f4e9d0]/70 bg-[#0b0a20]/95 p-3 sm:p-4 shadow-2xl">
          {shieldMode !== 'idle' ? (
            <div className="flex flex-col items-center gap-3 py-1">
              <p className="text-xs text-[#ffb000] inline-flex items-center gap-2">
                <Shield className="w-4 h-4" />
                {shieldMode === 'show'
                  ? 'MEMORIZE A SEQUÊNCIA DE RUNAS!'
                  : `REPITA AS RUNAS (${runeProgress.length}/${runeSeq.length})`}
              </p>
              <div className="grid grid-cols-4 gap-3 w-full max-w-md">
                {RUNE_COLORS.map((col, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={shieldMode !== 'input'}
                    onClick={() => handleRunePress(i)}
                    style={{
                      backgroundColor: runeLit === i ? col : `${col}33`,
                      borderColor: col,
                      boxShadow: runeLit === i ? `0 0 28px ${col}` : 'none',
                    }}
                    className="h-14 sm:h-16 rounded-xl border-2 cursor-pointer transition-all disabled:cursor-default"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <p className="font-display font-bold text-xs sm:text-base text-white leading-snug">
                  {currentQ.enunciado}
                </p>
                {combo >= 2 && (
                  <span className="shrink-0 text-[9px] text-[#ffb000] inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> x{comboMultiplier(combo)}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentQ.alternativas.map((alt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={locked}
                    onClick={() => handleAnswer(i)}
                    className="text-left px-3 py-2 sm:py-2.5 rounded-xl border-2 border-indigo-700/80 bg-[#141136] hover:border-[#00e5ff] hover:bg-[#1c184a] text-[#f4e9d0] font-sans text-xs sm:text-sm font-medium flex items-center gap-2.5 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <span className="w-6 h-6 rounded-md bg-black/50 border border-white/20 font-arcade text-[9px] text-[#ffb000] flex items-center justify-center shrink-0">
                      {LETTERS[i]}
                    </span>
                    <span className="leading-snug">{alt}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
