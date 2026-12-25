import * as THREE from 'three';
import type { CharacterId } from '../game/types';
import { addShadowDisc } from './props';

export { buildKachnaModel, buildListerkaModel, buildKacakyModel, buildPvcRoll, buildCaravanGroup } from './props';

function mat(color: number, roughness = 0.65, metalness = 0.08, emissive = 0, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

interface HumanoidOpts {
  shirtColor: number;
  pantsColor: number;
  skinColor?: number;
  hairStyle: 'dreads' | 'bald' | 'short';
  dreadColor?: number;
  headbandColor?: number;
}

function buildHumanoid(shadowTex: THREE.Texture, opts: HumanoidOpts): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.42);

  const bootMat = mat(0x2a2119, 0.86, 0.04);
  const pantsMat = mat(opts.pantsColor, 0.76, 0.04);
  const shirtMat = mat(opts.shirtColor, 0.58, 0.06);
  const skinMat = mat(opts.skinColor ?? 0xd8a883, 0.68, 0.03);

  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.72, 0);
  g.add(hipsPivot);

  const kneeMat = mat(0x1f262e, 0.85, 0.08);
  const beltMat = mat(0x3a281a, 0.72, 0.12);
  const buckleMat = mat(0xd8b154, 0.25, 0.85);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.12, 0, 0);
  const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 10), pantsMat);
  lLeg.position.y = -0.31;
  lLeg.castShadow = true;
  leftLegPivot.add(lLeg);
  const lKnee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.08), kneeMat);
  lKnee.position.set(0, -0.34, -0.06);
  leftLegPivot.add(lKnee);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), bootMat);
  lBoot.position.set(0, -0.67, -0.04);
  lBoot.castShadow = true;
  leftLegPivot.add(lBoot);
  hipsPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.12, 0, 0);
  const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 10), pantsMat);
  rLeg.position.y = -0.31;
  rLeg.castShadow = true;
  rightLegPivot.add(rLeg);
  const rKnee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.08), kneeMat);
  rKnee.position.set(0, -0.34, -0.06);
  rightLegPivot.add(rKnee);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), bootMat);
  rBoot.position.set(0, -0.67, -0.04);
  rBoot.castShadow = true;
  rightLegPivot.add(rBoot);
  hipsPivot.add(rightLegPivot);

  const upperBodyPivot = new THREE.Group();
  hipsPivot.add(upperBodyPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.set(0, 0.28, 0);
  torso.castShadow = true;
  upperBodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.075, 0.265), beltMat);
  belt.position.set(0, 0.03, 0);
  upperBodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.065, 0.03), buckleMat);
  buckle.position.set(0, 0.03, -0.14);
  upperBodyPivot.add(buckle);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.26), mat(0xeff4f8, 0.3, 0.25));
  stripe.position.set(0, 0.22, 0);
  upperBodyPivot.add(stripe);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.28, 0.46, 0);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.46, 8), shirtMat);
  lArm.position.y = -0.22;
  lArm.castShadow = true;
  leftArmPivot.add(lArm);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  lHand.position.y = -0.45;
  leftArmPivot.add(lHand);
  upperBodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.28, 0.46, 0);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.46, 8), shirtMat);
  rArm.position.y = -0.22;
  rArm.castShadow = true;
  rightArmPivot.add(rArm);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  rHand.position.y = -0.45;
  rightArmPivot.add(rHand);
  upperBodyPivot.add(rightArmPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  head.position.set(0, 0.74, 0);
  head.castShadow = true;
  upperBodyPivot.add(head);

  const eyeMat = mat(0x1b1f24, 0.3, 0.1);
  [-0.065, 0.065].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
    eye.position.set(ex, 0.76, -0.16);
    upperBodyPivot.add(eye);
  });

  if (opts.hairStyle === 'dreads') {
    const dreadMat = mat(opts.dreadColor ?? 0x5c3a21, 0.88, 0.03);
    for (let i = 0; i < 11; i++) {
      const angle = -Math.PI * 0.4 + (i / 10) * Math.PI * 1.8;
      const dread = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.025, 0.36 + (i % 2) * 0.09, 6),
        dreadMat
      );
      dread.position.set(Math.sin(angle) * 0.16, 0.7 - (i % 3) * 0.035, Math.cos(angle) * 0.145);
      dread.rotation.z = Math.sin(angle) * 0.24;
      dread.rotation.x = Math.cos(angle) * 0.16;
      dread.castShadow = true;
      upperBodyPivot.add(dread);
    }
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      dreadMat
    );
    crown.position.set(0, 0.76, 0.01);
    upperBodyPivot.add(crown);
    if (opts.headbandColor) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.026, 8, 18), mat(opts.headbandColor, 0.55, 0.06));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.82, 0);
      upperBodyPivot.add(band);
    }
  } else if (opts.hairStyle === 'short') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat(opts.dreadColor ?? 0x3b2a1c, 0.85, 0.04)
    );
    hair.position.set(0, 0.76, 0.01);
    upperBodyPivot.add(hair);
  } else {
    const sheen = new THREE.Mesh(
      new THREE.SphereGeometry(0.181, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      mat(opts.skinColor ?? 0xd8a883, 0.42, 0.05)
    );
    sheen.position.set(0, 0.745, 0);
    upperBodyPivot.add(sheen);
  }

  g.userData = { hipsPivot, upperBodyPivot, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot };
  return g;
}

/** Pipap — blond dredy a oranžové pracovní oblečení */
export function buildPipapModel(shadowTex: THREE.Texture, shirtColor = 0xf06d18): THREE.Group {
  return buildHumanoid(shadowTex, {
    shirtColor,
    pantsColor: 0xd95d12,
    hairStyle: 'dreads',
    dreadColor: 0xe6c15f,
    headbandColor: 0x2cb5a0,
  });
}

/** Pepa — hnědé dredy */
export function buildPepaModel(shadowTex: THREE.Texture): THREE.Group {
  return buildHumanoid(shadowTex, {
    shirtColor: 0x5ea856,
    pantsColor: 0x2d3b46,
    hairStyle: 'dreads',
    dreadColor: 0x5c3a21,
  });
}

function attachCrewPropAndHalo(g: THREE.Group, prop: 'tape' | 'bucket' | 'trowel'): THREE.Group {
  const { rightArmPivot } = g.userData as { rightArmPivot?: THREE.Group };
  if (rightArmPivot) {
    if (prop === 'tape') {
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.06), mat(0xf5a623, 0.35, 0.2));
      tape.position.set(0, -0.44, -0.05);
      rightArmPivot.add(tape);
    } else if (prop === 'bucket') {
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 10), mat(0xf4f6f8, 0.42, 0.1));
      bucket.position.set(0, -0.52, -0.04);
      rightArmPivot.add(bucket);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.035, 10), mat(0x2cb5a0, 0.4, 0.15));
      lid.position.set(0, -0.41, -0.04);
      rightArmPivot.add(lid);
    } else {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.12), mat(0xd8c3a5, 0.65, 0.08));
      board.position.set(0, -0.45, -0.07);
      rightArmPivot.add(board);
    }
  }
  const stressHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.025, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xf6d860, transparent: true, opacity: 0.45 })
  );
  stressHalo.rotation.x = Math.PI / 2;
  stressHalo.position.set(0, 1.88, 0);
  stressHalo.visible = false;
  g.add(stressHalo);
  g.userData.stressHalo = stressHalo;
  return g;
}

/** Perry — krátké tmavé vlasy, tyrkysové oblečení, drží svinovací metr */
export function buildPerryModel(shadowTex: THREE.Texture): THREE.Group {
  return attachCrewPropAndHalo(buildHumanoid(shadowTex, {
    shirtColor: 0x2cb5a0, pantsColor: 0x2b3a4a, hairStyle: 'short', dreadColor: 0x2a1f16, skinColor: 0xd9ac88,
  }), 'tape');
}

/** Jiřík — krátké tmavé vlasy, modré pracovní oblečení, nosí kyblík lepidla */
export function buildJirikModel(shadowTex: THREE.Texture): THREE.Group {
  return attachCrewPropAndHalo(buildHumanoid(shadowTex, {
    shirtColor: 0x3b82d6, pantsColor: 0x283546, hairStyle: 'short', dreadColor: 0x2e2118, skinColor: 0xdab08c,
  }), 'bucket');
}

/** Juve — krátké tmavé vlasy, fialové oblečení, drží hladítko */
export function buildJuveModel(shadowTex: THREE.Texture): THREE.Group {
  return attachCrewPropAndHalo(buildHumanoid(shadowTex, {
    shirtColor: 0x9c62cc, pantsColor: 0x2a333f, hairStyle: 'short', dreadColor: 0x231a14, skinColor: 0xd39f7b,
  }), 'trowel');
}

export function buildCrewModel(id: CharacterId, shadowTex: THREE.Texture): THREE.Group {
  if (id === 'pepa') return buildPepaModel(shadowTex);
  if (id === 'perry') return buildPerryModel(shadowTex);
  if (id === 'jirik') return buildJirikModel(shadowTex);
  if (id === 'juve') return buildJuveModel(shadowTex);
  return buildPipapModel(shadowTex);
}

/** Animates limbs smoothly when walking, returns to neutral when standing. */
export function animateCharacterWalk(group: THREE.Group, phase: number, speedNorm: number): void {
  const { hipsPivot, upperBodyPivot, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot } = group.userData as {
    hipsPivot?: THREE.Group;
    upperBodyPivot?: THREE.Group;
    leftLegPivot?: THREE.Group;
    rightLegPivot?: THREE.Group;
    leftArmPivot?: THREE.Group;
    rightArmPivot?: THREE.Group;
  };
  const swing = Math.sin(phase) * 0.52 * speedNorm;
  if (hipsPivot) hipsPivot.position.y = 0.72;
  if (upperBodyPivot) upperBodyPivot.rotation.x = -0.06 * speedNorm;
  if (leftLegPivot) leftLegPivot.rotation.x = swing;
  if (rightLegPivot) rightLegPivot.rotation.x = -swing;
  if (leftArmPivot) {
    leftArmPivot.rotation.x = -swing * 0.7;
    leftArmPivot.rotation.z = 0;
  }
  if (rightArmPivot) {
    rightArmPivot.rotation.x = swing * 0.7;
    rightArmPivot.rotation.z = 0;
  }
}

/** Kneeling / crouching welding posture so Pipap bends low beside the PVC seam with the Listerka. */
export function animateCharacterWeld(group: THREE.Group, elapsed: number, walkPhase: number, speedNorm: number): void {
  const { hipsPivot, upperBodyPivot, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot } = group.userData as {
    hipsPivot?: THREE.Group;
    upperBodyPivot?: THREE.Group;
    leftLegPivot?: THREE.Group;
    rightLegPivot?: THREE.Group;
    leftArmPivot?: THREE.Group;
    rightArmPivot?: THREE.Group;
  };
  const bob = Math.sin(elapsed * 2.0) * 0.015;
  const stride = Math.sin(walkPhase) * 0.16 * speedNorm;
  if (hipsPivot) hipsPivot.position.y = 0.44 + bob;
  if (upperBodyPivot) upperBodyPivot.rotation.x = -0.78;
  if (leftLegPivot) leftLegPivot.rotation.x = 0.92 + stride;
  if (rightLegPivot) rightLegPivot.rotation.x = -0.82 - stride;
  if (leftArmPivot) {
    leftArmPivot.rotation.x = 0.85;
    leftArmPivot.rotation.z = 0.18;
  }
  if (rightArmPivot) {
    rightArmPivot.rotation.x = 1.05 + Math.sin(elapsed * 2.4) * 0.05;
    rightArmPivot.rotation.z = -0.14;
  }
}

/** Pan Pokorný — malý, tlustý, černovlasý, s mobilem */
export function buildPokornyModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, shadowTex, 0.48);

  const suitMat = mat(0x23272e, 0.74, 0.08);
  const skinMat = mat(0xdca992, 0.7, 0.02);
  const hairMat = mat(0x0f1014, 0.85, 0.04);

  [-0.14, 0.14].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.36, 10), suitMat);
    leg.position.set(x, 0.18, 0);
    leg.castShadow = true;
    g.add(leg);
  });

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), suitMat);
  belly.scale.set(1.14, 0.92, 1.05);
  belly.position.set(0, 0.62, 0);
  belly.castShadow = true;
  g.add(belly);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.03), mat(0xc93b32, 0.45, 0.1));
  tie.position.set(0, 0.66, 0.34);
  g.add(tie);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat);
  head.position.set(0, 1.04, 0);
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.208, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 1.06, -0.01);
  g.add(hair);

  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.02), mat(0x3a4a5a, 0.2, 0.8, 0x56a3ff, 0.45));
  phone.position.set(0.36, 0.96, 0.14);
  phone.rotation.z = -0.3;
  g.add(phone);

  return g;
}
