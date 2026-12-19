import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { generateMathQuestion } from '../../core/mathGen';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

/**
 * Pong do Conhecimento (replaces Arkanoid EDU while keeping mode id 'arkanoid-edu' for trail compatibility).
 * Rule: Whenever the player scores a point past the CPU paddle, a question appears —
 * the point is ONLY confirmed if answered correctly!
 */
export const ArkanoidEduGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  onFinish,
  endless = false,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const isMath = area.id === 'matematica';
  const pool = useMemo(() => questions.slice(0, 14), [questions]);
  const hardPool = useMemo(() => {
    const hard = questions.filter((q) => q.nivel === 'dificil');
    return hard.length > 0 ? hard : questions;
  }, [questions]);
  const targetPoints = difficulty === 'facil' ? 6 : difficulty === 'medio' ? 7 : 8;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const keysRef = useRef({ up: false, down: false });

  const [pendingPointQ, setPendingPointQ] = useState<boolean>(false);
  const [pendingCpuPenaltyQ, setPendingCpuPenaltyQ] = useState<boolean>(false);
  const [activeQ, setActiveQ] = useState(() =>
    isMath ? generateMathQuestion(difficulty, 1, 'pong') : pool[0]
  );

  const stRef = useRef({
    w: 960,
    h: 600,
    paddleH: 112,
    paddleW: 16,
    playerY: 244,
    cpuY: 244,
    ballX: 480,
    ballY: 300,
    ballVx: 390 * cfg.speedMult,
    ballVy: 220 * cfg.speedMult,
    trail: [] as { x: number; y: number }[],
    particles: [] as Particle[],
    playerPts: 0,
    cpuPts: 0,
    lives: cfg.lives,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    qCursor: 0,
    paused: false,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    records: [] as AnsweredRecord[],
  });

  const serveBall = useCallback(
    (towardPlayer: boolean) => {
      const st = stRef.current;
      st.ballX = st.w / 2;
      st.ballY = st.h / 2;
      const baseSpeed = (380 + st.playerPts * 18) * cfg.speedMult;
      const dir = towardPlayer ? -1 : 1;
      const ang = (Math.random() - 0.5) * 0.72;
      st.ballVx = Math.cos(ang) * baseSpeed * dir;
      st.ballVy = Math.sin(ang) * baseSpeed;
      st.trail = [];
    },
    [cfg.speedMult]
  );

  const finishGame = useCallback(
    (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const st = stRef.current;
      const total = Math.max(1, st.correct + st.wrong);
      onFinish({
        completed,
        score: Math.round(st.score * cfg.scoreMult),
        correctCount: st.correct,
        wrongCount: st.wrong,
        maxCombo: st.maxCombo,
        timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        stars: computeStars(st.correct / total, completed),
        records: st.records,
        bonusLabel: `Placar final: ${st.playerPts} × ${st.cpuPts}`,
      });
    },
    [cfg.scoreMult, onFinish]
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keysRef.current.up = true; }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keysRef.current.down = true; }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv || stRef.current.paused) return;
    const rect = cv.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const st = stRef.current;
    st.playerY = Math.max(14, Math.min(st.h - st.paddleH - 14, y - st.paddleH / 2));
  };

  const handleResolvePoint = (correct: boolean, rec: AnsweredRecord) => {
    const st = stRef.current;
    st.records.push(rec);
    st.qCursor += 1;
    st.paused = false;
    setPendingPointQ(false);

    if (correct) {
      st.playerPts += 1;
      st.correct += 1;
      st.combo += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.score += 220 * comboMultiplier(st.combo);
      st.banner = 'PONTO CONFIRMADO!';
      st.bannerTimer = 1.4;
      sound.playCorrect();
      if (!endless && st.playerPts >= targetPoints) {
        finishGame(true);
        return;
      }
    } else {
      st.wrong += 1;
      st.combo = 0;
      st.banner = 'PONTO ANULADO!';
      st.bannerTimer = 1.4;
      sound.playWrong();
    }
    serveBall(true);
  };

  const handleResolveCpuPenalty = (correct: boolean, rec: AnsweredRecord) => {
    const st = stRef.current;
    st.records.push(rec);
    st.qCursor += 1;
    st.paused = false;
    setPendingCpuPenaltyQ(false);

    if (correct) {
      st.correct += 1;
      st.score += 180;
      st.banner = 'DEFESA ÉPICA!';
      st.bannerTimer = 1.5;
      sound.playPowerup();
    } else {
      st.wrong += 1;
      st.cpuPts += 1;
      st.lives -= 1;
      st.combo = 0;
      st.shake = 12;
      st.banner = 'PONTO DA CPU!';
      st.bannerTimer = 1.5;
      sound.playWrong();
      if (st.lives <= 0) {
        finishGame(false);
        return;
      }
    }
    serveBall(false);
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
      stRef.current.w = w;
      stRef.current.h = h;
      stRef.current.paddleH = Math.max(88, Math.min(136, h * 0.21));
      stRef.current.playerY = Math.min(h - stRef.current.paddleH - 12, Math.max(12, stRef.current.playerY));
      stRef.current.cpuY = Math.min(h - stRef.current.paddleH - 12, Math.max(12, stRef.current.cpuY));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    serveBall(false);

    const burst = (x: number, y: number, color: string, count = 16) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 70 + Math.random() * 200;
        stRef.current.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.25, color,
        });
      }
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stRef.current;
      const W = st.w;
      const H = st.h;
      const padX = Math.max(22, W * 0.035);

      if (!st.paused && !finishedRef.current) {
        st.shake = Math.max(0, st.shake - dt * 20);
        st.bannerTimer = Math.max(0, st.bannerTimer - dt);

        // Player keyboard movement
        const pSp = 540 * dt;
        if (keysRef.current.up) st.playerY -= pSp;
        if (keysRef.current.down) st.playerY += pSp;
        st.playerY = Math.max(12, Math.min(H - st.paddleH - 12, st.playerY));

        // Smart CPU AI paddle (fair & beatable, scales with difficulty)
        const cpuCenter = st.cpuY + st.paddleH / 2;
        const cpuReact = (210 + st.playerPts * 14) * (difficulty === 'dificil' ? 1.24 : difficulty === 'facil' ? 0.78 : 1.0);
        if (st.ballVx > 0) {
          const delta = st.ballY - cpuCenter;
          if (Math.abs(delta) > 10) {
            st.cpuY += Math.sign(delta) * Math.min(Math.abs(delta), cpuReact * dt);
          }
        }
        st.cpuY = Math.max(12, Math.min(H - st.paddleH - 12, st.cpuY));

        // Ball motion & trail
        st.trail.push({ x: st.ballX, y: st.ballY });
        if (st.trail.length > 10) st.trail.shift();
        st.ballX += st.ballVx * dt;
        st.ballY += st.ballVy * dt;

        // Top/Bottom walls
        if (st.ballY <= 12) {
          st.ballY = 12;
          st.ballVy = Math.abs(st.ballVy);
          sound.playPongWall();
        } else if (st.ballY >= H - 12) {
          st.ballY = H - 12;
          st.ballVy = -Math.abs(st.ballVy);
          sound.playPongWall();
        }

        // Player Paddle collision (left)
        if (
          st.ballVx < 0 &&
          st.ballX - 10 <= padX + st.paddleW &&
          st.ballX >= padX - 8 &&
          st.ballY >= st.playerY - 10 &&
          st.ballY <= st.playerY + st.paddleH + 10
        ) {
          const rel = (st.ballY - (st.playerY + st.paddleH / 2)) / (st.paddleH / 2);
          const sp = Math.min(780, Math.hypot(st.ballVx, st.ballVy) * 1.06);
          const ang = rel * 0.92;
          st.ballVx = Math.cos(ang) * sp;
          st.ballVy = Math.sin(ang) * sp;
          st.ballX = padX + st.paddleW + 10;
          burst(st.ballX, st.ballY, '#00e5ff', 10);
          sound.playPongHit();
        }

        // CPU Paddle collision (right)
        const cpuX = W - padX - st.paddleW;
        if (
          st.ballVx > 0 &&
          st.ballX + 10 >= cpuX &&
          st.ballX <= cpuX + st.paddleW + 8 &&
          st.ballY >= st.cpuY - 10 &&
          st.ballY <= st.cpuY + st.paddleH + 10
        ) {
          const rel = (st.ballY - (st.cpuY + st.paddleH / 2)) / (st.paddleH / 2);
          const sp = Math.min(780, Math.hypot(st.ballVx, st.ballVy) * 1.04);
          const ang = rel * 0.85;
          st.ballVx = -Math.cos(ang) * sp;
          st.ballVy = Math.sin(ang) * sp;
          st.ballX = cpuX - 10;
          burst(st.ballX, st.ballY, '#ff2e97', 10);
          sound.playPongHit();
        }

        // Player scored (passed right CPU edge) -> MUST answer question to confirm point!
        if (st.ballX > W + 16) {
          st.paused = true;
          sound.playPongScore();
          burst(W - 12, st.ballY, '#b6ff3c', 24);
          const nextQ = isMath
            ? generateMathQuestion(difficulty, 1 + st.playerPts, 'pong')
            : pool[st.qCursor % pool.length];
          setActiveQ(nextQ);
          setPendingPointQ(true);
        }

        // CPU scored (passed left player edge) -> player must answer a SUPER HARD question!
        if (st.ballX < -16) {
          st.paused = true;
          st.shake = 10;
          burst(12, st.ballY, '#ff2e97', 22);
          sound.playWrong();
          const hardQ = isMath
            ? generateMathQuestion('dificil', 2 + st.cpuPts + st.playerPts, 'pong-hard')
            : hardPool[st.qCursor % hardPool.length];
          setActiveQ(hardQ);
          setPendingCpuPenaltyQ(true);
        }

        for (let i = st.particles.length - 1; i >= 0; i--) {
          const p = st.particles[i];
          p.life -= dt;
          if (p.life <= 0) { st.particles.splice(i, 1); continue; }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }

      // ---- RENDER ----
      ctx.save();
      if (st.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
      }

      ctx.fillStyle = '#070514';
      ctx.fillRect(-16, -16, W + 32, H + 32);

      // Center dashed net
      ctx.strokeStyle = 'rgba(0,229,255,0.28)';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 16]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);

      // Big Classic Retro Scoreboard baked directly on court
      ctx.font = 'bold 54px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(0,229,255,0.32)';
      ctx.fillText(String(st.playerPts), W * 0.32, 34);
      ctx.fillStyle = 'rgba(255,46,151,0.32)';
      ctx.fillText(String(st.cpuPts), W * 0.68, 34);

      // Minimal top-left HUD inside court
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffb000';
      ctx.fillText(`PTS ${String(st.score).padStart(5, '0')}`, 14, 18);
      ctx.fillStyle = '#ff2e97';
      ctx.fillText('♥'.repeat(Math.max(0, st.lives)), 14, 38);
      if (!endless) {
        ctx.fillStyle = '#b6ff3c';
        ctx.fillText(`META ${targetPoints}`, 14, 58);
      }

      // Ball trail
      for (let i = 0; i < st.trail.length; i++) {
        const t = st.trail[i];
        ctx.fillStyle = `rgba(182,255,60,${(i / st.trail.length) * 0.42})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 4 + (i / st.trail.length) * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player Paddle (Left - Cyan)
      ctx.save();
      ctx.fillStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 18;
      ctx.fillRect(padX, st.playerY, st.paddleW, st.paddleH);
      ctx.restore();

      // CPU Paddle (Right - Magenta)
      ctx.save();
      ctx.fillStyle = '#ff2e97';
      ctx.shadowColor = '#ff2e97';
      ctx.shadowBlur = 18;
      ctx.fillRect(W - padX - st.paddleW, st.cpuY, st.paddleW, st.paddleH);
      ctx.restore();

      // Ball (Lime)
      ctx.save();
      ctx.fillStyle = '#b6ff3c';
      ctx.shadowColor = '#b6ff3c';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(st.ballX, st.ballY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Particles
      for (const p of st.particles) {
        ctx.globalAlpha = Math.max(0, p.life / 0.65);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;

      // In-court Banner
      if (st.bannerTimer > 0 && st.banner) {
        ctx.font = 'bold 18px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = st.banner.includes('CONFIRMADO') ? '#b6ff3c' : '#ff2e97';
        ctx.fillText(st.banner, W / 2, H / 2);
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [difficulty, endless, finishGame, hardPool, isMath, pool, serveBall, targetPoints]);

  return (
    <div ref={wrapRef} className="w-full h-full relative bg-[#070514] overflow-hidden font-arcade">
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        className="block w-full h-full touch-none cursor-ns-resize"
      />
      <div className="crt-arcade-overlay" />

      {pendingPointQ && activeQ && (
        <QuestionModalOverlay
          key={`pong-pt-${activeQ.id}`}
          question={activeQ}
          difficulty={difficulty}
          title="PONTO MARCADO! CONFIRME:"
          subtitle="Acerte a pergunta para validar +1 ponto no placar!"
          accentColor="#b6ff3c"
          onResolve={handleResolvePoint}
        />
      )}

      {pendingCpuPenaltyQ && activeQ && (
        <QuestionModalOverlay
          key={`pong-hard-${activeQ.id}`}
          question={activeQ}
          difficulty="dificil"
          title="CPU MARCOU! PERGUNTA SUPER DIFÍCIL:"
          subtitle="Acerte para bloquear o ponto da CPU! Se errar, ela pontua e você perde 1 vida."
          accentColor="#ff2e97"
          onResolve={handleResolveCpuPenalty}
        />
      )}
    </div>
  );
};
