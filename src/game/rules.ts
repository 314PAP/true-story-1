import type {
  BadgeId,
  ChallengeInfo,
  LeaderboardTab,
  LevelDef,
  SaveData,
  StepResult,
  UpgradeId,
} from './types';
import { UPGRADES, getTodayKey } from './levels';

export function sanitizePlayerName(raw: string): string {
  return raw
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

export function isValidPlayerName(raw: string): boolean {
  const clean = sanitizePlayerName(raw);
  return clean.length >= 2 && clean.length <= 24;
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def || currentLevel >= def.maxLevel) return 0;
  return def.baseCost + currentLevel * def.costStep;
}

export function getUpgradeMultiplier(id: UpgradeId, level: number): number {
  const clamped = Math.max(0, Math.min(5, level));
  if (id === 'kachna') return 1 + clamped * 0.16;
  if (id === 'knife') return 1 + clamped * 0.14;
  if (id === 'listerka') return 1 + clamped * 0.15;
  return 1 + clamped * 0.12;
}

/**
 * Výpočet odpadu pro krok plánování/řezání pásů PVC.
 * Hráč vybírá orientaci a délky pásů; ideální součet bez mezer = 0% odpadu.
 */
export function calculateLayoutWaste(
  targetLengths: number[],
  chosenLengths: number[],
  rotatedCorrectly: boolean
): { wastePct: number; gapPenalty: number; score: number } {
  let totalTarget = 0;
  let totalOvercut = 0;
  let gapPenalty = 0;

  for (let i = 0; i < targetLengths.length; i++) {
    const target = Math.max(0.5, targetLengths[i]);
    const chosen = Math.max(0, chosenLengths[i] ?? 0);
    totalTarget += target;
    if (chosen < target) {
      // krátký pás = chyba, mezera a nutnost nového řezu
      gapPenalty += (target - chosen) * 18;
    } else {
      totalOvercut += chosen - target;
    }
  }

  const orientationWaste = rotatedCorrectly ? 0 : 12;
  const rawWaste = totalTarget > 0 ? (totalOvercut / totalTarget) * 100 : 0;
  const wastePct = Math.round(Math.min(100, rawWaste + orientationWaste));
  const score = Math.max(0, Math.round(100 - wastePct * 1.4 - gapPenalty));
  return { wastePct, gapPenalty: Math.round(gapPenalty), score };
}

export function calculateSeamScore(deviations: number[]): number {
  if (deviations.length === 0) return 0;
  const avg = deviations.reduce((acc, d) => acc + Math.abs(d), 0) / deviations.length;
  return Math.max(0, Math.min(100, Math.round(100 - avg * 180)));
}

export function calculateJobScore(
  results: StepResult[],
  level: LevelDef,
  totalTimeSec: number,
  comboMax: number,
  hasCrystalLuck: boolean,
  pokornyDefeated: boolean
): {
  score: number;
  basePoints: number;
  wastePct: number;
  seamAccuracy: number;
  earnedCoins: number;
} {
  const avgAcc =
    results.length > 0
      ? results.reduce((s, r) => s + r.accuracy, 0) / results.length
      : 50;
  const layoutStep = results.find((r) => r.step === 'layout');
  const weldStep = results.find((r) => r.step === 'weld');
  const wastePct = layoutStep ? layoutStep.wastePct : 10;
  const seamAccuracy = weldStep ? weldStep.accuracy : avgAcc;

  const basePoints = Math.round(avgAcc * 22);
  const noWasteBonus = Math.round(Math.max(0, 20 - wastePct) * 35);
  const seamBonus = Math.round(seamAccuracy * 8);
  const speedBonus = Math.round(Math.max(0, level.parTimeSec - totalTimeSec) * 6);
  const comboBonus = comboMax * 45;
  const diffMult = level.difficulty === 'hard' ? 1.35 : level.difficulty === 'normal' ? 1.15 : 1.0;
  const bossBonus = pokornyDefeated ? 900 : 0;
  const luckBonus = hasCrystalLuck ? 1.15 : 1.0;

  const score = Math.round(
    (basePoints + noWasteBonus + seamBonus + speedBonus + comboBonus + bossBonus) *
      diffMult *
      luckBonus
  );

  const earnedCoins = Math.round(
    level.rewardCoins * (0.6 + avgAcc / 150) * (hasCrystalLuck ? 1.2 : 1.0)
  );

  return {
    score,
    basePoints,
    wastePct: Math.round(wastePct),
    seamAccuracy: Math.round(seamAccuracy),
    earnedCoins,
  };
}

export function evaluateNewBadges(params: {
  existing: BadgeId[];
  seamAccuracy: number;
  wastePct: number;
  timeSec: number;
  parTimeSec: number;
  pokornyDefeated: boolean;
  dailyStreak: number;
  crystalFound: boolean;
  kacakyWin?: boolean;
}): BadgeId[] {
  const has = new Set(params.existing);
  const unlocked: BadgeId[] = [];
  const grant = (b: BadgeId) => {
    if (!has.has(b)) {
      has.add(b);
      unlocked.push(b);
    }
  };
  if (params.seamAccuracy >= 90) grant('clean_seam');
  if (params.wastePct <= 3) grant('zero_waste');
  if (params.timeSec > 0 && params.timeSec <= params.parTimeSec * 0.72) grant('speed_runner');
  if (params.crystalFound) grant('crystal_finder');
  if (params.pokornyDefeated) grant('beat_pokorny');
  if (params.dailyStreak >= 3) grant('streak_3');
  if (params.kacakyWin) grant('kacaky_pro');
  return unlocked;
}

export function computeNextStreak(save: SaveData, todayKey = getTodayKey()): number {
  if (save.lastDailyComplete === todayKey) return save.dailyStreak;
  const today = new Date(`${todayKey}T00:00:00`);
  const prev = new Date(today);
  prev.setDate(prev.getDate() - 1);
  const y = prev.getFullYear();
  const m = String(prev.getMonth() + 1).padStart(2, '0');
  const d = String(prev.getDate()).padStart(2, '0');
  const yesterdayKey = `${y}-${m}-${d}`;
  if (save.lastDailyComplete === yesterdayKey) return save.dailyStreak + 1;
  return 1;
}

export function buildChallengeUrl(baseUrl: string, score: number, name: string, mode: LeaderboardTab): string {
  const url = new URL(baseUrl);
  url.searchParams.set('score', String(Math.round(score)));
  url.searchParams.set('name', sanitizePlayerName(name) || 'Pipap');
  url.searchParams.set('mode', mode);
  return url.toString();
}

export function parseChallengeParams(search: string): ChallengeInfo | null {
  const sp = new URLSearchParams(search);
  const scoreRaw = Number(sp.get('score'));
  if (!Number.isFinite(scoreRaw) || scoreRaw <= 0) return null;
  const name = sanitizePlayerName(sp.get('name') || 'Kámoš') || 'Kámoš';
  const modeRaw = sp.get('mode') as LeaderboardTab | null;
  const allowed: LeaderboardTab[] = ['overall', 'weekly', 'daily', 'kacaky', 'stairs'];
  const mode: LeaderboardTab = modeRaw && allowed.includes(modeRaw) ? modeRaw : 'overall';
  return {
    targetScore: Math.round(scoreRaw),
    challengerName: name,
    mode,
  };
}

export function calculateRaceScore(timeSec: number, collisions: number, isStairs: boolean): number {
  const par = isStairs ? 26 : 22;
  const raw = 2200 + Math.max(-900, (par - timeSec) * 95) - collisions * 120;
  return Math.max(250, Math.round(raw));
}
