import type { LevelDef, RoomRect, StepId, WorkZone } from './types';

export interface Vec2 {
  x: number;
  z: number;
}

const WALL_PAD = 0.16;

function isRawPointInUnion(px: number, pz: number, rooms: RoomRect[]): boolean {
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    if (px >= r.x && px <= r.x + r.w && pz >= r.z && pz <= r.z + r.d) return true;
  }
  return false;
}

/** Tests player clearance circle against the UNION of walkable rooms so seams between hallways stay wide open. */
export function isPointInRooms(x: number, z: number, rooms: RoomRect[], pad = WALL_PAD): boolean {
  if (!isRawPointInUnion(x, z, rooms)) return false;
  if (pad <= 0) return true;
  const d = pad * 0.7071;
  return (
    isRawPointInUnion(x + pad, z, rooms) &&
    isRawPointInUnion(x - pad, z, rooms) &&
    isRawPointInUnion(x, z + pad, rooms) &&
    isRawPointInUnion(x, z - pad, rooms) &&
    isRawPointInUnion(x + d, z + d, rooms) &&
    isRawPointInUnion(x - d, z + d, rooms) &&
    isRawPointInUnion(x + d, z - d, rooms) &&
    isRawPointInUnion(x - d, z - d, rooms)
  );
}

/** Smoothly slides movement along walkable floor rects (prevents escaping walls or entering elevator core). */
export function moveWithCollision(
  cur: Vec2,
  dx: number,
  dz: number,
  rooms: RoomRect[]
): Vec2 {
  let nx = cur.x;
  let nz = cur.z;

  if (isPointInRooms(cur.x + dx, cur.z + dz, rooms)) {
    return { x: cur.x + dx, z: cur.z + dz };
  }
  if (dx !== 0 && isPointInRooms(cur.x + dx, cur.z, rooms)) {
    nx = cur.x + dx;
  }
  if (dz !== 0 && isPointInRooms(nx, cur.z + dz, rooms)) {
    nz = cur.z + dz;
  }
  return { x: nx, z: nz };
}

/** Spawn position facing the elevators (from +Z entrance looking toward -Z elevators). */
export function getLevelSpawn(level: LevelDef): Vec2 {
  const main = level.rooms[0];
  return {
    x: main.x + main.w / 2,
    z: main.z + main.d - 0.65,
  };
}

/** Clamp a raycast floor tap to nearest walkable point inside the hallway. */
export function clampToNearestRoom(x: number, z: number, rooms: RoomRect[]): Vec2 {
  if (isPointInRooms(x, z, rooms)) return { x, z };
  let bestX = rooms[0].x + rooms[0].w / 2;
  let bestZ = rooms[0].z + rooms[0].d / 2;
  let bestD = Infinity;
  for (const r of rooms) {
    const cx = Math.max(r.x + WALL_PAD, Math.min(r.x + r.w - WALL_PAD, x));
    const cz = Math.max(r.z + WALL_PAD, Math.min(r.z + r.d - WALL_PAD, z));
    const d = (cx - x) * (cx - x) + (cz - z) * (cz - z);
    if (d < bestD) {
      bestD = d;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ };
}

/** Returns exact physical 3D work zones where Pipap must walk to perform each step. */
export function getWorkZones(level: LevelDef, step: StepId): WorkZone[] {
  const m = level.rooms[0];
  const cx = m.x + m.w / 2;
  const cz = m.z + m.d / 2;

  if (step === 'grind' || step === 'vacuum' || step === 'primer') {
    const zones: WorkZone[] = [
      { id: `${step}_l`, x: m.x + 1.5, z: m.z + 1.1, radius: 1.05, labelKey: step },
      { id: `${step}_c`, x: cx, z: cz - 0.1, radius: 1.05, labelKey: step },
      { id: `${step}_r`, x: m.x + m.w - 1.5, z: m.z + 1.1, radius: 1.05, labelKey: step },
    ];
    if (level.isTower) {
      zones.push(
        { id: `${step}_wl`, x: -3.25, z: 3.6, radius: 0.9, labelKey: step },
        { id: `${step}_wr`, x: 3.25, z: 3.6, radius: 0.9, labelKey: step }
      );
    } else if (level.rooms.length > 1) {
      const r2 = level.rooms[1];
      const p2 = clampToNearestRoom(r2.x + r2.w / 2, r2.z + r2.d / 2, level.rooms);
      zones.push({ id: `${step}_w2`, x: p2.x, z: p2.z, radius: 0.95, labelKey: step });
    }
    return zones;
  }

  if (step === 'layout') {
    return [{ id: 'layout_roll', x: level.isTower ? 0.75 : m.x + m.w - 1.35, z: m.z + 0.95, radius: 1.3, labelKey: 'layout' }];
  }

  if (step === 'glue1') {
    return [
      { id: 'glue1_a', x: m.x + 1.5, z: m.z + 1.2, radius: 1.05, labelKey: 'glue1' },
      { id: 'glue1_b', x: m.x + 1.8, z: m.z + m.d - 1.0, radius: 1.05, labelKey: 'glue1' },
    ];
  }

  if (step === 'glue2') {
    return [
      { id: 'glue2_a', x: m.x + m.w - 1.8, z: m.z + 1.2, radius: 1.05, labelKey: 'glue2' },
      { id: 'glue2_b', x: m.x + m.w - 1.5, z: m.z + m.d - 1.0, radius: 1.05, labelKey: 'glue2' },
    ];
  }

  if (step === 'weld') {
    return level.seams.slice(0, 4).map((s, i) => {
      const p = clampToNearestRoom((s.x1 + s.x2) / 2, (s.z1 + s.z2) / 2, level.rooms);
      return {
        id: `weld_${i}`,
        x: p.x,
        z: p.z,
        radius: 1.0,
        labelKey: 'weld',
      };
    });
  }

  // skirting along perimeter walls
  return [
    { id: 'sk_1', x: m.x + 1.2, z: m.z + 0.65, radius: 0.95, labelKey: 'skirting' },
    { id: 'sk_2', x: cx, z: m.z + 0.65, radius: 0.95, labelKey: 'skirting' },
    { id: 'sk_3', x: m.x + m.w - 1.2, z: m.z + 0.65, radius: 0.95, labelKey: 'skirting' },
  ];
}

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}
