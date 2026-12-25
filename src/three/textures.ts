import * as THREE from 'three';
import type { FloorMaterial } from '../game/types';

export interface TexturePack {
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  pvcGrey: THREE.CanvasTexture;
  pvcWarm: THREE.CanvasTexture;
  pvcSlate: THREE.CanvasTexture;
  pvcRoughness: THREE.CanvasTexture;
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
  return [c, c.getContext('2d')!];
}

function configureTex(canvas: HTMLCanvasElement, anisotropy: number, isColor: boolean, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = anisotropy;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawSpeckles(ctx: CanvasRenderingContext2D, size: number, base: string, colors: string[], count: number, seedInit = 1337): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.22 + rand() * 0.48;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 3.4, 1 + rand() * 2.6);
  }
  ctx.globalAlpha = 1;
}

/** Rich terrazzo-style commercial PVC vinyl with subtle satin flecks and directional sheen. */
function drawCommercialPvc(ctx: CanvasRenderingContext2D, size: number, base: string, flecks: string[], sheenTint: string): void {
  drawSpeckles(ctx, size, base, flecks, 3200, 4242);
  // Subtle woven/brushed micro-grain
  ctx.strokeStyle = sheenTint;
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 8) {
    ctx.globalAlpha = y % 16 === 0 ? 0.08 : 0.04;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(size, y + 0.5);
    ctx.stroke();
  }
  // Distinct decorative vinyl chips (terrazzo flecks) so laid PVC stands out clearly from bare concrete
  let s = 9001;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = flecks[i % flecks.length];
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(r() * size, r() * size, 1.8 + r() * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function createTexturePack(maxAnisotropy: number): TexturePack {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => { all.push(t); return t; };

  // Rough bare concrete subfloor (clearly matte & dusty grey before PVC is laid)
  const [concC, concCtx] = makeCanvas(256);
  drawSpeckles(concCtx, 256, '#757a80', ['#63686e', '#868b91', '#5a5f65', '#92979e'], 1800, 101);
  concCtx.strokeStyle = 'rgba(55,60,66,0.22)';
  concCtx.lineWidth = 2;
  concCtx.beginPath();
  concCtx.moveTo(24, 18); concCtx.lineTo(96, 62); concCtx.lineTo(148, 54);
  concCtx.stroke();
  const concrete = track(configureTex(concC, maxAnisotropy, true, 3, 2));

  // Fine bump map & satin PVC roughness map
  const [bumpC, bumpCtx] = makeCanvas(256);
  drawSpeckles(bumpCtx, 256, '#808080', ['#666666', '#9a9a9a', '#555555', '#b0b0b0'], 1600);
  const concreteBump = track(configureTex(bumpC, maxAnisotropy, false, 3, 2));
  const bumpFine = track(configureTex(bumpC, maxAnisotropy, false, 4, 4));

  const [roughC, roughCtx] = makeCanvas(256);
  drawSpeckles(roughCtx, 256, '#484848', ['#323232', '#646464', '#2a2a2a', '#747474'], 2200, 777);
  const pvcRoughness = track(configureTex(roughC, maxAnisotropy, false, 3, 3));

  // Main tower PVC — stylish cool-sage / teal-slate commercial terrazzo so laid floor clearly pops over bare concrete
  const [pvcGC, pvcGCtx] = makeCanvas(256);
  drawCommercialPvc(pvcGCtx, 256, '#5c7c88', ['#44606b', '#7f9fa9', '#d2dfe2', '#e0b977', '#384e57'], 'rgba(255,255,255,0.6)');
  const pvcGrey = track(configureTex(pvcGC, maxAnisotropy, true, 3, 2));

  // Warm sand / amber terrazzo PVC
  const [pvcWC, pvcWCtx] = makeCanvas(256);
  drawCommercialPvc(pvcWCtx, 256, '#c8a97e', ['#a98a5f', '#e5d1b2', '#f4ebe0', '#6d5841', '#d88c52'], 'rgba(255,248,230,0.6)');
  const pvcWarm = track(configureTex(pvcWC, maxAnisotropy, true, 3, 2));

  // Slate navy terrazzo PVC (boss finale)
  const [pvcSC, pvcSCtx] = makeCanvas(256);
  drawCommercialPvc(pvcSCtx, 256, '#394b5c', ['#283642', '#526a80', '#96adc0', '#d8a656', '#1e2933'], 'rgba(210,230,255,0.4)');
  const pvcSlate = track(configureTex(pvcSC, maxAnisotropy, true, 3, 2));

  // Oak wood planks
  const [woodC, woodCtx] = makeCanvas(256);
  woodCtx.fillStyle = '#9d744a';
  woodCtx.fillRect(0, 0, 256, 256);
  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const shade = row % 3 === 0 ? 12 : row % 2 === 0 ? -9 : 2;
    woodCtx.fillStyle = `rgb(${168 + shade}, ${120 + Math.round(shade * 0.8)}, ${72 + Math.round(shade * 0.6)})`;
    woodCtx.fillRect(0, row * plankH, 256, plankH - 1);
    woodCtx.strokeStyle = 'rgba(72,44,20,0.25)';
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
      const alt = (r + col) % 2 === 0 ? 8 : -7;
      tileCtx.fillStyle = `rgb(${202 + alt}, ${198 + alt}, ${190 + alt})`;
      tileCtx.fillRect(col * 64 + 3, r * 64 + 3, 58, 58);
      tileCtx.fillStyle = 'rgba(255,255,255,0.12)';
      tileCtx.fillRect(col * 64 + 5, r * 64 + 5, 54, 16);
    }
  }
  const tileStone = track(configureTex(tileC, maxAnisotropy, true, 3, 2));

  // Warm panelák wall plaster with washable lower dado band & crisp trim stripe
  const [wallC, wallCtx] = makeCanvas(256);
  drawSpeckles(wallCtx, 256, '#e7e1d6', ['#d8d1c4', '#f1ece2', '#cec6b8'], 1100, 314);
  wallCtx.fillStyle = '#b4c0c7';
  wallCtx.fillRect(0, 164, 256, 92);
  wallCtx.fillStyle = 'rgba(255,255,255,0.45)';
  wallCtx.fillRect(0, 160, 256, 5);
  wallCtx.fillStyle = '#5a6b77';
  wallCtx.fillRect(0, 165, 256, 3);
  const wallPlaster = track(configureTex(wallC, maxAnisotropy, true, 2, 1));

  // Brushed stainless elevator doors
  const [elevC, elevCtx] = makeCanvas(256);
  const grad = elevCtx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#8d97a1');
  grad.addColorStop(0.35, '#cfd8e1');
  grad.addColorStop(0.55, '#a8b4bf');
  grad.addColorStop(0.8, '#cbd4de');
  grad.addColorStop(1, '#7c8792');
  elevCtx.fillStyle = grad;
  elevCtx.fillRect(0, 0, 256, 256);
  elevCtx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 64; i++) {
    elevCtx.beginPath(); elevCtx.moveTo(0, i * 4); elevCtx.lineTo(256, i * 4); elevCtx.stroke();
  }
  elevCtx.fillStyle = '#1f252c';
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
    concrete, concreteBump, pvcGrey, pvcWarm, pvcSlate, pvcRoughness,
    woodOak, tileStone, wallPlaster, elevatorMetal, grass, bumpFine, shadowDisc,
    disposeAll: () => all.forEach((t) => t.dispose()),
  };
}

export function getFloorTexture(pack: TexturePack, mat: FloorMaterial): THREE.CanvasTexture {
  switch (mat) {
    case 'wood_oak': return pack.woodOak;
    case 'tile_stone': return pack.tileStone;
    case 'pvc_warm': return pack.pvcWarm;
    case 'pvc_slate': return pack.pvcSlate;
    default: return pack.pvcGrey;
  }
}
