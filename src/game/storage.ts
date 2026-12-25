import type { LeaderboardEntry, LeaderboardTab, SaveData, Settings } from './types';
import { getTodayKey, getWeekKey } from './levels';

const SAVE_KEY = 'podlahar_save_v1';
const SETTINGS_KEY = 'podlahar_settings_v1';
const LB_KEY = 'podlahar_leaderboard_v1';

export const DEFAULT_SETTINGS: Settings = {
  lang: 'cs',
  soundEnabled: true,
  vibrationEnabled: true,
  quality: 'auto',
};

export const DEFAULT_SAVE: SaveData = {
  playerName: '',
  coins: 120,
  unlockedLevelIdx: 2, // Věžák i babička a mladý pár přístupné hned, boss po dokončení
  bestScores: {},
  upgrades: {
    kachna: 0,
    knife: 0,
    listerka: 0,
    kacakyWheels: 0,
  },
  badges: [],
  dailyStreak: 0,
  lastDailyClaim: '',
  lastDailyComplete: '',
  crystalFoundDate: '',
  totalJobs: 0,
  hasNepokornyFolder: false,
  towerProgressFloor: 1,
  towerCompleted: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function loadSettings(): Settings {
  return safeRead<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // storage quota ignored
  }
}

export function loadSave(): SaveData {
  const raw = safeRead<SaveData>(SAVE_KEY, DEFAULT_SAVE);
  return {
    ...DEFAULT_SAVE,
    ...raw,
    upgrades: { ...DEFAULT_SAVE.upgrades, ...(raw.upgrades ?? {}) },
    bestScores: raw.bestScores ?? {},
    badges: Array.isArray(raw.badges) ? raw.badges : [],
    towerProgressFloor: Math.max(1, Math.min(16, Number(raw.towerProgressFloor) || 1)),
    towerCompleted: Boolean(raw.towerCompleted),
  };
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // storage quota ignored
  }
}

function seedLocalLeaderboard(): LeaderboardEntry[] {
  const today = getTodayKey();
  const week = getWeekKey();
  return [
    { id: 'seed1', playerName: 'Pipap', score: 6420, mode: 'overall', dateKey: today, weekKey: week, levelId: 'tower_u', source: 'local' },
    { id: 'seed2', playerName: 'Perry', score: 5680, mode: 'overall', dateKey: today, weekKey: week, levelId: 'tower_u', source: 'local' },
    { id: 'seed3', playerName: 'Jiřík', score: 5210, mode: 'weekly', dateKey: today, weekKey: week, levelId: 'couple_loft', source: 'local' },
    { id: 'seed4', playerName: 'Juve', score: 4890, mode: 'daily', dateKey: today, weekKey: week, levelId: `daily_${today}`, source: 'local' },
    { id: 'seed5', playerName: 'Juve', score: 2540, mode: 'kacaky', dateKey: today, weekKey: week, timeSec: 18.4, source: 'local' },
    { id: 'seed6', playerName: 'Pipap', score: 2380, mode: 'stairs', dateKey: today, weekKey: week, timeSec: 21.8, source: 'local' },
  ];
}

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return seedLocalLeaderboard();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : seedLocalLeaderboard();
  } catch {
    return seedLocalLeaderboard();
  }
}

export function addLocalLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const list = loadLocalLeaderboard();
  const next = [...list, { ...entry, source: 'local' as const }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 120);
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function filterLeaderboard(entries: LeaderboardEntry[], tab: LeaderboardTab): LeaderboardEntry[] {
  const today = getTodayKey();
  const week = getWeekKey();
  return entries
    .filter((e) => {
      if (tab === 'overall') return e.mode === 'overall' || e.mode === 'weekly' || e.mode === 'daily';
      if (tab === 'weekly') return e.weekKey === week && (e.mode === 'overall' || e.mode === 'weekly' || e.mode === 'daily');
      if (tab === 'daily') return e.dateKey === today && e.mode === 'daily';
      return e.mode === tab;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);
}
