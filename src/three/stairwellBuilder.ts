import * as THREE from 'three';

type TrackFn = <T extends { dispose: () => void }>(d: T) => T;
type PlaqueFn = (text: string, borderColor?: string, bgColor?: string, textColor?: string, width?: number) => THREE.CanvasTexture;

function makeTerrazzoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8c4bc';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#98948b', '#dfd9ce', '#74787c', '#b2aba0', '#5a5f66'];
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 620; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const r = 1 + rnd() * 3.2;
    ctx.fillRect(rnd() * 256, rnd() * 256, r, r * (0.7 + rnd() * 0.6));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function addRailSegment(
  root: THREE.Group,
  mat: THREE.MeshStandardMaterial,
  track: TrackFn,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius = 0.022
): void {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.001) return;
  const seg = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, len, 8)), mat);
  seg.position.copy(a).add(b).multiplyScalar(0.5);
  seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  root.add(seg);
}

interface FlightOptions {
  xFrom: number;
  xTo: number;
  yFrom: number;
  yTo: number;
  zCenter: number;
  width: number;
  steps: number;
  pitY: number;
  railEdgesZ: number[];
  treadMat: THREE.MeshStandardMaterial;
  riserMat: THREE.MeshStandardMaterial;
  nosingMat: THREE.MeshStandardMaterial;
  stringerMat: THREE.MeshStandardMaterial;
  railMat: THREE.MeshStandardMaterial;
  balusterMat: THREE.MeshStandardMaterial;
}

/**
 * Builds one realistic concrete + terrazzo panelák stair flight with:
 * solid risers reaching down to the stairwell pit, overhanging treads,
 * dark anti-slip nosings, sloped edge stringers, continuous handrail, and balusters.
 */
function buildDogLegFlight(root: THREE.Group, track: TrackFn, o: FlightOptions): void {
  const totalDx = o.xTo - o.xFrom;
  const stepDx = totalDx / o.steps;
  const stepW = Math.abs(stepDx);
  const goingRight = totalDx > 0;
  const nosingDir = goingRight ? 1 : -1;
  const treadH = 0.045;
  const nosingH = 0.018;
  const railH = 0.56;

  for (let s = 0; s < o.steps; s++) {
    const t = (s + 0.5) / o.steps;
    const xCenter = o.xFrom + totalDx * t;
    // Step elevation interpolated cleanly between yFrom and yTo
    const yTop = o.yFrom + (o.yTo - o.yFrom) * ((s + 1) / (o.steps + 1));
    // Shade tread subtly darker as steps descend deeper so 3D direction reads unmistakably from above
    const depthShade = THREE.MathUtils.clamp(1 + yTop * 0.44, 0.46, 1.08);
    const stepTreadMat = o.treadMat.clone();
    stepTreadMat.color.setRGB(0.87 * depthShade, 0.85 * depthShade, 0.81 * depthShade);
    track(stepTreadMat);

    // Solid concrete riser block down to pit floor (no floating gaps)
    const riserH = Math.max(0.06, yTop - treadH - o.pitY);
    const riser = new THREE.Mesh(track(new THREE.BoxGeometry(stepW + 0.008, riserH, o.width)), o.riserMat);
    riser.position.set(xCenter, o.pitY + riserH / 2, o.zCenter);
    riser.receiveShadow = true;
    root.add(riser);

    // Slightly overhanging speckled terrazzo tread slab
    const tread = new THREE.Mesh(track(new THREE.BoxGeometry(stepW + 0.025, treadH, o.width + 0.02)), stepTreadMat);
    tread.position.set(xCenter + nosingDir * 0.008, yTop - treadH / 2, o.zCenter);
    tread.castShadow = true;
    tread.receiveShadow = true;
    root.add(tread);

    // Dark charcoal anti-slip front nosing strip on leading edge of each step
    const nosing = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, nosingH, o.width + 0.024)), o.nosingMat);
    nosing.position.set(xCenter + nosingDir * (stepW / 2 + 0.002), yTop - nosingH / 2 + 0.002, o.zCenter);
    root.add(nosing);
  }

  // Sloped edge stringers (carriage beams) anchoring the flight visually
  const stringerOffset = o.width / 2 + 0.015;
  [-stringerOffset, stringerOffset].forEach((dz) => {
    const a = new THREE.Vector3(o.xFrom, o.yFrom - 0.04, o.zCenter + dz);
    const b = new THREE.Vector3(o.xTo, o.yTo - 0.04, o.zCenter + dz);
    addRailSegment(root, o.stringerMat, track, a, b, 0.032);
  });

  // Tubular steel handrail + vertical balusters anchored every 2nd step (plus start & end)
  o.railEdgesZ.forEach((rz) => {
    const pStart = new THREE.Vector3(o.xFrom, o.yFrom, rz);
    const pEnd = new THREE.Vector3(o.xTo, o.yTo, rz);
    const tStart = new THREE.Vector3(o.xFrom, o.yFrom + railH, rz);
    const tEnd = new THREE.Vector3(o.xTo, o.yTo + railH, rz);
    addRailSegment(root, o.railMat, track, tStart, tEnd, 0.022);
    // Knee rail (subtle lower safety bar parallel to handrail)
    addRailSegment(
      root,
      o.balusterMat,
      track,
      new THREE.Vector3(o.xFrom, o.yFrom + railH * 0.45, rz),
      new THREE.Vector3(o.xTo, o.yTo + railH * 0.45, rz),
      0.012
    );
    // Vertical balusters on start, every 2nd step, and end
    for (let s = 0; s <= o.steps; s++) {
      if (s !== 0 && s !== o.steps && s % 2 !== 0) continue;
      const frac = s / o.steps;
      const bx = o.xFrom + totalDx * frac;
      const by = o.yFrom + (o.yTo - o.yFrom) * frac;
      addRailSegment(
        root,
        o.balusterMat,
        track,
        new THREE.Vector3(bx, by - 0.02, rz),
        new THREE.Vector3(bx, by + railH, rz),
        0.014
      );
    }
    // Rounded end caps on handrail
    [pStart, pEnd].forEach((p, idx) => {
      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 8, 8)), o.railMat);
      cap.position.set(p.x, (idx === 0 ? tStart.y : tEnd.y), rz);
      root.add(cap);
    });
  });
}

/**
 * Closed Czech panelák stairwell behind the elevator block (x: -2.5..+2.5, z: 3.5..6.14):
 * - Right wall (x = +2.5) is SOLID and capped, completely separating right_wing from PODESTA.
 * - Left wall (x = -2.5) has solid upper wall + closed SCHODY fire door at z = 5.5.
 * - Dog-leg staircase going continuously DOWN then turning on PODESTA:
 *   1) Back flight (z = 5.47, by camera): from SCHODY door landing (y = 0.0) DOWN → PODESTA (y = -0.58).
 *   2) Front flight (z = 4.14, by lifts): from PODESTA (y = -0.58) FURTHER DOWN → lower landing (y = -1.16) (opposite direction = UP).
 */
export function buildTowerStairwell(
  root: THREE.Group,
  wallMat: THREE.MeshStandardMaterial,
  frameMat: THREE.MeshStandardMaterial,
  capMat: THREE.MeshStandardMaterial,
  track: TrackFn,
  makePlaqueTexture: PlaqueFn
): void {
  const pitY = -1.42;
  const podestaY = -0.58;
  const lowerY = -1.16;

  const terrazzoTex = track(makeTerrazzoTexture());
  const treadMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.58, metalness: 0.06, color: 0xded9cf }));
  const riserMat = track(new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 0.9 }));
  const nosingMat = track(new THREE.MeshStandardMaterial({ color: 0x242b33, roughness: 0.72 }));
  const stringerMat = track(new THREE.MeshStandardMaterial({ color: 0x4c555f, roughness: 0.78 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.24, metalness: 0.85 }));
  const balusterMat = track(new THREE.MeshStandardMaterial({ color: 0x343e48, roughness: 0.42, metalness: 0.72 }));
  const pitMat = track(new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.96 }));

  // Pit base floor grounding the entire sunken stairwell cutaway (slightly sunk to prevent grazing z-fighting)
  const pitFloor = new THREE.Mesh(track(new THREE.BoxGeometry(5.06, 0.08, 2.66)), pitMat);
  pitFloor.position.set(0, pitY - 0.06, 4.82);
  pitFloor.receiveShadow = true;
  root.add(pitFloor);

  // Solid concrete shaft backing wall below elevator core so zero black gap shows behind front flight
  const northBacking = new THREE.Mesh(track(new THREE.BoxGeometry(5.06, Math.abs(pitY) + 0.04, 0.14)), riserMat);
  northBacking.position.set(0, pitY / 2, 3.52);
  northBacking.receiveShadow = true;
  root.add(northBacking);

  // SOLID RIGHT CLOSING WALL (x = +2.5, z = 3.5..6.14) — closes the passage from right_wing into PODESTA!
  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.04 - pitY, 2.68)), wallMat);
  rightWall.position.set(2.5, (1.04 + pitY) / 2, 4.82);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  root.add(rightWall);
  const rightWallCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.08, 2.78)), capMat);
  rightWallCap.position.set(2.5, 1.06, 4.82);
  root.add(rightWallCap);

  // LEFT side wall (x = -2.5): solid plastered wall from elevator core (z = 3.5) to SCHODY door (z = 4.92)
  const leftFrontWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.04 - pitY, 1.44)), wallMat);
  leftFrontWall.position.set(-2.5, (1.04 + pitY) / 2, 4.22);
  leftFrontWall.castShadow = true;
  leftFrontWall.receiveShadow = true;
  root.add(leftFrontWall);
  const leftWallCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.08, 1.5)), capMat);
  leftWallCap.position.set(-2.5, 1.06, 4.22);
  root.add(leftWallCap);

  // Closed foundation under SCHODY door threshold
  const leftDoorBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, Math.abs(pitY), 1.24)), riserMat);
  leftDoorBase.position.set(-2.5, pitY / 2, 5.52);
  root.add(leftDoorBase);

  // Real closed fire door SCHODY on LEFT wall of lower flight (x = -2.5, z = 5.5)
  const stairDoorGroup = new THREE.Group();
  stairDoorGroup.position.set(-2.5, 0, 5.5);
  stairDoorGroup.rotation.y = -Math.PI / 2;
  const sdFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.08, 1.02, 0.18)), frameMat);
  sdFrame.position.set(0, 0.51, 0);
  stairDoorGroup.add(sdFrame);
  const sdLeaf = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.9, 0.94, 0.08)),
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
    track(new THREE.BoxGeometry(1.0, 0.04, 0.28)),
    track(new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.45 }))
  );
  sdThreshold.position.set(0, 0.025, 0.14);
  stairDoorGroup.add(sdThreshold);
  const sdPlaqueTex = track(makePlaqueTexture('SCHODY', '#f5a623', '#1c252f', '#ffffff', 160));
  const sdPlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.84, 0.24)),
    track(new THREE.MeshBasicMaterial({ map: sdPlaqueTex, polygonOffset: true, polygonOffsetFactor: -2 }))
  );
  sdPlaque.position.set(0, 1.16, 0.04);
  stairDoorGroup.add(sdPlaque);
  root.add(stairDoorGroup);

  // Low south architectural curb closing the stairwell cutaway cleanly flush with right/left walls
  const southCurb = new THREE.Mesh(track(new THREE.BoxGeometry(5.22, 0.08 - pitY, 0.14)), capMat);
  southCurb.position.set(0, (0.08 + pitY) / 2, 6.14);
  root.add(southCurb);

  // Small end curbs closing the south ends of left_wing and right_wing visually
  [-3.28, 3.28].forEach((wx) => {
    const wingCurb = new THREE.Mesh(track(new THREE.BoxGeometry(1.64, 0.16, 0.14)), capMat);
    wingCurb.position.set(wx, 0.08, 6.14);
    root.add(wingCurb);
  });

  const slabH = 0.048;
  const makePlaqueMat = (tex: THREE.CanvasTexture) =>
    track(
      new THREE.MeshBasicMaterial({
        map: tex,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        depthWrite: false,
      })
    );

  // Solid sunken terrazzo PODESTA landing (right side: x = +0.68..+2.42, top y = -0.58, darker cool tone)
  const podMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.65, metalness: 0.05, color: 0xaab1b6 }));
  const podBaseH = Math.max(0.08, podestaY - slabH - pitY);
  const podBlock = new THREE.Mesh(track(new THREE.BoxGeometry(1.74, podBaseH, 2.5)), riserMat);
  podBlock.position.set(1.56, pitY + podBaseH / 2, 4.82);
  podBlock.receiveShadow = true;
  root.add(podBlock);
  const podTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, slabH, 2.52)), podMat);
  podTop.position.set(1.56, podestaY - slabH / 2, 4.82);
  podTop.receiveShadow = true;
  root.add(podTop);
  const podTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.048, 0.024, 2.52)), nosingMat);
  podTrim.position.set(0.675, podestaY + 0.012, 4.82);
  root.add(podTrim);
  const podTex = track(makePlaqueTexture('PODESTA ↺', '#2cb5a0', '#18242e', '#bff7ee', 210));
  const podLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.48, 0.38)), makePlaqueMat(podTex));
  podLbl.rotation.x = -Math.PI / 2;
  podLbl.position.set(1.56, podestaY + 0.02, 4.82);
  root.add(podLbl);

  // Inner door landing just inside SCHODY door (top y = 0.0, brightest level)
  const doorBaseH = Math.max(0.08, 0.0 - slabH - pitY);
  const doorLand = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, doorBaseH, 1.15)), riserMat);
  doorLand.position.set(-2.11, pitY + doorBaseH / 2, 5.47);
  root.add(doorLand);
  const doorLandTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, slabH, 1.17)), treadMat);
  doorLandTop.position.set(-2.11, -slabH / 2, 5.47);
  doorLandTop.receiveShadow = true;
  root.add(doorLandTop);
  const downTex = track(makePlaqueTexture('DOLŮ →', '#f5a623', '#292217', '#ffd98a', 150));
  const downLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.24)), makePlaqueMat(downTex));
  downLbl.rotation.x = -Math.PI / 2;
  downLbl.position.set(-2.11, 0.02, 5.47);
  root.add(downLbl);

  // Deep lower landing at bottom of 2nd flight (top y = -1.16, darkest level — continues down below, ↑ back up)
  const lowMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.72, metalness: 0.04, color: 0x70777f }));
  const lowBaseH = Math.max(0.06, lowerY - slabH - pitY);
  const lowLand = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, lowBaseH, 1.15)), riserMat);
  lowLand.position.set(-2.11, pitY + lowBaseH / 2, 4.14);
  root.add(lowLand);
  const lowLandTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, slabH, 1.17)), lowMat);
  lowLandTop.position.set(-2.11, lowerY - slabH / 2, 4.14);
  lowLandTop.receiveShadow = true;
  root.add(lowLandTop);
  const lowTex = track(makePlaqueTexture('← DOLŮ', '#f5a623', '#1f1b15', '#ffd27a', 165));
  const lowLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(0.58, 0.24)), makePlaqueMat(lowTex));
  lowLbl.rotation.x = -Math.PI / 2;
  lowLbl.position.set(-2.11, lowerY + 0.02, 4.14);
  root.add(lowLbl);

  // Low cutaway central divider wall separating the two flights + steel end newel post
  const divTopY = 0.56;
  const divWall = new THREE.Mesh(track(new THREE.BoxGeometry(3.12, divTopY - pitY, 0.13)), wallMat);
  divWall.position.set(-0.88, (divTopY + pitY) / 2, 4.81);
  divWall.castShadow = true;
  divWall.receiveShadow = true;
  root.add(divWall);
  const divCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.16, 0.06, 0.2)), capMat);
  divCap.position.set(-0.88, divTopY + 0.03, 4.81);
  root.add(divCap);
  const upTipTex = track(makePlaqueTexture('↓ DOLŮ · ↑ NAHORU', '#2cb5a0', '#162825', '#9bf5e5', 280));
  const upTip = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 0.22)), makePlaqueMat(upTipTex));
  upTip.rotation.x = -Math.PI / 2;
  upTip.position.set(-0.88, divTopY + 0.08, 4.81);
  root.add(upTip);
  const newel = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, divTopY - pitY + 0.2, 0.19)), frameMat);
  newel.position.set(0.68, (divTopY + pitY + 0.2) / 2, 4.81);
  root.add(newel);

  // 1st flight (closest to camera): 8 steps DOWN from SCHODY door (0.0) → PODESTA (-0.58)
  buildDogLegFlight(root, track, {
    xFrom: -1.8, xTo: 0.68, yFrom: 0.0, yTo: podestaY, zCenter: 5.47, width: 1.16, steps: 8, pitY,
    railEdgesZ: [4.95, 5.99], treadMat, riserMat, nosingMat, stringerMat, railMat, balusterMat,
  });

  // 2nd flight (against elevator core): 8 steps FURTHER DOWN from PODESTA (-0.58) → lower landing (-1.16)
  buildDogLegFlight(root, track, {
    xFrom: 0.68, xTo: -1.8, yFrom: podestaY, yTo: lowerY, zCenter: 4.14, width: 1.18, steps: 8, pitY,
    railEdgesZ: [3.62, 4.66], treadMat, riserMat, nosingMat, stringerMat, railMat, balusterMat,
  });
}
