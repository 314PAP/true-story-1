import * as THREE from 'three';
import { computeCrewPressure, getCrewStressLevel } from '../game/crewStress';
import type { LevelDef, StepId } from '../game/types';
import { animateCharacterWalk } from './models';

interface Waypoint {
  x: number;
  z: number;
  action: 'measure' | 'carry' | 'inspect';
}

interface CrewActorState {
  id: 'perry' | 'jirik' | 'juve';
  wpIdx: number;
  pauseTimer: number;
  walkPhase: number;
  waypoints: Waypoint[];
}

function createWaypointsForTower(): Record<'perry' | 'jirik' | 'juve', Waypoint[]> {
  return {
    perry: [
      { x: -3.25, z: -0.95, action: 'measure' },
      { x: -1.85, z: -1.35, action: 'measure' },
      { x: -3.1, z: 0.75, action: 'inspect' },
      { x: -3.25, z: 2.35, action: 'measure' },
    ],
    jirik: [
      { x: 3.1, z: -1.0, action: 'carry' },
      { x: 2.35, z: 0.55, action: 'carry' },
      { x: 3.25, z: 1.55, action: 'carry' },
      { x: 1.45, z: -1.35, action: 'inspect' },
    ],
    juve: [
      { x: -3.25, z: 4.95, action: 'inspect' },
      { x: -3.25, z: 3.1, action: 'measure' },
      { x: -2.4, z: 1.2, action: 'inspect' },
      { x: -3.25, z: 3.8, action: 'carry' },
    ],
  };
}

function createWaypointsGeneric(level: LevelDef): Record<'perry' | 'jirik' | 'juve', Waypoint[]> {
  const m = level.rooms[0];
  const minX = m.x + 0.55;
  const maxX = m.x + m.w - 0.55;
  const minZ = m.z + 0.65;
  const maxZ = m.z + Math.max(1.2, m.d - 0.65);
  return {
    perry: [
      { x: minX, z: minZ, action: 'measure' },
      { x: minX + 1.2, z: minZ + 0.4, action: 'measure' },
      { x: minX, z: maxZ, action: 'inspect' },
    ],
    jirik: [
      { x: maxX, z: minZ + 0.3, action: 'carry' },
      { x: maxX - 1.1, z: (minZ + maxZ) / 2, action: 'carry' },
      { x: maxX, z: maxZ, action: 'inspect' },
    ],
    juve: [
      { x: (minX + maxX) / 2, z: minZ, action: 'inspect' },
      { x: minX + 0.9, z: maxZ, action: 'carry' },
    ],
  };
}

function applyWorkPose(
  group: THREE.Group,
  action: Waypoint['action'],
  elapsed: number,
  stressFactor: number,
  isPanickedMember: boolean
): void {
  const { hipsPivot, upperBodyPivot, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot } = group.userData as {
    hipsPivot?: THREE.Group;
    upperBodyPivot?: THREE.Group;
    leftLegPivot?: THREE.Group;
    rightLegPivot?: THREE.Group;
    leftArmPivot?: THREE.Group;
    rightArmPivot?: THREE.Group;
  };
  if (hipsPivot) hipsPivot.position.y = isPanickedMember ? 0.64 + Math.sin(elapsed * 6.5) * 0.025 : 0.72;
  if (leftLegPivot) leftLegPivot.rotation.x = isPanickedMember ? 0.25 : 0;
  if (rightLegPivot) rightLegPivot.rotation.x = isPanickedMember ? -0.25 : 0;

  if (isPanickedMember) {
    // Hands up by head, agitated swaying — worries whether Pokorny will pay
    const shake = Math.sin(elapsed * 8.0) * 0.14;
    if (upperBodyPivot) {
      upperBodyPivot.rotation.x = -0.18 + Math.sin(elapsed * 4.2) * 0.08;
      upperBodyPivot.rotation.y = Math.sin(elapsed * 3.4) * 0.32;
    }
    if (leftArmPivot) {
      leftArmPivot.rotation.x = 2.15 + shake;
      leftArmPivot.rotation.z = 0.25;
    }
    if (rightArmPivot) {
      rightArmPivot.rotation.x = 2.15 - shake;
      rightArmPivot.rotation.z = -0.25;
    }
    return;
  }

  const sway = Math.sin(elapsed * (2.2 + stressFactor * 2.5)) * (0.06 + stressFactor * 0.16);
  if (upperBodyPivot) {
    upperBodyPivot.rotation.x = action === 'inspect' ? -0.34 : action === 'measure' ? -0.2 : -0.06;
    upperBodyPivot.rotation.y = sway;
  }
  if (action === 'measure') {
    if (leftArmPivot) { leftArmPivot.rotation.x = 0.95; leftArmPivot.rotation.z = 0.12; }
    if (rightArmPivot) { rightArmPivot.rotation.x = 1.05 + Math.sin(elapsed * 3.0) * 0.18; rightArmPivot.rotation.z = -0.15; }
  } else if (action === 'carry') {
    if (leftArmPivot) { leftArmPivot.rotation.x = 0.62; leftArmPivot.rotation.z = 0.16; }
    if (rightArmPivot) { rightArmPivot.rotation.x = 0.62; rightArmPivot.rotation.z = -0.16; }
  } else {
    if (leftArmPivot) { leftArmPivot.rotation.x = 0.35 + sway; leftArmPivot.rotation.z = 0.05; }
    if (rightArmPivot) { rightArmPivot.rotation.x = 0.72 + Math.sin(elapsed * 2.8) * 0.12; rightArmPivot.rotation.z = -0.08; }
  }
}

export class CrewAnimator {
  private states: CrewActorState[] = [];

  reset(level: LevelDef): void {
    const wps = level.isTower ? createWaypointsForTower() : createWaypointsGeneric(level);
    this.states = (['perry', 'jirik', 'juve'] as const).map((id, idx) => ({
      id,
      wpIdx: idx % wps[id].length,
      pauseTimer: 0.4 + idx * 0.6,
      walkPhase: idx * 1.4,
      waypoints: wps[id],
    }));
  }

  update(
    crew: THREE.Group[],
    dt: number,
    elapsed: number,
    step: StepId,
    floorNumber: number,
    callCount: number,
    isBoss: boolean,
    pokornyAlert: boolean,
    paused: boolean
  ): void {
    if (paused || crew.length === 0 || this.states.length === 0) return;

    const pressure = computeCrewPressure(floorNumber, callCount, isBoss, pokornyAlert);
    const stressLevel = getCrewStressLevel(floorNumber, callCount, isBoss, pokornyAlert);
    // One crew member visibly freaks out under high pressure / boss floor
    const panickedIndex = stressLevel === 'panicked' ? 1 : -1; // Jiřík panics most visibly
    const speedBase = (step === 'weld' || step === 'skirting' ? 0.92 : 1.05) + pressure * 0.45;

    for (let i = 0; i < Math.min(crew.length, this.states.length); i++) {
      const g = crew[i];
      if (!g.visible) continue;
      const st = this.states[i];
      const wp = st.waypoints[st.wpIdx];
      const badge = g.userData.stressHalo as THREE.Mesh | undefined;
      if (badge) {
        badge.visible = stressLevel !== 'calm';
        const mat = badge.material as THREE.MeshBasicMaterial;
        mat.color.setHex(stressLevel === 'panicked' ? 0xe25b4b : stressLevel === 'stressed' ? 0xf5a623 : 0xf6d860);
        mat.opacity = stressLevel === 'panicked' ? 0.72 : stressLevel === 'stressed' ? 0.52 : 0.34;
        const pulse = stressLevel === 'calm' ? 1 : 0.94 + Math.sin(elapsed * (2.5 + pressure * 2.0) + i) * 0.08;
        badge.scale.setScalar(pulse);
      }

      if (i === panickedIndex && pokornyAlert) {
        g.rotation.y = Math.atan2(g.position.x - 1.8, g.position.z - 0.8);
        applyWorkPose(g, 'inspect', elapsed, pressure, true);
        continue;
      }

      if (st.pauseTimer > 0) {
        st.pauseTimer -= dt;
        // Turn occasionally toward Pokorny / elevator when worried
        if (pressure > 0.35 && Math.sin(elapsed * 0.9 + i * 2) > 0.5) {
          g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, Math.atan2(1.4 - g.position.x, 1.2 - g.position.z), dt * 3);
        }
        applyWorkPose(g, wp.action, elapsed, pressure, i === panickedIndex);
        continue;
      }

      const dx = wp.x - g.position.x;
      const dz = wp.z - g.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.14) {
        st.wpIdx = (st.wpIdx + 1) % st.waypoints.length;
        // Shorter nervous pauses as pressure rises
        st.pauseTimer = Math.max(0.8, (2.6 - pressure * 1.4) + (i % 2) * 0.6);
        continue;
      }

      const stepLen = Math.min(dist, speedBase * dt);
      g.position.x += (dx / dist) * stepLen;
      g.position.z += (dz / dist) * stepLen;
      const goalRot = Math.atan2(-dx, -dz);
      g.rotation.y = goalRot;
      st.walkPhase += dt * (6.2 + pressure * 2.5);
      animateCharacterWalk(g, st.walkPhase, 0.9);
      const { upperBodyPivot } = g.userData as { upperBodyPivot?: THREE.Group };
      if (upperBodyPivot && wp.action === 'carry') {
        upperBodyPivot.rotation.x = -0.1;
      }
    }
  }
}
