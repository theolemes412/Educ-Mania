import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveSession,
  AppRoute,
  AreaId,
  AvatarConfig,
  CosmeticItem,
  Difficulty,
  GameEngineResult,
  GameModeId,
  Question,
  TrailStage,
  TrailUnit,
  UserProfile,
  UserSettings,
} from './types/game';
import { ACHIEVEMENTS, AREA_LIST, AREAS, COSMETICS, GAME_MODES } from './data/meta';
import { getAllStagesInArea } from './data/trails';
import { selectQuestions } from './data/questions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './core/firebase';
import { loadOrCreateCloudUser, signOutCloud, syncUserToCloud } from './core/cloudSync';
import {
  computeAreaStats,
  computeTotalStats,
  createEmptyUser,
  getActiveSessionUserId,
  loadDatabase,
  normalizeAvatar,
  persistUser,
  recordMatchOutcome,
} from './core/storage';
import { loginAsGuest, logoutUser } from './core/auth';
import { sound } from './core/audio';
import { todayKey } from './core/utils';
import { MascotAvatar } from './components/MascotAvatar';
import { GameRunner } from './games/GameRunner';
import { AuthPage, LandingPage } from './views/LandingAndAuth';
import { TrailMapView } from './views/TrailMapView';
import { ArcadeCatalogView, AreasView, HomeDashboard } from './views/HomeAndCatalog';
import { HistoryView, RankingView, ReviewView } from './views/ProgressViews';
import {
  AchievementsView,
  ProfileView,
  SettingsView,
  ShopRewardsView,
} from './views/ProfileShopSettings';
import {
  Coins,
  Compass,
  Flame,
  Gamepad2,
  Gift,
  Home,
  LogOut,
  Map,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Target,
  Trophy,
  User,
} from 'lucide-react';

function loadInitialUser(): UserProfile | null {
  const uid = getActiveSessionUserId();
  if (!uid) return null;
  const db = loadDatabase();
  return db.users[uid] ?? null;
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => loadInitialUser());
  const [route, setRoute] = useState<AppRoute>(() => (loadInitialUser() ? 'home' : 'landing'));
  const [previousRoute, setPreviousRoute] = useState<AppRoute>('trail');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [activeArea, setActiveArea] = useState<AreaId>(() => loadInitialUser()?.lastArea ?? 'tecnologia');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [chestModal, setChestModal] = useState<{
    title: string;
    coins: number;
    achievements: string[];
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  // Sync audio & theme preferences
  useEffect(() => {
    const sfx = user?.settings.sfx ?? true;
    const music = user?.settings.music ?? false;
    const dark = user ? user.settings.darkMode : false;
    const reduced = user ? user.settings.reducedMotion : false;
    sound.setConfig(sfx, music);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }, [user?.settings.sfx, user?.settings.music, user?.settings.darkMode, user?.settings.reducedMotion, user]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      sound.stopMusic();
    };
  }, []);

  const pushCloud = useCallback((nextUser: UserProfile) => {
    if (!nextUser.isGuest && auth.currentUser?.uid === nextUser.id) {
      void syncUserToCloud(nextUser).catch(() => {
        // Keep local copy even if offline temporarily
      });
    }
  }, []);

  // Restore Google Firebase session if user is already signed in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) return;
      void loadOrCreateCloudUser(fbUser)
        .then((cloudUser) => {
          setUser(cloudUser);
          setActiveArea(cloudUser.lastArea ?? 'tecnologia');
          setRoute((prev) => (prev === 'landing' || prev === 'auth' ? 'home' : prev));
        })
        .catch(() => {
          // Offline fallback — keep local state
        });
    });
    return () => unsub();
  }, []);

  const handleAuthenticated = useCallback((logged: UserProfile) => {
    const normalized = normalizeAvatar(logged.avatar);
    const colorCosmetic = COSMETICS.find((c) => c.slot === 'color' && c.value === normalized.color);
    let finalUser: UserProfile = { ...logged, avatar: normalized };
    if (colorCosmetic && !logged.unlockedCosmetics.includes(colorCosmetic.id)) {
      finalUser = persistUser({
        ...finalUser,
        unlockedCosmetics: [...finalUser.unlockedCosmetics, colorCosmetic.id],
      });
    } else {
      finalUser = persistUser(finalUser);
    }
    setUser(finalUser);
    setActiveArea(finalUser.lastArea ?? 'tecnologia');
    setRoute('home');
    window.scrollTo({ top: 0 });
  }, []);

  const handleQuickGuest = useCallback(async () => {
    const guest = await loginAsGuest();
    handleAuthenticated(guest);
  }, [handleAuthenticated]);

  const handleLogout = () => {
    sound.playClick();
    sound.stopMusic();
    void signOutCloud();
    logoutUser();
    setUser(null);
    setActiveSession(null);
    setRoute('landing');
    window.scrollTo({ top: 0 });
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const openTrail = (area: AreaId) => {
    setActiveArea(area);
    if (user && user.lastArea !== area) {
      const updated = persistUser({ ...user, lastArea: area });
      setUser(updated);
    }
    navigate('trail');
  };

  const launchSession = (session: ActiveSession, returnTo: AppRoute) => {
    setPreviousRoute(returnTo);
    setActiveSession(session);
    setRoute('play');
    window.scrollTo({ top: 0 });
  };

  const handleSelectStage = (stage: TrailStage) => {
    setActiveArea(stage.area);
    launchSession({ stage, isPractice: false }, 'trail');
  };

  const handleLaunchPractice = (area: AreaId, mode: GameModeId) => {
    const meta = GAME_MODES[mode];
    const practiceStage: TrailStage = {
      id: `practice-${area}-${mode}`,
      area,
      unitNumber: 0,
      orderInUnit: 0,
      globalIndex: 0,
      title: meta.name,
      subtitle: 'Modo Treino',
      kind: meta.isSpecial ? 'special' : 'normal',
      mode,
    };
    launchSession(
      {
        stage: practiceStage,
        isPractice: true,
        endless: true,
        presetDifficulty: meta.highDifficulty ? 'dificil' : undefined,
      },
      'arcade'
    );
  };

  const handleStartReview = (area: AreaId, questions: Question[], title: string) => {
    const reviewStage: TrailStage = {
      id: `review-${area}-${Date.now()}`,
      area,
      unitNumber: 0,
      orderInUnit: 0,
      globalIndex: 0,
      title,
      subtitle: 'Sessão de Revisão',
      kind: 'review',
      mode: 'questionario',
    };
    launchSession(
      { stage: reviewStage, isPractice: true, isReview: true, customQuestions: questions, presetDifficulty: 'medio' },
      'review'
    );
  };

  const handleStartUnitReview = (unit: TrailUnit) => {
    const qs = selectQuestions(unit.area, unit.number, 'medio', 6);
    const reviewStage: TrailStage = {
      id: `review-unit-${unit.id}-${Date.now()}`,
      area: unit.area,
      unitNumber: unit.number,
      orderInUnit: 0,
      globalIndex: 0,
      title: `Revisão: ${unit.title}`,
      subtitle: `Unidade ${unit.number}`,
      kind: 'review',
      mode: 'questionario',
    };
    launchSession(
      { stage: reviewStage, isPractice: true, isReview: true, customQuestions: qs, presetDifficulty: 'medio' },
      'trail'
    );
  };

  const handleOpenChest = (stage: TrailStage) => {
    if (!user || user.openedChests.includes(stage.id)) return;
    const reward = stage.chestCoins ?? 80;
    const next: UserProfile = {
      ...user,
      coins: user.coins + reward,
      openedChests: [...user.openedChests, stage.id],
      achievements: [...user.achievements],
    };
    const totals = computeTotalStats(next);
    const unlockedNow: string[] = [];
    ACHIEVEMENTS.forEach((ach) => {
      if (!next.achievements.includes(ach.id) && ach.check(next, totals.totalScore, totals.totalStars)) {
        next.achievements.push(ach.id);
        unlockedNow.push(ach.title);
        next.coins += ach.coinsReward;
      }
    });
    persistUser(next);
    setUser(next);
    pushCloud(next);
    sound.playChest();
    setChestModal({ title: stage.title, coins: reward, achievements: unlockedNow });
  };

  const handleCommitResult = (difficulty: Difficulty, result: GameEngineResult) => {
    if (!user || !activeSession) {
      return { scoreDelta: 0, coinsEarned: 0, newAchievements: [] };
    }
    const outcome = recordMatchOutcome(
      user,
      activeSession.stage,
      difficulty,
      result,
      activeSession.isPractice
    );
    setUser(outcome.updatedUser);
    pushCloud(outcome.updatedUser);
    return {
      scoreDelta: outcome.scoreDelta,
      coinsEarned: outcome.coinsEarned,
      newAchievements: outcome.newAchievements,
    };
  };

  const handleNextStage = () => {
    if (!activeSession || activeSession.isPractice) {
      setActiveSession(null);
      navigate(previousRoute);
      return;
    }
    const all = getAllStagesInArea(activeSession.stage.area);
    const next = all.find((s) => s.globalIndex === activeSession.stage.globalIndex + 1);
    if (!next) {
      setActiveSession(null);
      navigate('trail');
      showToast(`Parabéns! Você chegou ao final da trilha de ${AREAS[activeSession.stage.area].name}!`);
      return;
    }
    if (next.kind === 'chest') {
      setActiveSession(null);
      navigate('trail');
      if (user && !user.openedChests.includes(next.id)) {
        handleOpenChest(next);
      }
      return;
    }
    sound.playClick();
    setActiveSession({ stage: next, isPractice: false });
    window.scrollTo({ top: 0 });
  };

  const handleBuyOrEquip = (item: CosmeticItem) => {
    if (!user) return;
    const owned = user.unlockedCosmetics.includes(item.id) || item.price === 0;
    if (!owned) {
      if (user.coins < item.price) {
        sound.playWrong();
        showToast('Moedas insuficientes para este item.');
        return;
      }
      const updated = persistUser({
        ...user,
        coins: user.coins - item.price,
        unlockedCosmetics: [...user.unlockedCosmetics, item.id],
        avatar: normalizeAvatar({ ...user.avatar, [item.slot]: item.value }),
      });
      setUser(updated);
      pushCloud(updated);
      sound.playCoin();
      showToast(`${item.name} comprado e equipado!`);
    } else {
      const updated = persistUser({
        ...user,
        avatar: normalizeAvatar({ ...user.avatar, [item.slot]: item.value }),
      });
      setUser(updated);
      pushCloud(updated);
      sound.playClick();
    }
  };

  const handleApplyFreePreset = (patch: Partial<AvatarConfig>) => {
    if (!user) return;
    const updated = persistUser({
      ...user,
      avatar: normalizeAvatar({ ...user.avatar, ...patch }),
    });
    setUser(updated);
    pushCloud(updated);
    showToast('Aparência sorteada!');
  };

  const handleRename = (newName: string) => {
    if (!user) return;
    const updated = persistUser({ ...user, name: newName });
    setUser(updated);
    pushCloud(updated);
    sound.playCorrect();
    showToast('Nome atualizado.');
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    if (!user) return;
    const updated = persistUser({
      ...user,
      settings: { ...user.settings, ...patch },
    });
    setUser(updated);
    pushCloud(updated);
  };

  const handleUpdateDailyGoal = (goal: number) => {
    if (!user) return;
    const updated = persistUser({ ...user, dailyGoal: goal });
    setUser(updated);
    pushCloud(updated);
    showToast(`Meta diária definida para ${goal} XP.`);
  };

  const handleResetProgress = () => {
    if (!user) return;
    const fresh = createEmptyUser({
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      salt: user.salt,
      isGuest: user.isGuest,
      avatar: user.avatar,
    });
    fresh.settings = { ...user.settings };
    persistUser(fresh);
    setUser(fresh);
    pushCloud(fresh);
    sound.playClick();
    showToast('Progresso zerado com sucesso.');
  };

  const totals = useMemo(() => (user ? computeTotalStats(user) : null), [user]);
  const pendingReview = user ? Object.keys(user.wrongQuestions).length : 0;

  // Unauthenticated screens
  if (!user) {
    if (route === 'auth') {
      return (
        <AuthPage
          initialMode={authMode}
          onBack={() => navigate('landing')}
          onAuthenticated={handleAuthenticated}
        />
      );
    }
    return (
      <LandingPage
        onGoAuth={(mode) => {
          setAuthMode(mode);
          navigate('auth');
        }}
        onQuickGuest={handleQuickGuest}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  // Full-screen game runner
  if (route === 'play' && activeSession) {
    return (
      <GameRunner
        key={`${activeSession.stage.id}-${activeSession.isPractice ? 'p' : 'c'}`}
        session={activeSession}
        sfxEnabled={user.settings.sfx}
        onToggleSfx={() => handleUpdateSettings({ sfx: !user.settings.sfx })}
        onCommitResult={handleCommitResult}
        onExit={() => {
          setActiveSession(null);
          navigate(previousRoute);
        }}
        onNextStage={activeSession.isPractice ? undefined : handleNextStage}
      />
    );
  }

  const sidebarItems: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'home', label: 'Início', icon: Home },
    { id: 'trail', label: 'Trilhas', icon: Map },
    { id: 'areas', label: 'Áreas', icon: Compass },
    { id: 'arcade', label: 'Arcade', icon: Gamepad2 },
    { id: 'review', label: 'Revisão', icon: RotateCcw, count: pendingReview || undefined },
    { id: 'ranking', label: 'Ranking', icon: Trophy },
    { id: 'shop', label: 'Loja', icon: ShoppingBag },
    { id: 'profile', label: 'Perfil', icon: User },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const mobileItems: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Início', icon: Home },
    { id: 'trail', label: 'Trilhas', icon: Map },
    { id: 'arcade', label: 'Arcade', icon: Gamepad2 },
    { id: 'review', label: 'Revisão', icon: RotateCcw },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  const showRightRail = route === 'home' || route === 'trail';
  const dailyXp = user.dailyXpDate === todayKey() ? user.dailyXp : 0;
  const dailyPct = Math.min(100, Math.round((dailyXp / Math.max(1, user.dailyGoal)) * 100));

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 sticky top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 justify-between">
        <div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              navigate('home');
            }}
            className="flex items-center gap-2.5 px-2 py-1.5 mb-6 cursor-pointer"
          >
            <MascotAvatar size={36} config={user.avatar} />
            <span className="font-display font-extrabold text-xl tracking-tight">Educ-Mania</span>
          </button>

          <nav className="flex flex-col gap-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active =
                route === item.id ||
                (item.id === 'profile' && (route === 'achievements' || route === 'history'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    navigate(item.id);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-display font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EBF3FF] dark:bg-sky-950/60 text-[#1450A8] dark:text-sky-300 border-2 border-[#BFDBFE] dark:border-sky-800'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-3.5 py-2.5 rounded-xl text-sm font-display font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-3 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sair
        </button>
      </aside>

      {/* Compact Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 cursor-pointer"
        >
          <MascotAvatar size={30} config={user.avatar} />
          <span className="font-display font-extrabold text-base">Educ-Mania</span>
        </button>

        <div className="flex items-center gap-2.5 text-xs font-mono font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400">
            <Flame className="w-3.5 h-3.5 fill-current" /> {user.streakDays}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Coins className="w-3.5 h-3.5" /> {user.coins}
          </span>
          <button
            type="button"
            onClick={() => navigate('ranking')}
            aria-label="Ranking"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Trophy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('shop')}
            aria-label="Loja"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('settings')}
            aria-label="Configurações"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-6 pb-20 lg:pb-8">
        {route === 'home' && (
          <HomeDashboard
            user={user}
            onNavigate={navigate}
            onOpenTrail={openTrail}
            onLaunchStage={handleSelectStage}
            onOpenChest={handleOpenChest}
          />
        )}
        {route === 'areas' && <AreasView user={user} onOpenTrail={openTrail} />}
        {route === 'trail' && (
          <TrailMapView
            user={user}
            areaId={activeArea}
            onChangeArea={openTrail}
            onSelectStage={handleSelectStage}
            onOpenChest={handleOpenChest}
            onStartUnitReview={handleStartUnitReview}
          />
        )}
        {route === 'arcade' && (
          <ArcadeCatalogView
            defaultArea={activeArea}
            playedModes={user.playedModes}
            onLaunchPractice={handleLaunchPractice}
          />
        )}
        {route === 'review' && <ReviewView user={user} onStartReview={handleStartReview} />}
        {route === 'ranking' && <RankingView user={user} initialArea={activeArea} />}
        {route === 'shop' && (
          <ShopRewardsView
            user={user}
            onBuyOrEquip={handleBuyOrEquip}
            onApplyFreePreset={handleApplyFreePreset}
          />
        )}
        {route === 'profile' && (
          <ProfileView user={user} onRename={handleRename} onNavigate={navigate} />
        )}
        {route === 'achievements' && <AchievementsView user={user} />}
        {route === 'history' && <HistoryView user={user} />}
        {route === 'settings' && (
          <SettingsView
            user={user}
            onUpdateSettings={handleUpdateSettings}
            onUpdateDailyGoal={handleUpdateDailyGoal}
            onResetProgress={handleResetProgress}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Compact Right Contextual Rail on xl */}
      {showRightRail && totals && (
        <aside className="hidden xl:flex xl:flex-col xl:w-72 shrink-0 sticky top-0 h-screen border-l border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-5 gap-5">
          <div className="flex items-center justify-between text-sm font-mono font-bold tabular-nums">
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

          <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display font-bold text-sm inline-flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#16A34A]" /> Meta diária
              </span>
              <span className="text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {dailyXp}/{user.dailyGoal}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div style={{ width: `${dailyPct}%` }} className="h-full rounded-full bg-[#16A34A]" />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
            <p className="font-display font-bold text-sm">Atalho das trilhas</p>
            {AREA_LIST.map((a) => {
              const s = computeAreaStats(user, a.id);
              const total = getAllStagesInArea(a.id).filter((st) => st.kind !== 'chest').length;
              const isSelected = route === 'trail' && activeArea === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    openTrail(a.id);
                  }}
                  className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate">{a.shortName}</span>
                    <span className="font-mono tabular-nums" style={{ color: a.color }}>
                      {s.score} pts
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    {s.completedStages}/{total} fases · {s.stars} ★
                  </p>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-auto leading-relaxed">
            {user.isGuest
              ? 'Modo Visitante local. Entre com Google para salvar na nuvem e disputar o ranking global.'
              : 'Sincronização em nuvem ativa com o Ranking Global.'}
          </p>
        </aside>
      )}

      {/* Compact Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[58px] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active =
            route === item.id ||
            (item.id === 'profile' && (route === 'achievements' || route === 'history'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                sound.playClick();
                navigate(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-bold cursor-pointer ${
                active ? 'text-[#1D6FE2] dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Chest Reward Modal */}
      {chestModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setChestModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-700 p-6 text-center animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center mx-auto mb-3">
              <Gift className="w-9 h-9" />
            </div>
            <h3 className="font-display font-extrabold text-2xl">{chestModal.title}</h3>
            <p className="font-mono font-extrabold text-2xl text-amber-600 dark:text-amber-400 mt-2 inline-flex items-center gap-1.5 tabular-nums">
              <Coins className="w-6 h-6" /> +{chestModal.coins} moedas
            </p>
            {chestModal.achievements.length > 0 && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-2">
                Conquista desbloqueada: {chestModal.achievements.join(', ')}
              </p>
            )}
            <button
              type="button"
              onClick={() => setChestModal(null)}
              className="btn-tactile w-full mt-5 py-3 rounded-xl bg-amber-500 border-b-4 border-amber-700 text-white font-display font-bold text-sm cursor-pointer"
            >
              Coletar recompensa
            </button>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs sm:text-sm font-display font-bold shadow-lg animate-pop-in max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
