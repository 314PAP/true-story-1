export type Lang = 'cs' | 'en';

export type ScreenId =
  | 'loading'
  | 'menu'
  | 'modes'
  | 'playing'
  | 'beernight'
  | 'caravan'
  | 'leaderboard'
  | 'howto'
  | 'settings'
  | 'result';

export type GameMode = 'job' | 'daily' | 'kacaky' | 'kacaky2p' | 'stairs';

export type FloorMaterial = 'pvc_grey' | 'wood_oak' | 'tile_stone' | 'pvc_warm' | 'pvc_slate';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type StepId =
  | 'grind'
  | 'vacuum'
  | 'primer'
  | 'layout'
  | 'glue1'
  | 'glue2'
  | 'weld'
  | 'skirting';

export type CharacterId = 'pipap' | 'perry' | 'jirik' | 'juve' | 'pepa' | 'pokorny' | 'grandma' | 'couple' | 'manager';

export type UpgradeId = 'kachna' | 'knife' | 'listerka' | 'kacakyWheels';

export type BadgeId = 'clean_seam' | 'zero_waste' | 'speed_runner' | 'crystal_finder' | 'beat_pokorny' | 'streak_3' | 'kacaky_pro';

export type LeaderboardTab = 'overall' | 'weekly' | 'daily' | 'kacaky' | 'stairs';

export interface RoomRect {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface SeamDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  kind: 'main' | 'cross';
}

export interface LevelDef {
  id: string;
  customer: CharacterId;
  titleKey: string;
  descKey: string;
  material: FloorMaterial;
  difficulty: Difficulty;
  parTimeSec: number;
  isBoss?: boolean;
  isTower?: boolean;
  isDaily?: boolean;
  towerFloor?: number;
  callIntervalSec?: number;
  rewardCoins: number;
  rooms: RoomRect[];
  seams: SeamDef[];
  requiredStrips: number;
  rollWidthM: number;
  targetAreaM2: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export interface Settings {
  lang: Lang;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  quality: 'auto' | 'high' | 'medium' | 'low';
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  mode: LeaderboardTab;
  dateKey: string;
  weekKey: string;
  levelId?: string;
  timeSec?: number;
  wastePct?: number;
  source?: 'firebase' | 'local';
}

export interface SaveData {
  playerName: string;
  coins: number;
  unlockedLevelIdx: number;
  bestScores: Record<string, number>;
  upgrades: Record<UpgradeId, number>;
  badges: BadgeId[];
  dailyStreak: number;
  lastDailyClaim: string;
  lastDailyComplete: string;
  crystalFoundDate: string;
  totalJobs: number;
  hasNepokornyFolder: boolean;
  towerProgressFloor: number;
  towerCompleted: boolean;
}

export interface StepResult {
  step: StepId;
  accuracy: number; // 0..100
  wastePct: number; // 0..100
  timeSec: number;
}

export interface JobRunResult {
  mode: GameMode;
  levelId: string;
  score: number;
  basePoints: number;
  wastePct: number;
  seamAccuracy: number;
  timeSec: number;
  comboMax: number;
  pokornyDefeated: boolean;
  earnedCoins: number;
  newBadges: BadgeId[];
  winner2P?: 1 | 2 | 0;
  p1Time?: number;
  p2Time?: number;
  isNewBest: boolean;
  evidenceCollected?: number;
  towerFloor?: number;
  towerCompleted?: boolean;
}

export interface PokornyCall {
  active: boolean;
  quoteKey: string;
  delaySec: number;
  penaltyKind: 'change' | 'call' | 'obstacle';
  progress: number;
}

export interface DialogueToast {
  speaker: CharacterId;
  text: string;
  tone: 'info' | 'warn' | 'good';
}

export interface ChallengeInfo {
  targetScore: number;
  challengerName: string;
  mode: LeaderboardTab;
}

export interface WorkZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  labelKey: string;
}

export interface JobHudState {
  playerX: number;
  playerZ: number;
  zonesDone: number;
  zonesTotal: number;
  inActiveZone: boolean;
  activeZonePct: number;
  totalPct: number;
  working: boolean;
  completedStepId?: StepId;
  distToNext: number;
}

export const STEP_ORDER: StepId[] = [
  'grind',
  'vacuum',
  'primer',
  'layout',
  'glue1',
  'glue2',
  'weld',
  'skirting',
];

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
export const BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';
export const FB_PAGE_URL = 'https://www.facebook.com/pipap.tvorba';
export const MORE_GAMES_URL = 'https://314pap.github.io/pipap-tvorba/';
