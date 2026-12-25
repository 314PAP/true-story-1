import * as THREE from 'three';
import type { GameMode, LevelDef, StepId, WorkZone } from '../game/types';
import { getLevelSpawn, getWorkZones } from '../game/worldNav';
import { getFloorTexture, type TexturePack } from './textures';
import { buildCaravanWorld, buildRaceWorld } from './outdoorBuilder';
import { buildTowerSketchStructure } from './towerBuilder';
import { buildNonTowerRoomDecor } from './roomDecorBuilder';
import { buildAllStepTools, stepToToolKey, type StepToolKey } from './stepTools';
import {
  buildCrewModel,
  buildPipapModel,
  buildPokornyModel,
  buildPvcRoll,
} from './models';

export interface ZoneVisual {
  def: WorkZone;
  group: THREE.Group;
  ring: THREE.Mesh;
  fill: THREE.Mesh;
  beacon: THREE.Mesh;
}

export interface BuiltWorld {
  root: THREE.Group;
  pipap: THREE.Group;
  pipap2?: THREE.Group;
  pokorny: THREE.Group;
  kachna: THREE.Group;
  listerka: THREE.Group;
  tools: Record<StepToolKey, THREE.Group>;
  crew: THREE.Group[];
  skirtingMeshes: THREE.Mesh[];
  seamMeshes: THREE.Mesh[];
  doormats: THREE.Mesh[];
  floorOverlays: THREE.Mesh[];
  pvcRolls: THREE.Group[];
  zoneVisuals: ZoneVisual[];
  walkMarker: THREE.Mesh;
  floorClickPlane: THREE.Mesh;
  dogTail?: THREE.Mesh;
  crystal?: THREE.Group;
  raceObstacles: THREE.Mesh[];
  setZonesForStep: (step: StepId) => void;
  dispose: () => void;
}

export function buildSceneWorld(
  mode: GameMode | 'caravan' | 'menu',
  level: LevelDef,
  pack: TexturePack,
  activeStep: StepId
): BuiltWorld {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const pipap = buildPipapModel(pack.shadowDisc, 0xf06d18);
  const pokorny = buildPokornyModel(pack.shadowDisc);
  const tools = buildAllStepTools(pack.shadowDisc);
  const kachna = tools.kachna;
  const listerka = tools.listerka;
  const crew: THREE.Group[] = [];
  const skirtingMeshes: THREE.Mesh[] = [];
  const seamMeshes: THREE.Mesh[] = [];
  const doormats: THREE.Mesh[] = [];
  const floorOverlays: THREE.Mesh[] = [];
  const pvcRolls: THREE.Group[] = [];
  let raceObstacles: THREE.Mesh[] = [];
  const zoneVisuals: ZoneVisual[] = [];
  const zonesGroup = new THREE.Group();
  root.add(zonesGroup);

  const walkMarker = new THREE.Mesh(
    track(new THREE.RingGeometry(0.18, 0.28, 20)),
    track(new THREE.MeshBasicMaterial({ color: 0x2cb5a0, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }))
  );
  walkMarker.rotation.x = -Math.PI / 2;
  walkMarker.position.y = 0.045;
  walkMarker.visible = false;
  root.add(walkMarker);

  const floorClickPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24, 24)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  floorClickPlane.rotation.x = -Math.PI / 2;
  floorClickPlane.position.y = 0.02;
  root.add(floorClickPlane);

  let pipap2: THREE.Group | undefined;
  let dogTail: THREE.Mesh | undefined;
  let crystal: THREE.Group | undefined;

  const setZonesForStep = (step: StepId) => {
    while (zonesGroup.children.length > 0) zonesGroup.remove(zonesGroup.children[0]);
    zoneVisuals.length = 0;
    if (mode !== 'job' && mode !== 'daily') return;
    getWorkZones(level, step).forEach((z) => {
      const g = new THREE.Group();
      g.position.set(z.x, 0.04, z.z);
      const ring = new THREE.Mesh(
        track(new THREE.RingGeometry(z.radius - 0.12, z.radius, 28)),
        track(new THREE.MeshStandardMaterial({ color: 0xf5a623, emissive: 0xf5a623, emissiveIntensity: 0.4, roughness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide }))
      );
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);

      const fill = new THREE.Mesh(
        track(new THREE.CircleGeometry(z.radius - 0.1, 24)),
        track(new THREE.MeshBasicMaterial({ color: 0x2cb5a0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }))
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = -0.005;
      fill.scale.setScalar(0.01);
      g.add(fill);

      const beacon = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.18, 0)),
        track(new THREE.MeshStandardMaterial({ color: 0xf5a623, emissive: 0xf5a623, emissiveIntensity: 0.45, roughness: 0.3, transparent: true, opacity: 0.82 }))
      );
      beacon.position.y = 1.15;
      g.add(beacon);

      zonesGroup.add(g);
      zoneVisuals.push({ def: z, group: g, ring, fill, beacon });
    });
  };

  if (mode === 'caravan') {
    const out = buildCaravanWorld(root, pipap, pack, track);
    dogTail = out.dogTail;
    crystal = out.crystal;
    pokorny.visible = false;
    (Object.values(tools) as THREE.Group[]).forEach((t) => { t.visible = false; });
  } else if (mode === 'kacaky' || mode === 'kacaky2p' || mode === 'stairs') {
    const race = buildRaceWorld(mode, root, pipap, pack, track);
    pipap2 = race.pipap2;
    raceObstacles = race.raceObstacles;
    pokorny.visible = false;
    (Object.values(tools) as THREE.Group[]).forEach((t) => { t.visible = false; });
  } else {
    const floorTex = getFloorTexture(pack, level.material);
    const concMat = track(new THREE.MeshStandardMaterial({ map: pack.concrete, bumpMap: pack.concreteBump, bumpScale: 0.03, roughness: 0.88, color: 0xf4f5f7 }));
    const pvcMat = track(new THREE.MeshPhysicalMaterial({
      map: floorTex,
      roughnessMap: pack.pvcRoughness,
      bumpMap: pack.bumpFine,
      bumpScale: 0.012,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
      color: 0xffffff,
    }));
    const wallMat = track(new THREE.MeshStandardMaterial({ map: pack.wallPlaster, roughness: 0.8, color: 0xfffdf9 }));
    const skirtMat = track(new THREE.MeshStandardMaterial({ color: 0x343d48, roughness: 0.4, metalness: 0.16 }));

    const stepOrder: StepId[] = ['grind', 'vacuum', 'primer', 'layout', 'glue1', 'glue2', 'weld', 'skirting'];
    const sIdxNow = stepOrder.indexOf(activeStep);
    const hasFloor = mode === 'menu' || sIdxNow >= 4;
    const showSeams = mode !== 'menu' && sIdxNow >= 4 && sIdxNow < 7;
    const showMats = mode !== 'menu' && sIdxNow >= 7;

    level.rooms.forEach((r) => {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(r.w, 0.14, r.d)), concMat);
      base.position.set(r.x + r.w / 2, -0.07, r.z + r.d / 2);
      base.receiveShadow = true;
      root.add(base);

      if (r.id !== 'stair_landing') {
        const planeGeo = track(new THREE.PlaneGeometry(r.w - 0.04, r.d - 0.04));
        const uv = planeGeo.attributes.uv as THREE.BufferAttribute;
        const sx = (r.w - 0.04) / 8.0;
        const sz = (r.d - 0.04) / 4.2;
        for (let vi = 0; vi < uv.count; vi++) {
          uv.setXY(vi, uv.getX(vi) * sx, uv.getY(vi) * sz);
        }
        uv.needsUpdate = true;
        const overlay = new THREE.Mesh(planeGeo, pvcMat);
        overlay.rotation.x = -Math.PI / 2;
        overlay.position.set(r.x + r.w / 2, 0.02, r.z + r.d / 2);
        overlay.visible = hasFloor;
        overlay.receiveShadow = true;
        floorOverlays.push(overlay);
        root.add(overlay);
      }
    });

    const main = level.rooms[0];

    if (level.isTower) {
      doormats.push(...buildTowerSketchStructure(root, pack, wallMat, concMat, track, level.towerFloor ?? 1));
    } else {
      doormats.push(...buildNonTowerRoomDecor(root, level, pack, wallMat, track));
    }
    doormats.forEach((m) => { m.visible = showMats; });

    level.seams.forEach((seam) => {
      const dx = seam.x2 - seam.x1;
      const dz = seam.z2 - seam.z1;
      const mesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.08, Math.hypot(dx, dz))),
        track(new THREE.MeshStandardMaterial({
          color: seam.kind === 'main' ? 0xf5a623 : 0x2cb5a0,
          emissive: seam.kind === 'main' ? 0xf5a623 : 0x2cb5a0,
          emissiveIntensity: 0.3,
          roughness: 0.4,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }))
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -Math.atan2(dx, dz);
      mesh.position.set((seam.x1 + seam.x2) / 2, 0.032, (seam.z1 + seam.z2) / 2);
      mesh.visible = showSeams;
      seamMeshes.push(mesh);
      root.add(mesh);
    });

    // Fit skirting segments cleanly inside back wall width so nothing overhangs smaller rooms (e.g. 6 m kitchen)
    const segCount = Math.max(4, Math.round(main.w / 1.3));
    const segStep = (main.w - 0.16) / segCount;
    for (let i = 0; i < segCount; i++) {
      const sk = new THREE.Mesh(track(new THREE.BoxGeometry(segStep - 0.04, 0.12, 0.05)), skirtMat);
      sk.position.set(main.x + 0.08 + (i + 0.5) * segStep, 0.08, main.z + 0.06);
      sk.visible = mode !== 'menu' && sIdxNow >= 7;
      skirtingMeshes.push(sk);
      root.add(sk);
    }

    // PVC roll is visible ONLY before strips are laid (grind..layout), hidden after laying and in menu
    const rollColor = level.material === 'wood_oak' ? 0x9d744a : level.material === 'tile_stone' ? 0xc2c4be : level.material === 'pvc_warm' ? 0xc8a97e : 0x5c7c88;
    const roll1 = buildPvcRoll(rollColor);
    roll1.position.set(level.isTower ? 0.75 : main.x + main.w - 1.15, 0, main.z + 0.65);
    roll1.visible = mode !== 'menu' && !hasFloor;
    pvcRolls.push(roll1);
    root.add(roll1);

    // Active crew: Perry (short dark hair, tape), Jiřík (short dark hair, glue bucket), Juve (short dark hair, trowel)
    const perry = buildCrewModel('perry', pack.shadowDisc);
    perry.position.set(main.x + 0.75, 0, main.z + 1.15);
    perry.rotation.y = -0.8;
    root.add(perry);
    crew.push(perry);

    const jirik = buildCrewModel('jirik', pack.shadowDisc);
    jirik.position.set(main.x + main.w - 0.85, 0, main.z + 1.55);
    jirik.rotation.y = -0.95;
    root.add(jirik);
    crew.push(jirik);

    const juve = buildCrewModel('juve', pack.shadowDisc);
    juve.position.set(-3.25, 0, 4.9);
    juve.visible = Boolean(level.isTower);
    juve.rotation.y = -0.2;
    root.add(juve);
    crew.push(juve);

    const sp = getLevelSpawn(level);
    pipap.position.set(sp.x, 0, sp.z);
    pipap.rotation.y = 0;
    root.add(pipap);

    const activeToolKey = mode === 'menu' ? 'kachna' : stepToToolKey(activeStep);
    (Object.entries(tools) as Array<[StepToolKey, THREE.Group]>).forEach(([k, g]) => {
      g.position.set(sp.x + 0.55, 0, sp.z - 0.35);
      g.visible = k === activeToolKey;
      root.add(g);
    });

    pokorny.position.set(2.2, 0, 0.7);
    pokorny.rotation.y = -0.7;
    pokorny.visible = Boolean(level.isBoss) || mode === 'menu';
    root.add(pokorny);

    setZonesForStep(activeStep);
  }

  return {
    root, pipap, pipap2, pokorny, kachna, listerka, tools, crew, skirtingMeshes, seamMeshes, doormats,
    floorOverlays, pvcRolls, zoneVisuals, walkMarker, floorClickPlane, dogTail, crystal, raceObstacles,
    setZonesForStep,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
