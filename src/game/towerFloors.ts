import { TOWER_LEVEL } from './levels';
import type { FloorMaterial, LevelDef } from './types';

export const TOWER_FLOOR_COUNT = 16;

/**
 * Generates any of the 16 floors of the panelák (tower block).
 * Floorplan matches the user's sketch on every floor while Pokorný steadily escalates:
 * faster phone calls, task-change interruptions, tougher par times, higher pay.
 */
export function buildTowerFloorLevel(floorInput: number): LevelDef {
  const floor = Math.max(1, Math.min(TOWER_FLOOR_COUNT, Math.round(floorInput)));
  const isBoss = floor === TOWER_FLOOR_COUNT;
  const material: FloorMaterial =
    floor >= 12 ? 'pvc_slate' : floor >= 7 ? 'pvc_warm' : 'pvc_grey';
  const difficulty: LevelDef['difficulty'] =
    floor >= 11 ? 'hard' : floor >= 5 ? 'normal' : 'easy';
  const callIntervalSec = Number(Math.max(6.5, 21 - (floor - 1) * 0.92).toFixed(1));
  const parTimeSec = Math.max(125, 195 - (floor - 1) * 3);
  const rewardCoins = isBoss ? 520 : 140 + floor * 18;

  return {
    ...TOWER_LEVEL,
    id: isBoss ? 'pokorny_boss' : `tower_floor_${floor}`,
    customer: isBoss ? 'pokorny' : 'manager',
    titleKey: isBoss ? 'lvlBossTitle' : 'lvlTowerFloorTitle',
    descKey: isBoss ? 'lvlBossDesc' : 'lvlTowerDesc',
    material,
    difficulty,
    parTimeSec,
    isTower: true,
    isBoss,
    towerFloor: floor,
    callIntervalSec,
    rewardCoins,
  };
}

export function getAllTowerFloors(): LevelDef[] {
  return Array.from({ length: TOWER_FLOOR_COUNT }, (_, i) => buildTowerFloorLevel(i + 1));
}
