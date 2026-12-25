import type { FloorMaterial, LevelDef, UpgradeDef } from './types';

export const UPGRADES: UpgradeDef[] = [
  { id: 'kachna', maxLevel: 5, baseCost: 120, costStep: 140 },
  { id: 'knife', maxLevel: 5, baseCost: 110, costStep: 130 },
  { id: 'listerka', maxLevel: 5, baseCost: 150, costStep: 170 },
  { id: 'kacakyWheels', maxLevel: 5, baseCost: 100, costStep: 125 },
];

/**
 * Hlavní level — věžák (panelák) přesně podle náčrtu:
 * Nahoře (-Z): dva byty vedle sebe (dveře na stěně) + dveře bočních bytů na stěnách po stranách.
 * Střed: široká plocha před výtahy 8 m × 4,20 m (z: -2.1 .. +2.1).
 * Dvě chodbičky do U po stranách: 4 m × 1,5 m (z: +2.1 .. +6.1).
 * Dole uprostřed (z: +2.1 .. +3.5): blok se dvěma výtahy vedle sebe (čelní dveře směrem do plochy 8×4,2).
 * Za výtahy (z: +3.5 .. +6.1): uzavřené dvouramenné schodiště oddělené pevnými stěnami (průchod z pravé chodbičky je uzavřen stěnou).
 */
export const TOWER_LEVEL: LevelDef = {
  id: 'tower_u',
  customer: 'manager',
  titleKey: 'lvlTowerTitle',
  descKey: 'lvlTowerDesc',
  material: 'pvc_grey',
  difficulty: 'normal',
  parTimeSec: 180,
  isTower: true,
  towerFloor: 1,
  callIntervalSec: 21,
  rewardCoins: 240,
  rooms: [
    { id: 'main', x: -4.0, z: -2.1, w: 8.0, d: 4.2 },
    { id: 'left_wing', x: -4.0, z: 2.1, w: 1.5, d: 4.0 },
    { id: 'right_wing', x: 2.5, z: 2.1, w: 1.5, d: 4.0 },
  ],
  seams: [
    { id: 'm1', x1: -2.0, z1: -2.1, x2: -2.0, z2: 2.1, kind: 'main' },
    { id: 'm2', x1: 0.0, z1: -2.1, x2: 0.0, z2: 2.1, kind: 'main' },
    { id: 'm3', x1: 2.0, z1: -2.1, x2: 2.0, z2: 2.1, kind: 'main' },
    { id: 'm4', x1: -4.0, z1: -2.1, x2: -4.0, z2: 2.1, kind: 'main' },
    { id: 'l1', x1: -4.0, z1: 2.1, x2: -2.5, z2: 2.1, kind: 'cross' },
    { id: 'l2', x1: -4.0, z1: 4.1, x2: -2.5, z2: 4.1, kind: 'cross' },
    { id: 'r1', x1: 2.5, z1: 2.1, x2: 4.0, z2: 2.1, kind: 'cross' },
    { id: 'r2', x1: 2.5, z1: 4.1, x2: 4.0, z2: 4.1, kind: 'cross' },
  ],
  requiredStrips: 8,
  rollWidthM: 2.0,
  targetAreaM2: 45.6,
};

export const CAMPAIGN_LEVELS: LevelDef[] = [
  {
    id: 'grandma_kitchen',
    customer: 'grandma',
    titleKey: 'lvlGrandmaTitle',
    descKey: 'lvlGrandmaDesc',
    material: 'wood_oak',
    difficulty: 'easy',
    parTimeSec: 120,
    rewardCoins: 140,
    rooms: [{ id: 'kitchen', x: -3.0, z: -2.0, w: 6.0, d: 4.0 }],
    seams: [
      { id: 'g1', x1: -1.0, z1: -2.0, x2: -1.0, z2: 2.0, kind: 'main' },
      { id: 'g2', x1: 1.0, z1: -2.0, x2: 1.0, z2: 2.0, kind: 'main' },
    ],
    requiredStrips: 3,
    rollWidthM: 2.0,
    targetAreaM2: 24.0,
  },
  {
    id: 'couple_loft',
    customer: 'couple',
    titleKey: 'lvlCoupleTitle',
    descKey: 'lvlCoupleDesc',
    material: 'tile_stone',
    difficulty: 'normal',
    parTimeSec: 140,
    rewardCoins: 180,
    rooms: [
      { id: 'living', x: -3.5, z: -2.0, w: 7.0, d: 4.0 },
      { id: 'entry', x: 1.5, z: 2.0, w: 2.0, d: 2.5 },
    ],
    seams: [
      { id: 'c1', x1: -1.5, z1: -2.0, x2: -1.5, z2: 2.0, kind: 'main' },
      { id: 'c2', x1: 0.5, z1: -2.0, x2: 0.5, z2: 2.0, kind: 'main' },
      { id: 'c3', x1: 1.5, z1: 2.0, x2: 3.5, z2: 2.0, kind: 'cross' },
    ],
    requiredStrips: 4,
    rollWidthM: 2.0,
    targetAreaM2: 33.0,
  },
  TOWER_LEVEL,
  {
    id: 'pokorny_boss',
    customer: 'pokorny',
    titleKey: 'lvlBossTitle',
    descKey: 'lvlBossDesc',
    material: 'pvc_slate',
    difficulty: 'hard',
    parTimeSec: 210,
    isBoss: true,
    isTower: true,
    rewardCoins: 420,
    rooms: TOWER_LEVEL.rooms,
    seams: TOWER_LEVEL.seams,
    requiredStrips: 8,
    rollWidthM: 2.0,
    targetAreaM2: 45.6,
  },
];

export const SIDE_APARTMENT_LEVELS: LevelDef[] = [
  CAMPAIGN_LEVELS[0],
  CAMPAIGN_LEVELS[1],
  {
    id: 'attic_flat',
    customer: 'couple',
    titleKey: 'lvlAtticTitle',
    descKey: 'lvlAtticDesc',
    material: 'pvc_warm',
    difficulty: 'normal',
    parTimeSec: 150,
    rewardCoins: 210,
    rooms: [
      { id: 'living', x: -3.5, z: -2.0, w: 7.0, d: 3.8 },
      { id: 'hall', x: -3.5, z: 1.8, w: 2.0, d: 2.8 },
    ],
    seams: [
      { id: 'a1', x1: -1.5, z1: -2.0, x2: -1.5, z2: 1.8, kind: 'main' },
      { id: 'a2', x1: 0.5, z1: -2.0, x2: 0.5, z2: 1.8, kind: 'main' },
      { id: 'a3', x1: -3.5, z1: 1.8, x2: -1.5, z2: 1.8, kind: 'cross' },
    ],
    requiredStrips: 5,
    rollWidthM: 2.0,
    targetAreaM2: 32.2,
  },
  {
    id: 'manager_office',
    customer: 'manager',
    titleKey: 'lvlOfficeTitle',
    descKey: 'lvlOfficeDesc',
    material: 'pvc_slate',
    difficulty: 'hard',
    parTimeSec: 165,
    rewardCoins: 260,
    rooms: [{ id: 'office', x: -3.5, z: -2.1, w: 7.0, d: 4.2 }],
    seams: [
      { id: 'o1', x1: -1.5, z1: -2.1, x2: -1.5, z2: 2.1, kind: 'main' },
      { id: 'o2', x1: 0.5, z1: -2.1, x2: 0.5, z2: 2.1, kind: 'main' },
    ],
    requiredStrips: 4,
    rollWidthM: 2.0,
    targetAreaM2: 29.4,
  },
];

export function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(now = new Date()): string {
  const target = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function buildDailyLevel(dateKey = getTodayKey()): LevelDef {
  const seed = hashDateKey(dateKey);
  const mats: FloorMaterial[] = ['pvc_grey', 'wood_oak', 'tile_stone', 'pvc_warm', 'pvc_slate'];
  const customers: Array<LevelDef['customer']> = ['grandma', 'couple', 'manager'];
  const mat = mats[seed % mats.length];
  const customer = customers[seed % customers.length];
  const width = 6 + (seed % 3); // 6, 7, or 8m
  const depth = 4.0 + ((seed >> 2) % 2) * 0.6;
  const wingLen = 2.0 + ((seed >> 3) % 3) * 1.0;

  return {
    id: `daily_${dateKey}`,
    customer,
    titleKey: 'lvlDailyTitle',
    descKey: 'lvlDailyDesc',
    material: mat,
    difficulty: seed % 3 === 0 ? 'hard' : 'normal',
    parTimeSec: 155,
    isDaily: true,
    rewardCoins: 200,
    rooms: [
      { id: 'main', x: -width / 2, z: -depth / 2, w: width, d: depth },
      { id: 'wing', x: -width / 2, z: depth / 2, w: 1.5, d: wingLen },
    ],
    seams: [
      { id: 'd1', x1: -width / 2 + 2, z1: -depth / 2, x2: -width / 2 + 2, z2: depth / 2, kind: 'main' },
      { id: 'd2', x1: 0, z1: -depth / 2, x2: 0, z2: depth / 2, kind: 'main' },
      { id: 'd3', x1: -width / 2, z1: depth / 2, x2: -width / 2 + 1.5, z2: depth / 2, kind: 'cross' },
    ],
    requiredStrips: 4 + (width >= 8 ? 2 : 0),
    rollWidthM: 2.0,
    targetAreaM2: Number((width * depth + 1.5 * wingLen).toFixed(1)),
  };
}

export function resolveAutostartLevel(param: string | null): LevelDef {
  if (param === 'boss') return CAMPAIGN_LEVELS[3];
  if (param === 'grandma') return CAMPAIGN_LEVELS[0];
  if (param === 'couple') return CAMPAIGN_LEVELS[1];
  if (param === 'attic') return SIDE_APARTMENT_LEVELS[2];
  if (param === 'office') return SIDE_APARTMENT_LEVELS[3];
  return TOWER_LEVEL;
}

export function getNextSideLevel(levelId: string): LevelDef | null {
  const idx = SIDE_APARTMENT_LEVELS.findIndex((l) => l.id === levelId);
  if (idx < 0 || idx + 1 >= SIDE_APARTMENT_LEVELS.length) return null;
  return SIDE_APARTMENT_LEVELS[idx + 1];
}
