import React, { useMemo, useRef, useState } from 'react';
import {
  ActiveSession,
  Difficulty,
  GameEngineProps,
  GameEngineResult,
  GameModeId,
} from '../types/game';
import { ACHIEVEMENTS, AREAS, GAME_MODES } from '../data/meta';
import { selectQuestions, selectShuffledTerms } from '../data/questions';
import { DIFFICULTY_CONFIG, formatTime } from '../core/utils';
import { sound } from '../core/audio';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';

// 12 Special engines
import { KnowledgeRacingGame } from './special/KnowledgeRacingGame';
import { TowerDefenseGame } from './special/TowerDefenseGame';
import { BossBattleGame } from './special/BossBattleGame';
import { LaRataAladaGame } from './special/LaRataAladaGame';
import { PlatformerGame } from './special/PlatformerGame';
import { SpaceInvadersGame } from './special/SpaceInvadersGame';
import { PacManiaGame } from './special/PacManiaGame';
import { TetrisQuizGame } from './special/TetrisQuizGame';
import { MysteryQuestGame } from './special/MysteryQuestGame';
import { SimonEduGame } from './special/SimonEduGame';
import { ArkanoidEduGame } from './special/ArkanoidEduGame';
import { MinaEduGame } from './special/MinaEduGame';

// 32 Normal engines
import {
  GameShowGame,
  ParSemParGame,
  QuestionarioGame,
  RiscoRecompensaGame,
  VerdadeiroFalsoGame,
} from './normal/QuizFamilyGames';
import {
  AnagramaGame,
  CacaPalavrasGame,
  CompleteFraseGame,
  DesembaralheGame,
  DigiteRespostaGame,
  ForcaGame,
  PalavrasCruzadasGame,
  SoletrandoGame,
} from './normal/WordGames';
import {
  AssistaMemorizeGame,
  AssociacaoGame,
  ClassificacaoGame,
  ClassificacaoRapidaGame,
  CombineParesGame,
  FlashcardsGame,
  OrdemClassificacaoGame,
  VirePecasGame,
} from './normal/MatchMemoryGames';
import {
  AbraCaixaGame,
  AviaoGame,
  CartasAleatoriasGame,
  EstouraBaloesGame,
  FrutasVoadorasGame,
  GeradorMatematicoGame,
  LabirintoRapidoGame,
  RoletaGame,
  ToupeirasGame,
} from './normal/ChanceActionGames';
import { ImagemLegendaGame, QuizRevelacaoGame } from './normal/VisualDiagramGames';

const ENGINE_MAP: Record<GameModeId, React.ComponentType<GameEngineProps>> = {
  'knowledge-racing': KnowledgeRacingGame,
  'tower-defense': TowerDefenseGame,
  'boss-battle': BossBattleGame,
  'investigacao-digital': LaRataAladaGame,
  platformer: PlatformerGame,
  'space-invaders': SpaceInvadersGame,
  'pac-mania': PacManiaGame,
  'tetris-quiz': TetrisQuizGame,
  'mystery-quest': MysteryQuestGame,
  'simon-edu': SimonEduGame,
  'arkanoid-edu': ArkanoidEduGame,
  'mina-edu': MinaEduGame,
  questionario: QuestionarioGame,
  'verdadeiro-falso': VerdadeiroFalsoGame,
  'game-show': GameShowGame,
  'risco-recompensa': RiscoRecompensaGame,
  'par-sem-par': ParSemParGame,
  anagrama: AnagramaGame,
  desembaralhe: DesembaralheGame,
  'complete-frase': CompleteFraseGame,
  'digite-resposta': DigiteRespostaGame,
  forca: ForcaGame,
  soletrando: SoletrandoGame,
  'caca-palavras': CacaPalavrasGame,
  'palavras-cruzadas': PalavrasCruzadasGame,
  associacao: AssociacaoGame,
  'combine-pares': CombineParesGame,
  classificacao: ClassificacaoGame,
  'classificacao-rapida': ClassificacaoRapidaGame,
  'ordem-classificacao': OrdemClassificacaoGame,
  flashcards: FlashcardsGame,
  'assista-memorize': AssistaMemorizeGame,
  'vire-pecas': VirePecasGame,
  roleta: RoletaGame,
  'abra-caixa': AbraCaixaGame,
  'cartas-aleatorias': CartasAleatoriasGame,
  'estoura-baloes': EstouraBaloesGame,
  toupeiras: ToupeirasGame,
  'frutas-voadoras': FrutasVoadorasGame,
  aviao: AviaoGame,
  'labirinto-rapido': LabirintoRapidoGame,
  'gerador-matematico': GeradorMatematicoGame,
  'imagem-legenda': ImagemLegendaGame,
  'quiz-revelacao': QuizRevelacaoGame,
};

interface Props {
  session: ActiveSession;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onCommitResult: (
    difficulty: Difficulty,
    result: GameEngineResult
  ) => { scoreDelta: number; coinsEarned: number; newAchievements: string[] };
  onExit: () => void;
  onNextStage?: () => void;
}

export const GameRunner: React.FC<Props> = ({
  session,
  sfxEnabled,
  onToggleSfx,
  onCommitResult,
  onExit,
  onNextStage,
}) => {
  const { stage, isPractice, customQuestions, presetDifficulty, endless } = session;
  const area = AREAS[stage.area];
  const modeMeta = GAME_MODES[stage.mode];
  const [phase, setPhase] = useState<'briefing' | 'playing' | 'result'>('briefing');
  const [difficulty, setDifficulty] = useState<Difficulty>(
    presetDifficulty ?? (modeMeta.highDifficulty ? 'dificil' : 'medio')
  );
  const [runKey, setRunKey] = useState(1);
  const [arcadeRound, setArcadeRound] = useState(1);
  const [arcadeLives, setArcadeLives] = useState<number>(DIFFICULTY_CONFIG[presetDifficulty ?? (modeMeta.highDifficulty ? 'dificil' : 'medio')].lives);
  const [roundToast, setRoundToast] = useState<string | null>(null);
  const arcadeAccumRef = useRef<{
    score: number;
    correct: number;
    wrong: number;
    maxCombo: number;
    timeSec: number;
    records: GameEngineResult['records'];
  }>({ score: 0, correct: 0, wrong: 0, maxCombo: 0, timeSec: 0, records: [] });
  const [result, setResult] = useState<GameEngineResult | null>(null);
  const [commitInfo, setCommitInfo] = useState<{
    scoreDelta: number;
    coinsEarned: number;
    newAchievements: string[];
  } | null>(null);

  const questions = useMemo(() => {
    if (customQuestions && customQuestions.length > 0) return customQuestions;
    return selectQuestions(stage.area, stage.unitNumber || null, difficulty, 24);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id, difficulty, runKey, customQuestions]);

  const terms = useMemo(() => selectShuffledTerms(stage.area), [stage.area, runKey]);
  const Engine = ENGINE_MAP[stage.mode];

  const handleFinish = (res: GameEngineResult) => {
    // In Arcade Livre mode (endless), keep the player INSIDE their chosen game while lives remain!
    // Engines with native internal lives (all special games + DigiteResposta/GeradorMatematico) only call
    // onFinish(completed: false) when their lives actually reach 0.
    // Normal engines without native endless loops trigger a new round seamlessly until arcadeLives reach 0.
    const acc = arcadeAccumRef.current;
    if (endless) {
      acc.score += res.score;
      acc.correct += res.correctCount;
      acc.wrong += res.wrongCount;
      acc.maxCombo = Math.max(acc.maxCombo, res.maxCombo);
      acc.timeSec += res.timeSec;
      acc.records = [...acc.records, ...res.records];

      // Continue to the next round automatically whenever a round is won (completed: true)
      // OR when a non-special normal game ends a round failed but Arcade lives remain!
      const isNativeEndless = modeMeta.isSpecial || stage.mode === 'digite-resposta' || stage.mode === 'gerador-matematico';
      if (res.completed) {
        sound.playVictory();
        const nextRound = arcadeRound + 1;
        setArcadeRound(nextRound);
        setRoundToast(`RODADA ${arcadeRound} COMPLETA! +${res.score} PTS · INICIANDO RODADA ${nextRound}`);
        window.setTimeout(() => setRoundToast(null), 1800);
        setRunKey((k) => k + 1);
        return;
      }

      if (!isNativeEndless && arcadeLives > 1) {
        const nextLives = arcadeLives - 1;
        setArcadeLives(nextLives);
        const nextRound = arcadeRound + 1;
        setArcadeRound(nextRound);
        sound.playWrong();
        setRoundToast(`-1 VIDA (${nextLives} RESTANTES) · NOVA RODADA ${nextRound}!`);
        window.setTimeout(() => setRoundToast(null), 1800);
        setRunKey((k) => k + 1);
        return;
      }

      const merged: GameEngineResult = {
        completed: false,
        score: acc.score,
        correctCount: acc.correct,
        wrongCount: acc.wrong,
        maxCombo: acc.maxCombo,
        timeSec: Math.max(1, acc.timeSec),
        stars: res.stars,
        records: acc.records,
        bonusLabel: `Arcade Livre · ${arcadeRound} rodada(s) jogada(s)`,
      };
      setResult(merged);
      const info = onCommitResult(difficulty, merged);
      setCommitInfo(info);
      setPhase('result');
      sound.playDefeat();
      return;
    }

    setResult(res);
    const info = onCommitResult(difficulty, res);
    setCommitInfo(info);
    setPhase('result');
    if (res.completed) sound.playVictory();
    else sound.playDefeat();
  };

  const restart = () => {
    sound.playClick();
    arcadeAccumRef.current = { score: 0, correct: 0, wrong: 0, maxCombo: 0, timeSec: 0, records: [] };
    setArcadeRound(1);
    setArcadeLives(DIFFICULTY_CONFIG[difficulty].lives);
    setRoundToast(null);
    setResult(null);
    setCommitInfo(null);
    setRunKey((k) => k + 1);
    setPhase('playing');
  };

  const IMMERSIVE_NORMAL_MODES = new Set<GameModeId>([
    'estoura-baloes',
    'toupeiras',
    'frutas-voadoras',
    'aviao',
    'labirinto-rapido',
  ]);
  const isImmersiveSpecial =
    (modeMeta.isSpecial || IMMERSIVE_NORMAL_MODES.has(stage.mode)) && phase === 'playing';

  if (isImmersiveSpecial) {
    return (
      <div className="fixed inset-0 z-40 w-screen h-[100dvh] bg-[#070514] text-[#F4E9D0] overflow-hidden select-none">
        {/* Minimal floating top-right exit & audio controls so 100% of the screen belongs to the game */}
        <div className="fixed top-2 right-2 z-50 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={sfxEnabled ? 'Desativar som' : 'Ativar som'}
            className="w-9 h-9 rounded-lg bg-black/55 hover:bg-black/80 border border-white/20 text-white/85 hover:text-white flex items-center justify-center backdrop-blur-xs cursor-pointer transition-colors"
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onExit();
            }}
            aria-label="Sair da fase"
            className="h-9 px-3 rounded-lg bg-black/55 hover:bg-rose-950/90 border border-white/20 hover:border-rose-400 text-white/90 hover:text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-xs cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> SAIR
          </button>
        </div>

        <Engine
          key={`${stage.id}-${runKey}`}
          area={area}
          stageTitle={stage.title}
          difficulty={difficulty}
          questions={questions}
          terms={terms}
          onFinish={handleFinish}
          onExit={onExit}
          endless={Boolean(endless)}
        />
        {roundToast && (
          <div className="pointer-events-none fixed top-14 inset-x-0 z-50 flex justify-center px-3 animate-pop-in">
            <div className="px-4 py-2 rounded-xl bg-[#070514]/90 border-2 border-[#b6ff3c] text-[#b6ff3c] font-arcade text-[10px] sm:text-xs shadow-2xl">
              {roundToast}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${
        modeMeta.isSpecial && phase === 'briefing'
          ? 'bg-[#070514] text-[#F4E9D0]'
          : 'bg-[#F6F8FB] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Compact Game Top Bar */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 h-14 border-b ${
          modeMeta.isSpecial && phase === 'briefing'
            ? 'bg-[#0B0820]/95 border-indigo-900/60 text-white'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onExit();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" /> Sair
        </button>

        <div className="text-center truncate">
          <p className="font-display font-bold text-sm sm:text-base truncate">{stage.title}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {area.name} · {modeMeta.name}{' '}
            {session.isReview ? '· Revisão' : isPractice ? '· Modo Treino' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSfx}
          aria-label={sfxEnabled ? 'Desativar som' : 'Ativar som'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6">
        {phase === 'briefing' && (
          <div
            className={`max-w-xl mx-auto rounded-3xl border-2 p-6 sm:p-8 flex flex-col gap-5 animate-pop-in ${
              modeMeta.isSpecial
                ? 'bg-[#0D0A26] border-cyan-500/40 shadow-[0_0_60px_rgba(255,46,151,0.18)] text-[#F4E9D0] mt-6'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div>
              <p
                className={`text-xs font-semibold ${
                  modeMeta.isSpecial ? 'text-cyan-300 font-mono uppercase' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {area.name} · {modeMeta.category} {stage.unitNumber ? `· Unidade ${stage.unitNumber}` : ''}
              </p>
              <h1
                className={`font-bold mt-1 text-balance ${
                  modeMeta.isSpecial
                    ? 'font-arcade text-lg sm:text-2xl leading-relaxed text-[#FFB000] drop-shadow-[3px_3px_0_#FF2E97]'
                    : 'font-display text-2xl sm:text-3xl'
                }`}
              >
                {stage.title}
              </h1>
              <p
                className={`text-sm mt-2.5 leading-relaxed ${
                  modeMeta.isSpecial ? 'text-slate-200' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {stage.mode === 'space-invaders'
                  ? area.id === 'matematica'
                    ? 'Naves invasoras trazem contas matemáticas. Digite o resultado numérico para mirar e abatê-las antes que alcancem sua base!'
                    : `Asteroides trazem termos essenciais de ${area.name}. Digite cada letra para disparar e destruir a palavra enquanto revisa sua definição!`
                  : modeMeta.description}
              </p>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm py-3 border-y ${
                modeMeta.isSpecial ? 'border-indigo-900/70' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <p className={`font-bold mb-0.5 ${modeMeta.isSpecial ? 'text-amber-300' : 'text-slate-800 dark:text-slate-100'}`}>
                  Objetivo
                </p>
                <p className={modeMeta.isSpecial ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'}>
                  {modeMeta.objective}
                </p>
              </div>
              <div>
                <p className={`font-bold mb-0.5 ${modeMeta.isSpecial ? 'text-cyan-300' : 'text-slate-800 dark:text-slate-100'}`}>
                  Controles
                </p>
                <p className={modeMeta.isSpecial ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'}>
                  {stage.mode === 'space-invaders'
                    ? area.id === 'matematica'
                      ? 'Teclado numérico ou teclas na tela · Enter confirma · Backspace apaga.'
                      : 'Teclado A-Z ou teclado virtual na tela · Clique no asteroide para mirar · ESC solta.'
                    : modeMeta.controls}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className={`text-xs font-bold ${modeMeta.isSpecial ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
                  Escolha a dificuldade
                </p>
                {modeMeta.highDifficulty && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    Alta Dificuldade · Reflexo Rápido
                  </span>
                )}
              </div>
              <div className={`grid gap-2.5 ${modeMeta.highDifficulty ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {((modeMeta.highDifficulty ? ['medio', 'dificil'] : ['facil', 'medio', 'dificil']) as Difficulty[]).map((d) => {
                  const c = DIFFICULTY_CONFIG[d];
                  const active = difficulty === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setDifficulty(d);
                        setArcadeLives(DIFFICULTY_CONFIG[d].lives);
                        sound.playClick();
                      }}
                      style={
                        active
                          ? modeMeta.isSpecial
                            ? { borderColor: '#00E5FF', backgroundColor: 'rgba(0,229,255,0.14)' }
                            : { borderColor: area.color, backgroundColor: area.softBg }
                          : undefined
                      }
                      className={`p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        active
                          ? modeMeta.isSpecial
                            ? 'text-white'
                            : 'dark:bg-slate-800'
                          : modeMeta.isSpecial
                            ? 'border-indigo-900 bg-black/30 hover:border-indigo-600 text-slate-200'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <p className={`font-display font-bold text-sm ${modeMeta.isSpecial ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        {c.label}
                      </p>
                      <p className={`text-[11px] font-mono mt-0.5 ${modeMeta.isSpecial ? 'text-amber-300' : 'text-slate-600 dark:text-slate-300'}`}>
                        {c.scoreMult}× pts
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className={`text-xs mt-2 ${modeMeta.isSpecial ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
                {DIFFICULTY_CONFIG[difficulty].subtitle}
              </p>
            </div>

            {isPractice && (
              <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3.5 py-2">
                {session.isReview
                  ? 'Sessão de Revisão: acertos removem questões da sua fila de reforço e rendem XP diário, sem alterar o ranking da trilha.'
                  : endless
                    ? 'Modo Arcade Livre: jogue sem limite de fases até perder todas as vidas ou decidir sair!'
                    : 'Modo Treino: jogue livremente para praticar. Apenas fases da trilha alteram o progresso da campanha e o ranking da área.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setArcadeLives(DIFFICULTY_CONFIG[difficulty].lives);
                setArcadeRound(1);
                arcadeAccumRef.current = { score: 0, correct: 0, wrong: 0, maxCombo: 0, timeSec: 0, records: [] };
                setPhase('playing');
              }}
              style={
                modeMeta.isSpecial
                  ? { backgroundColor: '#FFB000', borderBottomColor: '#B45309', color: '#070514' }
                  : { backgroundColor: area.color, borderBottomColor: area.lipColor, color: '#FFFFFF' }
              }
              className={`btn-tactile w-full py-3.5 rounded-xl font-extrabold text-base border-b-4 inline-flex items-center justify-center gap-2 cursor-pointer ${
                modeMeta.isSpecial ? 'font-arcade text-xs sm:text-sm py-4' : 'font-display'
              }`}
            >
              <Play className="w-5 h-5 fill-current" /> {modeMeta.isSpecial ? 'JOGAR TELA CHEIA' : 'Iniciar fase'}
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-3">
            {endless && (
              <div className="max-w-2xl mx-auto flex items-center justify-between px-4 py-2 rounded-xl bg-slate-900 text-white font-mono text-xs border border-slate-700">
                <span className="text-amber-300 font-bold">ARCADE LIVRE · RODADA {arcadeRound}</span>
                <span className="text-rose-400 tracking-widest">
                  {stage.mode === 'digite-resposta' || stage.mode === 'gerador-matematico'
                    ? 'VIDAS NO JOGO'
                    : '♥'.repeat(Math.max(0, arcadeLives))}
                </span>
              </div>
            )}
            {roundToast && (
              <div className="max-w-2xl mx-auto px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-emerald-800 dark:text-emerald-200 font-bold text-xs text-center animate-pop-in">
                {roundToast}
              </div>
            )}
            <Engine
              key={`${stage.id}-${runKey}`}
              area={area}
              stageTitle={stage.title}
              difficulty={difficulty}
              questions={questions}
              terms={terms}
              onFinish={handleFinish}
              onExit={onExit}
              endless={Boolean(endless)}
            />
          </div>
        )}

        {phase === 'result' && result && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5 animate-pop-in">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center">
              <div className="flex justify-center gap-2 mb-3">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-10 h-10 ${
                      result.stars >= n ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <h2 className="font-display font-bold text-3xl">
                {result.completed ? 'Fase concluída!' : 'Quase lá — tente novamente'}
              </h2>
              {result.bonusLabel && (
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{result.bonusLabel}</p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 font-mono tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">PONTUAÇÃO</p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white">{result.score}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">ACERTOS</p>
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {result.correctCount}/{result.correctCount + result.wrongCount}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">TEMPO</p>
                  <p className="text-xl font-bold">{formatTime(result.timeSec)}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">MOEDAS</p>
                  <p className="text-xl font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                    <Coins className="w-4 h-4" /> +{commitInfo?.coinsEarned ?? 0}
                  </p>
                </div>
              </div>

              {!isPractice && commitInfo && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                  {commitInfo.scoreDelta > 0
                    ? `Novo recorde! +${commitInfo.scoreDelta} pontos adicionados à sua pontuação válida de ${area.name}.`
                    : 'Você já possui uma pontuação igual ou maior nesta fase — apenas melhorias superam o recorde salvo.'}
                </p>
              )}

              {commitInfo && commitInfo.newAchievements.length > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200 inline-flex flex-wrap items-center justify-center gap-2">
                  <Award className="w-4 h-4" />
                  Nova conquista:{' '}
                  {commitInfo.newAchievements
                    .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
                    .filter(Boolean)
                    .join(', ')}
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={restart}
                  className="px-5 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-700 font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-4 h-4" /> Jogar novamente
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-display font-bold text-sm cursor-pointer hover:opacity-90"
                >
                  Voltar ao mapa
                </button>
                {result.completed && !isPractice && onNextStage && (
                  <button
                    type="button"
                    onClick={onNextStage}
                    style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                    className="btn-tactile px-6 py-3 rounded-xl text-white font-display font-bold text-sm border-b-4 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Próxima fase <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Educational Feedback & Explanations */}
            {result.records.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5">
                <h3 className="font-display font-bold text-lg mb-3">Revisão e explicações</h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {result.records.map((rec, i) => (
                    <div key={i} className="py-3 first:pt-0 last:pb-0 flex items-start gap-2.5 text-sm">
                      {rec.correct ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{rec.enunciado}</p>
                        {!rec.correct && (
                          <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">
                            Sua resposta: {rec.selectedLabel} · Correta: {rec.correctLabel}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {rec.explicacao}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
