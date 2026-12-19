import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import {
  DIFFICULTY_CONFIG,
  computeStars,
  stripAccentsUpper,
} from '../../core/utils';
import { sound } from '../../core/audio';
import { generateMathProblem } from '../../core/mathGen';
import { Keyboard, Pause, Play } from 'lucide-react';

// Classic Space Invader pixel bitmap from reference
const SPR = [
  '00100000100',
  '00010001000',
  '00111111100',
  '01101110110',
  '11111111111',
  '10111111101',
  '10100000101',
  '00011011000',
];

const FALLBACK_WORDS: Record<string, { word: string; display: string; def: string }[]> = {
  tecnologia: [
    { word: 'ALGORITMO', display: 'Algoritmo', def: 'Sequência finita de passos para resolver um problema.' },
    { word: 'FIREWALL', display: 'Firewall', def: 'Barreira que filtra e controla o tráfego de rede.' },
    { word: 'COMPILADOR', display: 'Compilador', def: 'Traduz código-fonte para linguagem de máquina.' },
    { word: 'MEMORIA', display: 'Memória', def: 'Armazena dados e instruções usados pelo sistema.' },
    { word: 'PROTOCOLO', display: 'Protocolo', def: 'Conjunto de regras de comunicação entre dispositivos.' },
    { word: 'SERVIDOR', display: 'Servidor', def: 'Computador que fornece serviços ou dados na rede.' },
    { word: 'CRIPTOGRAFIA', display: 'Criptografia', def: 'Técnica de proteção de dados por codificação.' },
    { word: 'BINARIO', display: 'Binário', def: 'Sistema numérico base 2 usando apenas 0 e 1.' },
    { word: 'SOFTWARE', display: 'Software', def: 'Parte lógica e programas de um computador.' },
    { word: 'HARDWARE', display: 'Hardware', def: 'Componentes físicos de um sistema computacional.' },
    { word: 'REDE', display: 'Rede', def: 'Interconexão de computadores para troca de dados.' },
    { word: 'BACKUP', display: 'Backup', def: 'Cópia de segurança de dados importantes.' },
  ],
  'conhecimentos-gerais': [
    { word: 'CIDADANIA', display: 'Cidadania', def: 'Exercício de direitos e deveres na sociedade.' },
    { word: 'DEMOCRACIA', display: 'Democracia', def: 'Regime político baseado na soberania popular.' },
    { word: 'CLIMA', display: 'Clima', def: 'Padrão atmosférico médio de uma região ao longo do tempo.' },
    { word: 'BIOMA', display: 'Bioma', def: 'Conjunto de ecossistemas com clima e vegetação próprios.' },
    { word: 'CONSTITUICAO', display: 'Constituição', def: 'Lei fundamental que organiza um Estado.' },
    { word: 'REPUBLICA', display: 'República', def: 'Forma de governo em que o poder emana do povo.' },
    { word: 'CULTURA', display: 'Cultura', def: 'Conjunto de saberes, práticas e símbolos de um povo.' },
    { word: 'ECONOMIA', display: 'Economia', def: 'Ciência que estuda produção, troca e consumo de bens.' },
    { word: 'HISTORIA', display: 'História', def: 'Estudo das ações humanas ao longo do tempo.' },
    { word: 'PLANETA', display: 'Planeta', def: 'Corpo celeste que orbita uma estrela.' },
    { word: 'CERRADO', display: 'Cerrado', def: 'Bioma brasileiro conhecido como savana tropical.' },
    { word: 'INFLACAO', display: 'Inflação', def: 'Aumento contínuo e generalizado dos preços.' },
  ],
  saude: [
    { word: 'IMUNIDADE', display: 'Imunidade', def: 'Capacidade do organismo de se defender de patógenos.' },
    { word: 'VACINA', display: 'Vacina', def: 'Substância que estimula a produção de anticorpos.' },
    { word: 'NEURONIO', display: 'Neurônio', def: 'Célula responsável pela transmissão de impulsos nervosos.' },
    { word: 'HIDRATACAO', display: 'Hidratação', def: 'Reposição equilibrada de água no organismo.' },
    { word: 'VITAMINA', display: 'Vitamina', def: 'Micronutriente essencial para funções metabólicas.' },
    { word: 'ANTIBIOTICO', display: 'Antibiótico', def: 'Medicamento usado contra infecções bacterianas.' },
    { word: 'CIRCULACAO', display: 'Circulação', def: 'Fluxo contínuo de sangue pelo corpo.' },
    { word: 'METABOLISMO', display: 'Metabolismo', def: 'Conjunto de reações químicas que mantêm a vida.' },
    { word: 'PROTEINA', display: 'Proteína', def: 'Macromolécula essencial para tecidos e enzimas.' },
    { word: 'RESPIRACAO', display: 'Respiração', def: 'Troca gasosa entre o organismo e o ambiente.' },
    { word: 'SAUDE', display: 'Saúde', def: 'Estado de completo bem-estar físico, mental e social.' },
    { word: 'HIGIENE', display: 'Higiene', def: 'Hábitos que previnem doenças e promovem bem-estar.' },
  ],
};

const QWERTY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

interface Enemy {
  id: number;
  kind: 'math' | 'word';
  text: string; // normalized target (digits for math, uppercase A-Z for word)
  label: string; // equation string or display word
  def?: string;
  progress: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  radius: number;
  pts: number[];
  phase: number;
  flash: number;
  wobbleAmp: number;
}

interface Bullet {
  x: number;
  y: number;
  targetId: number;
  tx: number;
  ty: number;
  color: string;
  kill: boolean;
  label?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface StarDot {
  x: number;
  y: number;
  s: number;
  sp: number;
  a: number;
}

function buildRockPoints(sides = 11): number[] {
  const arr: number[] = [];
  for (let i = 0; i < sides; i++) {
    arr.push(0.76 + Math.random() * 0.34);
  }
  return arr;
}

export const SpaceInvadersGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  terms,
  endless = false,
  onFinish,
}) => {
  const isMath = area.id === 'matematica';
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const quota = difficulty === 'facil' ? 12 : difficulty === 'medio' ? 15 : 18;

  const [paused, setPaused] = useState(false);
  const [showKb, setShowKb] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false
  );
  const [hud, setHud] = useState({
    score: 0,
    level: 1,
    lives: cfg.lives,
    combo: 0,
    kills: 0,
    buf: '',
    lockedLabel: '',
    lockedDef: '',
    banner: '',
    status: 'playing' as 'playing' | 'paused',
  });

  // Clean word pool for non-math areas
  const wordPool = useMemo(() => {
    const cleaned = terms
      .map((t) => {
        const firstWord = t.termo.trim().split(/[\s\-/]/)[0];
        const norm = stripAccentsUpper(firstWord).replace(/[^A-Z]/g, '');
        return { word: norm, display: firstWord, def: t.definicao };
      })
      .filter((item) => item.word.length >= 4 && item.word.length <= 12);

    const uniqueMap = new Map<string, { word: string; display: string; def: string }>();
    cleaned.forEach((item) => {
      if (!uniqueMap.has(item.word)) uniqueMap.set(item.word, item);
    });
    const list = Array.from(uniqueMap.values());
    const fallbacks = FALLBACK_WORDS[area.id] ?? FALLBACK_WORDS.tecnologia;
    if (list.length < 10) {
      for (const f of fallbacks) {
        const norm = stripAccentsUpper(f.word).replace(/[^A-Z]/g, '');
        if (norm.length >= 4 && !uniqueMap.has(norm)) {
          uniqueMap.set(norm, { word: norm, display: f.display, def: f.def });
        }
      }
    }
    return Array.from(uniqueMap.values());
  }, [terms, area.id]);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const startTimeRef = useRef(Date.now());
  const nextIdRef = useRef(1);
  const lastFrameRef = useRef(0);

  const stateRef = useRef({
    w: 960,
    h: 600,
    score: 0,
    level: 1,
    lives: cfg.lives,
    combo: 0,
    maxCombo: 0,
    kills: 0,
    wrong: 0,
    buf: '',
    lockedId: null as number | null,
    angle: -Math.PI / 2,
    targetAngle: -Math.PI / 2,
    spawnTimer: 0.4,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    errFlash: 0,
    recoil: 0,
    enemies: [] as Enemy[],
    bullets: [] as Bullet[],
    particles: [] as Particle[],
    stars: [] as StarDot[],
    records: [] as AnsweredRecord[],
  });

  const syncHud = useCallback(() => {
    const st = stateRef.current;
    const locked = st.enemies.find((e) => e.id === st.lockedId) ?? null;
    setHud({
      score: st.score,
      level: st.level,
      lives: st.lives,
      combo: st.combo,
      kills: st.kills,
      buf: st.buf,
      lockedLabel: locked ? locked.label : '',
      lockedDef: locked?.def ?? '',
      banner: st.bannerTimer > 0 ? st.banner : '',
      status: pausedRef.current ? 'paused' : 'playing',
    });
  }, []);

  const endGame = useCallback(
    (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const st = stateRef.current;
      const total = st.kills + st.wrong;
      const acc = total > 0 ? st.kills / total : completed ? 1 : 0;
      const timeSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onFinish({
        completed,
        score: Math.round(st.score * cfg.scoreMult),
        correctCount: st.kills,
        wrongCount: st.wrong,
        maxCombo: st.maxCombo,
        timeSec,
        stars: computeStars(acc, completed),
        records: st.records,
        bonusLabel: endless
          ? isMath
            ? `Arcade Livre · ${st.kills} contas resolvidas · Nível ${st.level}`
            : `Arcade Livre · ${st.kills} asteroides destruídos · Nível ${st.level}`
          : isMath
            ? `Abates matemáticos: ${st.kills}/${quota} · Nível ${st.level}`
            : `Asteroides destruídos: ${st.kills}/${quota} · Nível ${st.level}`,
      });
    },
    [cfg.scoreMult, endless, isMath, onFinish, quota]
  );

  const spawnEnemy = useCallback(() => {
    const st = stateRef.current;
    const W = st.w;
    const H = st.h;
    const padX = Math.min(110, Math.max(64, W * 0.1));
    const speedBase = (28 + st.level * 5.2) * cfg.speedMult;

    if (isMath) {
      let eq = generateMathProblem(difficulty, st.level);
      // Avoid duplicate active math answers for clean instant matching
      for (let tries = 0; tries < 6; tries++) {
        if (!st.enemies.some((e) => e.text === eq.answerText)) break;
        eq = generateMathProblem(difficulty, st.level);
      }
      const x = padX + Math.random() * Math.max(40, W - padX * 2);
      st.enemies.push({
        id: nextIdRef.current++,
        kind: 'math',
        text: eq.answerText,
        label: eq.label,
        def: eq.explanation,
        progress: 0,
        x,
        y: -42,
        vx: (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 14),
        vy: speedBase * (0.88 + Math.random() * 0.24),
        rot: 0,
        vrot: 0,
        radius: 30,
        pts: [],
        phase: Math.random() * Math.PI * 2,
        flash: 0,
        wobbleAmp: 12 + Math.random() * 10,
      });
    } else {
      const usedLetters = new Set(st.enemies.map((e) => e.text[0]));
      const usedWords = new Set(st.enemies.map((e) => e.text));
      const candidates = wordPool.filter(
        (w) => !usedWords.has(w.word) && !usedLetters.has(w.word[0])
      );
      const fallbackPool = wordPool.filter((w) => !usedWords.has(w.word));
      const pickList = candidates.length > 0 ? candidates : fallbackPool.length > 0 ? fallbackPool : wordPool;
      const chosen = pickList[Math.floor(Math.random() * pickList.length)];
      const x = padX + Math.random() * Math.max(40, W - padX * 2);
      const r = Math.max(30, Math.min(44, 24 + chosen.word.length * 1.9));
      st.enemies.push({
        id: nextIdRef.current++,
        kind: 'word',
        text: chosen.word,
        label: chosen.display.toUpperCase(),
        def: chosen.def,
        progress: 0,
        x,
        y: -r - 12,
        vx: ((W / 2 - x) / Math.max(W, 400)) * 18 + (Math.random() - 0.5) * 14,
        vy: speedBase * (0.72 + Math.random() * 0.2),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.35),
        radius: r,
        pts: buildRockPoints(11),
        phase: Math.random() * Math.PI * 2,
        flash: 0,
        wobbleAmp: 0,
      });
      // Keep asteroids inside playfield
      if (H < 400) {
        st.enemies[st.enemies.length - 1].vy *= 0.8;
      }
    }
  }, [cfg.speedMult, isMath, wordPool]);

  const burst = useCallback((x: number, y: number, color: string, count = 18, speed = 170) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * speed;
      st.particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }, []);

  const aimAndShoot = useCallback(
    (enemy: Enemy, kill: boolean, color: string, label?: string) => {
      const st = stateRef.current;
      const px = st.w / 2;
      const py = st.h - 46;
      const ang = Math.atan2(enemy.y - py, enemy.x - px);
      st.angle = ang;
      st.targetAngle = ang;
      st.recoil = 1;
      st.bullets.push({
        x: px + Math.cos(ang) * 26,
        y: py + Math.sin(ang) * 26,
        targetId: enemy.id,
        tx: enemy.x,
        ty: enemy.y,
        color,
        kill,
        label,
      });
      sound.playLaser();
    },
    []
  );

  const registerKill = useCallback(
    (enemy: Enemy) => {
      const st = stateRef.current;
      const idx = st.enemies.findIndex((e) => e.id === enemy.id);
      if (idx === -1) return;
      st.enemies.splice(idx, 1);
      if (st.lockedId === enemy.id) st.lockedId = null;

      st.combo += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.kills += 1;
      const mult = Math.min(5, 1 + Math.floor(st.combo / 4));
      const basePts = enemy.kind === 'math' ? 120 : 25 * enemy.text.length + 60;
      st.score += basePts * mult;

      st.records.push({
        questionId: `si-${enemy.id}`,
        enunciado: enemy.kind === 'math' ? `Nave: ${enemy.label}` : `Asteroide: ${enemy.label}`,
        selectedLabel: enemy.text,
        correctLabel: enemy.text,
        correct: true,
        explicacao: enemy.def ?? (enemy.kind === 'math' ? `Resultado correto: ${enemy.text}` : enemy.label),
        subtopico: area.name,
      });

      sound.playExplosion();
      if (st.combo > 1 && st.combo % 3 === 0) sound.playCombo(st.combo);
      burst(enemy.x, enemy.y, enemy.kind === 'math' ? '#ff2e97' : '#b6ff3c', 24, 210);
      burst(enemy.x, enemy.y, '#ffb000', 10, 120);
      st.shake = Math.min(10, st.shake + 5);

      const newLevel = 1 + Math.floor(st.kills / 4);
      if (newLevel > st.level && (endless || st.kills < quota)) {
        st.level = newLevel;
        st.banner = `NÍVEL ${newLevel}`;
        st.bannerTimer = 1.6;
        sound.playPowerup();
      }

      if (!endless && st.kills >= quota) {
        st.banner = 'SETOR LIMPO!';
        st.bannerTimer = 1.2;
        syncHud();
        window.setTimeout(() => endGame(true), 650);
        return;
      }
      syncHud();
    },
    [area.name, burst, endGame, endless, quota, syncHud]
  );

  const registerMistake = useCallback(() => {
    const st = stateRef.current;
    st.combo = 0;
    st.errFlash = 1;
    st.shake = Math.max(st.shake, 4);
    sound.playWrong();
    syncHud();
  }, [syncHud]);

  const handleKeyInput = useCallback(
    (key: string) => {
      if (finishedRef.current) return;

      if (key === 'PAUSE') {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
        syncHud();
        return;
      }

      if (pausedRef.current) return;
      const st = stateRef.current;

      if (key === 'Escape' || key === 'UNLOCK') {
        st.lockedId = null;
        st.buf = '';
        sound.playKeyTick();
        syncHud();
        return;
      }

      if (isMath) {
        if (key === 'Backspace' || key === 'DEL') {
          st.buf = st.buf.slice(0, -1);
          sound.playKeyTick();
          syncHud();
          return;
        }
        if (key === 'Enter' || key === 'OK') {
          if (!st.buf) return;
          const match = st.enemies.find((e) => e.text === st.buf);
          if (match) {
            aimAndShoot(match, true, '#00e5ff');
            st.buf = '';
            registerKill(match);
          } else {
            st.wrong += 1;
            st.buf = '';
            registerMistake();
          }
          syncHud();
          return;
        }
        if (/^[0-9]$/.test(key)) {
          if (st.buf.length >= 4) return;
          st.buf += key;
          sound.playKeyTick();
          // Aim at closest prefix match
          const prefixMatches = st.enemies
            .filter((e) => e.text.startsWith(st.buf))
            .sort((a, b) => b.y - a.y);
          if (prefixMatches.length > 0) {
            const target = prefixMatches[0];
            st.lockedId = target.id;
            const exact = st.enemies.find((e) => e.text === st.buf);
            const longerExists = st.enemies.some(
              (e) => e.id !== exact?.id && e.text.startsWith(st.buf) && e.text.length > st.buf.length
            );
            if (exact && !longerExists) {
              aimAndShoot(exact, true, '#00e5ff');
              st.buf = '';
              registerKill(exact);
              return;
            }
          } else {
            st.lockedId = null;
          }
          syncHud();
        }
        return;
      }

      // Word Asteroids mode (letter-by-letter homing bolts)
      if (key === 'Backspace' || key === 'DEL') {
        st.lockedId = null;
        st.buf = '';
        sound.playKeyTick();
        syncHud();
        return;
      }

      const up = stripAccentsUpper(key);
      if (up.length !== 1 || !/[A-Z]/.test(up)) return;

      let target = st.enemies.find((e) => e.id === st.lockedId) ?? null;
      if (!target) {
        const candidates = st.enemies
          .filter((e) => e.text[e.progress] === up)
          .sort((a, b) => b.y - a.y);
        if (candidates.length === 0) {
          registerMistake();
          return;
        }
        target = candidates[0];
        st.lockedId = target.id;
      }

      if (target.text[target.progress] !== up) {
        registerMistake();
        return;
      }

      // Correct letter!
      target.progress += 1;
      target.flash = 1;
      st.buf = target.text.slice(0, target.progress);
      sound.playKeyTick();

      if (target.progress >= target.text.length) {
        aimAndShoot(target, true, '#b6ff3c', up);
        st.buf = '';
        registerKill(target);
      } else {
        aimAndShoot(target, false, '#b6ff3c', up);
        burst(target.x, target.y, '#b6ff3c', 5, 85);
        syncHud();
      }
    },
    [aimAndShoot, burst, isMath, registerKill, registerMistake, syncHud]
  );

  // Physical keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P') {
        // Only pause on P in math mode or when P isn't needed by current word target
        const st = stateRef.current;
        if (isMath) {
          e.preventDefault();
          handleKeyInput('PAUSE');
          return;
        }
        const activeTarget = st.enemies.find((en) => en.id === st.lockedId);
        const pMatchesAny = activeTarget
          ? activeTarget.text[activeTarget.progress] === 'P'
          : st.enemies.some((en) => en.text[en.progress] === 'P');
        if (!pMatchesAny && e.key === 'P') {
          e.preventDefault();
          handleKeyInput('PAUSE');
          return;
        }
      }
      if (e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        handleKeyInput(e.key);
        return;
      }
      if (e.key.length === 1) {
        if (isMath && /^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handleKeyInput(e.key);
        } else if (!isMath && /^[a-zA-ZçÇáàâãéêíóôõúüÁÀÂÃÉÊÍÓÔÕÚÜ]$/.test(e.key)) {
          e.preventDefault();
          handleKeyInput(e.key);
        }
      }
    };

    const onBlur = () => {
      if (!finishedRef.current && !pausedRef.current) {
        pausedRef.current = true;
        setPaused(true);
        syncHud();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleKeyInput, isMath, syncHud]);

  // Click/tap canvas to lock target asteroid/ship
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv || pausedRef.current) return;
    const rect = cv.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const st = stateRef.current;
    let closest: Enemy | null = null;
    let bestD = 72;
    for (const en of st.enemies) {
      const d = Math.hypot(en.x - x, en.y - y);
      if (d < Math.max(en.radius + 22, bestD)) {
        bestD = d;
        closest = en;
      }
    }
    if (closest) {
      st.lockedId = closest.id;
      st.buf = closest.kind === 'word' ? closest.text.slice(0, closest.progress) : st.buf;
      sound.playKeyTick();
      syncHud();
    }
  };

  // ResizeObserver + main requestAnimationFrame loop
  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const initStars = (w: number, h: number) => {
      const stars: StarDot[] = [];
      for (let i = 0; i < 110; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          s: Math.random() < 0.78 ? 1.5 : 2.5,
          sp: 12 + Math.random() * 42,
          a: 0.25 + Math.random() * 0.65,
        });
      }
      stateRef.current.stars = stars;
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.w = w;
      stateRef.current.h = h;
      if (stateRef.current.stars.length === 0) initStars(w, h);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // Spawn 2 initial enemies right away so the space feels alive immediately
    spawnEnemy();
    window.setTimeout(() => {
      if (!finishedRef.current && stateRef.current.enemies.length < 2) spawnEnemy();
    }, 650);

    let raf = 0;
    lastFrameRef.current = performance.now();

    const drawInvaderSprite = (x: number, y: number, px: number, color: string, pulse: number) => {
      const w = SPR[0].length * px;
      const h = SPR.length * px;
      ctx.save();
      ctx.translate(x - w / 2, y - h / 2);
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 + pulse * 6;
      ctx.fillStyle = color;
      for (let r = 0; r < SPR.length; r++) {
        for (let c = 0; c < SPR[r].length; c++) {
          if (SPR[r][c] === '1') {
            ctx.fillRect(c * px, r * px, px - 0.5, px - 0.5);
          }
        }
      }
      ctx.restore();
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const st = stateRef.current;
      const W = st.w;
      const H = st.h;
      const px = W / 2;
      const py = H - 46;

      if (!pausedRef.current && !finishedRef.current) {
        // Stars
        for (const s of st.stars) {
          s.y += s.sp * dt;
          if (s.y > H) {
            s.y = -4;
            s.x = Math.random() * W;
          }
        }

        // Decay screen effects
        st.shake = Math.max(0, st.shake - dt * 24);
        st.errFlash = Math.max(0, st.errFlash - dt * 3.5);
        st.recoil = Math.max(0, st.recoil - dt * 7);
        if (st.bannerTimer > 0) {
          st.bannerTimer = Math.max(0, st.bannerTimer - dt);
          if (st.bannerTimer === 0) syncHud();
        }

        // Spawning
        st.spawnTimer -= dt;
        const maxOnScreen = Math.min(6, 2 + Math.floor((st.level + 1) / 2) + (difficulty === 'dificil' ? 1 : 0));
        if (st.spawnTimer <= 0 && st.enemies.length < maxOnScreen) {
          spawnEnemy();
          st.spawnTimer = Math.max(1.35, 3.1 - st.level * 0.25) / cfg.speedMult;
        }

        // Rotate ship toward locked or nearest enemy
        const aimEnemy =
          st.enemies.find((e) => e.id === st.lockedId) ??
          [...st.enemies].sort((a, b) => b.y - a.y)[0];
        if (aimEnemy) {
          st.targetAngle = Math.atan2(aimEnemy.y - py, aimEnemy.x - px);
        } else {
          st.targetAngle = -Math.PI / 2;
        }
        let diffAng = st.targetAngle - st.angle;
        while (diffAng > Math.PI) diffAng -= Math.PI * 2;
        while (diffAng < -Math.PI) diffAng += Math.PI * 2;
        st.angle += diffAng * Math.min(1, dt * 11);

        // Update enemies
        const groundY = H - 78;
        for (let i = st.enemies.length - 1; i >= 0; i--) {
          const en = st.enemies[i];
          en.phase += dt * 3.2;
          en.flash = Math.max(0, en.flash - dt * 5);
          en.y += en.vy * dt;
          if (en.kind === 'math') {
            en.x += Math.sin(en.phase) * en.wobbleAmp * dt + en.vx * dt;
            if (en.x < 75 || en.x > W - 75) en.vx *= -1;
          } else {
            en.x += en.vx * dt;
            en.rot += en.vrot * dt;
            if (en.x < en.radius + 20 || en.x > W - en.radius - 20) en.vx *= -1;
          }

          if (en.y > groundY) {
            st.enemies.splice(i, 1);
            if (st.lockedId === en.id) {
              st.lockedId = null;
              st.buf = '';
            }
            st.lives -= 1;
            st.wrong += 1;
            st.combo = 0;
            st.errFlash = 1;
            st.shake = 10;
            st.records.push({
              questionId: `si-miss-${en.id}`,
              enunciado: en.kind === 'math' ? `Nave: ${en.label}` : `Asteroide: ${en.label}`,
              selectedLabel: 'Atingiu a base',
              correctLabel: en.text,
              correct: false,
              explicacao: en.def ?? `Resposta correta: ${en.text}`,
              subtopico: area.name,
            });
            sound.playExplosion();
            burst(en.x, groundY, '#ff2e97', 22, 200);
            syncHud();
            if (st.lives <= 0) {
              window.setTimeout(() => endGame(false), 500);
              return;
            }
          }
        }

        // Update bullets
        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i];
          const target = st.enemies.find((e) => e.id === b.targetId);
          if (target) {
            b.tx = target.x;
            b.ty = target.y;
          }
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          const dist = Math.hypot(dx, dy);
          const sp = 1150 * dt;
          if (dist <= sp + 8) {
            st.bullets.splice(i, 1);
          } else {
            b.x += (dx / dist) * sp;
            b.y += (dy / dist) * sp;
          }
        }

        // Update particles
        for (let i = st.particles.length - 1; i >= 0; i--) {
          const p = st.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            st.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
        }
      }

      // ---- RENDER ----
      ctx.save();
      if (st.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
      }

      // Deep space background (#070514)
      ctx.fillStyle = '#070514';
      ctx.fillRect(-12, -12, W + 24, H + 24);

      // Subtle magenta/cyan nebula glow
      const neb = ctx.createRadialGradient(W * 0.5, H * 0.15, 30, W * 0.5, H * 0.45, W * 0.65);
      neb.addColorStop(0, 'rgba(255,46,151,0.08)');
      neb.addColorStop(0.5, 'rgba(0,229,255,0.04)');
      neb.addColorStop(1, 'rgba(7,5,20,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, W, H);

      // Stars
      for (const s of st.stars) {
        ctx.globalAlpha = s.a;
        ctx.fillStyle = s.s > 2 ? '#00e5ff' : '#f4e9d0';
        ctx.fillRect(s.x, s.y, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      // Danger horizon line near ship
      ctx.strokeStyle = 'rgba(255, 46, 151, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(0, H - 78);
      ctx.lineTo(W, H - 78);
      ctx.stroke();
      ctx.setLineDash([]);

      // Laser lock sight line
      const locked = st.enemies.find((e) => e.id === st.lockedId);
      if (locked) {
        ctx.save();
        ctx.strokeStyle = isMath ? 'rgba(0,229,255,0.28)' : 'rgba(182,255,60,0.3)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(locked.x, locked.y);
        ctx.stroke();
        ctx.restore();
      }

      // Draw enemies
      for (const en of st.enemies) {
        const isLocked = en.id === st.lockedId;
        if (en.kind === 'math') {
          const pulse = Math.sin(en.phase * 1.4) * 0.5 + 0.5;
          drawInvaderSprite(en.x, en.y - 16, 4.2, isLocked ? '#ffb000' : '#ff2e97', pulse);

          // Glowing cyan equation box directly below invader
          ctx.font = 'bold 14px "Press Start 2P", "Courier New", monospace';
          const tw = ctx.measureText(en.label).width;
          const bw = Math.max(128, tw + 26);
          const bh = 30;
          const bx = en.x - bw / 2;
          const by = en.y + 8;

          ctx.fillStyle = isLocked ? 'rgba(255,176,0,0.18)' : 'rgba(7,5,20,0.88)';
          ctx.strokeStyle = isLocked ? '#ffb000' : '#00e5ff';
          ctx.lineWidth = isLocked ? 2.5 : 1.8;
          ctx.shadowColor = isLocked ? '#ffb000' : '#00e5ff';
          ctx.shadowBlur = isLocked ? 14 : 6;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeRect(bx, by, bw, bh);
          ctx.shadowBlur = 0;

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isLocked ? '#ffb000' : '#f4e9d0';
          ctx.fillText(en.label, en.x, by + bh / 2 + 1);
        } else {
          // Rotating jagged polygon asteroid
          ctx.save();
          ctx.translate(en.x, en.y);
          ctx.rotate(en.rot);
          ctx.beginPath();
          const sides = en.pts.length;
          for (let i = 0; i < sides; i++) {
            const ang = (i / sides) * Math.PI * 2;
            const r = en.radius * en.pts[i];
            if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          ctx.closePath();
          ctx.fillStyle = en.flash > 0 ? '#2b3d16' : '#151030';
          ctx.strokeStyle = isLocked ? '#b6ff3c' : '#ff2e97';
          ctx.lineWidth = isLocked ? 3 : 2;
          ctx.shadowColor = isLocked ? '#b6ff3c' : '#ff2e97';
          ctx.shadowBlur = isLocked ? 16 : 6;
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.restore();

          // Word pill across asteroid center (progress in lime #b6ff3c!)
          ctx.font = 'bold 13px "Press Start 2P", "Courier New", monospace';
          const fullW = ctx.measureText(en.text).width;
          const bw = Math.max(90, fullW + 22);
          const bh = 28;
          ctx.fillStyle = 'rgba(7,5,20,0.86)';
          ctx.strokeStyle = isLocked ? '#b6ff3c' : 'rgba(0,229,255,0.65)';
          ctx.lineWidth = isLocked ? 2 : 1.2;
          ctx.fillRect(en.x - bw / 2, en.y - bh / 2, bw, bh);
          ctx.strokeRect(en.x - bw / 2, en.y - bh / 2, bw, bh);

          const typed = en.text.slice(0, en.progress);
          const rest = en.text.slice(en.progress);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const startX = en.x - fullW / 2;
          if (typed) {
            ctx.fillStyle = '#b6ff3c';
            ctx.fillText(typed, startX, en.y + 1);
          }
          const typedW = ctx.measureText(typed).width;
          ctx.fillStyle = '#f4e9d0';
          ctx.fillText(rest, startX + typedW, en.y + 1);
        }
      }

      // Draw homing bullets
      for (const b of st.bullets) {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.fillStyle = b.color;
        ctx.lineWidth = 4;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        const ang = Math.atan2(b.ty - b.y, b.tx - b.x);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - Math.cos(ang) * 18, b.y - Math.sin(ang) * 18);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw particles
      for (const p of st.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Draw rotating vector ship (#00e5ff)
      ctx.save();
      const recOff = st.recoil * 6;
      ctx.translate(px - Math.cos(st.angle) * recOff, py - Math.sin(st.angle) * recOff);
      ctx.rotate(st.angle + Math.PI / 2);
      ctx.strokeStyle = '#00e5ff';
      ctx.fillStyle = 'rgba(0,229,255,0.16)';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(18, 18);
      ctx.lineTo(0, 9);
      ctx.lineTo(-18, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Thruster glow
      ctx.fillStyle = st.recoil > 0.2 ? '#b6ff3c' : '#ffb000';
      ctx.beginPath();
      ctx.arc(0, 14, 3 + Math.random() * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Error red flash
      if (st.errFlash > 0) {
        ctx.fillStyle = `rgba(255, 46, 151, ${st.errFlash * 0.22})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [area.name, burst, cfg.speedMult, difficulty, endGame, spawnEnemy, syncHud]);

  const comboMult = Math.min(5, 1 + Math.floor(hud.combo / 4));

  return (
    <div className="w-full h-full flex flex-col bg-[#070514] text-[#f4e9d0] font-arcade overflow-hidden relative">
      {/* Main Full-Viewport Canvas Stage */}
      <div ref={wrapRef} className="flex-1 min-h-0 relative w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          className="block w-full h-full touch-none cursor-crosshair"
        />

        {/* CRT scanlines & vignette */}
        <div className="crt-arcade-overlay" />

        {/* Minimal Floating Arcade HUD (leaves pr-36 safe zone for global Sound/SAIR buttons) */}
        <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-start justify-between gap-2 text-[10px] sm:text-xs">
          <div className="flex flex-col gap-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <div className="text-[#ffb000]">
              PONTOS {String(hud.score).padStart(6, '0')}
            </div>
            <div className="flex items-center gap-3 text-[9px] sm:text-[11px]">
              <span className="text-[#b6ff3c]">COMBO x{comboMult}</span>
              <span className="text-[#00e5ff]">
                {endless ? `ABATES ${hud.kills}` : `${hud.kills}/${quota}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <div className="text-[#00e5ff] hidden sm:block">NÍVEL {hud.level}</div>
            <div className="text-[#ff2e97] tracking-widest text-xs sm:text-sm" aria-label={`Vidas: ${hud.lives}`}>
              {'♥'.repeat(Math.max(0, hud.lives))}
            </div>
            <button
              type="button"
              onClick={() => handleKeyInput('PAUSE')}
              aria-label={paused ? 'Retomar jogo' : 'Pausar jogo'}
              className="pointer-events-auto w-8 h-8 rounded-md bg-black/60 border border-[#00e5ff]/60 text-[#00e5ff] hover:bg-[#00e5ff]/20 flex items-center justify-center cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Level Up Banner */}
        {hud.banner && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-20 flex justify-center animate-pop-in">
            <div className="px-6 py-3 border-2 border-[#ffb000] bg-[#070514]/85 text-[#ffb000] text-lg sm:text-2xl drop-shadow-[4px_4px_0_#ff2e97]">
              {hud.banner}
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {paused && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-[#070514]/85 backdrop-blur-xs">
            <h2 className="text-2xl sm:text-4xl text-[#ff2e97] drop-shadow-[3px_3px_0_#4b0f35]">
              PAUSADO
            </h2>
            <p className="text-[10px] sm:text-xs text-[#f4e9d0]/80 max-w-md text-center leading-loose px-4">
              {isMath
                ? 'Digite o resultado da conta nas naves invasoras. Enter confirma ou acerto automático.'
                : 'Digite as letras da palavra nos asteroides para travar a mira e disparar.'}
            </p>
            <button
              type="button"
              onClick={() => handleKeyInput('PAUSE')}
              className="px-6 py-3 border-2 border-[#ffb000] bg-[#171040] text-[#ffb000] hover:bg-[#ffb000] hover:text-[#070514] text-xs cursor-pointer transition-colors"
            >
              CONTINUAR
            </button>
          </div>
        )}

        {/* Bottom Command Prompt + Locked Term Learning Hint */}
        <div className="absolute inset-x-0 bottom-0 z-20 px-3 py-2 bg-gradient-to-t from-[#070514] via-[#070514]/85 to-transparent flex items-end justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-1">
            {hud.lockedDef && (
              <p className="font-mono text-[11px] sm:text-xs text-[#00e5ff] truncate max-w-[75vw]">
                {isMath ? 'ALVO:' : `PISTA (${hud.lockedLabel}):`} {hud.lockedDef}
              </p>
            )}
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-[#b6ff3c]">&gt;</span>
              <span className="text-[#ffb000] tracking-widest min-h-[1.2em]">
                {hud.buf}
                <span className="inline-block w-2.5 h-3.5 bg-[#00e5ff] ml-0.5 align-middle opacity-80" />
              </span>
              {!isMath && hud.lockedLabel && (
                <button
                  type="button"
                  onClick={() => handleKeyInput('UNLOCK')}
                  className="ml-2 px-2 py-0.5 text-[9px] border border-[#ff2e97]/70 text-[#ff2e97] hover:bg-[#ff2e97]/20 cursor-pointer"
                >
                  SOLTAR
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowKb((v) => !v)}
            aria-label={showKb ? 'Ocultar teclado' : 'Mostrar teclado'}
            className="shrink-0 h-8 px-2.5 rounded-md border border-[#3b2d7a] bg-[#171040]/90 text-[#00e5ff] hover:border-[#00e5ff] text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{showKb ? 'OCULTAR' : 'TECLADO'}</span>
          </button>
        </div>
      </div>

      {/* Responsive On-Screen Arcade Keyboard (numeric for Math, QWERTY for Words) */}
      {showKb && (
        <div className="shrink-0 bg-[#0d0a26] border-t-2 border-[#2a1f5c] px-2 py-2 flex flex-col gap-1.5 select-none">
          {isMath ? (
            <>
              <div className="grid grid-cols-5 gap-1.5 max-w-md mx-auto w-full">
                {['1', '2', '3', '4', '5'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleKeyInput(d);
                    }}
                    className="h-11 sm:h-12 rounded-md border-2 border-[#3b2d7a] bg-[#171040] active:bg-[#ffb000] active:text-[#070514] text-[#00e5ff] font-mono text-lg font-bold cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1.5 max-w-md mx-auto w-full">
                {['6', '7', '8', '9', '0'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleKeyInput(d);
                    }}
                    className="h-11 sm:h-12 rounded-md border-2 border-[#3b2d7a] bg-[#171040] active:bg-[#ffb000] active:text-[#070514] text-[#00e5ff] font-mono text-lg font-bold cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-w-md mx-auto w-full">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyInput('DEL');
                  }}
                  className="h-9 rounded-md border-2 border-[#ff2e97]/60 bg-[#171040] active:bg-[#ff2e97] active:text-[#070514] text-[#ff2e97] text-[10px] font-bold cursor-pointer"
                >
                  APAGAR
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyInput('OK');
                  }}
                  className="h-9 rounded-md border-2 border-[#ffb000] bg-[#171040] active:bg-[#ffb000] active:text-[#070514] text-[#ffb000] text-[10px] font-bold cursor-pointer"
                >
                  DISPARAR (OK)
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1 max-w-2xl mx-auto w-full">
              {QWERTY_ROWS.map((row, ri) => (
                <div key={ri} className={`flex justify-center gap-1 ${ri === 1 ? 'px-3' : ''}`}>
                  {ri === 2 && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleKeyInput('UNLOCK');
                      }}
                      className="flex-[1.5] h-10 sm:h-11 rounded-md border-2 border-[#ff2e97]/60 bg-[#171040] active:bg-[#ff2e97] active:text-[#070514] text-[#ff2e97] text-[9px] font-bold cursor-pointer"
                    >
                      SOLTAR
                    </button>
                  )}
                  {row.map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleKeyInput(letter);
                      }}
                      className="flex-1 min-w-0 max-w-[52px] h-10 sm:h-11 rounded-md border-2 border-[#3b2d7a] bg-[#171040] active:bg-[#ffb000] active:text-[#070514] text-[#f4e9d0] font-mono text-base font-bold cursor-pointer"
                    >
                      {letter}
                    </button>
                  ))}
                  {ri === 2 && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleKeyInput('DEL');
                      }}
                      className="flex-[1.5] h-10 sm:h-11 rounded-md border-2 border-[#ffb000]/70 bg-[#171040] active:bg-[#ffb000] active:text-[#070514] text-[#ffb000] text-[9px] font-bold cursor-pointer"
                    >
                      ⌫
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
