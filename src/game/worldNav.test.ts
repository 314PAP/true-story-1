import test from 'node:test';
import assert from 'node:assert/strict';
import { TOWER_LEVEL } from './levels';
import { clampToNearestRoom, getLevelSpawn, getWorkZones, isPointInRooms, moveWithCollision } from './worldNav';

test('tower U-corridor matches sketch: 8x4.2 main, 4x1.5 wings, stairwell closed off by walls', () => {
  const main = TOWER_LEVEL.rooms.find((r) => r.id === 'main');
  const left = TOWER_LEVEL.rooms.find((r) => r.id === 'left_wing');
  const right = TOWER_LEVEL.rooms.find((r) => r.id === 'right_wing');
  const landing = TOWER_LEVEL.rooms.find((r) => r.id === 'stair_landing');

  assert.ok(main && left && right);
  assert.equal(landing, undefined, 'stairwell landing must not be walkable through the right wall');
  assert.equal(main.w, 8.0);
  assert.equal(main.d, 4.2);
  assert.equal(left.w, 1.5);
  assert.equal(left.d, 4.0);
  assert.equal(right.w, 1.5);
  assert.equal(right.d, 4.0);
});

import { STEP_ORDER } from './types';

function walkSteps(start: { x: number; z: number }, vx: number, vz: number, steps: number, rooms: typeof TOWER_LEVEL.rooms) {
  let pos = { ...start };
  for (let i = 0; i < steps; i++) pos = moveWithCollision(pos, vx, vz, rooms);
  return pos;
}

test('Kachna enters BOTH U-corridor wings while stairwell walls and elevators stay solidly blocked', () => {
  const sp = getLevelSpawn(TOWER_LEVEL);
  assert.ok(isPointInRooms(sp.x, sp.z, TOWER_LEVEL.rooms));

  // Solid elevator core blocks walking straight south from center
  const blocked = walkSteps({ x: 0, z: 1.75 }, 0, 0.1, 15, TOWER_LEVEL.rooms);
  assert.ok(blocked.z <= 1.98, `expected blocked near elevator, got z=${blocked.z}`);

  // Walk straight into LEFT wing (cross seam z = 2.1 all the way to z > 4.0)
  let p = walkSteps(sp, -0.1, -0.02, 33, TOWER_LEVEL.rooms);
  p = walkSteps(p, 0, 0.1, 35, TOWER_LEVEL.rooms);
  assert.ok(p.x < -2.6 && p.z > 3.6, `left wing must be reachable, got (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`);
  // Cannot walk right through left stairwell wall / closed door at x = -2.5
  const blockedLeft = walkSteps(p, 0.1, 0, 20, TOWER_LEVEL.rooms);
  assert.ok(blockedLeft.x <= -2.64, `left stairwell wall must block entry, got x=${blockedLeft.x.toFixed(2)}`);

  // Walk straight into RIGHT wing
  let r = walkSteps(sp, 0.1, -0.02, 33, TOWER_LEVEL.rooms);
  r = walkSteps(r, 0, 0.1, 40, TOWER_LEVEL.rooms);
  assert.ok(r.x > 2.6 && r.z > 4.0, `right wing must be reachable, got (${r.x.toFixed(2)}, ${r.z.toFixed(2)})`);
  // Cannot walk left through the newly closed right stairwell wall at x = 2.5
  const blockedRight = walkSteps(r, -0.1, 0, 25, TOWER_LEVEL.rooms);
  assert.ok(blockedRight.x >= 2.64, `right stairwell wall must block entry into PODESTA, got x=${blockedRight.x.toFixed(2)}`);
});

test('all work zones across all 8 steps are walkable and BFS-reachable from spawn', () => {
  const clamped = clampToNearestRoom(25, 25, TOWER_LEVEL.rooms);
  assert.ok(isPointInRooms(clamped.x, clamped.z, TOWER_LEVEL.rooms));

  const res = 0.25;
  const key = (x: number, z: number) => `${Math.round(x / res)},${Math.round(z / res)}`;
  const sp = getLevelSpawn(TOWER_LEVEL);
  const visited = new Set<string>([key(sp.x, sp.z)]);
  const queue: Array<{ x: number; z: number }> = [{ x: sp.x, z: sp.z }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dx, dz] of [[res, 0], [-res, 0], [0, res], [0, -res]]) {
      const nxt = { x: cur.x + dx, z: cur.z + dz };
      const k = key(nxt.x, nxt.z);
      if (visited.has(k)) continue;
      if (isPointInRooms(nxt.x, nxt.z, TOWER_LEVEL.rooms)) {
        visited.add(k);
        queue.push(nxt);
      }
    }
  }

  for (const step of STEP_ORDER) {
    const zones = getWorkZones(TOWER_LEVEL, step);
    assert.ok(zones.length >= 1);
    for (const z of zones) {
      assert.ok(isPointInRooms(z.x, z.z, TOWER_LEVEL.rooms, 0.05), `zone ${z.id} must be walkable`);
      const reachable = Array.from(visited).some((vk) => {
        const [gx, gz] = vk.split(',').map(Number);
        return Math.hypot(gx * res - z.x, gz * res - z.z) <= z.radius;
      });
      assert.ok(reachable, `zone ${z.id} (${z.x}, ${z.z}) must be BFS reachable from spawn`);
    }
  }
});
