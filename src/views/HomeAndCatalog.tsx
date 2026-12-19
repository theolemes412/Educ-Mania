import React, { useMemo, useState } from 'react';
import {
  AREA_LIST,
  AREAS,
  GAME_MODES,
  NORMAL_MODE_LIST,
  SPECIAL_MODE_LIST,
} from '../data/meta';
import { QUESTIONS_BY_AREA } from '../data/questions';
import { findNextPlayableStage, getAllStagesInArea } from '../data/trails';
import { computeAreaStats, computeTotalStats } from '../core/storage';
import { todayKey } from '../core/utils';
import { sound } from '../core/audio';
import { MascotAvatar } from '../components/MascotAvatar';
import { AppRoute, AreaId, GameModeId, GameModeMeta, TrailStage, UserProfile } from '../types/game';
import {
  ArrowRight,
  Calculator,
  Coins,
  Cpu,
  Flame,
  Gamepad2,
  Globe,
  HeartPulse,
  Play,
  RotateCcw,
  Search,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';

const AREA_ICONS: Record<AreaId, React.ComponentType<{ className?: string }>> = {
  tecnologia: Cpu,
  'conhecimentos-gerais': Globe,
  matematica: Calculator,
  saude: HeartPulse,
};

interface HomeProps {
  user: UserProfile;
  onNavigate: (route: AppRoute) => void;
  onOpenTrail: (area: AreaId) => void;
  onLaunchStage: (stage: TrailStage) => void;
  onOpenChest: (stage: TrailStage) => void;
}

export const HomeDashboard: React.FC<HomeProps> = ({
  user,
  onNavigate,
  onOpenTrail,
  onLaunchStage,
  onOpenChest,
}) => {
  const totals = useMemo(() => computeTotalStats(user), [user]);
  const completedSet = useMemo(
    () => new Set(Object.entries(user.stageProgress).filter(([, p]) => p.completed).map(([k]) => k)),
    [user.stageProgress]
  );
  const openedSet = useMemo(() => new Set(user.openedChests), [user.openedChests]);
  const lastArea = AREAS[user.lastArea] ?? AREAS.tecnologia;
  const nextStage = useMemo(
    () => findNextPlayableStage(lastArea.id, completedSet, openedSet),
    [lastArea.id, completedSet, openedSet]
  );

  const dailyXp = user.dailyXpDate === todayKey() ? user.dailyXp : 0;
  const dailyPct = Math.min(100, Math.round((dailyXp / Math.max(1, user.dailyGoal)) * 100));
  const pendingReview = Object.keys(user.wrongQuestions).length;
  const totalModes = SPECIAL_MODE_LIST.length + NORMAL_MODE_LIST.length;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 pb-10">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <MascotAvatar size={60} config={user.avatar} mood={dailyPct >= 100 ? 'excited' : 'happy'} />
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
              Olá, {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 tabular-nums mt-0.5">
              {totals.totalScore.toLocaleString('pt-BR')} pts válidos · {totals.totalStars} estrelas · {user.playedModes.length}/{totalModes} modalidades jogadas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm font-mono font-bold tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
            <Flame className="w-4 h-4 fill-current" /> {user.streakDays}d
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Coins className="w-4 h-4" /> {user.coins}
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-500">
            <Star className="w-4 h-4 fill-current" /> {totals.totalStars}
          </span>
        </div>
      </div>

      {/* Continue last trail + Daily Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          style={{ backgroundColor: lastArea.color, borderBottomColor: lastArea.lipColor }}
          className="lg:col-span-7 rounded-3xl border-b-4 text-white p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/85">
              Continuar campanha · {lastArea.name} · Unidade {nextStage.unitNumber}
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-1 text-balance">
              {nextStage.title}
            </h2>
            <p className="text-sm text-white/90 mt-1">
              {nextStage.kind === 'chest'
                ? `Recompensa disponível: +${nextStage.chestCoins} moedas.`
                : `${GAME_MODES[nextStage.mode].name} — ${GAME_MODES[nextStage.mode].objective}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (nextStage.kind === 'chest' && !openedSet.has(nextStage.id)) {
                  onOpenChest(nextStage);
                } else {
                  sound.playClick();
                  onLaunchStage(nextStage);
                }
              }}
              className="btn-tactile px-5 py-3 rounded-xl bg-white text-slate-950 border-b-4 border-slate-300 font-display font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {nextStage.kind === 'chest' ? 'Abrir baú' : 'Jogar agora'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenTrail(lastArea.id);
              }}
              className="px-4 py-3 rounded-xl bg-black/15 hover:bg-black/25 text-white font-display font-bold text-sm cursor-pointer transition-colors"
            >
              Ver mapa completo
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Meta diária</p>
              <p className="font-display font-extrabold text-2xl tabular-nums mt-0.5">
                {dailyXp} / {user.dailyGoal} XP
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              {dailyPct >= 100
                ? 'Meta de hoje concluída! Continue praticando para manter o ritmo.'
                : `Faltam ${Math.max(0, user.dailyGoal - dailyXp)} XP para concluir a meta de hoje.`}
            </p>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-600 dark:text-slate-400 tabular-nums">
              Precisão geral: <strong>{Math.round(totals.accuracy * 100)}%</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onNavigate('settings');
              }}
              className="font-bold text-[#1D6FE2] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ajustar meta
            </button>
          </div>
        </div>
      </div>

      {/* 4 Independent Areas */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-extrabold text-xl text-slate-950 dark:text-white">
            Suas 4 áreas de conhecimento
          </h2>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('areas');
            }}
            className="text-xs sm:text-sm font-bold text-[#1D6FE2] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Ver detalhes <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {AREA_LIST.map((area) => {
            const Icon = AREA_ICONS[area.id];
            const s = computeAreaStats(user, area.id);
            const total = getAllStagesInArea(area.id).filter((st) => st.kind !== 'chest').length;
            const pct = total > 0 ? Math.round((s.completedStages / total) * 100) : 0;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenTrail(area.id);
                }}
                className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 p-5 transition-colors cursor-pointer flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                      className="w-11 h-11 rounded-xl border-b-4 text-white flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-base text-slate-950 dark:text-white">
                        {area.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {s.score.toLocaleString('pt-BR')} pts · {s.stars} estrelas
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div style={{ width: `${pct}%`, backgroundColor: area.color }} className="h-full rounded-full" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {s.completedStages}/{total} fases concluídas · Unidade atual: {s.highestUnit}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick utility cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('review');
          }}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-400 p-5 cursor-pointer flex flex-col justify-between gap-3"
        >
          <RotateCcw className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="font-display font-bold text-base">Revisão inteligente</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {pendingReview > 0
                ? `${pendingReview} questão(ões) aguardando reforço`
                : 'Nenhuma pendência no momento'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('arcade');
          }}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-400 p-5 cursor-pointer flex flex-col justify-between gap-3"
        >
          <Gamepad2 className="w-5 h-5 text-[#6D28D9] dark:text-violet-400" />
          <div>
            <p className="font-display font-bold text-base">Catálogo Arcade</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Pratique os {totalModes} motores em Modo Treino
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('ranking');
          }}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-400 p-5 cursor-pointer flex flex-col justify-between gap-3"
        >
          <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-display font-bold text-base">Ranking Top 10</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              4 abas por área · Modo Local
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};

interface AreasViewProps {
  user: UserProfile;
  onOpenTrail: (area: AreaId) => void;
}

export const AreasView: React.FC<AreasViewProps> = ({ user, onOpenTrail }) => {
  return (
    <div className="max-w-4xl mx-auto pb-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
        Áreas de Conhecimento
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
        Cada área mantém pontuação, estrelas, progresso e ranking Top 10 totalmente independentes.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
        {AREA_LIST.map((area) => {
          const Icon = AREA_ICONS[area.id];
          const stats = computeAreaStats(user, area.id);
          const playable = getAllStagesInArea(area.id).filter((s) => s.kind !== 'chest').length;
          const pct = playable > 0 ? Math.round((stats.completedStages / playable) * 100) : 0;
          return (
            <div
              key={area.id}
              className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center gap-3.5">
                  <div
                    style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                    className="w-12 h-12 rounded-2xl border-b-4 text-white flex items-center justify-center shrink-0"
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-slate-950 dark:text-white">
                      {area.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      6 unidades · {playable} fases · {QUESTIONS_BY_AREA[area.id].length} questões
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {area.description}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                  Tópicos: {area.topics.join(' · ')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Chefe da área: <strong className="text-slate-800 dark:text-slate-200">{area.bossName}</strong> ({area.bossTitle})
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                  <span className="font-bold">{stats.score.toLocaleString('pt-BR')} pts</span>
                  <span>
                    {stats.completedStages}/{playable} fases · {stats.stars} ★
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
                  <div style={{ width: `${pct}%`, backgroundColor: area.color }} className="h-full rounded-full" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenTrail(area.id);
                  }}
                  style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                  className="btn-tactile w-full py-3 rounded-xl border-b-4 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Abrir trilha <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ArcadeProps {
  defaultArea: AreaId;
  playedModes: GameModeId[];
  onLaunchPractice: (area: AreaId, mode: GameModeId) => void;
}

const CATEGORIES: ('Todos' | GameModeMeta['category'])[] = [
  'Todos',
  'Arcade Especial',
  'Estratégia & RPG',
  'Quiz & Raciocínio',
  'Palavras & Escrita',
  'Memória & Associação',
  'Ação Rápida',
  'Visual & Lógica',
];

export const ArcadeCatalogView: React.FC<ArcadeProps> = ({
  defaultArea,
  playedModes,
  onLaunchPractice,
}) => {
  const [areaId, setAreaId] = useState<AreaId>(defaultArea);
  const [category, setCategory] = useState<'Todos' | GameModeMeta['category']>('Todos');
  const [query, setQuery] = useState('');

  const allModes = useMemo(() => [...SPECIAL_MODE_LIST, ...NORMAL_MODE_LIST], []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allModes.filter((m) => {
      if (category !== 'Todos' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [allModes, category, query]);

  const specials = filtered.filter((m) => m.isSpecial);
  const normals = filtered.filter((m) => !m.isSpecial);
  const playedSet = useMemo(() => new Set(playedModes), [playedModes]);

  const renderCard = (mode: GameModeMeta) => {
    const played = playedSet.has(mode.id);
    return (
      <div
        key={mode.id}
        className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className={mode.isSpecial ? 'text-[#6D28D9] dark:text-violet-400 inline-flex items-center gap-1' : 'text-slate-500 dark:text-slate-400'}>
              {mode.isSpecial && <Zap className="w-3 h-3 fill-current" />}
              {mode.category}
            </span>
            {mode.highDifficulty ? (
              <span className="text-rose-600 dark:text-rose-400">Alta Dificuldade · Nv 5+</span>
            ) : (
              played && <span className="text-emerald-600 dark:text-emerald-400">Jogado</span>
            )}
          </div>
          <h3 className="font-display font-bold text-base text-slate-950 dark:text-white mt-1">
            {mode.name}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {mode.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onLaunchPractice(areaId, mode.id);
          }}
          className="btn-tactile w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-b-4 border-slate-700 dark:border-slate-400 font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" /> Treinar em {AREAS[areaId].shortName}
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
        Catálogo Arcade · 44 Modalidades
      </h1>
      <p className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 mt-3">
        Modo Treino — pratique livremente qualquer motor de jogo; apenas a trilha altera seu progresso de campanha e o ranking da área.
      </p>

      {/* Area selector */}
      <div className="mt-5">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
          Conteúdo das perguntas
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {AREA_LIST.map((a) => {
            const Icon = AREA_ICONS[a.id];
            const active = a.id === areaId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAreaId(a.id);
                }}
                style={
                  active
                    ? { backgroundColor: a.color, borderBottomColor: a.lipColor, color: '#FFFFFF' }
                    : undefined
                }
                className={`btn-tactile px-3 py-2 rounded-xl text-xs sm:text-sm font-display font-bold border-b-4 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? ''
                    : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{a.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + category filters */}
      <div className="mt-5 flex flex-col gap-3">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar modalidade..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-sm focus:border-[#1D6FE2] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCategory(cat);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {specials.length > 0 && (
        <section className="mt-7">
          <h2 className="font-display font-extrabold text-lg text-slate-950 dark:text-white mb-3 tabular-nums">
            Fases Especiais 2D ({specials.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {specials.map(renderCard)}
          </div>
        </section>
      )}

      {normals.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display font-extrabold text-lg text-slate-950 dark:text-white mb-3 tabular-nums">
            Minijogos Educativos ({normals.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {normals.map(renderCard)}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-10 text-center">
          Nenhuma modalidade encontrada para esse filtro.
        </p>
      )}
    </div>
  );
};
