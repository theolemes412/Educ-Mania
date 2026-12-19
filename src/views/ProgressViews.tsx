import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AREA_LIST, AREAS, GAME_MODES } from '../data/meta';
import { ALL_QUESTIONS, QUESTION_BY_ID, randomizeOptions } from '../data/questions';
import { computeTotalStats, getLocalRankingForArea, loadDatabase } from '../core/storage';
import { CloudRankingRow, fetchGlobalRanking } from '../core/cloudSync';
import { auth } from '../core/firebase';
import { DIFFICULTY_CONFIG, formatDateBR, formatTime, shuffle } from '../core/utils';
import { sound } from '../core/audio';
import { MascotAvatar } from '../components/MascotAvatar';
import { AreaId, Question, RankingEntry, UserProfile } from '../types/game';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Info,
  Medal,
  Play,
  RefreshCw,
  RotateCcw,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';

interface RankingProps {
  user: UserProfile;
  initialArea: AreaId;
}

type RankingTab = 'geral' | AreaId;

function mapCloudRow(row: CloudRankingRow, tab: RankingTab): RankingEntry {
  if (tab === 'tecnologia') {
    return {
      userId: row.userId,
      name: row.name,
      avatar: row.avatar,
      score: row.scoreTecnologia,
      stars: row.starsTecnologia,
      completedStages: row.stagesTecnologia,
      highestUnit: 1,
      bestDate: row.updatedAtIso,
    };
  }
  if (tab === 'conhecimentos-gerais') {
    return {
      userId: row.userId,
      name: row.name,
      avatar: row.avatar,
      score: row.scoreGerais,
      stars: row.starsGerais,
      completedStages: row.stagesGerais,
      highestUnit: 1,
      bestDate: row.updatedAtIso,
    };
  }
  if (tab === 'matematica') {
    return {
      userId: row.userId,
      name: row.name,
      avatar: row.avatar,
      score: row.scoreMatematica,
      stars: row.starsMatematica,
      completedStages: row.stagesMatematica,
      highestUnit: 1,
      bestDate: row.updatedAtIso,
    };
  }
  if (tab === 'saude') {
    return {
      userId: row.userId,
      name: row.name,
      avatar: row.avatar,
      score: row.scoreSaude,
      stars: row.starsSaude,
      completedStages: row.stagesSaude,
      highestUnit: 1,
      bestDate: row.updatedAtIso,
    };
  }
  return {
    userId: row.userId,
    name: row.name,
    avatar: row.avatar,
    score: row.totalScore,
    stars: row.totalStars,
    completedStages: row.totalCompleted,
    highestUnit: 1,
    bestDate: row.updatedAtIso,
  };
}

function getLocalRankingGeral(): RankingEntry[] {
  const db = loadDatabase();
  const entries: RankingEntry[] = [];
  Object.values(db.users).forEach((u) => {
    const totals = computeTotalStats(u);
    if (totals.totalScore > 0 || totals.totalCompleted > 0) {
      entries.push({
        userId: u.id,
        name: u.name,
        avatar: u.avatar,
        score: totals.totalScore,
        stars: totals.totalStars,
        completedStages: totals.totalCompleted,
        highestUnit: 1,
        bestDate: u.lastPlayDate || u.createdAt,
      });
    }
  });
  entries.sort((a, b) => b.score - a.score || b.stars - a.stars);
  return entries.slice(0, 50);
}

export const RankingView: React.FC<RankingProps> = ({ user, initialArea }) => {
  const [tab, setTab] = useState<RankingTab>('geral');
  const [cloudRows, setCloudRows] = useState<CloudRankingRow[] | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const isCloudSignedIn = Boolean(auth.currentUser && !user.isGuest);

  const loadCloud = useCallback(async () => {
    if (!auth.currentUser || user.isGuest) return;
    setLoadingCloud(true);
    setCloudError(null);
    try {
      const rows = await fetchGlobalRanking();
      setCloudRows(rows);
    } catch {
      setCloudError('Não foi possível carregar o ranking online agora. Exibindo dados locais.');
      setCloudRows(null);
    } finally {
      setLoadingCloud(false);
    }
  }, [user.isGuest]);

  useEffect(() => {
    void loadCloud();
  }, [loadCloud, user.stageProgress]);

  const entries = useMemo(() => {
    if (cloudRows && isCloudSignedIn) {
      return cloudRows
        .map((r) => mapCloudRow(r, tab))
        .filter((e) => e.score > 0 || e.completedStages > 0 || e.userId === user.id)
        .sort((a, b) => b.score - a.score || b.stars - a.stars)
        .slice(0, 50);
    }
    return tab === 'geral' ? getLocalRankingGeral() : getLocalRankingForArea(tab);
  }, [cloudRows, isCloudSignedIn, tab, user.id, user.stageProgress, user.name, user.avatar]);

  const tabLabel = tab === 'geral' ? 'Geral (Todas as Áreas)' : AREAS[tab].name;
  const tabColor = tab === 'geral' ? '#1D6FE2' : AREAS[tab].color;
  const myIndex = entries.findIndex((e) => e.userId === user.id);
  const myScore = myIndex >= 0 ? entries[myIndex].score : 0;
  const nextRival = myIndex > 0 ? entries[myIndex - 1] : null;
  const activeHint = tab === 'geral' ? initialArea : tab;
  void activeHint;

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
            Ranking de Jogadores
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare sua pontuação geral e em cada área com outros jogadores reais.
          </p>
        </div>

        {isCloudSignedIn && (
          <button
            type="button"
            disabled={loadingCloud}
            onClick={() => {
              sound.playClick();
              void loadCloud();
            }}
            className="btn-tactile px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingCloud ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        )}
      </div>

      {/* Sync status banner */}
      <div
        className={`mt-4 rounded-2xl border p-4 text-xs sm:text-sm ${
          isCloudSignedIn && !cloudError
            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
            : 'bg-sky-50 dark:bg-sky-950/35 border-sky-200 dark:border-sky-800 text-sky-950 dark:text-sky-100'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isCloudSignedIn && !cloudError ? (
            <Cloud className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p className="font-bold">
              {isCloudSignedIn && !cloudError
                ? 'Ranking Global ao vivo conectado'
                : cloudError
                  ? 'Modo Offline / Fallback Local'
                  : 'Modo Visitante (Ranking Local)'}
            </p>
            <p className="mt-0.5 leading-relaxed opacity-90">
              {isCloudSignedIn && !cloudError
                ? 'Sua pontuação, estrelas e avatar sincronizam automaticamente na nuvem com todos os jogadores autenticados.'
                : cloudError
                  ? cloudError
                  : 'Você está como visitante neste navegador. Saia e clique em "Entrar com Google" para aparecer no ranking global e comparar com outros jogadores.'}
            </p>
          </div>
        </div>
      </div>

      {/* Geral + 4 area tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-5">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setTab('geral');
          }}
          style={
            tab === 'geral'
              ? { backgroundColor: '#0F172A', borderBottomColor: '#020617', color: '#FFFFFF' }
              : undefined
          }
          className={`btn-tactile px-3 py-2.5 rounded-xl text-xs sm:text-sm font-display font-bold border-b-4 cursor-pointer truncate ${
            tab === 'geral'
              ? ''
              : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          Geral
        </button>
        {AREA_LIST.map((a) => {
          const active = a.id === tab;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setTab(a.id);
              }}
              style={
                active
                  ? { backgroundColor: a.color, borderBottomColor: a.lipColor, color: '#FFFFFF' }
                  : undefined
              }
              className={`btn-tactile px-3 py-2.5 rounded-xl text-xs sm:text-sm font-display font-bold border-b-4 cursor-pointer truncate ${
                active
                  ? ''
                  : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {a.shortName}
            </button>
          );
        })}
      </div>

      {myIndex >= 0 && (
        <div className="mt-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MascotAvatar size={44} config={user.avatar} />
            <div>
              <p className="text-xs font-bold text-slate-500">Sua posição em {tabLabel}</p>
              <p className="font-display font-extrabold text-lg tabular-nums">
                #{myIndex + 1} · {myScore.toLocaleString('pt-BR')} pts
              </p>
            </div>
          </div>
          {nextRival ? (
            <p className="text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800 tabular-nums">
              Faltam <strong>{(nextRival.score - myScore + 1).toLocaleString('pt-BR')} pts</strong> para passar {nextRival.name}
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
              Você está liderando este ranking!
            </p>
          )}
        </div>
      )}

      {loadingCloud && entries.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Carregando jogadores do ranking global...
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-10 text-center">
          <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Nenhuma pontuação registrada em {tabLabel}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Conclua sua primeira fase em uma trilha para inaugurar o ranking. Partidas no Modo Treino não alteram a classificação.
          </p>
        </div>
      ) : (
        <>
          {/* Podium top 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
            {entries.slice(0, 3).map((entry, idx) => {
              const medalColor =
                idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-slate-400' : 'text-amber-700';
              const isMe = entry.userId === user.id;
              return (
                <div
                  key={entry.userId}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border-2 p-4 flex items-center gap-3 ${
                    isMe ? 'border-[#1D6FE2]' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="relative shrink-0">
                    <MascotAvatar size={52} config={entry.avatar} />
                    <Medal className={`w-5 h-5 ${medalColor} fill-current absolute -top-1 -right-1`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-slate-500">#{idx + 1}</p>
                    <p className="font-display font-bold text-sm truncate">
                      {entry.name} {isMe ? '(você)' : ''}
                    </p>
                    <p className="text-xs font-mono font-bold tabular-nums" style={{ color: tabColor }}>
                      {entry.score.toLocaleString('pt-BR')} pts · {entry.stars} ★
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full comparison table */}
          <div className="mt-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-bold">#</th>
                  <th className="py-3 px-4 font-bold">Jogador</th>
                  <th className="py-3 px-4 font-bold text-right">Pontos</th>
                  <th className="py-3 px-4 font-bold text-right hidden sm:table-cell">Comparação</th>
                  <th className="py-3 px-4 font-bold text-right">Estrelas</th>
                  <th className="py-3 px-4 font-bold text-right hidden md:table-cell">Fases</th>
                  <th className="py-3 px-4 font-bold text-right hidden lg:table-cell">Atualizado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                {entries.map((entry, idx) => {
                  const isMe = entry.userId === user.id;
                  const diff = entry.score - myScore;
                  return (
                    <tr key={entry.userId} className={isMe ? 'bg-sky-50/70 dark:bg-sky-950/25' : ''}>
                      <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-300">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <MascotAvatar size={36} config={entry.avatar} />
                          <span className="font-semibold">
                            {entry.name} {isMe ? '(você)' : ''}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {entry.score.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono font-bold hidden sm:table-cell">
                        {isMe ? (
                          <span className="text-[#1D6FE2]">Você</span>
                        ) : diff > 0 ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            +{diff.toLocaleString('pt-BR')} à frente
                          </span>
                        ) : diff < 0 ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {Math.abs(diff).toLocaleString('pt-BR')} atrás
                          </span>
                        ) : (
                          <span className="text-slate-500">Empate</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{entry.stars}</td>
                      <td className="py-3 px-4 text-right font-mono hidden md:table-cell">
                        {entry.completedStages}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-slate-500 hidden lg:table-cell">
                        {formatDateBR(entry.bestDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

interface ReviewProps {
  user: UserProfile;
  onStartReview: (area: AreaId, questions: Question[], title: string) => void;
}

export const ReviewView: React.FC<ReviewProps> = ({ user, onStartReview }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const wrongItems = useMemo(() => {
    return Object.values(user.wrongQuestions)
      .map((stat) => ({ stat, question: QUESTION_BY_ID[stat.questionId] }))
      .filter((item): item is { stat: (typeof user.wrongQuestions)[string]; question: Question } =>
        Boolean(item.question)
      )
      .sort((a, b) => b.stat.misses - a.stat.misses);
  }, [user.wrongQuestions]);

  const weakestSubtopics = useMemo(() => {
    const counts: Record<string, { area: AreaId; subtopico: string; misses: number }> = {};
    wrongItems.forEach(({ stat, question }) => {
      const key = `${question.area}::${question.subtopico}`;
      if (!counts[key]) {
        counts[key] = { area: question.area, subtopico: question.subtopico, misses: 0 };
      }
      counts[key].misses += stat.misses;
    });
    return Object.values(counts).sort((a, b) => b.misses - a.misses).slice(0, 5);
  }, [wrongItems]);

  const launchWrongReview = () => {
    sound.playClick();
    if (wrongItems.length > 0) {
      const batch = wrongItems.slice(0, 10).map((w) => randomizeOptions(w.question));
      onStartReview(batch[0].area, batch, 'Sessão de Revisão — Erros Recentes');
    } else {
      const general = shuffle(ALL_QUESTIONS)
        .filter((q) => !user.masteredQuestionIds.includes(q.id))
        .slice(0, 8);
      const fallback = general.length >= 4 ? general : shuffle(ALL_QUESTIONS).slice(0, 8);
      const batch = fallback.map((q) => randomizeOptions(q));
      onStartReview(batch[0].area, batch, 'Revisão Geral');
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
            Revisão Inteligente
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Toda questão errada em qualquer modalidade aparece aqui automaticamente até você dominá-la.
          </p>
        </div>
        <button
          type="button"
          onClick={launchWrongReview}
          className="btn-tactile px-5 py-3 rounded-xl bg-[#16A34A] border-b-4 border-[#117536] text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          {wrongItems.length > 0 ? 'Iniciar sessão de revisão' : 'Fazer revisão geral'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 tabular-nums">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs font-bold text-slate-500">Para revisar</p>
          <p className="font-display font-extrabold text-3xl text-rose-600 dark:text-rose-400 mt-1">
            {wrongItems.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs font-bold text-slate-500">Questões dominadas</p>
          <p className="font-display font-extrabold text-3xl text-emerald-600 dark:text-emerald-400 mt-1">
            {user.masteredQuestionIds.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs font-bold text-slate-500">Acervo total</p>
          <p className="font-display font-extrabold text-3xl text-slate-900 dark:text-white mt-1">
            {ALL_QUESTIONS.length}
          </p>
        </div>
      </div>

      {weakestSubtopics.length > 0 && (
        <div className="mt-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-display font-bold text-base mb-3">Subtópicos que merecem atenção</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {weakestSubtopics.map((item) => (
              <div key={`${item.area}-${item.subtopico}`} className="py-2.5 flex items-center justify-between">
                <span>
                  <strong>{item.subtopico}</strong>{' '}
                  <span className="text-xs text-slate-500">· {AREAS[item.area].name}</span>
                </span>
                <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {item.misses} {item.misses === 1 ? 'erro' : 'erros'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {wrongItems.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-10 text-center">
          <RotateCcw className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg">Fila de revisão limpa!</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Você ainda não tem erros pendentes para revisar. Continue avançando nas trilhas ou inicie uma revisão geral acima.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {wrongItems.map(({ stat, question }) => {
            const open = expandedId === question.id;
            return (
              <div key={question.id} className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedId(open ? null : question.id);
                  }}
                  className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {AREAS[question.area].name} · {question.subtopico} · {stat.misses}{' '}
                      {stat.misses === 1 ? 'erro' : 'erros'}
                    </p>
                    <p className="font-semibold text-sm sm:text-base text-slate-950 dark:text-white mt-0.5">
                      {question.enunciado}
                    </p>
                  </div>
                  {open ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
                  )}
                </button>
                {open && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm space-y-1.5">
                    <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Resposta correta: {question.alternativas[question.correta]}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {question.explicacao}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface HistoryProps {
  user: UserProfile;
}

export const HistoryView: React.FC<HistoryProps> = ({ user }) => {
  const [areaFilter, setAreaFilter] = useState<'all' | AreaId>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'special' | 'normal'>('all');

  const rows = useMemo(() => {
    return user.matchHistory.filter((m) => {
      if (areaFilter !== 'all' && m.area !== areaFilter) return false;
      const isSpecial = GAME_MODES[m.mode]?.isSpecial;
      if (kindFilter === 'special' && !isSpecial) return false;
      if (kindFilter === 'normal' && isSpecial) return false;
      return true;
    });
  }, [user.matchHistory, areaFilter, kindFilter]);

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
        Histórico de Partidas
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
        Últimas {user.matchHistory.length} partidas registradas nesta conta local.
      </p>

      <div className="flex flex-wrap gap-2 mt-5">
        <select
          aria-label="Filtrar por área"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value as 'all' | AreaId)}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-sm font-semibold"
        >
          <option value="all">Todas as áreas</option>
          {AREA_LIST.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'all' | 'special' | 'normal')}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-sm font-semibold"
        >
          <option value="all">Todas as modalidades</option>
          <option value="special">Somente fases especiais 2D</option>
          <option value="normal">Somente minijogos normais</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Nenhuma partida registrada para este filtro.
        </div>
      ) : (
        <div className="mt-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-bold">Fase</th>
                <th className="py-3 px-4 font-bold hidden md:table-cell">Modalidade</th>
                <th className="py-3 px-4 font-bold hidden sm:table-cell">Nível</th>
                <th className="py-3 px-4 font-bold text-right">Pontos</th>
                <th className="py-3 px-4 font-bold text-right">Acertos</th>
                <th className="py-3 px-4 font-bold text-right hidden sm:table-cell">Tempo</th>
                <th className="py-3 px-4 font-bold text-right">Status</th>
                <th className="py-3 px-4 font-bold text-right hidden lg:table-cell">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {rows.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-950 dark:text-white">{m.stageTitle}</p>
                    <p className="text-[11px] text-slate-500">
                      {AREAS[m.area].shortName} · {m.isPractice ? 'Treino' : 'Campanha'}
                    </p>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell text-slate-600 dark:text-slate-300">
                    {GAME_MODES[m.mode]?.shortName ?? m.mode}
                  </td>
                  <td className="py-3 px-4 hidden sm:table-cell">
                    {DIFFICULTY_CONFIG[m.difficulty].label}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold">
                    {m.score}
                    {m.scoreDelta > 0 && (
                      <span className="block text-[10px] text-emerald-600 dark:text-emerald-400">
                        +{m.scoreDelta} recorde
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {m.correctCount}/{m.correctCount + m.wrongCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono hidden sm:table-cell">
                    {formatTime(m.timeSec)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {m.completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="inline-flex items-center">
                          {m.stars}
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500 ml-0.5" />
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                        <XCircle className="w-4 h-4" /> Tentativa
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-slate-500 hidden lg:table-cell">
                    {formatDateBR(m.playedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
