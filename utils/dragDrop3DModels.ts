import * as THREE from 'three';
import { BiomeId, DragStageSpec, RotatingSpinner, SlidingGate } from './dragDropLevels';

export const WATER_SURFACE_Y = -4.2;

export interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunOrMoonColor: string;
  isNight: boolean;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  pathBase: string;
  pathShade: string;
  pathBorder: string;
  pathRune: string;
  pathTrimColor: number;
  slabSideColor: number;
  islandTopColor: number;
  islandRockColor: number;
  islandRockDark: number;
  seaColorA: string;
  seaColorB: string;
  seaHighlight: string;
  splashColor: number;
  foamColor: number;
  accentCrystal: number;
  hazardGlow: number;
  foliageBase: number;
  foliageMid: number;
  foliageTop: number;
  moteColor: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  valley: {
    skyTop: '#1d4ed8',
    skyMid: '#60a5fa',
    skyHorizon: '#e0f2fe',
    sunOrMoonColor: '#fef3c7',
    isNight: false,
    fogColor: 0xc9e8fb,
    fogDensity: 0.0105,
    sunColor: 0xfff2d2,
    sunIntensity: 2.55,
    hemiSky: 0x93c5fd,
    hemiGround: 0x3f6e44,
    hemiIntensity: 1.05,
    rimColor: 0xbae6fd,
    rimIntensity: 0.9,
    pathBase: '#ede3cf',
    pathShade: '#ddd0b4',
    pathBorder: '#9d845c',
    pathRune: '#f59e0b',
    pathTrimColor: 0xd9a84e,
    slabSideColor: 0x736653,
    islandTopColor: 0x45994c,
    islandRockColor: 0x6b6052,
    islandRockDark: 0x4f463c,
    seaColorA: '#0284c7',
    seaColorB: '#0d9488',
    seaHighlight: '#bae6fd',
    splashColor: 0xe0f2fe,
    foamColor: 0xe0f7fa,
    accentCrystal: 0x34d399,
    hazardGlow: 0xf97316,
    foliageBase: 0x1e6b35,
    foliageMid: 0x2f8541,
    foliageTop: 0x52b05a,
    moteColor: 0xfef08a,
  },
  crystal: {
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyHorizon: '#dcfce7',
    sunOrMoonColor: '#ffffff',
    isNight: false,
    fogColor: 0xbdeefb,
    fogDensity: 0.01,
    sunColor: 0xfff8eb,
    sunIntensity: 2.6,
    hemiSky: 0x7dd3fc,
    hemiGround: 0x246670,
    hemiIntensity: 1.12,
    rimColor: 0x67e8f9,
    rimIntensity: 1.0,
    pathBase: '#f1f7f9',
    pathShade: '#dce9ee',
    pathBorder: '#5aa6b8',
    pathRune: '#06b6d4',
    pathTrimColor: 0x22d3ee,
    slabSideColor: 0x527280,
    islandTopColor: 0xe2cfa8,
    islandRockColor: 0x586d78,
    islandRockDark: 0x3f505a,
    seaColorA: '#0284c7',
    seaColorB: '#06b6d4',
    seaHighlight: '#cffafe',
    splashColor: 0xcffafe,
    foamColor: 0xecfeff,
    accentCrystal: 0x22d3ee,
    hazardGlow: 0xf43f5e,
    foliageBase: 0x146c3a,
    foliageMid: 0x0d9488,
    foliageTop: 0x2dd4bf,
    moteColor: 0xa5f3fc,
  },
  sunset: {
    skyTop: '#431438',
    skyMid: '#c2410c',
    skyHorizon: '#fdba74',
    sunOrMoonColor: '#fde047',
    isNight: false,
    fogColor: 0xd98754,
    fogDensity: 0.011,
    sunColor: 0xffb366,
    sunIntensity: 2.7,
    hemiSky: 0xfdba74,
    hemiGround: 0x451f17,
    hemiIntensity: 0.96,
    rimColor: 0xfde047,
    rimIntensity: 1.15,
    pathBase: '#dec7ab',
    pathShade: '#c8ab8a',
    pathBorder: '#8c4e2d',
    pathRune: '#f97316',
    pathTrimColor: 0xf59e0b,
    slabSideColor: 0x5e3426,
    islandTopColor: 0xa95434,
    islandRockColor: 0x5c2e22,
    islandRockDark: 0x3f1d16,
    seaColorA: '#0c4a6e',
    seaColorB: '#b45309',
    seaHighlight: '#fde68a',
    splashColor: 0xfef3c7,
    foamColor: 0xfed7aa,
    accentCrystal: 0xf59e0b,
    hazardGlow: 0xef4444,
    foliageBase: 0x6b3419,
    foliageMid: 0x9a4a1e,
    foliageTop: 0xd97706,
    moteColor: 0xfdba74,
  },
  astral: {
    skyTop: '#070b1e',
    skyMid: '#1e1b4b',
    skyHorizon: '#4338ca',
    sunOrMoonColor: '#f8fafc',
    isNight: true,
    fogColor: 0x1a1744,
    fogDensity: 0.0105,
    sunColor: 0xc7d2fe,
    sunIntensity: 2.15,
    hemiSky: 0x818cf8,
    hemiGround: 0x1e1b4b,
    hemiIntensity: 0.95,
    rimColor: 0xc084fc,
    rimIntensity: 1.3,
    pathBase: '#e2e9f7',
    pathShade: '#cbd6ee',
    pathBorder: '#5b5fd6',
    pathRune: '#a855f7',
    pathTrimColor: 0xeab308,
    slabSideColor: 0x312a63,
    islandTopColor: 0x2e2a78,
    islandRockColor: 0x1d1a47,
    islandRockDark: 0x110e2e,
    seaColorA: '#0c1538',
    seaColorB: '#2e1f6e',
    seaHighlight: '#c4b5fd',
    splashColor: 0xe0e7ff,
    foamColor: 0xc4b5fd,
    accentCrystal: 0xc084fc,
    hazardGlow: 0xf43f5e,
    foliageBase: 0x312e81,
    foliageMid: 0x4f46e5,
    foliageTop: 0x818cf8,
    moteColor: 0xd8b4fe,
  },
};

// ---------------------------------------------------------------------------
// HIGH-RESOLUTION PROCEDURAL PBR TEXTURES (ALBEDO + BUMP + WATERFALL)
// ---------------------------------------------------------------------------

export function createBiomeSkyTexture(biome: BiomeId, maxAnisotropy = 4): THREE.CanvasTexture {
  const pal = BIOME_PALETTES[biome];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.5, pal.skyMid);
  grad.addColorStop(0.84, pal.skyHorizon);
  grad.addColorStop(1, pal.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (pal.isNight) {
    // Rich aurora waves
    const aurora = ctx.createLinearGradient(80, 100, 960, 260);
    aurora.addColorStop(0, 'rgba(56,189,248,0)');
    aurora.addColorStop(0.3, 'rgba(52,211,153,0.28)');
    aurora.addColorStop(0.65, 'rgba(192,132,252,0.32)');
    aurora.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.bezierCurveTo(280, 75, 680, 290, 1024, 145);
    ctx.lineTo(1024, 245);
    ctx.bezierCurveTo(680, 365, 280, 185, 0, 305);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 420; i++) {
      const sx = (i * 197.3) % 1024;
      const sy = (i * 73.1) % 350;
      const r = (i % 7 === 0 ? 1.9 : 0.85) + (i % 3) * 0.28;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(196,181,253,0.92)' : 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const mx = 755;
    const my = 135;
    const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
    mg.addColorStop(0, 'rgba(248,250,252,0.98)');
    mg.addColorStop(0.3, 'rgba(199,210,254,0.44)');
    mg.addColorStop(1, 'rgba(199,210,254,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 92, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sx = biome === 'sunset' ? 512 : 760;
    const sy = biome === 'sunset' ? 275 : 145;
    const sg = ctx.createRadialGradient(sx, sy, 12, sx, sy, 160);
    sg.addColorStop(0, pal.sunOrMoonColor);
    sg.addColorStop(0.32, biome === 'sunset' ? 'rgba(251,146,60,0.52)' : 'rgba(255,255,255,0.42)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 160, 0, Math.PI * 2);
    ctx.fill();

    // Soft atmospheric sunlit cloud strata
    ctx.fillStyle = biome === 'sunset' ? 'rgba(254,215,170,0.26)' : 'rgba(255,255,255,0.34)';
    for (let i = 0; i < 22; i++) {
      const cx = (i * 149 + 36) % 1024;
      const cy = 135 + (i % 5) * 38;
      const rx = 70 + (i % 3) * 34;
      const ry = 13 + (i % 2) * 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStonePathTextures(
  biome: BiomeId,
  maxAnisotropy = 4
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const pal = BIOME_PALETTES[biome];

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = pal.pathBorder;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const pad = 5;
      const bw = colW - pad * 2;
      const bh = rowH - pad * 2;

      // Subtle per-stone color variation
      const alt = (r * 3 + c * 5 + 10) % 3 === 0;
      const stoneGrad = ctx.createLinearGradient(x + pad, y + pad, x + pad + bw, y + pad + bh);
      stoneGrad.addColorStop(0, alt ? pal.pathShade : pal.pathBase);
      stoneGrad.addColorStop(1, alt ? pal.pathBase : pal.pathShade);
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(x + pad, y + pad, bw, bh);

      // Top-left sunlit bevel & bottom-right recessed shadow
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + pad, y + pad, bw, 5);
      ctx.fillRect(x + pad, y + pad, 5, bh);
      ctx.fillStyle = 'rgba(15,23,42,0.12)';
      ctx.fillRect(x + pad, y + pad + bh - 5, bw, 5);
      ctx.fillRect(x + pad + bw - 5, y + pad, 5, bh);

      // Matching bump height (bright stone face, beveled edges, dark mortar)
      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(x + pad + 2, y + pad + 2, bw - 4, bh - 4);
      bctx.strokeStyle = '#787878';
      bctx.lineWidth = 4;
      bctx.strokeRect(x + pad + 1, y + pad + 1, bw - 2, bh - 2);
    }
  }

  // Fine stone grain speckle on both albedo & bump
  for (let i = 0; i < 2400; i++) {
    const gx = (i * 97 + 13) % 512;
    const gy = (i * 173 + 29) % 512;
    const sz = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.05)';
    ctx.fillRect(gx, gy, sz, sz);
    bctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    bctx.fillRect(gx, gy, sz, sz);
  }

  // Decorative carved guild rune diamonds on stones (subtle so hero & stars pop cleanly)
  ctx.fillStyle = pal.pathRune;
  ctx.globalAlpha = 0.16;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * colW + colW * 0.5;
      const cy = r * rowH + rowH * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 11, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createSeaTextures(
  biome: BiomeId,
  maxAnisotropy = 4
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const pal = BIOME_PALETTES[biome];
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, pal.seaColorA);
  grad.addColorStop(0.5, pal.seaColorB);
  grad.addColorStop(1, pal.seaColorA);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Shimmering overlapping wave caustics + water ripple heightfield
  for (let i = 0; i < 64; i++) {
    const y = (i * 8.1) % 512;
    ctx.strokeStyle = pal.seaHighlight;
    ctx.globalAlpha = 0.08 + (i % 4) * 0.045;
    ctx.lineWidth = 2.2 + (i % 3);

    bctx.strokeStyle = i % 2 === 0 ? '#dadada' : '#4a4a4a';
    bctx.globalAlpha = 0.32;
    bctx.lineWidth = 5;

    ctx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= 512; x += 24) {
      const wy = y + Math.sin((x / 512) * Math.PI * 4 + i * 0.85) * 9;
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
  bctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 10);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 10);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createWaterfallTexture(biome: BiomeId): THREE.CanvasTexture {
  const pal = BIOME_PALETTES[biome];
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.25, pal.seaHighlight);
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(0.75, pal.seaHighlight);
  grad.addColorStop(1, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 24; i++) {
    const x = 14 + ((i * 23) % 98);
    const y = (i * 37) % 256;
    const h = 22 + (i % 4) * 14;
    ctx.fillRect(x, y, 4, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------
// COMPOSITE 14-PART GROUNDED HERO: TIỂU HIỆP SĨ (ROYAL CHIBI KNIGHT — NO WINGS!)
// ---------------------------------------------------------------------------

export type KnightAnimMode = 'grounded' | 'tumbling' | 'dazed' | 'falling';

export interface KnightHeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  groundHalo: THREE.Mesh;
  groundHaloMat: THREE.MeshBasicMaterial;
  shadowDisc: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  grabProxy: THREE.Mesh;
  updateAnimation: (
    elapsedSec: number,
    dt: number,
    isGrabbed: boolean,
    mode: KnightAnimMode,
    vx: number,
    vz: number,
    overGoal: boolean,
    errorFlash: number,
    heroY: number
  ) => boolean; // returns true on a footstep beat
}

export function createKnightHeroRig(): KnightHeroRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const HERO_SCALE = 1.26;
  const CENTER_OF_MASS_Y = 0.58 * HERO_SCALE;
  bodyPivot.position.y = CENTER_OF_MASS_Y;
  bodyPivot.rotation.order = 'YXZ';
  root.add(bodyPivot);

  // Inner mesh container scaled up 1.26x and shifted down by CENTER_OF_MASS_Y so boots rest flush at y = 0
  // when upright, while pitching/rolling rotates cleanly around the Knight's center of mass without floor clipping.
  const meshRoot = new THREE.Group();
  meshRoot.scale.setScalar(HERO_SCALE);
  meshRoot.position.y = -CENTER_OF_MASS_Y;
  bodyPivot.add(meshRoot);

  // High-contrast Royal Cobalt + Radiant Gold + Vibrant Crimson PBR palette (pops clearly on light stone!)
  const cobaltArmorMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.26,
    metalness: 0.56,
    emissive: 0x0f1f4b,
    emissiveIntensity: 0.26,
  });
  const brightSteelMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.88,
    emissive: 0x334155,
    emissiveIntensity: 0.12,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.65,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.86,
    emissive: 0xd97706,
    emissiveIntensity: 0.36,
  });
  const royalTabardMat = new THREE.MeshStandardMaterial({
    color: 0x0f2557,
    roughness: 0.68,
    metalness: 0.08,
  });
  const crimsonClothMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.54,
    metalness: 0.06,
    emissive: 0x991b1b,
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.78,
    metalness: 0.08,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.25,
    roughness: 0.08,
    metalness: 0.15,
  });

  // Crisp dark-ink inverted-hull outline material for razor-sharp figure-ground separation on bright stone
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x090f1d,
    side: THREE.BackSide,
  });

  const addSilhouetteOutline = (
    parent: THREE.Object3D,
    mesh: THREE.Mesh,
    inflate = 1.075
  ) => {
    const shell = new THREE.Mesh(mesh.geometry, outlineMat);
    shell.position.copy(mesh.position);
    shell.rotation.copy(mesh.rotation);
    shell.scale.copy(mesh.scale).multiplyScalar(inflate);
    parent.add(shell);
  };

  // 1 & 2. Articulated Striding Legs & Armored Boots (pivoted at hip y = 0.44)
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.18, 0.44, 0);

    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.28, 10), cobaltArmorMat);
    greave.position.y = -0.14;
    greave.castShadow = true;
    hip.add(greave);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldTrimMat);
    kneePad.position.set(0, -0.05, 0.05);
    hip.add(kneePad);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.35), leatherMat);
    boot.position.set(0, -0.35, 0.06);
    boot.castShadow = true;
    hip.add(boot);

    const bootCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldTrimMat);
    bootCap.scale.set(1.0, 0.72, 1.1);
    bootCap.position.set(0, -0.36, 0.19);
    hip.add(bootCap);

    return hip;
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);
  meshRoot.add(leftLeg, rightLeg);

  // 3. Sculpted Torso Cuirass & Royal Tunic Skirt (LatheGeometry)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.44;
  meshRoot.add(torsoGroup);

  const cuirassProfile = [
    new THREE.Vector2(0.33, 0.0),
    new THREE.Vector2(0.31, 0.18),
    new THREE.Vector2(0.38, 0.42),
    new THREE.Vector2(0.35, 0.56),
    new THREE.Vector2(0.23, 0.62),
  ];
  const cuirassGeo = new THREE.LatheGeometry(cuirassProfile, 16);
  const cuirass = new THREE.Mesh(cuirassGeo, cobaltArmorMat);
  cuirass.castShadow = true;
  cuirass.receiveShadow = true;
  torsoGroup.add(cuirass);
  addSilhouetteOutline(torsoGroup, cuirass, 1.07);

  // Deep royal navy tabard, golden chest emblem & belt
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.46), royalTabardMat);
  tabard.position.set(0, 0.28, 0.05);
  tabard.castShadow = true;
  torsoGroup.add(tabard);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.355, 0.11, 14), leatherMat);
  belt.position.y = 0.12;
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), goldTrimMat);
  buckle.position.set(0, 0.12, 0.33);
  torsoGroup.add(buckle);

  // Bold Cobalt & Gold Shoulder Pauldrons with dark contour shell
  [-1, 1].forEach((s) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), cobaltArmorMat);
    pauldron.scale.set(1.08, 0.88, 1.04);
    pauldron.position.set(s * 0.42, 0.5, 0);
    pauldron.castShadow = true;
    torsoGroup.add(pauldron);
    addSilhouetteOutline(torsoGroup, pauldron, 1.085);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 8, 16), goldTrimMat);
    rim.position.set(s * 0.42, 0.46, 0);
    rim.rotation.x = Math.PI * 0.5;
    torsoGroup.add(rim);
  });

  // 4. Flowing Articulated Crimson Cape (ExtrudeGeometry — grounded, NO wings!)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.56, -0.26);
  torsoGroup.add(capePivot);

  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.27, 0);
  capeShape.lineTo(0.27, 0);
  capeShape.lineTo(0.41, -0.72);
  capeShape.quadraticCurveTo(0, -0.82, -0.41, -0.72);
  capeShape.closePath();
  const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  const capeMesh = new THREE.Mesh(capeGeo, crimsonClothMat);
  capeMesh.position.z = -0.02;
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);

  // 5. Articulated Left Arm + Bold Round Heraldic Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(0.44, 0.44, 0);
  torsoGroup.add(leftArm);

  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.34, 10), cobaltArmorMat);
  lSleeve.position.y = -0.15;
  lSleeve.castShadow = true;
  leftArm.add(lSleeve);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0.16, -0.24, 0.14);
  shieldGroup.rotation.y = Math.PI * 0.32;
  const shieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.32, 0.075, 16),
    cobaltArmorMat
  );
  shieldDisc.rotation.x = Math.PI * 0.5;
  shieldDisc.castShadow = true;
  shieldGroup.add(shieldDisc);
  addSilhouetteOutline(shieldGroup, shieldDisc, 1.08);
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 20), goldTrimMat);
  shieldGroup.add(shieldRim);
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), goldTrimMat);
  shieldBoss.position.z = 0.045;
  shieldGroup.add(shieldBoss);
  leftArm.add(shieldGroup);

  // 6. Articulated Right Arm + Gleaming Short Broadsword
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.44, 0.44, 0);
  torsoGroup.add(rightArm);

  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.34, 10), cobaltArmorMat);
  rSleeve.position.y = -0.15;
  rSleeve.castShadow = true;
  rightArm.add(rSleeve);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(-0.04, -0.28, 0.14);
  swordGroup.rotation.x = Math.PI * 0.38;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.18, 8), leatherMat);
  swordGroup.add(hilt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.075), goldTrimMat);
  guard.position.y = 0.1;
  swordGroup.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.034), brightSteelMat);
  blade.position.y = 0.44;
  blade.castShadow = true;
  swordGroup.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.16, 4), brightSteelMat);
  tip.rotation.y = Math.PI * 0.25;
  tip.position.y = 0.81;
  swordGroup.add(tip);
  rightArm.add(swordGroup);

  // 7. Expressive Royal Cobalt Visored Helm + Glowing Cyan Eyes + Tall Vibrant Crimson Plume
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.02);
  torsoGroup.add(headGroup);

  const helmDome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), cobaltArmorMat);
  helmDome.scale.set(1.02, 0.98, 1.05);
  helmDome.castShadow = true;
  headGroup.add(helmDome);
  addSilhouetteOutline(headGroup, helmDome, 1.08);

  const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.048, 8, 20), goldTrimMat);
  browBand.rotation.x = Math.PI * 0.5;
  browBand.position.y = 0.06;
  headGroup.add(browBand);

  const visorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.18, 0.17), darkSteelMat);
  visorRecess.position.set(0, -0.02, 0.3);
  headGroup.add(visorRecess);

  const eyeGeo = new THREE.SphereGeometry(0.066, 10, 10);
  const leftEye = new THREE.Mesh(eyeGeo, visorGlowMat);
  leftEye.position.set(0.12, -0.02, 0.37);
  const rightEye = new THREE.Mesh(eyeGeo, visorGlowMat);
  rightEye.position.set(-0.12, -0.02, 0.37);
  headGroup.add(leftEye, rightEye);

  // Sculpted Royal Crest Plume on top of helm (vivid scarlet + golden mount, unmistakably readable from above!)
  const plumeMount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.32), goldTrimMat);
  plumeMount.position.set(0, 0.36, -0.02);
  headGroup.add(plumeMount);

  const plumeShape = new THREE.Shape();
  plumeShape.moveTo(0, 0);
  plumeShape.quadraticCurveTo(0.08, 0.38, -0.2, 0.48);
  plumeShape.quadraticCurveTo(-0.54, 0.38, -0.6, -0.06);
  plumeShape.quadraticCurveTo(-0.28, 0.12, 0, 0);
  const plumeGeo = new THREE.ExtrudeGeometry(plumeShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  });
  plumeGeo.rotateY(Math.PI * 0.5);
  plumeGeo.translate(-0.06, 0.3, 0.05);
  const plumeMesh = new THREE.Mesh(plumeGeo, crimsonClothMat);
  plumeMesh.castShadow = true;
  headGroup.add(plumeMesh);
  addSilhouetteOutline(headGroup, plumeMesh, 1.07);

  // 8. Dedicated Subtle Hero Key/Fill Light so Knight always gleams clearly across all biomes & shadows
  const heroLight = new THREE.PointLight(0xfffbeb, 2.2, 4.8, 2);
  heroLight.position.set(0, 2.45, 0.55);
  root.add(heroLight);

  // 9. Sleek Overhead Golden Diamond Locator (helps eye instantly spot Knight on wide 3D maps)
  const pointerGroup = new THREE.Group();
  pointerGroup.position.set(0, 2.55, 0);
  const pointerGeo = new THREE.OctahedronGeometry(0.2, 0);
  const pointerMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
  });
  const pointerCore = new THREE.Mesh(pointerGeo, pointerMat);
  pointerCore.scale.set(0.85, 1.25, 0.85);
  pointerGroup.add(pointerCore);
  addSilhouetteOutline(pointerGroup, pointerCore, 1.22);
  root.add(pointerGroup);

  // 10. Strong Contact Shadow + Dual-Layer Contrast Ground Ring directly around Knight's boots
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  sg.addColorStop(0, 'rgba(9,15,29,0.74)');
  sg.addColorStop(0.58, 'rgba(9,15,29,0.34)');
  sg.addColorStop(1, 'rgba(9,15,29,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.86,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), shadowMat);
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.035;
  root.add(shadowDisc);

  // Dark contrast border ring underneath the glowing gold halo (ensures visibility on bright white Crystal tiles!)
  const groundHaloUnderMat = new THREE.MeshBasicMaterial({
    color: 0x090f1d,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const groundHaloUnder = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.86, 36),
    groundHaloUnderMat
  );
  groundHaloUnder.rotation.x = -Math.PI * 0.5;
  groundHaloUnder.position.y = 0.052;
  root.add(groundHaloUnder);

  const groundHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const groundHalo = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.79, 36), groundHaloMat);
  groundHalo.rotation.x = -Math.PI * 0.5;
  groundHalo.position.y = 0.062;
  root.add(groundHalo);

  // 11. Generous Invisible Grab Hit-Sphere on Layer 1
  const grabProxy = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  grabProxy.position.y = 1.0;
  grabProxy.layers.set(1);
  root.add(grabProxy);

  let smoothYaw = Math.PI * 0.5;
  let walkPhase = 0;
  let prevStepHalf = 0;
  let tumbleAngleX = 0;
  let tumbleAngleZ = 0;

  const updateAnimation = (
    elapsedSec: number,
    dt: number,
    isGrabbed: boolean,
    mode: KnightAnimMode,
    vx: number,
    vz: number,
    overGoal: boolean,
    errorFlash: number,
    heroY: number
  ): boolean => {
    const speed = Math.hypot(vx, vz);
    let footstepFired = false;

    if (mode === 'tumbling') {
      // Face direction of rolling motion so pitching around local X rolls along travel axis!
      if (speed > 0.25) {
        const targetYaw = Math.atan2(vx, vz);
        let deltaYaw = targetYaw - smoothYaw;
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        smoothYaw += deltaYaw * (1 - Math.exp(-16 * dt));
      }
      tumbleAngleX += dt * Math.max(4.8, speed * 2.15);
      tumbleAngleZ += dt * 3.1;

      bodyPivot.position.y = 0.64;
      bodyPivot.rotation.y = smoothYaw;
      bodyPivot.rotation.x = tumbleAngleX;
      bodyPivot.rotation.z = Math.sin(tumbleAngleZ) * 0.28;

      const flail = Math.sin(elapsedSec * 22);
      leftLeg.rotation.x = 0.35 + flail * 0.5;
      rightLeg.rotation.x = 0.35 - flail * 0.5;
      leftArm.rotation.x = -0.95 + flail * 0.55;
      rightArm.rotation.x = -0.95 - flail * 0.55;
      capePivot.rotation.x = 0.65;

      // Project contact shadow down onto the stone floor while bouncing/rolling above it
      groundHalo.visible = false;
      groundHaloUnder.visible = false;
      pointerGroup.visible = false;
      shadowDisc.visible = true;
      shadowDisc.position.y = -Math.max(0, heroY) + 0.035;
      shadowMat.opacity = Math.max(0.28, 0.86 - Math.max(0, heroY) * 0.35);
      const shadowScale = Math.max(0.65, 1.0 - Math.max(0, heroY) * 0.22);
      shadowDisc.scale.setScalar(shadowScale);
      return false;
    }

    if (mode === 'dazed') {
      // Sprawled flat on the flagstones with a dizzy wobble before getting back up
      const normX = Math.atan2(Math.sin(tumbleAngleX), Math.cos(tumbleAngleX));
      tumbleAngleX = THREE.MathUtils.damp(normX, Math.PI * 0.5, 12, dt);

      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0.44, 12, dt);
      bodyPivot.rotation.y = smoothYaw;
      bodyPivot.rotation.x = tumbleAngleX;
      bodyPivot.rotation.z = Math.sin(elapsedSec * 15) * 0.14;

      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0.18, 10, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, -0.16, 10, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -1.15, 10, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, -0.85, 10, dt);
      capePivot.rotation.x = THREE.MathUtils.damp(capePivot.rotation.x, 0.18, 10, dt);

      groundHalo.visible = false;
      groundHaloUnder.visible = false;
      pointerGroup.visible = false;
      shadowDisc.visible = true;
      shadowDisc.position.y = 0.035;
      shadowMat.opacity = 0.8;
      shadowDisc.scale.setScalar(1.12);
      return false;
    }

    if (mode === 'falling') {
      // Frantic flailing arms/legs & tumbling body as Knight drops off the ledge into the water!
      tumbleAngleX += dt * 7.2;
      tumbleAngleZ += dt * 4.5;
      bodyPivot.position.y = 0.64;
      bodyPivot.rotation.y = smoothYaw;
      bodyPivot.rotation.x = tumbleAngleX;
      bodyPivot.rotation.z = Math.sin(tumbleAngleZ) * 0.65;

      const flail = Math.sin(elapsedSec * 28);
      leftLeg.rotation.x = flail * 0.95;
      rightLeg.rotation.x = -flail * 0.95;
      leftArm.rotation.x = -1.6 + flail * 0.7;
      rightArm.rotation.x = -1.6 - flail * 0.7;
      capePivot.rotation.x = 1.15;

      groundHalo.visible = false;
      groundHaloUnder.visible = false;
      pointerGroup.visible = false;
      shadowDisc.visible = false;
      return false;
    }

    // Grounded recovery
    tumbleAngleX = 0;
    tumbleAngleZ = 0;
    groundHalo.visible = true;
    groundHaloUnder.visible = true;
    pointerGroup.visible = true;
    shadowDisc.visible = heroY > -0.15;
    shadowDisc.position.y = 0.035;
    shadowMat.opacity = 0.86;
    shadowDisc.scale.setScalar(1.0);

    // Floating overhead diamond locator animation (bold when waiting to grab, compact while dragging)
    pointerGroup.rotation.y = elapsedSec * 2.4;
    if (isGrabbed) {
      pointerGroup.position.y = 2.45 + Math.sin(elapsedSec * 6) * 0.05;
      pointerGroup.scale.setScalar(0.62);
      pointerMat.color.setHex(overGoal ? 0x34d399 : 0xfef08a);
      pointerMat.opacity = 0.82;
    } else {
      pointerGroup.position.y = 2.6 + Math.sin(elapsedSec * 4.2) * 0.14;
      pointerGroup.scale.setScalar(1.0);
      pointerMat.color.setHex(0xfde047);
      pointerMat.opacity = 0.96;
    }

    // Smooth yaw facing direction of walking/running
    if (speed > 0.25) {
      const targetYaw = Math.atan2(vx, vz);
      let deltaYaw = targetYaw - smoothYaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      smoothYaw += deltaYaw * (1 - Math.exp(-15 * dt));
    }
    bodyPivot.rotation.y = smoothYaw;

    // Grounded running stride cycle (boots stay firmly on the stone path!)
    const isRunning = speed > 0.35;
    if (isRunning) {
      walkPhase += dt * Math.min(22, 7.5 + speed * 1.45);
      const stepHalf = Math.floor(walkPhase / Math.PI);
      if (stepHalf !== prevStepHalf) {
        prevStepHalf = stepHalf;
        footstepFired = true;
      }

      const stride = Math.sin(walkPhase);
      const bounce = Math.abs(Math.cos(walkPhase)) * 0.12;
      bodyPivot.position.y = CENTER_OF_MASS_Y + bounce;
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        Math.min(0.24, speed * 0.024),
        12,
        dt
      );
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, stride * 0.07, 14, dt);

      leftLeg.rotation.x = stride * 0.78;
      rightLeg.rotation.x = -stride * 0.78;
      leftArm.rotation.x = -stride * 0.55;
      rightArm.rotation.x = stride * 0.65;
      capePivot.rotation.x = THREE.MathUtils.damp(
        capePivot.rotation.x,
        0.38 + Math.min(0.65, speed * 0.06) + Math.sin(walkPhase * 2) * 0.08,
        10,
        dt
      );
    } else {
      // Standing idle breathing on solid stone
      const idleBreath = Math.sin(elapsedSec * 3.0) * 0.025;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, CENTER_OF_MASS_Y, 12, dt);
      torsoGroup.position.y = 0.44 + idleBreath;
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0, 12, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, 0, 12, dt);
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0, 14, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0, 14, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -0.1, 12, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, -0.15, 12, dt);
      capePivot.rotation.x = THREE.MathUtils.damp(
        capePivot.rotation.x,
        0.12 + Math.sin(elapsedSec * 2.5) * 0.05,
        8,
        dt
      );
    }

    // Dual-layer high-contrast ground selection ring visual state
    let haloScale = 1.0;
    if (errorFlash > 0.01) {
      groundHaloMat.color.setHex(0xf43f5e);
      groundHaloMat.opacity = 0.98;
      haloScale = 1.22;
    } else if (overGoal) {
      groundHaloMat.color.setHex(0x34d399);
      groundHaloMat.opacity = 0.98;
      haloScale = 1.14 + Math.sin(elapsedSec * 12) * 0.09;
    } else if (isGrabbed) {
      groundHaloMat.color.setHex(0xfef08a);
      groundHaloMat.opacity = 0.96;
      haloScale = 1.06 + Math.sin(elapsedSec * 8) * 0.04;
    } else {
      groundHaloMat.color.setHex(0xfacc15);
      groundHaloMat.opacity = 0.85 + Math.sin(elapsedSec * 4) * 0.12;
      haloScale = 1.0 + Math.sin(elapsedSec * 4) * 0.07;
    }
    groundHalo.scale.setScalar(haloScale);
    groundHaloUnder.scale.setScalar(haloScale);

    return footstepFired;
  };

  return {
    root,
    bodyPivot,
    groundHalo,
    groundHaloMat,
    shadowDisc,
    shadowMat,
    grabProxy,
    updateAnimation,
  };
}

// ---------------------------------------------------------------------------
// UPGRADED HIGH-CRAFT STAGE ARCHITECTURE, WATERFALLS, ARCHES & SCENERY
// ---------------------------------------------------------------------------

export interface GoalAltarHandles {
  root: THREE.Group;
  crystal: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  pointLight: THREE.PointLight;
}

export interface DynamicStageHandles {
  root: THREE.Group;
  goalAltar: GoalAltarHandles;
  slidingGateMeshes: Array<{ group: THREE.Group; spec: SlidingGate }>;
  spinnerMeshes: Array<{ rotor: THREE.Group; spec: RotatingSpinner }>;
  starMeshes: Array<{
    group: THREE.Group;
    x: number;
    z: number;
    collected: boolean;
    baseY: number;
    phase: number;
  }>;
  seaMesh: THREE.Mesh;
  seaTex: THREE.CanvasTexture;
  seaBumpTex: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  foamRings: THREE.Mesh[];
  motes: THREE.InstancedMesh;
  moteSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number }>;
  clouds: THREE.Group[];
  dispose: () => void;
}

function createStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  const outerR = 0.42;
  const innerR = 0.19;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI * 0.5;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function buildStageWorld(
  spec: DragStageSpec,
  maxAnisotropy: number
): DynamicStageHandles {
  const pal = BIOME_PALETTES[spec.biome];
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const stoneTextures = createStonePathTextures(spec.biome, maxAnisotropy);
  const pathTex = track(stoneTextures.map);
  const pathBumpTex = track(stoneTextures.bumpMap);

  const seaTextures = createSeaTextures(spec.biome, maxAnisotropy);
  const seaTex = track(seaTextures.map);
  const seaBumpTex = track(seaTextures.bumpMap);

  const waterfallTex = track(createWaterfallTexture(spec.biome));

  // Shared high-craft PBR materials
  const slabSideMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.slabSideColor,
      roughness: 0.84,
      metalness: 0.1,
      bumpMap: pathBumpTex,
      bumpScale: 0.05,
    })
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.pathTrimColor,
      roughness: 0.26,
      metalness: 0.78,
      emissive: pal.pathTrimColor,
      emissiveIntensity: 0.16,
    })
  );
  const rockMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.islandRockColor,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const rockDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.islandRockDark,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  const islandTopMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.islandTopColor,
      roughness: 0.8,
      metalness: 0.02,
    })
  );
  const crystalMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.accentCrystal,
      emissive: pal.accentCrystal,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.35,
    })
  );
  const hazardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.78,
    })
  );
  const hazardGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: pal.hazardGlow,
      emissive: pal.hazardGlow,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.32,
    })
  );
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    })
  );
  const foamMat = track(
    new THREE.MeshBasicMaterial({
      color: pal.foamColor,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const foamRingGeo = track(new THREE.RingGeometry(0.95, 1.48, 24));
  const foamRings: THREE.Mesh[] = [];

  const addWaterFoamRing = (x: number, z: number, scale: number) => {
    const ring = new THREE.Mesh(foamRingGeo, foamMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(x, WATER_SURFACE_Y + 0.06, z);
    ring.scale.setScalar(scale);
    ring.userData.baseScale = scale;
    ring.userData.phase = (x * 0.37 + z * 0.53);
    root.add(ring);
    foamRings.push(ring);
  };

  // 1. EXPANSIVE PHYSICAL CLEARCOAT REFLECTIVE SEA BELOW THE CITADEL
  const seaGeo = track(new THREE.PlaneGeometry(180, 180));
  const seaMat = track(
    new THREE.MeshPhysicalMaterial({
      map: seaTex,
      bumpMap: seaBumpTex,
      bumpScale: 0.14,
      roughness: spec.biome === 'sunset' ? 0.24 : 0.14,
      metalness: spec.biome === 'astral' ? 0.42 : 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      emissive: spec.biome === 'sunset' ? 0x451a03 : spec.biome === 'astral' ? 0x1e1b4b : 0x042f46,
      emissiveIntensity: spec.biome === 'sunset' ? 0.38 : 0.22,
    })
  );
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.rotation.x = -Math.PI * 0.5;
  seaMesh.position.y = WATER_SURFACE_Y;
  seaMesh.receiveShadow = true;
  root.add(seaMesh);

  // 2. ELEVATED ARCHITECTURAL STONE PATHWAYS WITH BUMP-MAPPED FLAGSTONES & CORBEL SUPPORTS
  const rockPillarGeo = track(new THREE.CylinderGeometry(0.68, 1.48, 4.5, 8));
  const pillarCapGeo = track(new THREE.CylinderGeometry(0.92, 0.72, 0.48, 8));

  spec.segments.forEach((seg, idx) => {
    const repX = Math.max(1, seg.w / 3.0);
    const repZ = Math.max(1, seg.d / 3.0);

    const segTex = track(pathTex.clone());
    segTex.needsUpdate = true;
    segTex.repeat.set(repX, repZ);

    const segBump = track(pathBumpTex.clone());
    segBump.needsUpdate = true;
    segBump.repeat.set(repX, repZ);

    const topMat = track(
      new THREE.MeshStandardMaterial({
        map: segTex,
        bumpMap: segBump,
        bumpScale: 0.085,
        roughness: 0.64,
        metalness: 0.08,
      })
    );

    const slabGeo = track(new THREE.BoxGeometry(seg.w, 0.76, seg.d));
    const yOff = -0.38 + idx * 0.0025;
    const slabMesh = new THREE.Mesh(slabGeo, [
      slabSideMat,
      slabSideMat,
      topMat,
      slabSideMat,
      slabSideMat,
      slabSideMat,
    ]);
    slabMesh.position.set(seg.x, yOff, seg.z);
    slabMesh.receiveShadow = true;
    slabMesh.castShadow = true;
    root.add(slabMesh);

    // Sculpted gilded stone coping rim framing the slab edge
    const trimGeo = track(new THREE.BoxGeometry(seg.w + 0.2, 0.17, seg.d + 0.2));
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.set(seg.x, -0.14 + idx * 0.0025, seg.z);
    trimMesh.receiveShadow = true;
    root.add(trimMesh);

    // Lower stone plinth bevel
    const underGeo = track(new THREE.BoxGeometry(seg.w - 0.18, 0.26, seg.d - 0.18));
    const underMesh = new THREE.Mesh(underGeo, rockDarkMat);
    underMesh.position.set(seg.x, -0.84 + idx * 0.0025, seg.z);
    root.add(underMesh);

    // Architectural masonry columns descending into the shimmering water + surf foam collars
    const supportCount = Math.max(1, Math.floor(Math.max(seg.w, seg.d) / 6.0));
    for (let s = 0; s < supportCount; s++) {
      const frac = supportCount === 1 ? 0 : s / (supportCount - 1) - 0.5;
      const sx = seg.w >= seg.d ? seg.x + frac * (seg.w * 0.65) : seg.x;
      const sz = seg.d > seg.w ? seg.z + frac * (seg.d * 0.65) : seg.z;
      const sc = Math.min(1.45, Math.max(0.72, Math.min(seg.w, seg.d) * 0.34));

      const col = new THREE.Mesh(rockPillarGeo, rockMat);
      col.position.set(sx, -2.95, sz);
      col.rotation.y = (idx + s) * 1.1;
      col.scale.set(sc, 1, sc);
      root.add(col);

      const cap = new THREE.Mesh(pillarCapGeo, slabSideMat);
      cap.position.set(sx, -1.0, sz);
      cap.scale.set(sc, 1, sc);
      root.add(cap);

      addWaterFoamRing(sx, sz, sc * 1.28);
    }
  });

  // Helper: Ornate Brass & Crystal Lantern Post
  const postPoleGeo = track(new THREE.CylinderGeometry(0.055, 0.075, 1.35, 8));
  const postLanternGeo = track(new THREE.OctahedronGeometry(0.16, 0));
  const postCapGeo = track(new THREE.ConeGeometry(0.22, 0.16, 6));
  const buildLanternPost = (x: number, z: number) => {
    const lg = new THREE.Group();
    lg.position.set(x, 0.04, z);
    const pole = new THREE.Mesh(postPoleGeo, hazardMat);
    pole.position.y = 0.67;
    pole.castShadow = true;
    lg.add(pole);
    const orb = new THREE.Mesh(postLanternGeo, lanternGlowMat);
    orb.position.y = 1.44;
    lg.add(orb);
    const cap = new THREE.Mesh(postCapGeo, trimMat);
    cap.position.y = 1.66;
    lg.add(cap);
    return lg;
  };

  // 3. START PAD (ROYAL STONE LAUNCH DAIS + TWIN LANTERNS)
  const startGroup = new THREE.Group();
  startGroup.position.set(spec.start.x, 0, spec.start.z);
  const startBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(spec.start.radius, spec.start.radius + 0.24, 0.84, 8)),
    slabSideMat
  );
  startBase.position.y = -0.38;
  startBase.receiveShadow = true;
  startBase.castShadow = true;
  startGroup.add(startBase);

  const startTop = new THREE.Mesh(
    track(new THREE.CylinderGeometry(spec.start.radius * 0.92, spec.start.radius * 0.94, 0.08, 8)),
    track(
      new THREE.MeshStandardMaterial({
        map: pathTex,
        bumpMap: pathBumpTex,
        bumpScale: 0.06,
        roughness: 0.56,
        metalness: 0.12,
      })
    )
  );
  startTop.position.y = 0.04;
  startTop.receiveShadow = true;
  startGroup.add(startTop);

  const startRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(spec.start.radius * 0.87, 0.08, 8, 24)),
    trimMat
  );
  startRing.rotation.x = Math.PI * 0.5;
  startRing.position.y = 0.09;
  startGroup.add(startRing);

  // Decorative outer lantern posts behind start dais
  startGroup.add(buildLanternPost(-spec.start.radius * 0.72, -spec.start.radius * 0.72));
  startGroup.add(buildLanternPost(-spec.start.radius * 0.72, spec.start.radius * 0.72));

  const startUnder = new THREE.Mesh(rockPillarGeo, rockMat);
  startUnder.position.y = -2.9;
  startUnder.scale.set(1.25, 1, 1.25);
  startGroup.add(startUnder);
  addWaterFoamRing(spec.start.x, spec.start.z, 1.65);
  root.add(startGroup);

  // 4. GOAL SANCTUARY ALTAR (MONUMENTAL STONE ARCHWAY + SUN CRYSTAL + WARM POINTLIGHT)
  const goalGroup = new THREE.Group();
  goalGroup.position.set(spec.goal.x, 0, spec.goal.z);

  const goalBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(spec.goal.radius, spec.goal.radius + 0.28, 0.88, 8)),
    slabSideMat
  );
  goalBase.position.y = -0.4;
  goalBase.receiveShadow = true;
  goalBase.castShadow = true;
  goalGroup.add(goalBase);

  const goalUnder = new THREE.Mesh(rockPillarGeo, rockMat);
  goalUnder.position.y = -2.9;
  goalUnder.scale.set(1.35, 1, 1.35);
  goalGroup.add(goalUnder);
  addWaterFoamRing(spec.goal.x, spec.goal.z, 1.78);

  const goalStep = new THREE.Mesh(
    track(new THREE.CylinderGeometry(spec.goal.radius * 0.88, spec.goal.radius * 0.96, 0.12, 8)),
    trimMat
  );
  goalStep.position.y = 0.08;
  goalStep.receiveShadow = true;
  goalGroup.add(goalStep);

  // Grand Stone Archway framing the Goal Sanctuary
  const archPillarGeo = track(new THREE.CylinderGeometry(0.18, 0.24, 2.55, 8));
  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(archPillarGeo, slabSideMat);
    col.position.set(0.32, 1.35, side * (spec.goal.radius * 0.86));
    col.castShadow = true;
    goalGroup.add(col);

    const colRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.05, 8, 12)), trimMat);
    colRing.rotation.x = Math.PI * 0.5;
    colRing.position.set(0.32, 2.55, side * (spec.goal.radius * 0.86));
    goalGroup.add(colRing);
  });

  const archCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(spec.goal.radius * 0.86, 0.18, 10, 20, Math.PI)),
    slabSideMat
  );
  archCurve.rotation.y = Math.PI * 0.5;
  archCurve.position.set(0.32, 2.55, 0);
  archCurve.castShadow = true;
  goalGroup.add(archCurve);

  const archKeystone = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.28, 0)), crystalMat);
  archKeystone.position.set(0.32, 2.55 + spec.goal.radius * 0.86, 0);
  goalGroup.add(archKeystone);

  // Levitating Golden Sun Crystal
  const goalCrystal = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.45, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.15,
        roughness: 0.1,
        metalness: 0.82,
      })
    )
  );
  goalCrystal.scale.set(0.85, 1.35, 0.85);
  goalCrystal.position.y = 1.6;
  goalCrystal.castShadow = true;
  goalGroup.add(goalCrystal);

  // Dedicated Warm PointLight illuminating the sanctuary stones & Knight on approach
  const goalLight = new THREE.PointLight(0xfde047, 4.5, 9.5, 1.8);
  goalLight.position.set(0, 2.1, 0);
  goalGroup.add(goalLight);

  const beaconMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beaconMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(spec.goal.radius * 0.62, spec.goal.radius * 0.76, 3.8, 20, 1, true)),
    beaconMat
  );
  beaconMesh.position.y = 1.95;
  goalGroup.add(beaconMesh);

  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const ringMesh = new THREE.Mesh(
    track(new THREE.RingGeometry(spec.goal.radius * 0.54, spec.goal.radius * 0.74, 32)),
    ringMat
  );
  ringMesh.rotation.x = -Math.PI * 0.5;
  ringMesh.position.y = 0.16;
  goalGroup.add(ringMesh);

  root.add(goalGroup);

  const goalAltar: GoalAltarHandles = {
    root: goalGroup,
    crystal: goalCrystal,
    beaconMat,
    ringMat,
    ringMesh,
    pointLight: goalLight,
  };

  // 5. STATIC ANCIENT OBSTACLE PILLARS
  spec.pillars.forEach((p) => {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0.02, p.z);

    const plinth = new THREE.Mesh(
      track(new THREE.CylinderGeometry(p.radius * 0.94, p.radius * 1.04, 0.36, 8)),
      slabSideMat
    );
    plinth.position.y = 0.18;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pg.add(plinth);

    const shaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(p.radius * 0.68, p.radius * 0.78, 1.55, 8)),
      hazardMat
    );
    shaft.position.y = 1.05;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pg.add(shaft);

    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(p.radius * 0.75, 0.075, 8, 16)),
      hazardGlowMat
    );
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 1.15;
    pg.add(band);

    const topper = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(p.radius * 0.44, 0)),
      hazardGlowMat
    );
    topper.position.y = 2.08;
    topper.castShadow = true;
    pg.add(topper);

    root.add(pg);
  });

  // 6. SLIDING GUARDIAN GATES (WITH EMBEDDED TRACK RAILS)
  const slidingGateMeshes: Array<{ group: THREE.Group; spec: SlidingGate }> = [];
  spec.gates.forEach((g) => {
    const railLen = Math.hypot(g.x2 - g.x1, g.z2 - g.z1) + Math.max(g.halfW, g.halfD) * 1.2;
    const railAngle = Math.atan2(g.x2 - g.x1, g.z2 - g.z1);
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.06, railLen)), hazardMat);
    rail.position.set((g.x1 + g.x2) * 0.5, 0.04, (g.z1 + g.z2) * 0.5);
    rail.rotation.y = railAngle;
    root.add(rail);

    const gg = new THREE.Group();
    const block = new THREE.Mesh(
      track(new THREE.BoxGeometry(g.halfW * 2, 1.08, g.halfD * 2)),
      hazardMat
    );
    block.position.y = 0.56;
    block.castShadow = true;
    block.receiveShadow = true;
    gg.add(block);

    const glowCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(g.halfW * 1.72, 0.14, g.halfD * 1.72)),
      hazardGlowMat
    );
    glowCap.position.y = 1.14;
    gg.add(glowCap);

    const trimBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(g.halfW * 2.1, 0.12, g.halfD * 2.1)),
      trimMat
    );
    trimBand.position.y = 0.56;
    gg.add(trimBand);

    gg.position.set(g.x1, 0.02, g.z1);
    root.add(gg);
    slidingGateMeshes.push({ group: gg, spec: g });
  });

  // 7. ROTATING RUNE-BLADE SPINNERS
  const spinnerMeshes: Array<{ rotor: THREE.Group; spec: RotatingSpinner }> = [];
  spec.spinners.forEach((sp) => {
    const baseGroup = new THREE.Group();
    baseGroup.position.set(sp.x, 0.02, sp.z);

    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.68, 1.2, 12)), hazardMat);
    hub.position.y = 0.6;
    hub.castShadow = true;
    hub.receiveShadow = true;
    baseGroup.add(hub);

    const hubCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.32, 0)), hazardGlowMat);
    hubCore.position.y = 1.4;
    baseGroup.add(hubCore);

    const rotor = new THREE.Group();
    rotor.position.y = 0.72;

    const addBar = (angleOffset: number) => {
      const barGroup = new THREE.Group();
      barGroup.rotation.y = angleOffset;

      const beam = new THREE.Mesh(
        track(new THREE.BoxGeometry(sp.armLength * 2, 0.24, sp.armHalfWidth * 1.6)),
        hazardMat
      );
      beam.castShadow = true;
      barGroup.add(beam);

      const glowStrip = new THREE.Mesh(
        track(new THREE.BoxGeometry(sp.armLength * 1.94, 0.09, sp.armHalfWidth * 1.95)),
        hazardGlowMat
      );
      glowStrip.position.y = 0.14;
      barGroup.add(glowStrip);

      [-sp.armLength, sp.armLength].forEach((endX) => {
        const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.26, 0)), trimMat);
        orb.position.set(endX, 0.06, 0);
        barGroup.add(orb);
      });

      rotor.add(barGroup);
    };

    addBar(0);
    if (sp.arms === 4) addBar(Math.PI * 0.5);

    baseGroup.add(rotor);
    root.add(baseGroup);
    spinnerMeshes.push({ rotor, spec: sp });
  });

  // 8. COLLECTIBLE GOLDEN STAR SHARDS
  const starGeo = track(createStarGeometry());
  const starMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.14,
      metalness: 0.88,
    })
  );
  const starRingGeo = track(new THREE.RingGeometry(0.32, 0.42, 20));
  const starRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const starMeshes: DynamicStageHandles['starMeshes'] = [];
  spec.stars.forEach((st, idx) => {
    const sg = new THREE.Group();
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.castShadow = true;
    sg.add(starMesh);

    const floorRing = new THREE.Mesh(starRingGeo, starRingMat);
    floorRing.rotation.x = -Math.PI * 0.5;
    floorRing.position.y = -0.82;
    sg.add(floorRing);

    const baseY = 0.92;
    sg.position.set(st.x, baseY, st.z);
    root.add(sg);

    starMeshes.push({
      group: sg,
      x: st.x,
      z: st.z,
      collected: false,
      baseY,
      phase: idx * 1.15,
    });
  });

  // 9. SURROUNDING MULTI-TIERED ISLANDS, 3-TIER TREES, BOULDERS & CASCADING WATERFALLS
  const scenicCoords = [
    { x: -16.8, z: -11.4, r: 4.5, y: -0.5, waterfall: true },
    { x: -6.2, z: -14.0, r: 4.0, y: -0.8, waterfall: false },
    { x: 5.8, z: -13.6, r: 4.4, y: -0.3, waterfall: true },
    { x: 17.0, z: -10.8, r: 4.8, y: -0.6, waterfall: false },
    { x: -19.0, z: 0.6, r: 4.0, y: -1.0, waterfall: false },
    { x: 19.0, z: 1.0, r: 4.2, y: -0.8, waterfall: false },
    { x: -15.8, z: 11.4, r: 4.3, y: -1.1, waterfall: false },
    { x: -4.2, z: 12.8, r: 3.6, y: -1.2, waterfall: false },
    { x: 6.4, z: 12.4, r: 3.8, y: -1.1, waterfall: false },
    { x: 16.2, z: 10.6, r: 4.1, y: -1.0, waterfall: false },
    { x: -25.0, z: -19.0, r: 6.6, y: 0.2, waterfall: true },
    { x: 25.0, z: -18.5, r: 6.8, y: 0.4, waterfall: false },
    { x: 0.0, z: -22.0, r: 6.2, y: 0.6, waterfall: true },
  ];

  const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.26, 1.15, 7));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }));
  const cone1Geo = track(new THREE.ConeGeometry(1.05, 1.45, 7));
  const cone2Geo = track(new THREE.ConeGeometry(0.8, 1.35, 7));
  const cone3Geo = track(new THREE.ConeGeometry(0.54, 1.1, 7));
  const folBaseMat = track(new THREE.MeshStandardMaterial({ color: pal.foliageBase, roughness: 0.8 }));
  const folMidMat = track(new THREE.MeshStandardMaterial({ color: pal.foliageMid, roughness: 0.76 }));
  const folTopMat = track(new THREE.MeshStandardMaterial({ color: pal.foliageTop, roughness: 0.72 }));
  const boulderGeo = track(new THREE.DodecahedronGeometry(0.62, 0));
  const crystalSpireGeo = track(new THREE.ConeGeometry(0.54, 2.55, 6));
  const waterfallMat = track(
    new THREE.MeshBasicMaterial({
      map: waterfallTex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  scenicCoords.forEach((isl, idx) => {
    const ig = new THREE.Group();
    ig.position.set(isl.x, isl.y, isl.z);

    // Layered rocky cliff strata descending below sea surface
    const cliffUpper = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r, isl.r * 0.78, 2.1, 8)),
      rockMat
    );
    cliffUpper.position.y = -1.05;
    cliffUpper.rotation.y = idx * 0.7;
    ig.add(cliffUpper);

    const cliffLower = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r * 0.82, isl.r * 0.96, 3.2, 8)),
      rockDarkMat
    );
    cliffLower.position.y = -3.4;
    cliffLower.rotation.y = idx * 0.7 + 0.35;
    ig.add(cliffLower);

    // Lush biome island terrace cap + stepped mini-plateau
    const cap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r * 1.03, isl.r * 0.99, 0.54, 8)),
      islandTopMat
    );
    cap.position.y = 0.24;
    cap.receiveShadow = true;
    ig.add(cap);

    addWaterFoamRing(isl.x, isl.z, isl.r * 0.98);

    // Animated cascading waterfall plunging into the shimmering sea!
    if (isl.waterfall) {
      const wfHeight = isl.y - WATER_SURFACE_Y + 0.35;
      const wfPlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.55, wfHeight)),
        waterfallMat
      );
      wfPlane.position.set(0, 0.3 - wfHeight * 0.5, isl.r * 0.94);
      ig.add(wfPlane);

      addWaterFoamRing(isl.x, isl.z + isl.r * 0.95, 1.35);
    }

    // 3-Tier stylized pine/cypress trees & boulders
    if (spec.biome === 'valley' || spec.biome === 'sunset' || idx % 2 === 0) {
      const count = 2 + (idx % 2);
      for (let t = 0; t < count; t++) {
        const ang = (t / count) * Math.PI * 2 + idx * 0.9;
        const dist = isl.r * (0.28 + (t % 2) * 0.28);
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;
        const sc = 0.86 + ((idx + t) % 3) * 0.2;

        const tree = new THREE.Group();
        tree.position.set(tx, 0.5, tz);
        tree.scale.setScalar(sc);

        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.55;
        tree.add(trunk);

        const l1 = new THREE.Mesh(cone1Geo, folBaseMat);
        l1.position.y = 1.45;
        l1.castShadow = true;
        tree.add(l1);

        const l2 = new THREE.Mesh(cone2Geo, folMidMat);
        l2.position.y = 2.25;
        l2.castShadow = true;
        tree.add(l2);

        const l3 = new THREE.Mesh(cone3Geo, folTopMat);
        l3.position.y = 2.95;
        l3.castShadow = true;
        tree.add(l3);

        ig.add(tree);
      }

      // Mossy scenic boulder
      const b = new THREE.Mesh(boulderGeo, rockMat);
      b.position.set(-isl.r * 0.35, 0.65, isl.r * 0.25);
      b.scale.set(1.2, 0.72, 1.0);
      b.rotation.set(0.3, idx, 0.2);
      ig.add(b);
    }

    // Glowing crystal spires
    if (spec.biome === 'crystal' || spec.biome === 'astral' || idx % 3 === 0) {
      const spires = spec.biome === 'valley' ? 1 : 3;
      for (let c = 0; c < spires; c++) {
        const spire = new THREE.Mesh(crystalSpireGeo, crystalMat);
        const ang = c * 2.1 + idx;
        spire.position.set(
          Math.cos(ang) * isl.r * 0.38,
          1.45 + (c % 2) * 0.28,
          Math.sin(ang) * isl.r * 0.38
        );
        spire.rotation.set((c - 1) * 0.16, ang, (c % 2 === 0 ? 1 : -1) * 0.14);
        spire.scale.setScalar(0.7 + c * 0.18);
        ig.add(spire);
      }
    }

    root.add(ig);
  });

  // 10. FLOATING ATMOSPHERIC LUMINOUS MOTES (INSTANCED MESH FOR ZERO DRAW-CALL OVERHEAD)
  const moteCount = 36;
  const moteGeo = track(new THREE.OctahedronGeometry(0.085, 0));
  const moteMat = track(
    new THREE.MeshBasicMaterial({
      color: pal.moteColor,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  motes.frustumCulled = false;
  const moteSeeds: DynamicStageHandles['moteSeeds'] = [];
  for (let i = 0; i < moteCount; i++) {
    moteSeeds.push({
      x: ((i * 7.3) % 26) - 13,
      y: ((i * 2.1) % 6.5) - 1.5,
      z: ((i * 5.7) % 18) - 9,
      spd: 0.35 + (i % 5) * 0.12,
      phase: i * 0.9,
    });
  }
  root.add(motes);

  // 11. DRIFTING 3D CUMULUS CLOUD CLUSTERS
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.biome === 'sunset' ? 0xfed7aa : spec.biome === 'astral' ? 0x6366f1 : 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: spec.biome === 'astral' ? 0.25 : 0.74,
    })
  );
  const puffGeo = track(new THREE.SphereGeometry(1.3, 10, 8));
  const clouds: THREE.Group[] = [];

  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(1.15, -0.15, 0.2);
    p2.scale.setScalar(0.78);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-1.1, -0.2, -0.15);
    p3.scale.setScalar(0.72);
    cg.add(p1, p2, p3);
    cg.scale.set(1.55, 0.55, 1.15);
    cg.position.set(-28 + i * 8.0, -2.35 - (i % 3) * 0.45, -16 + (i % 4) * 9.5);
    root.add(cg);
    clouds.push(cg);
  }

  return {
    root,
    goalAltar,
    slidingGateMeshes,
    spinnerMeshes,
    starMeshes,
    seaMesh,
    seaTex,
    seaBumpTex,
    waterfallTex,
    foamRings,
    motes,
    moteSeeds,
    clouds,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
