import * as THREE from 'three';
import {
  DIVE_MAX_Y,
  DIVE_MIN_Y,
  OceanObstacleSpec,
  OceanPearlSpec,
  OceanStageSpec,
  OceanZoneId,
} from './oceanDiverLevels';

export interface OceanZonePalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  causticColor: string;
  sandBase: string;
  sandShade: string;
  rockColor: number;
  rockDark: string;
  rockLight: string;
  coralPrimary: number;
  coralSecondary: number;
  coralGlow: number;
  kelpColor: number;
  jellyColor: number;
  jellyCore: number;
  rayColor: number;
  rayOpacity: number;
  planktonColor: number;
  fishColorA: number;
  fishColorB: number;
  bloomStrength: number;
  exposure: number;
}

// Deep, eye-friendly cinema ocean palettes (low glare, crisp dark contrast, zero washout)
export const OCEAN_ZONE_PALETTES: Record<OceanZoneId, OceanZonePalette> = {
  reef: {
    bgTop: '#05314d',
    bgMid: '#032038',
    bgBottom: '#02101f',
    fogColor: 0x031d33,
    fogDensity: 0.024,
    sunColor: 0xe6d8be,
    sunIntensity: 1.02,
    hemiSky: 0x3b8ab8,
    hemiGround: 0x061826,
    hemiIntensity: 0.42,
    rimColor: 0x2a94c4,
    rimIntensity: 0.46,
    causticColor: '#3a92ba',
    sandBase: '#6b5e46',
    sandShade: '#423928',
    rockColor: 0x2d404d,
    rockDark: '#1c2a33',
    rockLight: '#3c5563',
    coralPrimary: 0xc95230,
    coralSecondary: 0xcf3854,
    coralGlow: 0x2898cc,
    kelpColor: 0x116346,
    jellyColor: 0xbd427e,
    jellyCore: 0xd98091,
    rayColor: 0x56a8d4,
    rayOpacity: 0.032,
    planktonColor: 0x5bb2db,
    fishColorA: 0xd98609,
    fishColorB: 0x1aa8bf,
    bloomStrength: 0.09,
    exposure: 0.76,
  },
  emerald: {
    bgTop: '#053636',
    bgMid: '#032428',
    bgBottom: '#011216',
    fogColor: 0x031f22,
    fogDensity: 0.026,
    sunColor: 0xbde0d4,
    sunIntensity: 0.96,
    hemiSky: 0x2da18f,
    hemiGround: 0x031a17,
    hemiIntensity: 0.39,
    rimColor: 0x20a393,
    rimIntensity: 0.48,
    causticColor: '#2aa392',
    sandBase: '#425952',
    sandShade: '#243632',
    rockColor: 0x1a3336,
    rockDark: '#102124',
    rockLight: '#284a4d',
    coralPrimary: 0x0d9468,
    coralSecondary: 0x0f9182,
    coralGlow: 0x20a393,
    kelpColor: 0x0c5c56,
    jellyColor: 0x8b42cc,
    jellyCore: 0xba5cc9,
    rayColor: 0x45b8a7,
    rayOpacity: 0.028,
    planktonColor: 0x45b8a7,
    fishColorA: 0x28ad7b,
    fishColorB: 0xd49c1a,
    bloomStrength: 0.1,
    exposure: 0.75,
  },
  abyss: {
    bgTop: '#0b0e29',
    bgMid: '#06081a',
    bgBottom: '#02030c',
    fogColor: 0x050717,
    fogDensity: 0.028,
    sunColor: 0x7a90cc,
    sunIntensity: 0.88,
    hemiSky: 0x3b4ba8,
    hemiGround: 0x060a1a,
    hemiIntensity: 0.36,
    rimColor: 0x7f68c9,
    rimIntensity: 0.52,
    causticColor: '#4a4ec2',
    sandBase: '#1f1f38',
    sandShade: '#101024',
    rockColor: 0x161936,
    rockDark: '#0d0f24',
    rockLight: '#252a52',
    coralPrimary: 0x6f47cc,
    coralSecondary: 0x2c65bf,
    coralGlow: 0x1aa8bf,
    kelpColor: 0x252263,
    jellyColor: 0x9c1ea8,
    jellyCore: 0x2995c4,
    rayColor: 0x4a4ec2,
    rayOpacity: 0.024,
    planktonColor: 0x2995c4,
    fishColorA: 0x1aa8bf,
    fishColorB: 0xbf5ec9,
    bloomStrength: 0.12,
    exposure: 0.76,
  },
  volcanic: {
    bgTop: '#1c0a10',
    bgMid: '#11060a',
    bgBottom: '#060204',
    fogColor: 0x100509,
    fogDensity: 0.027,
    sunColor: 0xd9a477,
    sunIntensity: 0.94,
    hemiSky: 0xb35d34,
    hemiGround: 0x1a0505,
    hemiIntensity: 0.38,
    rimColor: 0xc97f08,
    rimIntensity: 0.54,
    causticColor: '#ba5e2b',
    sandBase: '#2b1915',
    sandShade: '#170b09',
    rockColor: 0x1f1719,
    rockDark: '#120c0d',
    rockLight: '#332427',
    coralPrimary: 0xb51f1f,
    coralSecondary: 0xc2480a,
    coralGlow: 0xc97f08,
    kelpColor: 0x5c210d,
    jellyColor: 0xb8163a,
    jellyCore: 0xd49c1a,
    rayColor: 0xc9712c,
    rayOpacity: 0.024,
    planktonColor: 0xd49c1a,
    fishColorA: 0xc95b12,
    fishColorB: 0xd4b935,
    bloomStrength: 0.13,
    exposure: 0.77,
  },
};

// ---------------------------------------------------------------------------
// HIGH-RESOLUTION PROCEDURAL PBR TEXTURES (ZERO EXTERNAL ASSETS)
// ---------------------------------------------------------------------------

export function createOceanBackdropTexture(
  zone: OceanZoneId,
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const pal = OCEAN_ZONE_PALETTES[zone];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(0.52, pal.bgMid);
  grad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Very gentle, non-glaring overhead water-surface diffusion
  const glare = ctx.createRadialGradient(256, -10, 12, 256, 20, 240);
  glare.addColorStop(0, 'rgba(148,200,230,0.07)');
  glare.addColorStop(0.5, 'rgba(56,160,210,0.025)');
  glare.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, 512, 280);

  // Deep depth vignette at the seabed edge for comfortable contrast
  const depthVignette = ctx.createLinearGradient(0, 320, 0, 512);
  depthVignette.addColorStop(0, 'rgba(0,0,0,0)');
  depthVignette.addColorStop(1, 'rgba(0,4,12,0.52)');
  ctx.fillStyle = depthVignette;
  ctx.fillRect(0, 320, 512, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSubmarineHullTextures(maxAnisotropy = 8): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 512;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;

  // Rich maritime gold-amber paint with brushed metal gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c26d08');
  grad.addColorStop(0.28, '#e5920c');
  grad.addColorStop(0.55, '#f5a613');
  grad.addColorStop(0.82, '#d47c0a');
  grad.addColorStop(1, '#9a5005');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Fine horizontal brushed grain
  for (let i = 0; i < 240; i++) {
    const y = (i * 2.13) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,220,0.035)' : 'rgba(60,25,0,0.04)';
    ctx.fillRect(0, y, 512, 1.2);
  }

  // Welded steel hull plate seams
  const panelYs = [92, 210, 326, 428];
  ctx.strokeStyle = 'rgba(42,20,5,0.45)';
  ctx.lineWidth = 2.5;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 3;
  panelYs.forEach((py) => {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(512, py);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(0, py);
    bctx.lineTo(512, py);
    bctx.stroke();

    // Rivet rows flanking each seam
    for (let rx = 12; rx < 512; rx += 22) {
      [-9, 9].forEach((dy) => {
        ctx.fillStyle = 'rgba(255,235,170,0.55)';
        ctx.beginPath();
        ctx.arc(rx, py + dy, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(60,26,4,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();

        bctx.fillStyle = '#dedede';
        bctx.beginPath();
        bctx.arc(rx, py + dy, 2.5, 0, Math.PI * 2);
        bctx.fill();
      });
    }
  });

  // Longitudinal panel lines
  for (let px = 64; px < 512; px += 128) {
    ctx.strokeStyle = 'rgba(42,20,5,0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, 512);
    ctx.stroke();

    bctx.strokeStyle = '#484848';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(px, 0);
    bctx.lineTo(px, 512);
    bctx.stroke();
  }

  // Crisp navy & white submarine racing stripe band
  ctx.fillStyle = '#0f2238';
  ctx.fillRect(0, 232, 512, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 228, 512, 4);
  ctx.fillRect(0, 258, 512, 4);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createCoralRockTextures(
  zone: OceanZoneId,
  maxAnisotropy = 8
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const pal = OCEAN_ZONE_PALETTES[zone];
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 512;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;

  ctx.fillStyle = pal.rockDark;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#686868';
  bctx.fillRect(0, 0, 512, 512);

  // Layered underwater sedimentary rock strata & porous reef pockets
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * 512;
    ctx.strokeStyle = i % 3 === 0 ? pal.rockLight : 'rgba(0,0,0,0.22)';
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 4 + (i % 4) * 2;
    bctx.strokeStyle = i % 3 === 0 ? '#a8a8a8' : '#3a3a3a';
    bctx.lineWidth = 5;
    ctx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const wy = y + Math.sin(x * 0.025 + i * 0.9) * 8;
      if (x === 0) {
        ctx.moveTo(x, wy);
        bctx.moveTo(x, wy);
      } else {
        ctx.lineTo(x, wy);
        bctx.lineTo(x, wy);
      }
    }
    ctx.stroke();
    bctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Sharp rocky craters, barnacles & mineral speckles
  for (let i = 0; i < 220; i++) {
    const x = (i * 173 + 29) % 512;
    const y = (i * 251 + 61) % 512;
    const r = 3 + (i % 7) * 2.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.24)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = i % 2 === 0 ? '#2b2b2b' : '#c6c6c6';
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createSeabedTextures(
  zone: OceanZoneId,
  maxAnisotropy = 8
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const pal = OCEAN_ZONE_PALETTES[zone];
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 512;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, pal.sandBase);
  grad.addColorStop(0.5, pal.sandShade);
  grad.addColorStop(1, pal.sandBase);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Sculpted sand dunes & current ripples
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 4;
    bctx.strokeStyle = i % 2 === 0 ? '#c4c4c4' : '#383838';
    bctx.lineWidth = 6;
    ctx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= 512; x += 20) {
      const wy = y + Math.sin((x / 512) * Math.PI * 4 + i * 0.55) * 6;
      if (x === 0) {
        ctx.moveTo(x, wy);
        bctx.moveTo(x, wy);
      } else {
        ctx.lineTo(x, wy);
        bctx.lineTo(x, wy);
      }
    }
    ctx.stroke();
    bctx.stroke();
  }

  // Scattered dark pebbles and tiny shell grain for crisp micro-detail
  for (let i = 0; i < 180; i++) {
    const x = (i * 149 + 17) % 512;
    const y = (i * 223 + 33) % 512;
    const r = 1.5 + (i % 4) * 1.1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,245,220,0.16)' : 'rgba(10,16,24,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft, realistic caustic net (gentle contrast — zero glare)
  ctx.strokeStyle = pal.causticColor;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 32; i++) {
    const cx = (i * 139 + 25) % 512;
    const cy = (i * 197 + 41) % 512;
    const rx = 24 + (i % 4) * 13;
    const ry = 16 + (i % 3) * 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(36, 4);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(36, 4);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWaterSurfaceTexture(
  zone: OceanZoneId,
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const pal = OCEAN_ZONE_PALETTES[zone];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = pal.bgTop;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic water surface ripples (no harsh white spots)
  for (let i = 0; i < 42; i++) {
    const cx = (i * 113 + 31) % 512;
    const cy = (i * 167 + 19) % 512;
    const rx = 22 + (i % 5) * 14;
    const ry = 10 + (i % 4) * 6;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, pal.causticColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 3) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// ---------------------------------------------------------------------------
// HIGH-DETAIL COMPOSITE HERO: TÀU NGẦM THÁM HIỂM "HẢI VƯƠNG MK-II"
// ---------------------------------------------------------------------------

export interface ExplorerSubRig {
  root: THREE.Group;
  hullPivot: THREE.Group;
  propeller: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  rearRudder: THREE.Mesh;
  clawLeft: THREE.Group;
  clawRight: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  headlightLight: THREE.PointLight;
  beamMat: THREE.MeshBasicMaterial;
  shieldMesh: THREE.Mesh;
  shieldMat: THREE.MeshBasicMaterial;
  depthGuide: THREE.Group;
  dispose: () => void;
  update: (
    elapsedSec: number,
    dt: number,
    vy: number,
    boostTimer: number,
    invulnTimer: number
  ) => void;
}

export function createExplorerSubRig(maxAnisotropy = 8): ExplorerSubRig {
  const root = new THREE.Group();
  const hullPivot = new THREE.Group();
  hullPivot.scale.setScalar(1.06);
  root.add(hullPivot);

  const hullTex = createSubmarineHullTextures(maxAnisotropy);

  // Crisp, realistic PBR materials with strong roughness/metalness contrast
  const hullYellowMat = new THREE.MeshPhysicalMaterial({
    map: hullTex.map,
    bumpMap: hullTex.bumpMap,
    bumpScale: 0.035,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.28,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    emissive: 0x3f1d04,
    emissiveIntensity: 0.08,
  });
  const navySteelMat = new THREE.MeshStandardMaterial({
    color: 0x162235,
    roughness: 0.42,
    metalness: 0.72,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.32,
    metalness: 0.85,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b43a,
    roughness: 0.24,
    metalness: 0.9,
    anisotropy: 0.7,
    emissive: 0x452804,
    emissiveIntensity: 0.06,
  });
  const cockpitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93d5f8,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.65,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const cockpitInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x0c192c,
    roughness: 0.75,
    metalness: 0.2,
  });
  const cockpitGlowMat = new THREE.MeshStandardMaterial({
    color: 0x5ab8e8,
    emissive: 0x1d89bd,
    emissiveIntensity: 0.52,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x4ccce0,
    emissive: 0x169cb5,
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });
  const lampLensMat = new THREE.MeshStandardMaterial({
    color: 0xe6dc9e,
    emissive: 0xc9a92c,
    emissiveIntensity: 0.68,
    roughness: 0.16,
  });

  // 1. Sculpted Aerodynamic Pressure Hull (36-segment smooth Lathe)
  const hullProfile = [
    new THREE.Vector2(0.01, -1.28),
    new THREE.Vector2(0.2, -1.16),
    new THREE.Vector2(0.38, -0.92),
    new THREE.Vector2(0.56, -0.52),
    new THREE.Vector2(0.65, -0.05),
    new THREE.Vector2(0.65, 0.42),
    new THREE.Vector2(0.54, 0.78),
    new THREE.Vector2(0.36, 0.95),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 36);
  hullGeo.rotateZ(-Math.PI * 0.5);
  const hullMesh = new THREE.Mesh(hullGeo, hullYellowMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  hullPivot.add(hullMesh);

  // 2. Structural Rib Rings & Riveted Brass Viewport Collar
  [-0.52, 0.08, 0.56].forEach((rx, idx) => {
    const r = idx === 0 ? 0.555 : idx === 1 ? 0.652 : 0.615;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.036, 12, 32), navySteelMat);
    rib.rotation.y = Math.PI * 0.5;
    rib.position.x = rx;
    hullPivot.add(rib);
  });

  const noseCollar = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.055, 14, 32), brassMat);
  noseCollar.rotation.y = Math.PI * 0.5;
  noseCollar.position.x = 0.77;
  hullPivot.add(noseCollar);

  // 12 individual brass bolts around the front dome flange
  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  for (let b = 0; b < 12; b++) {
    const ang = (b / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, gunmetalMat);
    bolt.position.set(0.81, Math.cos(ang) * 0.51, Math.sin(ang) * 0.51);
    hullPivot.add(bolt);
  }

  // 3. Panoramic Sapphire Nose Observatory + Detailed Pilot Inside
  const bulkhead = new THREE.Mesh(new THREE.CircleGeometry(0.49, 24), cockpitInteriorMat);
  bulkhead.rotation.y = Math.PI * 0.5;
  bulkhead.position.x = 0.72;
  hullPivot.add(bulkhead);

  const pilotSuit = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.28, 14), navySteelMat);
  pilotSuit.position.set(0.84, -0.17, 0);
  hullPivot.add(pilotSuit);

  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), brassMat);
  pilotHead.position.set(0.86, 0.06, 0);
  hullPivot.add(pilotHead);

  const pilotVisor = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), cockpitGlowMat);
  pilotVisor.position.set(0.94, 0.07, 0);
  pilotVisor.scale.set(0.7, 0.85, 1.0);
  hullPivot.add(pilotVisor);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.34), gunmetalMat);
  consoleBox.position.set(1.0, -0.22, 0);
  hullPivot.add(consoleBox);

  const consoleScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.07), cockpitGlowMat);
  consoleScreen.position.set(0.92, -0.16, 0);
  consoleScreen.rotation.y = -Math.PI * 0.5;
  consoleScreen.rotation.x = -0.35;
  hullPivot.add(consoleScreen);

  const noseDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    cockpitGlassMat
  );
  noseDome.rotation.z = -Math.PI * 0.5;
  noseDome.position.x = 0.74;
  noseDome.renderOrder = 3;
  hullPivot.add(noseDome);

  // 4. Twin Lower Ballast Pontoons + Front Articulated Manipulator Arms
  [-1, 1].forEach((side) => {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.92, 10, 16), navySteelMat);
    tank.rotation.z = Math.PI * 0.5;
    tank.position.set(-0.08, -0.56, side * 0.44);
    tank.castShadow = true;
    hullPivot.add(tank);

    [-0.36, 0.2].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.018, 8, 16), brassMat);
      strap.rotation.y = Math.PI * 0.5;
      strap.position.set(sx, -0.56, side * 0.44);
      hullPivot.add(strap);
    });

    // Side Brass Portholes (3 per side)
    [-0.26, 0.12, 0.44].forEach((px) => {
      const r = px === 0.44 ? 0.1 : 0.125;
      const frame = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 10, 20), brassMat);
      frame.position.set(px, 0.05, side * 0.635);
      hullPivot.add(frame);

      const glass = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 16), cockpitGlowMat);
      glass.position.set(px, 0.05, side * 0.648);
      if (side < 0) glass.rotation.y = Math.PI;
      hullPivot.add(glass);
    });
  });

  // Front Articulated Mechanical Collector Claws (subtle organic motion)
  const buildClawArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(0.56, -0.48, side * 0.36);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.36, 8), gunmetalMat);
    upper.rotation.z = Math.PI * 0.36;
    upper.position.set(0.14, -0.06, 0);
    arm.add(upper);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), brassMat);
    joint.position.set(0.29, -0.14, 0);
    arm.add(joint);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.28, 8), gunmetalMat);
    fore.rotation.z = Math.PI * 0.56;
    fore.position.set(0.41, -0.11, 0);
    arm.add(fore);

    const pincerTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), brassMat);
    pincerTop.position.set(0.58, -0.04, 0);
    pincerTop.rotation.z = 0.3;
    arm.add(pincerTop);

    const pincerBot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), brassMat);
    pincerBot.position.set(0.58, -0.12, 0);
    pincerBot.rotation.z = -0.3;
    arm.add(pincerBot);

    return arm;
  };
  const clawLeft = buildClawArm(1);
  const clawRight = buildClawArm(-1);
  hullPivot.add(clawLeft, clawRight);

  // 5. Streamlined Conning Tower Sail, Sonar Fin, Brass Periscope & Beacon
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.33, 0.54, 18), hullYellowMat);
  tower.scale.set(1.42, 1.0, 0.68);
  tower.position.set(0.04, 0.72, 0);
  tower.castShadow = true;
  hullPivot.add(tower);

  const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.08, 18), navySteelMat);
  towerCap.scale.set(1.42, 1.0, 0.68);
  towerCap.position.set(0.04, 0.99, 0);
  hullPivot.add(towerCap);

  const periVert = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.38, 10), brassMat);
  periVert.position.set(0.14, 1.18, 0);
  hullPivot.add(periVert);

  const periHead = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.18, 10), gunmetalMat);
  periHead.rotation.z = -Math.PI * 0.5;
  periHead.position.set(0.22, 1.35, 0);
  hullPivot.add(periHead);

  const periLens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), cockpitGlowMat);
  periLens.rotation.y = Math.PI * 0.5;
  periLens.position.set(0.312, 1.35, 0);
  hullPivot.add(periLens);

  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), beaconMat);
  beaconOrb.position.set(-0.12, 1.09, 0);
  hullPivot.add(beaconOrb);

  // 6. Articulated Swept Hydrofoil Dive Planes
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.46, -0.06);
  finShape.lineTo(0.34, -0.38);
  finShape.lineTo(-0.14, -0.28);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  finGeo.rotateX(Math.PI * 0.5);
  finGeo.center();

  const leftFin = new THREE.Mesh(finGeo, brassMat);
  leftFin.position.set(0.05, -0.08, 0.72);
  leftFin.castShadow = true;
  hullPivot.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, brassMat);
  rightFin.position.set(0.05, -0.08, -0.72);
  rightFin.scale.z = -1;
  rightFin.castShadow = true;
  hullPivot.add(rightFin);

  // 7. Cruciform Tail Stabilizers + Shrouded 5-Blade Skewed Brass Propeller
  const tailVert = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.92, 0.055), navySteelMat);
  tailVert.position.set(-0.98, 0, 0);
  hullPivot.add(tailVert);

  const rearRudder = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.74), brassMat);
  rearRudder.position.set(-0.98, 0, 0);
  hullPivot.add(rearRudder);

  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.31, 0.24, 24, 1, true), navySteelMat);
  shroud.rotation.z = Math.PI * 0.5;
  shroud.position.set(-1.26, 0, 0);
  hullPivot.add(shroud);

  const shroudRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 10, 24), brassMat);
  shroudRim.rotation.y = Math.PI * 0.5;
  shroudRim.position.set(-1.37, 0, 0);
  hullPivot.add(shroudRim);

  const propeller = new THREE.Group();
  propeller.position.set(-1.28, 0, 0);
  const propHub = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 12), brassMat);
  propHub.rotation.z = Math.PI * 0.5;
  propeller.add(propHub);
  for (let b = 0; b < 5; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.26, 0.085), brassMat);
    const angle = (b / 5) * Math.PI * 2;
    blade.position.set(0, Math.cos(angle) * 0.15, Math.sin(angle) * 0.15);
    blade.rotation.x = angle;
    blade.rotation.y = 0.45;
    propeller.add(blade);
  }
  hullPivot.add(propeller);

  // 8. Twin Focused Warm-Cyan LED Spotlights (balanced, subtle volumetric cone — zero glare)
  [-0.22, 0.22].forEach((lz) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.16, 12), gunmetalMat);
    housing.rotation.z = Math.PI * 0.5;
    housing.position.set(0.82, -0.34, lz);
    hullPivot.add(housing);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), lampLensMat);
    lens.rotation.y = Math.PI * 0.5;
    lens.position.set(0.905, -0.34, lz);
    hullPivot.add(lens);
  });

  const beamGeo = new THREE.ConeGeometry(1.45, 5.8, 22, 1, true);
  beamGeo.rotateZ(Math.PI * 0.5);
  beamGeo.translate(2.9, 0, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7fd8e8,
    transparent: true,
    opacity: 0.028,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0.9, -0.33, 0);
  hullPivot.add(beamMesh);

  const headlightLight = new THREE.PointLight(0xbce6f5, 0.95, 8.5, 2.0);
  headlightLight.position.set(2.3, 0.05, 0.6);
  hullPivot.add(headlightLight);

  // 9. Energy Shield Bubble (only visible on hit invulnerability or boost)
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 18), shieldMat);
  shieldMesh.scale.set(1.26, 0.85, 0.85);
  hullPivot.add(shieldMesh);

  // 10. Crisp Precision Forward Sight Reticle
  const depthGuide = new THREE.Group();
  depthGuide.position.set(3.2, 0, 0);
  const guideMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const guideRing = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 28), guideMat);
  const guideDot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), guideMat);
  depthGuide.add(guideRing, guideDot);
  root.add(depthGuide);

  let smoothPitch = 0;

  const update = (
    elapsedSec: number,
    dt: number,
    vy: number,
    boostTimer: number,
    invulnTimer: number
  ) => {
    const targetPitch = THREE.MathUtils.clamp(vy * 0.062, -0.42, 0.42);
    smoothPitch = THREE.MathUtils.damp(smoothPitch, targetPitch, 10.5, dt);
    hullPivot.rotation.z = smoothPitch;
    hullPivot.rotation.x = Math.sin(elapsedSec * 2.1) * 0.05;

    // Articulated hydrofoils, tail rudder, and gentle mechanical claw micro-motion
    leftFin.rotation.z = -smoothPitch * 1.18;
    rightFin.rotation.z = -smoothPitch * 1.18;
    rearRudder.rotation.z = smoothPitch * 0.85;
    clawLeft.rotation.z = Math.sin(elapsedSec * 2.6) * 0.09 - smoothPitch * 0.25;
    clawRight.rotation.z = Math.sin(elapsedSec * 2.6 + 1.1) * 0.09 - smoothPitch * 0.25;

    const propSpeed = boostTimer > 0 ? 38 : 17 + Math.abs(vy) * 2.0;
    propeller.rotation.x += dt * propSpeed;

    beaconMat.emissiveIntensity = 0.65 + Math.sin(elapsedSec * 6.0) * 0.18;
    beamMat.opacity = boostTimer > 0 ? 0.048 : 0.026;
    depthGuide.rotation.z = elapsedSec * 1.2;

    if (invulnTimer > 0) {
      shieldMat.color.setHex(0xfb7185);
      shieldMat.opacity = 0.16 + Math.abs(Math.sin(elapsedSec * 22)) * 0.18;
      hullPivot.visible = Math.floor(elapsedSec * 16) % 2 === 0;
    } else if (boostTimer > 0) {
      hullPivot.visible = true;
      shieldMat.color.setHex(0x38bdf8);
      shieldMat.opacity = 0.14 + Math.sin(elapsedSec * 14) * 0.06;
    } else {
      hullPivot.visible = true;
      shieldMat.opacity = 0;
    }
  };

  const dispose = () => {
    hullTex.map.dispose();
    hullTex.bumpMap.dispose();
    hullPivot.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    root,
    hullPivot,
    propeller,
    leftFin,
    rightFin,
    rearRudder,
    clawLeft,
    clawRight,
    beaconMat,
    headlightLight,
    beamMat,
    shieldMesh,
    shieldMat,
    depthGuide,
    dispose,
    update,
  };
}

// ---------------------------------------------------------------------------
// DETAILED 3D UNDERWATER WORLD: CORAL REEF, KELP, JELLYFISH, MANTA RAYS & FISH
// ---------------------------------------------------------------------------

export interface ObstacleHandle {
  spec: OceanObstacleSpec;
  group: THREE.Group;
  tentacles: THREE.Mesh[];
  currentY: number;
  hitCooldown: number;
  detonated?: boolean;
}

export interface PearlHandle {
  spec: OceanPearlSpec;
  group: THREE.Group;
  orbitRing?: THREE.Mesh;
  collected: boolean;
  phase: number;
}

export interface MantaHandle {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseX: number;
  baseY: number;
  z: number;
  speed: number;
  phase: number;
}

export interface OceanWorldHandles {
  root: THREE.Group;
  isEndless: boolean;
  worldLen: number;
  seabedTex: THREE.CanvasTexture;
  seabedBumpTex: THREE.CanvasTexture;
  surfaceTex: THREE.CanvasTexture;
  sunRays: THREE.Mesh[];
  kelpFronds: THREE.Mesh[];
  mantaRays: MantaHandle[];
  obstacles: ObstacleHandle[];
  pearls: PearlHandle[];
  goalPortal: THREE.Group;
  goalRing: THREE.Mesh;
  goalInnerRing: THREE.Mesh;
  fishInstanced: THREE.InstancedMesh;
  fishSeeds: Array<{
    x: number;
    y: number;
    z: number;
    speed: number;
    phase: number;
    scale: number;
  }>;
  bubbleInstanced: THREE.InstancedMesh;
  bubbleSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number; scale: number }>;
  planktonInstanced: THREE.InstancedMesh;
  planktonSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }>;
  appendChunk: (newObstacles: OceanObstacleSpec[], newPearls: OceanPearlSpec[]) => void;
  pruneBehind: (cutoffX: number) => void;
  recycleEnvironment: (subX: number, elapsedSec: number) => void;
  applyZoneColors: (zone: OceanZoneId) => void;
  dispose: () => void;
}

export function buildOceanStageWorld(
  spec: OceanStageSpec,
  maxAnisotropy: number,
  isEndless = false
): OceanWorldHandles {
  const pal = OCEAN_ZONE_PALETTES[spec.zone];
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const seabed = createSeabedTextures(spec.zone, maxAnisotropy);
  const seabedTex = track(seabed.map);
  const seabedBumpTex = track(seabed.bumpMap);
  const surfaceTex = track(createWaterSurfaceTexture(spec.zone, maxAnisotropy));

  const rockTex = createCoralRockTextures(spec.zone, maxAnisotropy);
  const rockColorTex = track(rockTex.map);
  const rockBumpTex = track(rockTex.bumpMap);

  const worldLen = isEndless ? 128 : spec.length + 74;
  const centerX = isEndless ? 22 : spec.length * 0.5 + 10;

  // 1. SCULPTED CAUSTIC SEABED & CALM SHIMMERING SURFACE CANOPY
  const floorGeo = track(new THREE.PlaneGeometry(worldLen, 34, 64, 8));
  const floorPos = floorGeo.attributes.position;
  for (let i = 0; i < floorPos.count; i++) {
    const vx = floorPos.getX(i);
    const vy = floorPos.getY(i);
    const undulation = Math.sin(vx * 0.14) * 0.28 + Math.cos(vy * 0.35 + vx * 0.08) * 0.22;
    floorPos.setZ(i, undulation);
  }
  floorGeo.computeVertexNormals();

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: seabedTex,
      bumpMap: seabedBumpTex,
      bumpScale: 0.34,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(centerX, DIVE_MIN_Y - 1.7, -2);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  const surfaceGeo = track(new THREE.PlaneGeometry(worldLen, 34));
  const surfaceMat = track(
    new THREE.MeshBasicMaterial({
      map: surfaceTex,
      transparent: true,
      opacity: spec.zone === 'abyss' || spec.zone === 'volcanic' ? 0.14 : 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceMesh.rotation.x = Math.PI * 0.5;
  surfaceMesh.position.set(centerX, DIVE_MAX_Y + 2.15, -2);
  root.add(surfaceMesh);

  // 2. SOFT VOLUMETRIC GOD-RAY SUN SHAFTS (subtle, non-blinding depth cues)
  const rayGeo = track(new THREE.ConeGeometry(2.4, 15.5, 16, 1, true));
  const rayMat = track(
    new THREE.MeshBasicMaterial({
      color: pal.rayColor,
      transparent: true,
      opacity: pal.rayOpacity,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sunRays: THREE.Mesh[] = [];
  const rayCount = Math.floor(worldLen / 20);
  for (let i = 0; i < rayCount; i++) {
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set(i * 20 - 10, 0.9, -6.2 - (i % 3) * 2.4);
    ray.rotation.z = -0.22 + (i % 3) * 0.04;
    ray.scale.set(0.8 + (i % 3) * 0.28, 1, 0.8);
    ray.userData.phase = i * 1.15;
    root.add(ray);
    sunRays.push(ray);
  }

  // 3. TEXTURED ROCK CLIFFS, SCULPTED CORAL MATERIALS & SWAYING SEABED KELP
  const rockMat = track(
    new THREE.MeshStandardMaterial({
      map: rockColorTex,
      bumpMap: rockBumpTex,
      bumpScale: 0.32,
      color: 0xdbe7f0,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const coralMatA = track(
    new THREE.MeshStandardMaterial({
      color: pal.coralPrimary,
      bumpMap: rockBumpTex,
      bumpScale: 0.14,
      roughness: 0.52,
      metalness: 0.08,
      emissive: pal.coralPrimary,
      emissiveIntensity: 0.12,
    })
  );
  const coralMatB = track(
    new THREE.MeshStandardMaterial({
      color: pal.coralSecondary,
      bumpMap: rockBumpTex,
      bumpScale: 0.14,
      roughness: 0.48,
      metalness: 0.1,
      emissive: pal.coralSecondary,
      emissiveIntensity: 0.1,
    })
  );
  const coralGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.coralGlow,
      emissive: pal.coralGlow,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    })
  );

  // Distant Parallax Underwater Canyon Ridges & Seabed Reef Clusters
  const bgRockGeo = track(new THREE.DodecahedronGeometry(3.2, 1));
  const bgCrystalGeo = track(new THREE.OctahedronGeometry(0.55, 0));
  const bgRidges: THREE.Group[] = [];
  const bgRidgeCount = Math.floor(worldLen / 10.5);
  for (let i = 0; i < bgRidgeCount; i++) {
    const rx = i * 10.5 - 16;
    const hScale = 1.15 + ((i * 37) % 10) * 0.16;
    const ridgeGroup = new THREE.Group();
    ridgeGroup.position.set(rx, 0, 0);

    const rock = new THREE.Mesh(bgRockGeo, rockMat);
    rock.position.set(0, DIVE_MIN_Y - 1.35 + hScale * 0.72, -9.2 - (i % 4) * 2.2);
    rock.scale.set(1.25 + (i % 3) * 0.35, hScale, 1.0);
    rock.rotation.y = i * 0.9;
    ridgeGroup.add(rock);

    if (i % 3 === 0) {
      const crystal = new THREE.Mesh(bgCrystalGeo, coralGlowMat);
      crystal.scale.set(0.65, 2.1, 0.65);
      crystal.position.set(0, DIVE_MIN_Y - 0.1, -8.2 - (i % 3) * 1.4);
      ridgeGroup.add(crystal);
    }
    root.add(ridgeGroup);
    bgRidges.push(ridgeGroup);
  }

  // Swaying 3D Kelp / Seaweed Forest along the Seabed
  const kelpFronds: THREE.Mesh[] = [];
  const kelpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 0.85, 0.08),
    new THREE.Vector3(-0.14, 1.7, -0.06),
    new THREE.Vector3(0.12, 2.55, 0.05),
  ]);
  const kelpGeo = track(new THREE.TubeGeometry(kelpCurve, 14, 0.085, 6, false));
  const kelpMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.kelpColor,
      roughness: 0.62,
      metalness: 0.05,
      emissive: pal.kelpColor,
      emissiveIntensity: 0.14,
    })
  );
  const kelpCount = Math.floor(worldLen / 4.2);
  for (let i = 0; i < kelpCount; i++) {
    const kx = i * 4.2 - 6 + ((i * 19) % 10) * 0.18;
    const kz = i % 2 === 0 ? -3.4 - (i % 4) * 0.95 : 2.5 + (i % 2) * 0.85;
    const frond = new THREE.Mesh(kelpGeo, kelpMat);
    frond.position.set(kx, DIVE_MIN_Y - 1.75, kz);
    const sc = 0.72 + (i % 4) * 0.24;
    frond.scale.set(sc, sc * (0.95 + (i % 3) * 0.22), sc);
    frond.rotation.y = (i * 1.7) % (Math.PI * 2);
    frond.userData.phase = i * 0.85;
    root.add(frond);
    kelpFronds.push(frond);
  }

  // Graceful Mid-Ground Silhouetted Manta Rays gliding smoothly
  const mantaRays: MantaHandle[] = [];
  const mantaMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.rockColor,
      roughness: 0.45,
      metalness: 0.18,
      side: THREE.DoubleSide,
    })
  );
  const mantaWingShape = new THREE.Shape();
  mantaWingShape.moveTo(0, 0.52);
  mantaWingShape.quadraticCurveTo(0.85, 0.32, 1.55, -0.22);
  mantaWingShape.quadraticCurveTo(0.75, -0.35, 0, -0.46);
  mantaWingShape.closePath();
  const mantaWingGeo = track(
    new THREE.ExtrudeGeometry(mantaWingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    })
  );
  mantaWingGeo.rotateX(Math.PI * 0.5);
  const mantaTailGeo = track(new THREE.CylinderGeometry(0.015, 0.045, 1.5, 6));
  mantaTailGeo.rotateX(Math.PI * 0.5);

  const mantaCount = Math.max(3, Math.floor(worldLen / 46));
  for (let m = 0; m < mantaCount; m++) {
    const mg = new THREE.Group();
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 12, 10)), mantaMat);
    body.scale.set(0.85, 0.32, 1.65);
    mg.add(body);

    const leftWing = new THREE.Mesh(mantaWingGeo, mantaMat);
    mg.add(leftWing);

    const rightWing = new THREE.Mesh(mantaWingGeo, mantaMat);
    rightWing.scale.x = -1;
    mg.add(rightWing);

    const tail = new THREE.Mesh(mantaTailGeo, mantaMat);
    tail.position.set(0, 0, -1.05);
    mg.add(tail);

    // Orient gliding from right (+X) toward left (-X)
    mg.rotation.y = -Math.PI * 0.5;
    const sc = 0.85 + (m % 3) * 0.25;
    mg.scale.setScalar(sc);

    const mx = (m / mantaCount) * worldLen + 12;
    const my = -0.8 + (m % 3) * 1.45;
    const mz = -7.2 - (m % 3) * 2.2;
    mg.position.set(mx, my, mz);
    root.add(mg);

    mantaRays.push({
      group: mg,
      leftWing,
      rightWing,
      baseX: mx,
      baseY: my,
      z: mz,
      speed: 2.1 + (m % 3) * 0.55,
      phase: m * 1.9,
    });
  }

  // 4. SCULPTED PLAYABLE OBSTACLES (REEF COLUMNS, BRANCHING CORALS, JELLYFISH, NAVAL MINES)
  // Sculpted organic stalagmite profile instead of raw plain cylinder
  const spireProfile = [
    new THREE.Vector2(1.25, -0.5),
    new THREE.Vector2(1.08, -0.3),
    new THREE.Vector2(0.86, -0.05),
    new THREE.Vector2(0.76, 0.2),
    new THREE.Vector2(0.62, 0.42),
    new THREE.Vector2(0.42, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  const spireGeo = track(new THREE.LatheGeometry(spireProfile, 14));
  const stagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.24, 0.34, 0.08),
    new THREE.Vector3(0.44, 0.72, -0.04),
  ]);
  const stagGeo = track(new THREE.TubeGeometry(stagCurve, 10, 0.095, 7, false));
  const seaFanGeo = track(new THREE.CylinderGeometry(0.46, 0.14, 0.09, 10));
  const glowTipGeo = track(new THREE.OctahedronGeometry(0.3, 1));

  const buildCoralColumn = (fromY: number, tipY: number, isTop: boolean): THREE.Group => {
    const cg = new THREE.Group();
    const height = Math.max(1.2, Math.abs(tipY - fromY));
    const midY = (fromY + tipY) * 0.5;

    const col = new THREE.Mesh(spireGeo, rockMat);
    col.scale.set(1.0, height, 0.92);
    col.position.y = midY;
    if (isTop) col.rotation.z = Math.PI;
    col.castShadow = true;
    col.receiveShadow = true;
    cg.add(col);

    // Rich branching staghorn corals & layered sea-fan plates along the column
    for (let b = 0; b < 4; b++) {
      const frac = 0.22 + b * 0.22;
      const by = fromY + (tipY - fromY) * frac;
      const ang = b * 1.75 + (isTop ? 1.1 : 0.3);
      const mat = b % 2 === 0 ? coralMatA : coralMatB;

      const branch = new THREE.Mesh(stagGeo, mat);
      branch.position.set(Math.cos(ang) * 0.42, by, Math.sin(ang) * 0.42);
      branch.rotation.y = ang;
      if (isTop) branch.rotation.x = Math.PI;
      cg.add(branch);

      if (b === 1 || b === 3) {
        const fan = new THREE.Mesh(seaFanGeo, b === 1 ? coralMatB : coralMatA);
        fan.position.set(Math.cos(ang + 1.4) * 0.54, by, Math.sin(ang + 1.4) * 0.48);
        fan.rotation.z = (isTop ? -0.35 : 0.35) * Math.cos(ang);
        cg.add(fan);
      }
    }

    // Crisp bioluminescent tip polyp marking the exact clearance boundary
    const tipCrystal = new THREE.Mesh(glowTipGeo, coralGlowMat);
    tipCrystal.position.y = tipY + (isTop ? 0.14 : -0.14);
    tipCrystal.scale.set(1.08, 1.32, 1.08);
    cg.add(tipCrystal);

    return cg;
  };

  // Detailed Bioluminescent Jellyfish with scalloped bell & 8 undulating tentacles
  const jellyProfile = [
    new THREE.Vector2(0.0, 0.48),
    new THREE.Vector2(0.28, 0.45),
    new THREE.Vector2(0.52, 0.3),
    new THREE.Vector2(0.64, 0.04),
    new THREE.Vector2(0.66, -0.09),
    new THREE.Vector2(0.54, -0.15),
  ];
  const jellyBellGeo = track(new THREE.LatheGeometry(jellyProfile, 26));
  const jellyFrillGeo = track(new THREE.TorusGeometry(0.58, 0.055, 8, 26));
  const jellyBellMat = track(
    new THREE.MeshPhysicalMaterial({
      color: pal.jellyColor,
      emissive: pal.jellyColor,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.04,
      transparent: true,
      opacity: 0.7,
      clearcoat: 0.8,
      iridescence: 0.65,
    })
  );
  const jellyCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.jellyCore,
      emissive: pal.jellyCore,
      emissiveIntensity: 0.62,
      roughness: 0.22,
    })
  );
  const jellyTentMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.jellyCore,
      emissive: pal.jellyColor,
      emissiveIntensity: 0.36,
      roughness: 0.28,
    })
  );
  const jellyCoreGeo = track(new THREE.SphereGeometry(0.22, 14, 12));
  const tentacleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.35, 0.05),
    new THREE.Vector3(-0.07, -0.75, -0.04),
    new THREE.Vector3(0.05, -1.18, 0.03),
  ]);
  const tentacleGeo = track(new THREE.TubeGeometry(tentacleCurve, 12, 0.026, 6, false));

  // Heavy Riveted Naval Deep-Sea Mine + Seabed Anchor Chain
  const mineBodyGeo = track(new THREE.SphereGeometry(0.54, 22, 18));
  const mineBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x243244,
      bumpMap: rockBumpTex,
      bumpScale: 0.06,
      roughness: 0.46,
      metalness: 0.78,
    })
  );
  const mineWeldGeo = track(new THREE.TorusGeometry(0.54, 0.032, 8, 26));
  const mineSpikeGeo = track(new THREE.CylinderGeometry(0.035, 0.085, 0.34, 8));
  const mineTipGeo = track(new THREE.SphereGeometry(0.048, 8, 6));
  const mineWarnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xdc2626,
      emissiveIntensity: 0.78,
      roughness: 0.22,
    })
  );
  const mineWarnRingGeo = track(new THREE.TorusGeometry(0.3, 0.05, 10, 22));
  const chainGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 1, 6));

  const obstacles: ObstacleHandle[] = [];
  const floorAnchorY = DIVE_MIN_Y - 1.85;
  const ceilAnchorY = DIVE_MAX_Y + 2.1;

  const mineDirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0.7, 0.7, 0],
    [-0.7, 0.7, 0],
    [0.7, -0.7, 0],
    [-0.7, -0.7, 0],
  ].map(([dx, dy, dz]) => new THREE.Vector3(dx, dy, dz).normalize());
  const upAxis = new THREE.Vector3(0, 1, 0);

  const spawnObstacle = (ob: OceanObstacleSpec) => {
    const g = new THREE.Group();
    g.position.set(ob.x, 0, 0);
    const tentacles: THREE.Mesh[] = [];

    if (ob.kind === 'coral_bottom') {
      g.add(buildCoralColumn(floorAnchorY, ob.y, false));
    } else if (ob.kind === 'coral_top') {
      g.add(buildCoralColumn(ceilAnchorY, ob.y, true));
    } else if (ob.kind === 'coral_gate') {
      const bottomTip = ob.y - ob.size;
      const topTip = ob.y + ob.size;
      if (bottomTip > floorAnchorY + 0.6) {
        g.add(buildCoralColumn(floorAnchorY, bottomTip, false));
      }
      if (topTip < ceilAnchorY - 0.6) {
        g.add(buildCoralColumn(ceilAnchorY, topTip, true));
      }
    } else if (ob.kind === 'jellyfish') {
      g.position.y = ob.y;
      const bell = new THREE.Mesh(jellyBellGeo, jellyBellMat);
      g.add(bell);
      const frill = new THREE.Mesh(jellyFrillGeo, jellyCoreMat);
      frill.rotation.x = Math.PI * 0.5;
      frill.position.y = -0.1;
      g.add(frill);
      const core = new THREE.Mesh(jellyCoreGeo, jellyCoreMat);
      core.position.y = 0.08;
      g.add(core);
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const tent = new THREE.Mesh(tentacleGeo, jellyTentMat);
        tent.position.set(Math.cos(ang) * 0.3, -0.06, Math.sin(ang) * 0.3);
        tent.rotation.y = ang;
        tent.userData.phase = t * 0.78;
        g.add(tent);
        tentacles.push(tent);
      }
    } else if (ob.kind === 'mine') {
      g.position.y = ob.y;
      const body = new THREE.Mesh(mineBodyGeo, mineBodyMat);
      body.castShadow = true;
      g.add(body);

      const weld = new THREE.Mesh(mineWeldGeo, mineBodyMat);
      g.add(weld);

      mineDirs.forEach((dir) => {
        const spike = new THREE.Mesh(mineSpikeGeo, mineBodyMat);
        spike.position.copy(dir).multiplyScalar(0.62);
        spike.quaternion.setFromUnitVectors(upAxis, dir);
        g.add(spike);

        const tip = new THREE.Mesh(mineTipGeo, mineWarnMat);
        tip.position.copy(dir).multiplyScalar(0.79);
        g.add(tip);
      });

      const warnRing = new THREE.Mesh(mineWarnRingGeo, mineWarnMat);
      warnRing.position.z = 0.48;
      g.add(warnRing);
      const warnRingBack = new THREE.Mesh(mineWarnRingGeo, mineWarnMat);
      warnRingBack.position.z = -0.48;
      g.add(warnRingBack);

      const chainLen = Math.max(1, ob.y - floorAnchorY);
      const chain = new THREE.Mesh(chainGeo, mineBodyMat);
      chain.scale.set(1, chainLen, 1);
      chain.position.y = -chainLen * 0.5 - 0.45;
      g.add(chain);
    }

    root.add(g);
    obstacles.push({
      spec: ob,
      group: g,
      tentacles,
      currentY: ob.y,
      hitCooldown: 0,
    });
  };

  spec.obstacles.forEach(spawnObstacle);

  // 5. CRISP IRIDESCENT PEARLS, GOLDEN CRYSTALS & HYDRO-BOOST RINGS
  const pearlGeo = track(new THREE.SphereGeometry(0.34, 22, 18));
  const pearlMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbfe3f7,
      emissive: 0x0b7db8,
      emissiveIntensity: 0.56,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 0.85,
      iridescence: 0.75,
    })
  );
  const pearlHaloGeo = track(new THREE.TorusGeometry(0.5, 0.032, 10, 26));
  const pearlHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5ab8e8,
      emissive: 0x238bbf,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.6,
    })
  );

  const goldPearlGeo = track(new THREE.OctahedronGeometry(0.44, 1));
  const goldPearlMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6cf6c,
      emissive: 0xb56307,
      emissiveIntensity: 0.68,
      roughness: 0.18,
      metalness: 0.85,
      clearcoat: 0.85,
    })
  );
  const goldHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0be38,
      emissive: 0xc27b08,
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.8,
    })
  );

  const boostTorusGeo = track(new THREE.TorusGeometry(1.42, 0.11, 14, 36));
  const boostInnerTorusGeo = track(new THREE.TorusGeometry(1.16, 0.048, 10, 32));
  const boostMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4ccce0,
      emissive: 0x076d85,
      emissiveIntensity: 0.58,
      roughness: 0.22,
      metalness: 0.7,
    })
  );

  const pearls: PearlHandle[] = [];
  let pearlPhaseCounter = 0;

  const spawnPearl = (p: OceanPearlSpec) => {
    const g = new THREE.Group();
    g.position.set(p.x, p.y, 0);
    let orbitRing: THREE.Mesh | undefined;

    if (p.kind === 'boost_ring') {
      const ring = new THREE.Mesh(boostTorusGeo, boostMat);
      ring.rotation.y = Math.PI * 0.5;
      g.add(ring);

      const innerGlow = new THREE.Mesh(boostInnerTorusGeo, goldPearlMat);
      innerGlow.rotation.y = Math.PI * 0.5;
      g.add(innerGlow);
      orbitRing = innerGlow;
    } else if (p.kind === 'golden_pearl') {
      const orb = new THREE.Mesh(goldPearlGeo, goldPearlMat);
      g.add(orb);
      const halo = new THREE.Mesh(pearlHaloGeo, goldHaloMat);
      halo.scale.setScalar(1.25);
      g.add(halo);
      orbitRing = halo;
    } else {
      const orb = new THREE.Mesh(pearlGeo, pearlMat);
      g.add(orb);
      const halo = new THREE.Mesh(pearlHaloGeo, pearlHaloMat);
      g.add(halo);
      orbitRing = halo;
    }

    root.add(g);
    pearls.push({
      spec: p,
      group: g,
      orbitRing,
      collected: false,
      phase: pearlPhaseCounter++ * 0.7,
    });
  };

  spec.pearls.forEach(spawnPearl);

  // 6. SUNKEN ATLANTIS ARCHWAY FINISH PORTAL (hidden in Endless Mode)
  const goalPortal = new THREE.Group();
  goalPortal.position.set(spec.length, 0, 0);
  goalPortal.visible = !isEndless;

  const pillarGeo = track(new THREE.CylinderGeometry(0.45, 0.58, 11.2, 12));
  [-2.6, 2.6].forEach((pz) => {
    const pillar = new THREE.Mesh(pillarGeo, rockMat);
    pillar.position.set(0, -0.4, pz);
    pillar.castShadow = true;
    goalPortal.add(pillar);

    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.5, 0.45, 12)), coralGlowMat);
    cap.position.set(0, 4.9, pz);
    goalPortal.add(cap);
  });

  const goalRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6c83e,
      emissive: 0xb05f06,
      emissiveIntensity: 0.62,
      roughness: 0.24,
      metalness: 0.85,
    })
  );
  const goalRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.45, 0.24, 16, 48)),
    goalRingMat
  );
  goalRing.rotation.y = Math.PI * 0.5;
  goalPortal.add(goalRing);

  const goalInnerRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.85, 0.08, 12, 42)),
    boostMat
  );
  goalInnerRing.rotation.y = Math.PI * 0.5;
  goalPortal.add(goalInnerRing);

  const goalCurtain = new THREE.Mesh(
    track(new THREE.CircleGeometry(3.25, 36)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  goalCurtain.rotation.y = Math.PI * 0.5;
  goalPortal.add(goalCurtain);

  const goalLight = new THREE.PointLight(0xfbbf24, 3.2, 16, 1.8);
  goalLight.position.set(-1.6, 0, 0);
  goalPortal.add(goalLight);
  root.add(goalPortal);

  // 7. SCULPTED 3D TROPICAL FISH SCHOOLS, BUBBLES & BIOLUMINESCENT PLANKTON
  const fishShape = new THREE.Shape();
  fishShape.moveTo(-0.34, 0);
  fishShape.quadraticCurveTo(-0.1, 0.19, 0.16, 0.06);
  fishShape.lineTo(0.32, 0.17);
  fishShape.lineTo(0.24, 0);
  fishShape.lineTo(0.32, -0.17);
  fishShape.lineTo(0.16, -0.06);
  fishShape.quadraticCurveTo(-0.1, -0.19, -0.34, 0);
  const fishGeo = track(
    new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
    })
  );
  fishGeo.center();

  const fishMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x164e63,
      emissiveIntensity: 0.12,
      roughness: 0.3,
      metalness: 0.42,
    })
  );
  const fishCount = 80;
  const fishInstanced = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
  fishInstanced.frustumCulled = false;
  const fishSeeds: OceanWorldHandles['fishSeeds'] = [];
  const colA = new THREE.Color(pal.fishColorA);
  const colB = new THREE.Color(pal.fishColorB);
  for (let i = 0; i < fishCount; i++) {
    fishSeeds.push({
      x: (i / fishCount) * worldLen - 8,
      y: DIVE_MIN_Y + 0.7 + (((i * 53) % 100) / 100) * (DIVE_MAX_Y - DIVE_MIN_Y - 1.4),
      z: -3.1 - ((i * 29) % 10) * 0.85,
      speed: 2.0 + (i % 5) * 0.55,
      phase: i * 0.85,
      scale: 0.68 + (i % 4) * 0.2,
    });
    fishInstanced.setColorAt(i, i % 2 === 0 ? colA : colB);
  }
  if (fishInstanced.instanceColor) fishInstanced.instanceColor.needsUpdate = true;
  root.add(fishInstanced);

  const bubbleGeo = track(new THREE.SphereGeometry(0.08, 10, 8));
  const bubbleMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const bubbleCount = 130;
  const bubbleInstanced = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  bubbleInstanced.frustumCulled = false;
  const bubbleSeeds: OceanWorldHandles['bubbleSeeds'] = [];
  for (let i = 0; i < bubbleCount; i++) {
    bubbleSeeds.push({
      x: ((i * 17.3) % worldLen) - 8,
      y: DIVE_MIN_Y - 1 + ((i * 41) % 100) / 10,
      z: -5 + ((i * 19) % 100) / 12,
      speed: 1.0 + (i % 4) * 0.48,
      phase: i * 0.63,
      scale: 0.5 + (i % 4) * 0.34,
    });
  }
  root.add(bubbleInstanced);

  const planktonGeo = track(new THREE.OctahedronGeometry(0.052, 0));
  const planktonMat = track(
    new THREE.MeshBasicMaterial({
      color: pal.planktonColor,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const planktonCount = 120;
  const planktonInstanced = new THREE.InstancedMesh(planktonGeo, planktonMat, planktonCount);
  planktonInstanced.frustumCulled = false;
  const planktonSeeds: OceanWorldHandles['planktonSeeds'] = [];
  for (let i = 0; i < planktonCount; i++) {
    planktonSeeds.push({
      x: ((i * 23.7) % worldLen) - 8,
      y: DIVE_MIN_Y + (((i * 71) % 100) / 100) * (DIVE_MAX_Y - DIVE_MIN_Y),
      z: -4.5 + ((i * 31) % 100) / 13,
      speed: 0.45 + (i % 4) * 0.25,
      phase: i * 1.15,
    });
  }
  root.add(planktonInstanced);

  const appendChunk = (newObstacles: OceanObstacleSpec[], newPearls: OceanPearlSpec[]) => {
    newObstacles.forEach(spawnObstacle);
    newPearls.forEach(spawnPearl);
  };

  const pruneBehind = (cutoffX: number) => {
    for (let i = obstacles.length - 1; i >= 0; i--) {
      if (obstacles[i].spec.x < cutoffX) {
        root.remove(obstacles[i].group);
        obstacles.splice(i, 1);
      }
    }
    for (let i = pearls.length - 1; i >= 0; i--) {
      if (pearls[i].spec.x < cutoffX) {
        root.remove(pearls[i].group);
        pearls.splice(i, 1);
      }
    }
  };

  const recycleEnvironment = (subX: number, elapsedSec: number) => {
    if (!isEndless) return;
    // Keep seabed & water canopy seamlessly tracking submarine X with continuous UV scroll
    floorMesh.position.x = subX + 18;
    surfaceMesh.position.x = subX + 18;
    const floorRepeatPerUnit = 36 / worldLen;
    const surfRepeatPerUnit = 28 / worldLen;
    seabedTex.offset.x = (subX * floorRepeatPerUnit + elapsedSec * 0.04) % 1;
    seabedBumpTex.offset.x = seabedTex.offset.x;
    surfaceTex.offset.x = (subX * surfRepeatPerUnit + elapsedSec * 0.06) % 1;

    const minX = subX - 24;
    for (let i = 0; i < sunRays.length; i++) {
      while (sunRays[i].position.x < minX) sunRays[i].position.x += worldLen;
    }
    for (let i = 0; i < bgRidges.length; i++) {
      while (bgRidges[i].position.x < minX) bgRidges[i].position.x += worldLen;
    }
    for (let i = 0; i < kelpFronds.length; i++) {
      while (kelpFronds[i].position.x < minX) kelpFronds[i].position.x += worldLen;
    }
    for (let i = 0; i < bubbleSeeds.length; i++) {
      while (bubbleSeeds[i].x < minX) bubbleSeeds[i].x += worldLen;
    }
    for (let i = 0; i < planktonSeeds.length; i++) {
      while (planktonSeeds[i].x < minX) planktonSeeds[i].x += worldLen;
    }
  };

  const applyZoneColors = (zone: OceanZoneId) => {
    const nextPal = OCEAN_ZONE_PALETTES[zone];
    coralMatA.color.setHex(nextPal.coralPrimary);
    coralMatA.emissive.setHex(nextPal.coralPrimary);
    coralMatB.color.setHex(nextPal.coralSecondary);
    coralMatB.emissive.setHex(nextPal.coralSecondary);
    coralGlowMat.color.setHex(nextPal.coralGlow);
    coralGlowMat.emissive.setHex(nextPal.coralGlow);
    kelpMat.color.setHex(nextPal.kelpColor);
    kelpMat.emissive.setHex(nextPal.kelpColor);
    jellyBellMat.color.setHex(nextPal.jellyColor);
    jellyBellMat.emissive.setHex(nextPal.jellyColor);
    jellyCoreMat.color.setHex(nextPal.jellyCore);
    jellyCoreMat.emissive.setHex(nextPal.jellyCore);
    jellyTentMat.color.setHex(nextPal.jellyCore);
    jellyTentMat.emissive.setHex(nextPal.jellyColor);
    rayMat.color.setHex(nextPal.rayColor);
    rayMat.opacity = nextPal.rayOpacity;
    planktonMat.color.setHex(nextPal.planktonColor);
    mantaMat.color.setHex(nextPal.rockColor);
    surfaceMat.opacity = zone === 'abyss' || zone === 'volcanic' ? 0.24 : 0.38;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    fishInstanced.dispose();
    bubbleInstanced.dispose();
    planktonInstanced.dispose();
  };

  return {
    root,
    isEndless,
    worldLen,
    seabedTex,
    seabedBumpTex,
    surfaceTex,
    sunRays,
    kelpFronds,
    mantaRays,
    obstacles,
    pearls,
    goalPortal,
    goalRing,
    goalInnerRing,
    fishInstanced,
    fishSeeds,
    bubbleInstanced,
    bubbleSeeds,
    planktonInstanced,
    planktonSeeds,
    appendChunk,
    pruneBehind,
    recycleEnvironment,
    applyZoneColors,
    dispose,
  };
}
