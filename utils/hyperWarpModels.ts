import * as THREE from 'three';

export interface StarfighterRig {
  group: THREE.Group;
  leftPlume: THREE.Mesh;
  rightPlume: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  trimMaterials: THREE.MeshStandardMaterial[];
  leftMuzzleLocal: THREE.Vector3;
  rightMuzzleLocal: THREE.Vector3;
}

export interface TargetVisualRig {
  group: THREE.Group;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  spinParts: THREE.Object3D[];
  armorPlates?: THREE.Object3D[];
  chargeRing?: THREE.Mesh;
}

// Reusable temp math objects (Zero-GC in animation loop)
const _dummy = new THREE.Object3D();

/**
 * Procedural hull paneling texture (SRGB + max anisotropy)
 */
export function createHullTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Brushed titanium base
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#dbe4f0');
  grad.addColorStop(0.5, '#b6c6db');
  grad.addColorStop(1, '#94a8c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Tech panel seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 64; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Subtle aerospace accent stripes
  ctx.fillStyle = 'rgba(6, 182, 212, 0.38)';
  ctx.fillRect(0, 240, 512, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Procedural rugged asteroid basalt texture with glowing ore cracks
 */
export function createAsteroidTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3b3744';
  ctx.fillRect(0, 0, 256, 256);

  // Mineral mottling & craters
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 14;
    const shade = Math.floor(38 + Math.random() * 52);
    ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade + 6})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing mineral veins
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Composite 11-part procedural Starfighter (THREE.Group)
 */
export function createStarfighterModel(
  hullTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): StarfighterRig {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    color: 0xe2ecfa,
    metalness: 0.78,
    roughness: 0.24,
  });

  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    metalness: 0.45,
    roughness: 0.6, // >= 0.25 roughness delta vs hullMat
  });

  const cannonMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.88,
    roughness: 0.2,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f3a,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: 0x063b52,
    emissiveIntensity: 0.35,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.2,
    metalness: 0.3,
    roughness: 0.2,
  });

  const thrusterCoreMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 3.0,
    roughness: 0.1,
  });

  // 1. Primary aerodynamic fuselage (ExtrudeGeometry with bevels)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, -1.85); // sharp nose tip
  noseShape.lineTo(0.46, -0.35);
  noseShape.lineTo(0.56, 1.15);
  noseShape.lineTo(0.32, 1.45);
  noseShape.lineTo(-0.32, 1.45);
  noseShape.lineTo(-0.56, 1.15);
  noseShape.lineTo(-0.46, -0.35);
  noseShape.closePath();

  const fuselageGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  fuselageGeo.rotateX(Math.PI / 2);
  fuselageGeo.translate(0, 0.16, 0);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.castShadow = !isSoftwareGl;
  group.add(fuselage);

  // 2. Dorsal spine ridge
  const spineGeo = new THREE.BoxGeometry(0.28, 0.24, 1.7);
  const spine = new THREE.Mesh(spineGeo, darkArmorMat);
  spine.position.set(0, 0.26, 0.38);
  group.add(spine);

  // 3. Tinted glass cockpit canopy
  const canopyGeo = new THREE.CapsuleGeometry(0.22, 0.65, 6, 12);
  canopyGeo.rotateX(Math.PI / 2);
  canopyGeo.scale(1.05, 0.72, 1.15);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.28, -0.28);
  group.add(canopy);

  // 4 & 5. Swept Delta Wings (Left & Right)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.45, -0.25);
  wingShape.lineTo(2.15, 0.78);
  wingShape.lineTo(2.02, 1.18);
  wingShape.lineTo(0.42, 0.96);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, darkArmorMat);
  rightWing.position.set(0, 0.04, 0.05);
  rightWing.rotation.z = -0.06;
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, darkArmorMat);
  leftWing.scale.x = -1;
  leftWing.position.set(0, 0.04, 0.05);
  leftWing.rotation.z = 0.06;
  group.add(leftWing);

  // 6 & 7. Glowing leading-edge trim strips
  const trimGeo = new THREE.BoxGeometry(1.55, 0.05, 0.09);
  const rightTrim = new THREE.Mesh(trimGeo, trimMat);
  rightTrim.position.set(1.22, 0.05, 0.36);
  rightTrim.rotation.y = -0.52;
  rightTrim.rotation.z = -0.06;
  group.add(rightTrim);

  const leftTrim = new THREE.Mesh(trimGeo, trimMat);
  leftTrim.position.set(-1.22, 0.05, 0.36);
  leftTrim.rotation.y = 0.52;
  leftTrim.rotation.z = 0.06;
  group.add(leftTrim);

  // 8 & 9. Twin angled tail stabilizers
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.18, 0.65);
  finShape.lineTo(0.62, 0.65);
  finShape.lineTo(0.82, 0);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  finGeo.rotateY(Math.PI / 2);

  const rightFin = new THREE.Mesh(finGeo, hullMat);
  rightFin.position.set(0.46, 0.14, 1.38);
  rightFin.rotation.z = -0.26;
  group.add(rightFin);

  const leftFin = new THREE.Mesh(finGeo, hullMat);
  leftFin.position.set(-0.5, 0.14, 1.38);
  leftFin.rotation.z = 0.26;
  group.add(leftFin);

  // 10. Twin wingtip plasma cannons
  const barrelGeo = new THREE.CylinderGeometry(0.06, 0.085, 1.05, 10);
  barrelGeo.rotateX(Math.PI / 2);

  const leftCannon = new THREE.Mesh(barrelGeo, cannonMat);
  leftCannon.position.set(-1.82, 0.02, 0.42);
  group.add(leftCannon);

  const rightCannon = new THREE.Mesh(barrelGeo, cannonMat);
  rightCannon.position.set(1.82, 0.02, 0.42);
  group.add(rightCannon);

  const muzzleTipGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10);
  muzzleTipGeo.rotateX(Math.PI / 2);
  const leftTip = new THREE.Mesh(muzzleTipGeo, trimMat);
  leftTip.position.set(-1.82, 0.02, -0.14);
  group.add(leftTip);

  const rightTip = new THREE.Mesh(muzzleTipGeo, trimMat);
  rightTip.position.set(1.82, 0.02, -0.14);
  group.add(rightTip);

  // 11. Twin rear engine thruster nozzles + animated plasma exhaust plumes
  const nozzleGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.34, 12);
  nozzleGeo.rotateX(Math.PI / 2);

  const coreGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.1, 12);
  coreGeo.rotateX(Math.PI / 2);

  const plumeGeo = new THREE.ConeGeometry(0.18, 1.45, 12, 1, true);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 0.72);

  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const leftNozzle = new THREE.Mesh(nozzleGeo, cannonMat);
  leftNozzle.position.set(-0.26, 0.02, 1.52);
  group.add(leftNozzle);

  const rightNozzle = new THREE.Mesh(nozzleGeo, cannonMat);
  rightNozzle.position.set(0.26, 0.02, 1.52);
  group.add(rightNozzle);

  const leftCore = new THREE.Mesh(coreGeo, thrusterCoreMat);
  leftCore.position.set(-0.26, 0.02, 1.66);
  group.add(leftCore);

  const rightCore = new THREE.Mesh(coreGeo, thrusterCoreMat);
  rightCore.position.set(0.26, 0.02, 1.66);
  group.add(rightCore);

  const leftPlume = new THREE.Mesh(plumeGeo, plumeMat);
  leftPlume.position.set(-0.26, 0.02, 1.66);
  group.add(leftPlume);

  const rightPlume = new THREE.Mesh(plumeGeo, plumeMat);
  rightPlume.position.set(0.26, 0.02, 1.66);
  group.add(rightPlume);

  // Energy impact shield sphere (hidden until hit)
  const shieldGeo = new THREE.IcosahedronGeometry(2.45, 2);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.renderOrder = 10;
  group.add(shieldMesh);

  return {
    group,
    leftPlume,
    rightPlume,
    shieldMesh,
    trimMaterials: [trimMat, thrusterCoreMat],
    leftMuzzleLocal: new THREE.Vector3(-1.82, 0.02, -0.25),
    rightMuzzleLocal: new THREE.Vector3(1.82, 0.02, -0.25),
  };
}

/**
 * Composite 5-part Asteroid with displaced rock geometry + glowing ore crystals
 */
export function createAsteroidModel(
  rockTex: THREE.CanvasTexture,
  scale = 1.0
): TargetVisualRig {
  const group = new THREE.Group();

  // Displaced jagged icosahedron rock core
  const geo = new THREE.IcosahedronGeometry(1.15 * scale, 2);
  const posAttr = geo.attributes.position;
  const seed = Math.random() * 100;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const noise =
      Math.sin(vx * 2.7 + seed) * 0.14 +
      Math.cos(vy * 3.1 - seed) * 0.13 +
      Math.sin(vz * 2.3 + seed * 0.5) * 0.12;
    const factor = 1 + noise;
    posAttr.setXYZ(i, vx * factor, vy * factor, vz * factor);
  }
  geo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0x6b6378,
    roughness: 0.88,
    metalness: 0.18,
    emissive: 0x2a1408,
    emissiveIntensity: 0.35,
  });

  const coreMesh = new THREE.Mesh(geo, rockMat);
  group.add(coreMesh);

  // 4 Glowing crystalline ore shards protruding from surface (roughness delta >= 0.65)
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.65,
  });

  const crystalGeo = new THREE.OctahedronGeometry(0.32 * scale, 0);
  crystalGeo.scale(0.65, 1.75, 0.65);

  const offsets = [
    [0.75, 0.45, 0.25],
    [-0.7, 0.35, -0.45],
    [0.2, -0.78, 0.55],
    [-0.35, -0.4, -0.78],
  ];
  offsets.forEach(([ox, oy, oz]) => {
    const shard = new THREE.Mesh(crystalGeo, crystalMat);
    shard.position.set(ox * scale, oy * scale, oz * scale);
    shard.lookAt(ox * 2, oy * 2, oz * 2);
    shard.rotateX(Math.PI / 2);
    group.add(shard);
  });

  return {
    group,
    hitFlashMaterials: [rockMat, crystalMat],
    spinParts: [group],
  };
}

/**
 * Composite 9-part Plasma Mine (fast, short words)
 */
export function createPlasmaMineModel(): TargetVisualRig {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.25,
    emissive: 0x450a0a,
    emissiveIntensity: 0.6,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.3,
    roughness: 0.2,
    metalness: 0.3,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), coreMat);
  group.add(core);

  // 6 spikes
  const spikeGeo = new THREE.ConeGeometry(0.14, 0.55, 6);
  const dirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  dirs.forEach(([dx, dy, dz]) => {
    const spike = new THREE.Mesh(spikeGeo, glowMat);
    spike.position.set(dx * 0.78, dy * 0.78, dz * 0.78);
    if (dx !== 0) spike.rotation.z = -dx * (Math.PI / 2);
    if (dy === -1) spike.rotation.z = Math.PI;
    if (dz !== 0) spike.rotation.x = dz * (Math.PI / 2);
    group.add(spike);
  });

  // 2 rotating gyro energy rings
  const ringGeo = new THREE.TorusGeometry(1.05, 0.045, 8, 24);
  const ring1 = new THREE.Mesh(ringGeo, glowMat);
  const ring2 = new THREE.Mesh(ringGeo, glowMat);
  ring2.rotation.x = Math.PI / 2;
  group.add(ring1, ring2);

  return {
    group,
    hitFlashMaterials: [coreMat, glowMat],
    spinParts: [ring1, ring2],
  };
}

/**
 * Composite 7-part Escort Cruiser (armored 2-word hostile drone)
 */
export function createEscortCruiserModel(hullTex: THREE.CanvasTexture): TargetVisualRig {
  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    color: 0x334155,
    metalness: 0.82,
    roughness: 0.28,
    emissive: 0x0f172a,
    emissiveIntensity: 0.3,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x9333ea,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.4,
  });

  // Main angular chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 1.9), armorMat);
  group.add(body);

  // Forward armored nose wedge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.1, 4), armorMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  nose.position.set(0, 0, 1.35);
  group.add(nose);

  // Twin side armor pods
  const podGeo = new THREE.BoxGeometry(0.45, 0.36, 1.55);
  const leftPod = new THREE.Mesh(podGeo, armorMat);
  leftPod.position.set(-1.1, 0, 0.05);
  group.add(leftPod);

  const rightPod = new THREE.Mesh(podGeo, armorMat);
  rightPod.position.set(1.1, 0, 0.05);
  group.add(rightPod);

  // Connecting strut
  const strut = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.45), armorMat);
  group.add(strut);

  // Glowing reactor eye facing player (+Z)
  const coreEye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), trimMat);
  coreEye.position.set(0, 0.05, 0.96);
  group.add(coreEye);

  // Dorsal energy crest
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 1.2), trimMat);
  crest.position.set(0, 0.42, -0.1);
  group.add(crest);

  return {
    group,
    hitFlashMaterials: [armorMat, trimMat],
    spinParts: [],
  };
}

/**
 * Composite 12-part Dreadnought 3D Boss with detachable armor plates
 */
export function createBossDreadnoughtModel(
  hullTex: THREE.CanvasTexture,
  armorCount: number
): TargetVisualRig {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    color: 0x1e1b2e,
    metalness: 0.88,
    roughness: 0.24,
    emissive: 0x1a0812,
    emissiveIntensity: 0.35,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff4d4d,
    emissive: 0xef4444,
    emissiveIntensity: 2.8,
    roughness: 0.12,
    metalness: 0.25,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 2.0,
    roughness: 0.22,
    metalness: 0.5,
  });

  // Central unstable reactor core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), coreMat);
  group.add(core);

  // Two counter-rotating gimbal containment rings
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.16, 10, 32), accentMat);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.2, 10, 36), hullMat);
  outerRing.rotation.x = Math.PI / 3;
  group.add(innerRing, outerRing);

  // Charging weapon ring facing the player
  const chargeRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const chargeRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.25, 32), chargeRingMat);
  chargeRing.position.z = 2.1;
  group.add(chargeRing);

  // Detachable radial armor plates (one blows off per word completed!)
  const armorPlates: THREE.Object3D[] = [];
  const plateCount = Math.max(4, Math.min(6, armorCount));
  const plateGeo = new THREE.BoxGeometry(1.7, 0.95, 1.35);
  const trimGeo = new THREE.BoxGeometry(1.78, 0.14, 0.25);

  for (let i = 0; i < plateCount; i++) {
    const angle = (i / plateCount) * Math.PI * 2;
    const plateGroup = new THREE.Group();
    const plate = new THREE.Mesh(plateGeo, hullMat);
    const trim = new THREE.Mesh(trimGeo, accentMat);
    trim.position.set(0, 0, 0.62);
    plateGroup.add(plate, trim);

    const radius = 3.85;
    plateGroup.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.3);
    plateGroup.rotation.z = angle + Math.PI / 2;
    group.add(plateGroup);
    armorPlates.push(plateGroup);
  }

  return {
    group,
    hitFlashMaterials: [hullMat, coreMat, accentMat],
    spinParts: [core, innerRing, outerRing],
    armorPlates,
    chargeRing,
  };
}

export interface SpaceFieldSystem {
  group: THREE.Group;
  update: (
    dt: number,
    speed: number,
    overdriveFactor: number,
    accentColor: THREE.Color,
    elapsed: number
  ) => void;
  dispose: () => void;
}

/**
 * Clean 3D Target-Lock Reticle Ring that highlights the currently focused enemy in 3D space
 */
export function createTargetLockReticle(): THREE.Group {
  const group = new THREE.Group();

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.72, 32), ringMat);
  group.add(outerRing);

  // 4 aiming ticks around the reticle
  const tickGeo = new THREE.BoxGeometry(0.14, 0.48, 0.04);
  const tickOffsets = [
    [0, 1.95, 0],
    [0, -1.95, 0],
    [1.95, 0, Math.PI / 2],
    [-1.95, 0, Math.PI / 2],
  ];
  tickOffsets.forEach(([x, y, rotZ]) => {
    const tick = new THREE.Mesh(tickGeo, ringMat);
    tick.position.set(x, y, 0);
    tick.rotation.z = rotZ;
    group.add(tick);
  });

  group.visible = false;
  return group;
}

export interface SupernovaRig {
  group: THREE.Group;
  // Phase 1: Implosion charge-up
  chargeCore: THREE.Mesh;
  chargeRingA: THREE.Mesh;
  chargeRingB: THREE.Mesh;
  // Phase 2 & 3: Multi-layer Supernova detonation
  coreFlash: THREE.Mesh;
  plasmaShell: THREE.Mesh;
  ionDome: THREE.Mesh;
  outerHalo: THREE.Mesh;
  ringPrimary: THREE.Mesh;
  ringSecondary: THREE.Mesh;
  ringTertiary: THREE.Mesh;
  rayGroup: THREE.Group;
  rayMat: THREE.MeshBasicMaterial;
  reset: () => void;
  dispose: () => void;
}

/**
 * Multi-stage 3D Supernova Ultimate Detonation Rig
 * Zero allocations during runtime — reused across activations and cleanly disposed on unmount
 */
export function createSupernovaRig(): SupernovaRig {
  const group = new THREE.Group();
  group.visible = false;

  // --- Phase 1: Singularity Implosion ---
  const chargeCoreGeo = new THREE.IcosahedronGeometry(0.95, 2);
  const chargeCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeCore = new THREE.Mesh(chargeCoreGeo, chargeCoreMat);

  const chargeRingGeo = new THREE.TorusGeometry(1.0, 0.045, 8, 48);
  const chargeRingAMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeRingBMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeRingA = new THREE.Mesh(chargeRingGeo, chargeRingAMat);
  const chargeRingB = new THREE.Mesh(chargeRingGeo, chargeRingBMat);
  chargeRingB.rotation.x = Math.PI / 2;

  // --- Phase 2 & 3: Multi-Layer Fireball + Ion Wavefront ---
  const coreFlashGeo = new THREE.SphereGeometry(1.0, 24, 18);
  const coreFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreFlash = new THREE.Mesh(coreFlashGeo, coreFlashMat);

  const plasmaShellGeo = new THREE.IcosahedronGeometry(1.0, 2);
  const plasmaShellMat = new THREE.MeshBasicMaterial({
    color: 0xff9f1c,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const plasmaShell = new THREE.Mesh(plasmaShellGeo, plasmaShellMat);

  const ionDomeGeo = new THREE.IcosahedronGeometry(1.0, 2);
  const ionDomeMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ionDome = new THREE.Mesh(ionDomeGeo, ionDomeMat);

  const outerHaloGeo = new THREE.SphereGeometry(1.0, 24, 18);
  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: 0xe879f9,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const outerHalo = new THREE.Mesh(outerHaloGeo, outerHaloMat);

  // --- 3 Orthogonal Colossal Shockwave Rings ---
  const ringPrimaryGeo = new THREE.TorusGeometry(1.0, 0.068, 12, 64);
  const ringPrimaryMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringPrimary = new THREE.Mesh(ringPrimaryGeo, ringPrimaryMat);

  const ringSecondaryGeo = new THREE.TorusGeometry(1.0, 0.052, 10, 64);
  const ringSecondaryMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringSecondary = new THREE.Mesh(ringSecondaryGeo, ringSecondaryMat);

  const ringTertiaryGeo = new THREE.TorusGeometry(1.0, 0.044, 10, 64);
  const ringTertiaryMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringTertiary = new THREE.Mesh(ringTertiaryGeo, ringTertiaryMat);

  // --- 14 Radial Supernova Plasma Light Rays (Fibonacci sphere distribution) ---
  const rayGroup = new THREE.Group();
  const rayGeo = new THREE.ConeGeometry(0.14, 1.0, 6, 1, true);
  // Shift cone so its base starts at origin and tip radiates outward along +Y
  rayGeo.translate(0, 0.5, 0);
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const rayCount = 14;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();

  for (let i = 0; i < rayCount; i++) {
    const y = 1 - (i / (rayCount - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    dirVec.set(Math.cos(theta) * radiusAtY, y, Math.sin(theta) * radiusAtY).normalize();

    const rayMesh = new THREE.Mesh(rayGeo, rayMat);
    rayMesh.quaternion.setFromUnitVectors(upVec, dirVec);
    // Slight per-ray length variety for organic star-burst silhouette
    const lengthFactor = 0.78 + (i % 3) * 0.24;
    rayMesh.scale.set(1, lengthFactor, 1);
    rayGroup.add(rayMesh);
  }

  group.add(
    chargeCore,
    chargeRingA,
    chargeRingB,
    coreFlash,
    plasmaShell,
    ionDome,
    outerHalo,
    ringPrimary,
    ringSecondary,
    ringTertiary,
    rayGroup
  );

  const reset = () => {
    group.visible = false;
    chargeCore.visible = false;
    chargeRingA.visible = false;
    chargeRingB.visible = false;
    coreFlash.visible = false;
    plasmaShell.visible = false;
    ionDome.visible = false;
    outerHalo.visible = false;
    ringPrimary.visible = false;
    ringSecondary.visible = false;
    ringTertiary.visible = false;
    rayGroup.visible = false;
  };

  reset();

  const dispose = () => {
    chargeCoreGeo.dispose();
    chargeCoreMat.dispose();
    chargeRingGeo.dispose();
    chargeRingAMat.dispose();
    chargeRingBMat.dispose();
    coreFlashGeo.dispose();
    coreFlashMat.dispose();
    plasmaShellGeo.dispose();
    plasmaShellMat.dispose();
    ionDomeGeo.dispose();
    ionDomeMat.dispose();
    outerHaloGeo.dispose();
    outerHaloMat.dispose();
    ringPrimaryGeo.dispose();
    ringPrimaryMat.dispose();
    ringSecondaryGeo.dispose();
    ringSecondaryMat.dispose();
    ringTertiaryGeo.dispose();
    ringTertiaryMat.dispose();
    rayGeo.dispose();
    rayMat.dispose();
  };

  return {
    group,
    chargeCore,
    chargeRingA,
    chargeRingB,
    coreFlash,
    plasmaShell,
    ionDome,
    outerHalo,
    ringPrimary,
    ringSecondary,
    ringTertiary,
    rayGroup,
    rayMat,
    reset,
    dispose,
  };
}

/**
 * Open Deep-Space 3D Starfield & Subtle Cosmic Speed Dust (No Tunnel, Zero Glare)
 */
export function createSpaceFieldSystem(): SpaceFieldSystem {
  const group = new THREE.Group();

  // 1. Distant crisp static starfield dome (non-glaring, deep-space atmosphere)
  const bgStarCount = 700;
  const bgPositions = new Float32Array(bgStarCount * 3);
  const bgColors = new Float32Array(bgStarCount * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < bgStarCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 135 + Math.random() * 90;
    bgPositions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
    bgPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    bgPositions[i * 3 + 2] = r * Math.cos(phi) - 20;

    // Subtle cool-white / pale-blue / soft-gold starlight variation
    const pick = Math.random();
    if (pick < 0.7) tmpColor.setHex(0xcbd5e1);
    else if (pick < 0.9) tmpColor.setHex(0x93c5fd);
    else tmpColor.setHex(0xfde68a);

    const dim = 0.45 + Math.random() * 0.45;
    bgColors[i * 3 + 0] = tmpColor.r * dim;
    bgColors[i * 3 + 1] = tmpColor.g * dim;
    bgColors[i * 3 + 2] = tmpColor.b * dim;
  }

  const bgStarGeo = new THREE.BufferGeometry();
  bgStarGeo.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));
  bgStarGeo.setAttribute('color', new THREE.BufferAttribute(bgColors, 3));

  const bgStarMat = new THREE.PointsMaterial({
    size: 0.7,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    sizeAttenuation: true,
    depthWrite: false,
  });

  const bgStars = new THREE.Points(bgStarGeo, bgStarMat);
  group.add(bgStars);

  // 2. Subtle flying space dust streaks for open-space speed sensation (no tunnel walls)
  const dustCount = 160;
  const fieldDepth = 180;
  const dustGeo = new THREE.BoxGeometry(0.03, 0.03, 1.35);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustMesh.frustumCulled = false;

  const dustData = new Float32Array(dustCount * 4);
  for (let i = 0; i < dustCount; i++) {
    dustData[i * 4 + 0] = (Math.random() - 0.5) * 95;
    dustData[i * 4 + 1] = (Math.random() - 0.5) * 65;
    dustData[i * 4 + 2] = 20 - Math.random() * fieldDepth;
    dustData[i * 4 + 3] = 0.65 + Math.random() * 0.9;
  }
  group.add(dustMesh);

  const update = (
    dt: number,
    speed: number,
    overdriveFactor: number,
    accentColor: THREE.Color,
    _elapsed: number
  ) => {
    // Gentle sky rotation for vast cosmic immersion
    bgStars.rotation.z += dt * 0.008;

    // Subtle tint toward overdrive / boss color without ever glaring
    dustMat.color.lerp(accentColor, Math.min(1, dt * 2.5));
    dustMat.opacity = 0.22 + overdriveFactor * 0.16;

    const streakScale = 1 + overdriveFactor * 2.4;
    const dustSpeed = speed * (1.35 + overdriveFactor * 0.85);
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 4;
      let z = dustData[idx + 2] + dustSpeed * dustData[idx + 3] * dt;
      if (z > 22) {
        z -= fieldDepth;
        dustData[idx + 0] = (Math.random() - 0.5) * 95;
        dustData[idx + 1] = (Math.random() - 0.5) * 65;
      }
      dustData[idx + 2] = z;

      _dummy.position.set(dustData[idx + 0], dustData[idx + 1], z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, streakScale);
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    bgStarGeo.dispose();
    bgStarMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
  };

  return {
    group,
    update,
    dispose,
  };
}

/**
 * Dispose all geometries and materials inside a THREE.Object3D hierarchy
 */
export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
}
