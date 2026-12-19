export type AreaId =
  | 'tecnologia'
  | 'conhecimentos-gerais'
  | 'matematica'
  | 'saude';

export type Difficulty = 'facil' | 'medio' | 'dificil';

export type SpecialModeId =
  | 'knowledge-racing'
  | 'tower-defense'
  | 'boss-battle'
  | 'investigacao-digital'
  | 'platformer'
  | 'space-invaders'
  | 'pac-mania'
  | 'tetris-quiz'
  | 'mystery-quest'
  | 'simon-edu'
  | 'arkanoid-edu'
  | 'mina-edu';

export type NormalModeId =
  | 'questionario'
  | 'verdadeiro-falso'
  | 'anagrama'
  | 'desembaralhe'
  | 'complete-frase'
  | 'digite-resposta'
  | 'associacao'
  | 'combine-pares'
  | 'classificacao'
  | 'classificacao-rapida'
  | 'ordem-classificacao'
  | 'forca'
  | 'caca-palavras'
  | 'palavras-cruzadas'
  | 'roleta'
  | 'abra-caixa'
  | 'flashcards'
  | 'cartas-aleatorias'
  | 'game-show'
  | 'risco-recompensa'
  | 'estoura-baloes'
  | 'toupeiras'
  | 'frutas-voadoras'
  | 'aviao'
  | 'par-sem-par'
  | 'assista-memorize'
  | 'vire-pecas'
  | 'soletrando'
  | 'labirinto-rapido'
  | 'gerador-matematico'
  | 'imagem-legenda'
  | 'quiz-revelacao';

export type GameModeId = SpecialModeId | NormalModeId;

export interface AreaMeta {
  id: AreaId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  lipColor: string;
  softBg: string;
  darkSoftBg: string;
  textColor: string;
  darkTextColor: string;
  borderColor: string;
  topics: string[];
  bossName: string;
  bossTitle: string;
  rpgTheme: 'lab' | 'village' | 'temple' | 'clinic';
}

export interface Question {
  id: string;
  area: AreaId;
  unidade: number;
  subtopico: string;
  nivel: Difficulty;
  enunciado: string;
  alternativas: [string, string, string, string];
  correta: number;
  dica: string;
  explicacao: string;
  termo?: string;
  definicaoCurta?: string;
  pontos: number;
}

export interface TermPair {
  id: string;
  area: AreaId;
  termo: string;
  definicao: string;
  dica: string;
}

export interface ClassificationSet {
  id: string;
  area: AreaId;
  titulo: string;
  categorias: string[];
  itens: { texto: string; categoria: number; explicacao: string }[];
}

export interface SequenceSet {
  id: string;
  area: AreaId;
  titulo: string;
  instrucao: string;
  itensOrdenados: string[];
  explicacao: string;
}

export interface DiagramPin {
  id: string;
  x: number;
  y: number;
  label: string;
  dica: string;
}

export interface DiagramSet {
  id: string;
  area: AreaId;
  titulo: string;
  subtitulo: string;
  svgKey:
    | 'cpu-arch'
    | 'osi-net'
    | 'earth-layers'
    | 'brazil-regions'
    | 'right-triangle'
    | 'cartesian'
    | 'heart'
    | 'food-pyramid';
  pins: DiagramPin[];
  explicacao: string;
}

export interface InvestigationCase {
  id: string;
  area: AreaId;
  titulo: string;
  codinome: string;
  briefing: string;
  suspeitos: { nome: string; papel: string; pista: string }[];
  culpadoIndex: number;
  arquivos: {
    nome: string;
    bloqueado: boolean;
    conteudo: string;
    pistaRevelada: string;
  }[];
  conclusao: string;
}

export type StageKind = 'normal' | 'special' | 'boss' | 'chest' | 'review';

export interface TrailStage {
  id: string;
  area: AreaId;
  unitNumber: number;
  orderInUnit: number;
  globalIndex: number;
  title: string;
  subtitle: string;
  kind: StageKind;
  mode: GameModeId;
  chestCoins?: number;
}

export interface TrailUnit {
  id: string;
  area: AreaId;
  number: number;
  title: string;
  description: string;
  subtopics: string[];
  stages: TrailStage[];
}

export interface GameModeMeta {
  id: GameModeId;
  name: string;
  shortName: string;
  category:
    | 'Arcade Especial'
    | 'Estratégia & RPG'
    | 'Quiz & Raciocínio'
    | 'Palavras & Escrita'
    | 'Memória & Associação'
    | 'Ação Rápida'
    | 'Visual & Lógica';
  isSpecial: boolean;
  highDifficulty?: boolean;
  description: string;
  controls: string;
  objective: string;
}

export interface AnsweredRecord {
  questionId: string;
  enunciado: string;
  selectedLabel: string;
  correctLabel: string;
  correct: boolean;
  explicacao: string;
  subtopico?: string;
}

export interface GameEngineResult {
  completed: boolean;
  score: number;
  correctCount: number;
  wrongCount: number;
  maxCombo: number;
  timeSec: number;
  stars: 0 | 1 | 2 | 3;
  records: AnsweredRecord[];
  bonusLabel?: string;
}

export interface GameEngineProps {
  area: AreaMeta;
  stageTitle: string;
  difficulty: Difficulty;
  questions: Question[];
  terms: TermPair[];
  onFinish: (result: GameEngineResult) => void;
  onExit: () => void;
  onScoreChange?: (score: number, combo: number, lives?: number) => void;
  endless?: boolean;
}

export interface StageProgress {
  completed: boolean;
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  attempts: number;
  bestTimeSec: number;
  lastDifficulty: Difficulty;
  updatedAt: string;
}

export interface MatchRecord {
  id: string;
  stageId: string;
  stageTitle: string;
  area: AreaId;
  mode: GameModeId;
  difficulty: Difficulty;
  score: number;
  scoreDelta: number;
  correctCount: number;
  wrongCount: number;
  maxCombo: number;
  timeSec: number;
  stars: 0 | 1 | 2 | 3;
  completed: boolean;
  isPractice: boolean;
  playedAt: string;
}

export interface AvatarConfig {
  body: 'female' | 'male' | 'neutral';
  color: string;
  bg: string;
  skin: string;
  hairStyle:
    | 'short'
    | 'curly'
    | 'long'
    | 'wavy'
    | 'ponytail'
    | 'twintails'
    | 'braids'
    | 'sidebraid'
    | 'pixie'
    | 'spiky'
    | 'mohawk'
    | 'bob'
    | 'afro'
    | 'bun'
    | 'buzz';
  hairColor: string;
  eyeStyle: 'round' | 'happy' | 'almond' | 'wink' | 'focused' | 'lashes';
  eyeColor: string;
  mouth: 'smile' | 'grin' | 'calm' | 'surprised' | 'cat' | 'lips';
  outfit:
    | 'tshirt'
    | 'casual_dress'
    | 'blouse_skirt'
    | 'sporty'
    | 'hoodie'
    | 'tunic'
    | 'explorer'
    | 'karate'
    | 'nurse'
    | 'jacket'
    | 'ninja'
    | 'labcoat'
    | 'pirate'
    | 'mage'
    | 'sorceress'
    | 'cleric'
    | 'magical'
    | 'suit'
    | 'armor'
    | 'valkyrie'
    | 'royal'
    | 'princess'
    | 'cape'
    | 'space';
  outfitColor: string;
  hat:
    | 'none'
    | 'bow_hair'
    | 'flower_crown'
    | 'headband'
    | 'beret'
    | 'cat_ears'
    | 'tiara'
    | 'bandana'
    | 'beanie'
    | 'cap'
    | 'headphones'
    | 'nurse_cap'
    | 'explorer_hat'
    | 'hood'
    | 'pirate_hat'
    | 'witch_hat'
    | 'wizard'
    | 'knight_helm'
    | 'viking_helm'
    | 'helmet'
    | 'halo'
    | 'crown';
  eyes: 'normal' | 'glasses' | 'roundglasses' | 'sunglasses' | 'visor' | 'star';
  accessory:
    | 'none'
    | 'earrings'
    | 'scarf'
    | 'necklace'
    | 'tie'
    | 'bowtie'
    | 'pin'
    | 'bouquet'
    | 'backpack'
    | 'spellbook'
    | 'crystal_orb'
    | 'magic_wand'
    | 'dagger'
    | 'sword'
    | 'energy_sword'
    | 'staff'
    | 'bow'
    | 'axe'
    | 'guitar'
    | 'shield'
    | 'wings'
    | 'cat_pet'
    | 'dog_pet';
  frame: 'classic' | 'cobalt' | 'emerald' | 'rose' | 'violet' | 'gold';
}

export interface CosmeticItem {
  id: string;
  name: string;
  slot: keyof AvatarConfig;
  value: string;
  price: number;
  previewColor?: string;
}

export interface UserSettings {
  sfx: boolean;
  music: boolean;
  darkMode: boolean;
  reducedMotion: boolean;
  unlockAllPractice: boolean;
}

export interface WrongQuestionStat {
  questionId: string;
  area: AreaId;
  misses: number;
  lastMissedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  isGuest: boolean;
  createdAt: string;
  coins: number;
  streakDays: number;
  lastPlayDate: string | null;
  dailyXp: number;
  dailyXpDate: string | null;
  dailyGoal: number;
  lastArea: AreaId;
  stageProgress: Record<string, StageProgress>;
  openedChests: string[];
  areaBestDate: Partial<Record<AreaId, string>>;
  matchHistory: MatchRecord[];
  wrongQuestions: Record<string, WrongQuestionStat>;
  masteredQuestionIds: string[];
  achievements: string[];
  unlockedCosmetics: string[];
  avatar: AvatarConfig;
  settings: UserSettings;
  playedModes: GameModeId[];
  bossesDefeated: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  coinsReward: number;
  icon: string;
  check: (user: UserProfile, totalScore: number, totalStars: number) => boolean;
}

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'home'
  | 'areas'
  | 'trail'
  | 'arcade'
  | 'review'
  | 'ranking'
  | 'shop'
  | 'profile'
  | 'achievements'
  | 'history'
  | 'settings'
  | 'play';

export interface ActiveSession {
  stage: TrailStage;
  isPractice: boolean;
  isReview?: boolean;
  customQuestions?: Question[];
  presetDifficulty?: Difficulty;
  endless?: boolean;
}

export interface RankingEntry {
  userId: string;
  name: string;
  avatar: AvatarConfig;
  score: number;
  stars: number;
  completedStages: number;
  highestUnit: number;
  bestDate: string;
}
