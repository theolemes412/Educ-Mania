import React, { useMemo, useState } from 'react';
import { AREA_LIST, AREAS, GAME_MODES } from '../data/meta';
import { TRAILS_BY_AREA, findNextPlayableStage, getAllStagesInArea } from '../data/trails';
import { computeAreaStats, isStageUnlocked } from '../core/storage';
import { sound } from '../core/audio';
import { MascotAvatar } from '../components/MascotAvatar';
import { AreaId, TrailStage, TrailUnit, UserProfile } from '../types/game';
import {
  BookOpen,
  Calculator,
  Check,
  Coins,
  Cpu,
  Crown,
  Gamepad2,
  Gift,
  Globe,
  HeartPulse,
  Lock,
  Play,
  RotateCcw,
  Star,
  X,
  Zap,
} from 'lucide-react';

const AREA_ICONS: Record<AreaId, React.ComponentType<{ className?: string }>> = {
  tecnologia: Cpu,
  'conhecimentos-gerais': Globe,
  matematica: Calculator,
  saude: HeartPulse,
};

// Sinuous alternating X offsets (pixels from center) inside a 320px corridor
const NODE_OFFSETS = [0, -56, -86, -42, 34, 82, 46, 0];
const ROW_HEIGHT = 112;
const TOP_PAD = 56;
const CORRIDOR_WIDTH = 340;
const CENTER_X = CORRIDOR_WIDTH / 2;

interface TrailMapProps {
  user: UserProfile;
  areaId: AreaId;
  onChangeArea: (area: AreaId) => void;
  onSelectStage: (stage: TrailStage) => void;
  onOpenChest: (stage: TrailStage) => void;
  onStartUnitReview: (unit: TrailUnit) => void;
}

export const TrailMapView: React.FC<TrailMapProps> = ({
  user,
  areaId,
  onChangeArea,
  onSelectStage,
  onOpenChest,
  onStartUnitReview,
}) => {
  const [inspectUnit, setInspectUnit] = useState<TrailUnit | null>(null);
  const [selectedStage, setSelectedStage] = useState<TrailStage | null>(null);

  const area = AREAS[areaId];
  const units = TRAILS_BY_AREA[areaId];
  const allStages = useMemo(() => getAllStagesInArea(areaId), [areaId]);
  const stats = useMemo(() => computeAreaStats(user, areaId), [user, areaId]);

  const playableTotal = useMemo(() => allStages.filter((s) => s.kind !== 'chest').length, [allStages]);
  const chestTotal = useMemo(() => allStages.filter((s) => s.kind === 'chest').length, [allStages]);
  const chestsOpenedInArea = useMemo(
    () => allStages.filter((s) => s.kind === 'chest' && user.openedChests.includes(s.id)).length,
    [allStages, user.openedChests]
  );

  const completedSet = useMemo(
    () => new Set(Object.entries(user.stageProgress).filter(([, p]) => p.completed).map(([k]) => k)),
    [user.stageProgress]
  );
  const openedChestSet = useMemo(() => new Set(user.openedChests), [user.openedChests]);

  const nextStage = useMemo(
    () => findNextPlayableStage(areaId, completedSet, openedChestSet),
    [areaId, completedSet, openedChestSet]
  );

  const handleNodeClick = (stage: TrailStage, unlocked: boolean) => {
    if (!unlocked) {
      sound.playWrong();
      return;
    }
    if (stage.kind === 'chest') {
      if (!openedChestSet.has(stage.id)) {
        onOpenChest(stage);
      }
      return;
    }
    sound.playClick();
    setSelectedStage(stage);
  };

  const progressPct = playableTotal > 0 ? Math.round((stats.completedStages / playableTotal) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto pb-16">
      {/* Area Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
        {AREA_LIST.map((a) => {
          const Icon = AREA_ICONS[a.id];
          const active = a.id === areaId;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedStage(null);
                onChangeArea(a.id);
              }}
              style={
                active
                  ? { backgroundColor: a.color, borderBottomColor: a.lipColor, color: '#FFFFFF' }
                  : undefined
              }
              className={`btn-tactile px-3 py-2.5 rounded-xl text-xs sm:text-sm font-display font-bold border-b-4 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                active
                  ? ''
                  : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{a.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Area summary header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-950 dark:text-white">
              Trilha de {area.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
              {stats.score.toLocaleString('pt-BR')} pts válidos · {stats.stars}/{playableTotal * 3} estrelas · {stats.completedStages}/{playableTotal} fases · {chestsOpenedInArea}/{chestTotal} baús
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (nextStage.kind === 'chest' && !openedChestSet.has(nextStage.id)) {
                onOpenChest(nextStage);
              } else {
                sound.playClick();
                onSelectStage(nextStage);
              }
            }}
            style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
            className="btn-tactile px-4 py-2.5 rounded-xl border-b-4 text-white font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            {nextStage.kind === 'chest' ? 'Abrir próximo baú' : 'Continuar'}
          </button>
        </div>
        <div className="mt-3.5 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            style={{ width: `${progressPct}%`, backgroundColor: area.color }}
            className="h-full rounded-full transition-all duration-300"
          />
        </div>
        {user.settings.unlockAllPractice && (
          <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
            Modo explorador ativo: todas as fases da trilha estão liberadas para navegação livre.
          </p>
        )}
      </div>

      {/* Units with sinuous vertical paths */}
      <div className="flex flex-col gap-8">
        {units.map((unit) => {
          const unitPlayable = unit.stages.filter((s) => s.kind !== 'chest');
          const unitDone = unitPlayable.filter((s) => completedSet.has(s.id)).length;
          const svgHeight = TOP_PAD + (unit.stages.length - 1) * ROW_HEIGHT + 72;

          // Build smooth SVG cubic bezier connector path between nodes
          const points = unit.stages.map((_, idx) => ({
            x: CENTER_X + (NODE_OFFSETS[idx % NODE_OFFSETS.length] ?? 0),
            y: TOP_PAD + idx * ROW_HEIGHT,
          }));
          let pathD = '';
          points.forEach((pt, idx) => {
            if (idx === 0) {
              pathD = `M ${pt.x} ${pt.y}`;
            } else {
              const prev = points[idx - 1];
              const midY = (prev.y + pt.y) / 2;
              pathD += ` C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
            }
          });

          const mascotOnRight = unit.number % 2 === 1;
          const unitStars = unitPlayable.reduce((acc, s) => acc + (user.stageProgress[s.id]?.bestStars ?? 0), 0);

          return (
            <section key={unit.id} className="flex flex-col items-center">
              {/* Vivid Duolingo-inspired Unit Banner */}
              <div
                style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                className="w-full rounded-2xl border-b-4 text-white flex items-stretch overflow-hidden"
              >
                <div className="flex-1 px-5 py-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/85 tabular-nums">
                    Unidade {unit.number} · {unitDone}/{unitPlayable.length} concluídas
                  </p>
                  <h2 className="font-display font-extrabold text-lg sm:text-xl leading-snug mt-0.5">
                    {unit.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setInspectUnit(unit);
                  }}
                  aria-label={`Detalhes da Unidade ${unit.number}`}
                  className="px-4 sm:px-5 border-l-2 border-black/15 hover:bg-black/10 transition-colors flex items-center justify-center gap-1.5 font-display font-bold text-xs sm:text-sm cursor-pointer shrink-0"
                >
                  <BookOpen className="w-5 h-5" />
                  <span className="hidden sm:inline">Detalhes</span>
                </button>
              </div>

              {/* Sinuous corridor */}
              <div
                style={{ width: CORRIDOR_WIDTH, height: svgHeight }}
                className="relative max-w-full mt-2 select-none"
              >
                {/* Connecting curved path */}
                <svg
                  width={CORRIDOR_WIDTH}
                  height={svgHeight}
                  viewBox={`0 0 ${CORRIDOR_WIDTH} ${svgHeight}`}
                  className="absolute inset-0 pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="2 16"
                    className="text-slate-300 dark:text-slate-700"
                  />
                </svg>

                {/* Mascot peeking beside the sinuous path */}
                <div
                  style={{
                    top: TOP_PAD + ROW_HEIGHT * 2.1,
                    left: mascotOnRight ? undefined : 8,
                    right: mascotOnRight ? 8 : undefined,
                  }}
                  className="absolute flex flex-col items-center pointer-events-none"
                >
                  <MascotAvatar
                    size={72}
                    mood={unitDone === unitPlayable.length ? 'excited' : unitDone > 0 ? 'happy' : 'thinking'}
                    config={{ ...user.avatar, color: area.color, bg: area.softBg }}
                    className="animate-float-gentle"
                  />
                  <div className="flex items-center gap-0.5 mt-1">
                    {[1, 2, 3].map((threshold) => (
                      <Star
                        key={threshold}
                        className={`w-3.5 h-3.5 ${
                          unitStars >= threshold * Math.ceil(unitPlayable.length)
                            ? 'fill-amber-400 text-amber-500'
                            : 'fill-slate-200 text-slate-300 dark:fill-slate-800 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Stage nodes */}
                {unit.stages.map((stage, idx) => {
                  const pt = points[idx];
                  const unlocked = isStageUnlocked(user, allStages, stage);
                  const prog = user.stageProgress[stage.id];
                  const isChest = stage.kind === 'chest';
                  const chestOpened = isChest && openedChestSet.has(stage.id);
                  const completed = isChest ? chestOpened : Boolean(prog?.completed);
                  const isCurrent = stage.id === nextStage.id && unlocked && !completed;

                  let bgColor = '#E2E8F0';
                  let lipColor = '#CBD5E1';
                  let iconColor = 'text-slate-400 dark:text-slate-500';
                  if (unlocked) {
                    iconColor = 'text-white';
                    if (isChest) {
                      bgColor = chestOpened ? '#CBD5E1' : '#F59E0B';
                      lipColor = chestOpened ? '#94A3B8' : '#B45309';
                      if (chestOpened) iconColor = 'text-slate-500';
                    } else if (stage.kind === 'boss') {
                      bgColor = completed ? '#D97706' : '#DC2626';
                      lipColor = completed ? '#92400E' : '#991B1B';
                    } else if (stage.kind === 'special') {
                      bgColor = '#6D28D9';
                      lipColor = '#4C1D95';
                    } else {
                      bgColor = area.color;
                      lipColor = area.lipColor;
                    }
                  }

                  const size = stage.kind === 'boss' ? 80 : 72;
                  const modeShort = GAME_MODES[stage.mode].shortName;

                  return (
                    <div
                      key={stage.id}
                      style={{
                        left: pt.x,
                        top: pt.y,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute flex flex-col items-center z-10"
                    >
                      {isCurrent && (
                        <div className="mb-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 shadow-sm text-[11px] font-display font-extrabold uppercase tracking-wide text-slate-900 dark:text-white whitespace-nowrap animate-bounce-subtle">
                          {isChest ? 'Abrir baú' : 'Começar'}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleNodeClick(stage, unlocked)}
                        aria-label={`${stage.title} — ${modeShort}${unlocked ? '' : ' (bloqueada)'}`}
                        style={{
                          width: size,
                          height: size,
                          backgroundColor: unlocked ? bgColor : undefined,
                          borderBottomColor: unlocked ? lipColor : undefined,
                        }}
                        className={`btn-tactile rounded-full border-b-[6px] flex items-center justify-center relative cursor-pointer ${
                          unlocked
                            ? ''
                            : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 cursor-not-allowed'
                        } ${isCurrent ? 'ring-4 ring-offset-4 ring-offset-[#F6F8FB] dark:ring-offset-[#0D1117] ring-slate-900/20 dark:ring-white/25' : ''}`}
                      >
                        <div className={iconColor}>
                          {!unlocked ? (
                            <Lock className="w-6 h-6" />
                          ) : isChest ? (
                            <Gift className="w-7 h-7" />
                          ) : stage.kind === 'boss' ? (
                            <Crown className="w-8 h-8" />
                          ) : stage.kind === 'special' ? (
                            completed ? <Gamepad2 className="w-7 h-7" /> : <Zap className="w-7 h-7 fill-current" />
                          ) : completed ? (
                            <Check className="w-8 h-8 stroke-[3]" />
                          ) : (
                            <Star className="w-7 h-7 fill-current" />
                          )}
                        </div>
                      </button>

                      {/* Stars below completed playable node */}
                      {!isChest && prog && prog.bestStars > 0 && (
                        <div className="flex items-center gap-0.5 mt-1">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                prog.bestStars >= n
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300 dark:text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      <span className="mt-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 text-center max-w-[118px] leading-tight truncate">
                        {isChest ? (chestOpened ? 'Aberto' : `+${stage.chestCoins} moedas`) : modeShort}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Selected stage launch modal */}
      {selectedStage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedStage(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Unidade {selectedStage.unitNumber} · {GAME_MODES[selectedStage.mode].category}
                </p>
                <h3 className="font-display font-extrabold text-xl text-slate-950 dark:text-white mt-0.5">
                  {selectedStage.title}
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                  Modalidade: {GAME_MODES[selectedStage.mode].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStage(null)}
                aria-label="Fechar"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              {GAME_MODES[selectedStage.mode].description}
            </p>

            {user.stageProgress[selectedStage.id] && (
              <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
                <span>
                  Recorde: <strong>{user.stageProgress[selectedStage.id].bestScore} pts</strong>
                </span>
                <span>
                  Tentativas: <strong>{user.stageProgress[selectedStage.id].attempts}</strong>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        user.stageProgress[selectedStage.id].bestStars >= n
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const target = selectedStage;
                setSelectedStage(null);
                onSelectStage(target);
              }}
              style={{
                backgroundColor:
                  selectedStage.kind === 'boss'
                    ? '#DC2626'
                    : selectedStage.kind === 'special'
                      ? '#6D28D9'
                      : area.color,
                borderBottomColor:
                  selectedStage.kind === 'boss'
                    ? '#991B1B'
                    : selectedStage.kind === 'special'
                      ? '#4C1D95'
                      : area.lipColor,
              }}
              className="btn-tactile w-full mt-5 py-3.5 rounded-xl border-b-4 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              {user.stageProgress[selectedStage.id]?.completed ? 'Jogar novamente' : 'Abrir fase'}
            </button>
          </div>
        </div>
      )}

      {/* Unit Info Modal */}
      {inspectUnit && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectUnit(null)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {area.name} · Unidade {inspectUnit.number}
                </p>
                <h3 className="font-display font-extrabold text-2xl text-slate-950 dark:text-white mt-0.5">
                  {inspectUnit.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectUnit(null)}
                aria-label="Fechar detalhes da unidade"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {inspectUnit.description}
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-3">
              Subtópicos: {inspectUnit.subtopics.join(' · ')}
            </p>

            <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {inspectUnit.stages.map((st) => {
                const prog = user.stageProgress[st.id];
                const unlocked = isStageUnlocked(user, allStages, st);
                const isChest = st.kind === 'chest';
                const opened = isChest && openedChestSet.has(st.id);
                return (
                  <div key={st.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">{st.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {isChest ? `Baú (+${st.chestCoins} moedas)` : GAME_MODES[st.mode].name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {!isChest && prog && (
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {prog.bestScore} pts
                        </span>
                      )}
                      {isChest ? (
                        opened ? (
                          <span className="text-xs font-bold text-emerald-600">Aberto</span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectUnit(null);
                              onOpenChest(st);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Coins className="w-3.5 h-3.5" /> Abrir
                          </button>
                        ) : (
                          <Lock className="w-4 h-4 text-slate-400" />
                        )
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInspectUnit(null);
                            onSelectStage(st);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer"
                        >
                          {prog?.completed ? 'Repetir' : 'Jogar'}
                        </button>
                      ) : (
                        <Lock className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const u = inspectUnit;
                  setInspectUnit(null);
                  onStartUnitReview(u);
                }}
                className="px-4 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" /> Revisão rápida da unidade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
