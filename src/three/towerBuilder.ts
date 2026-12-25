import * as THREE from 'three';
import type { TexturePack } from './textures';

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
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.5, metalness: 0.2 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.62, metalness: 0.05 }));
  const handleMat = track(new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.28, metalness: 0.85 }));

  const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 2.08, 0.08)), frameMat);
  frame.position.set(0, 1.04, 0.02);
  g.add(frame);

  const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 1.98, 0.06)), leafMat);
  leaf.position.set(0, 0.99, 0.05);
  g.add(leaf);

  const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.04, 0.07)), handleMat);
  handle.position.set(0.32, 0.98, 0.09);
  g.add(handle);

  const peep = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8)), handleMat);
  peep.rotation.x = Math.PI / 2;
  peep.position.set(0, 1.48, 0.09);
  g.add(peep);

  // Welcome doormat slightly raised above floor
  const matMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.84, 0.02, 0.42)),
    track(new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.96 }))
  );
  matMesh.position.set(0, 0.028, 0.34);
  g.add(matMesh);

  const plaqueTex = track(makePlaqueTexture(label, '#f5a623', '#1c252f', '#ffffff', 220));
  const plaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.92, 0.26)),
    track(new THREE.MeshBasicMaterial({ map: plaqueTex }))
  );
  plaque.position.set(0, 2.28, 0.06);
  g.add(plaque);

  root.add(g);
}

/**
 * Builds the exact Tower Block U-Corridor from the user's hand-drawn sketch:
 * - Top (-Z): two apartments side by side (BYT 1, BYT 2) with vertical partition & doors on the wall.
 * - Outer side walls (-X, +X): side apartment doors (BYT 3, BYT 4 beside main hall; BYT 5, BYT 6 beside wings).
 * - Center main area: 8 m × 4.20 m (x: -4..+4, z: -2.1..+2.1).
 * - Left & right U-wings: 1.5 m × 4.0 m (z: +2.1..+6.1).
 * - Bottom center elevator core (x: -2.5..+2.5, z: +2.1..+3.5): two elevators side by side with doors facing -Z.
 * - Behind the elevators (z: +3.5..+6.1):
 *   - LEFT (x: -2.5..+0.7): two parallel east-west stair flights (front UP, back DOWN) separated by a thin divider wall,
 *     with the doorway opening on the left edge of the lower flight facing left_wing.
 *   - RIGHT (x: +0.7..+2.5): shared walkable PODESTA / SCHODIŠTĚ landing connected to right_wing.
 */
function addRailSegment(
  root: THREE.Group,
  railMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(d: T) => T,
  a: THREE.Vector3,
  b: THREE.Vector3
): void {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, len, 8)), railMat);
  rail.position.copy(a).add(b).multiplyScalar(0.5);
  rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  root.add(rail);
}

export function buildTowerSketchStructure(
  root: THREE.Group,
  pack: TexturePack,
  wallMat: THREE.MeshStandardMaterial,
  concMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(d: T) => T
): void {
  const elevMat = track(new THREE.MeshStandardMaterial({ map: pack.elevatorMetal, roughness: 0.3, metalness: 0.78, color: 0xffffff }));
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.4, metalness: 0.65 }));
  const capMat = track(new THREE.MeshStandardMaterial({ color: 0x35404b, roughness: 0.5, metalness: 0.3 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0xaab5c2, roughness: 0.28, metalness: 0.82 }));
  const darkStepMat = track(new THREE.MeshStandardMaterial({ color: 0x5c646c, roughness: 0.92 }));

  // --- TOP WALL (z = -2.1): two apartments side by side with clear cutaway "BYT | BYT" bays ---
  const topWall = new THREE.Mesh(track(new THREE.BoxGeometry(8.4, 2.42, 0.2)), wallMat);
  topWall.position.set(0, 1.21, -2.2);
  topWall.receiveShadow = true;
  root.add(topWall);
  const topTrim = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.08, 0.26)), frameMat);
  topTrim.position.set(0, 2.45, -2.2);
  root.add(topTrim);

  // Subtle vertical seam flush on front of wall separating Apt 1 & Apt 2
  const frontSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.42, 0.06)), frameMat);
  frontSeam.position.set(0, 1.21, -2.09);
  root.add(frontSeam);

  // Cutaway floor slab & vertical partition strictly BEHIND top wall so "Byt | Byt" reads cleanly from above
  const aptSlab = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.4, 0.14, 1.9)),
    track(new THREE.MeshStandardMaterial({ color: 0x333e4a, roughness: 0.85 }))
  );
  aptSlab.position.set(0, 0.07, -3.25);
  root.add(aptSlab);
  const aptBackBorder = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.36, 0.14)), frameMat);
  aptBackBorder.position.set(0, 0.22, -4.18);
  root.add(aptBackBorder);
  const midDivider = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.45, 1.88)), frameMat);
  midDivider.position.set(0, 0.26, -3.25);
  root.add(midDivider);

  // Top apartment doors matching sketch positions (left centered-left, right slightly toward right)
  addApartmentDoor(root, track, -2.25, -2.1, 0, 'BYT 1', 0x7e5536);
  addApartmentDoor(root, track, 2.15, -2.1, 0, 'BYT 2', 0x6f4a31);

  // Top apartment room labels visible inside the two bays behind the cutaway wall
  [-2.05, 2.05].forEach((bx) => {
    const tex = track(makePlaqueTexture('BYT', '#7a8a9a', '#1b242e', '#d6e2ec', 160));
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.5, 0.5)), track(new THREE.MeshBasicMaterial({ map: tex })));
    sign.rotation.x = -Math.PI / 2;
    sign.position.set(bx, 0.16, -3.35);
    root.add(sign);
  });

  // --- OUTER SIDE WALLS (x = -4.0 and x = +4.0, cutaway height 2.15m) with side apartment doors ---
  [-4.1, 4.1].forEach((wx) => {
    const sideWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.15, 8.5)), wallMat);
    sideWall.position.set(wx, 1.075, 2.05);
    sideWall.receiveShadow = true;
    root.add(sideWall);
  });
  addApartmentDoor(root, track, -4.0, -0.35, Math.PI / 2, 'BYT 3', 0x684c38);
  addApartmentDoor(root, track, 4.0, -0.35, -Math.PI / 2, 'BYT 4', 0x684c38);
  addApartmentDoor(root, track, -4.0, 4.15, Math.PI / 2, 'BYT 5', 0x5c4635);
  addApartmentDoor(root, track, 4.0, 4.15, -Math.PI / 2, 'BYT 6', 0x5c4635);

  // --- BOTTOM CENTRAL ELEVATOR CORE (x: -2.5..+2.5, z: +2.1..+3.5) ---
  // Low 0.92m architectural cutaway so Pipap standing in front of the elevators remains clearly visible
  const elevCore = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.92, 1.4)), wallMat);
  elevCore.position.set(0, 0.46, 2.8);
  elevCore.castShadow = true;
  elevCore.receiveShadow = true;
  root.add(elevCore);

  const elevCap = new THREE.Mesh(track(new THREE.BoxGeometry(5.12, 0.08, 1.5)), capMat);
  elevCap.position.set(0, 0.96, 2.8);
  root.add(elevCap);

  // Two elevators side by side with bold door jambs + stainless doors on the -Z face (facing 8×4.2 hall)
  [-1.2, 1.05].forEach((ex, i) => {
    const shaftHole = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.5, 0.06, 0.96)),
      track(new THREE.MeshStandardMaterial({ color: 0x161c22, roughness: 0.75 }))
    );
    shaftHole.position.set(ex, 1.01, 2.82);
    root.add(shaftHole);

    // Bold door jamb frame sitting prominently on top edge of elevator block (matching sketch hatches)
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.96, 0.18)), frameMat);
    frame.position.set(ex, 0.48, 2.1);
    root.add(frame);
    const topLintel = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.58, 0.1, 0.24)),
      track(new THREE.MeshStandardMaterial({ color: 0xd0d9e2, roughness: 0.3, metalness: 0.78 }))
    );
    topLintel.position.set(ex, 1.02, 2.1);
    root.add(topLintel);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 0.88, 0.06)), elevMat);
    door.position.set(ex, 0.44, 2.04);
    root.add(door);
    const sill = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.48, 0.04, 0.28)),
      track(new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.28, metalness: 0.82 }))
    );
    sill.position.set(ex, 0.025, 1.98);
    root.add(sill);

    const lblTex = track(makePlaqueTexture(i === 0 ? 'VÝTAH 1' : 'VÝTAH 2', '#f5a623', '#19222b', '#ffd27a', 200));
    const lbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.34)), track(new THREE.MeshBasicMaterial({ map: lblTex })));
    lbl.rotation.x = -Math.PI / 2;
    lbl.position.set(ex, 1.06, 2.82);
    root.add(lbl);
  });

  // --- STAIRWELL BEHIND ELEVATORS (z = 3.5..6.1, x = -2.5..+2.5) EXACTLY MATCHING SKETCH ---
  // Low capped perimeter curb enclosing stairwell without blocking view of the lower steps
  const stairBackCurb = new THREE.Mesh(track(new THREE.BoxGeometry(5.16, 0.24, 0.14)), capMat);
  stairBackCurb.position.set(0, 0.12, 6.14);
  root.add(stairBackCurb);

  // Clean vertical corner pillar connecting right end of elevator core to the right wing opening
  const rightElevCorner = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.04, 0.18)), frameMat);
  rightElevCorner.position.set(2.5, 0.52, 3.52);
  root.add(rightElevCorner);

  // LEFT side wall (x = -2.5): solid plastered wall flush from elevator core (z = 3.5) along upper flight (to z = 4.92)
  const leftFrontWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.04, 1.44)), wallMat);
  leftFrontWall.position.set(-2.5, 0.52, 4.22);
  leftFrontWall.receiveShadow = true;
  root.add(leftFrontWall);
  const leftWallCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.08, 1.48)), capMat);
  leftWallCap.position.set(-2.5, 1.06, 4.22);
  root.add(leftWallCap);

  // Real stairwell fire door on LEFT wall of LOWER flight (z = 4.95..6.06) matching the two bold sketch ticks
  const stairDoorGroup = new THREE.Group();
  stairDoorGroup.position.set(-2.5, 0, 5.5);
  stairDoorGroup.rotation.y = -Math.PI / 2;
  const sdFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 1.02, 0.18)), frameMat);
  sdFrame.position.set(0, 0.51, 0);
  stairDoorGroup.add(sdFrame);
  const sdLeaf = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.88, 0.94, 0.08)),
    track(new THREE.MeshStandardMaterial({ color: 0x5c6d7d, roughness: 0.45, metalness: 0.4 }))
  );
  sdLeaf.position.set(0, 0.47, 0.06);
  stairDoorGroup.add(sdLeaf);
  const sdBar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.56, 0.05, 0.06)),
    track(new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.3, metalness: 0.85 }))
  );
  sdBar.position.set(0, 0.56, 0.12);
  stairDoorGroup.add(sdBar);
  const sdThreshold = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.98, 0.04, 0.28)),
    track(new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.45 }))
  );
  sdThreshold.position.set(0, 0.025, 0.14);
  stairDoorGroup.add(sdThreshold);
  const sdPlaqueTex = track(makePlaqueTexture('SCHODY', '#f5a623', '#1c252f', '#ffffff', 180));
  const sdPlaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.82, 0.22)), track(new THREE.MeshBasicMaterial({ map: sdPlaqueTex })));
  sdPlaque.position.set(0, 1.16, 0.04);
  stairDoorGroup.add(sdPlaque);
  root.add(stairDoorGroup);

  // Small concrete threshold landing just inside the stairwell door
  const doorInnerPad = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.12, 1.1)), concMat);
  doorInnerPad.position.set(-2.22, -0.06, 5.48);
  root.add(doorInnerPad);

  // RIGHT side (x = +0.7..+2.5, z = 3.5..6.1): walkable PODESTA / SCHODIŠTĚ landing
  const podestaTex = track(makePlaqueTexture('PODESTA', '#2cb5a0', '#1b2730', '#bff7ee', 210));
  const podestaLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.5, 0.38)), track(new THREE.MeshBasicMaterial({ map: podestaTex })));
  podestaLbl.rotation.x = -Math.PI / 2;
  podestaLbl.position.set(1.6, 0.04, 4.42);
  root.add(podestaLbl);
  const schodTex = track(makePlaqueTexture('SCHODIŠTĚ', '#6b7e90', '#1b242e', '#d6e2ec', 230));
  const schodLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.55, 0.34)), track(new THREE.MeshBasicMaterial({ map: schodTex })));
  schodLbl.rotation.x = -Math.PI / 2;
  schodLbl.position.set(1.6, 0.04, 5.15);
  root.add(schodLbl);

  // Center horizontal divider wall between the two parallel east-west stair flights + end newel post
  const horizDiv = new THREE.Mesh(track(new THREE.BoxGeometry(3.16, 0.88, 0.14)), wallMat);
  horizDiv.position.set(-0.9, 0.44, 4.82);
  root.add(horizDiv);
  const horizDivCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.08, 0.18)), capMat);
  horizDivCap.position.set(-0.9, 0.9, 4.82);
  root.add(horizDivCap);
  const newelPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.0, 0.2)), frameMat);
  newelPost.position.set(0.69, 0.5, 4.82);
  root.add(newelPost);

  // FRONT horizontal flight (z = 3.58..4.74, x = +0.58 -> -2.28): 9 steps ascending UP to the left
  const stepCount = 9;
  const xStart = 0.52;
  const stepDx = 0.31;
  for (let s = 0; s < stepCount; s++) {
    const h = 0.11 + s * 0.1;
    const st = new THREE.Mesh(track(new THREE.BoxGeometry(stepDx - 0.02, h, 1.1)), concMat);
    st.position.set(xStart - s * stepDx, h / 2, 4.16);
    st.castShadow = true;
    st.receiveShadow = true;
    root.add(st);
  }
  const upStartX = xStart;
  const upEndX = xStart - (stepCount - 1) * stepDx;
  const upStartY = 0.11;
  const upEndY = 0.11 + (stepCount - 1) * 0.1;
  const railH = 0.58;
  [3.68, 4.64].forEach((rz) => {
    const pA = new THREE.Vector3(upStartX, upStartY, rz);
    const pB = new THREE.Vector3(upEndX, upEndY, rz);
    const tA = new THREE.Vector3(upStartX, upStartY + railH, rz);
    const tB = new THREE.Vector3(upEndX, upEndY + railH, rz);
    addRailSegment(root, railMat, track, tA, tB);
    addRailSegment(root, railMat, track, pA, tA);
    addRailSegment(root, railMat, track, pB, tB);
  });
  const upTex = track(makePlaqueTexture('← NAHORU', '#2cb5a0', '#162825', '#9bf5e5', 220));
  const upSign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.38, 0.34)), track(new THREE.MeshBasicMaterial({ map: upTex })));
  upSign.rotation.x = -Math.PI / 2;
  upSign.position.set(-0.72, 1.18, 4.16);
  root.add(upSign);

  // BACK horizontal flight (z = 4.92..6.06, x = +0.58 -> -2.28): 9 steps descending DOWN to the left
  for (let s = 0; s < stepCount; s++) {
    const yTop = -0.02 - s * 0.08;
    const st = new THREE.Mesh(track(new THREE.BoxGeometry(stepDx - 0.02, 0.16, 1.1)), darkStepMat);
    st.position.set(xStart - s * stepDx, yTop - 0.08, 5.48);
    st.receiveShadow = true;
    root.add(st);
  }
  const downStartY = -0.02;
  const downEndY = -0.02 - (stepCount - 1) * 0.08;
  [5.02, 5.96].forEach((rz) => {
    const pA = new THREE.Vector3(upStartX, downStartY, rz);
    const pB = new THREE.Vector3(upEndX, downEndY, rz);
    const tA = new THREE.Vector3(upStartX, downStartY + railH, rz);
    const tB = new THREE.Vector3(upEndX, downEndY + railH, rz);
    addRailSegment(root, railMat, track, tA, tB);
    addRailSegment(root, railMat, track, pA, tA);
    addRailSegment(root, railMat, track, pB, tB);
  });
  const downTex = track(makePlaqueTexture('← DOLŮ', '#f5a623', '#292217', '#ffd98a', 220));
  const downSign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.38, 0.34)), track(new THREE.MeshBasicMaterial({ map: downTex })));
  downSign.rotation.x = -Math.PI / 2;
  downSign.position.set(-0.72, 0.36, 5.48);
  root.add(downSign);
}
