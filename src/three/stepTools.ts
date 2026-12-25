import * as THREE from 'three';
import type { StepId } from '../game/types';
import { addShadowDisc, buildKachnaModel, buildListerkaModel } from './props';

export type StepToolKey = 'kachna' | 'vacuum' | 'primer' | 'knife' | 'glue' | 'listerka' | 'skirting';

export function stepToToolKey(step: StepId): StepToolKey {
  switch (step) {
    case 'grind':
      return 'kachna';
    case 'vacuum':
      return 'vacuum';
    case 'primer':
      return 'primer';
    case 'layout':
      return 'knife';
    case 'glue1':
    case 'glue2':
      return 'glue';
    case 'weld':
      return 'listerka';
    case 'skirting':
      return 'skirting';
  }
}

function mat(color: number, roughness = 0.55, metalness = 0.12, emissive = 0, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

/** Průmyslový vysavač — žlutý válec na kolečkách, hadice, trubice a široká hubice */
export function buildVacuumModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.52);

  // Canister body (bright yellow industrial vac — instantly distinguishable from Kachna!)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.52, 18), mat(0xf2c229, 0.36, 0.12));
  body.position.set(0, 0.33, -0.14);
  body.castShadow = true;
  g.add(body);

  // Dark lid & top carry handle
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 18), mat(0x20272f, 0.5, 0.2));
  lid.position.set(0, 0.61, -0.14);
  g.add(lid);
  const topHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), mat(0x161b20, 0.7, 0.1));
  topHandle.position.set(0, 0.7, -0.14);
  g.add(topHandle);

  // Caster base & side wheels
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.08, 16), mat(0x222830, 0.8, 0.1));
  base.position.set(0, 0.07, -0.14);
  g.add(base);
  [-0.26, 0.26].forEach((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), mat(0x16191d, 0.9, 0.05));
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.08, -0.16);
    g.add(w);
  });

  // Flexible hose connecting front of canister to steel wand
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.52, 8), mat(0x262d35, 0.88, 0.05));
  hose.position.set(0.11, 0.42, 0.15);
  hose.rotation.x = 0.65;
  hose.rotation.z = -0.25;
  g.add(hose);

  // Chrome wand sloping down to wide suction nozzle
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 10), mat(0xd5dde5, 0.22, 0.9));
  wand.position.set(0.02, 0.52, 0.3);
  wand.rotation.x = -0.45;
  g.add(wand);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10), mat(0x1d232a, 0.75, 0.1));
  grip.position.set(0.02, 0.88, 0.12);
  grip.rotation.x = -0.45;
  g.add(grip);

  const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.16), mat(0x1e252c, 0.62, 0.2));
  nozzle.position.set(0.02, 0.045, 0.52);
  g.add(nozzle);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.04), mat(0x4ad5ff, 0.3, 0.1, 0x2cb5e0, 0.35));
  strip.position.set(0.02, 0.02, 0.6);
  g.add(strip);

  return g;
}

/** Váleček na penetraci + kbelík */
export function buildPrimerRollerModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.45);

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.32, 16), mat(0xf4f6f8, 0.45, 0.05));
  bucket.position.set(-0.18, 0.16, -0.05);
  bucket.castShadow = true;
  g.add(bucket);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 16), mat(0x52c4ff, 0.2, 0.05, 0x1b8ad6, 0.22));
  liquid.position.set(-0.18, 0.31, -0.05);
  g.add(liquid);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.08, 10), mat(0x2cb5a0, 0.4, 0.25));
  pole.position.set(0.12, 0.52, 0.16);
  pole.rotation.x = 0.52;
  g.add(pole);

  const rollerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.44, 14), mat(0x55d0ff, 0.85, 0.02));
  rollerHead.rotation.z = Math.PI / 2;
  rollerHead.position.set(0.12, 0.075, 0.46);
  g.add(rollerHead);

  return g;
}

/** Nůž na řezání PVC */
export function buildKnifeModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.38);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.46), mat(0xf5a623, 0.35, 0.15));
  handle.position.set(0, 0.42, 0.1);
  handle.rotation.x = -0.3;
  handle.castShadow = true;
  g.add(handle);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.32), mat(0xdde6ef, 0.18, 0.92));
  blade.position.set(0, 0.33, 0.42);
  blade.rotation.x = -0.2;
  g.add(blade);

  return g;
}

/** Kbelík lepidla + zubová stěrka */
export function buildGlueTrowelModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.46);

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.36, 16), mat(0xeaf2ee, 0.48, 0.05));
  bucket.position.set(-0.18, 0.18, -0.06);
  bucket.castShadow = true;
  g.add(bucket);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 16), mat(0x2cb5a0, 0.4, 0.15));
  rim.position.set(-0.18, 0.36, -0.06);
  g.add(rim);
  const glueTop = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.03, 16), mat(0xf2e3bc, 0.35, 0.02));
  glueTop.position.set(-0.18, 0.385, -0.06);
  g.add(glueTop);

  // Notched steel trowel on floor in front
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.22), mat(0xcfd8e2, 0.24, 0.88));
  plate.position.set(0.18, 0.06, 0.24);
  g.add(plate);
  const tHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), mat(0x8c5c32, 0.72, 0.05));
  tHandle.rotation.x = Math.PI / 2;
  tHandle.position.set(0.18, 0.14, 0.2);
  g.add(tHandle);

  return g;
}

/** Soklová lišta + odlamovací nůž + tuba lepidla */
export function buildSkirtingToolModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.48);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.06), mat(0x3f4a56, 0.42, 0.18));
  strip.position.set(0, 0.11, 0.24);
  strip.castShadow = true;
  g.add(strip);
  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.025, 0.07), mat(0xf5a623, 0.36, 0.22));
  accent.position.set(0, 0.185, 0.24);
  g.add(accent);

  // Glue cartridge / tube next to skirting strip
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 14), mat(0xf2f5f8, 0.35, 0.08));
  tube.position.set(-0.22, 0.22, -0.04);
  tube.rotation.z = 0.22;
  tube.castShadow = true;
  g.add(tube);
  const labelBand = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.16, 14), mat(0x2cb5a0, 0.4, 0.1));
  labelBand.position.set(-0.22, 0.21, -0.04);
  labelBand.rotation.z = 0.22;
  g.add(labelBand);
  const nozzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.032, 0.16, 10), mat(0xdde4ec, 0.3, 0.1));
  nozzleTip.position.set(-0.275, 0.46, -0.04);
  nozzleTip.rotation.z = 0.22;
  g.add(nozzleTip);

  // Yellow utility knife beside the glue cartridge
  const kHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.34), mat(0xf5a623, 0.32, 0.18));
  kHandle.position.set(0.24, 0.14, 0.02);
  kHandle.rotation.y = -0.35;
  kHandle.castShadow = true;
  g.add(kHandle);
  const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.07, 0.2), mat(0xdde6ef, 0.16, 0.92));
  kBlade.position.set(0.18, 0.14, 0.24);
  kBlade.rotation.y = -0.35;
  g.add(kBlade);

  return g;
}

export function buildAllStepTools(shadowTex: THREE.Texture): Record<StepToolKey, THREE.Group> {
  return {
    kachna: buildKachnaModel(shadowTex),
    vacuum: buildVacuumModel(shadowTex),
    primer: buildPrimerRollerModel(shadowTex),
    knife: buildKnifeModel(shadowTex),
    glue: buildGlueTrowelModel(shadowTex),
    listerka: buildListerkaModel(),
    skirting: buildSkirtingToolModel(shadowTex),
  };
}
