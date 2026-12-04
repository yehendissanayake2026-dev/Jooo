import * as THREE from 'three';
import { MonsterKind, NpcRole } from '@/src/types/world';
import { WORLD_RADIUS, createStoneTexture, getRiverCenterX, groundHeightAt } from '@/src/three/terrain';

export interface CultivatorRig {
  group: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  swordPivot: THREE.Object3D;
  beadOrb?: THREE.Object3D;
  auraRing?: THREE.Mesh;
}

export function createCultivatorModel(options: {
  robeColor: number;
  accentColor: number;
  isPlayer?: boolean;
  role?: NpcRole;
}): CultivatorRig {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({
    color: options.robeColor,
    roughness: 0.78,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: options.accentColor,
    roughness: 0.4,
    metalness: 0.45,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9b89c,
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: options.role === 'sect_elder' || options.role === 'merchant' ? 0xcad0d8 : 0x151820,
    roughness: 0.85,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xb9cad4,
    roughness: 0.22,
    metalness: 0.88,
  });

  // Legs + boots (bottom pivot at y = 0)
  const legGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.75, 10);
  const leftLeg = new THREE.Mesh(legGeo, robeMat);
  leftLeg.position.set(-0.14, 0.375, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, robeMat);
  rightLeg.position.set(0.14, 0.375, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Flowing lower skirt / haori
  const skirtGeo = new THREE.CylinderGeometry(0.24, 0.38, 0.68, 12);
  const skirt = new THREE.Mesh(skirtGeo, robeMat);
  skirt.position.y = 0.66;
  skirt.castShadow = true;
  group.add(skirt);

  // Upper torso coat
  const torsoGeo = new THREE.CylinderGeometry(0.26, 0.23, 0.65, 12);
  const torso = new THREE.Mesh(torsoGeo, robeMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  group.add(torso);

  // Waist sash & jade/bronze buckle
  const sashGeo = new THREE.CylinderGeometry(0.255, 0.255, 0.12, 12);
  const sash = new THREE.Mesh(sashGeo, trimMat);
  sash.position.y = 0.96;
  group.add(sash);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.58, 10);
  const leftArm = new THREE.Mesh(armGeo, robeMat);
  leftArm.position.set(-0.34, 1.26, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, robeMat);
  rightArm.position.set(0.34, 1.26, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // Head + topknot + crown ornament
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
  head.position.y = 1.76;
  head.castShadow = true;
  group.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.position.y = 1.78;
  group.add(hairCap);

  const topknot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 10), hairMat);
  topknot.position.y = 2.02;
  group.add(topknot);

  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 16), trimMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 1.98;
  group.add(crownRing);

  // Flying sword mounted on back/hand pivot
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.36, 1.2, 0.12);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.15, 0.02), metalMat);
  blade.position.y = 0.62;
  swordPivot.add(blade);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), trimMat);
  guard.position.y = 0.08;
  swordPivot.add(guard);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), hairMat);
  hilt.position.y = -0.05;
  swordPivot.add(hilt);

  group.add(swordPivot);

  let beadOrb: THREE.Object3D | undefined;
  let auraRing: THREE.Mesh | undefined;
  if (options.isPlayer) {
    // Orbiting Heaven-Defying Bead
    const beadGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0x2eb88a,
      emissive: 0x1e8f6a,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.4,
    });
    beadOrb = new THREE.Mesh(beadGeo, beadMat);
    beadOrb.position.set(-0.55, 1.85, -0.2);
    group.add(beadOrb);

    const ringGeo = new THREE.RingGeometry(0.75, 0.88, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2eb88a,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    auraRing = new THREE.Mesh(ringGeo, ringMat);
    auraRing.position.y = 0.05;
    group.add(auraRing);
  }

  return {
    group,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    swordPivot,
    beadOrb,
    auraRing,
  };
}

export function createMonsterModel(kind: MonsterKind): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'shadow_wolf') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.85, metalness: 0.1 });
    const spineMat = new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.5, metalness: 0.35 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xd94848, emissive: 0xc93838, emissiveIntensity: 1.4 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 1.35), furMat);
    body.position.y = 0.72;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.55), furMat);
    head.position.set(0, 0.92, 0.82);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.32), spineMat);
    snout.position.set(0, 0.85, 1.15);
    group.add(snout);

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
    leftEye.position.set(-0.13, 0.98, 1.07);
    group.add(leftEye);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.13;
    group.add(rightEye);

    const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.55, 8);
    [
      [-0.24, 0.275, 0.45],
      [0.24, 0.275, 0.45],
      [-0.24, 0.275, -0.45],
      [0.24, 0.275, -0.45],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 8), spineMat);
    tail.rotation.x = -Math.PI / 3;
    tail.position.set(0, 0.85, -0.82);
    group.add(tail);
  } else if (kind === 'azure_boar') {
    const hideMat = new THREE.MeshStandardMaterial({ color: 0x263a47, roughness: 0.72, metalness: 0.2 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.35, metalness: 0.15 });
    const crestMat = new THREE.MeshStandardMaterial({ color: 0x2eb88a, emissive: 0x1d7d5c, emissiveIntensity: 0.6 });

    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), hideMat);
    body.scale.set(0.95, 0.82, 1.35);
    body.position.y = 0.92;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.68), hideMat);
    head.position.set(0, 0.9, 1.05);
    group.add(head);

    const tuskGeo = new THREE.ConeGeometry(0.08, 0.48, 8);
    const leftTusk = new THREE.Mesh(tuskGeo, tuskMat);
    leftTusk.rotation.set(Math.PI / 3, 0, -0.3);
    leftTusk.position.set(-0.32, 0.82, 1.42);
    group.add(leftTusk);
    const rightTusk = leftTusk.clone();
    rightTusk.position.x = 0.32;
    rightTusk.rotation.z = 0.3;
    group.add(rightTusk);

    for (let s = 0; s < 3; s++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 6), crestMat);
      spine.position.set(0, 1.55 - s * 0.08, 0.4 - s * 0.48);
      group.add(spine);
    }

    const legGeo = new THREE.CylinderGeometry(0.13, 0.11, 0.55, 8);
    [
      [-0.42, 0.275, 0.55],
      [0.42, 0.275, 0.55],
      [-0.42, 0.275, -0.55],
      [0.42, 0.275, -0.55],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, hideMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      group.add(leg);
    });
  } else {
    // Ancient Spirit Treant Guardian
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.92, metalness: 0.05 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x204d39, roughness: 0.8, metalness: 0.05 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x2eb88a, emissive: 0x2eb88a, emissiveIntensity: 1.2 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.85, 2.7, 9), barkMat);
    trunk.position.y = 1.35;
    trunk.castShadow = true;
    group.add(trunk);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
    core.position.set(0, 1.65, 0.55);
    group.add(core);

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), leafMat);
    crown.position.y = 3.1;
    crown.castShadow = true;
    group.add(crown);

    const branchGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.65, 7);
    const leftArm = new THREE.Mesh(branchGeo, barkMat);
    leftArm.rotation.z = 0.7;
    leftArm.position.set(-1.05, 1.9, 0.2);
    group.add(leftArm);

    const rightArm = new THREE.Mesh(branchGeo, barkMat);
    rightArm.rotation.z = -0.7;
    rightArm.position.set(1.05, 1.9, 0.2);
    group.add(rightArm);
  }

  return group;
}

export function createPagodaModel(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const stoneTex = createStoneTexture(maxAnisotropy);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x6f7782, roughness: 0.85, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x45261e, roughness: 0.72, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1d2936, roughness: 0.45, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.25, metalness: 0.82 });

  // Stone tiered foundation
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(15, 1.0, 15), stoneMat);
  base1.position.y = 0.5;
  base1.receiveShadow = true;
  base1.castShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.8, 12.5), stoneMat);
  base2.position.y = 1.4;
  base2.receiveShadow = true;
  group.add(base2);

  // Core Hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.2, 9.2), woodMat);
  hall.position.y = 3.9;
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  // 4 Crimson-timber Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.26, 0.3, 4.2, 10);
  [
    [-5.2, 3.9, 5.2],
    [5.2, 3.9, 5.2],
    [-5.2, 3.9, -5.2],
    [5.2, 3.9, -5.2],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, woodMat);
    p.position.set(px, py, pz);
    p.castShadow = true;
    group.add(p);
  });

  // Lower & Upper Pagoda Roofs
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(9.6, 2.5, 4), roofMat);
  roof1.rotation.y = Math.PI / 4;
  roof1.position.y = 7.1;
  roof1.castShadow = true;
  group.add(roof1);

  const upperRoom = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 6.2), woodMat);
  upperRoom.position.y = 8.4;
  upperRoom.castShadow = true;
  group.add(upperRoom);

  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(7.0, 2.8, 4), roofMat);
  roof2.rotation.y = Math.PI / 4;
  roof2.position.y = 11.1;
  roof2.castShadow = true;
  group.add(roof2);

  // Bronze Spire Finial
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 1.8, 10), goldMat);
  spire.position.y = 13.1;
  group.add(spire);

  return group;
}

export function createJadePillarModel(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x4d5663, roughness: 0.82, metalness: 0.1 });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x2eb88a,
    emissive: 0x16634a,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.3,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.6, 8), baseMat);
  plinth.position.y = 0.3;
  plinth.receiveShadow = true;
  group.add(plinth);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 4.4, 12), jadeMat);
  column.position.y = 2.8;
  column.castShadow = true;
  group.add(column);

  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), jadeMat);
  cap.position.y = 5.45;
  group.add(cap);

  return group;
}

export function createRuinsSwordModel(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x4f4742, roughness: 0.88, metalness: 0.35 });
  const runeMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.35, metalness: 0.78 });

  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.25 * scale, 10 * scale, 0.32 * scale), rustMat);
  blade.position.y = 4.2 * scale;
  blade.castShadow = true;
  group.add(blade);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(3.4 * scale, 0.55 * scale, 0.75 * scale), runeMat);
  guard.position.y = 8.4 * scale;
  guard.castShadow = true;
  group.add(guard);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.32 * scale, 2.2 * scale, 10), rustMat);
  hilt.position.y = 9.7 * scale;
  group.add(hilt);

  return group;
}

export function createResourceNodeModel(kind: string): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'spirit_vein') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.9, metalness: 0.1 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x4ee6b5,
      emissive: 0x1b7a5c,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.25,
    });
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
    base.scale.set(1.3, 0.55, 1.2);
    base.position.y = 0.3;
    group.add(base);

    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25 - i * 0.14, 6), crystalMat);
      const angle = (i / 4) * Math.PI * 2;
      shard.position.set(Math.cos(angle) * 0.32, 0.85, Math.sin(angle) * 0.32);
      shard.rotation.set(Math.sin(angle) * 0.28, 0, -Math.cos(angle) * 0.28);
      group.add(shard);
    }
  } else if (kind === 'ancient_chest') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4d3221, roughness: 0.75, metalness: 0.1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.3, metalness: 0.85 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.85), woodMat);
    box.position.y = 0.38;
    group.add(box);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.9), goldMat);
    trim.position.y = 0.68;
    group.add(trim);
  } else {
    const isLotus = kind === 'herb_lotus';
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x246b48, roughness: 0.7 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: isLotus ? 0xe05252 : 0x48e5a7,
      emissive: isLotus ? 0xa32626 : 0x1d8a5e,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.65, 8), stemMat);
    stem.position.y = 0.32;
    group.add(stem);

    for (let p = 0; p < 5; p++) {
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), glowMat);
      const a = (p / 5) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.18, 0.66, Math.sin(a) * 0.18);
      petal.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      group.add(petal);
    }
  }

  return group;
}

export function createBridgeModel(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.82, metalness: 0.05 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x7a543c, roughness: 0.75, metalness: 0.08 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.35, 5.2), woodMat);
  deck.position.y = 0.15;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  for (const rz of [-2.4, 2.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 0.16), railMat);
    rail.position.set(0, 1.05, rz);
    group.add(rail);
    for (let px = -6; px <= 6; px += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), railMat);
      post.position.set(px, 0.65, rz);
      group.add(post);
    }
  }

  return group;
}

export function createWorldFoliageAndRocks(scene: THREE.Scene) {
  // Instanced Pine Trees across Forest & Valley
  const treePositions: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 160; i++) {
    const seed1 = Math.sin(i * 19.31 + 1.7);
    const seed2 = Math.cos(i * 43.17 + 0.9);
    let x = 22 + ((seed1 + 1) * 0.5) * 84;
    let z = seed2 * 88;
    // Also add scattered pines around central valley perimeter
    if (i > 115) {
      const ang = (i / 45) * Math.PI * 2;
      const rad = 76 + ((i % 7) * 4.5);
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
    }
    // Keep clear of river channel and sect plateau center
    if (Math.abs(x - getRiverCenterX(z)) < 8) continue;
    if (Math.hypot(x - -48, z - -38) < 28) continue;
    if (Math.hypot(x, z) > WORLD_RADIUS - 6) continue;
    treePositions.push({ x, z, s: 0.85 + ((i % 5) * 0.08) });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 3.0, 7);
  trunkGeo.translate(0, 1.5, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b291e, roughness: 0.92, metalness: 0.02 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  trunks.castShadow = true;

  const crownGeo = new THREE.ConeGeometry(1.9, 5.0, 8);
  crownGeo.translate(0, 4.6, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  treePositions.forEach((tp, idx) => {
    const y = groundHeightAt(tp.x, tp.z);
    dummy.position.set(tp.x, y, tp.z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    crowns.setMatrixAt(idx, dummy.matrix);

    color.setHex(idx % 3 === 0 ? 0x1d4233 : idx % 3 === 1 ? 0x254f3c : 0x19362b);
    crowns.setColorAt(idx, color);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks);
  scene.add(crowns);

  // Instanced Boulders around Ruins & Perimeter
  const rockGeo = new THREE.DodecahedronGeometry(1.3, 0);
  rockGeo.translate(0, 0.65, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.08 });
  const rockCount = 75;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  for (let i = 0; i < rockCount; i++) {
    const ang = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.2;
    const rad = i < 30 ? 22 + (i % 15) * 3.5 : 88 + (i % 10) * 2.8;
    const rx = i < 30 ? -56 + Math.cos(ang) * (16 + (i % 14)) : Math.cos(ang) * rad;
    const rz = i < 30 ? 58 + Math.sin(ang) * (16 + (i % 14)) : Math.sin(ang) * rad;
    const ry = groundHeightAt(rx, rz);
    dummy.position.set(rx, ry - 0.15, rz);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(0.8 + (i % 4) * 0.45, 0.65 + (i % 3) * 0.35, 0.9 + (i % 5) * 0.3);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0x3b424d : 0x4b474a);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
}
