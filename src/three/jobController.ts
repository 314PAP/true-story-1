import * as THREE from 'three';
import { distance2D, getLevelSpawn, moveWithCollision } from '../game/worldNav';
import { soundEngine } from '../game/audio';
import { animateCharacterWalk, animateCharacterWeld } from './models';
import { stepToToolKey, type StepToolKey } from './stepTools';
import type { BuiltWorld } from './sceneBuilder';
import type { JobHudState, LevelDef, StepId } from '../game/types';

export interface MoveInput {
  x: number;
  z: number;
}

export class JobWalkController {
  private keys = new Set<string>();
  private tapTarget: { x: number; z: number } | null = null;
  private walkPhase = 0;
  private zonePct: Record<string, number> = {};
  private lastStep: StepId = 'grind';
  private lastLevelId = '';
  private lastRunId = -1;
  private lastHudEmit = 0;
  private lastWorkSfx = 0;
  private completedStepSent = '';

  public bindKeys(): () => void {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
        this.tapTarget = null;
      }
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }

  public setTapTarget(x: number, z: number): void {
    this.tapTarget = { x, z };
  }

  public resetForLevel(level: LevelDef, world: BuiltWorld, step: StepId, runId = this.lastRunId): void {
    const sp = getLevelSpawn(level);
    world.pipap.position.set(sp.x, 0, sp.z);
    world.pipap.rotation.y = 0;
    this.tapTarget = null;
    this.zonePct = {};
    this.lastStep = step;
    this.lastLevelId = level.id;
    this.lastRunId = runId;
    this.completedStepSent = '';
    world.setZonesForStep(step);
  }

  public update(params: {
    world: BuiltWorld;
    level: LevelDef;
    step: StepId;
    runId?: number;
    dt: number;
    elapsed: number;
    joystick: MoveInput;
    speedMult: number;
    moveMult?: number;
    paused: boolean;
    lockMoveKeys?: boolean;
    onBurst: (x: number, y: number, z: number) => void;
    onHud: (state: JobHudState) => void;
    onAutoStepComplete: (step: StepId) => void;
  }): { px: number; pz: number; inActiveZone: boolean } {
    const { world, level, step, dt, elapsed, joystick, speedMult, paused, lockMoveKeys } = params;
    const runId = params.runId ?? 0;
    const moveMult = params.moveMult ?? 1.0;
    if (level.id !== this.lastLevelId || runId !== this.lastRunId) {
      this.resetForLevel(level, world, step, runId);
    } else if (step !== this.lastStep) {
      this.lastStep = step;
      this.zonePct = {};
      this.completedStepSent = '';
      world.setZonesForStep(step);
    }

    let ix = joystick.x;
    let iz = joystick.z;
    if (!lockMoveKeys) {
      if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) iz -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) iz += 1;
    }

    const px0 = world.pipap.position.x;
    const pz0 = world.pipap.position.z;

    if (ix === 0 && iz === 0 && this.tapTarget) {
      const dx = this.tapTarget.x - px0;
      const dz = this.tapTarget.z - pz0;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        ix = dx / d;
        iz = dz / d;
      } else {
        this.tapTarget = null;
      }
    }

    world.walkMarker.visible = Boolean(this.tapTarget);
    if (this.tapTarget) {
      world.walkMarker.position.set(this.tapTarget.x, 0.045, this.tapTarget.z);
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.08;
      world.walkMarker.scale.setScalar(pulse);
    }

    let speedNorm = 0;
    if (!paused && (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05)) {
      const len = Math.max(1, Math.hypot(ix, iz));
      const mx = (ix / len) * 3.6 * moveMult * dt;
      const mz = (iz / len) * 3.6 * moveMult * dt;
      const moved = moveWithCollision({ x: px0, z: pz0 }, mx, mz, level.rooms);
      world.pipap.position.x = moved.x;
      world.pipap.position.z = moved.z;
      const targetYaw = Math.atan2(-mx, -mz);
      let diff = targetYaw - world.pipap.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      world.pipap.rotation.y += diff * Math.min(1, dt * 11);
      speedNorm = 1;
      this.walkPhase += dt * 10.5;
    }

    if (step === 'weld') {
      animateCharacterWeld(world.pipap, elapsed, this.walkPhase, speedNorm);
    } else {
      animateCharacterWalk(world.pipap, this.walkPhase, speedNorm);
    }

    const px = world.pipap.position.x;
    const pz = world.pipap.position.z;
    const isAutoWorkStep =
      step === 'grind' || step === 'vacuum' || step === 'primer' || step === 'glue1' || step === 'glue2';

    // Show and follow the exact 3D tool matching the active step!
    const activeToolKey = stepToToolKey(step);
    const yaw = world.pipap.rotation.y + Math.PI;
    const forwardDist = step === 'weld' ? 0.62 : 0.5;
    const rightOffset = step === 'weld' ? 0.24 : 0;
    const fx = Math.sin(yaw) * forwardDist - Math.cos(yaw) * rightOffset;
    const fz = Math.cos(yaw) * forwardDist + Math.sin(yaw) * rightOffset;
    (Object.entries(world.tools) as Array<[StepToolKey, THREE.Group]>).forEach(([k, g]) => {
      const isCur = k === activeToolKey;
      g.visible = isCur;
      if (isCur) {
        g.position.set(px + fx, 0, pz + fz);
        g.rotation.y = yaw;
      }
    });

    let inActiveZone = false;
    let working = false;
    let activeZonePct = 0;
    let zonesDone = 0;
    let sumPct = 0;
    let distToNext = 99;

    world.zoneVisuals.forEach((zv) => {
      const pct = this.zonePct[zv.def.id] ?? 0;
      const isDone = pct >= 100;
      const d = distance2D(px, pz, zv.def.x, zv.def.z);
      const inside = d <= zv.def.radius;

      if (!isDone && d < distToNext) distToNext = d;

      if (!isDone && inside) {
        inActiveZone = true;
        if (isAutoWorkStep && !paused) {
          working = true;
          const next = Math.min(100, pct + dt * 62 * speedMult);
          this.zonePct[zv.def.id] = next;
          activeZonePct = next;
          const now = performance.now();
          if (now - this.lastWorkSfx > 240) {
            this.lastWorkSfx = now;
            if (step === 'grind') soundEngine.playGrind();
            else if (step === 'vacuum') soundEngine.playVacuum();
            else soundEngine.playBrush();
            params.onBurst(zv.def.x, 0.25, zv.def.z);
          }
        } else {
          activeZonePct = pct;
        }
      }

      const finalPct = this.zonePct[zv.def.id] ?? 0;
      const nowDone = finalPct >= 100;
      if (nowDone) zonesDone += 1;
      sumPct += finalPct;

      // Update 3D ring / fill / beacon appearance (calm non-flashing breathing)
      const rMat = zv.ring.material as THREE.MeshStandardMaterial;
      const bMat = zv.beacon.material as THREE.MeshStandardMaterial;
      if (nowDone) {
        rMat.color.setHex(0x2cb5a0);
        rMat.emissive.setHex(0x2cb5a0);
        rMat.opacity = 0.55;
        zv.fill.scale.setScalar(1);
        zv.beacon.visible = false;
      } else {
        rMat.color.setHex(inside ? 0x56f0d0 : 0xf5a623);
        rMat.emissive.setHex(inside ? 0x2cb5a0 : 0xf5a623);
        rMat.opacity = 0.85;
        zv.fill.scale.setScalar(Math.max(0.01, finalPct / 100));
        zv.beacon.visible = true;
        zv.beacon.rotation.y = elapsed * 1.4;
        zv.beacon.position.y = 1.08 + Math.sin(elapsed * 2.2) * 0.1;
        bMat.color.setHex(inside ? 0x56f0d0 : 0xf5a623);
      }
    });

    const total = Math.max(1, world.zoneVisuals.length);
    const totalPct = Math.round(sumPct / total);

    if (isAutoWorkStep && zonesDone >= total && world.zoneVisuals.length > 0 && this.completedStepSent !== step) {
      this.completedStepSent = step;
      soundEngine.playStepDone();
      params.onAutoStepComplete(step);
    }

    const now = performance.now();
    if (now - this.lastHudEmit > 120) {
      this.lastHudEmit = now;
      params.onHud({
        playerX: px,
        playerZ: pz,
        zonesDone,
        zonesTotal: world.zoneVisuals.length,
        inActiveZone,
        activeZonePct: Math.round(activeZonePct),
        totalPct,
        working,
        distToNext: distToNext < 90 ? Number(distToNext.toFixed(1)) : 0,
      });
    }

    return { px, pz, inActiveZone };
  }
}
