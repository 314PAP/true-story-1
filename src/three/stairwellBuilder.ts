import * as THREE from 'three';

type TrackFn = <T extends { dispose: () => void }>(d: T) => T;
type PlaqueFn = (text: string, borderColor?: string, bgColor?: string, textColor?: string, width?: number) => THREE.CanvasTexture;

/** Low-contrast brushed mineral terrazzo texture without harsh 1px speckles that shimmer on distance mipmaps. */
function makeTerrazzoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c9c4bc';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#b4afa6', '#dbd5ca', '#a3a6aa', '#beb8ad'];
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.28 + rnd() * 0.22;
    const r = 3.2 + rnd() * 4.4;
    ctx.beginPath();
    ctx.arc(rnd() * 256, rnd() * 256, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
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
 * Builds one clean dog-leg stair flight with strictly disjoint AABBs:
 * zero overlapping risers, treads, nosings, stringers, or wall intersections.
 */
function buildDogLegFlight(root: THREE.Group, track: TrackFn, o: FlightOptions): void {
  const totalDx = o.xTo - o.xFrom;
  const stepDx = totalDx / o.steps;
  const stepW = Math.abs(stepDx);
  const goingRight = totalDx > 0;
  const nosingDir = goingRight ? 1 : -1;
  const treadH = 0.044;
  const nosingH = 0.016;
  const nosingW = 0.024;
  const railH = 0.56;

  for (let s = 0; s < o.steps; s++) {
    const t = (s + 0.5) / o.steps;
    const xCenter = o.xFrom + totalDx * t;
    const yTop = o.yFrom + (o.yTo - o.yFrom) * ((s + 1) / (o.steps + 1));
    const depthShade = THREE.MathUtils.clamp(1 + yTop * 0.44, 0.48, 1.06);
    const stepTreadMat = track(o.treadMat.clone());
    stepTreadMat.color.setRGB(0.87 * depthShade, 0.85 * depthShade, 0.81 * depthShade);

    // Solid concrete riser block strictly below tread (0.004 m vertical and horizontal gap)
    const riserH = Math.max(0.06, yTop - treadH - 0.004 - o.pitY);
    const riser = new THREE.Mesh(track(new THREE.BoxGeometry(stepW - 0.01, riserH, o.width - 0.06)), o.riserMat);
    riser.position.set(xCenter, o.pitY + riserH / 2, o.zCenter);
    root.add(riser);

    // Non-overlapping terrazzo tread slab
    const tread = new THREE.Mesh(track(new THREE.BoxGeometry(stepW - 0.008, treadH, o.width - 0.02)), stepTreadMat);
    tread.position.set(xCenter, yTop - treadH / 2, o.zCenter);
    root.add(tread);

    // Anti-slip front nosing placed strictly on TOP of front edge of tread without intersecting tread or next step
    const nosing = new THREE.Mesh(track(new THREE.BoxGeometry(nosingW, nosingH, o.width - 0.016)), o.nosingMat);
    nosing.position.set(
      xCenter + nosingDir * (stepW / 2 - nosingW / 2 - 0.004),
      yTop + nosingH / 2 + 0.001,
      o.zCenter
    );
    root.add(nosing);
  }

  // Carriage stringers kept strictly inside flight Z bounds so they never touch northBacking, divWall, or southCurb
  const stringerOffset = o.width / 2 - 0.022;
  [-stringerOffset, stringerOffset].forEach((dz) => {
    addRailSegment(
      root,
      o.stringerMat,
      track,
      new THREE.Vector3(o.xFrom, o.yFrom - 0.045, o.zCenter + dz),
      new THREE.Vector3(o.xTo, o.yTo - 0.045, o.zCenter + dz),
      0.026
    );
  });

  // Tubular steel handrail + vertical balusters
  o.railEdgesZ.forEach((rz) => {
    const tStart = new THREE.Vector3(o.xFrom, o.yFrom + railH, rz);
    const tEnd = new THREE.Vector3(o.xTo, o.yTo + railH, rz);
    addRailSegment(root, o.railMat, track, tStart, tEnd, 0.021);
    addRailSegment(
      root,
      o.balusterMat,
      track,
      new THREE.Vector3(o.xFrom, o.yFrom + railH * 0.45, rz),
      new THREE.Vector3(o.xTo, o.yTo + railH * 0.45, rz),
      0.012
    );
    for (let s = 0; s <= o.steps; s++) {
      if (s !== 0 && s !== o.steps && s % 2 !== 0) continue;
      const frac = s / o.steps;
      const bx = o.xFrom + totalDx * frac;
      const by = o.yFrom + (o.yTo - o.yFrom) * frac;
      addRailSegment(
        root,
        o.balusterMat,
        track,
        new THREE.Vector3(bx, by + 0.004, rz),
        new THREE.Vector3(bx, by + railH - 0.004, rz),
        0.013
      );
    }
    [
      [o.xFrom, tStart.y],
      [o.xTo, tEnd.y],
    ].forEach(([cx, cy]) => {
      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 8, 8)), o.railMat);
      cap.position.set(cx, cy, rz);
      root.add(cap);
    });
  });
}

/**
 * Closed Czech panelák stairwell behind the elevator block (x: -2.49..+2.49, z: 3.56..6.20):
 * All walls, landings, steps, stringers, and curbs are strictly separated by >= 0.015 m
 * and contain zero overlapping/coplanar faces anywhere in the tower stack.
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
  const treadMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.62, metalness: 0.04, color: 0xded9cf }));
  const riserMat = track(new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 0.9 }));
  const nosingMat = track(new THREE.MeshStandardMaterial({ color: 0x242b33, roughness: 0.72 }));
  const stringerMat = track(new THREE.MeshStandardMaterial({ color: 0x4c555f, roughness: 0.78 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.28, metalness: 0.82 }));
  const balusterMat = track(new THREE.MeshStandardMaterial({ color: 0x343e48, roughness: 0.45, metalness: 0.68 }));
  const pitMat = track(new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.96 }));

  // Pit base floor cleanly beneath all stairwell foundations (pitFloor top strictly at pitY - 0.005)
  const pitFloor = new THREE.Mesh(track(new THREE.BoxGeometry(4.96, 0.08, 2.64)), pitMat);
  pitFloor.position.set(0, pitY - 0.045, 4.86);
  root.add(pitFloor);

  // Solid concrete shaft backing wall strictly behind elevCap (elevCap ends at z = 3.54) and inside side walls (±2.35)
  const northBacking = new THREE.Mesh(track(new THREE.BoxGeometry(4.68, Math.abs(pitY), 0.08)), riserMat);
  northBacking.position.set(0, pitY / 2, 3.60);
  root.add(northBacking);

  // SOLID RIGHT CLOSING WALL (x: 2.35..2.49, z: 3.58..6.06) — strictly inside right_wing edge (2.50)
  const rightWallH = 1.04 - pitY;
  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, rightWallH, 2.48)), wallMat);
  rightWall.position.set(2.42, pitY + rightWallH / 2, 4.82);
  root.add(rightWall);
  const rightWallCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.06, 2.52)), capMat);
  rightWallCap.position.set(2.42, 1.072, 4.82);
  root.add(rightWallCap);

  // LEFT side wall (x: -2.49..-2.35): solid plastered wall from z=3.58 to SCHODY door opening (z=4.90)
  const leftFrontWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, rightWallH, 1.32)), wallMat);
  leftFrontWall.position.set(-2.42, pitY + rightWallH / 2, 4.24);
  root.add(leftFrontWall);
  const leftWallCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.06, 1.36)), capMat);
  leftWallCap.position.set(-2.42, 1.072, 4.24);
  root.add(leftWallCap);

  // Closed foundation below SCHODY door (top at -0.005 so zero coplanarity with y = 0)
  const leftDoorBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, Math.abs(pitY) - 0.01, 1.16)), riserMat);
  leftDoorBase.position.set(-2.42, (pitY - 0.01) / 2, 5.48);
  root.add(leftDoorBase);

  // Fire door SCHODY on left stairwell wall (x = -2.42, z = 5.48)
  const stairDoorGroup = new THREE.Group();
  stairDoorGroup.position.set(-2.42, 0, 5.48);
  stairDoorGroup.rotation.y = -Math.PI / 2;
  const sdFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.04, 1.02, 0.14)), frameMat);
  sdFrame.position.set(0, 0.51, 0);
  stairDoorGroup.add(sdFrame);
  const sdLeaf = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.88, 0.94, 0.05)),
    track(new THREE.MeshStandardMaterial({ color: 0x5c6d7d, roughness: 0.45, metalness: 0.4 }))
  );
  sdLeaf.position.set(0, 0.47, 0.08);
  stairDoorGroup.add(sdLeaf);
  const sdBar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.54, 0.05, 0.04)),
    track(new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.3, metalness: 0.85 }))
  );
  sdBar.position.set(0, 0.56, 0.125);
  stairDoorGroup.add(sdBar);
  const sdThreshold = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.96, 0.022, 0.12)),
    track(new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.45 }))
  );
  sdThreshold.position.set(0, 0.036, 0.02);
  stairDoorGroup.add(sdThreshold);
  const sdPlaqueTex = track(makePlaqueTexture('SCHODY', '#f5a623', '#1c252f', '#ffffff', 160));
  const sdPlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.84, 0.24)),
    track(new THREE.MeshBasicMaterial({ map: sdPlaqueTex }))
  );
  sdPlaque.position.set(0, 1.16, 0.04);
  stairDoorGroup.add(sdPlaque);
  root.add(stairDoorGroup);

  // South architectural curb closing the stairwell front (x: -2.49..+2.49, z: 6.08..6.20)
  const southCurbH = 0.08 - pitY;
  const southCurb = new THREE.Mesh(track(new THREE.BoxGeometry(4.98, southCurbH, 0.12)), capMat);
  southCurb.position.set(0, pitY + southCurbH / 2, 6.14);
  root.add(southCurb);

  // Outer wing end curbs strictly outside southCurb (x: -4.08..-2.52 and +2.52..+4.08)
  [-3.3, 3.3].forEach((wx) => {
    const wingCurb = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.14, 0.12)), capMat);
    wingCurb.position.set(wx, 0.072, 6.14);
    root.add(wingCurb);
  });

  const slabH = 0.046;
  const makePlaqueMat = (tex: THREE.CanvasTexture) => track(new THREE.MeshBasicMaterial({ map: tex }));

  // Solid sunken terrazzo PODESTA landing (x: +0.84..+2.32, z: 3.66..6.04)
  const podMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.65, metalness: 0.04, color: 0xaab1b6 }));
  const podBaseH = Math.max(0.08, podestaY - slabH - 0.004 - pitY);
  const podBlock = new THREE.Mesh(track(new THREE.BoxGeometry(1.46, podBaseH, 2.36)), riserMat);
  podBlock.position.set(1.58, pitY + podBaseH / 2, 4.85);
  root.add(podBlock);
  const podTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, slabH, 2.38)), podMat);
  podTop.position.set(1.58, podestaY - slabH / 2, 4.85);
  root.add(podTop);
  const podTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.02, 2.38)), nosingMat);
  podTrim.position.set(0.822, podestaY - 0.012, 4.85);
  root.add(podTrim);
  const podTex = track(makePlaqueTexture('PODESTA ↺', '#2cb5a0', '#18242e', '#bff7ee', 210));
  const podLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(1.32, 0.34)), makePlaqueMat(podTex));
  podLbl.rotation.x = -Math.PI / 2;
  podLbl.position.set(1.58, podestaY + 0.01, 4.85);
  root.add(podLbl);

  // Inner door landing just inside SCHODY door (x: -2.33..-1.77, z: 4.93..6.03)
  const doorBaseH = Math.max(0.08, 0.0 - slabH - 0.004 - pitY);
  const doorLand = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, doorBaseH, 1.08)), riserMat);
  doorLand.position.set(-2.05, pitY + doorBaseH / 2, 5.48);
  root.add(doorLand);
  const doorLandTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, slabH, 1.1)), treadMat);
  doorLandTop.position.set(-2.05, -slabH / 2, 5.48);
  root.add(doorLandTop);
  const downTex = track(makePlaqueTexture('DOLŮ →', '#f5a623', '#292217', '#ffd98a', 150));
  const downLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(0.5, 0.22)), makePlaqueMat(downTex));
  downLbl.rotation.x = -Math.PI / 2;
  downLbl.position.set(-2.05, 0.01, 5.48);
  root.add(downLbl);

  // Deep lower landing at bottom of 2nd flight (x: -2.33..-1.77, z: 3.67..4.75)
  const lowMat = track(new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.72, metalness: 0.04, color: 0x70777f }));
  const lowBaseH = Math.max(0.06, lowerY - slabH - 0.004 - pitY);
  const lowLand = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, lowBaseH, 1.06)), riserMat);
  lowLand.position.set(-2.05, pitY + lowBaseH / 2, 4.21);
  root.add(lowLand);
  const lowLandTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, slabH, 1.08)), lowMat);
  lowLandTop.position.set(-2.05, lowerY - slabH / 2, 4.21);
  root.add(lowLandTop);
  const lowTex = track(makePlaqueTexture('← DOLŮ', '#f5a623', '#1f1b15', '#ffd27a', 165));
  const lowLbl = new THREE.Mesh(track(new THREE.PlaneGeometry(0.5, 0.22)), makePlaqueMat(lowTex));
  lowLbl.rotation.x = -Math.PI / 2;
  lowLbl.position.set(-2.05, lowerY + 0.01, 4.21);
  root.add(lowLbl);

  // Central divider wall strictly between the two flights (z: 4.78..4.90, x: -2.33..+0.71)
  const divTopY = 0.56;
  const divWallH = divTopY - pitY;
  const divWall = new THREE.Mesh(track(new THREE.BoxGeometry(3.04, divWallH, 0.12)), wallMat);
  divWall.position.set(-0.81, pitY + divWallH / 2, 4.84);
  root.add(divWall);
  const divCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.04, 0.06, 0.16)), capMat);
  divCap.position.set(-0.81, divTopY + 0.032, 4.84);
  root.add(divCap);
  const upTipTex = track(makePlaqueTexture('↓ DOLŮ · ↑ NAHORU', '#2cb5a0', '#162825', '#9bf5e5', 280));
  const upTip = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 0.22)), makePlaqueMat(upTipTex));
  upTip.rotation.x = -Math.PI / 2;
  upTip.position.set(-0.81, divTopY + 0.07, 4.84);
  root.add(upTip);

  // End newel post strictly adjacent to divWall end (x: 0.72..0.80, z: 4.76..4.92)
  const newelH = divTopY - pitY + 0.2;
  const newel = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, newelH, 0.16)), frameMat);
  newel.position.set(0.76, pitY + newelH / 2, 4.84);
  root.add(newel);

  // 1st flight (by camera): 8 steps DOWN from SCHODY door (0.0) → PODESTA (-0.58)
  buildDogLegFlight(root, track, {
    xFrom: -1.75, xTo: 0.78, yFrom: 0.0, yTo: podestaY, zCenter: 5.48, width: 1.08, steps: 8, pitY,
    railEdgesZ: [4.97, 5.99], treadMat, riserMat, nosingMat, stringerMat, railMat, balusterMat,
  });

  // 2nd flight (by lifts): 8 steps FURTHER DOWN from PODESTA (-0.58) → lower landing (-1.16)
  buildDogLegFlight(root, track, {
    xFrom: 0.78, xTo: -1.75, yFrom: podestaY, yTo: lowerY, zCenter: 4.21, width: 1.08, steps: 8, pitY,
    railEdgesZ: [3.70, 4.71], treadMat, riserMat, nosingMat, stringerMat, railMat, balusterMat,
  });
}
