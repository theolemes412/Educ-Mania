import {
  AreaId,
  AvatarConfig,
  GameEngineResult,
  MatchRecord,
  RankingEntry,
  TrailStage,
  UserProfile,
  UserSettings,
} from '../types/game';
import { todayKey, uid, yesterdayKey } from './utils';
import { ACHIEVEMENTS } from '../data/meta';

const DB_KEY = 'educmania_local_db_v1';
const SESSION_KEY = 'educmania_session_uid_v1';

export interface LocalDatabase {
  users: Record<string, UserProfile>;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  body: 'neutral',
  color: '#1D6FE2',
  bg: '#EBF3FF',
  skin: '#E8B088',
  hairStyle: 'short',
  hairColor: '#3B281E',
  eyeStyle: 'round',
  eyeColor: '#2C1E14',
  mouth: 'smile',
  outfit: 'tshirt',
  outfitColor: '#1D6FE2',
  hat: 'none',
  eyes: 'normal',
  accessory: 'none',
  frame: 'classic',
};

export const DEFAULT_SETTINGS: UserSettings = {
  sfx: true,
  music: false,
  darkMode: false,
  reducedMotion: false,
  unlockAllPractice: false,
};

export function normalizeAvatar(raw?: Partial<AvatarConfig> | null): AvatarConfig {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const str = (val: unknown, fallback: string, maxLen: number) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim().slice(0, maxLen) : fallback;
  const rawBody = safe.body;
  const body: AvatarConfig['body'] =
    rawBody === 'female' || rawBody === 'male' || rawBody === 'neutral' ? rawBody : 'neutral';
  return {
    body,
    color: str(safe.color, DEFAULT_AVATAR.color, 20),
    bg: str(safe.bg, DEFAULT_AVATAR.bg, 20),
    skin: str(safe.skin, DEFAULT_AVATAR.skin, 20),
    hairStyle: str(safe.hairStyle, DEFAULT_AVATAR.hairStyle, 32) as AvatarConfig['hairStyle'],
    hairColor: str(safe.hairColor, DEFAULT_AVATAR.hairColor, 20),
    eyeStyle: str(safe.eyeStyle, DEFAULT_AVATAR.eyeStyle, 32) as AvatarConfig['eyeStyle'],
    eyeColor: str(safe.eyeColor, DEFAULT_AVATAR.eyeColor, 20),
    mouth: str(safe.mouth, DEFAULT_AVATAR.mouth, 32) as AvatarConfig['mouth'],
    outfit: str(safe.outfit, DEFAULT_AVATAR.outfit, 32) as AvatarConfig['outfit'],
    outfitColor: str(safe.outfitColor, DEFAULT_AVATAR.outfitColor, 20),
    hat: str(safe.hat, DEFAULT_AVATAR.hat, 32) as AvatarConfig['hat'],
    eyes: str(safe.eyes, DEFAULT_AVATAR.eyes, 32) as AvatarConfig['eyes'],
    accessory: str(safe.accessory, DEFAULT_AVATAR.accessory, 32) as AvatarConfig['accessory'],
    frame: str(safe.frame, DEFAULT_AVATAR.frame, 32) as AvatarConfig['frame'],
  };
}

export function isRemoteBackendConfigured(): boolean {
  return true;
}

export function loadDatabase(): LocalDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return { users: {} };
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.users) return { users: {} };
    Object.keys(parsed.users).forEach((k) => {
      const u = parsed.users[k];
      if (u && typeof u === 'object') {
        u.avatar = normalizeAvatar(u.avatar);
      }
    });
    return parsed;
  } catch {
    return { users: {} };
  }
}

export function saveDatabase(db: LocalDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Storage quota exceeded — ignore gracefully
  }
}

export function getActiveSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setActiveSessionUserId(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function createEmptyUser(params: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  isGuest: boolean;
  avatar?: Partial<AvatarConfig>;
}): UserProfile {
  return {
    id: params.id,
    name: params.name.trim(),
    email: params.email.trim().toLowerCase(),
    passwordHash: params.passwordHash,
    salt: params.salt,
    isGuest: params.isGuest,
    createdAt: new Date().toISOString(),
    coins: 120,
    streakDays: 0,
    lastPlayDate: null,
    dailyXp: 0,
    dailyXpDate: todayKey(),
    dailyGoal: 500,
    lastArea: 'tecnologia',
    stageProgress: {},
    openedChests: [],
    areaBestDate: {},
    matchHistory: [],
    wrongQuestions: {},
    masteredQuestionIds: [],
    achievements: [],
    unlockedCosmetics: [
      'color-cobalt',
      'color-emerald',
      'bg-ice',
      'bg-cloud',
      'outfit-tshirt',
      'outfit-casual-dress',
      'outfit-blouse-skirt',
      'acc-none',
      'hat-none',
      'eyes-normal',
      'frame-classic',
    ],
    avatar: normalizeAvatar(params.avatar),
    settings: { ...DEFAULT_SETTINGS },
    playedModes: [],
    bossesDefeated: 0,
  };
}

export function persistUser(user: UserProfile): UserProfile {
  const db = loadDatabase();
  db.users[user.id] = user;
  saveDatabase(db);
  return user;
}

export function computeAreaStats(user: UserProfile, area: AreaId) {
  let score = 0;
  let stars = 0;
  let completedStages = 0;
  let highestUnit = 1;
  const prefix = `${area}-u`;

  Object.entries(user.stageProgress).forEach(([stageId, prog]) => {
    if (!stageId.startsWith(prefix)) return;
    score += prog.bestScore;
    stars += prog.bestStars;
    if (prog.completed) {
      completedStages += 1;
      const match = stageId.match(/-u(\d+)-/);
      if (match) {
        const u = parseInt(match[1], 10);
        if (u > highestUnit) highestUnit = u;
      }
    }
  });

  return { score, stars, completedStages, highestUnit };
}

export function computeTotalStats(user: UserProfile) {
  const areas: AreaId[] = ['tecnologia', 'conhecimentos-gerais', 'matematica', 'saude'];
  let totalScore = 0;
  let totalStars = 0;
  let totalCompleted = 0;
  areas.forEach((a) => {
    const s = computeAreaStats(user, a);
    totalScore += s.score;
    totalStars += s.stars;
    totalCompleted += s.completedStages;
  });
  const totalCorrect = user.matchHistory.reduce((acc, m) => acc + m.correctCount, 0);
  const totalWrong = user.matchHistory.reduce((acc, m) => acc + m.wrongCount, 0);
  const accuracy = totalCorrect + totalWrong > 0 ? totalCorrect / (totalCorrect + totalWrong) : 0;
  return { totalScore, totalStars, totalCompleted, totalCorrect, totalWrong, accuracy };
}

export function recordMatchOutcome(
  user: UserProfile,
  stage: TrailStage,
  difficulty: 'facil' | 'medio' | 'dificil',
  result: GameEngineResult,
  isPractice: boolean
): {
  updatedUser: UserProfile;
  scoreDelta: number;
  coinsEarned: number;
  newAchievements: string[];
  match: MatchRecord;
} {
  const now = new Date().toISOString();
  const today = todayKey();
  const yesterday = yesterdayKey();

  const next: UserProfile = {
    ...user,
    stageProgress: { ...user.stageProgress },
    wrongQuestions: { ...user.wrongQuestions },
    masteredQuestionIds: [...user.masteredQuestionIds],
    matchHistory: [...user.matchHistory],
    achievements: [...user.achievements],
    areaBestDate: { ...user.areaBestDate },
    playedModes: user.playedModes.includes(stage.mode)
      ? [...user.playedModes]
      : [...user.playedModes, stage.mode],
    lastArea: stage.area,
  };

  // Update streak
  if (next.lastPlayDate !== today) {
    next.streakDays = next.lastPlayDate === yesterday ? next.streakDays + 1 : 1;
    next.lastPlayDate = today;
  }

  // Track wrong and mastered questions for review system
  const masteredSet = new Set(next.masteredQuestionIds);
  result.records.forEach((rec) => {
    if (!rec.questionId || rec.questionId.startsWith('gen-') || rec.questionId.startsWith('dyn-')) {
      return;
    }
    if (rec.correct) {
      masteredSet.add(rec.questionId);
      if (next.wrongQuestions[rec.questionId]) {
        const cur = next.wrongQuestions[rec.questionId];
        if (cur.misses <= 1) {
          delete next.wrongQuestions[rec.questionId];
        } else {
          next.wrongQuestions[rec.questionId] = { ...cur, misses: cur.misses - 1 };
        }
      }
    } else {
      masteredSet.delete(rec.questionId);
      const prev = next.wrongQuestions[rec.questionId];
      next.wrongQuestions[rec.questionId] = {
        questionId: rec.questionId,
        area: stage.area,
        misses: (prev?.misses ?? 0) + 1,
        lastMissedAt: now,
      };
    }
  });
  next.masteredQuestionIds = Array.from(masteredSet);

  let scoreDelta = 0;
  let coinsEarned = 0;

  if (!isPractice) {
    const prev = next.stageProgress[stage.id];
    const cleanScore = Math.max(0, Math.round(result.score));
    const prevBest = prev?.bestScore ?? 0;
    const newBest = result.completed ? Math.max(prevBest, cleanScore) : prevBest;
    scoreDelta = Math.max(0, newBest - prevBest);

    const firstClear = result.completed && !prev?.completed;
    const starGain = result.completed
      ? Math.max(0, result.stars - (prev?.bestStars ?? 0))
      : 0;

    coinsEarned = firstClear
      ? 35 + result.stars * 15 + (stage.kind === 'boss' ? 80 : stage.kind === 'special' ? 30 : 0)
      : starGain * 15 + (result.completed ? 5 : 0);

    next.stageProgress[stage.id] = {
      completed: Boolean(prev?.completed || result.completed),
      bestScore: newBest,
      bestStars: Math.max(prev?.bestStars ?? 0, result.completed ? result.stars : 0) as 0 | 1 | 2 | 3,
      attempts: (prev?.attempts ?? 0) + 1,
      bestTimeSec:
        result.completed && (!prev?.bestTimeSec || result.timeSec < prev.bestTimeSec)
          ? result.timeSec
          : prev?.bestTimeSec ?? result.timeSec,
      lastDifficulty: difficulty,
      updatedAt: now,
    };

    if (scoreDelta > 0) {
      next.areaBestDate[stage.area] = now;
    }

    if (firstClear && stage.kind === 'boss') {
      next.bossesDefeated += 1;
    }
  } else {
    // Practice awards tiny coin tip for finishing without inflating campaign ranking
    coinsEarned = result.completed ? 5 : 0;
  }

  // Daily XP (counted from score gained + small completion reward)
  const xpGain = isPractice ? Math.min(80, Math.round(result.correctCount * 10)) : scoreDelta + (result.completed ? 50 : 15);
  next.dailyXp = next.dailyXpDate === today ? next.dailyXp + xpGain : xpGain;
  next.dailyXpDate = today;

  const match: MatchRecord = {
    id: uid('match'),
    stageId: stage.id,
    stageTitle: stage.title,
    area: stage.area,
    mode: stage.mode,
    difficulty,
    score: Math.max(0, Math.round(result.score)),
    scoreDelta,
    correctCount: result.correctCount,
    wrongCount: result.wrongCount,
    maxCombo: result.maxCombo,
    timeSec: result.timeSec,
    stars: result.completed ? result.stars : 0,
    completed: result.completed,
    isPractice,
    playedAt: now,
  };
  next.matchHistory = [match, ...next.matchHistory].slice(0, 120);

  // Check achievements
  const totals = computeTotalStats(next);
  const newAchievements: string[] = [];
  ACHIEVEMENTS.forEach((ach) => {
    if (!next.achievements.includes(ach.id) && ach.check(next, totals.totalScore, totals.totalStars)) {
      next.achievements.push(ach.id);
      newAchievements.push(ach.id);
      coinsEarned += ach.coinsReward;
    }
  });

  next.coins += coinsEarned;
  persistUser(next);

  return { updatedUser: next, scoreDelta, coinsEarned, newAchievements, match };
}

export function getLocalRankingForArea(area: AreaId): RankingEntry[] {
  const db = loadDatabase();
  const entries: RankingEntry[] = [];
  Object.values(db.users).forEach((u) => {
    const stats = computeAreaStats(u, area);
    if (stats.score > 0 || stats.completedStages > 0) {
      entries.push({
        userId: u.id,
        name: u.name,
        avatar: u.avatar,
        score: stats.score,
        stars: stats.stars,
        completedStages: stats.completedStages,
        highestUnit: stats.highestUnit,
        bestDate: u.areaBestDate[area] || u.createdAt,
      });
    }
  });
  entries.sort((a, b) => b.score - a.score || b.stars - a.stars);
  return entries.slice(0, 10);
}

export function isStageUnlocked(
  user: UserProfile,
  allStagesInArea: TrailStage[],
  stage: TrailStage
): boolean {
  if (user.settings.unlockAllPractice) return true;
  if (stage.globalIndex === 0) return true;
  const prev = allStagesInArea.find((s) => s.globalIndex === stage.globalIndex - 1);
  if (!prev) return true;
  if (prev.kind === 'chest') {
    const beforeChest = allStagesInArea.find((s) => s.globalIndex === stage.globalIndex - 2);
    return beforeChest ? Boolean(user.stageProgress[beforeChest.id]?.completed) : true;
  }
  return Boolean(user.stageProgress[prev.id]?.completed);
}
