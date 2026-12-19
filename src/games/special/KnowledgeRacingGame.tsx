import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const LANE_COLORS = ['#00e5ff', '#ffb000', '#ff2e97', '#b6ff3c'];
const LETTERS = ['A', 'B', 'C', 'D'];

interface ThemeSky {
  skyTop: string;
  skyBot: string;
  sun: string;
  shoulder: string;
  grid: string;
  accent: string;
}

const THEME_SKIES: Record<string, ThemeSky> = {
  lab: { skyTop: '#070514', skyBot: '#1b1145', sun: '#00e5ff', shoulder: '#0b1829', grid: '#00e5ff33', accent: '#00e5ff' },
  village: { skyTop: '#160c2e', skyBot: '#461e4b', sun: '#ffb000', shoulder: '#1e162e', grid: '#ffb00033', accent: '#ffb000' },
  temple: { skyTop: '#091129', skyBot: '#1c3b5c', sun: '#38bdf8', shoulder: '#131d2d', grid: '#38bdf833', accent: '#38bdf8' },
  clinic: { skyTop: '#061a1c', skyBot: '#114242', sun: '#b6ff3c', shoulder: '#0b2220', grid: '#b6ff3c33', accent: '#b6ff3c' },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface HazardCoin {
  lane: number;
  z: number; // 0 (horizon) -> 1 (car)
  kind: 'coin' | 'barrier' | 'ramp';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else {
      cur = test;
    }
  }
  const consumed = lines.join(' ').length;
  const rem = text.slice(consumed).trim();
  if (rem) {
    let last = rem;
    while (ctx.measureText(last).width > maxWidth && last.length > 4) {
      last = last.slice(0, -2) + '…';
    }
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

function shortenOption(text: string, maxChars = 28): string {
  // Remove explanatory parenthetical text for crisp fast reading on highway gates
  let s = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  // Take primary clause if overly long with colon/semicolon/dash
  if (s.length > maxChars) {
    const splitClause = s.split(/[;—–]|(?:\s-\s)|:/)[0].trim();
    if (splitClause.length >= 6 && splitClause.length <= maxChars + 6) {
      s = splitClause;
    }
  }
  if (s.length <= maxChars) return s;
  const words = s.split(' ');
  let out = '';
  for (const w of words) {
    const test = out ? `${out} ${w}` : w;
    if (test.length > maxChars - 1 && out) break;
    out = test;
  }
  return out.length < s.length ? `${out.replace(/[,.;:]+$/, '')}…` : out;
}

export const KnowledgeRacingGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const sky = THEME_SKIES[area.rpgTheme] ?? THEME_SKIES.lab;
  const totalQ = useMemo(
    () => Math.min(questions.length, Math.max(8, cfg.questionCount + 2)),
    [questions.length, cfg.questionCount]
  );
  // 5–10s to read the question before answer barriers appear; 10–15s once barriers appear!
  const readDuration = difficulty === 'dificil' ? 6.5 : difficulty === 'medio' ? 7.5 : 8.5;
  const gateDuration = difficulty === 'dificil' ? 11.5 : difficulty === 'medio' ? 13.0 : 14.5;
  const pool = useMemo(() => questions.slice(0, totalQ), [questions, totalQ]);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [hud, setHud] = useState({
    qIdx: 0,
    score: 0,
    combo: 0,
    lives: cfg.lives,
    speed: 140,
    lane: 1,
    questionText: pool[0]?.enunciado ?? '',
    feedback: null as null | { ok: boolean; text: string },
    pausedBetween: false,
  });

  const stRef = useRef({
    w: 960,
    h: 600,
    lane: 1,
    carX: 1, // smoothed lane index 0..3
    jumpZ: 0,
    jumpVz: 0,
    scroll: 0,
    speed: 150,
    boostTimer: 0,
    slowTimer: 0,
    shake: 0,
    qIdx: 0,
    gatePhase: 'reading' as 'reading' | 'gates',
    readTimer: readDuration,
    gateZ: 0.04, // 0 horizon -> 1 car
    gateResolved: false,
    score: 0,
    correct: 0,
    wrong: 0,
    combo: 0,
    maxCombo: 0,
    lives: cfg.lives,
    roadCurve: 0,
    curveTarget: 0,
    items: [] as HazardCoin[],
    itemTimer: 0.6,
    particles: [] as Particle[],
    records: [] as AnsweredRecord[],
    feedbackTimer: 0,
    feedbackOk: true,
    feedbackText: '',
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
        bonusLabel: `Chegada: ${st.correct}/${totalQ} portões certos`,
      });
    },
    [cfg.scoreMult, onFinish, totalQ]
  );

  const selectLane = useCallback((lane: number) => {
    const st = stRef.current;
    const clamped = Math.max(0, Math.min(3, lane));
    if (st.lane !== clamped) {
      st.lane = clamped;
      sound.playKeyTick();
      setHud((h) => ({ ...h, lane: clamped }));
    }
  }, []);

  const shiftLane = useCallback((delta: number) => {
    selectLane(stRef.current.lane + delta);
  }, [selectLane]);

  // Controls: arrows, A/D, 1-4
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finishedRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftLane(1);
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        selectLane(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectLane, shiftLane]);

  // Direct canvas click/tap picks lane under finger/mouse
  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const lane = Math.min(3, Math.max(0, Math.floor(relX * 4)));
    selectLane(lane);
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
      const h = Math.max(240, Math.floor(rect.height));
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stRef.current.w = w;
      stRef.current.h = h;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();

    const burst = (x: number, y: number, color: string, count = 20) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 200;
        stRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          life: 0.45 + Math.random() * 0.35,
          color,
          size: 3 + Math.random() * 4,
        });
      }
    };

    const projectLaneX = (laneFloat: number, z: number, W: number, curve: number) => {
      const horizonY = stRef.current.h * 0.25;
      const roadWTop = W * 0.26;
      const roadWBot = Math.min(W * 0.94, 1120);
      const p = Math.pow(z, 1.45);
      const roadW = roadWTop + (roadWBot - roadWTop) * p;
      const center = W / 2 + curve * Math.pow(1 - p, 1.5) * W * 0.14;
      const left = center - roadW / 2;
      const y = horizonY + (stRef.current.h - horizonY) * p;
      const laneW = roadW / 4;
      return {
        x: left + (laneFloat + 0.5) * laneW,
        left: left + laneFloat * laneW,
        laneW,
        y,
        roadW,
        center,
        scale: 0.28 + 0.72 * p,
      };
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const st = stRef.current;
      const W = st.w;
      const H = st.h;
      const q = pool[st.qIdx];

      if (!finishedRef.current) {
        // Road curve animation
        if (Math.random() < dt * 0.5) {
          st.curveTarget = (Math.random() - 0.5) * 1.1;
        }
        st.roadCurve += (st.curveTarget - st.roadCurve) * dt * 0.8;

        // Speed & boost
        st.boostTimer = Math.max(0, st.boostTimer - dt);
        st.slowTimer = Math.max(0, st.slowTimer - dt);
        st.shake = Math.max(0, st.shake - dt * 22);
        const baseSp = (145 + st.qIdx * 12) * cfg.speedMult;
        const targetSp = st.boostTimer > 0 ? baseSp * 1.65 : st.slowTimer > 0 ? baseSp * 0.58 : baseSp;
        st.speed += (targetSp - st.speed) * dt * 4.5;
        st.scroll += st.speed * dt * 0.012;

        // Car smoothing & jump physics
        st.carX += (st.lane - st.carX) * Math.min(1, dt * 13);
        if (st.jumpZ > 0 || st.jumpVz !== 0) {
          st.jumpZ += st.jumpVz * dt;
          st.jumpVz -= 460 * dt;
          if (st.jumpZ <= 0) {
            st.jumpZ = 0;
            st.jumpVz = 0;
          }
        }

        // Feedback timer
        if (st.feedbackTimer > 0) {
          st.feedbackTimer = Math.max(0, st.feedbackTimer - dt);
          if (st.feedbackTimer === 0) {
            setHud((h) => ({ ...h, feedback: null }));
          }
        }

        // Coins, ramps, hazards along road
        st.itemTimer -= dt;
        if (st.itemTimer <= 0 && (st.gatePhase === 'reading' || st.gateZ < 0.72)) {
          const roll = Math.random();
          const kind = roll < 0.62 ? 'coin' : roll < 0.82 ? 'ramp' : 'barrier';
          st.items.push({ lane: Math.floor(Math.random() * 4), z: 0.06, kind });
          st.itemTimer = (0.75 + Math.random() * 0.7) / cfg.speedMult;
        }

        // Phase 1: reading question (5-10s before barriers appear)
        // Phase 2: answer gates descend steadily over 10-15s so player can read crisp short options
        if (st.gatePhase === 'reading') {
          st.readTimer -= dt;
          if (st.readTimer <= 0) {
            st.readTimer = 0;
            st.gatePhase = 'gates';
            st.gateZ = 0.05;
            sound.playPowerup();
          }
        } else {
          const gateRate = (0.88 - 0.05) / gateDuration;
          st.gateZ += gateRate * dt;
        }

        // Update roadside items
        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i];
          it.z += (0.28 + (st.speed / 500) * 0.25) * dt;
          if (it.z >= 0.84 && it.z <= 0.94 && Math.abs(it.lane - st.carX) < 0.48) {
            const p = projectLaneX(it.lane, 0.89, W, st.roadCurve);
            if (it.kind === 'coin') {
              st.score += 35;
              sound.playCoin();
              burst(p.x, p.y - 10, '#ffb000', 8);
              st.items.splice(i, 1);
              continue;
            } else if (it.kind === 'ramp') {
              st.jumpVz = 195;
              st.boostTimer = Math.max(st.boostTimer, 0.85);
              st.score += 40;
              sound.playJump();
              burst(p.x, p.y, '#00e5ff', 10);
              st.items.splice(i, 1);
              continue;
            } else if (it.kind === 'barrier' && st.jumpZ < 18) {
              st.slowTimer = 0.9;
              st.shake = 7;
              sound.playWrong();
              burst(p.x, p.y, '#ff2e97', 12);
              st.items.splice(i, 1);
              continue;
            }
          }
          if (it.z > 1.05) st.items.splice(i, 1);
        }

        // Resolve knowledge gate when it reaches the car
        if (st.gateZ >= 0.88 && !st.gateResolved && q) {
          st.gateResolved = true;
          const chosen = st.lane;
          const isOk = chosen === q.correta;
          const carPos = projectLaneX(st.carX, 0.89, W, st.roadCurve);

          st.records.push({
            questionId: q.id,
            enunciado: q.enunciado,
            selectedLabel: q.alternativas[chosen],
            correctLabel: q.alternativas[q.correta],
            correct: isOk,
            explicacao: q.explicacao,
            subtopico: q.subtopico,
          });

          if (isOk) {
            st.correct += 1;
            st.combo += 1;
            st.maxCombo = Math.max(st.maxCombo, st.combo);
            const mult = comboMultiplier(st.combo);
            st.score += 180 * mult;
            st.boostTimer = 1.6;
            st.feedbackOk = true;
            st.feedbackText = `TURBO! +${180 * mult} pts`;
            sound.playCorrect();
            if (st.combo >= 2) sound.playCombo(st.combo);
            burst(carPos.x, carPos.y - 20, '#b6ff3c', 26);
          } else {
            st.wrong += 1;
            st.combo = 0;
            st.lives -= 1;
            st.slowTimer = 1.4;
            st.shake = 11;
            st.feedbackOk = false;
            st.feedbackText = `Pista errada! Correta: ${LETTERS[q.correta]}`;
            sound.playWrong();
            burst(carPos.x, carPos.y - 10, '#ff2e97', 26);
          }
          st.feedbackTimer = 1.85;

          const nextIdx = st.qIdx + 1;
          if (st.lives <= 0) {
            setHud((h) => ({
              ...h,
              score: st.score,
              combo: st.combo,
              lives: 0,
              feedback: { ok: false, text: st.feedbackText },
            }));
            window.setTimeout(() => finishGame(false), 750);
          } else if (!endless && nextIdx >= pool.length) {
            setHud((h) => ({
              ...h,
              score: st.score,
              combo: st.combo,
              lives: st.lives,
              feedback: { ok: isOk, text: 'LINHA DE CHEGADA!' },
            }));
            window.setTimeout(() => finishGame(true), 850);
          } else {
            const wrappedIdx = endless ? nextIdx % pool.length : nextIdx;
            if (endless && wrappedIdx === 0) {
              st.feedbackText = 'NOVA VOLTA! +VELOCIDADE!';
            }
            st.qIdx = wrappedIdx;
            st.gatePhase = 'reading';
            st.readTimer = readDuration;
            st.gateZ = 0.04;
            st.gateResolved = false;
            st.items = [];
            setHud((h) => ({
              ...h,
              qIdx: wrappedIdx,
              score: st.score,
              combo: st.combo,
              lives: st.lives,
              speed: Math.round(st.speed),
              questionText: pool[wrappedIdx].enunciado,
              feedback: { ok: isOk, text: st.feedbackText },
            }));
          }
        }

        // Particles
        for (let i = st.particles.length - 1; i >= 0; i--) {
          const pt = st.particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            st.particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 280 * dt;
        }
      }

      // ---- RENDER ----
      ctx.save();
      if (st.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
      }

      const horizonY = H * 0.25;

      // Sky gradient
      const sg = ctx.createLinearGradient(0, 0, 0, horizonY + 20);
      sg.addColorStop(0, sky.skyTop);
      sg.addColorStop(1, sky.skyBot);
      ctx.fillStyle = sg;
      ctx.fillRect(-16, -16, W + 32, horizonY + 36);

      // Synthwave sun at horizon
      const sunR = Math.min(72, H * 0.11);
      const sunX = W / 2 + st.roadCurve * 35;
      const sunGrad = ctx.createLinearGradient(sunX, horizonY - sunR, sunX, horizonY);
      sunGrad.addColorStop(0, '#ffb000');
      sunGrad.addColorStop(1, sky.accent);
      ctx.save();
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, horizonY + 6, sunR, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = sky.skyBot;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(sunX - sunR, horizonY - 8 - i * 13, sunR * 2, 3);
      }
      ctx.restore();

      // Distant mountains silhouette
      ctx.fillStyle = '#09061a';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let i = 0; i <= 10; i++) {
        const mx = (i / 10) * W;
        const mh = ((i * 37) % 30) + 12;
        ctx.lineTo(mx, horizonY - (i % 2 === 0 ? mh : mh * 0.35));
      }
      ctx.lineTo(W, horizonY);
      ctx.closePath();
      ctx.fill();

      // Ground shoulders
      ctx.fillStyle = sky.shoulder;
      ctx.fillRect(-16, horizonY, W + 32, H - horizonY + 32);

      // Perspective cyber grid on shoulders
      ctx.strokeStyle = sky.grid;
      ctx.lineWidth = 1;
      for (let r = 0; r < 14; r++) {
        const z = ((r / 14 + st.scroll * 0.35) % 1);
        const y = horizonY + (H - horizonY) * Math.pow(z, 1.45);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Road trapezoid (4 lanes)
      const topLeft = projectLaneX(0, 0.0, W, st.roadCurve).left;
      const topRight = projectLaneX(3, 0.0, W, st.roadCurve).left + projectLaneX(3, 0.0, W, st.roadCurve).laneW;
      const botLeft = projectLaneX(0, 1.0, W, st.roadCurve).left;
      const botRight = projectLaneX(3, 1.0, W, st.roadCurve).left + projectLaneX(3, 1.0, W, st.roadCurve).laneW;

      ctx.fillStyle = '#121324';
      ctx.beginPath();
      ctx.moveTo(topLeft, horizonY);
      ctx.lineTo(topRight, horizonY);
      ctx.lineTo(botRight, H);
      ctx.lineTo(botLeft, H);
      ctx.closePath();
      ctx.fill();

      // Active lane highlight
      const laneTop = projectLaneX(st.lane, 0.0, W, st.roadCurve);
      const laneBot = projectLaneX(st.lane, 1.0, W, st.roadCurve);
      ctx.fillStyle = `${LANE_COLORS[st.lane]}22`;
      ctx.beginPath();
      ctx.moveTo(laneTop.left, horizonY);
      ctx.lineTo(laneTop.left + laneTop.laneW, horizonY);
      ctx.lineTo(laneBot.left + laneBot.laneW, H);
      ctx.lineTo(laneBot.left, H);
      ctx.closePath();
      ctx.fill();

      // Moving road stripes
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const z1 = (i / segs + (st.scroll % (1 / segs)));
        const z2 = Math.min(1, z1 + 0.045);
        if (z1 >= 1) continue;
        // Edge rumble strips
        for (const side of [0, 4]) {
          const p1 = projectLaneX(side === 0 ? 0 : 3, z1, W, st.roadCurve);
          const p2 = projectLaneX(side === 0 ? 0 : 3, z2, W, st.roadCurve);
          const x1 = side === 0 ? p1.left : p1.left + p1.laneW;
          const x2 = side === 0 ? p2.left : p2.left + p2.laneW;
          ctx.strokeStyle = i % 2 === 0 ? '#ff2e97' : '#f4e9d0';
          ctx.lineWidth = Math.max(3, 12 * p1.scale);
          ctx.beginPath();
          ctx.moveTo(x1, p1.y);
          ctx.lineTo(x2, p2.y);
          ctx.stroke();
        }
        // Inner lane dashes
        ctx.strokeStyle = 'rgba(244,233,208,0.45)';
        ctx.lineWidth = Math.max(1.5, 4 * projectLaneX(1, z1, W, st.roadCurve).scale);
        for (let l = 1; l <= 3; l++) {
          const p1 = projectLaneX(l, z1, W, st.roadCurve);
          const p2 = projectLaneX(l, z2, W, st.roadCurve);
          ctx.beginPath();
          ctx.moveTo(p1.left, p1.y);
          ctx.lineTo(p2.left, p2.y);
          ctx.stroke();
        }
      }

      // Draw roadside items (coins / ramps / barriers)
      for (const it of st.items) {
        const p = projectLaneX(it.lane, it.z, W, st.roadCurve);
        const s = p.scale;
        if (it.kind === 'coin') {
          ctx.save();
          ctx.fillStyle = '#ffb000';
          ctx.strokeStyle = '#fff5c0';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#ffb000';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 16 * s, 14 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (it.kind === 'ramp') {
          ctx.save();
          ctx.fillStyle = '#00e5ff88';
          ctx.strokeStyle = '#00e5ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x - 24 * s, p.y);
          ctx.lineTo(p.x + 24 * s, p.y);
          ctx.lineTo(p.x + 16 * s, p.y - 18 * s);
          ctx.lineTo(p.x - 16 * s, p.y - 18 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.fillStyle = '#ff2e97';
          ctx.strokeStyle = '#f4e9d0';
          ctx.lineWidth = 2;
          ctx.fillRect(p.x - 24 * s, p.y - 24 * s, 48 * s, 24 * s);
          ctx.strokeRect(p.x - 24 * s, p.y - 24 * s, 48 * s, 24 * s);
          ctx.restore();
        }
      }

      // Draw the 4 KNOWLEDGE ANSWER GATES directly across the highway lanes!
      if (q && st.gatePhase === 'gates' && st.gateZ > 0.05 && st.gateZ < 0.96) {
        const gZ = Math.min(0.86, st.gateZ);
        for (let l = 0; l < 4; l++) {
          const p = projectLaneX(l, gZ, W, st.roadCurve);
          const col = LANE_COLORS[l];
          const isSelected = st.lane === l;
          const pad = Math.max(2, p.laneW * 0.04);
          const gw = p.laneW - pad * 2;
          const gh = Math.max(50, Math.min(144, 134 * p.scale));
          const gx = p.left + pad;
          const gy = p.y - gh;

          ctx.save();
          ctx.fillStyle = isSelected ? `${col}55` : 'rgba(7,5,20,0.90)';
          ctx.strokeStyle = col;
          ctx.lineWidth = isSelected ? 4 : 2.2;
          ctx.shadowColor = col;
          ctx.shadowBlur = isSelected ? 18 : 6;
          ctx.fillRect(gx, gy, gw, gh);
          ctx.strokeRect(gx, gy, gw, gh);
          ctx.shadowBlur = 0;

          // Gate letter badge at top
          const badgeSize = Math.max(15, Math.min(25, 22 * p.scale));
          ctx.fillStyle = col;
          ctx.fillRect(gx, gy, badgeSize, badgeSize);
          ctx.fillStyle = '#070514';
          ctx.font = `bold ${Math.max(9, Math.round(badgeSize * 0.62))}px "Press Start 2P", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LETTERS[l], gx + badgeSize / 2, gy + badgeSize / 2 + 1);

          // Crisp shortened objective answer text wrapped right inside the gate!
          if (gw >= 54) {
            const shortAns = shortenOption(q.alternativas[l], gw < 120 ? 18 : 28);
            const fontSize = Math.max(11, Math.min(16, Math.round(14.5 * p.scale)));
            ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
            ctx.fillStyle = isSelected ? '#ffffff' : '#f4e9d0';
            const lines = wrapTextLines(ctx, shortAns, gw - 12, 3);
            const lineH = fontSize * 1.24;
            const totalH = lines.length * lineH;
            const startY = gy + badgeSize * 0.45 + (gh - badgeSize * 0.45) / 2 - totalH / 2 + lineH / 2;
            lines.forEach((line, idx) => {
              ctx.fillText(line, gx + gw / 2, startY + idx * lineH);
            });
          }
          ctx.restore();
        }
      }

      // Draw Player Sports Car
      const carP = projectLaneX(st.carX, 0.89, W, st.roadCurve);
      const cx = carP.x;
      const cy = carP.y - st.jumpZ;
      const tilt = (st.lane - st.carX) * 0.25;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(carP.x, carP.y + 8, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // Nitro flames when boosted
      if (st.boostTimer > 0) {
        ctx.fillStyle = '#00e5ff';
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(-22, 18);
        ctx.lineTo(-14, 42 + Math.random() * 14);
        ctx.lineTo(-6, 18);
        ctx.moveTo(6, 18);
        ctx.lineTo(14, 42 + Math.random() * 14);
        ctx.lineTo(22, 18);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Wheels
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(-44, -8, 12, 26);
      ctx.fillRect(32, -8, 12, 26);

      // Car body
      ctx.fillStyle = sky.accent;
      ctx.strokeStyle = '#070514';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-36, 16);
      ctx.lineTo(-30, -14);
      ctx.lineTo(-16, -28);
      ctx.lineTo(16, -28);
      ctx.lineTo(30, -14);
      ctx.lineTo(36, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rear spoiler
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-38, -22, 76, 8);

      // Taillights
      ctx.fillStyle = '#ff2e97';
      ctx.shadowColor = '#ff2e97';
      ctx.shadowBlur = 12;
      ctx.fillRect(-30, 4, 16, 7);
      ctx.fillRect(14, 4, 16, 7);
      ctx.shadowBlur = 0;

      // Windshield
      ctx.fillStyle = '#070514';
      ctx.beginPath();
      ctx.moveTo(-22, -14);
      ctx.lineTo(-13, -24);
      ctx.lineTo(13, -24);
      ctx.lineTo(22, -14);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Speed lines during turbo
      if (st.boostTimer > 0) {
        ctx.strokeStyle = 'rgba(0,229,255,0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const lx = (Math.random() < 0.5 ? Math.random() * 0.18 : 0.82 + Math.random() * 0.18) * W;
          const ly = horizonY + Math.random() * (H - horizonY);
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + 44);
          ctx.stroke();
        }
      }

      // Particles
      for (const pt of st.particles) {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // ---- IN-WORLD CANVAS HUD & HIGHWAY QUESTION GANTRY ----
      // Subtle top-left arcade metrics embedded straight into the sky
      ctx.save();
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#ffb000';
      ctx.fillText(`PTS ${String(st.score).padStart(5, '0')}`, 14, 20);
      ctx.fillStyle = '#b6ff3c';
      ctx.fillText(`x${comboMultiplier(st.combo)}`, 14, 38);
      ctx.fillStyle = '#00e5ff';
      ctx.fillText(`${Math.round(st.speed)} KM/H`, 62, 38);

      // Progress & lives right beside top-right safe zone
      const safeRight = Math.max(260, W - 150);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#00e5ff';
      ctx.fillText(endless ? `PORTAL ${st.qIdx + 1}` : `${st.qIdx + 1}/${totalQ}`, safeRight, 20);
      ctx.fillStyle = '#ff2e97';
      ctx.fillText('♥'.repeat(Math.max(0, st.lives)), safeRight, 38);
      ctx.shadowBlur = 0;

      // Highway Question Overhead Signboard (drawn directly into the sky with support beams)
      if (q) {
        const signW = Math.min(W - 36, 820);
        const signX = (W - signW) / 2;
        const signY = 50;
        ctx.font = 'bold 16px system-ui, sans-serif';
        const qLines = wrapTextLines(ctx, q.enunciado, signW - 36, 2);
        const signH = Math.max(44, qLines.length * 22 + 18);

        // Support trusses down to horizon
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(signX + 24, signY + signH);
        ctx.lineTo(signX + 24, horizonY);
        ctx.moveTo(signX + signW - 24, signY + signH);
        ctx.lineTo(signX + signW - 24, horizonY);
        ctx.stroke();

        // Sign plate
        ctx.fillStyle = 'rgba(7,5,20,0.86)';
        ctx.strokeStyle = sky.accent;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = sky.accent;
        ctx.shadowBlur = 12;
        ctx.fillRect(signX, signY, signW, signH);
        ctx.strokeRect(signX, signY, signW, signH);
        ctx.shadowBlur = 0;

        // Question text inside sign
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const startY = signY + signH / 2 - ((qLines.length - 1) * 22) / 2;
        qLines.forEach((line, idx) => {
          ctx.fillText(line, W / 2, startY + idx * 22);
        });

        // Countdown bar directly beneath the overhead signboard
        const barY = signY + signH + 6;
        const barH = 7;
        const isReading = st.gatePhase === 'reading';
        const secsLeft = isReading
          ? Math.max(0, Math.ceil(st.readTimer))
          : Math.max(0, Math.ceil(((0.88 - st.gateZ) / (0.88 - 0.05)) * gateDuration));
        const pct = isReading
          ? Math.max(0, Math.min(1, st.readTimer / readDuration))
          : Math.max(0, Math.min(1, (0.88 - st.gateZ) / (0.88 - 0.05)));
        const barColor = isReading ? '#ffb000' : pct < 0.28 ? '#ff2e97' : '#00e5ff';

        ctx.fillStyle = 'rgba(7,5,20,0.85)';
        ctx.fillRect(signX, barY, signW, barH);
        ctx.fillStyle = barColor;
        ctx.fillRect(signX, barY, signW * pct, barH);

        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.fillStyle = barColor;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.95)';
        ctx.shadowBlur = 4;
        ctx.fillText(
          isReading
            ? `LEIA A PERGUNTA · BARREIRAS EM ${secsLeft}s`
            : `ESCOLHA A RESPOSTA · ${secsLeft}s`,
          W / 2,
          barY + 20
        );
        ctx.shadowBlur = 0;
      }

      // In-world feedback toast
      if (st.feedbackTimer > 0 && st.feedbackText) {
        const fbColor = st.feedbackOk ? '#b6ff3c' : '#ff2e97';
        ctx.font = 'bold 16px "Press Start 2P", monospace';
        const fw = Math.min(W - 40, ctx.measureText(st.feedbackText).width + 40);
        const fx = (W - fw) / 2;
        const fy = H * 0.44;
        ctx.fillStyle = 'rgba(7,5,20,0.9)';
        ctx.strokeStyle = fbColor;
        ctx.lineWidth = 3;
        ctx.fillRect(fx, fy - 24, fw, 48);
        ctx.strokeRect(fx, fy - 24, fw, 48);
        ctx.fillStyle = fbColor;
        ctx.textAlign = 'center';
        ctx.fillText(st.feedbackText, W / 2, fy + 1);
      }
      ctx.restore();

      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [cfg.speedMult, endless, finishGame, gateDuration, pool, readDuration, sky, totalQ]);

  return (
    <div ref={wrapRef} className="w-full h-full relative bg-[#070514] overflow-hidden font-arcade">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointer}
        className="block w-full h-full touch-none cursor-pointer"
      />
      <div className="crt-arcade-overlay" />

      {/* Corner Steering Buttons for Touch / Quick Control */}
      <div className="fixed bottom-3 left-3 z-20 flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            shiftLane(-1);
          }}
          aria-label="Mover para faixa à esquerda"
          className="w-14 h-14 rounded-2xl bg-black/55 border-2 border-[#00e5ff]/70 text-[#00e5ff] active:bg-[#00e5ff] active:text-[#070514] flex items-center justify-center backdrop-blur-xs"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
      </div>
      <div className="fixed bottom-3 right-3 z-20 flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            shiftLane(1);
          }}
          aria-label="Mover para faixa à direita"
          className="w-14 h-14 rounded-2xl bg-black/55 border-2 border-[#00e5ff]/70 text-[#00e5ff] active:bg-[#00e5ff] active:text-[#070514] flex items-center justify-center backdrop-blur-xs"
        >
          <ChevronRight className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
};
