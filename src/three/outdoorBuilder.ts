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

  const stoneMat = track(new THREE.MeshStandardMaterial({ map: pack.tileStone, roughness: 0.78 }));
  for (let i = 0; i < 6; i++) {
    const stone = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.04, 0.55)), stoneMat);
    stone.position.set(-1.3 + i * 0.78, 0.02, 0.25 + (i % 2) * 0.14);
    stone.receiveShadow = true;
    root.add(stone);
  }

  const built = buildCaravanGroup(pack.shadowDisc);
  root.add(built.group);

  const lanternPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 8)), track(new THREE.MeshStandardMaterial({ color: 0x262d36, metalness: 0.6 })));
  lanternPost.position.set(-0.2, 0.95, -0.45);
  root.add(lanternPost);
  const lanternBulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.12, 10, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffcf6b, emissiveIntensity: 0.85 }))
  );
  lanternBulb.position.set(-0.2, 1.95, -0.45);
  root.add(lanternBulb);

  const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12)), track(new THREE.MeshStandardMaterial({ color: 0x2cb5a0, roughness: 0.35 })));
  bowl.position.set(1.1, 0.04, 1.45);
  root.add(bowl);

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
      roughness: isStairs ? 0.84 : 0.42,
      color: 0xffffff,
    })
  );
  const wallMat = track(new THREE.MeshStandardMaterial({ map: pack.wallPlaster, roughness: 0.84, color: 0xf7f5ef }));
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x262e36, roughness: 0.4, metalness: 0.65 }));

  if (isStairs) {
    const nosingMat = track(new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.72 }));
    for (let i = 0; i < 42; i++) {
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.2, 0.86)), laneMat);
      step.position.set(0, i * 0.16, -i * 0.85);
      step.receiveShadow = true;
      root.add(step);
      const nose = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.03, 0.06)), nosingMat);
      nose.position.set(0, i * 0.16 + 0.095, -i * 0.85 + 0.44);
      root.add(nose);
    }
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.25, metalness: 0.85 }));
    [-1.72, 1.72].forEach((x) => {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, 36)), railMat);
      rail.position.set(x, 3.85, -17.5);
      rail.rotation.x = 0.186;
      root.add(rail);
      for (let b = 0; b < 18; b++) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6)), frameMat);
        post.position.set(x, b * 0.32 + 0.45, -b * 1.7);
        root.add(post);
      }
      const sideWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 8.8, 38)), wallMat);
      sideWall.position.set(x + (x > 0 ? 0.16 : -0.16), 3.6, -17.5);
      root.add(sideWall);
    });
    const fin = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.4, 0.25)), track(new THREE.MeshStandardMaterial({ color: 0x2cb5a0, emissive: 0x2cb5a0, emissiveIntensity: 0.35 })));
    fin.position.set(0, 6.7, -34.2);
    root.add(fin);
  } else {
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 0.12, 62)), laneMat);
    floor.position.set(0, -0.06, -26);
    floor.receiveShadow = true;
    root.add(floor);
    [-3.1, 3.1].forEach((x) => {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.8, 62)), wallMat);
      wall.position.set(x, 1.4, -26);
      wall.receiveShadow = true;
      root.add(wall);
    });

    // Corridor doors, ceiling light strips & center lane stripe for high-speed sense
    const doorMat = track(new THREE.MeshStandardMaterial({ color: 0x7a5436, roughness: 0.6 }));
    const lightMat = track(new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffdf9a, emissiveIntensity: 0.75 }));
    for (let z = -4; z >= -50; z -= 6.5) {
      const leftDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.0, 1.0)), doorMat);
      leftDoor.position.set(-2.96, 1.0, z);
      root.add(leftDoor);
      const rightDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.0, 1.0)), doorMat);
      rightDoor.position.set(2.96, 1.0, z - 2.2);
      root.add(rightDoor);
      const lampL = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.24, 0.36)), lightMat);
      lampL.position.set(-2.95, 2.08, z);
      root.add(lampL);
      const lampR = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.24, 0.36)), lightMat);
      lampR.position.set(2.95, 2.08, z - 2.2);
      root.add(lampR);
    }
    const centerLine = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.08, 54)),
      track(new THREE.MeshBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0.4 }))
    );
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(0, 0.015, -26);
    root.add(centerLine);

    // Finish line + overhead gate
    const fin = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.8, 0.8)),
      track(new THREE.MeshStandardMaterial({ color: 0x2cb5a0, emissive: 0x2cb5a0, emissiveIntensity: 0.3 }))
    );
    fin.rotation.x = -Math.PI / 2;
    fin.position.set(0, 0.02, -52);
    root.add(fin);
    const gate = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 0.45, 0.28)), track(new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.35 })));
    gate.position.set(0, 2.55, -52);
    root.add(gate);

    // Striped safety cones / rolls along the 52m racing corridor
    const obsMat = track(new THREE.MeshStandardMaterial({ color: 0xe6563c, roughness: 0.45 }));
    const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35 }));
    for (let i = 0; i < 10; i++) {
      const ox = (i % 3 === 0 ? -1.4 : i % 3 === 1 ? 1.4 : (i % 2 === 0 ? -0.35 : 0.35));
      const oz = -7 - i * 4.4;
      const obs = new THREE.Group();
      const cone = new THREE.Mesh(track(new THREE.ConeGeometry(0.3, 0.62, 12)), obsMat);
      cone.position.y = 0.31;
      cone.castShadow = true;
      obs.add(cone);
      const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.21, 0.14, 12)), stripeMat);
      band.position.y = 0.28;
      obs.add(band);
      obs.position.set(ox, 0, oz);
      raceObstacles.push(cone);
      root.add(obs);
    }
  }

  pipap.add(buildKacakyModel(pack.shadowDisc, 0xf06d18));
  pipap.position.set(isStairs ? 0 : -1.0, 0, 0);
  root.add(pipap);

  let pipap2: THREE.Group | undefined;
  if (!isStairs) {
    // Both 1P (vs AI Perry) and 2P show Perry racing alongside Pipap down the corridor!
    pipap2 = buildCrewModel('perry', pack.shadowDisc);
    pipap2.add(buildKacakyModel(pack.shadowDisc, 0x2cb5a0));
    pipap2.position.set(1.0, 0, 0);
    root.add(pipap2);
  }
  return { pipap2, raceObstacles };
}
