import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  comboMultiplier,
  computeStars,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { ArrowDown, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';

const COLS = 10;
const ROWS = 20;
const COLORS = [
  '',
  '#00e5ff', // I
  '#ffb000', // O
  '#a855f7', // T
  '#22c55e', // S
  '#ef4444', // Z
  '#3b82f6', // J
  '#f97316', // L
];

const SHAPES: number[][][] = [
  [],
  [[1, 1, 1, 1]],
  [
    [2, 2],
    [2, 2],
  ],
  [
    [0, 3, 0],
    [3, 3, 3],
  ],
  [
    [0, 4, 4],
    [4, 4, 0],
  ],
  [
    [5, 5, 0],
    [0, 5, 5],
  ],
  [
    [6, 0, 0],
    [6, 6, 6],
  ],
  [
    [0, 0, 7],
    [7, 7, 7],
  ],
];

function rotateMatrix(mat: number[][]): number[][] {
  const rows = mat.length;
  const cols = mat[0].length;
  const res: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      res[c][rows - 1 - r] = mat[r][c];
    }
  }
  return res;
}

function drawBevelBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(x, y, size, 3);
  ctx.fillRect(x, y, 3, size);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(x, y + size - 3, size, 3);
  ctx.fillRect(x + size - 3, y, 3, size);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

export const TetrisQuizGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const pool = useMemo(() => questions.slice(0, 8), [questions]);
  const targetLines = difficulty === 'facil' ? 5 : difficulty === 'medio' ? 7 : 9;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [activeQIdx, setActiveQIdx] = useState<number | null>(null);
  const [nextShapeId, setNextShapeId] = useState(() => 1 + Math.floor(Math.random() * 7));

  const randShapeId = () => 1 + Math.floor(Math.random() * 7);

  const stRef = useRef({
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(0)) as number[][],
    curShape: SHAPES[randShapeId()],
    curX: 3,
    curY: 0,
    nextId: nextShapeId,
    dropAcc: 0,
    piecesPlaced: 0,
    score: 0,
    lines: 0,
    combo: 0,
    maxCombo: 0,
    lives: cfg.lives,
    correct: 0,
    wrong: 0,
    qCursor: 0,
    paused: false,
    records: [] as AnsweredRecord[],
  });

  // Draw next-piece mini-canvas
  useEffect(() => {
    const cv = nextCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const mat = SHAPES[nextShapeId];
    const sz = 20;
    const ox = (cv.width - mat[0].length * sz) / 2;
    const oy = (cv.height - mat.length * sz) / 2;
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (mat[r][c]) {
          drawBevelBlock(ctx, ox + c * sz, oy + r * sz, sz, COLORS[mat[r][c]]);
        }
      }
    }
  }, [nextShapeId]);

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
        bonusLabel: `Linhas: ${st.lines}/${targetLines} · Desafios certos: ${st.correct}`,
      });
    },
    [cfg.scoreMult, onFinish, targetLines]
  );

  const collides = (shape: number[][], nx: number, ny: number, board: number[][]) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const bx = nx + c;
        const by = ny + r;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  };

  const triggerChallenge = useCallback(() => {
    const st = stRef.current;
    st.paused = true;
    setActiveQIdx(st.qCursor % pool.length);
    sound.playPowerup();
  }, [pool.length]);

  const lockPiece = useCallback(() => {
    const st = stRef.current;
    for (let r = 0; r < st.curShape.length; r++) {
      for (let c = 0; c < st.curShape[r].length; c++) {
        if (st.curShape[r][c]) {
          const by = st.curY + r;
          const bx = st.curX + c;
          if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
            st.board[by][bx] = st.curShape[r][c];
          }
        }
      }
    }

    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (st.board[r].every((v) => v > 0)) {
        st.board.splice(r, 1);
        st.board.unshift(Array(COLS).fill(0));
        cleared += 1;
        r++;
      }
    }

    st.piecesPlaced += 1;
    if (cleared > 0) {
      st.lines += cleared;
      st.score += cleared * 200;
      setLines(st.lines);
      setScore(st.score);
      sound.playExplosion();
      if (!endless && st.lines >= targetLines) {
        finishGame(true);
        return;
      }
      triggerChallenge();
    } else if (st.piecesPlaced % 3 === 0) {
      // Checkpoint quiz keeps education active every few drops
      triggerChallenge();
    }

    const nextShape = SHAPES[st.nextId];
    const following = randShapeId();
    st.curShape = nextShape;
    st.nextId = following;
    st.curX = Math.floor((COLS - nextShape[0].length) / 2);
    st.curY = 0;
    setNextShapeId(following);

    if (collides(st.curShape, st.curX, st.curY, st.board)) {
      finishGame(false);
    }
  }, [endless, finishGame, targetLines, triggerChallenge]);

  const moveX = useCallback((dx: number) => {
    const st = stRef.current;
    if (st.paused) return;
    if (!collides(st.curShape, st.curX + dx, st.curY, st.board)) {
      st.curX += dx;
      sound.playKeyTick();
    }
  }, []);

  const rotate = useCallback(() => {
    const st = stRef.current;
    if (st.paused) return;
    const rot = rotateMatrix(st.curShape);
    if (!collides(rot, st.curX, st.curY, st.board)) {
      st.curShape = rot;
      sound.playKeyTick();
    } else if (!collides(rot, st.curX - 1, st.curY, st.board)) {
      st.curX -= 1;
      st.curShape = rot;
    } else if (!collides(rot, st.curX + 1, st.curY, st.board)) {
      st.curX += 1;
      st.curShape = rot;
    }
  }, []);

  const hardDrop = useCallback(() => {
    const st = stRef.current;
    if (st.paused) return;
    while (!collides(st.curShape, st.curX, st.curY + 1, st.board)) {
      st.curY += 1;
      st.score += 3;
    }
    setScore(st.score);
    sound.playClick();
    lockPiece();
  }, [lockPiece]);

  const softDrop = useCallback(() => {
    const st = stRef.current;
    if (st.paused) return;
    if (!collides(st.curShape, st.curX, st.curY + 1, st.board)) {
      st.curY += 1;
    } else {
      lockPiece();
    }
  }, [lockPiece]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stRef.current.paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveX(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveX(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        rotate();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        softDrop();
      } else if (e.key === ' ') {
        e.preventDefault();
        hardDrop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hardDrop, moveX, rotate, softDrop]);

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
      st.score += 180 * comboMultiplier(st.combo);
      // Reward: clear bottom row cleanly!
      if (st.board[ROWS - 1].some((v) => v > 0)) {
        st.board.pop();
        st.board.unshift(Array(COLS).fill(0));
        st.lines += 1;
        setLines(st.lines);
      }
      sound.playCorrect();
    } else {
      st.wrong += 1;
      st.combo = 0;
      st.lives -= 1;
      // Penalty: add garbage row with 1 gap
      const gap = Math.floor(Math.random() * COLS);
      st.board.shift();
      st.board.push(Array.from({ length: COLS }, (_, c) => (c === gap ? 0 : 5)));
      sound.playWrong();
    }
    setScore(st.score);
    setCombo(st.combo);
    setLives(st.lives);

    if (st.lives <= 0) finishGame(false);
    else if (!endless && st.lines >= targetLines) finishGame(true);
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const CELL = 28;
    const FRAME = 16;
    cv.width = COLS * CELL + FRAME * 2;
    cv.height = ROWS * CELL + FRAME * 2;

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stRef.current;

      if (!st.paused && !finishedRef.current) {
        st.dropAcc += dt;
        const speed = Math.max(0.24, 0.72 / cfg.speedMult - st.lines * 0.05);
        if (st.dropAcc >= speed) {
          st.dropAcc = 0;
          if (!collides(st.curShape, st.curX, st.curY + 1, st.board)) {
            st.curY += 1;
          } else {
            lockPiece();
          }
        }
      }

      // Draw beveled gray stone border (matches classic screenshot!)
      ctx.fillStyle = '#52525b';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const colsBorder = Math.ceil(cv.width / 16);
      const rowsBorder = Math.ceil(cv.height / 16);
      for (let r = 0; r < rowsBorder; r++) {
        for (let c = 0; c < colsBorder; c++) {
          if (r === 0 || r === rowsBorder - 1 || c === 0 || c === colsBorder - 1) {
            drawBevelBlock(ctx, c * 16, r * 16, 16, '#71717a');
          }
        }
      }

      // Pure black well
      ctx.fillStyle = '#000000';
      ctx.fillRect(FRAME, FRAME, COLS * CELL, ROWS * CELL);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(FRAME + c * CELL, FRAME);
        ctx.lineTo(FRAME + c * CELL, FRAME + ROWS * CELL);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(FRAME, FRAME + r * CELL);
        ctx.lineTo(FRAME + COLS * CELL, FRAME + r * CELL);
        ctx.stroke();
      }

      // Settled blocks
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const val = st.board[r][c];
          if (val) {
            drawBevelBlock(ctx, FRAME + c * CELL, FRAME + r * CELL, CELL, COLORS[val]);
          }
        }
      }

      // Ghost drop preview
      let ghostY = st.curY;
      while (!collides(st.curShape, st.curX, ghostY + 1, st.board)) ghostY++;
      ctx.globalAlpha = 0.22;
      for (let r = 0; r < st.curShape.length; r++) {
        for (let c = 0; c < st.curShape[r].length; c++) {
          const val = st.curShape[r][c];
          if (val) {
            drawBevelBlock(ctx, FRAME + (st.curX + c) * CELL, FRAME + (ghostY + r) * CELL, CELL, COLORS[val]);
          }
        }
      }
      ctx.globalAlpha = 1;

      // Active piece
      for (let r = 0; r < st.curShape.length; r++) {
        for (let c = 0; c < st.curShape[r].length; c++) {
          const val = st.curShape[r][c];
          if (val) {
            drawBevelBlock(ctx, FRAME + (st.curX + c) * CELL, FRAME + (st.curY + r) * CELL, CELL, COLORS[val]);
          }
        }
      }
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cfg.speedMult, lockPiece]);

  const activeQ = activeQIdx !== null ? pool[activeQIdx] : null;

  return (
    <div className="w-full h-full bg-[#09090d] text-[#f4e9d0] flex items-center justify-center p-2 pt-12 pb-16 sm:pb-4 relative overflow-hidden font-arcade">
      <div className="crt-arcade-overlay" />

      <div className="flex items-stretch justify-center gap-3 sm:gap-5 h-full max-h-[92dvh] relative z-10">
        {/* Left LCD Stats Panel (desktop/tablet) */}
        <div className="hidden sm:flex flex-col gap-3 w-36 pt-2">
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600">
            <p className="text-[9px] text-zinc-400">PONTOS</p>
            <p className="text-sm text-[#ffb000] mt-1">{String(score).padStart(5, '0')}</p>
          </div>
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600">
            <p className="text-[9px] text-zinc-400">LINHAS</p>
            <p className="text-sm text-[#00e5ff] mt-1">
              {endless ? lines : `${lines}/${targetLines}`}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600">
            <p className="text-[9px] text-zinc-400">COMBO</p>
            <p className="text-sm text-[#b6ff3c] mt-1">x{comboMultiplier(combo)}</p>
          </div>
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600">
            <p className="text-[9px] text-zinc-400">VIDAS</p>
            <p className="text-sm text-[#ff2e97] mt-1 tracking-widest">
              {'♥'.repeat(Math.max(0, lives))}
            </p>
          </div>
        </div>

        {/* Full-height Stone-Beveled Tetris Well */}
        <div className="h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="h-full w-auto max-w-[82vw] object-contain shadow-[0_0_40px_rgba(0,229,255,0.18)]"
          />
        </div>

        {/* Right LCD Next Piece Panel */}
        <div className="hidden sm:flex flex-col gap-3 w-36 pt-2">
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600 flex flex-col items-center">
            <p className="text-[9px] text-zinc-400 mb-2">PRÓXIMA</p>
            <canvas ref={nextCanvasRef} width={96} height={80} className="block" />
          </div>
          <div className="p-3 rounded-lg bg-[#11121c] border-2 border-zinc-600 text-[9px] leading-relaxed text-zinc-400">
            <p className="text-[#00e5ff] mb-1">CONTROLES</p>
            <p>← → Mover</p>
            <p>↑ Girar</p>
            <p>↓ Descer</p>
            <p>ESPAÇO Queda</p>
          </div>
        </div>
      </div>

      {/* Compact Mobile Top HUD */}
      <div className="sm:hidden fixed top-2.5 left-3 right-36 z-20 flex items-center gap-3 text-[9px]">
        <span className="text-[#ffb000]">{score}</span>
        <span className="text-[#00e5ff]">
          {endless ? `L:${lines}` : `${lines}/${targetLines}`}
        </span>
        <span className="text-[#ff2e97]">{'♥'.repeat(Math.max(0, lives))}</span>
      </div>

      {/* Translucent Mobile Arcade Touch Controls */}
      <div className="sm:hidden fixed bottom-2 inset-x-3 z-20 grid grid-cols-4 gap-2">
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); moveX(-1); }}
          className="h-12 rounded-xl bg-black/65 border border-zinc-500 text-white flex items-center justify-center"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); rotate(); }}
          className="h-12 rounded-xl bg-black/65 border border-[#00e5ff]/70 text-[#00e5ff] flex items-center justify-center"
        >
          <RotateCw className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); hardDrop(); }}
          className="h-12 rounded-xl bg-black/65 border border-[#ffb000]/70 text-[#ffb000] flex items-center justify-center"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); moveX(1); }}
          className="h-12 rounded-xl bg-black/65 border border-zinc-500 text-white flex items-center justify-center"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {activeQ && (
        <QuestionModalOverlay
          question={activeQ}
          difficulty={difficulty}
          title="Bônus de Blocos!"
          subtitle={`Acerte para eliminar uma linha inteira em ${area.name}!`}
          accentColor="#00e5ff"
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
