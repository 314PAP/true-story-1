import * as THREE from 'three';

function mat(color: number, roughness = 0.65, metalness = 0.08, emissive = 0, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

export function addShadowDisc(group: THREE.Group, tex: THREE.Texture, radius = 0.48): void {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  group.add(disc);
}

/** Kachna — kotoučová bruska na podlahu */
export function buildKachnaModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.5);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 20), mat(0xd98218, 0.4, 0.35));
  deck.position.y = 0.06;
  deck.castShadow = true;
  g.add(deck);

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.26, 16), mat(0x2d353e, 0.32, 0.72));
  motor.position.y = 0.24;
  motor.castShadow = true;
  g.add(motor);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 10), mat(0xc2c8ce, 0.28, 0.88));
  shaft.position.set(0, 0.62, -0.18);
  shaft.rotation.x = -0.36;
  g.add(shaft);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.54, 10), mat(0x1f2428, 0.85, 0.1));
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.02, -0.34);
  g.add(bar);

  [-0.22, 0.22].forEach((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), mat(0x202226, 0.9, 0.05));
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.09, -0.24);
    g.add(w);
  });

  return g;
}

/** Listerka — zelená horkovzdušná svářečka PVC (Leister) se širokou chromovou přírubou, tryskou a stočeným kabelem */
export function buildListerkaModel(): THREE.Group {
  const g = new THREE.Group();

  // Tilted gun assembly pointing forward (+Z) and slightly downward onto the floor seam
  const gun = new THREE.Group();
  gun.position.set(0.08, 0.29, -0.02);
  gun.rotation.x = 0.36;

  // Deep forest/Leister green cylindrical body (matching photo)
  const greenMat = mat(0x0b6629, 0.34, 0.14);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.38, 18), greenMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0, 0);
  body.castShadow = true;
  gun.add(body);

  // Subtle rear cap & cooling vent ring
  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.045, 16), mat(0x08471d, 0.48, 0.1));
  rearCap.rotation.x = Math.PI / 2;
  rearCap.position.set(0, 0, -0.21);
  gun.add(rearCap);

  // Small dark switch / cooling ring right before chrome collar
  const ventRing = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.036, 16), mat(0x16221b, 0.65, 0.2));
  ventRing.rotation.x = Math.PI / 2;
  ventRing.position.set(0, 0, 0.19);
  gun.add(ventRing);

  // Wide brushed chrome / stainless steel collar bowl bridging body to heat barrel
  const chromeMat = mat(0xd8dfe6, 0.2, 0.92);
  const collarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 20), chromeMat);
  collarBase.rotation.x = Math.PI / 2;
  collarBase.position.set(0, 0, 0.245);
  collarBase.castShadow = true;
  gun.add(collarBase);
  const collarBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.115, 0.085, 20), chromeMat);
  collarBowl.rotation.x = Math.PI / 2;
  collarBowl.position.set(0, 0, 0.325);
  gun.add(collarBowl);

  // Long dark brushed steel heat-shield barrel tube
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.3, 14), mat(0x3f4348, 0.42, 0.72));
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, 0.51);
  barrel.castShadow = true;
  gun.add(barrel);

  // Narrow curved metal speed-welding nozzle pointing down at the seam
  const nozzleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.65),
    new THREE.Vector3(0, -0.015, 0.74),
    new THREE.Vector3(0.015, -0.055, 0.8),
  ]);
  const nozzle = new THREE.Mesh(new THREE.TubeGeometry(nozzleCurve, 10, 0.014, 8, false), chromeMat);
  gun.add(nozzle);

  // Calm steady warm glow at nozzle tip (no epilepsy-triggering flashing)
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    mat(0xffa43b, 0.32, 0.25, 0xff7b1a, 0.75)
  );
  tip.position.set(0.015, -0.06, 0.805);
  gun.add(tip);

  // Strain-relief cable boot exiting the rear of the green handle
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.07, 8), mat(0x16191d, 0.85, 0.05));
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0, -0.01, -0.25);
  gun.add(boot);

  g.add(gun);

  // Looping black power cable trailing on the floor behind the Listerka + EU plug
  const cableMat = mat(0x171b20, 0.78, 0.08);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.35, -0.26),
    new THREE.Vector3(0.14, 0.22, -0.46),
    new THREE.Vector3(0.34, 0.03, -0.58),
    new THREE.Vector3(0.56, 0.025, -0.44),
    new THREE.Vector3(0.46, 0.025, -0.22),
    new THREE.Vector3(0.26, 0.025, -0.34),
    new THREE.Vector3(0.32, 0.025, -0.68),
    new THREE.Vector3(0.08, 0.025, -0.82),
    new THREE.Vector3(-0.08, 0.025, -0.62),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 34, 0.013, 6, false), cableMat);
  cable.castShadow = true;
  g.add(cable);

  // Small black EU plug resting at end of coiled cable
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.085), cableMat);
  plug.position.set(-0.09, 0.028, -0.61);
  plug.rotation.y = 0.5;
  g.add(plug);

  // Slightly enlarge hero welder silhouette so it reads cleanly from the elevated camera
  g.scale.setScalar(1.24);
  return g;
}

/** Kačáky — jezdící kolenní podložky podlahařů */
export function buildKacakyModel(shadowTex: THREE.Texture, color = 0xe85d2a): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.45);
  [-0.18, 0.18].forEach((x) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), mat(color, 0.45, 0.15));
    pad.position.set(x, 0.1, 0);
    pad.castShadow = true;
    g.add(pad);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.26), mat(0x262a30, 0.9, 0.02));
    cushion.position.set(x, 0.155, 0);
    g.add(cushion);
    [-0.1, 0.1].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), mat(0x1b1e22, 0.85, 0.2));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.045, wz);
      g.add(wheel);
    });
  });
  return g;
}

/** Role PVC na podlaze */
export function buildPvcRoll(colorHex = 0x9aa2aa): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.0, 20), mat(colorHex, 0.52, 0.05));
  outer.rotation.z = Math.PI / 2;
  outer.position.y = 0.22;
  outer.castShadow = true;
  outer.receiveShadow = true;
  g.add(outer);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.04, 14), mat(0x6e5438, 0.9, 0.02));
  core.rotation.z = Math.PI / 2;
  core.position.y = 0.22;
  g.add(core);
  return g;
}

/** Karavan u domku + pes + krystal */
export function buildCaravanGroup(shadowTex: THREE.Texture): { group: THREE.Group; dogTail: THREE.Mesh; crystal: THREE.Group } {
  const g = new THREE.Group();

  const caravan = new THREE.Group();
  caravan.position.set(-2.4, 0, -1.2);
  addShadowDisc(caravan, shadowTex, 2.2);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.9, 2.0), mat(0xf0eee8, 0.42, 0.12));
  hull.position.y = 1.3;
  hull.castShadow = true;
  caravan.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.26, 2.04), mat(0x2cb5a0, 0.35, 0.2));
  stripe.position.y = 0.95;
  caravan.add(stripe);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.16, 2.12), mat(0xd8dde2, 0.38, 0.2));
  roof.position.y = 2.3;
  caravan.add(roof);
  const winMat = mat(0x274055, 0.12, 0.75, 0xf2c97d, 0.18);
  [-1.0, 1.1].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 0.05), winMat);
    win.position.set(wx, 1.5, 1.01);
    caravan.add(win);
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.35, 0.06), mat(0xdcd8ce, 0.55, 0.1));
  door.position.set(0.1, 1.12, 1.01);
  caravan.add(door);
  [-1.3, 1.3].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16), mat(0x1f2226, 0.9, 0.08));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.36, 0.95);
    caravan.add(wheel);
  });
  g.add(caravan);

  const house = new THREE.Group();
  house.position.set(3.4, 0, -2.5);
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 3.6), mat(0xe3d7c3, 0.85, 0.02));
  hBody.position.y = 1.4;
  hBody.castShadow = true;
  house.add(hBody);
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.7, 4), mat(0x9a4632, 0.78, 0.04));
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.position.y = 3.6;
  roofMesh.castShadow = true;
  house.add(roofMesh);
  const hWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.08), mat(0xf7dc94, 0.15, 0.5, 0xf5b942, 0.4));
  hWin.position.set(-1.0, 1.6, 1.82);
  house.add(hWin);
  g.add(house);

  const dog = new THREE.Group();
  dog.position.set(0.6, 0, 1.2);
  addShadowDisc(dog, shadowTex, 0.45);
  const fur = mat(0xb57d47, 0.88, 0.02);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.32, 0.28), fur);
  body.position.y = 0.38;
  body.castShadow = true;
  dog.add(body);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), fur);
  dHead.position.set(0.38, 0.54, 0);
  dog.add(dHead);
  [-0.22, 0.22].forEach((lx) => {
    [-0.08, 0.08].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.26, 6), fur);
      leg.position.set(lx, 0.13, lz);
      dog.add(leg);
    });
  });
  const dogTail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.28, 6), fur);
  dogTail.position.set(-0.4, 0.52, 0);
  dogTail.rotation.z = 0.7;
  dog.add(dogTail);
  g.add(dog);

  const crystal = new THREE.Group();
  crystal.position.set(-1.0, 0.05, 2.3);
  const cryMat = new THREE.MeshPhysicalMaterial({
    color: 0x7cd4ff,
    emissive: 0x2da9eb,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  for (let i = 0; i < 3; i++) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 - i * 0.03, 0), cryMat);
    shard.scale.set(0.75, 1.8, 0.75);
    shard.position.set((i - 1) * 0.13, 0.16, (i % 2) * 0.08);
    shard.rotation.z = (i - 1) * 0.28;
    crystal.add(shard);
  }
  g.add(crystal);

  return { group: g, dogTail, crystal };
}
