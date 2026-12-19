import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps } from '../../types/game';
import { DIFFICULTY_CONFIG, computeStars } from '../../core/utils';
import { sound } from '../../core/audio';
import { QuestionModalOverlay } from '../shared/QuestionModalOverlay';
import { Gem, HelpCircle, Pickaxe, ShieldAlert } from 'lucide-react';

type TileKind = 'gem' | 'vault' | 'rock' | 'empty';

interface Cell {
  id: number;
  kind: TileKind;
  revealed: boolean;
}

function generateBoard(): Cell[] {
  const pool: TileKind[] = [
    ...Array<TileKind>(12).fill('gem'),
    ...Array<TileKind>(5).fill('vault'),
    ...Array<TileKind>(5).fill('rock'),
    ...Array<TileKind>(14).fill('empty'),
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.map((kind, id) => ({ id, kind, revealed: false }));
}

export const MinaEduGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  endless = false,
  onFinish,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const qPool = useMemo(() => questions.slice(0, 6), [questions]);
  const targetGems = difficulty === 'facil' ? 9 : difficulty === 'medio' ? 12 : 14;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [cells, setCells] = useState<Cell[]>(() => generateBoard());
  const [gems, setGems] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [score, setScore] = useState(0);
  const [vaultCellId, setVaultCellId] = useState<number | null>(null);
  const [notice, setNotice] = useState('Escave os blocos da caverna em busca de gemas e cofres!');

  const qCursorRef = useRef(0);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const recordsRef = useRef<AnsweredRecord[]>([]);

  const finishGame = useCallback(
    (completed: boolean, fScore: number, fGems: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const total = Math.max(1, correctRef.current + wrongRef.current);
      onFinish({
        completed,
        score: Math.round(fScore * cfg.scoreMult),
        correctCount: correctRef.current,
        wrongCount: wrongRef.current,
        maxCombo: fGems,
        timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        stars: computeStars(correctRef.current / total, completed),
        records: recordsRef.current,
        bonusLabel: endless
          ? `Arcade Livre · Gemas coletadas: ${fGems}`
          : `Gemas coletadas: ${fGems}/${targetGems}`,
      });
    },
    [cfg.scoreMult, endless, onFinish, targetGems]
  );

  const dig = (cell: Cell) => {
    if (cell.revealed || vaultCellId !== null || finishedRef.current) return;
    if (cell.kind === 'vault') {
      sound.playPowerup();
      setVaultCellId(cell.id);
      setNotice('Cofre de conhecimento encontrado! Responda para abri-lo.');
      return;
    }

    setCells((prev) => prev.map((c) => (c.id === cell.id ? { ...c, revealed: true } : c)));

    if (cell.kind === 'gem') {
      const ng = gems + 1;
      const ns = score + 110;
      setGems(ng);
      setScore(ns);
      setNotice('Gema preciosa encontrada! +110 pts');
      sound.playCoin();
      if (ng >= targetGems && !endless) {
        window.setTimeout(() => finishGame(true, ns + 200, ng), 550);
      } else if (endless && ng % targetGems === 0) {
        setScore(ns + 200);
        setNotice('Camada esgotada! +200 pts — Nova caverna liberada!');
        sound.playVictory();
        window.setTimeout(() => setCells(generateBoard()), 550);
      }
    } else if (cell.kind === 'rock') {
      const nl = lives - 1;
      setLives(nl);
      setNotice('Desmoronamento! Você perdeu 1 energia.');
      sound.playExplosion();
      if (nl <= 0) {
        window.setTimeout(() => finishGame(false, score, gems), 650);
      }
    } else {
      setScore((s) => s + 20);
      setNotice('Área segura escavada (+20 pts). Continue!');
      sound.playKeyTick();
    }
  };

  const handleResolveVault = (correct: boolean, rec: AnsweredRecord) => {
    const cid = vaultCellId;
    setVaultCellId(null);
    qCursorRef.current += 1;
    recordsRef.current.push(rec);
    setCells((prev) => prev.map((c) => (c.id === cid ? { ...c, revealed: true } : c)));

    if (correct) {
      correctRef.current += 1;
      const ng = gems + 2;
      const ns = score + 240;
      setGems(ng);
      setScore(ns);
      setNotice('Cofre aberto! +2 gemas e +240 pts!');
      sound.playCorrect();
      if (ng >= targetGems && !endless) {
        window.setTimeout(() => finishGame(true, ns + 200, ng), 550);
      } else if (endless && Math.floor(ng / targetGems) > Math.floor(gems / targetGems)) {
        setScore(ns + 200);
        setNotice('Camada esgotada! +200 pts — Nova caverna liberada!');
        sound.playVictory();
        window.setTimeout(() => setCells(generateBoard()), 550);
      }
    } else {
      wrongRef.current += 1;
      const nl = lives - 1;
      setLives(nl);
      setNotice('Código errado! O cofre travou e custou 1 energia.');
      sound.playWrong();
      if (nl <= 0) {
        window.setTimeout(() => finishGame(false, score, gems), 650);
      }
    }
  };

  const activeQ = vaultCellId !== null ? qPool[qCursorRef.current % qPool.length] : null;

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden font-arcade p-3 pt-12"
      style={{
        background: 'radial-gradient(circle at center, #3b2a1a 0%, #1c1410 48%, #090706 100%)',
      }}
    >
      {/* Minimal Floating Top HUD */}
      <div className="pointer-events-none fixed top-2.5 left-3 right-36 z-20 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[#ffb000]">PTS {String(score).padStart(5, '0')}</span>
          <span className="text-[#00e5ff] inline-flex items-center gap-1">
            <Gem className="w-3.5 h-3.5" /> {endless ? gems : `${gems}/${targetGems}`}
          </span>
        </div>
        <div className="text-[#ff2e97] tracking-widest">
          {'♥'.repeat(Math.max(0, lives))}
        </div>
      </div>

      {/* Notice Strip */}
      <p className="font-sans text-xs sm:text-sm text-amber-200/90 text-center mb-3 max-w-md px-3">
        {notice}
      </p>

      {/* Large Crisp 6×6 Excavation Cavern Grid */}
      <div className="w-full max-w-[min(86vw,70dvh)] aspect-square grid grid-cols-6 gap-2 sm:gap-2.5 p-3 rounded-2xl bg-black/55 border-2 border-amber-700/60 shadow-[0_0_60px_rgba(245,158,11,0.18)]">
        {cells.map((c) => {
          if (!c.revealed) {
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => dig(c)}
                className="rounded-xl border-2 border-stone-600/80 bg-gradient-to-br from-stone-700 to-stone-900 hover:border-amber-400 hover:from-stone-600 flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-inner"
              >
                <Pickaxe className="w-5 h-5 sm:w-6 sm:h-6 text-stone-400/75" />
              </button>
            );
          }
          if (c.kind === 'gem') {
            return (
              <div
                key={c.id}
                className="rounded-xl border-2 border-cyan-400 bg-cyan-950/80 flex items-center justify-center shadow-[0_0_18px_rgba(0,229,255,0.45)] animate-pop-in"
              >
                <Gem className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-300" />
              </div>
            );
          }
          if (c.kind === 'vault') {
            return (
              <div
                key={c.id}
                className="rounded-xl border-2 border-amber-400 bg-amber-950/80 flex items-center justify-center shadow-[0_0_18px_rgba(255,176,0,0.45)] animate-pop-in"
              >
                <HelpCircle className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300" />
              </div>
            );
          }
          if (c.kind === 'rock') {
            return (
              <div
                key={c.id}
                className="rounded-xl border-2 border-rose-500 bg-rose-950/80 flex items-center justify-center animate-shake"
              >
                <ShieldAlert className="w-6 h-6 sm:w-7 sm:h-7 text-rose-400" />
              </div>
            );
          }
          return (
            <div
              key={c.id}
              className="rounded-xl border border-stone-800 bg-stone-950/60"
            />
          );
        })}
      </div>

      {activeQ && (
        <QuestionModalOverlay
          question={activeQ}
          difficulty={difficulty}
          title="Cofre Subterrâneo!"
          subtitle={`Acerte o código de ${area.name} para extrair +2 gemas!`}
          accentColor="#ffb000"
          onResolve={handleResolveVault}
        />
      )}
    </div>
  );
};
