import { User as FirebaseUser, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  computeAreaStats,
  computeTotalStats,
  createEmptyUser,
  DEFAULT_SETTINGS,
  loadDatabase,
  normalizeAvatar,
  persistUser,
  setActiveSessionUserId,
} from './storage';
import { AreaId, AvatarConfig, GameModeId, StageProgress, UserProfile, UserSettings } from '../types/game';
import { todayKey } from './utils';

export interface CloudRankingRow {
  userId: string;
  name: string;
  avatar: AvatarConfig;
  totalScore: number;
  totalStars: number;
  totalCompleted: number;
  scoreTecnologia: number;
  scoreGerais: number;
  scoreMatematica: number;
  scoreSaude: number;
  starsTecnologia: number;
  starsGerais: number;
  starsMatematica: number;
  starsSaude: number;
  stagesTecnologia: number;
  stagesGerais: number;
  stagesMatematica: number;
  stagesSaude: number;
  updatedAtIso: string;
}

function clampName(raw: string | null | undefined): string {
  const clean = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (clean.length >= 2) return clean.slice(0, 40);
  return 'Jogador';
}

function buildPublicScorePayload(user: UserProfile, isCreate: boolean) {
  const tec = computeAreaStats(user, 'tecnologia');
  const ger = computeAreaStats(user, 'conhecimentos-gerais');
  const mat = computeAreaStats(user, 'matematica');
  const sau = computeAreaStats(user, 'saude');
  const totals = computeTotalStats(user);

  const base = {
    name: clampName(user.name),
    avatar: normalizeAvatar(user.avatar),
    totalScore: Math.max(0, Math.min(10000000, Math.round(totals.totalScore))),
    totalStars: Math.max(0, Math.min(10000, Math.round(totals.totalStars))),
    totalCompleted: Math.max(0, Math.min(1000, Math.round(totals.totalCompleted))),
    scoreTecnologia: Math.max(0, Math.min(5000000, Math.round(tec.score))),
    scoreGerais: Math.max(0, Math.min(5000000, Math.round(ger.score))),
    scoreMatematica: Math.max(0, Math.min(5000000, Math.round(mat.score))),
    scoreSaude: Math.max(0, Math.min(5000000, Math.round(sau.score))),
    starsTecnologia: Math.max(0, Math.min(5000, Math.round(tec.stars))),
    starsGerais: Math.max(0, Math.min(5000, Math.round(ger.stars))),
    starsMatematica: Math.max(0, Math.min(5000, Math.round(mat.stars))),
    starsSaude: Math.max(0, Math.min(5000, Math.round(sau.stars))),
    stagesTecnologia: Math.max(0, Math.min(500, Math.round(tec.completedStages))),
    stagesGerais: Math.max(0, Math.min(500, Math.round(ger.completedStages))),
    stagesMatematica: Math.max(0, Math.min(500, Math.round(mat.completedStages))),
    stagesSaude: Math.max(0, Math.min(500, Math.round(sau.completedStages))),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    return {
      userId: user.id,
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

function buildPrivatePayload(user: UserProfile, isCreate: boolean) {
  const safeProgress: Record<string, StageProgress> = {};
  Object.entries(user.stageProgress).slice(0, 400).forEach(([k, v]) => {
    safeProgress[k] = v;
  });

  const validAreas: AreaId[] = ['tecnologia', 'conhecimentos-gerais', 'matematica', 'saude'];
  const safeLastArea: AreaId = validAreas.includes(user.lastArea) ? user.lastArea : 'tecnologia';

  const base = {
    email: (user.email ?? '').trim().slice(0, 160),
    name: clampName(user.name),
    coins: Math.max(0, Math.min(10000000, Math.round(user.coins))),
    streakDays: Math.max(0, Math.min(10000, Math.round(user.streakDays))),
    lastPlayDate: (user.lastPlayDate ?? '').slice(0, 20),
    dailyXp: Math.max(0, Math.min(1000000, Math.round(user.dailyXp))),
    dailyXpDate: (user.dailyXpDate ?? todayKey()).slice(0, 20),
    dailyGoal: Math.max(100, Math.min(5000, Math.round(user.dailyGoal || 500))),
    lastArea: safeLastArea,
    bossesDefeated: Math.max(0, Math.min(10000, Math.round(user.bossesDefeated))),
    avatar: normalizeAvatar(user.avatar),
    unlockedCosmetics: user.unlockedCosmetics.slice(0, 200),
    achievements: user.achievements.slice(0, 100),
    openedChests: user.openedChests.slice(0, 200),
    playedModes: user.playedModes.slice(0, 100),
    stageProgress: safeProgress,
    settings: {
      sfx: Boolean(user.settings.sfx),
      music: Boolean(user.settings.music),
      darkMode: Boolean(user.settings.darkMode),
      reducedMotion: Boolean(user.settings.reducedMotion),
      unlockAllPractice: Boolean(user.settings.unlockAllPractice),
    },
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    return {
      ownerId: user.id,
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

export async function syncUserToCloud(user: UserProfile): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || fbUser.uid !== user.id || user.isGuest || !fbUser.emailVerified) {
    return;
  }

  const privateRef = doc(db, 'userPrivate', fbUser.uid);
  const publicRef = doc(db, 'leaderboard', fbUser.uid);

  try {
    const privSnap = await getDoc(privateRef);
    if (privSnap.exists()) {
      await updateDoc(privateRef, buildPrivatePayload(user, false));
    } else {
      await setDoc(privateRef, buildPrivatePayload(user, true));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userPrivate/${fbUser.uid}`);
  }

  try {
    const pubSnap = await getDoc(publicRef);
    if (pubSnap.exists()) {
      await updateDoc(publicRef, buildPublicScorePayload(user, false));
    } else {
      await setDoc(publicRef, buildPublicScorePayload(user, true));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `leaderboard/${fbUser.uid}`);
  }
}

export async function loadOrCreateCloudUser(fbUser: FirebaseUser): Promise<UserProfile> {
  const localDb = loadDatabase();
  const cached = localDb.users[fbUser.uid];
  const privateRef = doc(db, 'userPrivate', fbUser.uid);

  let snapData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(privateRef);
    if (snap.exists()) {
      snapData = snap.data() as Record<string, unknown>;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userPrivate/${fbUser.uid}`);
  }

  if (snapData) {
    const mergedSettings: UserSettings = {
      ...DEFAULT_SETTINGS,
      ...((snapData.settings as Partial<UserSettings>) ?? {}),
    };
    const merged: UserProfile = {
      ...createEmptyUser({
        id: fbUser.uid,
        name: clampName((snapData.name as string) || fbUser.displayName),
        email: (snapData.email as string) || fbUser.email || '',
        passwordHash: '',
        salt: '',
        isGuest: false,
        avatar: normalizeAvatar(snapData.avatar as Partial<AvatarConfig>),
      }),
      coins: typeof snapData.coins === 'number' ? snapData.coins : 120,
      streakDays: typeof snapData.streakDays === 'number' ? snapData.streakDays : 0,
      lastPlayDate: (snapData.lastPlayDate as string) || null,
      dailyXp: typeof snapData.dailyXp === 'number' ? snapData.dailyXp : 0,
      dailyXpDate: (snapData.dailyXpDate as string) || todayKey(),
      dailyGoal: typeof snapData.dailyGoal === 'number' ? snapData.dailyGoal : 500,
      lastArea: ((snapData.lastArea as AreaId) || 'tecnologia'),
      bossesDefeated: typeof snapData.bossesDefeated === 'number' ? snapData.bossesDefeated : 0,
      avatar: normalizeAvatar(snapData.avatar as Partial<AvatarConfig>),
      unlockedCosmetics: Array.isArray(snapData.unlockedCosmetics)
        ? (snapData.unlockedCosmetics as string[])
        : createEmptyUser({ id: fbUser.uid, name: 'Jogador', email: '', passwordHash: '', salt: '', isGuest: false }).unlockedCosmetics,
      achievements: Array.isArray(snapData.achievements) ? (snapData.achievements as string[]) : [],
      openedChests: Array.isArray(snapData.openedChests) ? (snapData.openedChests as string[]) : [],
      playedModes: Array.isArray(snapData.playedModes) ? (snapData.playedModes as GameModeId[]) : [],
      stageProgress: (snapData.stageProgress as Record<string, StageProgress>) ?? {},
      settings: mergedSettings,
      matchHistory: cached?.matchHistory ?? [],
      wrongQuestions: cached?.wrongQuestions ?? {},
      masteredQuestionIds: cached?.masteredQuestionIds ?? [],
      areaBestDate: cached?.areaBestDate ?? {},
    };
    persistUser(merged);
    setActiveSessionUserId(merged.id);
    return merged;
  }

  // First login for this Google account
  const fresh = createEmptyUser({
    id: fbUser.uid,
    name: clampName(fbUser.displayName || fbUser.email?.split('@')[0]),
    email: fbUser.email ?? '',
    passwordHash: '',
    salt: '',
    isGuest: false,
  });
  persistUser(fresh);
  setActiveSessionUserId(fresh.id);
  await syncUserToCloud(fresh);
  return fresh;
}

export async function signInWithGoogleCloud(): Promise<
  { ok: true; user: UserProfile } | { ok: false; error: string }
> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const user = await loadOrCreateCloudUser(cred.user);
    return { ok: true, user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    console.error('Google Sign-In error:', code, err);
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Login com Google cancelado.' };
    }
    if (code === 'auth/popup-blocked') {
      return { ok: false, error: 'O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.' };
    }
    if (code === 'auth/unauthorized-domain') {
      return { ok: false, error: 'Este domínio ainda não está autorizado no Firebase Authentication.' };
    }
    if (code === 'auth/operation-not-allowed') {
      return { ok: false, error: 'O login com Google precisa estar ativado no console do Firebase Authentication.' };
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: 'Sem conexão com a internet. Verifique sua rede e tente novamente.' };
    }
    return { ok: false, error: `Não foi possível entrar com o Google agora (${code || 'erro inesperado'}).` };
  }
}

export async function signOutCloud(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

export async function fetchGlobalRanking(): Promise<CloudRankingRow[]> {
  if (!auth.currentUser) return [];
  const q = query(
    collection(db, 'leaderboard'),
    where('totalScore', '>=', 0),
    orderBy('totalScore', 'desc'),
    limit(50)
  );
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const updatedTs = data.updatedAt as { toDate?: () => Date } | undefined;
      return {
        userId: String(data.userId ?? d.id),
        name: clampName(data.name as string),
        avatar: normalizeAvatar(data.avatar as Partial<AvatarConfig>),
        totalScore: Number(data.totalScore ?? 0),
        totalStars: Number(data.totalStars ?? 0),
        totalCompleted: Number(data.totalCompleted ?? 0),
        scoreTecnologia: Number(data.scoreTecnologia ?? 0),
        scoreGerais: Number(data.scoreGerais ?? 0),
        scoreMatematica: Number(data.scoreMatematica ?? 0),
        scoreSaude: Number(data.scoreSaude ?? 0),
        starsTecnologia: Number(data.starsTecnologia ?? 0),
        starsGerais: Number(data.starsGerais ?? 0),
        starsMatematica: Number(data.starsMatematica ?? 0),
        starsSaude: Number(data.starsSaude ?? 0),
        stagesTecnologia: Number(data.stagesTecnologia ?? 0),
        stagesGerais: Number(data.stagesGerais ?? 0),
        stagesMatematica: Number(data.stagesMatematica ?? 0),
        stagesSaude: Number(data.stagesSaude ?? 0),
        updatedAtIso: updatedTs?.toDate ? updatedTs.toDate().toISOString() : new Date().toISOString(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'leaderboard');
  }
}
