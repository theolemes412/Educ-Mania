import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

// Larger 21x17 classic arcade maze with side warp tunnel (row 8) and 4 ghosts
// 1 = wall, 0 = dot, 2 = power orb (?), 3 = empty/house, 4 = ghost gate
const BASE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,2,1],
  [1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
  [1,1,1,1,1,0,1,1,1,3,1,3,1,1,1,0,1,1,1,1,1],
  [1,1,1,1,1,0,1,3,3,3,4,3,3,3,1,0,1,1,1,1,1],
  [3,3,3,3,3,0,3,3,1,3,3,3,1,3,3,0,3,3,3,3,3],
  [1,1,1,1,1,0,1,3,1,1,1,1,1,3,1,0,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1],
  [1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1],
  [1,1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1,1],
  [1,2,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,2,1],
  [1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const ROWS = BASE_MAP.length;
const COLS = BASE_MAP[0].length;
const GHOST_COLORS = ['#ff2e97', '#00e5ff', '#ffb000', '#fb7185'];

interface Ghost {
  x: number;
  y: number;
  tx: number;
  ty: number;
  dx: number;
  dy: number;
  color: string;
  homeX: number;
  homeY: number;
}

function makeGhosts(): Ghost[] {
  return [
    { x: 9, y: 8, tx: 9, ty: 8, dx: 0, dy: -1, color: GHOST_COLORS[0], homeX: 9, homeY: 8 },
    { x: 10, y: 8, tx: 10, ty: 8, dx: 0, dy: -1, color: GHOST_COLORS[1], homeX: 10, homeY: 8 },
    { x: 11, y: 8, tx: 11, ty: 8, dx: 0, dy: -1, color: GHOST_COLORS[2], homeX: 11, homeY: 8 },
    { x: 10, y: 6, tx: 10, ty: 6, dx: 1, dy: 0, color: GHOST_COLORS[3], homeX: 10, homeY: 8 },
  ];
}

export const PacManiaGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  onFinish,
  endless = false,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pool = useMemo(() => questions.slice(0, 10), [questions]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [level, setLevel] = useState(1);
  const [orbsLeft, setOrbsLeft] = useState(4);
  const [activeQIdx, setActiveQIdx] = useState<number | null>(null);
  const [frightenedSec, setFrightenedSec] = useState(0);

  const stRef = useRef({
    grid: BASE_MAP.map((r) => [...r]),
    // Smooth float position & target tile
    px: 10,
    py: 10,
    tx: 10,
    ty: 10,
    pdx: 1,
    pdy: 0,
    wantDx: 0,
    wantDy: 0,
    mouth: 0,
    frightened: 0,
    level: 1,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: cfg.lives,
    correct: 0,
    wrong: 0,
    qCursor: 0,
    orbsLeft: 4,
    paused: false,
    records: [] as AnsweredRecord[],
    ghosts: makeGhosts(),
    fruitActive: false,
    fruitTimer: 8,
  });

  useEffect(() => {
    sound.playPacStart();
  }, []);

  const resetRoundPositions = () => {
    const st = stRef.current;
    st.px = 10; st.py = 10; st.tx = 10; st.ty = 10;
    st.pdx = 1; st.pdy = 0; st.wantDx = 0; st.wantDy = 0;
    st.ghosts = makeGhosts();
  };

  const resetBoardForNextLevel = useCallback(() => {
    const st = stRef.current;
    st.grid = BASE_MAP.map((r) => [...r]);
    st.orbsLeft = 4;
    st.level += 1;
    st.frightened = 0;
    setLevel(st.level);
    setOrbsLeft(4);
    setFrightenedSec(0);
    resetRoundPositions();
    sound.playPacStart();
  }, []);

  const finishGame = useCallback(
    (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const st = stRef.current;
      const total = st.correct + st.wrong;
      const acc = total > 0 ? st.correct / total : completed ? 1 : 0;
      onFinish({
        completed,
        score: Math.round(st.score * cfg.scoreMult),
        correctCount: st.correct,
        wrongCount: st.wrong,
        maxCombo: st.maxCombo,
        timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        stars: computeStars(acc, completed),
        records: st.records,
        bonusLabel: `Nível ${st.level} · Orbes resolvidos: ${st.correct}`,
      });
    },
    [cfg.scoreMult, onFinish]
  );

  const setDir = useCallback((dx: number, dy: number) => {
    stRef.current.wantDx = dx;
    stRef.current.wantDy = dy;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stRef.current.paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setDir(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setDir(1, 0); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setDir(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setDir(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDir]);

  const handleResolveQ = (correct: boolean, rec: AnsweredRecord) => {
    const st = stRef.current;
    st.records.push(rec);
    st.qCursor += 1;
    st.paused = false;
    setActiveQIdx(null);

    if (correct) {
      st.correct += 1;
      st.combo += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.score += 200 * comboMultiplier(st.combo);
      st.frightened = 9;
      setFrightenedSec(9);
      sound.playPacPower();
    } else {
      st.wrong += 1;
      st.combo = 0;
      st.lives -= 1;
      sound.playPacDeath();
    }
    setScore(st.score);
    setCombo(st.combo);
    setLives(st.lives);

    if (st.lives <= 0) {
      finishGame(false);
    } else if (st.orbsLeft <= 0) {
      if (endless) {
        st.score += 300;
        setScore(st.score);
        resetBoardForNextLevel();
      } else {
        finishGame(true);
      }
    }
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const CELL = 36;
    cv.width = COLS * CELL;
    cv.height = ROWS * CELL;

    const canWalkPlayer = (x: number, y: number) => {
      if (y === 8 && (x < 0 || x >= COLS)) return true; // Side tunnel warp!
      if (y < 0 || y >= ROWS || x < 0 || x >= COLS) return false;
      const v = stRef.current.grid[y][x];
      return v !== 1 && v !== 4;
    };

    const canWalkGhost = (x: number, y: number) => {
      if (y === 8 && (x < 0 || x >= COLS)) return true;
      if (y < 0 || y >= ROWS || x < 0 || x >= COLS) return false;
      return stRef.current.grid[y][x] !== 1;
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stRef.current;

      if (!st.paused && !finishedRef.current) {
        st.mouth += dt * 13;
        if (st.frightened > 0) {
          st.frightened = Math.max(0, st.frightened - dt);
          const ceilF = Math.ceil(st.frightened);
          if (ceilF !== frightenedSec) setFrightenedSec(ceilF);
        }

        // Bonus fruit spawn on center tile (10,10)
        st.fruitTimer -= dt;
        if (st.fruitTimer <= 0 && !st.fruitActive) {
          st.fruitActive = true;
          st.fruitTimer = 14;
        }

        // Smooth Player Movement (tiles/sec scaled gently with difficulty & level)
        const pSpeed = (5.4 + (st.level - 1) * 0.35) * (difficulty === 'dificil' ? 1.12 : difficulty === 'facil' ? 0.92 : 1.0);
        const pdx = st.tx - st.px;
        const pdy = st.ty - st.py;
        const pDist = Math.hypot(pdx, pdy);

        // Instant reverse mid-tile feels super snappy like classic Pac-Man
        if (st.wantDx === -st.pdx && st.wantDy === -st.pdy && (st.wantDx !== 0 || st.wantDy !== 0)) {
          const prevX = st.tx - st.pdx;
          const prevY = st.ty - st.pdy;
          st.pdx = st.wantDx;
          st.pdy = st.wantDy;
          st.tx = prevX;
          st.ty = prevY;
        } else if (pDist <= pSpeed * dt) {
          st.px = st.tx;
          st.py = st.ty;
          // Tunnel wrap
          if (st.px < 0) { st.px = COLS - 1; st.tx = COLS - 1; }
          if (st.px >= COLS) { st.px = 0; st.tx = 0; }

          // Collect pellet / orb / fruit
          const cx = Math.round(st.px);
          const cy = Math.round(st.py);
          if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
            const cell = st.grid[cy][cx];
            if (cell === 0) {
              st.grid[cy][cx] = 3;
              st.score += 15;
              setScore(st.score);
              sound.playWaka();
            } else if (cell === 2) {
              st.grid[cy][cx] = 3;
              st.orbsLeft -= 1;
              setOrbsLeft(st.orbsLeft);
              st.paused = true;
              setActiveQIdx(st.qCursor % pool.length);
              sound.playPacPower();
            }
            if (st.fruitActive && cx === 10 && cy === 10) {
              st.fruitActive = false;
              st.score += 250;
              setScore(st.score);
              sound.playCoin();
            }
          }

          // Choose next tile (buffered turn takes priority!)
          if ((st.wantDx !== 0 || st.wantDy !== 0) && canWalkPlayer(cx + st.wantDx, cy + st.wantDy)) {
            st.pdx = st.wantDx;
            st.pdy = st.wantDy;
          }
          if (canWalkPlayer(cx + st.pdx, cy + st.pdy)) {
            st.tx = cx + st.pdx;
            st.ty = cy + st.pdy;
          }
        } else {
          st.px += (pdx / pDist) * pSpeed * dt;
          st.py += (pdy / pDist) * pSpeed * dt;
        }

        // Smooth Ghost Movement
        const gSpeed = (st.frightened > 0 ? 3.2 : 4.2 + (st.level - 1) * 0.3) * (difficulty === 'dificil' ? 1.12 : difficulty === 'facil' ? 0.88 : 1.0);
        for (const g of st.ghosts) {
          const gdx = g.tx - g.x;
          const gdy = g.ty - g.y;
          const gDist = Math.hypot(gdx, gdy);
          if (gDist <= gSpeed * dt) {
            g.x = g.tx;
            g.y = g.ty;
            if (g.x < 0) { g.x = COLS - 1; g.tx = COLS - 1; }
            if (g.x >= COLS) { g.x = 0; g.tx = 0; }

            const gx = Math.round(g.x);
            const gy = Math.round(g.y);
            const dirs = [
              { dx: 1, dy: 0 },
              { dx: -1, dy: 0 },
              { dx: 0, dy: 1 },
              { dx: 0, dy: -1 },
            ].filter((d) => canWalkGhost(gx + d.dx, gy + d.dy));
            const forward = dirs.filter((d) => !(d.dx === -g.dx && d.dy === -g.dy));
            const opts = forward.length > 0 ? forward : dirs;
            if (opts.length > 0) {
              opts.sort((a, b) => {
                const da = Math.hypot(gx + a.dx - st.px, gy + a.dy - st.py);
                const db = Math.hypot(gx + b.dx - st.px, gy + b.dy - st.py);
                return st.frightened > 0 ? db - da : da - db;
              });
              const pick = Math.random() < 0.72 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
              g.dx = pick.dx;
              g.dy = pick.dy;
              g.tx = gx + g.dx;
              g.ty = gy + g.dy;
            }
          } else {
            g.x += (gdx / gDist) * gSpeed * dt;
            g.y += (gdy / gDist) * gSpeed * dt;
          }

          // Collisions
          if (Math.hypot(g.x - st.px, g.y - st.py) < 0.62) {
            if (st.frightened > 0) {
              g.x = g.homeX; g.y = g.homeY; g.tx = g.homeX; g.ty = g.homeY;
              st.score += 200;
              setScore(st.score);
              sound.playPacEatGhost();
            } else {
              st.lives -= 1;
              st.combo = 0;
              setLives(st.lives);
              setCombo(0);
              sound.playPacDeath();
              if (st.lives <= 0) {
                finishGame(false);
                return;
              }
              resetRoundPositions();
              break;
            }
          }
        }
      }

      // ---- RENDER ----
      ctx.fillStyle = '#020412';
      ctx.fillRect(0, 0, cv.width, cv.height);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = st.grid[r][c];
          const x = c * CELL;
          const y = r * CELL;
          if (v === 1) {
            ctx.fillStyle = '#0b1852';
            ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
          } else if (v === 4) {
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(x, y + CELL / 2 - 3, CELL, 6);
          } else if (v === 0) {
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(x + CELL / 2, y + CELL / 2, 3.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (v === 2) {
            const pulse = 1 + Math.sin(now * 0.009) * 0.16;
            ctx.save();
            ctx.fillStyle = '#ffb000';
            ctx.shadowColor = '#ffb000';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(x + CELL / 2, y + CELL / 2, 10 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#070514';
            ctx.font = 'bold 11px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', x + CELL / 2 + 1, y + CELL / 2 + 1);
            ctx.restore();
          }
        }
      }

      // Bonus Cherry
      if (st.fruitActive) {
        const fx = 10 * CELL + CELL / 2;
        const fy = 10 * CELL + CELL / 2;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(fx - 5, fy + 4, 6, 0, Math.PI * 2); ctx.arc(fx + 5, fy + 4, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx - 5, fy - 2); ctx.lineTo(fx, fy - 10); ctx.lineTo(fx + 5, fy - 2); ctx.stroke();
      }

      // Ghosts
      for (const g of st.ghosts) {
        const gx = g.x * CELL + CELL / 2;
        const gy = g.y * CELL + CELL / 2;
        const flashWhite = st.frightened > 0 && st.frightened < 2.2 && Math.floor(now / 150) % 2 === 0;
        ctx.save();
        ctx.fillStyle = st.frightened > 0 ? (flashWhite ? '#f8fafc' : '#2563eb') : g.color;
        ctx.beginPath();
        ctx.arc(gx, gy - 2, 13, Math.PI, 0);
        ctx.lineTo(gx + 13, gy + 12);
        ctx.lineTo(gx + 7, gy + 8);
        ctx.lineTo(gx, gy + 12);
        ctx.lineTo(gx - 7, gy + 8);
        ctx.lineTo(gx - 13, gy + 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(gx - 4.5, gy - 2, 3.5, 0, Math.PI * 2); ctx.arc(gx + 4.5, gy - 2, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = st.frightened > 0 ? '#ffb000' : '#0f172a';
        ctx.beginPath(); ctx.arc(gx - 4.5 + g.dx * 1.4, gy - 2 + g.dy * 1.4, 1.8, 0, Math.PI * 2); ctx.arc(gx + 4.5 + g.dx * 1.4, gy - 2 + g.dy * 1.4, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Smooth Pac-Man
      const px = st.px * CELL + CELL / 2;
      const py = st.py * CELL + CELL / 2;
      const open = Math.abs(Math.sin(st.mouth)) * 0.65;
      const ang = Math.atan2(st.pdy, st.pdx);
      ctx.save();
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 14, ang + open, ang + Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [difficulty, finishGame, frightenedSec, pool.length]);

  const activeQ = activeQIdx !== null ? pool[activeQIdx] : null;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#020412] relative overflow-hidden font-arcade">
      <div className="crt-arcade-overlay" />

      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#b6ff3c]">x{comboMultiplier(combo)}</span>
          <span className="text-[#00e5ff]">NV {level} · ORBES {4 - orbsLeft}/4</span>
          {frightenedSec > 0 && <span className="text-[#38bdf8]">PODER {frightenedSec}s</span>}
        </div>
        <div className="text-[#ff2e97] tracking-widest">
          {'♥'.repeat(Math.max(0, lives))}
        </div>
      </div>

      <div className="w-full h-full flex items-center justify-center p-2 pt-11 pb-2">
        <canvas
          ref={canvasRef}
          className="max-w-full max-h-full w-auto h-auto rounded-lg shadow-[0_0_50px_rgba(59,130,246,0.3)]"
        />
      </div>

      <div className="fixed bottom-4 left-4 z-20 grid grid-cols-3 gap-1.5 sm:hidden opacity-85">
        <div />
        <button type="button" onPointerDown={(e) => { e.preventDefault(); setDir(0, -1); }} className="w-12 h-12 rounded-xl bg-black/60 border border-blue-400/70 text-blue-300 flex items-center justify-center">
          <ChevronUp className="w-6 h-6" />
        </button>
        <div />
        <button type="button" onPointerDown={(e) => { e.preventDefault(); setDir(-1, 0); }} className="w-12 h-12 rounded-xl bg-black/60 border border-blue-400/70 text-blue-300 flex items-center justify-center">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button type="button" onPointerDown={(e) => { e.preventDefault(); setDir(0, 1); }} className="w-12 h-12 rounded-xl bg-black/60 border border-blue-400/70 text-blue-300 flex items-center justify-center">
          <ChevronDown className="w-6 h-6" />
        </button>
        <button type="button" onPointerDown={(e) => { e.preventDefault(); setDir(1, 0); }} className="w-12 h-12 rounded-xl bg-black/60 border border-blue-400/70 text-blue-300 flex items-center justify-center">
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {activeQ && (
        <QuestionModalOverlay
          question={activeQ}
          difficulty={difficulty}
          title="Orbe de Poder!"
          subtitle={`Acerte para enfraquecer os fantasmas de ${area.name}!`}
          accentColor="#ffb000"
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
