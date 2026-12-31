import * as THREE from 'three';
import {
  ALL_FISH_TIERS,
  FISH_SPECIES,
  FishSpeciesSpec,
  FishTier,
  ReefBiomeTheme,
} from './fishFrenzyLevels';

export interface SandTextureSet {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * 1024x1024 procedural sunlit coral-reef sand seabed with dappled caustics,
 * scattered pebbles, shells, and organic green seabed moss/algae patches.
 */
export function createReefSandTextures(maxAnisotropy: number): SandTextureSet {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#c9b38c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft ocean sand ripples
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin((y / size) * Math.PI * 18) * 0.5 + 0.5;
    const lum = Math.round(174 + wave * 32);
    ctx.fillStyle = `rgba(${lum}, ${Math.round(lum * 0.89)}, ${Math.round(lum * 0.69)}, 0.48)`;
    ctx.fillRect(0, y, size, 2);

    const bVal = Math.round(84 + wave * 135);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Organic algae / velvet moss patches scattered across sand hollows
  for (let i = 0; i < 34; i++) {
    const mx = ((i * 239) % size);
    const my = ((i * 373) % size);
    const mr = 28 + ((i * 31) % 68);
    const mGrad = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
    mGrad.addColorStop(0, 'rgba(42, 118, 72, 0.42)');
    mGrad.addColorStop(0.6, 'rgba(54, 134, 82, 0.22)');
    mGrad.addColorStop(1, 'rgba(54, 134, 82, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate underwater light caustic cellular web (low-glare, soft turquoise-ivory)
  ctx.strokeStyle = 'rgba(205, 248, 255, 0.24)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 48; i++) {
    const cx = ((i * 197) % size);
    const cy = ((i * 313) % size);
    const rx = 42 + ((i * 29) % 72);
    const ry = 26 + ((i * 17) % 44);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i * 0.5) % Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Scattered small ocean pebbles & coral fragments
  for (let i = 0; i < 240; i++) {
    const px = ((i * 157 + 41) % size);
    const py = ((i * 283 + 19) % size);
    const rx = 2.5 + (i % 5);
    const ry = 2 + (i % 4);
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(240, 228, 208, 0.45)'
        : i % 4 === 1
          ? 'rgba(84, 102, 90, 0.35)'
          : 'rgba(130, 108, 86, 0.32)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, i * 0.7, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = 'rgb(215,215,215)';
    bCtx.beginPath();
    bCtx.ellipse(px, py, rx, ry, i * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine sand grain flecks
  for (let i = 0; i < 7200; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const s = 1 + Math.random() * 1.8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,248,232,0.16)' : 'rgba(55,48,32,0.12)';
    ctx.fillRect(px, py, s, s);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(7, 5);
  albedo.anisotropy = Math.min(16, maxAnisotropy);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(7, 5);
  bump.anisotropy = Math.min(16, maxAnisotropy);

  return {
    albedo,
    bump,
    dispose() {
      albedo.dispose();
      bump.dispose();
    },
  };
}

/**
 * Procedural mossy underwater limestone rock texture (velvet moss crown + weathered reef stone).
 */
function createMossyRockTextures(maxAnisotropy: number): SandTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2d6a4f');
  grad.addColorStop(0.28, '#3a7a5c');
  grad.addColorStop(0.46, '#4c6670');
  grad.addColorStop(1, '#344956');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = ((i * 173) % size);
    const y = ((i * 97) % (size * 0.72));
    const r = 12 + (i % 28);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(74, 168, 96, 0.58)' : 'rgba(34, 112, 74, 0.48)');
    g.addColorStop(1, 'rgba(34, 112, 74, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = 140 + (i % 70);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 160; i++) {
    const x = ((i * 131 + 29) % size);
    const y = ((i * 211 + 67) % size);
    const r = 3 + (i % 9);
    ctx.fillStyle = 'rgba(18, 30, 38, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = 'rgb(36,36,36)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = Math.min(8, maxAnisotropy);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = Math.min(8, maxAnisotropy);

  return {
    albedo,
    bump,
    dispose() {
      albedo.dispose();
      bump.dispose();
    },
  };
}

/**
 * Procedural alpha-cutout ruffled Kelp / Seaweed frond texture with central stem,
 * veined scalloped leaves, and organic moss-green chlorophyll gradients.
 */
function createKelpFrondTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#1b5e38';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h);
  for (let y = h; y >= 18; y -= 16) {
    const t = 1 - y / h;
    const x = w * 0.5 + Math.sin(t * Math.PI * 3.2) * 14;
    ctx.lineTo(x, y);
  }
  ctx.stroke();

  const pairs = 11;
  for (let i = 0; i < pairs; i++) {
    const t = (i + 0.6) / (pairs + 0.5);
    const baseY = h * (1 - t * 0.92);
    const stemX = w * 0.5 + Math.sin(t * Math.PI * 3.2) * 14;
    const bladeLen = (58 + Math.sin(t * Math.PI) * 54) * (1 - t * 0.25);
    const bladeW = 18 + Math.sin(t * Math.PI) * 14;

    [-1, 1].forEach((side) => {
      const tipX = stemX + side * bladeLen;
      const tipY = baseY - bladeLen * 0.42 - (i % 2) * 8;
      const ctrl1X = stemX + side * bladeLen * 0.45;
      const ctrl1Y = baseY - bladeW * 1.1;
      const ctrl2X = stemX + side * bladeLen * 0.55;
      const ctrl2Y = baseY + bladeW * 0.45;

      const grad = ctx.createLinearGradient(stemX, baseY, tipX, tipY);
      grad.addColorStop(0, '#14532d');
      grad.addColorStop(0.55, '#228b4e');
      grad.addColorStop(1, '#65c466');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(stemX, baseY);
      ctx.quadraticCurveTo(ctrl1X, ctrl1Y, tipX, tipY);
      ctx.quadraticCurveTo(ctrl2X, ctrl2Y, stemX, baseY + 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(187, 247, 208, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(stemX, baseY + 2);
      ctx.quadraticCurveTo(
        stemX + side * bladeLen * 0.5,
        baseY - bladeLen * 0.22,
        tipX - side * 6,
        tipY + 3
      );
      ctx.stroke();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(stemX + side * 8, baseY - 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const topX = w * 0.5 + Math.sin(Math.PI * 3.2) * 14;
  const crownGrad = ctx.createLinearGradient(topX, 85, topX, 6);
  crownGrad.addColorStop(0, '#1e7e46');
  crownGrad.addColorStop(1, '#86efac');
  ctx.fillStyle = crownGrad;
  ctx.beginPath();
  ctx.moveTo(topX, 64);
  ctx.quadraticCurveTo(topX - 24, 34, topX, 6);
  ctx.quadraticCurveTo(topX + 24, 34, topX, 64);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

/**
 * Procedural lacy Sea Fan (Gorgonian) branching coral alpha texture.
 */
function createSeaFanTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawBranch = (x: number, y: number, len: number, angle: number, width: number, depth: number) => {
    if (depth <= 0 || len < 7) return;
    const nx = x + Math.cos(angle) * len;
    const ny = y + Math.sin(angle) * len;
    ctx.strokeStyle = depth > 3 ? '#f472b6' : depth > 1 ? '#fb7185' : '#fda4af';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    const spread = 0.38 + (depth === 5 ? 0.14 : 0);
    drawBranch(nx, ny, len * 0.76, angle - spread, width * 0.72, depth - 1);
    drawBranch(nx, ny, len * 0.78, angle + spread, width * 0.72, depth - 1);
    if (depth >= 3) {
      drawBranch(nx, ny, len * 0.68, angle + (depth % 2 === 0 ? 0.08 : -0.08), width * 0.65, depth - 2);
    }
  };

  drawBranch(size * 0.5, size - 8, 52, -Math.PI / 2, 7.5, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

/**
 * Rich deep-water gradient backdrop texture with subtle distant underwater reef silhouettes.
 */
export function createUnderwaterBackdropTexture(theme: ReefBiomeTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, theme.waterTop);
  grad.addColorStop(0.5, theme.waterMid);
  grad.addColorStop(1, theme.waterBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const surfaceGrad = ctx.createRadialGradient(256, -24, 24, 256, 36, 330);
  surfaceGrad.addColorStop(0, 'rgba(186, 244, 255, 0.25)');
  surfaceGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.07)');
  surfaceGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = surfaceGrad;
  ctx.fillRect(0, 0, 512, 340);

  ctx.fillStyle = 'rgba(4, 26, 44, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, 512);
  for (let x = 0; x <= 512; x += 16) {
    const ridge =
      355 +
      Math.sin(x * 0.018) * 32 +
      Math.cos(x * 0.045) * 18 +
      Math.sin(x * 0.09) * 8;
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(512, 512);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural 512x512 Fish Scales + Detailed Markings texture for all 10 species + Hero.
 */
export function createFishScaleTexture(
  primaryHex: number,
  secondaryHex: number,
  bellyHex: number,
  style: FishSpeciesSpec['stripeStyle'] | 'hero',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const pCol = new THREE.Color(primaryHex);
  const sCol = new THREE.Color(secondaryHex);
  const bCol = new THREE.Color(bellyHex);

  const pCss = `#${pCol.getHexString()}`;
  const sCss = `#${sCol.getHexString()}`;
  const bCss = `#${bCol.getHexString()}`;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, `#${pCol.clone().multiplyScalar(0.76).getHexString()}`);
  grad.addColorStop(0.28, pCss);
  grad.addColorStop(0.66, pCss);
  grad.addColorStop(0.86, bCss);
  grad.addColorStop(1, '#fffef7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (style === 'hero') {
    const hGrad = ctx.createLinearGradient(0, 0, size, 0);
    hGrad.addColorStop(0, '#e11d48');
    hGrad.addColorStop(0.38, '#f97316');
    hGrad.addColorStop(0.75, '#f59e0b');
    hGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, size, size * 0.76);

    const bands = [
      { x: 0.24, w: 0.085 },
      { x: 0.56, w: 0.065 },
    ];
    bands.forEach((b) => {
      ctx.fillStyle = 'rgba(180, 50, 20, 0.35)';
      ctx.fillRect(size * b.x - 5, 0, size * b.w + 10, size * 0.85);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.86)';
      ctx.fillRect(size * b.x, 0, size * b.w, size * 0.85);
    });

    ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.arc(((i * 61 + 22) % size), 40 + ((i * 29) % 190), 4 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'neon') {
    const tailFlush = ctx.createLinearGradient(0, 0, size * 0.45, 0);
    tailFlush.addColorStop(0, '#fb7185');
    tailFlush.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = tailFlush;
    ctx.fillRect(0, size * 0.45, size * 0.45, size * 0.4);

    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, size * 0.32, size, size * 0.14);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, size * 0.36, size, size * 0.06);
  } else if (style === 'clown') {
    const bands = [
      { x: 0.2, w: 0.11 },
      { x: 0.5, w: 0.125 },
      { x: 0.78, w: 0.095 },
    ];
    bands.forEach((b) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(size * b.x - 10, 0, size * b.w + 20, size);
      ctx.fillStyle = sCss;
      ctx.fillRect(size * b.x, 0, size * b.w, size);
    });
  } else if (style === 'butterfly') {
    ctx.fillStyle = sCss;
    ctx.fillRect(size * 0.18, 0, size * 0.08, size);
    ctx.fillRect(size * 0.44, 0, size * 0.055, size);
    ctx.fillRect(size * 0.68, 0, size * 0.075, size);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(size * 0.22, size * 0.32, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(size * 0.22, size * 0.32, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'angel') {
    // Regal Angelfish: deep sapphire body with curving golden vertical ribbons & cyan edge glow!
    const aBands = [0.16, 0.36, 0.56, 0.76];
    aBands.forEach((bx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#1e1b4b' : '#0284c7';
      ctx.fillRect(size * bx - 10, 0, size * 0.07 + 20, size);
      ctx.fillStyle = sCss;
      ctx.fillRect(size * bx, 0, size * 0.065, size);
    });
  } else if (style === 'puffer') {
    for (let i = 0; i < 64; i++) {
      const sx = ((i * 83) % size);
      const sy = ((i * 47) % (size * 0.66));
      const rad = 7 + (i % 9);
      ctx.fillStyle = i % 3 === 0 ? '#064e3b' : sCss;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(167, 243, 208, 0.32)';
      ctx.beginPath();
      ctx.arc(sx - 2, sy - 2, rad * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'lionfish') {
    // Dramatic Red & Ivory Zebra Lionfish stripes!
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * size;
      ctx.fillStyle = i % 2 === 0 ? '#7f1d1d' : '#fef2f2';
      ctx.fillRect(x, 0, size * 0.055, size);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + size * 0.055, 0, size * 0.058, size);
    }
  } else if (style === 'manta') {
    ctx.fillStyle = sCss;
    ctx.fillRect(0, 0, size, size * 0.48);
    ctx.fillStyle = 'rgba(224, 231, 255, 0.56)';
    for (let i = 0; i < 34; i++) {
      ctx.beginPath();
      ctx.ellipse(((i * 97) % size), ((i * 53) % (size * 0.56)), 11, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'swordfish') {
    // Sleek iridescent cobalt-to-chrome swordfish with silver lateral lightning stripe
    const swGrad = ctx.createLinearGradient(0, 0, 0, size);
    swGrad.addColorStop(0, '#0f172a');
    swGrad.addColorStop(0.32, '#0284c7');
    swGrad.addColorStop(0.54, '#7dd3fc');
    swGrad.addColorStop(0.68, '#e2e8f0');
    swGrad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = swGrad;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(0, size * 0.44, size, size * 0.06);
  } else if (style === 'shark') {
    ctx.fillStyle = sCss;
    ctx.fillRect(0, 0, size, size * 0.44);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.fillRect(0, size * 0.44, size, size * 0.08);
    ctx.fillStyle = '#0f172a';
    for (let g = 0; g < 5; g++) {
      ctx.fillRect(size * (0.28 + g * 0.028), size * 0.36, 4.5, size * 0.24);
    }
  } else if (style === 'orca') {
    // Iconic Killer Whale / Leviathan jet-black glossy coat + crisp ivory eye patch & flank saddle!
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, size, size * 0.68);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, size * 0.68, size, size * 0.32);

    // Classic white sweeping flank blaze
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(size * 0.34, size * 0.66, 86, 42, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Classic white oval eye patch near snout
    ctx.beginPath();
    ctx.ellipse(size * 0.76, size * 0.34, 48, 22, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cool silver dorsal saddle patch behind dorsal fin
    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.beginPath();
    ctx.ellipse(size * 0.44, size * 0.22, 62, 28, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iridescent fish-scale lattice (skip scales on smooth Orca skin!)
  if (style !== 'orca') {
    const r = 15;
    for (let row = 0; row < size / r + 1; row++) {
      const offX = (row % 2) * r;
      for (let col = -1; col < size / (r * 2) + 1; col++) {
        const cx = col * r * 2 + offX;
        const cy = row * r;
        ctx.strokeStyle = 'rgba(10, 20, 35, 0.16)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, r, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 1.5, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createFishScaleBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);

  const r = 12;
  for (let row = 0; row < size / r + 1; row++) {
    const offX = (row % 2) * r;
    for (let col = -1; col < size / (r * 2) + 1; col++) {
      const cx = col * r * 2 + offX;
      const cy = row * r;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, '#d8d8d8');
      g.addColorStop(0.8, '#969696');
      g.addColorStop(1, '#343434');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createFinRayTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#e2e8f0');
  grad.addColorStop(1, '#fef9c3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 22; i++) {
    const y = (i / 21) * size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.18)';
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export interface FishSharedAssets {
  bodyGeo: THREE.BufferGeometry;
  tailFinGeo: THREE.BufferGeometry;
  dorsalFinGeo: THREE.BufferGeometry;
  angelFinGeo: THREE.BufferGeometry;
  sailFinGeo: THREE.BufferGeometry;
  pectoralFinGeo: THREE.BufferGeometry;
  pelvicFinGeo: THREE.BufferGeometry;
  eyeWhiteGeo: THREE.BufferGeometry;
  irisGeo: THREE.BufferGeometry;
  pupilGeo: THREE.BufferGeometry;
  sparkleGeo: THREE.BufferGeometry;
  upperLipGeo: THREE.BufferGeometry;
  lowerJawGeo: THREE.BufferGeometry;
  mouthCavityGeo: THREE.BufferGeometry;
  tongueGeo: THREE.BufferGeometry;
  toothGeo: THREE.BufferGeometry;
  gillPlateGeo: THREE.BufferGeometry;
  pufferSpineGeo: THREE.BufferGeometry;
  lionSpineGeo: THREE.BufferGeometry;
  swordBillGeo: THREE.BufferGeometry;
  sharkDorsalGeo: THREE.BufferGeometry;
  mantaWingGeo: THREE.BufferGeometry;
  crownSpikeGeo: THREE.BufferGeometry;
  dangerRingGeo: THREE.BufferGeometry;
  scaleBumpTex: THREE.CanvasTexture;
  finRayTex: THREE.CanvasTexture;
  speciesTextures: Record<FishTier, THREE.CanvasTexture>;
  heroTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFishSharedAssets(maxAnisotropy: number): FishSharedAssets {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.04),
    new THREE.Vector2(0.15, -0.82),
    new THREE.Vector2(0.37, -0.44),
    new THREE.Vector2(0.57, -0.04),
    new THREE.Vector2(0.62, 0.28),
    new THREE.Vector2(0.51, 0.58),
    new THREE.Vector2(0.33, 0.8),
    new THREE.Vector2(0.14, 0.92),
    new THREE.Vector2(0.02, 0.95),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 28);
  bodyGeo.rotateZ(-Math.PI / 2);
  bodyGeo.scale(1.0, 1.0, 0.56);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.1);
  tailShape.quadraticCurveTo(-0.32, 0.48, -0.84, 0.72);
  tailShape.quadraticCurveTo(-0.66, 0.34, -0.42, 0.12);
  tailShape.quadraticCurveTo(-0.5, 0, -0.42, -0.12);
  tailShape.quadraticCurveTo(-0.66, -0.34, -0.84, -0.72);
  tailShape.quadraticCurveTo(-0.32, -0.48, 0, -0.1);
  tailShape.closePath();
  const tailFinGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  });
  tailFinGeo.translate(0, 0, -0.018);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.48, 0);
  dorsalShape.quadraticCurveTo(0.24, 0.62, -0.12, 0.56);
  dorsalShape.quadraticCurveTo(-0.38, 0.52, -0.58, 0.38);
  dorsalShape.quadraticCurveTo(-0.44, 0.14, -0.62, 0);
  dorsalShape.closePath();
  const dorsalFinGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 12,
  });
  dorsalFinGeo.translate(0, 0, -0.016);

  // Sweeping Angelfish trailing ribbon fin
  const angelShape = new THREE.Shape();
  angelShape.moveTo(0.32, 0);
  angelShape.quadraticCurveTo(0.05, 0.85, -0.78, 1.18);
  angelShape.quadraticCurveTo(-0.38, 0.42, -0.48, 0);
  angelShape.closePath();
  const angelFinGeo = new THREE.ExtrudeGeometry(angelShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 12,
  });
  angelFinGeo.translate(0, 0, -0.014);

  // High crescent Swordfish sailfin
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0.55, 0);
  sailShape.quadraticCurveTo(0.28, 0.96, -0.08, 0.88);
  sailShape.quadraticCurveTo(-0.46, 0.72, -0.72, 0.22);
  sailShape.lineTo(-0.76, 0);
  sailShape.closePath();
  const sailFinGeo = new THREE.ExtrudeGeometry(sailShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 12,
  });
  sailFinGeo.translate(0, 0, -0.016);

  const sharkShape = new THREE.Shape();
  sharkShape.moveTo(0.34, 0);
  sharkShape.quadraticCurveTo(0.08, 0.68, -0.28, 0.84);
  sharkShape.quadraticCurveTo(-0.14, 0.32, -0.32, 0);
  sharkShape.closePath();
  const sharkDorsalGeo = new THREE.ExtrudeGeometry(sharkShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 10,
  });
  sharkDorsalGeo.translate(0, 0, -0.025);

  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(-0.14, 0.22, -0.52, 0.12);
  pecShape.quadraticCurveTo(-0.42, -0.18, -0.08, -0.16);
  pecShape.closePath();
  const pectoralFinGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 10,
  });
  pectoralFinGeo.translate(0, 0, -0.012);

  const mantaShape = new THREE.Shape();
  mantaShape.moveTo(0.44, 0);
  mantaShape.quadraticCurveTo(0.16, 0.88, -0.44, 0.96);
  mantaShape.quadraticCurveTo(-0.28, 0.3, -0.6, 0);
  mantaShape.closePath();
  const mantaWingGeo = new THREE.ExtrudeGeometry(mantaShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  mantaWingGeo.translate(0, 0, -0.025);

  const pelvicFinGeo = new THREE.ConeGeometry(0.13, 0.38, 6);
  const eyeWhiteGeo = new THREE.SphereGeometry(0.14, 16, 14);
  const irisGeo = new THREE.SphereGeometry(0.105, 14, 12);
  const pupilGeo = new THREE.SphereGeometry(0.072, 12, 10);
  const sparkleGeo = new THREE.SphereGeometry(0.028, 8, 8);

  const upperLipGeo = new THREE.SphereGeometry(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  upperLipGeo.scale(1.42, 0.72, 0.92);
  upperLipGeo.translate(0.18, 0.02, 0);

  const lowerJawGeo = new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56);
  lowerJawGeo.scale(1.4, 0.76, 0.9);
  lowerJawGeo.translate(0.17, -0.02, 0);

  const mouthCavityGeo = new THREE.SphereGeometry(0.24, 14, 12);
  mouthCavityGeo.scale(1.18, 0.95, 0.76);
  const tongueGeo = new THREE.SphereGeometry(0.14, 12, 10);
  tongueGeo.scale(1.3, 0.45, 0.78);

  const toothGeo = new THREE.ConeGeometry(0.032, 0.095, 4);
  const gillPlateGeo = new THREE.SphereGeometry(0.28, 12, 10, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.5);
  const pufferSpineGeo = new THREE.ConeGeometry(0.045, 0.19, 5);
  const lionSpineGeo = new THREE.ConeGeometry(0.042, 0.92, 5);
  lionSpineGeo.translate(0, 0.44, 0);
  const swordBillGeo = new THREE.ConeGeometry(0.072, 1.38, 8);
  swordBillGeo.rotateZ(-Math.PI / 2);
  swordBillGeo.translate(0.64, 0, 0);

  const crownSpikeGeo = new THREE.ConeGeometry(0.075, 0.28, 5);
  const dangerRingGeo = new THREE.RingGeometry(0.95, 1.12, 28);

  const scaleBumpTex = createFishScaleBumpTexture(maxAnisotropy);
  const finRayTex = createFinRayTexture(maxAnisotropy);

  const speciesTextures = {} as Record<FishTier, THREE.CanvasTexture>;
  ALL_FISH_TIERS.forEach((t) => {
    const spec = FISH_SPECIES[t];
    speciesTextures[t] = createFishScaleTexture(
      spec.primaryHex,
      spec.secondaryHex,
      spec.bellyHex,
      spec.stripeStyle,
      maxAnisotropy
    );
  });

  const heroTexture = createFishScaleTexture(0xf97316, 0xfef3c7, 0xfffbeb, 'hero', maxAnisotropy);

  return {
    bodyGeo,
    tailFinGeo,
    dorsalFinGeo,
    angelFinGeo,
    sailFinGeo,
    pectoralFinGeo,
    pelvicFinGeo,
    eyeWhiteGeo,
    irisGeo,
    pupilGeo,
    sparkleGeo,
    upperLipGeo,
    lowerJawGeo,
    mouthCavityGeo,
    tongueGeo,
    toothGeo,
    gillPlateGeo,
    pufferSpineGeo,
    lionSpineGeo,
    swordBillGeo,
    sharkDorsalGeo,
    mantaWingGeo,
    crownSpikeGeo,
    dangerRingGeo,
    scaleBumpTex,
    finRayTex,
    speciesTextures,
    heroTexture,
    dispose() {
      bodyGeo.dispose();
      tailFinGeo.dispose();
      dorsalFinGeo.dispose();
      angelFinGeo.dispose();
      sailFinGeo.dispose();
      pectoralFinGeo.dispose();
      pelvicFinGeo.dispose();
      eyeWhiteGeo.dispose();
      irisGeo.dispose();
      pupilGeo.dispose();
      sparkleGeo.dispose();
      upperLipGeo.dispose();
      lowerJawGeo.dispose();
      mouthCavityGeo.dispose();
      tongueGeo.dispose();
      toothGeo.dispose();
      gillPlateGeo.dispose();
      pufferSpineGeo.dispose();
      lionSpineGeo.dispose();
      swordBillGeo.dispose();
      sharkDorsalGeo.dispose();
      mantaWingGeo.dispose();
      crownSpikeGeo.dispose();
      dangerRingGeo.dispose();
      scaleBumpTex.dispose();
      finRayTex.dispose();
      Object.values(speciesTextures).forEach((t) => t.dispose());
      heroTexture.dispose();
    },
  };
}

export interface ArticulatedFishRig {
  root: THREE.Group;
  modelGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  baseBodyScale: THREE.Vector3;
  tailGroup: THREE.Group;
  dorsalFin: THREE.Mesh;
  leftFin: THREE.Object3D;
  rightFin: THREE.Object3D;
  leftGill: THREE.Mesh;
  rightGill: THREE.Mesh;
  upperJawGroup: THREE.Group;
  jawGroup: THREE.Group;
  mouthCavity: THREE.Mesh;
  mouthPoint: THREE.Object3D;
  crownGroup: THREE.Group | null;
  royalGem: THREE.Mesh | null;
  dangerRing: THREE.Mesh | null;
  dangerRingMat: THREE.MeshBasicMaterial | null;
  setMouthOpen: (openAmount: number) => void;
  dispose: () => void;
}

/**
 * Builds an articulated 3D Ocean Fish across all 10 distinct species (faces +X locally).
 */
export function buildArticulatedFish(
  assets: FishSharedAssets,
  options: {
    isHero: boolean;
    tier: FishTier;
  }
): ArticulatedFishRig {
  const { isHero, tier } = options;
  const spec = FISH_SPECIES[tier];
  const style = isHero ? 'hero' : spec.stripeStyle;

  const root = new THREE.Group();
  const modelGroup = new THREE.Group();
  root.add(modelGroup);

  const localMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: isHero ? assets.heroTexture : assets.speciesTextures[tier],
      bumpMap: style === 'orca' ? undefined : assets.scaleBumpTex,
      bumpScale: 0.038,
      roughness: isHero ? 0.24 : style === 'orca' ? 0.18 : style === 'shark' ? 0.34 : 0.28,
      metalness: style === 'swordfish' ? 0.32 : tier === 1 || isHero ? 0.16 : 0.08,
      clearcoat: style === 'orca' ? 0.92 : 0.72,
      clearcoatRoughness: 0.2,
    })
  );

  const finMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isHero ? 0xfbbf24 : spec.finHex,
      map: assets.finRayTex,
      roughness: 0.44,
      metalness: 0.04,
      clearcoat: 0.25,
      transparent: true,
      opacity: style === 'orca' || style === 'shark' ? 0.96 : 0.88,
      side: THREE.DoubleSide,
    })
  );

  const lipMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isHero
        ? 0xfb7185
        : style === 'orca'
          ? 0x0f172a
          : style === 'shark'
            ? 0x64748b
            : spec.primaryHex,
      roughness: 0.32,
      metalness: 0.06,
      clearcoat: 0.55,
    })
  );

  const mouthInsideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b0712,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const tongueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.46,
      metalness: 0.04,
    })
  );

  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.24,
      metalness: 0.05,
    })
  );

  const eyeWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.14,
      clearcoat: 0.92,
    })
  );

  const irisColor = isHero
    ? 0x0284c7
    : style === 'shark' || style === 'lionfish'
      ? 0xdc2626
      : style === 'orca'
        ? 0x38bdf8
        : style === 'puffer'
          ? 0x10b981
          : style === 'angel'
            ? 0xf59e0b
            : 0x0ea5e9;
  const irisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: irisColor,
      roughness: 0.22,
      metalness: 0.15,
    })
  );

  const pupilMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x070c16,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );

  const sparkleMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  // Distinct species silhouettes!
  const bodyMesh = new THREE.Mesh(assets.bodyGeo, bodyMat);
  const baseBodyScale = new THREE.Vector3(1, 1, 1);
  if (isHero) {
    baseBodyScale.set(1.08, 0.98, 1.04);
  } else if (style === 'neon') {
    baseBodyScale.set(1.14, 0.68, 0.84);
  } else if (style === 'clown') {
    baseBodyScale.set(0.98, 0.96, 1.02);
  } else if (style === 'butterfly') {
    baseBodyScale.set(0.94, 1.3, 0.76);
  } else if (style === 'angel') {
    baseBodyScale.set(0.86, 1.46, 0.66); // Ultra-tall diamond Angelfish
  } else if (style === 'puffer') {
    baseBodyScale.set(1.02, 1.18, 1.36); // Plump round Puffer
  } else if (style === 'lionfish') {
    baseBodyScale.set(1.08, 1.04, 0.95);
  } else if (style === 'manta') {
    baseBodyScale.set(1.18, 0.66, 1.38);
  } else if (style === 'swordfish') {
    baseBodyScale.set(1.42, 0.76, 0.82); // Torpedo sleek Swordfish
  } else if (style === 'shark') {
    baseBodyScale.set(1.38, 0.88, 0.94);
  } else {
    baseBodyScale.set(1.46, 0.96, 1.08); // Massive Orca Leviathan
  }
  bodyMesh.scale.copy(baseBodyScale);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  modelGroup.add(bodyMesh);

  // Operculum Gill Flaps
  const isLongPred = style === 'shark' || style === 'swordfish' || style === 'orca';
  const gillX = isLongPred ? 0.56 : 0.34;
  const gillZ = (style === 'puffer' ? 0.44 : style === 'manta' ? 0.42 : 0.29) * baseBodyScale.z;
  const leftGill = new THREE.Mesh(assets.gillPlateGeo, bodyMat);
  leftGill.position.set(gillX, -0.02, gillZ);
  leftGill.rotation.y = Math.PI * 0.5;
  leftGill.scale.set(0.75, 0.9, 0.38);
  modelGroup.add(leftGill);

  const rightGill = new THREE.Mesh(assets.gillPlateGeo, bodyMat);
  rightGill.position.set(gillX, -0.02, -gillZ);
  rightGill.rotation.y = -Math.PI * 0.5;
  rightGill.scale.set(0.75, 0.9, 0.38);
  modelGroup.add(rightGill);

  // ==========================================================
  // ARTICULATED WIDE-GULPING MOUTH RIG
  // ==========================================================
  const mouthHingeX = isLongPred ? 0.86 : isHero ? 0.62 : 0.58;
  const mouthHingeY = isLongPred ? -0.14 : -0.08;

  const mouthCavity = new THREE.Mesh(assets.mouthCavityGeo, mouthInsideMat);
  mouthCavity.position.set(mouthHingeX + 0.14, mouthHingeY, 0);
  mouthCavity.scale.set(0.5, 0.12, 0.72);
  mouthCavity.visible = false;
  modelGroup.add(mouthCavity);

  const tongue = new THREE.Mesh(assets.tongueGeo, tongueMat);
  tongue.position.set(0.06, -0.08, 0);
  mouthCavity.add(tongue);

  const mouthPoint = new THREE.Object3D();
  mouthPoint.position.set(mouthHingeX + 0.22, mouthHingeY, 0);
  modelGroup.add(mouthPoint);

  const upperJawGroup = new THREE.Group();
  upperJawGroup.position.set(mouthHingeX, mouthHingeY + 0.04, 0);
  const upperLipMesh = new THREE.Mesh(assets.upperLipGeo, lipMat);
  if (isLongPred) upperLipMesh.scale.set(1.25, 0.95, 1.05);
  upperJawGroup.add(upperLipMesh);

  // Swordfish unmistakable 3D Razor Rostrum Bill attached to upper jaw!
  if (style === 'swordfish') {
    const billMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xcbd5e1,
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.8,
      })
    );
    const swordBill = new THREE.Mesh(assets.swordBillGeo, billMat);
    swordBill.position.set(0.38, 0.05, 0);
    upperJawGroup.add(swordBill);
  }

  const jawGroup = new THREE.Group();
  jawGroup.position.set(mouthHingeX, mouthHingeY - 0.03, 0);
  const lowerJawMesh = new THREE.Mesh(assets.lowerJawGeo, lipMat);
  if (isLongPred) lowerJawMesh.scale.set(1.22, 1.05, 1.04);
  jawGroup.add(lowerJawMesh);

  // Tooth rows on apex predators & subtle pearl teeth on Hero!
  if (style === 'shark' || style === 'orca' || style === 'lionfish' || style === 'swordfish' || isHero) {
    const toothCount = style === 'shark' || style === 'orca' ? 7 : 5;
    const tScale = style === 'orca' ? 1.38 : style === 'shark' ? 1.25 : isHero ? 0.68 : 0.85;
    for (let i = 0; i < toothCount; i++) {
      const angle = ((i / (toothCount - 1)) - 0.5) * 1.45;
      const tx = 0.22 + Math.cos(angle) * 0.22;
      const tz = Math.sin(angle) * 0.19;

      const uTooth = new THREE.Mesh(assets.toothGeo, toothMat);
      uTooth.position.set(tx, -0.02, tz);
      uTooth.rotation.z = Math.PI;
      uTooth.scale.setScalar(tScale);
      upperJawGroup.add(uTooth);

      const lTooth = new THREE.Mesh(assets.toothGeo, toothMat);
      lTooth.position.set(tx - 0.02, 0.02, tz);
      lTooth.scale.setScalar(tScale * 0.88);
      jawGroup.add(lTooth);
    }
  }

  modelGroup.add(upperJawGroup);
  modelGroup.add(jawGroup);

  // ==========================================================
  // SPECIES-SPECIFIC SIGNATURE 3D ANATOMY
  // ==========================================================
  // Pufferfish 3D Spines
  if (style === 'puffer') {
    const spineMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.48, metalness: 0.04 })
    );
    const spineDirs = [
      [0.15, 0.62, 0.35],
      [0.15, 0.62, -0.35],
      [-0.25, 0.55, 0.42],
      [-0.25, 0.55, -0.42],
      [0.05, -0.58, 0.38],
      [0.05, -0.58, -0.38],
      [-0.3, -0.48, 0.36],
      [-0.3, -0.48, -0.36],
      [0.2, 0.12, 0.66],
      [0.2, 0.12, -0.66],
      [-0.2, 0.08, 0.64],
      [-0.2, 0.08, -0.64],
    ];
    spineDirs.forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(assets.pufferSpineGeo, spineMat);
      sp.position.set(sx, sy, sz);
      sp.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(sx, sy, sz).normalize()
      );
      modelGroup.add(sp);
    });
  }

  // Lionfish Dramatic Fanned Venom Spines (Dorsal Crown + Sweeping Lateral Plumes!)
  if (style === 'lionfish') {
    const lionSpineMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfca5a5,
        roughness: 0.45,
        metalness: 0.05,
      })
    );
    for (let i = 0; i < 7; i++) {
      const frac = i / 6;
      const sp = new THREE.Mesh(assets.lionSpineGeo, lionSpineMat);
      sp.position.set(0.42 - frac * 0.96, 0.44, 0);
      sp.rotation.z = -0.15 + frac * 0.72;
      sp.scale.set(1, 0.88 + Math.sin(frac * Math.PI) * 0.36, 1);
      modelGroup.add(sp);
    }
    // Sweeping lateral lionfish plumes
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i++) {
        const plume = new THREE.Mesh(assets.lionSpineGeo, lionSpineMat);
        plume.position.set(0.24 - i * 0.12, -0.06 - i * 0.06, side * 0.34);
        plume.rotation.set(side * (1.05 + i * 0.12), 0, 0.48 + i * 0.15);
        plume.scale.set(0.9, 0.85, 0.9);
        modelGroup.add(plume);
      }
    });
  }

  // Articulated Caudal Tail Group
  const tailGroup = new THREE.Group();
  tailGroup.position.set(isLongPred ? -1.28 : -0.94, 0, 0);
  const tailMesh = new THREE.Mesh(assets.tailFinGeo, finMat);
  if (style === 'orca') {
    // Orca broad horizontal-tilted fluke tail!
    tailMesh.scale.set(1.32, 1.38, 1.25);
    tailMesh.rotation.x = 0.55;
  } else if (style === 'shark' || style === 'swordfish') {
    tailMesh.scale.set(1.28, 1.34, 1.1);
  } else if (style === 'butterfly' || style === 'angel' || isHero) {
    tailMesh.scale.set(1.18, 1.22, 1.0);
  }
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);
  modelGroup.add(tailGroup);

  // Dorsal Fin
  const dorsalGeo =
    style === 'shark' || style === 'orca'
      ? assets.sharkDorsalGeo
      : style === 'angel'
        ? assets.angelFinGeo
        : style === 'swordfish'
          ? assets.sailFinGeo
          : assets.dorsalFinGeo;
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.position.set(
    style === 'orca' ? -0.05 : 0.02,
    style === 'angel'
      ? 0.72
      : style === 'butterfly'
        ? 0.68
        : style === 'orca'
          ? 0.52
          : isLongPred
            ? 0.42
            : 0.5,
    0
  );
  if (style === 'orca') dorsalFin.scale.set(1.35, 1.52, 1.25);
  else if (style === 'butterfly') dorsalFin.scale.set(1.12, 1.28, 1);
  else if (style === 'manta') dorsalFin.scale.set(0.62, 0.54, 1);
  dorsalFin.castShadow = true;
  modelGroup.add(dorsalFin);

  // Secondary rear dorsal fin for Shark
  if (style === 'shark') {
    const rearDorsal = new THREE.Mesh(assets.sharkDorsalGeo, finMat);
    rearDorsal.position.set(-0.78, 0.28, 0);
    rearDorsal.scale.set(0.42, 0.42, 0.8);
    modelGroup.add(rearDorsal);
  }

  // Ventral / Anal Fin (Angelfish gets matching dramatic trailing lower ribbon!)
  if (style === 'angel') {
    const lowerRibbon = new THREE.Mesh(assets.angelFinGeo, finMat);
    lowerRibbon.position.set(0.02, -0.72, 0);
    lowerRibbon.scale.set(0.95, -0.95, 1);
    modelGroup.add(lowerRibbon);
  } else {
    const ventral = new THREE.Mesh(assets.pelvicFinGeo, finMat);
    ventral.position.set(-0.3, -0.46, 0);
    ventral.rotation.z = 2.55;
    modelGroup.add(ventral);
  }

  // Pectoral Fins (or Manta Wings!)
  const finGeo = style === 'manta' ? assets.mantaWingGeo : assets.pectoralFinGeo;
  const leftFin = new THREE.Mesh(finGeo, finMat);
  const rightFin = new THREE.Mesh(finGeo, finMat);

  if (style === 'manta') {
    leftFin.position.set(0.05, 0.02, 0.36);
    leftFin.rotation.set(Math.PI / 2 - 0.12, 0, 0);
    rightFin.position.set(0.05, 0.02, -0.36);
    rightFin.rotation.set(-Math.PI / 2 + 0.12, 0, 0);
  } else {
    const zOff = style === 'puffer' ? 0.44 : style === 'orca' ? 0.36 : 0.29;
    const fScale = style === 'orca' ? 1.45 : style === 'lionfish' ? 1.38 : 1;
    leftFin.position.set(0.18, -0.1, zOff);
    leftFin.rotation.set(0.35, -0.55, -0.15);
    leftFin.scale.setScalar(fScale);
    rightFin.position.set(0.18, -0.1, -zOff);
    rightFin.rotation.set(-0.35, 0.55, -0.15);
    rightFin.scale.setScalar(fScale);
  }
  modelGroup.add(leftFin);
  modelGroup.add(rightFin);

  // Expressive Multi-Layer 3D Eyes
  const eyeX = isLongPred ? 0.86 : isHero ? 0.58 : 0.56;
  const eyeY = style === 'butterfly' || style === 'angel' ? 0.26 : 0.19;
  const eyeZ = style === 'puffer' ? 0.41 : style === 'manta' ? 0.38 : style === 'orca' ? 0.36 : 0.27;
  const eyeScale = isHero ? 1.2 : tier === 1 ? 1.26 : isLongPred ? 0.84 : 1.06;

  [1, -1].forEach((side) => {
    const eyeW = new THREE.Mesh(assets.eyeWhiteGeo, eyeWhiteMat);
    eyeW.position.set(eyeX, eyeY, side * eyeZ);
    eyeW.scale.setScalar(eyeScale);
    modelGroup.add(eyeW);

    const iris = new THREE.Mesh(assets.irisGeo, irisMat);
    iris.position.set(eyeX + 0.036 * eyeScale, eyeY, side * (eyeZ + 0.056 * eyeScale));
    iris.scale.setScalar(eyeScale);
    modelGroup.add(iris);

    const pupil = new THREE.Mesh(assets.pupilGeo, pupilMat);
    pupil.position.set(eyeX + 0.064 * eyeScale, eyeY, side * (eyeZ + 0.095 * eyeScale));
    pupil.scale.setScalar(eyeScale);
    modelGroup.add(pupil);

    const sparkle = new THREE.Mesh(assets.sparkleGeo, sparkleMat);
    sparkle.position.set(
      eyeX + 0.088 * eyeScale,
      eyeY + 0.042 * eyeScale,
      side * (eyeZ + 0.135 * eyeScale)
    );
    sparkle.scale.setScalar(eyeScale);
    modelGroup.add(sparkle);

    const microSparkle = new THREE.Mesh(assets.sparkleGeo, sparkleMat);
    microSparkle.position.set(
      eyeX + 0.03 * eyeScale,
      eyeY - 0.04 * eyeScale,
      side * (eyeZ + 0.132 * eyeScale)
    );
    microSparkle.scale.setScalar(eyeScale * 0.55);
    modelGroup.add(microSparkle);

    if (style === 'shark' || style === 'orca') {
      const brow = new THREE.Mesh(assets.pelvicFinGeo, bodyMat);
      brow.position.set(eyeX + 0.02, eyeY + 0.11, side * (eyeZ + 0.06));
      brow.scale.set(0.55, 0.5, 0.4);
      brow.rotation.z = -1.25;
      modelGroup.add(brow);
    }
  });

  // Hero Royal Golden Reef Crown (Lv.4+) & Glowing Sapphire Crown Gem (Lv.7+!)
  let crownGroup: THREE.Group | null = null;
  let royalGem: THREE.Mesh | null = null;
  if (isHero) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(0.32, 0.62, 0);
    const goldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        metalness: 0.88,
        roughness: 0.18,
        clearcoat: 0.8,
      })
    );
    [-0.14, 0, 0.14].forEach((cx, i) => {
      const spike = new THREE.Mesh(assets.crownSpikeGeo, goldMat);
      spike.position.set(cx, i === 1 ? 0.06 : 0, 0);
      spike.rotation.z = -cx * 1.4;
      crownGroup!.add(spike);
    });
    const gemMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.55,
        roughness: 0.1,
        metalness: 0.2,
        clearcoat: 1.0,
      })
    );
    royalGem = new THREE.Mesh(assets.irisGeo, gemMat);
    royalGem.position.set(0, 0.24, 0);
    royalGem.scale.setScalar(0.82);
    royalGem.visible = false;
    crownGroup.add(royalGem);

    crownGroup.visible = false;
    modelGroup.add(crownGroup);
  }

  let dangerRing: THREE.Mesh | null = null;
  let dangerRingMat: THREE.MeshBasicMaterial | null = null;
  if (!isHero) {
    dangerRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    dangerRing = new THREE.Mesh(assets.dangerRingGeo, dangerRingMat);
    dangerRing.position.set(0, 0, -0.5);
    root.add(dangerRing);
  }

  const setMouthOpen = (rawAmount: number) => {
    const a = THREE.MathUtils.clamp(rawAmount, 0, 1.45);
    upperJawGroup.rotation.z = a * 0.48;
    jawGroup.rotation.z = -a * 0.84;
    upperJawGroup.position.x = mouthHingeX + a * 0.07;
    jawGroup.position.x = mouthHingeX + a * 0.06;

    if (a > 0.06) {
      mouthCavity.visible = true;
      mouthCavity.scale.set(0.78 + a * 0.62, 0.26 + a * 1.18, 0.8 + a * 0.32);
      mouthCavity.position.x = mouthHingeX + 0.12 + a * 0.09;
    } else {
      mouthCavity.visible = false;
    }
  };

  return {
    root,
    modelGroup,
    bodyMesh,
    baseBodyScale,
    tailGroup,
    dorsalFin,
    leftFin,
    rightFin,
    leftGill,
    rightGill,
    upperJawGroup,
    jawGroup,
    mouthCavity,
    mouthPoint,
    crownGroup,
    royalGem,
    dangerRing,
    dangerRingMat,
    setMouthOpen,
    dispose() {
      localMats.forEach((m) => m.dispose());
    },
  };
}

export interface CoralReefWorld {
  root: THREE.Group;
  applyTheme: (theme: ReefBiomeTheme) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Lush Open-Horizon 3D Underwater Coral Reef & Aquatic Plant Garden.
 * ARCHITECTURAL DEPTH GUARANTEE:
 * - ALL terrain, boulders, moss, seagrass, kelp, corals, and anemones sit strictly behind
 *   the fish swim plane (z <= -6.2) AND the front seabed lip curves steeply down below the
 *   camera frustum so NO FISH (from Lv.1 to giant Lv.10) can EVER clip behind or under the ground!
 */
export function createCoralReefWorld(
  sandTex: SandTextureSet,
  maxAnisotropy: number
): CoralReefWorld {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const mossyRockTex = createMossyRockTextures(maxAnisotropy);
  const kelpFrondTex = createKelpFrondTexture(maxAnisotropy);
  const seaFanTex = createSeaFanTexture(maxAnisotropy);
  texs.push(kelpFrondTex, seaFanTex);

  // 1. Terraced Background Seabed (plane centered at z = -34, width 210, depth 62 => z in [-65, -3])
  // Gently drops down toward the viewer for z > -10 so it NEVER crosses the z = 0 swim plane!
  const groundHeightAt = (x: number, z: number) => {
    const frontDrop = z > -11 ? Math.pow((z + 11) / 8, 2) * 7.8 : 0;
    const backRise = z < -14 ? (-z - 14) * 0.16 : 0;
    return (
      -10.6 -
      frontDrop +
      backRise +
      Math.sin(x * 0.12) * Math.cos(z * 0.11) * 0.85 +
      Math.sin(x * 0.045 + z * 0.07) * 1.15
    );
  };

  const seabedGeo = trackGeo(new THREE.PlaneGeometry(210, 62, 56, 32));
  seabedGeo.rotateX(-Math.PI / 2);
  const posAttr = seabedGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i);
    const wz = posAttr.getZ(i) - 34; // world Z in [-65, -3]
    posAttr.setY(i, groundHeightAt(wx, wz));
  }
  seabedGeo.computeVertexNormals();

  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sandTex.albedo,
      bumpMap: sandTex.bump,
      bumpScale: 0.22,
      color: 0xd4be92,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const seabed = new THREE.Mesh(seabedGeo, sandMat);
  seabed.position.set(0, 0, -34);
  seabed.receiveShadow = true;
  root.add(seabed);

  // 2. Moss-Draped Reef Boulders (strictly z <= -8.5!)
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1, 2));
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mossyRockTex.albedo,
      bumpMap: mossyRockTex.bump,
      bumpScale: 0.26,
      color: 0xaabec6,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const rockCount = 56;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rockAnchors: { x: number; y: number; z: number; sx: number; sy: number }[] = [];

  for (let i = 0; i < rockCount; i++) {
    const rx = ((i * 21.3) % 84) - 42;
    const rz = -9.2 - ((i * 7.1) % 26);
    const sx = 1.7 + ((i * 1.7) % 3.8);
    const sy = 1.3 + ((i * 2.1) % 4.2);
    const sz = 1.5 + ((i * 1.3) % 3.0);
    const gy = groundHeightAt(rx, rz);
    const ry = gy + sy * 0.34;
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(((i * 0.3) % 0.4) - 0.2, i * 1.1, ((i * 0.25) % 0.35) - 0.17);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    const shade = 0.78 + (i % 5) * 0.08;
    color.setRGB(shade * 0.9, shade * 1.02, shade * 0.96);
    rocks.setColorAt(i, color);
    rockAnchors.push({ x: rx, y: ry + sy * 0.65, z: rz, sx, sy });
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  rocks.receiveShadow = true;
  root.add(rocks);

  // 3. Lush Velvet Moss Cushions & Algae Pillows Hugging Boulders & Floor (z <= -8.0!)
  const mossGeo = trackGeo(new THREE.IcosahedronGeometry(0.65, 1));
  mossGeo.scale(1.25, 0.56, 1.15);
  const mossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const mossCount = 140;
  const mossCushions = new THREE.InstancedMesh(mossGeo, mossMat, mossCount);
  const mossSeeds: number[] = [];

  for (let i = 0; i < mossCount; i++) {
    let mx: number;
    let my: number;
    let mz: number;
    if (i < 88) {
      const r = rockAnchors[i % rockAnchors.length];
      const ang = i * 2.1;
      const dist = (i % 3) * 0.34 * r.sx;
      mx = r.x + Math.cos(ang) * dist;
      mz = Math.min(-8.2, r.z + Math.sin(ang) * dist * 0.65);
      my = r.y - (i % 3) * 0.28;
    } else {
      mx = ((i * 15.7) % 72) - 36;
      mz = -8.6 - ((i * 6.1) % 20);
      my = groundHeightAt(mx, mz) + 0.08;
    }
    const sc = 0.65 + ((i * 0.29) % 1.4);
    dummy.position.set(mx, my, mz);
    dummy.rotation.set(((i * 0.3) % 0.4) - 0.2, i * 1.4, ((i * 0.2) % 0.4) - 0.2);
    dummy.scale.set(sc * 1.1, sc * 0.85, sc);
    dummy.updateMatrix();
    mossCushions.setMatrixAt(i, dummy.matrix);
    mossSeeds.push(i % 4);
  }
  mossCushions.instanceMatrix.needsUpdate = true;
  mossCushions.computeBoundingSphere();
  root.add(mossCushions);

  // 4. Dense Swaying Seagrass Meadow ("cỏ biển", strictly z <= -7.8!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.12, 0);
  bladeShape.quadraticCurveTo(-0.08, 1.45, 0.16, 2.85);
  bladeShape.quadraticCurveTo(0.06, 1.4, 0.12, 0);
  bladeShape.closePath();
  const seagrassGeo = trackGeo(new THREE.ShapeGeometry(bladeShape, 6));
  const seagrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const seagrassCount = 252;
  const seagrass = new THREE.InstancedMesh(seagrassGeo, seagrassMat, seagrassCount);
  const seagrassData: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    sx: number;
    sy: number;
    phase: number;
    shadeIdx: number;
  }[] = [];

  for (let i = 0; i < seagrassCount; i++) {
    const tuftIdx = Math.floor(i / 6);
    const inTuft = i % 6;
    const tx = ((tuftIdx * 14.3) % 72) - 36;
    const tz = -8.2 - ((tuftIdx * 4.7) % 19);
    const ang = (inTuft / 6) * Math.PI * 2 + tuftIdx;
    const rad = 0.2 + (inTuft % 3) * 0.24;
    const gx = tx + Math.cos(ang) * rad;
    const gz = Math.min(-7.8, tz + Math.sin(ang) * rad);
    const gy = groundHeightAt(gx, gz) - 0.15;
    const sy = 0.8 + ((i * 0.37) % 1.45);
    const sx = 0.85 + (i % 3) * 0.22;
    seagrassData.push({
      x: gx,
      y: gy,
      z: gz,
      rotY: ang,
      sx,
      sy,
      phase: tuftIdx * 0.6 + inTuft * 0.25,
      shadeIdx: i % 4,
    });
  }
  seagrass.frustumCulled = false;
  root.add(seagrass);

  // 5. Lush Leafy Kelp & Seaweed Forest (strictly behind swim plane, z <= -6.8!)
  const kelpPlaneGeo = trackGeo(new THREE.PlaneGeometry(2.5, 6.8, 2, 8));
  kelpPlaneGeo.translate(0, 3.3, 0);
  const kPos = kelpPlaneGeo.attributes.position;
  for (let i = 0; i < kPos.count; i++) {
    const ky = kPos.getY(i);
    kPos.setZ(i, Math.sin((ky / 6.8) * Math.PI * 1.4) * 0.36);
  }
  kelpPlaneGeo.computeVertexNormals();

  const kelpMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: kelpFrondTex,
      alphaTest: 0.28,
      color: 0xbef264,
      roughness: 0.68,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const kelpList: { group: THREE.Group; phase: number; baseRotY: number; amp: number }[] = [];
  for (let i = 0; i < 36; i++) {
    const kx = ((i * 11.7) % 64) - 32;
    const kz = -7.6 - ((i * 4.3) % 17);
    const cluster = new THREE.Group();
    cluster.position.set(kx, groundHeightAt(kx, kz) - 0.25, kz);
    const sc = 0.8 + (i % 5) * 0.3;
    cluster.scale.set(sc, sc * (0.98 + (i % 3) * 0.16), sc);
    const rotY = (i * 0.95) % Math.PI;
    cluster.rotation.y = rotY;

    const f1 = new THREE.Mesh(kelpPlaneGeo, kelpMat);
    const f2 = new THREE.Mesh(kelpPlaneGeo, kelpMat);
    f2.rotation.y = Math.PI * 0.42;
    f2.scale.set(0.86, 0.88, 0.86);
    cluster.add(f1, f2);

    root.add(cluster);
    kelpList.push({
      group: cluster,
      phase: i * 0.65,
      baseRotY: rotY,
      amp: 0.15,
    });
  }

  // 6. Lacy Branching Sea Fans (Gorgonians) perched on background boulders
  const fanGeo = trackGeo(new THREE.PlaneGeometry(2.8, 2.8, 1, 1));
  fanGeo.translate(0, 1.35, 0);
  const fanMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: seaFanTex,
      alphaTest: 0.25,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const seaFans: { mesh: THREE.Mesh; phase: number; baseRotY: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const r = rockAnchors[(i * 2) % rockAnchors.length];
    const fan = new THREE.Mesh(fanGeo, fanMat);
    fan.position.set(r.x + (i % 2 === 0 ? 0.6 : -0.6), r.y - 0.35, r.z + 0.45);
    const sc = 0.78 + (i % 4) * 0.28;
    fan.scale.setScalar(sc);
    const rotY = ((i * 0.6) % 1.2) - 0.6;
    fan.rotation.y = rotY;
    root.add(fan);
    seaFans.push({ mesh: fan, phase: i * 0.8, baseRotY: rotY });
  }

  // 7. Instanced Multi-Branch Staghorn Corals (strictly z <= -8.0!)
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.36, 2.3, 7));
  branchGeo.translate(0, 1.1, 0);
  const coralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.04,
    })
  );
  const coralCount = 96;
  const corals = new THREE.InstancedMesh(branchGeo, coralMat, coralCount);
  const coralSeeds: { paletteIdx: number }[] = [];
  for (let i = 0; i < coralCount; i++) {
    const clump = Math.floor(i / 3);
    const sub = i % 3;
    const cx = ((clump * 16.3) % 68) - 34;
    const cz = -8.4 - ((clump * 5.7) % 18);
    const gy = groundHeightAt(cx, cz);
    const sc = 0.64 + ((clump * 0.33) % 1.2);
    dummy.position.set(cx, gy - 0.12, cz);
    dummy.rotation.set(
      (sub === 0 ? 0 : sub === 1 ? 0.38 : -0.32),
      clump * 1.3 + sub * 2.1,
      (sub === 0 ? 0.12 : sub === 1 ? 0.45 : -0.45)
    );
    dummy.scale.set(sc * 0.72, sc * (sub === 0 ? 1.15 : 0.88), sc * 0.72);
    dummy.updateMatrix();
    corals.setMatrixAt(i, dummy.matrix);
    coralSeeds.push({ paletteIdx: clump % 3 });
  }
  corals.instanceMatrix.needsUpdate = true;
  corals.computeBoundingSphere();
  root.add(corals);

  // Waving Sea Anemone Tentacle Crowns perched atop background boulders
  const anemoneGeo = trackGeo(new THREE.ConeGeometry(0.12, 1.05, 6));
  anemoneGeo.translate(0, 0.5, 0);
  const anemoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.04,
    })
  );
  const anemoneCount = 84;
  const anemones = new THREE.InstancedMesh(anemoneGeo, anemoneMat, anemoneCount);
  const anemoneData: {
    x: number;
    y: number;
    z: number;
    tiltX: number;
    tiltZ: number;
    rotY: number;
    sc: number;
    phase: number;
    paletteIdx: number;
  }[] = [];
  for (let i = 0; i < anemoneCount; i++) {
    const clump = Math.floor(i / 6);
    const tIdx = i % 6;
    const r = rockAnchors[(clump * 3 + 1) % rockAnchors.length];
    const ang = (tIdx / 6) * Math.PI * 2;
    anemoneData.push({
      x: r.x + Math.cos(ang) * 0.24,
      y: r.y - 0.15,
      z: r.z + Math.sin(ang) * 0.24,
      tiltX: Math.sin(ang) * 0.42,
      tiltZ: Math.cos(ang) * 0.42,
      rotY: ang,
      sc: 0.8 + (clump % 3) * 0.25,
      phase: clump * 0.9 + tIdx * 0.4,
      paletteIdx: clump % 3,
    });
  }
  anemones.frustumCulled = false;
  root.add(anemones);

  // 8. Gentle Low-Glare Volumetric Sunbeams
  const beamGeo = trackGeo(new THREE.ConeGeometry(5.2, 32, 12, 1, true));
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbaf2ff,
      transparent: true,
      opacity: 0.048,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const sunbeams: THREE.Mesh[] = [];
  [-15, -5, 5.5, 16].forEach((bx, idx) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, 6.0, -10.5 - idx * 2.2);
    beam.rotation.z = -0.22;
    root.add(beam);
    sunbeams.push(beam);
  });

  // 9. Ambient Rising Bubbles + Drifting Plankton Motes (behind swim plane)
  const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  const bubbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcf8ff,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.48,
    })
  );
  const bubbleCount = 64;
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  bubbles.frustumCulled = false;
  const bubbleState = Array.from({ length: bubbleCount }, (_, i) => ({
    x: ((i * 19.3) % 48) - 24,
    y: ((i * 6.7) % 24) - 11,
    z: -4.2 - ((i * 3.1) % 14),
    speed: 0.85 + (i % 5) * 0.24,
    scale: 0.45 + (i % 4) * 0.34,
    phase: i * 0.8,
  }));
  root.add(bubbles);

  const moteGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const moteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd9f99d,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  const moteCount = 84;
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  motes.frustumCulled = false;
  const moteState = Array.from({ length: moteCount }, (_, i) => ({
    x: ((i * 15.9) % 44) - 22,
    y: ((i * 7.1) % 20) - 9.5,
    z: -4.5 - ((i * 2.7) % 14),
    speedX: 0.25 + (i % 4) * 0.12,
    phase: i * 1.1,
    scale: 0.55 + (i % 3) * 0.32,
  }));
  root.add(motes);

  const applyTheme = (theme: ReefBiomeTheme) => {
    sandMat.color.setHex(theme.sandHex);
    kelpMat.color.setHex(theme.kelpHex).lerp(new THREE.Color(0xcffafe), 0.22);
    rockMat.color.setHex(theme.fogHex).lerp(new THREE.Color(0x94b8b4), 0.62);
    fanMat.color.setHex(theme.coralPalette[0]).lerp(new THREE.Color(0xffffff), 0.25);

    const c = new THREE.Color();
    const mossBase = new THREE.Color(theme.kelpHex);
    const mossBright = mossBase.clone().lerp(new THREE.Color(0x84cc16), 0.42);
    const mossDeep = mossBase.clone().multiplyScalar(0.68);

    for (let i = 0; i < mossCount; i++) {
      const idx = mossSeeds[i];
      c.copy(
        idx === 0
          ? mossBase
          : idx === 1
            ? mossBright
            : idx === 2
              ? mossDeep
              : mossBase.clone().lerp(new THREE.Color(0x2dd4bf), 0.28)
      );
      mossCushions.setColorAt(i, c);
    }
    if (mossCushions.instanceColor) mossCushions.instanceColor.needsUpdate = true;

    for (let i = 0; i < seagrassCount; i++) {
      const idx = seagrassData[i].shadeIdx;
      c.copy(
        idx === 0
          ? mossBright
          : idx === 1
            ? mossBase
            : idx === 2
              ? mossDeep
              : mossBright.clone().lerp(new THREE.Color(0x34d399), 0.38)
      );
      seagrass.setColorAt(i, c);
    }
    if (seagrass.instanceColor) seagrass.instanceColor.needsUpdate = true;

    for (let i = 0; i < coralCount; i++) {
      const hex = theme.coralPalette[coralSeeds[i].paletteIdx];
      c.setHex(hex).multiplyScalar(0.84 + (i % 4) * 0.06);
      corals.setColorAt(i, c);
    }
    if (corals.instanceColor) corals.instanceColor.needsUpdate = true;

    for (let i = 0; i < anemoneCount; i++) {
      const hex = theme.coralPalette[anemoneData[i].paletteIdx];
      c.setHex(hex).lerp(new THREE.Color(0xfef08a), 0.22);
      anemones.setColorAt(i, c);
    }
    if (anemones.instanceColor) anemones.instanceColor.needsUpdate = true;
  };

  return {
    root,
    applyTheme,
    update(elapsed: number, dt: number) {
      sandTex.albedo.offset.x = (elapsed * 0.015) % 1;
      sandTex.albedo.offset.y = Math.sin(elapsed * 0.18) * 0.04;

      for (let i = 0; i < kelpList.length; i++) {
        const k = kelpList[i];
        k.group.rotation.z = Math.sin(elapsed * 1.25 + k.phase) * k.amp;
        k.group.rotation.x = Math.cos(elapsed * 0.9 + k.phase) * (k.amp * 0.55);
        k.group.rotation.y = k.baseRotY + Math.sin(elapsed * 0.65 + k.phase) * 0.1;
      }

      for (let i = 0; i < seaFans.length; i++) {
        const f = seaFans[i];
        f.mesh.rotation.z = Math.sin(elapsed * 1.1 + f.phase) * 0.09;
        f.mesh.rotation.y = f.baseRotY + Math.cos(elapsed * 0.75 + f.phase) * 0.08;
      }

      for (let i = 0; i < seagrassCount; i++) {
        const g = seagrassData[i];
        const wave = Math.sin(elapsed * 1.7 + g.phase + g.x * 0.18) * 0.22;
        dummy.position.set(g.x, g.y, g.z);
        dummy.rotation.set(wave * 0.35, g.rotY, wave);
        dummy.scale.set(g.sx, g.sy, 1);
        dummy.updateMatrix();
        seagrass.setMatrixAt(i, dummy.matrix);
      }
      seagrass.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < anemoneCount; i++) {
        const a = anemoneData[i];
        const w = Math.sin(elapsed * 2.1 + a.phase) * 0.18;
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(a.tiltX + w, a.rotY, a.tiltZ - w * 0.8);
        dummy.scale.setScalar(a.sc);
        dummy.updateMatrix();
        anemones.setMatrixAt(i, dummy.matrix);
      }
      anemones.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < sunbeams.length; i++) {
        sunbeams[i].rotation.z = -0.22 + Math.sin(elapsed * 0.45 + i * 1.4) * 0.035;
      }

      for (let i = 0; i < bubbleCount; i++) {
        const b = bubbleState[i];
        b.y += b.speed * dt;
        if (b.y > 13.0) b.y = -11.0;
        const wobbleX = Math.sin(elapsed * 1.8 + b.phase) * 0.25;
        dummy.position.set(b.x + wobbleX, b.y, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        bubbles.setMatrixAt(i, dummy.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < moteCount; i++) {
        const m = moteState[i];
        m.x += m.speedX * dt;
        if (m.x > 22) m.x = -22;
        const my = m.y + Math.sin(elapsed * 0.9 + m.phase) * 0.35;
        dummy.position.set(m.x, my, m.z);
        dummy.rotation.set(elapsed + m.phase, elapsed * 0.7, 0);
        dummy.scale.setScalar(m.scale);
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mossyRockTex.dispose();
      texs.forEach((t) => t.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
