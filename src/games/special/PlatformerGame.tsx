import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { ChevronLeft, ChevronRight, ArrowUp } from 'lucide-react';

interface WorldTheme {
  skyTop: string;
  skyBot: string;
  hill1: string;
  hill2: string;
  ground: string;
  grass: string;
}

const WORLD_THEMES: Record<string, WorldTheme> = {
  lab: { skyTop: '#0f172a', skyBot: '#1d4ed8', hill1: '#1e3a5f', hill2: '#0f2942', ground: '#334155', grass: '#00e5ff' },
  village: { skyTop: '#1e3a8a', skyBot: '#60a5fa', hill1: '#166534', hill2: '#15803d', ground: '#78350f', grass: '#4ade80' },
  temple: { skyTop: '#312e81', skyBot: '#7c3aed', hill1: '#4c1d95', hill2: '#581c87', ground: '#52525b', grass: '#facc15' },
  clinic: { skyTop: '#0f766e', skyBot: '#5eead4', hill1: '#115e59', hill2: '#134e4a', ground: '#475569', grass: '#a3e635' },
};

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  moving?: { baseX: number; range: number; speed: number };
}

interface QBlock {
  x: number;
  y: number;
  used: boolean;
  qIdx: number;
}

interface Coin {
  x: number;
  y: number;
  collected: boolean;
}

interface Enemy {
  x: number;
  y: number;
  baseX: number;
  range: number;
  vx: number;
  alive: boolean;
}

const WORLD_W = 2400;
const GROUND_Y = 470;

export const PlatformerGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const theme = WORLD_THEMES[area.rpgTheme] ?? WORLD_THEMES.village;
  const pool = useMemo(() => questions.slice(0, 4), [questions]);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const keysRef = useRef({ left: false, right: false, jump: false });

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [blocksDone, setBlocksDone] = useState(0);
  const [activeQIdx, setActiveQIdx] = useState<number | null>(null);
  const [goalQuizMeta, setGoalQuizMeta] = useState<{ total: number; done: number } | null>(null);
  const finishQueueRef = useRef<number[]>([]);

  const stRef = useRef({
    px: 80,
    py: GROUND_Y - 40,
    vx: 0,
    vy: 0,
    onGround: false,
    camX: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: cfg.lives,
    correct: 0,
    wrong: 0,
    blocksDone: 0,
    paused: false,
    awaitingGoalQuiz: false,
    records: [] as AnsweredRecord[],
    platforms: [
      { x: 0, y: GROUND_Y, w: 620, h: 160 },
      { x: 700, y: GROUND_Y, w: 500, h: 160 },
      { x: 1290, y: GROUND_Y, w: 540, h: 160 },
      { x: 1900, y: GROUND_Y, w: 520, h: 160 },
      { x: 260, y: 360, w: 140, h: 22 },
      { x: 560, y: 325, w: 130, h: 22, moving: { baseX: 560, range: 65, speed: 1.5 } },
      { x: 870, y: 350, w: 170, h: 22 },
      { x: 1180, y: 320, w: 140, h: 22, moving: { baseX: 1180, range: 60, speed: 1.8 } },
      { x: 1480, y: 355, w: 160, h: 22 },
      { x: 1790, y: 330, w: 120, h: 22 },
    ] as Platform[],
    qBlocks: [
      { x: 310, y: 270, used: false, qIdx: 0 },
      { x: 935, y: 260, used: false, qIdx: 1 },
      { x: 1540, y: 265, used: false, qIdx: 2 },
      { x: 2040, y: 345, used: false, qIdx: 3 },
    ] as QBlock[],
    coins: [
      { x: 180, y: 425, collected: false },
      { x: 220, y: 425, collected: false },
      { x: 600, y: 280, collected: false },
      { x: 780, y: 425, collected: false },
      { x: 1090, y: 425, collected: false },
      { x: 1230, y: 275, collected: false },
      { x: 1410, y: 425, collected: false },
      { x: 1840, y: 280, collected: false },
      { x: 1960, y: 425, collected: false },
    ] as Coin[],
    enemies: [
      { x: 460, y: GROUND_Y - 28, baseX: 460, range: 90, vx: 70, alive: true },
      { x: 1020, y: GROUND_Y - 28, baseX: 1020, range: 110, vx: 85, alive: true },
      { x: 1630, y: GROUND_Y - 28, baseX: 1630, range: 100, vx: 90, alive: true },
    ] as Enemy[],
    goalX: 2280,
  });

  const finishGame = useCallback(
    (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const st = stRef.current;
      const total = st.correct + st.wrong;
      const acc = total > 0 ? st.correct / total : completed ? 1 : 0;
      const timeSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onFinish({
        completed,
        score: Math.round(st.score * cfg.scoreMult),
        correctCount: st.correct,
        wrongCount: st.wrong,
        maxCombo: st.maxCombo,
        timeSec,
        stars: computeStars(acc, completed),
        records: st.records,
        bonusLabel: `Blocos ? resolvidos: ${st.blocksDone}/${pool.length}`,
      });
    },
    [cfg.scoreMult, onFinish, pool.length]
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        keysRef.current.jump = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keysRef.current.jump = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const resetEndlessLap = useCallback(() => {
    const st = stRef.current;
    st.px = 80;
    st.py = GROUND_Y - 40;
    st.vx = 0;
    st.vy = 0;
    st.camX = 0;
    st.awaitingGoalQuiz = false;
    st.qBlocks.forEach((qb) => {
      qb.used = false;
    });
    st.coins.forEach((c) => {
      c.collected = false;
    });
    st.enemies.forEach((en) => {
      en.alive = true;
      en.x = en.baseX;
      en.vx = Math.sign(en.vx || 1) * Math.min(180, Math.abs(en.vx) + 12);
    });
    sound.playVictory();
  }, []);

  const handleResolveQ = (correct: boolean, rec: AnsweredRecord) => {
    const st = stRef.current;
    st.records.push(rec);
    st.blocksDone += 1;
    setBlocksDone(st.blocksDone);

    if (correct) {
      st.correct += 1;
      st.combo += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.score += 200 * comboMultiplier(st.combo);
      if (!st.awaitingGoalQuiz) st.vy = -520; // Super jump reward!
      sound.playPowerup();
    } else {
      st.wrong += 1;
      st.combo = 0;
      st.lives -= 1;
      sound.playWrong();
    }
    setScore(st.score);
    setCombo(st.combo);
    setLives(st.lives);

    if (st.lives <= 0) {
      finishQueueRef.current = [];
      setGoalQuizMeta(null);
      setActiveQIdx(null);
      st.awaitingGoalQuiz = false;
      finishGame(false);
      return;
    }

    // If resolving the finish-line quiz queue for unanswered blocks
    if (st.awaitingGoalQuiz) {
      if (finishQueueRef.current.length > 0) {
        const nextIdx = finishQueueRef.current.shift()!;
        setGoalQuizMeta((prev) => (prev ? { ...prev, done: prev.done + 1 } : null));
        setActiveQIdx(nextIdx);
        return;
      }
      // All remaining questions answered! Now conclude stage or start next endless lap
      setGoalQuizMeta(null);
      setActiveQIdx(null);
      st.awaitingGoalQuiz = false;
      st.paused = false;
      st.score += 250;
      setScore(st.score);
      if (endless) {
        resetEndlessLap();
      } else {
        finishGame(true);
      }
      return;
    }

    st.paused = false;
    setActiveQIdx(null);
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const VIEW_H = 560;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const aspect = rect.width / Math.max(rect.height, 1);
      cv.height = VIEW_H;
      cv.width = Math.max(600, Math.round(VIEW_H * aspect));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stRef.current;

      if (!st.paused && !finishedRef.current) {
        elapsed += dt;
        // Moving platforms
        for (const p of st.platforms) {
          if (p.moving) {
            p.x = p.moving.baseX + Math.sin(elapsed * p.moving.speed) * p.moving.range;
          }
        }

        // Player movement
        const speed = 280;
        if (keysRef.current.left) st.vx = -speed;
        else if (keysRef.current.right) st.vx = speed;
        else st.vx *= 0.78;

        if (keysRef.current.jump && st.onGround) {
          st.vy = -530;
          st.onGround = false;
          sound.playJump();
        }

        st.vy += 1260 * dt;
        st.px = Math.max(10, Math.min(WORLD_W - 40, st.px + st.vx * dt));
        st.py += st.vy * dt;
        st.onGround = false;

        // Platform collisions
        for (const p of st.platforms) {
          if (
            st.vy >= 0 &&
            st.px + 28 > p.x &&
            st.px < p.x + p.w &&
            st.py + 38 >= p.y &&
            st.py + 38 <= p.y + 24 + st.vy * dt
          ) {
            st.py = p.y - 38;
            st.vy = 0;
            st.onGround = true;
          }
        }

        // Fall into pit
        if (st.py > VIEW_H + 80) {
          st.lives -= 1;
          setLives(st.lives);
          sound.playWrong();
          if (st.lives <= 0) {
            finishGame(false);
            return;
          }
          st.px = Math.max(60, st.px - 140);
          st.py = 260;
          st.vy = 0;
        }

        // Question blocks (hit from below OR touch)
        for (const qb of st.qBlocks) {
          if (qb.used) continue;
          if (Math.abs(st.px + 14 - (qb.x + 22)) < 32 && Math.abs(st.py + 18 - (qb.y + 22)) < 36) {
            qb.used = true;
            st.paused = true;
            setActiveQIdx(qb.qIdx % pool.length);
            sound.playPowerup();
          }
        }

        // Coins
        for (const c of st.coins) {
          if (c.collected) continue;
          if (Math.hypot(st.px + 14 - c.x, st.py + 18 - c.y) < 28) {
            c.collected = true;
            st.score += 35;
            setScore(st.score);
            sound.playCoin();
          }
        }

        // Enemies patrol & stomp
        for (const en of st.enemies) {
          if (!en.alive) continue;
          en.x += en.vx * dt;
          if (Math.abs(en.x - en.baseX) > en.range) en.vx *= -1;
          if (Math.abs(st.px + 14 - en.x) < 28 && Math.abs(st.py + 20 - en.y) < 30) {
            if (st.vy > 0 && st.py + 14 < en.y) {
              en.alive = false;
              st.vy = -380;
              st.score += 90;
              setScore(st.score);
              sound.playExplosion();
            } else {
              st.lives -= 1;
              setLives(st.lives);
              st.px = Math.max(40, st.px - 80);
              st.vy = -300;
              sound.playWrong();
              if (st.lives <= 0) {
                finishGame(false);
                return;
              }
            }
          }
        }

        // Goal flag reached
        if (!st.awaitingGoalQuiz && st.px + 20 >= st.goalX) {
          const remaining = st.qBlocks.filter((qb) => !qb.used);
          if (remaining.length > 0) {
            // Player skipped question blocks: must answer all remaining questions before completing the stage!
            remaining.forEach((qb) => {
              qb.used = true;
            });
            const qList = remaining.map((qb) => qb.qIdx % pool.length);
            const firstIdx = qList.shift()!;
            finishQueueRef.current = qList;
            st.awaitingGoalQuiz = true;
            st.paused = true;
            st.vx = 0;
            setGoalQuizMeta({ total: remaining.length, done: 1 });
            setActiveQIdx(firstIdx);
            sound.playPowerup();
            return;
          }
          st.score += 250;
          setScore(st.score);
          if (endless) {
            resetEndlessLap();
          } else {
            finishGame(true);
            return;
          }
        }

        // Smooth camera
        const targetCam = Math.max(0, Math.min(WORLD_W - cv.width, st.px - cv.width * 0.35));
        st.camX += (targetCam - st.camX) * Math.min(1, dt * 8);
      }

      // ---- RENDER ----
      const W = cv.width;
      const H = cv.height;

      // Sky gradient
      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, theme.skyTop);
      sg.addColorStop(1, theme.skyBot);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);

      // Soft clouds parallax
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 340 - st.camX * 0.25) % (W + 260) + (W + 260)) % (W + 260) - 100;
        const cy = 75 + (i % 3) * 42;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.arc(cx + 26, cy - 8, 30, 0, Math.PI * 2);
        ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax hills
      ctx.fillStyle = theme.hill1;
      for (let i = -1; i < 8; i++) {
        const hx = i * 380 - ((st.camX * 0.35) % 380);
        ctx.beginPath();
        ctx.arc(hx + 190, GROUND_Y + 25, 220, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = theme.hill2;
      for (let i = -1; i < 9; i++) {
        const hx = i * 280 - ((st.camX * 0.55) % 280);
        ctx.beginPath();
        ctx.arc(hx + 140, GROUND_Y + 40, 155, Math.PI, 0);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(-st.camX, 0);

      // Platforms
      for (const p of st.platforms) {
        ctx.fillStyle = theme.ground;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(p.x, p.y, p.w, 10);
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }

      // Question blocks
      for (const qb of st.qBlocks) {
        const bob = qb.used ? 0 : Math.sin(now * 0.006 + qb.qIdx) * 4;
        ctx.save();
        ctx.fillStyle = qb.used ? '#475569' : '#ffb000';
        ctx.strokeStyle = qb.used ? '#94a3b8' : '#fef08a';
        ctx.lineWidth = 3;
        if (!qb.used) {
          ctx.shadowColor = '#ffb000';
          ctx.shadowBlur = 14;
        }
        ctx.fillRect(qb.x, qb.y + bob, 44, 44);
        ctx.strokeRect(qb.x, qb.y + bob, 44, 44);
        ctx.shadowBlur = 0;
        ctx.fillStyle = qb.used ? '#94a3b8' : '#070514';
        ctx.font = 'bold 20px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(qb.used ? '✓' : '?', qb.x + 22, qb.y + bob + 23);
        ctx.restore();
      }

      // Coins
      for (const c of st.coins) {
        if (c.collected) continue;
        const bob = Math.sin(now * 0.007 + c.x * 0.03) * 4;
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y + bob, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Enemies
      for (const en of st.enemies) {
        if (!en.alive) continue;
        ctx.fillStyle = '#ff2e97';
        ctx.beginPath();
        ctx.arc(en.x, en.y + 12, 16, Math.PI, 0);
        ctx.lineTo(en.x + 16, en.y + 28);
        ctx.lineTo(en.x - 16, en.y + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(en.x - 8, en.y + 5, 5, 6);
        ctx.fillRect(en.x + 3, en.y + 5, 5, 6);
      }

      // Goal Flag
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(st.goalX, GROUND_Y - 190, 8, 190);
      ctx.fillStyle = '#b6ff3c';
      ctx.beginPath();
      ctx.moveTo(st.goalX + 8, GROUND_Y - 190);
      ctx.lineTo(st.goalX + 76, GROUND_Y - 162);
      ctx.lineTo(st.goalX + 8, GROUND_Y - 134);
      ctx.closePath();
      ctx.fill();

      // Player Character
      ctx.save();
      ctx.translate(st.px, st.py);
      ctx.fillStyle = area.color;
      ctx.fillRect(2, 14, 24, 24);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(14, 10, 11, 0, Math.PI * 2);
      ctx.fill();
      // Cap
      ctx.fillStyle = '#ff2e97';
      ctx.fillRect(3, 0, 22, 6);
      ctx.fillRect(14, 2, 14, 4);
      // Eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(15, 7, 3, 4);
      ctx.restore();

      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [area.color, endless, finishGame, pool.length, resetEndlessLap, theme]);

  const activeQ = activeQIdx !== null ? pool[activeQIdx] : null;

  return (
    <div ref={wrapRef} className="w-full h-full relative overflow-hidden bg-slate-950 font-arcade">
      <canvas ref={canvasRef} className="block w-full h-full object-cover" />

      {/* Minimal Top HUD */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-3">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#b6ff3c]">x{comboMultiplier(combo)}</span>
          <span className="text-[#00e5ff]">
            {endless ? `? ${blocksDone}` : `? ${blocksDone}/${pool.length}`}
          </span>
        </div>
        <div className="text-[#ff2e97] tracking-widest">
          {'♥'.repeat(Math.max(0, lives))}
        </div>
      </div>

      {/* Translucent Mobile Corner Touch Controls */}
      <div className="fixed bottom-4 left-4 z-20 flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onPointerDown={() => (keysRef.current.left = true)}
          onPointerUp={() => (keysRef.current.left = false)}
          onPointerLeave={() => (keysRef.current.left = false)}
          className="w-14 h-14 rounded-2xl bg-black/55 border-2 border-white/40 text-white flex items-center justify-center"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <button
          type="button"
          onPointerDown={() => (keysRef.current.right = true)}
          onPointerUp={() => (keysRef.current.right = false)}
          onPointerLeave={() => (keysRef.current.right = false)}
          className="w-14 h-14 rounded-2xl bg-black/55 border-2 border-white/40 text-white flex items-center justify-center"
        >
          <ChevronRight className="w-7 h-7" />
        </button>
      </div>
      <div className="fixed bottom-4 right-4 z-20 sm:hidden">
        <button
          type="button"
          onPointerDown={() => (keysRef.current.jump = true)}
          onPointerUp={() => (keysRef.current.jump = false)}
          onPointerLeave={() => (keysRef.current.jump = false)}
          className="w-16 h-16 rounded-2xl bg-amber-500/75 border-2 border-amber-200 text-slate-950 flex items-center justify-center"
        >
          <ArrowUp className="w-8 h-8" />
        </button>
      </div>

      {activeQ && (
        <QuestionModalOverlay
          key={`plat-q-${activeQIdx}-${goalQuizMeta?.done ?? 0}`}
          question={activeQ}
          difficulty={difficulty}
          title={
            goalQuizMeta
              ? `Desafio Final (${goalQuizMeta.done}/${goalQuizMeta.total})`
              : 'Bloco do Conhecimento!'
          }
          subtitle={
            goalQuizMeta
              ? 'Você chegou à bandeira com perguntas pendentes. Responda todas para concluir a fase!'
              : `Acerte para ganhar super salto em ${area.name}!`
          }
          accentColor="#ffb000"
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
