import * as THREE from 'three';
import { DualBiomeTheme, EnemyLane, EnemyTier } from './dualBladeLevels';

export interface StoneTextureSet {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * 1024x1024 procedural chiseled stone flagstone albedo + matching height/bump map.
 */
export function createDetailedStoneTextures(
  baseHex: number,
  maxAnisotropy: number
): StoneTextureSet {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  ctx.fillStyle = `rgb(${Math.max(0, br - 38)},${Math.max(0, bg - 38)},${Math.max(0, bb - 34)})`;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const xOff = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + xOff;
      const hash = Math.sin(r * 19.3 + c * 43.7) * 0.5 + 0.5;
      const delta = (hash - 0.5) * 24;
      const cr = Math.min(255, Math.max(0, Math.round(br + delta)));
      const cg = Math.min(255, Math.max(0, Math.round(bg + delta)));
      const cb = Math.min(255, Math.max(0, Math.round(bb + delta * 1.06)));

      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(x + 6, y + 6, colW - 12, rowH - 12);

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 6, y + 6, colW - 12, 3);
      ctx.fillRect(x + 6, y + 6, 3, rowH - 12);

      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(x + 6, y + rowH - 10, colW - 12, 4);
      ctx.fillRect(x + colW - 10, y + 6, 4, rowH - 12);

      const bumpVal = Math.round(170 + hash * 45);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(x + 8, y + 8, colW - 16, rowH - 16);
      bCtx.strokeStyle = 'rgb(105,105,105)';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(x + 7, y + 7, colW - 14, rowH - 14);
    }
  }

  for (let i = 0; i < 6500; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const w = 1 + Math.random() * 2.2;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(px, py, w, w);
    bCtx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    bCtx.fillRect(px, py, w, w);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = Math.min(16, maxAnisotropy);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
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
 * Procedural Forged Damascus Steel texture for long greatsword blades.
 */
export function createDamascusBladeTexture(
  tintHex: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const tint = new THREE.Color(tintHex);
  const tr = Math.round(tint.r * 255);
  const tg = Math.round(tint.g * 255);
  const tb = Math.round(tint.b * 255);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, `rgb(${Math.min(255, tr + 38)},${Math.min(255, tg + 38)},${Math.min(255, tb + 42)})`);
  grad.addColorStop(0.24, `rgb(${tr},${tg},${tb})`);
  grad.addColorStop(0.5, `rgb(${Math.max(0, tr - 32)},${Math.max(0, tg - 32)},${Math.max(0, tb - 28)})`);
  grad.addColorStop(0.76, `rgb(${tr},${tg},${tb})`);
  grad.addColorStop(1.0, `rgb(${Math.min(255, tr + 38)},${Math.min(255, tg + 38)},${Math.min(255, tb + 42)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.lineWidth = 2.0;
  for (let i = 0; i < 52; i++) {
    const yBase = (i / 52) * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(8,14,26,0.18)';
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 14) {
      const wave = Math.sin(x * 0.036 + i * 0.65) * 7 + Math.cos(x * 0.08 - i * 0.9) * 2.5;
      if (x === 0) ctx.moveTo(x, yBase + wave);
      else ctx.lineTo(x, yBase + wave);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 110; i++) {
    ctx.fillRect(Math.random() * 512, 0, 1.1, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  return tex;
}

/** Calm dusk/biome sky gradient */
export function createSkyBackdropTexture(theme: DualBiomeTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, theme.skyTop);
  grad.addColorStop(0.56, theme.skyMid);
  grad.addColorStop(1.0, theme.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 170; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 240;
    const rad = Math.random() * 1.15 + 0.35;
    ctx.fillStyle = `rgba(218, 234, 252, ${0.15 + Math.random() * 0.38})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const band = ctx.createRadialGradient(256, 450, 16, 256, 450, 270);
  band.addColorStop(0, 'rgba(220, 196, 168, 0.08)');
  band.addColorStop(1, 'rgba(220, 196, 168, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 210, 512, 302);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial contact shadow disc texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.64)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.26)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Extended Heroic 16-part Legendary Greatsword (~6.5 units blade length!)
 * Pivoted cleanly at the hilt grip so raising it high and chopping straight DOWN slams the
 * long Damascus blade dramatically onto the stone road in front of the bastion!
 */
function buildHeroicGreatsword(
  side: 'left' | 'right',
  bladeTex: THREE.CanvasTexture,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const isLeft = side === 'left';
  const group = new THREE.Group();

  const damascusMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: bladeTex,
      color: isLeft ? 0xd8dce4 : 0xd0e2f0,
      metalness: 0.94,
      roughness: 0.17,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    })
  );
  const darkFullerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0x2a141a : 0x102033,
      metalness: 0.82,
      roughness: 0.34,
    })
  );
  const runeInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0xe11d48 : 0x0ea5e9,
      emissive: isLeft ? 0xbe123c : 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const guardMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLeft ? 0xc7953e : 0xa5bed4,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.45,
    })
  );
  const filigreeDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0x331d1f : 0x1b293d,
      metalness: 0.76,
      roughness: 0.38,
    })
  );
  const leatherGripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0x3a181c : 0x14243b,
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  // 1. Long Heroic Tapered Greatsword Blade (length = 6.35 units, slender noble proportion!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 6.35); // Razor-sharp tip reaching far down the bridge on slam
  bladeShape.quadraticCurveTo(0.22, 5.25, 0.27, 3.8);
  bladeShape.quadraticCurveTo(0.3, 2.0, 0.24, 0.65);
  bladeShape.lineTo(0.16, 0.38); // Sculpted ricasso waist
  bladeShape.lineTo(0.2, 0.0);
  bladeShape.lineTo(-0.2, 0.0);
  bladeShape.lineTo(-0.16, 0.38);
  bladeShape.lineTo(-0.24, 0.65);
  bladeShape.quadraticCurveTo(-0.3, 2.0, -0.27, 3.8);
  bladeShape.quadraticCurveTo(-0.22, 5.25, 0, 6.35);
  bladeShape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.028,
      bevelSegments: 3,
      curveSegments: 18,
    })
  );
  bladeGeo.translate(0, 0, -0.025);
  const bladeMesh = new THREE.Mesh(bladeGeo, damascusMat);
  bladeMesh.castShadow = true;
  group.add(bladeMesh);

  // 2. Elongated Recessed Dark Fuller Groove + Fine Glowing Vein
  const fullerGroove = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, 3.8, 0.1)),
    darkFullerMat
  );
  fullerGroove.position.set(0, 2.6, 0);
  group.add(fullerGroove);

  const runeVein = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.032, 3.45, 0.112)),
    runeInlayMat
  );
  runeVein.position.set(0, 2.6, 0);
  group.add(runeVein);

  // 4 Ornate Diamond Metallic Inlays along the lower spine
  for (let i = 0; i < 4; i++) {
    const pip = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.052, 0)), guardMetalMat);
    pip.position.set(0, 0.85 + i * 0.65, 0.068);
    pip.scale.set(0.85, 1.45, 0.4);
    group.add(pip);

    const pipBack = pip.clone();
    pipBack.position.z = -0.068;
    group.add(pipBack);
  }

  // 3. Wide Swept Winged Crossguard
  const guardShape = new THREE.Shape();
  guardShape.moveTo(0, 0.32);
  guardShape.lineTo(0.24, 0.12);
  guardShape.quadraticCurveTo(0.75, 0.14, 1.08, 0.46);
  guardShape.quadraticCurveTo(0.86, 0.04, 0.46, -0.1);
  guardShape.lineTo(0.22, -0.18);
  guardShape.lineTo(0, -0.24);
  guardShape.lineTo(-0.22, -0.18);
  guardShape.lineTo(-0.46, -0.1);
  guardShape.quadraticCurveTo(-0.86, 0.04, -1.08, 0.46);
  guardShape.quadraticCurveTo(-0.75, 0.14, -0.24, 0.12);
  guardShape.closePath();

  const guardGeo = trackGeo(
    new THREE.ExtrudeGeometry(guardShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.026,
      bevelSegments: 2,
      curveSegments: 14,
    })
  );
  guardGeo.translate(0, 0, -0.07);
  const guardMesh = new THREE.Mesh(guardGeo, guardMetalMat);
  guardMesh.castShadow = true;
  group.add(guardMesh);

  const collarRing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.5, 0.14, 0.23)),
    filigreeDarkMat
  );
  collarRing.position.set(0, 0.07, 0);
  group.add(collarRing);

  const bezelGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.032, 8, 6));
  const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.12, 0));
  [0.12, -0.12].forEach((zOff) => {
    const bezel = new THREE.Mesh(bezelGeo, guardMetalMat);
    bezel.position.set(0, -0.01, zOff);
    group.add(bezel);

    const gem = new THREE.Mesh(gemGeo, runeInlayMat);
    gem.position.set(0, -0.01, zOff * 1.08);
    gem.scale.set(0.85, 1.15, 0.45);
    group.add(gem);
  });

  // 4. Two-Handed Fluted Leather Grip (LatheGeometry)
  const gripPoints = [
    new THREE.Vector2(0.105, -0.18),
    new THREE.Vector2(0.088, -0.38),
    new THREE.Vector2(0.1, -0.66),
    new THREE.Vector2(0.082, -0.96),
    new THREE.Vector2(0.095, -1.2),
  ];
  const gripMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(gripPoints, 16)),
    leatherGripMat
  );
  group.add(gripMesh);

  const wireGeo = trackGeo(new THREE.TorusGeometry(0.098, 0.018, 8, 16));
  [-0.34, -0.66, -0.96].forEach((gy) => {
    const w = new THREE.Mesh(wireGeo, guardMetalMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(0, gy, 0);
    group.add(w);
  });

  // 5. Crowned Tear-Drop Pommel + Crystal Cap
  const pommelPoints = [
    new THREE.Vector2(0.092, -1.18),
    new THREE.Vector2(0.175, -1.32),
    new THREE.Vector2(0.145, -1.45),
    new THREE.Vector2(0.055, -1.56),
  ];
  const pommelMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(pommelPoints, 12)),
    guardMetalMat
  );
  group.add(pommelMesh);

  const pommelGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.13, 0)),
    runeInlayMat
  );
  pommelGem.position.set(0, -1.62, 0);
  pommelGem.scale.set(0.85, 1.25, 0.85);
  group.add(pommelGem);

  return group;
}

export interface BladeContactState {
  active: boolean;
  cleaving: boolean;
  chopId: number;
  chopT: number;
}

export interface GuardianUpdateResult {
  leftJustLanded: boolean;
  rightJustLanded: boolean;
}

export interface DualSwordGuardianRig {
  root: THREE.Group;
  leftSwordPivot: THREE.Group;
  rightSwordPivot: THREE.Group;
  coreCrystal: THREE.Mesh;
  triggerLeftChop: () => number;
  triggerRightChop: () => number;
  triggerCoreDamage: () => void;
  getBladeState: (
    side: EnemyLane,
    outBase: THREE.Vector3,
    outTip: THREE.Vector3
  ) => BladeContactState;
  update: (elapsed: number, dt: number, hpRatio: number) => GuardianUpdateResult;
  dispose: () => void;
}

/**
 * Foreground Citadel Bastion with TWO Extended Heroic Greatswords poised HIGH overhead
 * ready to perform dramatic vertical overhead CHOP-DOWN slams directly onto the stone bridge!
 */
export function createDualSwordGuardianRig(
  stones: StoneTextureSet,
  contactShadowTex: THREE.CanvasTexture,
  maxAnisotropy: number
): DualSwordGuardianRig {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const localTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const leftBladeTex = createDamascusBladeTexture(0xc2cad6, maxAnisotropy);
  const rightBladeTex = createDamascusBladeTexture(0xbcd0e2, maxAnisotropy);
  localTex.push(leftBladeTex, rightBladeTex);

  const bastionStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stones.albedo,
      bumpMap: stones.bump,
      bumpScale: 0.06,
      color: 0x5c6a80,
      roughness: 0.86,
      metalness: 0.08,
    })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222b38,
      roughness: 0.42,
      metalness: 0.72,
    })
  );
  const bronzeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2923c,
      roughness: 0.28,
      metalness: 0.86,
    })
  );

  // 1. Contact Shadow
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(12.2, 5.8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.02, 0);
  root.add(shadowPlane);

  // 2. Stepped Octagonal Citadel Gatehouse Platform
  const tier1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.55, 5.05, 0.85, 8)),
    bastionStoneMat
  );
  tier1.position.set(0, 0.425, 0);
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  root.add(tier1);

  const tier2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.25, 3.7, 0.55, 8)),
    darkIronMat
  );
  tier2.position.set(0, 1.12, 0);
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  root.add(tier2);

  const rimBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.38, 0.065, 8, 8)),
    bronzeTrimMat
  );
  rimBand.rotation.x = Math.PI / 2;
  rimBand.rotation.z = Math.PI / 8;
  rimBand.position.set(0, 1.38, 0);
  root.add(rimBand);

  const merlonGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.64, 0.54));
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    const m = new THREE.Mesh(merlonGeo, bastionStoneMat);
    m.position.set(Math.sin(a) * 4.2, 1.14, -Math.cos(a) * 3.9 + 0.35);
    m.rotation.y = -a;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }

  // Twin low-glare rune braziers
  const pedGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 1.22, 6));
  const bowlGeo = trackGeo(new THREE.CylinderGeometry(0.54, 0.28, 0.34, 6));
  const flameGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));

  const leftFlameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x9f1239,
      emissiveIntensity: 0.46,
      roughness: 0.34,
    })
  );
  const rightFlameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.46,
      roughness: 0.34,
    })
  );

  [-3.85, 3.85].forEach((bx, idx) => {
    const ped = new THREE.Mesh(pedGeo, darkIronMat);
    ped.position.set(bx, 1.4, -0.35);
    ped.castShadow = true;
    root.add(ped);

    const bowl = new THREE.Mesh(bowlGeo, bronzeTrimMat);
    bowl.position.set(bx, 2.08, -0.35);
    root.add(bowl);

    const flame = new THREE.Mesh(flameGeo, idx === 0 ? leftFlameMat : rightFlameMat);
    flame.position.set(bx, 2.46, -0.35);
    flame.scale.set(0.82, 1.32, 0.82);
    root.add(flame);
  });

  // 3. Central Faceted Citadel Ward Crystal
  const coreMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8c474,
      emissive: 0xa16207,
      emissiveIntensity: 0.36,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.9,
    })
  );
  const coreCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.56, 0)), coreMat);
  coreCrystal.position.set(0, 2.35, 0);
  coreCrystal.scale.set(0.82, 1.42, 0.82);
  coreCrystal.castShadow = true;
  root.add(coreCrystal);

  const coreRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.92, 0.045, 8, 24)),
    bronzeTrimMat
  );
  coreRing.position.set(0, 2.35, 0);
  coreRing.rotation.x = Math.PI / 2.35;
  root.add(coreRing);

  // 4. TWO EXTENDED HEROIC GREATSWORDS poised HIGH for vertical downward CHOP!
  // Note: Turned 90deg on Y so the sharp cutting edge slices vertically straight down!
  const leftSwordPivot = new THREE.Group();
  const leftHome = new THREE.Vector3(-2.65, 2.65, -2.55);
  leftSwordPivot.position.copy(leftHome);
  const leftBladeObj = buildHeroicGreatsword('left', leftBladeTex, trackGeo, trackMat);
  leftBladeObj.rotation.y = Math.PI / 2; // Sharp edge faces forward (-Z) for vertical overhead chop!
  leftSwordPivot.add(leftBladeObj);
  root.add(leftSwordPivot);

  const rightSwordPivot = new THREE.Group();
  const rightHome = new THREE.Vector3(2.65, 2.65, -2.55);
  rightSwordPivot.position.copy(rightHome);
  const rightBladeObj = buildHeroicGreatsword('right', rightBladeTex, trackGeo, trackMat);
  rightBladeObj.rotation.y = -Math.PI / 2; // Sharp edge faces forward (-Z) for vertical overhead chop!
  rightSwordPivot.add(rightBladeObj);
  root.add(rightSwordPivot);

  // 5. Vertical Overhead Cleave Trail & Ground Slam Crack VFX (Left & Right)
  const createChopVfx = (xPos: number, colorHex: number, coreHex: number) => {
    const grp = new THREE.Group();
    grp.position.set(xPos, 0, -2.55);

    // Vertical quarter-disc slash ribbon sweeping overhead down into the stone floor
    const arcMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const arcGeo = trackGeo(new THREE.RingGeometry(4.2, 6.5, 24, 1, 0, Math.PI * 0.62));
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    // Align vertically along Y-Z plane so it curves overhead from +Y down to -Z!
    arcMesh.rotation.y = Math.PI / 2;
    arcMesh.position.set(0, 1.4, 0);
    grp.add(arcMesh);

    // Glowing straight cleave fissure along the stone floor where the blade slams!
    const crackMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: coreHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const crackMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.42, 6.6)),
      crackMat
    );
    crackMesh.rotation.x = -Math.PI / 2;
    crackMesh.position.set(0, 0.05, -4.1);
    grp.add(crackMesh);

    grp.visible = false;
    root.add(grp);
    return { grp, arcMat, crackMat, crackMesh };
  };

  const leftChopVfx = createChopVfx(-2.65, 0xe11d48, 0xfda4af);
  const rightChopVfx = createChopVfx(2.65, 0x0284c7, 0xbae6fd);

  // Chop animation progress: 0 = idle, goes 0 -> 1 over 0.62s
  let leftChopT = 0;
  let rightChopT = 0;
  let leftActive = false;
  let rightActive = false;
  let leftChopId = 0;
  let rightChopId = 0;
  let leftLanded = false;
  let rightLanded = false;
  let coreHitAnim = 0;

  /**
   * Maps normalized chop progress u in [0, 1] to overhead-raise -> SLAM DOWN -> impact hold -> rise back.
   */
  const evalChopCurve = (u: number) => {
    const idlePitch = 0.18;
    const peakRaisePitch = 0.54;
    const slamPitch = -1.52;

    if (u < 0.22) {
      const t = u / 0.22;
      const e = 1 - Math.pow(1 - t, 2);
      return {
        pitch: THREE.MathUtils.lerp(idlePitch, peakRaisePitch, e),
        liftY: e * 1.18,
        pushZ: e * 0.48,
        vfxArc: 0,
        vfxCrack: 0,
      };
    }
    if (u < 0.44) {
      const t = (u - 0.22) / 0.22;
      const e = t * t * t; // weighty accelerating slam!
      return {
        pitch: THREE.MathUtils.lerp(peakRaisePitch, slamPitch, e),
        liftY: THREE.MathUtils.lerp(1.18, -1.78, e),
        pushZ: THREE.MathUtils.lerp(0.48, -1.05, e),
        vfxArc: Math.sin(t * Math.PI) * 0.72,
        vfxCrack: t > 0.72 ? (t - 0.72) / 0.28 : 0,
      };
    }
    if (u < 0.64) {
      const t = (u - 0.44) / 0.2;
      const shudder = Math.sin(t * Math.PI * 4) * (1 - t) * 0.04;
      return {
        pitch: slamPitch + shudder,
        liftY: -1.78,
        pushZ: -1.05,
        vfxArc: (1 - t) * 0.32,
        vfxCrack: 1 - t * 0.35,
      };
    }
    const t = (u - 0.64) / 0.36;
    const e = 1 - Math.pow(1 - t, 3);
    return {
      pitch: THREE.MathUtils.lerp(slamPitch, idlePitch, e),
      liftY: THREE.MathUtils.lerp(-1.78, 0, e),
      pushZ: THREE.MathUtils.lerp(-1.05, 0, e),
      vfxArc: 0,
      vfxCrack: Math.max(0, (1 - t * 1.7) * 0.65),
    };
  };

  return {
    root,
    leftSwordPivot,
    rightSwordPivot,
    coreCrystal,
    triggerLeftChop() {
      leftActive = true;
      leftChopT = 0;
      leftLanded = false;
      leftChopId += 1;
      return leftChopId;
    },
    triggerRightChop() {
      rightActive = true;
      rightChopT = 0;
      rightLanded = false;
      rightChopId += 1;
      return rightChopId;
    },
    triggerCoreDamage() {
      coreHitAnim = 1.0;
    },
    getBladeState(side: EnemyLane, outBase: THREE.Vector3, outTip: THREE.Vector3) {
      const isLeft = side === 'left';
      const pivot = isLeft ? leftSwordPivot : rightSwordPivot;
      const active = isLeft ? leftActive : rightActive;
      const chopT = isLeft ? leftChopT : rightChopT;
      const chopId = isLeft ? leftChopId : rightChopId;

      pivot.updateMatrixWorld(true);
      // Blade runs from y = 0.25 (above crossguard) to y = 6.38 (blade tip) in pivot local space
      outBase.set(0, 0.25, 0).applyMatrix4(pivot.matrixWorld);
      outTip.set(0, 6.38, 0).applyMatrix4(pivot.matrixWorld);

      // Blade can physically slice monsters during the downward slam sweep & brief impact hold
      const cleaving = active && chopT >= 0.23 && chopT <= 0.56;
      return { active, cleaving, chopId, chopT };
    },
    update(elapsed: number, dt: number, hpRatio: number) {
      let leftJustLanded = false;
      let rightJustLanded = false;

      coreCrystal.rotation.y = elapsed * 1.05;
      coreCrystal.position.y = 2.35 + Math.sin(elapsed * 2.2) * 0.11;
      coreRing.rotation.z = -elapsed * 0.8;
      coreRing.rotation.x = Math.PI / 2.35 + Math.sin(elapsed * 1.5) * 0.09;

      if (coreHitAnim > 0) {
        coreHitAnim = Math.max(0, coreHitAnim - dt * 2.6);
        coreMat.emissive.setHex(0xdc2626);
        coreMat.emissiveIntensity = 0.45 + coreHitAnim * 0.55;
      } else {
        coreMat.emissive.setHex(hpRatio > 0.4 ? 0xa16207 : 0xbe123c);
        coreMat.emissiveIntensity = 0.34 + Math.sin(elapsed * 2.8) * 0.07;
      }

      // Left Greatsword Overhead Raise & Ground Slam
      if (leftActive) {
        leftChopT += dt / 0.62;
        if (!leftLanded && leftChopT >= 0.42) {
          leftLanded = true;
          leftJustLanded = true;
        }
        if (leftChopT >= 1) {
          leftActive = false;
          leftChopT = 0;
          leftChopVfx.grp.visible = false;
        } else {
          const c = evalChopCurve(leftChopT);
          leftSwordPivot.position.set(leftHome.x, leftHome.y + c.liftY, leftHome.z + c.pushZ);
          leftSwordPivot.rotation.set(c.pitch, 0, 0.04);
          leftChopVfx.grp.visible = c.vfxArc > 0.02 || c.vfxCrack > 0.02;
          leftChopVfx.arcMat.opacity = c.vfxArc;
          leftChopVfx.crackMat.opacity = c.vfxCrack * 0.82;
          leftChopVfx.crackMesh.scale.set(0.8 + c.vfxCrack * 0.5, 1, 1);
        }
      } else {
        leftSwordPivot.position.set(
          leftHome.x,
          leftHome.y + Math.sin(elapsed * 2.0) * 0.14,
          leftHome.z
        );
        leftSwordPivot.rotation.set(0.18 + Math.sin(elapsed * 1.5) * 0.035, 0, 0.06);
        leftChopVfx.grp.visible = false;
      }

      // Right Greatsword Overhead Raise & Ground Slam
      if (rightActive) {
        rightChopT += dt / 0.62;
        if (!rightLanded && rightChopT >= 0.42) {
          rightLanded = true;
          rightJustLanded = true;
        }
        if (rightChopT >= 1) {
          rightActive = false;
          rightChopT = 0;
          rightChopVfx.grp.visible = false;
        } else {
          const c = evalChopCurve(rightChopT);
          rightSwordPivot.position.set(rightHome.x, rightHome.y + c.liftY, rightHome.z + c.pushZ);
          rightSwordPivot.rotation.set(c.pitch, 0, -0.04);
          rightChopVfx.grp.visible = c.vfxArc > 0.02 || c.vfxCrack > 0.02;
          rightChopVfx.arcMat.opacity = c.vfxArc;
          rightChopVfx.crackMat.opacity = c.vfxCrack * 0.82;
          rightChopVfx.crackMesh.scale.set(0.8 + c.vfxCrack * 0.5, 1, 1);
        }
      } else {
        rightSwordPivot.position.set(
          rightHome.x,
          rightHome.y + Math.sin(elapsed * 2.0 + 1.3) * 0.14,
          rightHome.z
        );
        rightSwordPivot.rotation.set(0.18 + Math.sin(elapsed * 1.5 + 1.0) * 0.035, 0, -0.06);
        rightChopVfx.grp.visible = false;
      }

      return { leftJustLanded, rightJustLanded };
    },
    dispose() {
      localTex.forEach((t) => t.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface ArenaWorld {
  root: THREE.Group;
  applyTheme: (theme: DualBiomeTheme) => void;
  dispose: () => void;
}

/**
 * Unified Ancient Stone Causeway Bridge (NO center divider line!) with a subtle carved
 * stone melee-zone threshold band across the road near the bastion so players feel the chop distance.
 */
export function createArenaWorld(stones: StoneTextureSet): ArenaWorld {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const bridgeAlbedo = stones.albedo.clone();
  bridgeAlbedo.needsUpdate = true;
  bridgeAlbedo.repeat.set(3, 15);

  const bridgeBump = stones.bump.clone();
  bridgeBump.needsUpdate = true;
  bridgeBump.repeat.set(3, 15);

  const bridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bridgeAlbedo,
      bumpMap: bridgeBump,
      bumpScale: 0.09,
      color: 0x566478,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const parapetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stones.albedo,
      bumpMap: stones.bump,
      bumpScale: 0.05,
      color: 0x414e61,
      roughness: 0.84,
      metalness: 0.12,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222c3b,
      roughness: 0.42,
      metalness: 0.68,
    })
  );
  const valleyFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x131d2c,
      roughness: 0.95,
      metalness: 0.04,
    })
  );
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c374a,
      roughness: 0.92,
      metalness: 0.06,
    })
  );
  const warmLanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd99b43,
      emissive: 0x92400e,
      emissiveIntensity: 0.42,
      roughness: 0.34,
    })
  );
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const meleeThresholdMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2923c,
      emissive: 0x78350f,
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.72,
    })
  );

  const valleyFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(260, 260)),
    valleyFloorMat
  );
  valleyFloor.rotation.x = -Math.PI / 2;
  valleyFloor.position.set(0, -4.8, -46);
  valleyFloor.receiveShadow = true;
  root.add(valleyFloor);

  // Unified Continuous Stone Bridge (no center split!)
  const bridgeDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 1.3, 76)),
    bridgeMat
  );
  bridgeDeck.position.set(0, -0.65, -32);
  bridgeDeck.receiveShadow = true;
  root.add(bridgeDeck);

  // Subtle carved bronze horizontal threshold strip aligned to the real physical tip of the greatswords (z = -6.3)
  const meleeBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.0, 0.035, 0.16)),
    meleeThresholdMat
  );
  meleeBar.position.set(0, 0.025, -6.3);
  root.add(meleeBar);

  // Natural Stone Side Curbs
  const curbGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.14, 72));
  [-5.65, 5.65].forEach((cx) => {
    const curb = new THREE.Mesh(curbGeo, parapetMat);
    curb.position.set(cx, 0.07, -31);
    curb.receiveShadow = true;
    root.add(curb);
  });

  // Side Parapets, Carved Pillars & Subtle Warm Lanterns
  const wallGeo = trackGeo(new THREE.BoxGeometry(0.62, 1.05, 72));
  const copingGeo = trackGeo(new THREE.BoxGeometry(0.78, 0.18, 72));
  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.04, 2.8, 1.04));
  const capGeo = trackGeo(new THREE.ConeGeometry(0.82, 0.72, 4));
  const lanternGeo = trackGeo(new THREE.OctahedronGeometry(0.19, 0));

  [-6.25, 6.25].forEach((sideX) => {
    const wall = new THREE.Mesh(wallGeo, parapetMat);
    wall.position.set(sideX, 0.52, -31);
    wall.receiveShadow = true;
    wall.castShadow = true;
    root.add(wall);

    const coping = new THREE.Mesh(copingGeo, darkMetalMat);
    coping.position.set(sideX, 1.12, -31);
    root.add(coping);

    for (let z = -6; z >= -58; z -= 10.5) {
      const p = new THREE.Mesh(pillarGeo, parapetMat);
      p.position.set(sideX, 1.4, z);
      p.castShadow = true;
      p.receiveShadow = true;
      root.add(p);

      const cap = new THREE.Mesh(capGeo, darkMetalMat);
      cap.position.set(sideX, 3.12, z);
      cap.rotation.y = Math.PI / 4;
      root.add(cap);

      const lantern = new THREE.Mesh(lanternGeo, warmLanternMat);
      lantern.position.set(sideX, 3.64, z);
      root.add(lantern);
    }
  });

  // Two Grand Stone Triumphal Archways
  const archColumnGeo = trackGeo(new THREE.BoxGeometry(1.5, 11.5, 1.5));
  const archLintelGeo = trackGeo(new THREE.BoxGeometry(15.2, 1.4, 1.75));
  const archCrownGeo = trackGeo(new THREE.BoxGeometry(16.0, 0.55, 2.05));
  const bannerGeo = trackGeo(new THREE.PlaneGeometry(1.15, 3.5));

  [-26, -48].forEach((archZ) => {
    const archGrp = new THREE.Group();
    archGrp.position.set(0, 0, archZ);

    [-6.6, 6.6].forEach((ax) => {
      const col = new THREE.Mesh(archColumnGeo, parapetMat);
      col.position.set(ax, 5.75, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      archGrp.add(col);
    });

    const lintel = new THREE.Mesh(archLintelGeo, bridgeMat);
    lintel.position.set(0, 11.6, 0);
    lintel.castShadow = true;
    archGrp.add(lintel);

    const crown = new THREE.Mesh(archCrownGeo, darkMetalMat);
    crown.position.set(0, 12.55, 0);
    archGrp.add(crown);

    [-4.8, 4.8].forEach((bx) => {
      const b = new THREE.Mesh(bannerGeo, bannerMat);
      b.position.set(bx, 9.1, 0.92);
      archGrp.add(b);
    });

    root.add(archGrp);
  });

  // Twin Flanking Watchtowers
  const towerShaftGeo = trackGeo(new THREE.CylinderGeometry(2.2, 2.8, 17, 8));
  const towerCrownGeo = trackGeo(new THREE.CylinderGeometry(2.85, 2.35, 1.9, 8));
  const towerRoofGeo = trackGeo(new THREE.ConeGeometry(3.05, 4.8, 8));
  const towerBeaconGeo = trackGeo(new THREE.OctahedronGeometry(0.55, 0));

  [-14.5, 14.5].forEach((tx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, -4.8, -44);

    const shaft = new THREE.Mesh(towerShaftGeo, bridgeMat);
    shaft.position.y = 8.5;
    tGroup.add(shaft);

    const crown = new THREE.Mesh(towerCrownGeo, parapetMat);
    crown.position.y = 17.5;
    tGroup.add(crown);

    const roof = new THREE.Mesh(towerRoofGeo, darkMetalMat);
    roof.position.y = 20.8;
    tGroup.add(roof);

    const beacon = new THREE.Mesh(towerBeaconGeo, warmLanternMat);
    beacon.position.y = 23.5;
    tGroup.add(beacon);

    root.add(tGroup);
  });

  // Instanced Natural Mountain Crags framing the valley horizon
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1, 0));
  const rockCount = 52;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < rockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spreadZ = -8 - (i / rockCount) * 82;
    const distX = side * (12.5 + ((i * 7.3) % 36));
    const scaleX = 2.8 + ((i * 3.1) % 6.5);
    const scaleY = 3.5 + ((i * 5.7) % 11.5);
    const scaleZ = 2.8 + ((i * 2.9) % 5.8);

    dummy.position.set(distX, -4.8 + scaleY * 0.42, spreadZ);
    dummy.rotation.set(((i * 1.1) % 0.4) - 0.2, i * 1.7, ((i * 0.7) % 0.3) - 0.15);
    dummy.scale.set(scaleX, scaleY, scaleZ);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);

    const tint = 0.76 + ((i * 19) % 10) * 0.04;
    color.setRGB(tint, tint, tint * 1.05);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  root.add(rocks);

  return {
    root,
    applyTheme(theme: DualBiomeTheme) {
      bridgeMat.color.setHex(theme.stoneHex).multiplyScalar(0.92);
      parapetMat.color.setHex(theme.stoneHex).multiplyScalar(0.75);
      valleyFloorMat.color.setHex(theme.fogHex).multiplyScalar(0.58);
      rockMat.color.setHex(theme.stoneHex).multiplyScalar(0.56);
    },
    dispose() {
      bridgeAlbedo.dispose();
      bridgeBump.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface CuteMonsterInstance {
  id: number;
  lane: EnemyLane;
  tier: EnemyTier;
  hp: number;
  maxHp: number;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftEarOrWing: THREE.Object3D;
  rightEarOrWing: THREE.Object3D;
  tailGroup: THREE.Group;
  crownGroup: THREE.Group | null;
  readyRing: THREE.Mesh;
  readyRingMat: THREE.MeshBasicMaterial;
  baseX: number;
  z: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  hopPhase: number;
  wrongFlashTimer: number;
  lastHitChopId: number;
  alive: boolean;
  dispose: () => void;
}

export interface CuteMonsterSharedAssets {
  bodySphereGeo: THREE.BufferGeometry;
  bellyGeo: THREE.BufferGeometry;
  eyeWhiteGeo: THREE.BufferGeometry;
  pupilGeo: THREE.BufferGeometry;
  sparkleGeo: THREE.BufferGeometry;
  cheekGeo: THREE.BufferGeometry;
  fangGeo: THREE.BufferGeometry;
  footGeo: THREE.BufferGeometry;
  armGeo: THREE.BufferGeometry;
  hornGeo: THREE.BufferGeometry;
  earPointGeo: THREE.BufferGeometry;
  roundEarGeo: THREE.BufferGeometry;
  wingGeo: THREE.BufferGeometry;
  tailOrbGeo: THREE.BufferGeometry;
  crownBandGeo: THREE.BufferGeometry;
  crownSpikeGeo: THREE.BufferGeometry;
  shadowGeo: THREE.BufferGeometry;
  readyRingGeo: THREE.BufferGeometry;
  contactShadowTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCuteMonsterSharedAssets(
  contactShadowTex: THREE.CanvasTexture
): CuteMonsterSharedAssets {
  const bodySphereGeo = new THREE.SphereGeometry(0.76, 20, 16);
  const bellyGeo = new THREE.SphereGeometry(0.56, 16, 12);
  const eyeWhiteGeo = new THREE.SphereGeometry(0.19, 14, 12);
  const pupilGeo = new THREE.SphereGeometry(0.125, 12, 10);
  const sparkleGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const cheekGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const fangGeo = new THREE.ConeGeometry(0.048, 0.12, 5);
  const footGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const armGeo = new THREE.CapsuleGeometry(0.12, 0.22, 6, 10);
  const hornGeo = new THREE.ConeGeometry(0.12, 0.42, 8);
  const earPointGeo = new THREE.ConeGeometry(0.16, 0.42, 6);
  const roundEarGeo = new THREE.SphereGeometry(0.22, 12, 10);
  const wingGeo = new THREE.ConeGeometry(0.2, 0.56, 4);
  const tailOrbGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const crownBandGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.18, 8);
  const crownSpikeGeo = new THREE.ConeGeometry(0.075, 0.22, 4);
  const shadowGeo = new THREE.PlaneGeometry(1.9, 1.9);
  const readyRingGeo = new THREE.RingGeometry(0.86, 1.06, 28);

  return {
    bodySphereGeo,
    bellyGeo,
    eyeWhiteGeo,
    pupilGeo,
    sparkleGeo,
    cheekGeo,
    fangGeo,
    footGeo,
    armGeo,
    hornGeo,
    earPointGeo,
    roundEarGeo,
    wingGeo,
    tailOrbGeo,
    crownBandGeo,
    crownSpikeGeo,
    shadowGeo,
    readyRingGeo,
    contactShadowTex,
    dispose() {
      bodySphereGeo.dispose();
      bellyGeo.dispose();
      eyeWhiteGeo.dispose();
      pupilGeo.dispose();
      sparkleGeo.dispose();
      cheekGeo.dispose();
      fangGeo.dispose();
      footGeo.dispose();
      armGeo.dispose();
      hornGeo.dispose();
      earPointGeo.dispose();
      roundEarGeo.dispose();
      wingGeo.dispose();
      tailOrbGeo.dispose();
      crownBandGeo.dispose();
      crownSpikeGeo.dispose();
      shadowGeo.dispose();
      readyRingGeo.dispose();
    },
  };
}

/**
 * Builds an expressive, super-detailed 16-part Cute 3D Monster grounded on the stone bridge:
 * - Left Lane: Bé Quỷ Lửa Chibi (Coral-Red Baby Flame Imp with curved ivory horns, pointed ears, tiny fang smile, bouncy tail)
 * - Right Lane: Bé Rồng Băng Chibi (Sky-Blue Baby Cloud Dragon with cute rounded ears, flapping stubby wings, creamy tummy)
 * - Elite (2-Hit): Wears a gleaming beveled Golden Royal Mini-Crown perched on its head!
 */
export function spawnCuteMonsterModel(
  id: number,
  lane: EnemyLane,
  tier: EnemyTier,
  assets: CuteMonsterSharedAssets,
  baseX: number,
  startZ: number,
  speed: number,
  swayAmp: number
): CuteMonsterInstance {
  const isLeft = lane === 'left';
  const isElite = tier === 'elite';
  const unitScale = isElite ? 1.24 : 1.05;

  const group = new THREE.Group();
  group.position.set(baseX, 0, startZ);

  const localMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  // Contact shadow disc grounded at y = 0.04
  const shadow = new THREE.Mesh(
    assets.shadowGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        map: assets.contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.04, 0);
  shadow.scale.setScalar(unitScale);
  group.add(shadow);

  // Melee-range indicator ring on the stone floor beneath the monster (lights up when in chop range!)
  const readyRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isLeft ? 0xfb7185 : 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const readyRing = new THREE.Mesh(assets.readyRingGeo, readyRingMat);
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.set(0, 0.055, 0);
  readyRing.scale.setScalar(unitScale);
  group.add(readyRing);

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(unitScale);
  group.add(bodyGroup);

  // Tactile soft plush/matte body vs glossy expressive eyes (varied roughness >= 0.55)
  const mainBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0xe04f62 : 0x3a9bd5,
      roughness: 0.74,
      metalness: 0.04,
    })
  );
  const bellyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0xfde2cf : 0xe4f4fc,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0xf5d7a8 : 0x7dd3fc,
      roughness: 0.45,
      metalness: 0.12,
    })
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.12,
      clearcoat: 0.9,
    })
  );
  const pupilMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  const sparkleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );
  const cheekMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0xff9eb0 : 0xf9a8d4,
      roughness: 0.78,
    })
  );
  const footMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLeft ? 0x9f2839 : 0x1e6091,
      roughness: 0.68,
      metalness: 0.08,
    })
  );

  // 1. Plump Chibi Pear-Shaped Body + Cream Tummy Patch
  const body = new THREE.Mesh(assets.bodySphereGeo, mainBodyMat);
  body.position.set(0, 0.92, 0);
  body.scale.set(1.02, 0.96, 0.98);
  body.castShadow = true;
  bodyGroup.add(body);

  const belly = new THREE.Mesh(assets.bellyGeo, bellyMat);
  belly.position.set(0, 0.8, 0.34);
  belly.scale.set(0.92, 0.86, 0.62);
  bodyGroup.add(belly);

  // 2. Big Glossy Expressive Eyes (Sclera + Dark Pupils + Twin Sparkle Catchlights!)
  [-0.27, 0.27].forEach((ex) => {
    const eyeW = new THREE.Mesh(assets.eyeWhiteGeo, eyeWhiteMat);
    eyeW.position.set(ex, 1.12, 0.61);
    eyeW.scale.set(1.0, 1.14, 0.68);
    bodyGroup.add(eyeW);

    const pupil = new THREE.Mesh(assets.pupilGeo, pupilMat);
    pupil.position.set(ex * 0.96, 1.12, 0.71);
    pupil.scale.set(1.0, 1.15, 0.62);
    bodyGroup.add(pupil);

    // Big + small white sparkle dots in each eye for super cute lively expression
    const sp1 = new THREE.Mesh(assets.sparkleGeo, sparkleMat);
    sp1.position.set(ex + 0.045, 1.17, 0.77);
    bodyGroup.add(sp1);

    const sp2 = new THREE.Mesh(assets.sparkleGeo, sparkleMat);
    sp2.position.set(ex - 0.04, 1.07, 0.76);
    sp2.scale.setScalar(0.55);
    bodyGroup.add(sp2);
  });

  // 3. Rosy Blushing Cheeks + Cute Smile / Mini Fangs
  [-0.45, 0.45].forEach((cx) => {
    const cheek = new THREE.Mesh(assets.cheekGeo, cheekMat);
    cheek.position.set(cx, 0.96, 0.56);
    cheek.scale.set(1.25, 0.75, 0.45);
    bodyGroup.add(cheek);
  });

  const mouth = new THREE.Mesh(assets.cheekGeo, pupilMat);
  mouth.position.set(0, 0.91, 0.69);
  mouth.scale.set(1.2, 0.55, 0.35);
  bodyGroup.add(mouth);

  [-0.08, 0.08].forEach((fx) => {
    const fang = new THREE.Mesh(assets.fangGeo, eyeWhiteMat);
    fang.position.set(fx, 0.91, 0.73);
    fang.rotation.x = Math.PI;
    bodyGroup.add(fang);
  });

  // 4. Stubby Animated Little Feet & Flailing Chibi Arms
  const leftFoot = new THREE.Mesh(assets.footGeo, footMat);
  leftFoot.position.set(-0.34, 0.22, 0.08);
  leftFoot.scale.set(1.0, 0.78, 1.28);
  leftFoot.castShadow = true;
  bodyGroup.add(leftFoot);

  const rightFoot = new THREE.Mesh(assets.footGeo, footMat);
  rightFoot.position.set(0.34, 0.22, 0.08);
  rightFoot.scale.set(1.0, 0.78, 1.28);
  rightFoot.castShadow = true;
  bodyGroup.add(rightFoot);

  const leftArm = new THREE.Mesh(assets.armGeo, mainBodyMat);
  leftArm.position.set(-0.78, 0.95, 0.16);
  leftArm.rotation.z = 0.72;
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(assets.armGeo, mainBodyMat);
  rightArm.position.set(0.78, 0.95, 0.16);
  rightArm.rotation.z = -0.72;
  rightArm.castShadow = true;
  bodyGroup.add(rightArm);

  // 5. Distinct Cute Species Features: Left Flame Imp (Horns + Pointy Ears) vs Right Sky Dragon (Round Ears + Flapping Wings)
  let leftEarOrWing: THREE.Object3D;
  let rightEarOrWing: THREE.Object3D;

  if (isLeft) {
    // Curved ivory chibi horns on top
    [-1, 1].forEach((dir) => {
      const horn = new THREE.Mesh(assets.hornGeo, accentMat);
      horn.position.set(dir * 0.34, 1.66, 0.06);
      horn.rotation.z = dir * -0.45;
      horn.rotation.x = 0.18;
      horn.castShadow = true;
      bodyGroup.add(horn);
    });

    // Floppy pointy imp ears
    const lEar = new THREE.Mesh(assets.earPointGeo, mainBodyMat);
    lEar.position.set(-0.68, 1.38, -0.02);
    lEar.rotation.z = 1.05;
    bodyGroup.add(lEar);

    const rEar = new THREE.Mesh(assets.earPointGeo, mainBodyMat);
    rEar.position.set(0.68, 1.38, -0.02);
    rEar.rotation.z = -1.05;
    bodyGroup.add(rEar);

    leftEarOrWing = lEar;
    rightEarOrWing = rEar;
  } else {
    // Cute rounded bear-dragon ears on top
    [-1, 1].forEach((dir) => {
      const ear = new THREE.Mesh(assets.roundEarGeo, mainBodyMat);
      ear.position.set(dir * 0.48, 1.56, 0.02);
      ear.scale.set(1.0, 1.05, 0.65);
      ear.castShadow = true;
      bodyGroup.add(ear);

      const innerEar = new THREE.Mesh(assets.roundEarGeo, bellyMat);
      innerEar.position.set(dir * 0.48, 1.55, 0.08);
      innerEar.scale.set(0.58, 0.6, 0.4);
      bodyGroup.add(innerEar);
    });

    // Cute stubby sky-dragon wings on its back that flap as it hops!
    const lWing = new THREE.Mesh(assets.wingGeo, accentMat);
    lWing.position.set(-0.74, 1.15, -0.42);
    lWing.rotation.set(0.25, 0.35, 0.95);
    lWing.scale.set(1.15, 1.1, 0.45);
    bodyGroup.add(lWing);

    const rWing = new THREE.Mesh(assets.wingGeo, accentMat);
    rWing.position.set(0.74, 1.15, -0.42);
    rWing.rotation.set(0.25, -0.35, -0.95);
    rWing.scale.set(1.15, 1.1, 0.45);
    bodyGroup.add(rWing);

    leftEarOrWing = lWing;
    rightEarOrWing = rWing;
  }

  // 6. Cute Wagging Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.65, -0.68);
  const tailTip = new THREE.Mesh(assets.tailOrbGeo, accentMat);
  tailTip.position.set(0, 0.08, -0.22);
  tailGroup.add(tailTip);
  bodyGroup.add(tailGroup);

  // 7. Elite Royal Mini-Crown (pops off on 1st melee chop!)
  let crownGroup: THREE.Group | null = null;
  if (isElite) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.72, 0.02);
    crownGroup.rotation.z = isLeft ? 0.1 : -0.1;

    const goldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xeab308,
        metalness: 0.9,
        roughness: 0.2,
        clearcoat: 0.6,
      })
    );
    const band = new THREE.Mesh(assets.crownBandGeo, goldMat);
    crownGroup.add(band);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(assets.crownSpikeGeo, goldMat);
      spike.position.set(Math.cos(a) * 0.26, 0.18, Math.sin(a) * 0.26);
      crownGroup.add(spike);
    }
    bodyGroup.add(crownGroup);
  }

  return {
    id,
    lane,
    tier,
    hp: isElite ? 2 : 1,
    maxHp: isElite ? 2 : 1,
    group,
    bodyGroup,
    leftFoot,
    rightFoot,
    leftArm,
    rightArm,
    leftEarOrWing,
    rightEarOrWing,
    tailGroup,
    crownGroup,
    readyRing,
    readyRingMat,
    baseX,
    z: startZ,
    speed,
    swayAmp,
    swayFreq: 2.2 + Math.random() * 1.1,
    swayPhase: Math.random() * Math.PI * 2,
    hopPhase: Math.random() * Math.PI * 2,
    wrongFlashTimer: 0,
    lastHitChopId: -1,
    alive: true,
    dispose() {
      localMats.forEach((m) => m.dispose());
    },
  };
}
