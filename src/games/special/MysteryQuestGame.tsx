import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { DIFFICULTY_CONFIG, computeStars } from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ScrollText, X } from 'lucide-react';

// 14x9 top-down 8-bit RPG map: 0 = grass/floor, 1 = tree/wall, 2 = water, 3 = stone path
const MAP_GRID = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 3, 3, 3, 0, 0, 2, 2, 0, 0, 0, 1],
  [1, 0, 0, 3, 0, 3, 0, 0, 2, 2, 0, 1, 0, 1],
  [1, 3, 3, 3, 0, 3, 3, 3, 3, 3, 3, 3, 0, 1],
  [1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1],
  [1, 3, 0, 1, 1, 0, 0, 3, 3, 3, 0, 3, 0, 1],
  [1, 3, 3, 3, 3, 3, 3, 3, 0, 3, 3, 3, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const ROWS = MAP_GRID.length;
const COLS = MAP_GRID[0].length;

// 8x10 8-bit pixel art sprites!
const HERO_FRAMES: string[][] = [
  [
    '..HHHH..',
    '.HHHHHH.',
    '.SESSES.',
    '.SSSSSS.',
    '..TTTT..',
    '.ATTTTAA',
    '.STTTTS.',
    '..PPPP..',
    '..B..B..',
    '.BB..BB.',
  ],
  [
    '..HHHH..',
    '.HHHHHH.',
    '.SESSES.',
    '.SSSSSS.',
    '..TTTT..',
    'AATTTT.A',
    '.STTTTS.',
    '..PPPP..',
    '.B....B.',
    '.BB..BB.',
  ],
];

const NPC_SPRITE = [
  '..CCCC..',
  '.CCCCCC.',
  '.SFSSFS.',
  '.SSSSSS.',
  '..RRRR..',
  '.RRRRRR.',
  'SRRRRRRS',
  '.RRRRRR.',
  '..BBBB..',
  '.BB..BB.',
];

const PORTAL_SPRITE = [
  '..GGGG..',
  '.GCCCCG.',
  'GCWWWWCG',
  'GCWCCWCG',
  'GCWCCWCG',
  'GCWWWWCG',
  '.GCCCCG.',
  '..GGGG..',
];

const THEME_PALETTES: Record<
  string,
  { grass1: string; grass2: string; path1: string; path2: string; treeTop: string; treeDark: string; water1: string; water2: string }
> = {
  lab: { grass1: '#1e293b', grass2: '#273449', path1: '#475569', path2: '#3b495e', treeTop: '#334155', treeDark: '#0f172a', water1: '#0284c7', water2: '#38bdf8' },
  village: { grass1: '#15803d', grass2: '#166534', path1: '#ca8a04', path2: '#a16207', treeTop: '#22c55e', treeDark: '#14532d', water1: '#2563eb', water2: '#60a5fa' },
  temple: { grass1: '#52525b', grass2: '#3f3f46', path1: '#a8a29e', path2: '#78716c', treeTop: '#6366f1', treeDark: '#1e1b4b', water1: '#4f46e5', water2: '#818cf8' },
  clinic: { grass1: '#0f766e', grass2: '#115e59', path1: '#cbd5e1', path2: '#94a3b8', treeTop: '#2dd4bf', treeDark: '#042f2e', water1: '#0d9488', water2: '#5eead4' },
};

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprite: string[],
  x: number,
  y: number,
  pxSize: number,
  palette: Record<string, string>,
  flipX = false
) {
  const h = sprite.length;
  const w = sprite[0].length;
  const ox = x - (w * pxSize) / 2;
  const oy = y - (h * pxSize) / 2;
  ctx.save();
  if (flipX) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ch = sprite[r][c];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(ox + c * pxSize), Math.round(oy + r * pxSize), pxSize, pxSize);
    }
  }
  ctx.restore();
}

interface NpcObj {
  id: number;
  x: number;
  y: number;
  name: string;
  color: string;
  hair: string;
  done: boolean;
  isPortal?: boolean;
  line: string;
  clue: string;
}

export const MysteryQuestGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  onFinish,
  endless = false,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const palette = THEME_PALETTES[area.rpgTheme] ?? THEME_PALETTES.village;
  const pool = useMemo(() => questions.slice(0, 8), [questions]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [px, setPx] = useState(1);
  const [py, setPy] = useState(3);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [walkFrame, setWalkFrame] = useState(0);
  const [score, setScore] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [clues, setClues] = useState<string[]>([]);
  const [showJournal, setShowJournal] = useState(false);
  const [activeNpc, setActiveNpc] = useState<NpcObj | null>(null);
  const [dialogue, setDialogue] = useState<string>(
    `Caminhe até os personagens com "!" em ${area.name} e pressione A / ESPAÇO para conversar.`
  );

  const buildNpcs = useCallback(
    (): NpcObj[] => [
      {
        id: 0, x: 5, y: 1, name: 'Guardião Norte', color: '#0284c7', hair: '#93c5fd', done: false,
        line: 'Tenho uma pista essencial sobre este mistério. Responda ao desafio para liberá-la!',
        clue: `Pista 1: Registro confirmado na ala norte de ${area.name}.`,
      },
      {
        id: 1, x: 11, y: 3, name: 'Cronista Leste', color: '#d97706', hair: '#fef08a', done: false,
        line: 'Os arquivos próximos ao lago guardam a chave da solução!',
        clue: 'Pista 2: Os dados cruzados indicam o núcleo central.',
      },
      {
        id: 2, x: 5, y: 6, name: 'Sábia do Sul', color: '#db2777', hair: '#f9a8d4', done: false,
        line: 'Quase lá! Desvende o enigma para ativar o portal antigo.',
        clue: 'Pista 3: Código final pronto para validação.',
      },
      {
        id: 3, x: 11, y: 6, name: 'Portal Final', color: '#22c55e', hair: '#b6ff3c', done: false, isPortal: true,
        line: 'Resolva o último desafio para abrir o portal!',
        clue: 'Portal desbloqueado!',
      },
    ],
    [area.name]
  );

  const [npcs, setNpcs] = useState<NpcObj[]>(buildNpcs);

  const recordsRef = useRef<AnsweredRecord[]>([]);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const pxRef = useRef(px);
  const pyRef = useRef(py);
  const visXRef = useRef(px);
  const visYRef = useRef(py);
  const facingRef = useRef(facing);
  const frameRef = useRef(walkFrame);
  const npcsRef = useRef(npcs);

  useEffect(() => { pxRef.current = px; }, [px]);
  useEffect(() => { pyRef.current = py; }, [py]);
  useEffect(() => { facingRef.current = facing; }, [facing]);
  useEffect(() => { frameRef.current = walkFrame; }, [walkFrame]);
  useEffect(() => { npcsRef.current = npcs; }, [npcs]);

  const move = useCallback(
    (dx: number, dy: number) => {
      if (activeNpc || finishedRef.current) return;
      if (dx < 0) setFacing('left');
      else if (dx > 0) setFacing('right');
      const nx = pxRef.current + dx;
      const ny = pyRef.current + dy;
      if (ny < 0 || ny >= ROWS || nx < 0 || nx >= COLS) return;
      const tile = MAP_GRID[ny][nx];
      if (tile === 1 || tile === 2) return;
      setPx(nx);
      setPy(ny);
      setWalkFrame((f) => (f === 0 ? 1 : 0));
      sound.playKeyTick();
    },
    [activeNpc]
  );

  const interact = useCallback(() => {
    if (activeNpc || finishedRef.current) return;
    const near = npcsRef.current.find(
      (n) => !n.done && Math.abs(n.x - pxRef.current) + Math.abs(n.y - pyRef.current) <= 1
    );
    if (near) {
      setActiveNpc(near);
      setDialogue(`${near.name}: "${near.line}"`);
      sound.playPowerup();
    } else {
      setDialogue('Nenhum personagem próximo. Caminhe até um marcador "!" brilhante.');
    }
  }, [activeNpc]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeNpc) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); move(0, 1); }
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') { e.preventDefault(); interact(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeNpc, interact, move]);

  const handleResolveQ = (correct: boolean, rec: AnsweredRecord) => {
    const target = activeNpc;
    setActiveNpc(null);
    recordsRef.current.push(rec);

    if (correct && target) {
      correctRef.current += 1;
      const newScore = score + 220;
      setScore(newScore);
      setClues((prev) => [...prev, target.clue]);
      setDialogue(`${target.name}: "${target.clue}"`);
      const updated = npcs.map((n) => (n.id === target.id ? { ...n, done: true } : n));
      setNpcs(updated);
      sound.playCorrect();

      if (updated.every((n) => n.done)) {
        if (endless) {
          sound.playVictory();
          setRoundNum((r) => r + 1);
          setNpcs(buildNpcs());
          setPx(1); setPy(3);
          setDialogue('Nova jornada iniciada no Modo Arcade Livre! Encontre os novos guardiões.');
        } else {
          finishedRef.current = true;
          const total = correctRef.current + wrongRef.current;
          const acc = total > 0 ? correctRef.current / total : 1;
          window.setTimeout(() => {
            onFinish({
              completed: true,
              score: Math.round(newScore * cfg.scoreMult),
              correctCount: correctRef.current,
              wrongCount: wrongRef.current,
              maxCombo: correctRef.current,
              timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
              stars: computeStars(acc, true),
              records: recordsRef.current,
              bonusLabel: 'Todos os enigmas resolvidos!',
            });
          }, 650);
        }
      }
    } else {
      wrongRef.current += 1;
      setDialogue('Resposta incorreta! Tente conversar novamente com o personagem.');
      sound.playWrong();
    }
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const TILE = 56;
    cv.width = COLS * TILE;
    cv.height = ROWS * TILE;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      // Smooth hero position interpolation
      visXRef.current += (pxRef.current - visXRef.current) * 0.25;
      visYRef.current += (pyRef.current - visYRef.current) * 0.25;

      ctx.fillStyle = '#070514';
      ctx.fillRect(0, 0, cv.width, cv.height);

      // Detailed 8-bit tiled world
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const t = MAP_GRID[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (t === 0) {
            ctx.fillStyle = (r + c) % 2 === 0 ? palette.grass1 : palette.grass2;
            ctx.fillRect(x, y, TILE, TILE);
            // Tiny 8-bit grass tufts
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            if ((r * 7 + c * 3) % 4 === 0) {
              ctx.fillRect(x + 12, y + 14, 4, 8);
              ctx.fillRect(x + 18, y + 18, 4, 4);
              ctx.fillRect(x + 36, y + 36, 4, 8);
            }
          } else if (t === 3) {
            ctx.fillStyle = palette.path1;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = palette.path2;
            ctx.fillRect(x + 4, y + 6, 18, 14);
            ctx.fillRect(x + 28, y + 26, 20, 16);
            ctx.fillRect(x + 8, y + 34, 14, 12);
          } else if (t === 1) {
            ctx.fillStyle = palette.treeDark;
            ctx.fillRect(x, y, TILE, TILE);
            // Pixel canopy block
            ctx.fillStyle = palette.treeTop;
            ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 16);
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(x + 10, y + 10, TILE - 28, 10);
            ctx.fillStyle = '#451a03';
            ctx.fillRect(x + 22, y + TILE - 14, 12, 10);
          } else if (t === 2) {
            ctx.fillStyle = palette.water1;
            ctx.fillRect(x, y, TILE, TILE);
            const wave = Math.floor(Math.sin(now * 0.004 + c + r) * 6);
            ctx.fillStyle = palette.water2;
            ctx.fillRect(x + 8 + wave, y + 16, 18, 4);
            ctx.fillRect(x + 20 - wave, y + 36, 16, 4);
          }
        }
      }

      // Draw 8-bit NPCs & Portal
      for (const n of npcsRef.current) {
        const cx = n.x * TILE + TILE / 2;
        const cy = n.y * TILE + TILE / 2;
        const bob = Math.sin(now * 0.005 + n.id) * 2.5;

        // Ground pixel shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(cx - 14, cy + 16, 28, 7);

        if (n.isPortal) {
          drawPixelSprite(ctx, PORTAL_SPRITE, cx, cy + bob, 4.5, {
            G: n.done ? '#64748b' : '#b6ff3c',
            C: n.done ? '#475569' : '#00e5ff',
            W: n.done ? '#94a3b8' : '#ffffff',
          });
        } else {
          drawPixelSprite(ctx, NPC_SPRITE, cx, cy + bob, 4, {
            C: n.done ? '#64748b' : n.hair,
            S: '#fde68a',
            F: '#0f172a',
            R: n.done ? '#475569' : n.color,
            B: '#1e293b',
          });
        }

        if (!n.done) {
          ctx.fillStyle = '#ffb000';
          ctx.font = 'bold 14px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('!', cx, cy - 26 + bob);
        }
      }

      // Draw 8-bit Pixel Hero
      const hx = visXRef.current * TILE + TILE / 2;
      const hy = visYRef.current * TILE + TILE / 2;
      const hBob = Math.sin(now * 0.008) * 1.5;

      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(hx - 14, hy + 17, 28, 7);

      drawPixelSprite(
        ctx,
        HERO_FRAMES[frameRef.current],
        hx,
        hy + hBob,
        4,
        {
          H: '#78350f',
          S: '#fde68a',
          E: '#0f172a',
          T: area.color,
          A: '#f8fafc',
          P: '#1e293b',
          B: '#92400e',
        },
        facingRef.current === 'left'
      );
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [area.color, palette]);

  const activeQ = activeNpc ? pool[(activeNpc.id + roundNum - 1) % pool.length] : null;
  const doneCount = npcs.filter((n) => n.done).length;

  return (
    <div className="w-full h-full flex flex-col bg-[#070514] text-[#f4e9d0] relative overflow-hidden font-arcade">
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs">
        <div className="flex items-center gap-3 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#00e5ff]">
            PISTAS {doneCount}/{npcs.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowJournal((v) => !v)}
          className="pointer-events-auto px-2.5 py-1 rounded-lg bg-black/65 border border-[#ffb000]/60 text-[#ffb000] text-[9px] inline-flex items-center gap-1 cursor-pointer"
        >
          <ScrollText className="w-3.5 h-3.5" /> DIÁRIO
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center p-2 pt-11">
        <canvas
          ref={canvasRef}
          className="max-w-full max-h-full w-auto h-auto rounded-xl border-2 border-white/15 shadow-2xl"
        />
      </div>

      <div className="shrink-0 mx-3 mb-24 sm:mb-3 rounded-xl border-4 border-[#f4e9d0]/75 bg-[#0b0a20]/95 px-4 py-2.5 max-w-3xl sm:mx-auto w-[calc(100%-1.5rem)]">
        <p className="font-sans text-xs sm:text-sm text-[#f4e9d0] leading-snug">{dialogue}</p>
      </div>

      <div className="fixed bottom-3 left-3 z-20 grid grid-cols-3 gap-1 sm:hidden opacity-90">
        <div />
        <button type="button" onPointerDown={(e) => { e.preventDefault(); move(0, -1); }} className="w-11 h-11 rounded-xl bg-black/65 border border-white/35 text-white flex items-center justify-center">
          <ChevronUp className="w-5 h-5" />
        </button>
        <div />
        <button type="button" onPointerDown={(e) => { e.preventDefault(); move(-1, 0); }} className="w-11 h-11 rounded-xl bg-black/65 border border-white/35 text-white flex items-center justify-center">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button type="button" onPointerDown={(e) => { e.preventDefault(); move(0, 1); }} className="w-11 h-11 rounded-xl bg-black/65 border border-white/35 text-white flex items-center justify-center">
          <ChevronDown className="w-5 h-5" />
        </button>
        <button type="button" onPointerDown={(e) => { e.preventDefault(); move(1, 0); }} className="w-11 h-11 rounded-xl bg-black/65 border border-white/35 text-white flex items-center justify-center">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      <div className="fixed bottom-5 right-4 z-20 sm:hidden">
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); interact(); }}
          className="w-16 h-16 rounded-full bg-[#ffb000] border-4 border-[#fef08a] text-[#070514] font-bold text-base shadow-lg"
        >
          A
        </button>
      </div>

      {showJournal && (
        <div className="fixed inset-y-0 right-0 z-40 w-72 bg-[#0b0a20]/98 border-l-2 border-[#ffb000]/60 p-4 pt-14 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#ffb000]">DIÁRIO DE PISTAS</span>
            <button type="button" onClick={() => setShowJournal(false)} className="text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          {clues.length === 0 ? (
            <p className="font-sans text-xs text-slate-400">Converse com os personagens marcados com "!" para registrar pistas.</p>
          ) : (
            <ul className="space-y-2 font-sans text-xs text-slate-200">
              {clues.map((c, i) => (
                <li key={i} className="p-2.5 rounded-lg bg-slate-900 border border-white/10">
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeQ && activeNpc && (
        <QuestionModalOverlay
          question={activeQ}
          difficulty={difficulty}
          title={activeNpc.name}
          subtitle="Acerte para receber a pista!"
          accentColor={activeNpc.color}
          onResolve={handleResolveQ}
        />
      )}
    </div>
  );
};
