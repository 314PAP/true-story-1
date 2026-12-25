import * as THREE from 'three';
import type { FloorMaterial } from '../game/types';

export interface TexturePack {
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  pvcGrey: THREE.CanvasTexture;
  pvcWarm: THREE.CanvasTexture;
  pvcSlate: THREE.CanvasTexture;
  woodOak: THREE.CanvasTexture;
  tileStone: THREE.CanvasTexture;
  wallPlaster: THREE.CanvasTexture;
  elevatorMetal: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  bumpFine: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  disposeAll: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawSpeckles(ctx: CanvasRenderingContext2D, size: number, base: string, colors: string[], count: number): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.2;
    const h = 1 + rand() * 2.5;
    ctx.globalAlpha = 0.25 + rand() * 0.45;
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;
}

export function createTexturePack(maxAnisotropy: number): TexturePack {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // Concrete subfloor
  const [concC, concCtx] = makeCanvas(256);
  drawSpeckles(concCtx, 256, '#7a7e82', ['#686c70', '#8d9196', '#5e6165', '#9ba0a5'], 1400);
  const concrete = track(configureTex(concC, maxAnisotropy, true, 3, 2));

  // Fine bump map (linear)
  const [bumpC, bumpCtx] = makeCanvas(256);
  drawSpeckles(bumpCtx, 256, '#808080', ['#666666', '#9a9a9a', '#555555', '#b0b0b0'], 1600);
  const concreteBump = track(configureTex(bumpC, maxAnisotropy, false, 3, 2));
  const bumpFine = track(configureTex(bumpC, maxAnisotropy, false, 4, 4));

  // Grey speckled PVC (main tower)
  const [pvcGC, pvcGCtx] = makeCanvas(256);
  drawSpeckles(pvcGCtx, 256, '#989fa6', ['#7e868e', '#b4bcc3', '#666e76', '#d0d7dd'], 2200);
  const pvcGrey = track(configureTex(pvcGC, maxAnisotropy, true, 2, 2));

  // Warm beige PVC
  const [pvcWC, pvcWCtx] = makeCanvas(256);
  drawSpeckles(pvcWCtx, 256, '#c7b8a0', ['#b09f84', '#dbcdb4', '#8e7f68', '#e8dcc7'], 2000);
  const pvcWarm = track(configureTex(pvcWC, maxAnisotropy, true, 2, 2));

  // Slate dark PVC (boss finale)
  const [pvcSC, pvcSCtx] = makeCanvas(256);
  drawSpeckles(pvcSCtx, 256, '#535c66', ['#434b54', '#6b7580', '#384048', '#8994a0'], 2200);
  const pvcSlate = track(configureTex(pvcSC, maxAnisotropy, true, 2, 2));

  // Oak wood planks
  const [woodC, woodCtx] = makeCanvas(256);
  woodCtx.fillStyle = '#9d744a';
  woodCtx.fillRect(0, 0, 256, 256);
  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const shade = (row % 3 === 0 ? 10 : row % 2 === 0 ? -8 : 0);
    woodCtx.fillStyle = `rgb(${164 + shade}, ${118 + Math.round(shade * 0.8)}, ${72 + Math.round(shade * 0.6)})`;
    woodCtx.fillRect(0, row * plankH, 256, plankH - 1);
    woodCtx.strokeStyle = 'rgba(72,44,20,0.22)';
    woodCtx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      const gy = row * plankH + 4 + g * 4.5;
      woodCtx.beginPath();
      woodCtx.moveTo(0, gy);
      woodCtx.bezierCurveTo(85, gy + (g % 2 ? 2 : -2), 170, gy - (g % 2 ? 2 : -1), 256, gy);
      woodCtx.stroke();
    }
    const offset = (row % 2) * 128 + 30;
    woodCtx.fillStyle = '#4e331b';
    woodCtx.fillRect(offset % 256, row * plankH, 2, plankH);
    woodCtx.fillRect(0, row * plankH + plankH - 1.5, 256, 1.5);
  }
  const woodOak = track(configureTex(woodC, maxAnisotropy, true, 2, 2));

  // Stone ceramic tiles
  const [tileC, tileCtx] = makeCanvas(256);
  tileCtx.fillStyle = '#4c5259';
  tileCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const alt = (r + col) % 2 === 0 ? 6 : -6;
      tileCtx.fillStyle = `rgb(${198 + alt}, ${196 + alt}, ${190 + alt})`;
      tileCtx.fillRect(col * 64 + 3, r * 64 + 3, 58, 58);
      tileCtx.fillStyle = 'rgba(255,255,255,0.08)';
      tileCtx.fillRect(col * 64 + 5, r * 64 + 5, 54, 16);
    }
  }
  const tileStone = track(configureTex(tileC, maxAnisotropy, true, 3, 2));

  // Wall plaster
  const [wallC, wallCtx] = makeCanvas(256);
  drawSpeckles(wallCtx, 256, '#d9d5cc', ['#cbc6bc', '#e5e1d8', '#c3beb3'], 900);
  // subtle lower dado panelák band
  wallCtx.fillStyle = 'rgba(130, 146, 158, 0.28)';
  wallCtx.fillRect(0, 178, 256, 78);
  const wallPlaster = track(configureTex(wallC, maxAnisotropy, true, 2, 1));

  // Brushed stainless elevator doors
  const [elevC, elevCtx] = makeCanvas(256);
  const grad = elevCtx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#8d97a1');
  grad.addColorStop(0.5, '#bcc5ce');
  grad.addColorStop(1, '#848e98');
  elevCtx.fillStyle = grad;
  elevCtx.fillRect(0, 0, 256, 256);
  elevCtx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 64; i++) {
    elevCtx.beginPath();
    elevCtx.moveTo(0, i * 4);
    elevCtx.lineTo(256, i * 4);
    elevCtx.stroke();
  }
  elevCtx.fillStyle = '#252b31';
  elevCtx.fillRect(126, 0, 4, 256);
  const elevatorMetal = track(configureTex(elevC, maxAnisotropy, true, 1, 1));

  // Outdoor grass
  const [grassC, grassCtx] = makeCanvas(256);
  drawSpeckles(grassCtx, 256, '#4f7d3a', ['#3f692d', '#63944a', '#7aa657', '#355c25'], 2400);
  const grass = track(configureTex(grassC, maxAnisotropy, true, 10, 10));

  // Contact shadow disc
  const [shC, shCtx] = makeCanvas(128);
  const rad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rad.addColorStop(0, 'rgba(0,0,0,0.52)');
  rad.addColorStop(0.6, 'rgba(0,0,0,0.2)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = rad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = track(new THREE.CanvasTexture(shC));

  return {
    concrete,
    concreteBump,
    pvcGrey,
    pvcWarm,
    pvcSlate,
    woodOak,
    tileStone,
    wallPlaster,
    elevatorMetal,
    grass,
    bumpFine,
    shadowDisc,
    disposeAll: () => all.forEach((t) => t.dispose()),
  };
}

export function getFloorTexture(pack: TexturePack, mat: FloorMaterial): THREE.CanvasTexture {
  switch (mat) {
    case 'wood_oak':
      return pack.woodOak;
    case 'tile_stone':
      return pack.tileStone;
    case 'pvc_warm':
      return pack.pvcWarm;
    case 'pvc_slate':
      return pack.pvcSlate;
    default:
      return pack.pvcGrey;
  }
}
