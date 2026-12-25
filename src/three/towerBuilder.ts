import * as THREE from 'three';
import type { TexturePack } from './textures';
import { buildTowerStairwell } from './stairwellBuilder';

function makePlaqueTexture(text: string, borderColor = '#f5a623', bgColor = '#1c252f', textColor = '#f4f6f8', width = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, c.width - 6, c.height - 6);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic recessed apartment door with frame, mat, brass handle and label plaque. */
export function addApartmentDoor(
  root: THREE.Group,
  track: <T extends { dispose: () => void }>(d: T) => T,
  x: number,
  z: number,
  rotY: number,
  label: string,
  doorColor = 0x7c5335
): THREE.Mesh {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.5, metalness: 0.2 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.62, metalness: 0.05 }));
  const handleMat = track(new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.28, metalness: 0.85 }));

  const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.14, 2.1, 0.09)), frameMat);
  frame.position.set(0, 1.05, 0.02);
  g.add(frame);

  const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 1.98, 0.06)), leafMat);
  leaf.position.set(0, 0.99, 0.055);
  leaf.castShadow = true;
  g.add(leaf);

  // Recessed decorative door panels (top & bottom kazety)
  const panelMat = track(new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.72, metalness: 0.04 }));
  const pTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.68, 0.02)), panelMat);
  pTop.position.set(0, 1.4, 0.088);
  g.add(pTop);
  const pBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.66, 0.02)), panelMat);
  pBot.position.set(0, 0.56, 0.088);
  g.add(pBot);

  // Brass threshold strip + lock plate + handle (lifted above y=0.02 floorOverlay to avoid clipping)
  const sill = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 0.024, 0.14)), handleMat);
  sill.position.set(0, 0.036, 0.06);
  g.add(sill);
  const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.22, 0.02)), handleMat);
  plate.position.set(0.35, 0.94, 0.09);
  g.add(plate);
  const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.035, 0.07)), handleMat);
  handle.position.set(0.3, 0.98, 0.105);
  g.add(handle);

  const peep = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8)), handleMat);
  peep.rotation.x = Math.PI / 2;
  peep.position.set(0, 1.5, 0.102);
  g.add(peep);

  // Wall doorbell & light switch beside door
  const bellBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.14, 0.04)), track(new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.45 })));
  bellBox.position.set(0.68, 1.28, 0.03);
  g.add(bellBox);
  const bellBtn = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.03)), track(new THREE.MeshStandardMaterial({ color: 0xf5a623, emissive: 0xf5a623, emissiveIntensity: 0.25 })));
  bellBtn.position.set(0.68, 1.28, 0.055);
  g.add(bellBtn);

  // Textured welcome doormat (hidden until skirting step)
  const matMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.86, 0.022, 0.44)),
    track(new THREE.MeshStandardMaterial({ color: 0x4b3f33, roughness: 0.96 }))
  );
  matMesh.position.set(0, 0.034, 0.36);
  matMesh.visible = false;
  g.add(matMesh);

  const plaqueTex = track(makePlaqueTexture(label, '#f5a623', '#1c252f', '#ffffff', 220));
  const plaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.92, 0.26)),
    track(new THREE.MeshBasicMaterial({ map: plaqueTex }))
  );
  plaque.position.set(0, 2.24, 0.075);
  g.add(plaque);

  root.add(g);
  return matMesh;
}

/**
 * Builds the exact Tower Block U-Corridor from the user's hand-drawn sketch:
 * - Top (-Z): two apartments side by side (BYT 1, BYT 2) with vertical partition & doors on the wall.
 * - Outer side walls (-X, +X): side apartment doors (BYT 3, BYT 4 beside main hall; BYT 5, BYT 6 beside wings).
 * - Center main area: 8 m × 4.20 m (x: -4..+4, z: -2.1..+2.1).
 * - Left & right U-wings: 1.5 m × 4.0 m (z: +2.1..+6.1).
 * - Bottom center elevator core (x: -2.5..+2.5, z: +2.1..+3.5): two elevators side by side with doors facing -Z.
 * - Behind the elevators (z: +3.5..+6.14): closed dog-leg stairwell (left & right walls solid, SCHODY door on left wall,
 *   8 steps down from door to recessed PODESTA and 8 steps up to upper landing).
 */
export function buildTowerSketchStructure(
  root: THREE.Group,
  pack: TexturePack,
  wallMat: THREE.MeshStandardMaterial,
  _concMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(d: T) => T,
  towerFloor = 1
): THREE.Mesh[] {
  const doormats: THREE.Mesh[] = [];
  const doorPalette = [0x7e5536, 0x6f4a31, 0x5c4635, 0x8a6140, 0x4f3d32, 0x735643];
  const pickDoor = (slot: number) => doorPalette[(slot + (towerFloor - 1) * ((slot % 2) + 1)) % doorPalette.length];
  const elevMat = track(new THREE.MeshStandardMaterial({ map: pack.elevatorMetal, roughness: 0.3, metalness: 0.78, color: 0xffffff }));
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.4, metalness: 0.65 }));
  const capMat = track(new THREE.MeshStandardMaterial({ color: 0x35404b, roughness: 0.5, metalness: 0.3 }));

  // --- ARCHITECTURAL DIORAMA PLINTH (U-shaped strictly clear of stairwell pit & coplanar slab bottoms) ---
  const plinthMat = track(new THREE.MeshStandardMaterial({ color: 0x161d24, roughness: 0.72, metalness: 0.25 }));
  const plinthTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.45, metalness: 0.55 }));
  const plinthSpecs: Array<[number, number, number, number]> = [
    [0, -0.45, 8.84, 7.82],      // North main corridor + apartment bays (z: -4.36 .. +3.46)
    [-3.47, 4.88, 1.9, 2.78],    // Left U-wing plinth (x: -4.42..-2.52, z: 3.49..6.27)
    [3.47, 4.88, 1.9, 2.78],     // Right U-wing plinth (x: +2.52..+4.42, z: 3.49..6.27)
  ];
  plinthSpecs.forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(track(new THREE.BoxGeometry(pw, 0.24, pd)), plinthMat);
    p.position.set(px, -0.275, pz); // top y = -0.155, cleanly below -0.14 slabs
    p.receiveShadow = true;
    root.add(p);
    const bev = new THREE.Mesh(track(new THREE.BoxGeometry(pw + 0.1, 0.06, pd + 0.1)), plinthTrimMat);
    bev.position.set(px, -0.43, pz); // stacked cleanly underneath plinth (-0.46 .. -0.40)
    root.add(bev);
  });

  // --- TOP WALL (z = -2.1): two apartments side by side with clear cutaway "BYT | BYT" bays ---
  const topWall = new THREE.Mesh(track(new THREE.BoxGeometry(8.4, 2.42, 0.2)), wallMat);
  topWall.position.set(0, 1.21, -2.2);
  topWall.receiveShadow = true;
  topWall.castShadow = true;
  root.add(topWall);
  const topTrim = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.08, 0.26)), frameMat);
  topTrim.position.set(0, 2.45, -2.2);
  root.add(topTrim);

  // Subtle vertical pilaster seam on front of wall separating Apt 1 & Apt 2
  const frontSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.42, 0.08)), frameMat);
  frontSeam.position.set(0, 1.21, -2.09);
  root.add(frontSeam);
  [-4.02, 4.02].forEach((px) => {
    const pilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 2.28, 0.16)), frameMat);
    pilaster.position.set(px, 1.14, -2.08);
    root.add(pilaster);
  });

  // Cutaway furnished apartment slabs strictly BEHIND top wall so "BYT 1 | BYT 2" reads richly from above
  const oakBayMat = track(new THREE.MeshStandardMaterial({ map: pack.woodOak, roughness: 0.56, metalness: 0.04 }));
  const aptSlab = new THREE.Mesh(track(new THREE.BoxGeometry(8.4, 0.14, 1.9)), oakBayMat);
  aptSlab.position.set(0, 0.07, -3.25);
  aptSlab.receiveShadow = true;
  root.add(aptSlab);
  const aptBackBorder = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.42, 0.14)), frameMat);
  aptBackBorder.position.set(0, 0.24, -4.18);
  root.add(aptBackBorder);
  const midDivider = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.54, 1.88)), wallMat);
  midDivider.position.set(0, 0.3, -3.25);
  root.add(midDivider);

  // Cozy miniature furniture & rugs inside the two cutaway apartments
  const sofaMat = track(new THREE.MeshStandardMaterial({ color: 0x4b6a82, roughness: 0.85 }));
  const cabinetMat = track(new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 0.6 }));
  const rugColors = [0xa84f3b, 0x2f7d73];
  [-2.05, 2.05].forEach((bx, idx) => {
    const rug = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.02, 1.05)), track(new THREE.MeshStandardMaterial({ color: rugColors[idx], roughness: 0.95 })));
    rug.position.set(bx, 0.15, -3.25);
    root.add(rug);
    const sofa = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.36, 0.52)), sofaMat);
    sofa.position.set(bx + (idx === 0 ? -0.95 : 0.95), 0.32, -3.72);
    sofa.castShadow = true;
    root.add(sofa);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.42, 0.42)), cabinetMat);
    counter.position.set(bx + (idx === 0 ? 1.15 : -1.15), 0.35, -3.82);
    root.add(counter);
    const tex = track(makePlaqueTexture(`BYT ${idx + 1}`, '#7a8a9a', '#1b242e', '#d6e2ec', 160));
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.25, 0.4)), track(new THREE.MeshBasicMaterial({ map: tex })));
    sign.rotation.x = -Math.PI / 2;
    sign.position.set(bx, 0.165, -3.25);
    root.add(sign);
  });

  // Top apartment doors matching sketch positions (occasional door finish variation across floors)
  doormats.push(addApartmentDoor(root, track, -2.25, -2.1, 0, 'BYT 1', pickDoor(0)));
  doormats.push(addApartmentDoor(root, track, 2.15, -2.1, 0, 'BYT 2', pickDoor(1)));

  // --- OUTER SIDE WALLS (x = -4.0 and x = +4.0, cutaway height 2.15m) with trims & side apartment doors ---
  [-4.1, 4.1].forEach((wx) => {
    const sideWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.15, 8.5)), wallMat);
    sideWall.position.set(wx, 1.075, 2.05);
    sideWall.receiveShadow = true;
    sideWall.castShadow = true;
    root.add(sideWall);
    const sideTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 0.08, 8.55)), frameMat);
    sideTrim.position.set(wx, 2.18, 2.05);
    root.add(sideTrim);
  });
  doormats.push(addApartmentDoor(root, track, -4.0, -0.35, Math.PI / 2, 'BYT 3', pickDoor(2)));
  doormats.push(addApartmentDoor(root, track, 4.0, -0.35, -Math.PI / 2, 'BYT 4', pickDoor(3)));
  doormats.push(addApartmentDoor(root, track, -4.0, 4.15, Math.PI / 2, 'BYT 5', pickDoor(4)));
  doormats.push(addApartmentDoor(root, track, 4.0, 4.15, -Math.PI / 2, 'BYT 6', pickDoor(5)));

  // Corridor props: cork notice board on top wall & red fire extinguisher near lift core
  const boardFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 0.72, 0.06)), frameMat);
  boardFrame.position.set(-0.92, 1.38, -2.07);
  root.add(boardFrame);
  const cork = new THREE.Mesh(track(new THREE.BoxGeometry(1.04, 0.6, 0.04)), track(new THREE.MeshStandardMaterial({ color: 0xb08354, roughness: 0.9 })));
  cork.position.set(-0.92, 1.38, -2.045);
  root.add(cork);
  [-0.28, 0.0, 0.24].forEach((ox, idx) => {
    const note = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.28, 0.015)), track(new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xffe6a0 : 0xf4f6f8 })));
    note.position.set(-0.92 + ox, 1.4 + (idx === 2 ? -0.08 : 0.04), -2.018);
    root.add(note);
  });
  // Fire extinguisher mounted near right apartment corner
  const extBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 12)), track(new THREE.MeshStandardMaterial({ color: 0xc92d27, roughness: 0.3, metalness: 0.25 })));
  extBody.position.set(3.62, 0.28, -1.82);
  extBody.castShadow = true;
  root.add(extBody);
  const extTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.08, 0.1, 10)), frameMat);
  extTop.position.set(3.62, 0.58, -1.82);
  root.add(extTop);
  // Warm ceiling sconce glow strips along top wall
  [-1.05, 1.05].forEach((lx) => {
    const fixture = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.08, 0.12)), track(new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffdf9a, emissiveIntensity: 0.72, roughness: 0.2 })));
    fixture.position.set(lx, 2.28, -2.05);
    root.add(fixture);
  });

  // --- BOTTOM CENTRAL ELEVATOR CORE (x: -2.5..+2.5, z: +2.1..+3.5) ---
  // Low 0.92m architectural cutaway so Pipap standing in front of the elevators remains clearly visible
  const elevCore = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.92, 1.4)), wallMat);
  elevCore.position.set(0, 0.46, 2.8);
  elevCore.castShadow = true;
  elevCore.receiveShadow = true;
  root.add(elevCore);

  const elevCap = new THREE.Mesh(track(new THREE.BoxGeometry(5.06, 0.07, 1.48)), capMat);
  elevCap.position.set(0, 0.955, 2.8); // y: 0.92 .. 0.99, z: 2.06 .. 3.54
  root.add(elevCap);

  // Stainless handrail guards along lift flank corners
  [-2.52, 2.52].forEach((gx) => {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.06, 1.38)), track(new THREE.MeshStandardMaterial({ color: 0xbec8d2, roughness: 0.26, metalness: 0.85 })));
    rail.position.set(gx, 0.62, 2.8);
    root.add(rail);
  });

  // Two elevators side by side with bold door jambs + stainless bi-parting doors on the -Z face
  [-1.2, 1.05].forEach((ex, i) => {
    const shaftHole = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.5, 0.04, 0.96)),
      track(new THREE.MeshStandardMaterial({ color: 0x161c22, roughness: 0.75 }))
    );
    shaftHole.position.set(ex, 1.015, 2.82); // strictly above elevCap (0.99)
    root.add(shaftHole);

    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.92, 0.14)), frameMat);
    frame.position.set(ex, 0.46, 2.03);
    root.add(frame);
    const topLintel = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.58, 0.08, 0.18)),
      track(new THREE.MeshStandardMaterial({ color: 0xd0d9e2, roughness: 0.3, metalness: 0.78 }))
    );
    topLintel.position.set(ex, 1.035, 2.03); // y: 0.995..1.075, clear of elevCap
    root.add(topLintel);
    // Floor indicator LED strip mounted in lintel
    const indLed = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.04, 0.02)), track(new THREE.MeshBasicMaterial({ color: 0xf5a623 })));
    indLed.position.set(ex, 1.035, 1.93);
    root.add(indLed);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 0.88, 0.04)), elevMat);
    door.position.set(ex, 0.45, 1.96);
    root.add(door);
    const doorGap = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.86, 0.012)), frameMat);
    doorGap.position.set(ex, 0.45, 1.934);
    root.add(doorGap);
    const sill = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.48, 0.024, 0.24)),
      track(new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.28, metalness: 0.82 }))
    );
    sill.position.set(ex, 0.036, 1.92); // lifted cleanly above floorOverlay (y=0.02)
    root.add(sill);

    const callPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.26, 0.04)), frameMat);
    callPanel.position.set(ex + (i === 0 ? 0.92 : -0.92), 0.56, 2.08);
    root.add(callPanel);
    const ledBtn = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 0.02)), track(new THREE.MeshBasicMaterial({ color: 0x2cb5a0 })));
    ledBtn.position.set(ex + (i === 0 ? 0.92 : -0.92), 0.58, 2.05);
    root.add(ledBtn);
    const lblTex = track(makePlaqueTexture(i === 0 ? 'VÝTAH 1' : 'VÝTAH 2', '#f5a623', '#19222b', '#ffd27a', 200));
    const lbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.34)), track(new THREE.MeshBasicMaterial({ map: lblTex })));
    lbl.rotation.x = -Math.PI / 2;
    lbl.position.set(ex, 1.06, 2.82);
    root.add(lbl);
  });

  // --- CLOSED DOG-LEG STAIRWELL BEHIND ELEVATORS (z = 3.5..6.14, x = -2.5..+2.5) ---
  buildTowerStairwell(root, wallMat, frameMat, capMat, track, makePlaqueTexture);
  const stairLight = new THREE.PointLight(0xffe1a8, 0.95, 6.8, 1.5);
  stairLight.position.set(0.35, 2.1, 4.9);
  root.add(stairLight);
  return doormats;
}
