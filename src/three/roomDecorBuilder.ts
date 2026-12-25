import * as THREE from 'three';
import type { LevelDef } from '../game/types';
import type { TexturePack } from './textures';
import { addApartmentDoor } from './towerBuilder';

type TrackFn = <T extends { dispose: () => void }>(d: T) => T;

function addWindow(
  root: THREE.Group,
  track: TrackFn,
  x: number,
  y: number,
  z: number,
  w = 1.65,
  h = 1.05
): void {
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.42, metalness: 0.1 }));
  const glassMat = track(new THREE.MeshStandardMaterial({
    color: 0xaad8f5,
    emissive: 0x6cb6e6,
    emissiveIntensity: 0.36,
    roughness: 0.12,
    metalness: 0.2,
  }));
  const frame = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.08)), frameMat);
  frame.position.set(x, y, z);
  root.add(frame);
  const glass = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.03)), glassMat);
  glass.position.set(x, y, z + 0.035);
  root.add(glass);
  const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, h, 0.05)), frameMat);
  mullion.position.set(x, y, z + 0.045);
  root.add(mullion);
  const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.24, 0.05, 0.2)), frameMat);
  sill.position.set(x, y - h / 2 - 0.04, z + 0.08);
  root.add(sill);
}

function addRadiator(root: THREE.Group, track: TrackFn, x: number, z: number): void {
  const radMat = track(new THREE.MeshStandardMaterial({ color: 0xedf1f5, roughness: 0.35, metalness: 0.25 }));
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.52, 0.12)), radMat);
  body.position.set(x, 0.38, z + 0.08);
  body.castShadow = true;
  root.add(body);
  for (let i = -4; i <= 4; i++) {
    const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.54, 0.14)), radMat);
    fin.position.set(x + i * 0.12, 0.38, z + 0.085);
    root.add(fin);
  }
}

function addPlant(root: THREE.Group, track: TrackFn, x: number, z: number): void {
  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xb45d3c, roughness: 0.78 }))
  );
  pot.position.set(x, 0.14, z);
  pot.castShadow = true;
  root.add(pot);
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x3b8a4c, roughness: 0.65 }));
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.44, 6)), leafMat);
    leaf.position.set(x + Math.cos(ang) * 0.11, 0.44, z + Math.sin(ang) * 0.11);
    leaf.rotation.z = -Math.cos(ang) * 0.45;
    leaf.rotation.x = Math.sin(ang) * 0.45;
    root.add(leaf);
  }
}

/** Builds rich architectural rooms, plinths, windows, doors and furniture for non-tower jobs. */
export function buildNonTowerRoomDecor(
  root: THREE.Group,
  level: LevelDef,
  _pack: TexturePack,
  wallMat: THREE.MeshStandardMaterial,
  track: TrackFn
): THREE.Mesh[] {
  const doormats: THREE.Mesh[] = [];
  const main = level.rooms[0];
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x2b333c, roughness: 0.45, metalness: 0.45 }));
  const plinthMat = track(new THREE.MeshStandardMaterial({ color: 0x161d24, roughness: 0.74, metalness: 0.22 }));
  const trimMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.45, metalness: 0.5 }));

  // Bounding plinth under all level rooms
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  level.rooms.forEach((r) => {
    minX = Math.min(minX, r.x);
    maxX = Math.max(maxX, r.x + r.w);
    minZ = Math.min(minZ, r.z);
    maxZ = Math.max(maxZ, r.z + r.d);
  });
  const bw = maxX - minX + 0.75;
  const bd = maxZ - minZ + 0.75;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(bw, 0.24, bd)), plinthMat);
  plinth.position.set(cx, -0.275, cz);
  plinth.receiveShadow = true;
  root.add(plinth);
  const bevel = new THREE.Mesh(track(new THREE.BoxGeometry(bw + 0.12, 0.06, bd + 0.12)), trimMat);
  bevel.position.set(cx, -0.43, cz);
  root.add(bevel);

  // Back wall + top trim + warm wall sconce lights
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(main.w + 0.4, 2.5, 0.22)), wallMat);
  backWall.position.set(main.x + main.w / 2, 1.25, main.z - 0.11);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);
  const backTrim = new THREE.Mesh(track(new THREE.BoxGeometry(main.w + 0.48, 0.08, 0.28)), frameMat);
  backTrim.position.set(main.x + main.w / 2, 2.53, main.z - 0.11);
  root.add(backTrim);

  // Left & right perimeter walls covering full bounding depth
  [-0.09, main.w + 0.09].forEach((ox, idx) => {
    const wallX = main.x + ox;
    const isLeft = idx === 0;
    const hasSideWing = level.rooms[1] && ((isLeft && level.rooms[1].x <= main.x + 0.5) || (!isLeft && level.rooms[1].x + level.rooms[1].w >= main.x + main.w - 0.5));
    const wallDepth = hasSideWing ? maxZ - main.z + 0.35 : main.d + 0.35;
    const wallCenterZ = main.z + wallDepth / 2 - 0.18;
    const side = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.15, wallDepth)), wallMat);
    side.position.set(wallX, 1.075, wallCenterZ);
    side.receiveShadow = true;
    side.castShadow = true;
    root.add(side);
    const sTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 0.08, wallDepth + 0.04)), frameMat);
    sTrim.position.set(wallX, 2.18, wallCenterZ);
    root.add(sTrim);
  });

  // Warm sconce bar along back wall
  const sconce = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.95, 0.08, 0.12)),
    track(new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffdf9a, emissiveIntensity: 0.72, roughness: 0.2 }))
  );
  sconce.position.set(main.x + main.w / 2, 2.34, main.z + 0.04);
  root.add(sconce);

  if (level.id === 'grandma_kitchen') {
    const doorMat = addApartmentDoor(root, track, main.x + 0.02, main.z + 1.25, Math.PI / 2, 'KUCHYNĚ', 0x8a5f3b);
    doormats.push(doorMat);
    addWindow(root, track, main.x + main.w / 2 - 0.65, 1.48, main.z - 0.01, 1.55, 0.95);

    // Kitchen lower cabinets & oak countertop tucked cleanly against back wall (away from walkable pad!)
    const cabMat = track(new THREE.MeshStandardMaterial({ color: 0xe6ded2, roughness: 0.55 }));
    const topMat = track(new THREE.MeshStandardMaterial({ color: 0x9b6d43, roughness: 0.48 }));
    const baseCab = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 0.82, 0.58)), cabMat);
    baseCab.position.set(main.x + main.w - 1.35, 0.41, main.z + 0.3);
    baseCab.castShadow = true;
    root.add(baseCab);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(2.42, 0.06, 0.64)), topMat);
    counter.position.set(main.x + main.w - 1.35, 0.85, main.z + 0.3);
    root.add(counter);
    const upperCab = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.62, 0.34)), cabMat);
    upperCab.position.set(main.x + main.w - 1.0, 1.72, main.z + 0.18);
    root.add(upperCab);
    // Coffee pot + mug on grandma's counter
    const mug = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.3 }))
    );
    mug.position.set(main.x + main.w - 1.9, 0.95, main.z + 0.32);
    root.add(mug);
    addPlant(root, track, main.x + 1.05, main.z + 0.35);
  } else if (level.id === 'manager_office') {
    const doorMat = addApartmentDoor(root, track, main.x + 0.02, main.z + 1.3, Math.PI / 2, 'KANCELÁŘ', 0x523b2c);
    doormats.push(doorMat);
    addWindow(root, track, main.x + main.w / 2 + 0.3, 1.48, main.z - 0.01, 2.2, 1.05);
    addRadiator(root, track, main.x + main.w / 2 + 0.3, main.z);

    // Executive desk + monitor tucked in top-left corner
    const desk = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.55, 0.72, 0.66)),
      track(new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.5 }))
    );
    desk.position.set(main.x + 1.35, 0.36, main.z + 0.38);
    desk.castShadow = true;
    root.add(desk);
    const monitor = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.38, 0.05)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e252c, emissive: 0x2cb5a0, emissiveIntensity: 0.25 }))
    );
    monitor.position.set(main.x + 1.35, 0.94, main.z + 0.28);
    root.add(monitor);
    const cabinet = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 1.32, 0.48)),
      track(new THREE.MeshStandardMaterial({ color: 0x45505c, roughness: 0.45, metalness: 0.35 }))
    );
    cabinet.position.set(main.x + main.w - 0.45, 0.66, main.z + 0.3);
    cabinet.castShadow = true;
    root.add(cabinet);
  } else {
    // Couple loft / Attic flat / Daily apartment: front door, moving boxes, window, radiator, plant
    const label = level.id === 'couple_loft' ? 'BYT' : level.id === 'attic_flat' ? 'PODKROVÍ' : 'ZAKÁZKA';
    const doorMat = addApartmentDoor(root, track, main.x + 1.45, main.z, 0, label, 0x6e4d34);
    doormats.push(doorMat);
    addWindow(root, track, main.x + main.w - 1.55, 1.48, main.z - 0.01, 1.7, 1.0);
    addRadiator(root, track, main.x + main.w - 1.55, main.z);
    addPlant(root, track, main.x + 0.52, main.z + 0.36);

    const boxMat = track(new THREE.MeshStandardMaterial({ color: 0xb98c58, roughness: 0.85 }));
    const box1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.46, 0.48)), boxMat);
    box1.position.set(main.x + main.w - 0.46, 0.23, main.z + 0.32);
    box1.castShadow = true;
    root.add(box1);
    const box2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.36, 0.4)), boxMat);
    box2.position.set(main.x + main.w - 0.48, 0.64, main.z + 0.32);
    box2.rotation.y = 0.22;
    root.add(box2);
  }

  return doormats;
}
