import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { Crosshair, Flame, Snowflake, Zap } from 'lucide-react';

interface TowerDef {
  id: 'laser' | 'frost' | 'cannon' | 'pulse';
  name: string;
  cost: number;
  range: number;
  fireRate: number;
  dmg: number;
  color: string;
}

const TOWERS: TowerDef[] = [
  { id: 'laser', name: 'Laser', cost: 60, range: 160, fireRate: 0.42, dmg: 24, color: '#00e5ff' },
  { id: 'frost', name: 'Gelo', cost: 75, range: 150, fireRate: 0.85, dmg: 16, color: '#60a5fa' },
  { id: 'cannon', name: 'Canhão', cost: 95, range: 170, fireRate: 1.10, dmg: 52, color: '#ffb000' },
  { id: 'pulse', name: 'Pulso', cost: 120, range: 145, fireRate: 1.32, dmg: 42, color: '#ff2e97' },
];

type Point = { x: number; y: number };

// Normalized 0..1 roads converging into the right-side Base (0.94, 0.50)
const ROAD_CENTER: Point[] = [
  { x: 0.0, y: 0.50 },
  { x: 0.22, y: 0.50 },
  { x: 0.34, y: 0.36 },
  { x: 0.58, y: 0.36 },
  { x: 0.72, y: 0.50 },
  { x: 0.94, y: 0.50 },
];

const ROAD_NORTH: Point[] = [
  { x: 0.0, y: 0.22 },
  { x: 0.28, y: 0.22 },
  { x: 0.46, y: 0.16 },
  { x: 0.70, y: 0.22 },
  { x: 0.82, y: 0.42 },
  { x: 0.94, y: 0.50 },
];

const ROAD_SOUTH: Point[] = [
  { x: 0.0, y: 0.76 },
  { x: 0.26, y: 0.76 },
  { x: 0.48, y: 0.68 },
  { x: 0.70, y: 0.76 },
  { x: 0.82, y: 0.58 },
  { x: 0.94, y: 0.50 },
];

const SUBLEVEL_MAPS: { name: string; paths: Point[][]; roadColors: string[] }[] = [
  {
    name: 'Subnível 1 · Frente Única',
    paths: [ROAD_CENTER],
    roadColors: ['#00e5ff'],
  },
  {
    name: 'Subnível 2 · Duas Rotas',
    paths: [ROAD_NORTH, ROAD_SOUTH],
    roadColors: ['#00e5ff', '#ffb000'],
  },
  {
    name: 'Subnível 3 · Cerco Total',
    paths: [ROAD_NORTH, ROAD_CENTER, ROAD_SOUTH],
    roadColors: ['#00e5ff', '#b6ff3c', '#ff2e97'],
  },
];

// Strategic turret pads positioned cleanly between the 3 roads
const PAD_SLOTS = [
  { id: 0, x: 0.14, y: 0.36 },
  { id: 1, x: 0.14, y: 0.63 },
  { id: 2, x: 0.36, y: 0.54 },
  { id: 3, x: 0.50, y: 0.25 },
  { id: 4, x: 0.56, y: 0.54 },
  { id: 5, x: 0.68, y: 0.36 },
  { id: 6, x: 0.68, y: 0.63 },
  { id: 7, x: 0.84, y: 0.24 },
  { id: 8, x: 0.84, y: 0.74 },
];

interface PlacedTower {
  slotId: number;
  def: TowerDef;
  level: number;
  cooldown: number;
  angle: number;
  recoil: number;
}

type CreepKind = 'basic' | 'fast' | 'tank';

interface Creep {
  id: number;
  pathIdx: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  color: string;
  kind: CreepKind;
  reward: number;
}

interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  kind: TowerDef['id'];
  life: number;
}

interface Pop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

function drawPolygon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawTowerSprite(
  ctx: CanvasRenderingContext2D,
  tw: PlacedTower,
  sx: number,
  sy: number,
  now: number
) {
  const col = tw.def.color;
  const r = 22 + Math.min(4, tw.level - 1);

  ctx.save();

  // Soft base shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 6, r + 4, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tw.def.id === 'laser') {
    // Hexagonal metallic turret with rotating neon ring & twin precision emitter
    drawPolygon(ctx, sx, sy, r + 2, 6, Math.PI / 6);
    ctx.fillStyle = '#0e172a';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(now * 0.0018);
    ctx.strokeStyle = `${col}99`;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tw.angle);
    const rec = tw.recoil * 4;
    ctx.fillStyle = '#e2f1ff';
    ctx.fillRect(2 - rec, -6, 20, 4);
    ctx.fillRect(2 - rec, 2, 20, 4);
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tw.def.id === 'frost') {
    // Cryogenic octagonal star tower with 6 glowing ice crystals
    drawPolygon(ctx, sx, sy, r + 1, 8, Math.PI / 8);
    ctx.fillStyle = '#0b1e3b';
    ctx.fill();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(now * 0.0012);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = i % 2 === 0 ? '#bfdbfe' : '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(18, 0);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.shadowColor = '#60a5fa';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 7 + Math.sin(now * 0.006) * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tw.def.id === 'cannon') {
    // Heavy armored circular bunker with reinforced dual artillery barrels
    ctx.fillStyle = '#271e10';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Armor rivets
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * (r - 3), sy + Math.sin(a) * (r - 3), 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tw.angle);
    const rec = tw.recoil * 6;
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#ffb000';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10, -11, 22, 22);
    ctx.strokeRect(-10, -11, 22, 22);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(6 - rec, -9, 19, 6);
    ctx.fillRect(6 - rec, 3, 19, 6);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(21 - rec, -9, 4, 6);
    ctx.fillRect(21 - rec, 3, 4, 6);
    ctx.restore();
  } else {
    // Elevated tactical radar/plasma pulse tower with tripod struts & pulsing orb
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * (r + 3), sy + Math.sin(a) * (r + 3));
      ctx.stroke();
    }

    ctx.fillStyle = '#24071d';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    drawPolygon(ctx, sx, sy, r - 3, 5, now * 0.0014);
    ctx.fill();
    ctx.stroke();

    const pulseR = 11 + Math.sin(now * 0.008) * 3;
    ctx.strokeStyle = `${col}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, pulseR + 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ff7ab8';
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Upgrade level pips underneath turret
  const pips = Math.min(4, tw.level);
  const pipGap = 8;
  const startX = sx - ((pips - 1) * pipGap) / 2;
  for (let i = 0; i < pips; i++) {
    ctx.fillStyle = '#ffb000';
    ctx.strokeStyle = '#070514';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(startX + i * pipGap, sy + r + 8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export const TowerDefenseGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pool = useMemo(() => questions.slice(0, Math.max(10, questions.length)), [questions]);
  // Longer progression: 6 waves across 3 escalating road sublevels in normal mode!
  const totalWaves = 6;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const nextIdRef = useRef(1);

  const [gold, setGold] = useState(180);
  const [baseHp, setBaseHp] = useState(cfg.lives * 3);
  const [wave, setWave] = useState(1);
  const [subLevel, setSubLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [selectedTower, setSelectedTower] = useState<TowerDef>(TOWERS[0]);
  const [activeQ, setActiveQ] = useState<{ qIdx: number; action: 'build' | 'upgrade' | 'boost'; slotId?: number } | null>(null);

  const stRef = useRef({
    w: 960,
    h: 600,
    gold: 180,
    baseHp: cfg.lives * 3,
    wave: 1,
    subLevel: 1,
    spawnedInWave: 0,
    waveTarget: 7,
    spawnTimer: 1.0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    qCursor: 0,
    paused: false,
    banner: 'SUBNÍVEL 1 — FRENTE ÚNICA',
    bannerTimer: 2.2,
    towers: [] as PlacedTower[],
    creeps: [] as Creep[],
    beams: [] as Beam[],
    pops: [] as Pop[],
    records: [] as AnsweredRecord[],
    selectedSlot: null as number | null,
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
        bonusLabel: endless
          ? `Arcade Livre · Subnível ${st.subLevel} · Onda ${st.wave}`
          : `Ondas defendidas: ${Math.min(st.wave, totalWaves)}/${totalWaves} · Base: ${Math.max(0, st.baseHp)} HP`,
      });
    },
    [cfg.scoreMult, endless, onFinish, totalWaves]
  );

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv || stRef.current.paused) return;
    const rect = cv.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;

    const slot = PAD_SLOTS.find((p) => Math.hypot(p.x - rx, p.y - ry) < 0.06);
    if (!slot) return;

    const st = stRef.current;
    const existing = st.towers.find((t) => t.slotId === slot.id);
    st.paused = true;
    setActiveQ({
      qIdx: st.qCursor % pool.length,
      action: existing ? 'upgrade' : 'build',
      slotId: slot.id,
    });
    sound.playClick();
  };

  const handleQuickBoost = () => {
    if (stRef.current.paused) return;
    stRef.current.paused = true;
    setActiveQ({ qIdx: stRef.current.qCursor % pool.length, action: 'boost' });
    sound.playClick();
  };

  const handleResolveQ = (correct: boolean, rec: AnsweredRecord) => {
    const st = stRef.current;
    const ctxAction = activeQ;
    st.records.push(rec);
    st.qCursor += 1;
    st.paused = false;
    setActiveQ(null);

    if (correct) {
      st.correct += 1;
      st.combo += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.score += 150 * comboMultiplier(st.combo);
      st.gold += 85;
      sound.playPowerup();

      if (ctxAction?.action === 'build' && ctxAction.slotId !== undefined) {
        st.towers.push({
          slotId: ctxAction.slotId,
          def: selectedTower,
          level: 1,
          cooldown: 0,
          angle: 0,
          recoil: 0,
        });
      } else if (ctxAction?.action === 'upgrade' && ctxAction.slotId !== undefined) {
        const tw = st.towers.find((t) => t.slotId === ctxAction.slotId);
        if (tw) tw.level += 1;
      } else if (ctxAction?.action === 'boost') {
        st.gold += 55;
        st.creeps.forEach((c) => {
          c.hp -= 40;
          c.slowTimer = Math.max(c.slowTimer, 1.5);
        });
      }
    } else {
      st.wrong += 1;
      st.combo = 0;
      st.gold = Math.max(0, st.gold - 25);
      sound.playWrong();
    }

    setGold(st.gold);
    setScore(st.score);
    setCombo(st.combo);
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
      const h = Math.max(260, Math.floor(rect.height));
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stRef.current.w = w;
      stRef.current.h = h;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const posAtProgress = (path: Point[], p: number, w: number, h: number) => {
      const segs = path.length - 1;
      const clamped = Math.max(0, Math.min(1, p));
      const scaled = clamped * segs;
      const i = Math.min(segs - 1, Math.floor(scaled));
      const f = scaled - i;
      const a = path[i];
      const b = path[i + 1];
      return {
        x: (a.x + (b.x - a.x) * f) * w,
        y: (a.y + (b.y - a.y) * f) * h,
      };
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stRef.current;
      const W = st.w;
      const H = st.h;
      const mapIdx = Math.min(SUBLEVEL_MAPS.length - 1, st.subLevel - 1);
      const activeMap = SUBLEVEL_MAPS[mapIdx];

      if (!st.paused && !finishedRef.current) {
        st.bannerTimer = Math.max(0, st.bannerTimer - dt);

        // Spawn creeps distributed across all active roads for the current sublevel
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0 && st.spawnedInWave < st.waveTarget) {
          st.spawnedInWave += 1;
          const pathIdx = st.spawnedInWave % activeMap.paths.length;
          const roll = Math.random();
          const kind: CreepKind =
            st.wave >= 3 && roll > 0.72 ? 'tank' : st.wave >= 2 && roll > 0.42 ? 'fast' : 'basic';
          const baseHpScale = (50 + st.wave * 24) * (difficulty === 'dificil' ? 1.18 : 1);
          const hp = kind === 'tank' ? baseHpScale * 1.9 : kind === 'fast' ? baseHpScale * 0.72 : baseHpScale;
          const speed =
            (kind === 'fast' ? 0.068 : kind === 'tank' ? 0.036 : 0.048) *
            (1 + (st.wave - 1) * 0.055) *
            cfg.speedMult;

          st.creeps.push({
            id: nextIdRef.current++,
            pathIdx,
            progress: 0,
            hp,
            maxHp: hp,
            speed,
            slowTimer: 0,
            kind,
            reward: kind === 'tank' ? 24 : kind === 'fast' ? 16 : 14,
            color: kind === 'tank' ? '#ef4444' : kind === 'fast' ? '#ff2e97' : '#ffb000',
          });
          st.spawnTimer = Math.max(0.58, 1.85 - st.wave * 0.14);
        }

        // Move creeps
        for (let i = st.creeps.length - 1; i >= 0; i--) {
          const c = st.creeps[i];
          const path = activeMap.paths[Math.min(c.pathIdx, activeMap.paths.length - 1)];
          c.slowTimer = Math.max(0, c.slowTimer - dt);
          c.progress += c.speed * (c.slowTimer > 0 ? 0.46 : 1) * dt;

          if (c.hp <= 0) {
            const pt = posAtProgress(path, c.progress, W, H);
            st.score += c.kind === 'tank' ? 65 : 35;
            st.gold += c.reward;
            st.pops.push({ x: pt.x, y: pt.y - 12, text: `+${c.reward}g`, color: '#ffb000', life: 0.7 });
            st.creeps.splice(i, 1);
            setScore(st.score);
            setGold(st.gold);
            sound.playCoin();
            continue;
          }
          if (c.progress >= 1) {
            st.creeps.splice(i, 1);
            const dmgToBase = c.kind === 'tank' ? 2 : 1;
            st.baseHp = Math.max(0, st.baseHp - dmgToBase);
            setBaseHp(st.baseHp);
            sound.playWrong();
            if (st.baseHp <= 0) {
              finishGame(false);
              return;
            }
          }
        }

        // Advance wave & sublevel when clear
        if (st.spawnedInWave >= st.waveTarget && st.creeps.length === 0) {
          if (!endless && st.wave >= totalWaves) {
            st.score += st.baseHp * 50;
            finishGame(true);
            return;
          }
          st.wave += 1;
          const nextSub = Math.floor((st.wave - 1) / 2) + 1;
          if (nextSub > st.subLevel) {
            st.subLevel = nextSub;
            setSubLevel(nextSub);
            const nextMap = SUBLEVEL_MAPS[Math.min(SUBLEVEL_MAPS.length - 1, nextSub - 1)];
            st.banner =
              nextSub <= 3
                ? `${nextMap.name.toUpperCase()} — NOVA ESTRADA!`
                : `SUBNÍVEL ${nextSub} — INVASÃO INTENSA!`;
            st.bannerTimer = 2.6;
            st.gold += 80;
            setGold(st.gold);
          } else {
            st.banner = `ONDA ${st.wave}!`;
            st.bannerTimer = 1.6;
          }
          st.spawnedInWave = 0;
          st.waveTarget = 6 + st.wave * 3;
          st.spawnTimer = 1.4;
          setWave(st.wave);
          sound.playPowerup();
        }

        // Towers fire & aim smoothly
        for (const tw of st.towers) {
          tw.cooldown = Math.max(0, tw.cooldown - dt);
          tw.recoil = Math.max(0, tw.recoil - dt * 5);
          if (tw.cooldown > 0) continue;
          const slot = PAD_SLOTS[tw.slotId];
          const tx = slot.x * W;
          const ty = slot.y * H;
          const range = tw.def.range + (tw.level - 1) * 28;
          const candidates = st.creeps
            .map((c) => {
              const pth = activeMap.paths[Math.min(c.pathIdx, activeMap.paths.length - 1)];
              return { c, pos: posAtProgress(pth, c.progress, W, H) };
            })
            .filter((item) => Math.hypot(item.pos.x - tx, item.pos.y - ty) <= range)
            .sort((a, b) => b.c.progress - a.c.progress);

          const target = candidates[0];
          if (target) {
            tw.angle = Math.atan2(target.pos.y - ty, target.pos.x - tx);
            tw.recoil = 1;
            tw.cooldown = Math.max(0.20, tw.def.fireRate / (1 + (tw.level - 1) * 0.24));
            const dmg = tw.def.dmg * (1 + (tw.level - 1) * 0.55);

            if (tw.def.id === 'pulse') {
              // Pulse hits target + nearby splash enemies!
              for (const item of candidates.slice(0, 3)) {
                item.c.hp -= dmg * 0.85;
                st.beams.push({ x1: tx, y1: ty, x2: item.pos.x, y2: item.pos.y, color: tw.def.color, kind: tw.def.id, life: 0.18 });
              }
            } else {
              target.c.hp -= dmg;
              if (tw.def.id === 'frost') target.c.slowTimer = 2.2;
              st.beams.push({ x1: tx, y1: ty, x2: target.pos.x, y2: target.pos.y, color: tw.def.color, kind: tw.def.id, life: 0.16 });
            }
            st.pops.push({ x: target.pos.x, y: target.pos.y - 14, text: `-${Math.round(dmg)}`, color: tw.def.color, life: 0.45 });
            sound.playLaser();
          }
        }

        // Decay VFX
        for (let i = st.beams.length - 1; i >= 0; i--) {
          st.beams[i].life -= dt;
          if (st.beams[i].life <= 0) st.beams.splice(i, 1);
        }
        for (let i = st.pops.length - 1; i >= 0; i--) {
          st.pops[i].life -= dt;
          st.pops[i].y -= 28 * dt;
          if (st.pops[i].life <= 0) st.pops.splice(i, 1);
        }
      }

      // ---- RENDER ----
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(0, 0, W, H);

      // Subtle tactical grid
      ctx.strokeStyle = 'rgba(0,229,255,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Draw ALL active roads for the current sublevel
      activeMap.paths.forEach((path, pIdx) => {
        const roadColor = activeMap.roadColors[pIdx % activeMap.roadColors.length];
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        path.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * W, p.y * H);
          else ctx.lineTo(p.x * W, p.y * H);
        });
        ctx.strokeStyle = `${roadColor}22`;
        ctx.lineWidth = 52;
        ctx.stroke();
        ctx.strokeStyle = '#18223d';
        ctx.lineWidth = 38;
        ctx.stroke();

        // Animated direction chevrons along each road
        ctx.strokeStyle = `${roadColor}77`;
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -now * 0.04;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });

      // Base core at right edge convergence point
      const bx = 0.94 * W;
      const by = 0.50 * H;
      ctx.save();
      drawPolygon(ctx, bx, by, 30, 8, now * 0.0007);
      ctx.fillStyle = '#083344';
      ctx.fill();
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 22;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f4e9d0';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BASE', bx, by + 1);
      ctx.restore();

      // Build pads & custom placed tower designs
      for (const slot of PAD_SLOTS) {
        const sx = slot.x * W;
        const sy = slot.y * H;
        const tw = st.towers.find((t) => t.slotId === slot.id);
        if (!tw) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,176,0,0.65)';
          ctx.fillStyle = 'rgba(255,176,0,0.10)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(sx, sy, 23, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#ffb000';
          ctx.font = 'bold 16px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', sx, sy + 1);
          ctx.restore();
        } else {
          // Subtle range ring
          ctx.strokeStyle = `${tw.def.color}22`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, tw.def.range + (tw.level - 1) * 28, 0, Math.PI * 2);
          ctx.stroke();

          drawTowerSprite(ctx, tw, sx, sy, now);
        }
      }

      // Beams
      for (const b of st.beams) {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = Math.max(0, b.life / 0.18);
        ctx.lineWidth = b.kind === 'cannon' ? 6 : b.kind === 'pulse' ? 3 : 4;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Creeps (distinct silhouettes per enemy type!)
      for (const c of st.creeps) {
        const path = activeMap.paths[Math.min(c.pathIdx, activeMap.paths.length - 1)];
        const pt = posAtProgress(path, c.progress, W, H);
        ctx.save();
        ctx.fillStyle = c.slowTimer > 0 ? '#60a5fa' : c.color;
        ctx.strokeStyle = '#070514';
        ctx.lineWidth = 2;

        if (c.kind === 'tank') {
          drawPolygon(ctx, pt.x, pt.y, 18, 6, 0);
          ctx.fill();
          ctx.stroke();
        } else if (c.kind === 'fast') {
          drawPolygon(ctx, pt.x, pt.y, 13, 4, 0);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // HP bar
        const bw = c.kind === 'tank' ? 38 : 30;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(pt.x - bw / 2, pt.y - 25, bw, 5);
        ctx.fillStyle = '#b6ff3c';
        ctx.fillRect(pt.x - bw / 2, pt.y - 25, bw * Math.max(0, c.hp / c.maxHp), 5);
        ctx.restore();
      }

      // Floating pops
      for (const p of st.pops) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.7);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      // Sublevel / Wave Banner
      if (st.bannerTimer > 0 && st.banner) {
        ctx.save();
        ctx.font = 'bold 15px "Press Start 2P", monospace';
        const bw = Math.min(W - 36, ctx.measureText(st.banner).width + 44);
        ctx.fillStyle = 'rgba(7,5,20,0.88)';
        ctx.strokeStyle = '#ffb000';
        ctx.lineWidth = 3;
        ctx.fillRect((W - bw) / 2, H * 0.43 - 22, bw, 44);
        ctx.strokeRect((W - bw) / 2, H * 0.43 - 22, bw, 44);
        ctx.fillStyle = '#ffb000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.banner, W / 2, H * 0.43);
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [cfg.speedMult, difficulty, endless, finishGame, totalWaves]);

  const currentQ = activeQ ? pool[activeQ.qIdx] : null;
  const activeRoadCount = SUBLEVEL_MAPS[Math.min(SUBLEVEL_MAPS.length - 1, subLevel - 1)].paths.length;

  return (
    <div ref={wrapRef} className="w-full h-full relative bg-[#090e1c] overflow-hidden font-arcade">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasClick}
        className="block w-full h-full cursor-pointer"
      />

      {/* Minimal Floating Top HUD */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#b6ff3c]">x{comboMultiplier(combo)}</span>
          <span className="text-[#00e5ff]">
            SUB {subLevel} · {activeRoadCount} EST. · {endless ? `ONDA ${wave}` : `ONDA ${wave}/${totalWaves}`}
          </span>
          <span className="text-amber-300">{gold}G</span>
        </div>
        <div className="text-[#ff2e97]">BASE {baseHp} HP</div>
      </div>

      {/* Floating Bottom Tactical Tower Dock */}
      <div className="fixed bottom-3 inset-x-3 z-20 flex flex-wrap items-center justify-center gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#070514]/85 border-2 border-[#00e5ff]/35 backdrop-blur-xs shadow-2xl">
          {TOWERS.map((tw) => {
            const active = selectedTower.id === tw.id;
            const Icon =
              tw.id === 'laser' ? Zap : tw.id === 'frost' ? Snowflake : tw.id === 'cannon' ? Flame : Crosshair;
            return (
              <button
                key={tw.id}
                type="button"
                onClick={() => {
                  setSelectedTower(tw);
                  sound.playClick();
                }}
                style={active ? { borderColor: tw.color, backgroundColor: `${tw.color}26` } : undefined}
                className={`px-2.5 sm:px-3.5 py-2 rounded-xl border-2 text-[9px] sm:text-[10px] flex items-center gap-1.5 cursor-pointer transition-all ${
                  active ? 'text-white' : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: tw.color }} />
                <span>{tw.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleQuickBoost}
            className="px-2.5 sm:px-3.5 py-2 rounded-xl border-2 border-[#b6ff3c]/70 bg-[#b6ff3c]/15 text-[#b6ff3c] hover:bg-[#b6ff3c]/25 text-[9px] sm:text-[10px] cursor-pointer"
          >
            +Energia
          </button>
        </div>
      </div>

      {currentQ && activeQ && (
        <QuestionModalOverlay
          key={`td-q-${activeQ.qIdx}-${activeQ.action}`}
          question={currentQ}
          difficulty={difficulty}
          title={
            activeQ.action === 'build'
              ? `Construir ${selectedTower.name}`
              : activeQ.action === 'upgrade'
                ? 'Melhorar Torre'
                : 'Pulso de Energia Global'
          }
          subtitle={`Acerte a questão de ${area.name} para ativar o reforço!`}
          accentColor={selectedTower.color}
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
