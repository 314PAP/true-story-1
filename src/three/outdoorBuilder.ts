import * as THREE from 'three';
import type { GameMode } from '../game/types';
import type { TexturePack } from './textures';
import { buildCaravanGroup, buildCrewModel, buildKacakyModel } from './models';

export function buildCaravanWorld(
  root: THREE.Group,
  pipap: THREE.Group,
  pack: TexturePack,
  track: <T extends { dispose: () => void }>(d: T) => T
): { dogTail: THREE.Mesh; crystal: THREE.Group } {
  const grassMat = track(new THREE.MeshStandardMaterial({ map: pack.grass, roughness: 0.92, metalness: 0.02, color: 0xffffff }));
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(60, 60)), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const built = buildCaravanGroup(pack.shadowDisc);
  root.add(built.group);

  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.95 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6d34, roughness: 0.85 }));
  [[-9, -6], [-7, -9], [8, -7], [10, -2], [-10, 3], [9, 6], [-4, -10], [2, -11]].forEach(([tx, tz], i) => {
    const tree = new THREE.Group();
    const s = 0.85 + (i % 3) * 0.2;
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.28, 2.0, 8)), trunkMat);
    trunk.position.y = 1.0;
    trunk.castShadow = true;
    tree.add(trunk);
    const crown = new THREE.Mesh(track(new THREE.ConeGeometry(1.4, 3.2, 7)), leafMat);
    crown.position.y = 3.2;
    crown.castShadow = true;
    tree.add(crown);
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(s);
    root.add(tree);
  });

  pipap.position.set(-0.8, 0, 1.0);
  pipap.rotation.y = Math.PI + 0.4;
  root.add(pipap);
  return { dogTail: built.dogTail, crystal: built.crystal };
}

export function buildRaceWorld(
  mode: GameMode,
  root: THREE.Group,
  pipap: THREE.Group,
  pack: TexturePack,
  track: <T extends { dispose: () => void }>(d: T) => T
): { pipap2?: THREE.Group; raceObstacles: THREE.Mesh[] } {
  const isStairs = mode === 'stairs';
  const raceObstacles: THREE.Mesh[] = [];
  const laneMat = track(
    new THREE.MeshStandardMaterial({
      map: isStairs ? pack.concrete : pack.pvcGrey,
      bumpMap: pack.bumpFine,
      bumpScale: 0.015,
      roughness: isStairs ? 0.88 : 0.48,
      color: 0xffffff,
    })
  );
  const wallMat = track(new THREE.MeshStandardMaterial({ map: pack.wallPlaster, roughness: 0.86, color: 0xffffff }));

  if (isStairs) {
    for (let i = 0; i < 36; i++) {
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.22, 0.9)), laneMat);
      step.position.set(0, i * 0.16, -i * 0.85);
      step.receiveShadow = true;
      step.castShadow = true;
      root.add(step);
    }
    [-1.7, 1.7].forEach((x) => {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.9, 32)), wallMat);
      rail.position.set(x, 3.2, -15);
      rail.rotation.x = 0.185;
      root.add(rail);
    });
  } else {
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.12, 46)), laneMat);
    floor.position.set(0, -0.06, -18);
    floor.receiveShadow = true;
    root.add(floor);
    [-3.0, 3.0].forEach((x) => {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.8, 46)), wallMat);
      wall.position.set(x, 1.4, -18);
      root.add(wall);
    });
    const fin = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 0.6)),
      track(new THREE.MeshStandardMaterial({ color: 0x2cb5a0, roughness: 0.4 }))
    );
    fin.rotation.x = -Math.PI / 2;
    fin.position.set(0, 0.02, -38);
    root.add(fin);

    const obsMat = track(new THREE.MeshStandardMaterial({ color: 0xe25b4b, roughness: 0.5 }));
    for (let i = 0; i < 8; i++) {
      const obs = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 0.55, 14)), obsMat);
      obs.position.set(i % 2 === 0 ? -1.4 : 1.4, 0.28, -6 - i * 4.1);
      obs.castShadow = true;
      raceObstacles.push(obs);
      root.add(obs);
    }
  }

  pipap.add(buildKacakyModel(pack.shadowDisc, 0xf06d18));
  pipap.position.set(mode === 'kacaky2p' ? -1.1 : 0, 0, 0);
  root.add(pipap);

  let pipap2: THREE.Group | undefined;
  if (mode === 'kacaky2p') {
    pipap2 = buildCrewModel('perry', pack.shadowDisc);
    pipap2.add(buildKacakyModel(pack.shadowDisc, 0x2cb5a0));
    pipap2.position.set(1.1, 0, 0);
    root.add(pipap2);
  }
  return { pipap2, raceObstacles };
}
