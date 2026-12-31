import * as THREE from 'three';

// ---------------------------------------------------------------------------
// PROCEDURAL HIGH-RES TEXTURES (Zero external assets / 404-free)
// ---------------------------------------------------------------------------

/** Procedural lacquered walnut wood grain texture for the crossbow stock & timber frames */
export function createWoodTexture(
  baseHex = '#5a3820',
  grainHex = '#382010',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Fine organic wood fibers
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    ctx.strokeStyle = i % 3 === 0 ? grainHex : 'rgba(255, 224, 178, 0.07)';
    ctx.lineWidth = 1 + (i % 4) * 0.7;
    ctx.globalAlpha = 0.25 + ((i * 19) % 10) * 0.035;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.018 + i * 0.45) * 5 + Math.cos(x * 0.008 - i) * 3;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural sunlit archery field meadow grass + subtle range lane striping */
export function createFieldGrassTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich olive-emerald mown meadow bands
  ctx.fillStyle = '#3b5c2f';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed lane stripes
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(130, 178, 86, 0.14)';
      ctx.fillRect(0, i * 64, 512, 64);
    }
  }

  // Organic grass blades & soil speckles
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random();
    ctx.fillStyle =
      r < 0.35
        ? 'rgba(38, 66, 26, 0.42)'
        : r < 0.72
        ? 'rgba(105, 148, 62, 0.35)'
        : 'rgba(168, 152, 92, 0.22)';
    ctx.fillRect(x, y, 2, 4 + Math.random() * 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural braided straw boss edge texture for archery target cylinders */
export function createStrawTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b79251';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(120, 84, 34, 0.35)' : 'rgba(240, 212, 138, 0.25)';
    ctx.fillRect(0, y, 256, 4);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 62, 22, 0.42)' : 'rgba(246, 225, 162, 0.38)';
    ctx.lineWidth = 1.2;
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14 + Math.random() * 14, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Crisp 1024x1024 tournament archery target face (Standard or Golden Bonus variant) */
export function createTargetFaceTexture(
  golden = false,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 1024;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Background paper/linen base
  ctx.fillStyle = golden ? '#fef3c7' : '#f4efe6';
  ctx.fillRect(0, 0, size, size);

  const rings: Array<{ r: number; fill: string; stroke: string }> = golden
    ? [
        { r: 0.98, fill: '#451a03', stroke: '#f59e0b' },
        { r: 0.82, fill: '#92400e', stroke: '#fbbf24' },
        { r: 0.65, fill: '#d97706', stroke: '#fde68a' },
        { r: 0.46, fill: '#f59e0b', stroke: '#fef3c7' },
        { r: 0.26, fill: '#fde047', stroke: '#ffffff' },
        { r: 0.11, fill: '#ffffff', stroke: '#f59e0b' },
      ]
    : [
        { r: 0.98, fill: '#f5f2eb', stroke: '#1e293b' },
        { r: 0.82, fill: '#1e293b', stroke: '#475569' },
        { r: 0.65, fill: '#0284c7', stroke: '#e0f2fe' },
        { r: 0.45, fill: '#dc2626', stroke: '#fecaca' },
        { r: 0.23, fill: '#facc15', stroke: '#92400e' },
        { r: 0.085, fill: '#fef08a', stroke: '#b45309' },
      ];

  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(half, half, half * ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ring.stroke;
    ctx.stroke();
  }

  // Subtle tournament score numbers on horizontal/vertical axes
  ctx.save();
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = golden
    ? [
        { text: '2X', r: 0.74, color: '#fef3c7' },
        { text: '★', r: 0.36, color: '#78350f' },
      ]
    : [
        { text: '20', r: 0.9, color: '#334155' },
        { text: '35', r: 0.55, color: '#ffffff' },
        { text: '60', r: 0.34, color: '#ffffff' },
      ];
  for (const lbl of labels) {
    ctx.fillStyle = lbl.color;
    ctx.fillText(lbl.text, half, half - half * lbl.r);
    ctx.fillText(lbl.text, half, half + half * lbl.r);
  }
  ctx.restore();

  // Center crosshair pinpoint mark
  ctx.strokeStyle = golden ? '#b45309' : '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(half - 18, half);
  ctx.lineTo(half + 18, half);
  ctx.moveTo(half, half - 18);
  ctx.lineTo(half, half + 18);
  ctx.stroke();

  // Subtle woven parchment grain for realism
  ctx.fillStyle = 'rgba(30, 20, 10, 0.035)';
  for (let i = 0; i < 2400; i++) {
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural Golden-Hour Atmospheric Sky Dome Texture */
export function createSkyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0f2544');
  grad.addColorStop(0.28, '#1e4b7a');
  grad.addColorStop(0.46, '#4f86b5');
  grad.addColorStop(0.56, '#d99a6c');
  grad.addColorStop(0.64, '#f6c78c');
  grad.addColorStop(0.75, '#7e8f66');
  grad.addColorStop(1.0, '#2e4124');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Warm sun glow disc positioned behind the range hills
  const sunGrad = ctx.createRadialGradient(690, 278, 8, 690, 278, 175);
  sunGrad.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
  sunGrad.addColorStop(0.2, 'rgba(254, 215, 136, 0.6)');
  sunGrad.addColorStop(0.6, 'rgba(251, 146, 60, 0.18)');
  sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft sunlit cirrus clouds
  for (let i = 0; i < 28; i++) {
    const cx = Math.random() * 1024;
    const cy = 110 + Math.random() * 145;
    const rx = 50 + Math.random() * 110;
    const ry = 8 + Math.random() * 16;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cg.addColorStop(0, 'rgba(255, 241, 218, 0.28)');
    cg.addColorStop(0.6, 'rgba(255, 224, 188, 0.12)');
    cg.addColorStop(1, 'rgba(255, 224, 188, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type StageSceneTheme = 'morning' | 'festival' | 'sunset' | 'twilight';

/** Procedural Sky Dome Texture tailored for independent stage atmospheres */
export function createThemedSkyTexture(theme: StageSceneTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (theme === 'morning') {
    grad.addColorStop(0.0, '#0f3c75');
    grad.addColorStop(0.28, '#2b78c5');
    grad.addColorStop(0.48, '#7cc4f5');
    grad.addColorStop(0.59, '#e0f2fe');
    grad.addColorStop(0.67, '#fef3c7');
    grad.addColorStop(0.78, '#6a9458');
    grad.addColorStop(1.0, '#2a4a23');
  } else if (theme === 'festival') {
    grad.addColorStop(0.0, '#0369a1');
    grad.addColorStop(0.28, '#0ea5e9');
    grad.addColorStop(0.49, '#7dd3fc');
    grad.addColorStop(0.6, '#e0f7ff');
    grad.addColorStop(0.68, '#fef9c3');
    grad.addColorStop(0.79, '#4d8b46');
    grad.addColorStop(1.0, '#1e4620');
  } else if (theme === 'sunset') {
    grad.addColorStop(0.0, '#1a153a');
    grad.addColorStop(0.24, '#4c2659');
    grad.addColorStop(0.44, '#b84656');
    grad.addColorStop(0.56, '#f97316');
    grad.addColorStop(0.64, '#fde08d');
    grad.addColorStop(0.76, '#6e5a3e');
    grad.addColorStop(1.0, '#2b2419');
  } else {
    // twilight
    grad.addColorStop(0.0, '#050817');
    grad.addColorStop(0.26, '#0f1738');
    grad.addColorStop(0.46, '#27245c');
    grad.addColorStop(0.57, '#582f6e');
    grad.addColorStop(0.65, '#9d4edd');
    grad.addColorStop(0.75, '#253147');
    grad.addColorStop(1.0, '#0e1624');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  if (theme === 'twilight') {
    // Crisp starfield across upper night dome
    for (let i = 0; i < 190; i++) {
      const sx = (i * 197.3) % 1024;
      const sy = 12 + ((i * 73.7) % 230);
      const sr = 0.7 + (i % 3) * 0.55;
      ctx.fillStyle = `rgba(241, 245, 249, ${0.4 + (i % 5) * 0.13})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft luminous moon disc
    const moonGrad = ctx.createRadialGradient(340, 140, 10, 340, 140, 95);
    moonGrad.addColorStop(0, 'rgba(248, 250, 252, 0.96)');
    moonGrad.addColorStop(0.25, 'rgba(224, 242, 254, 0.55)');
    moonGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, 1024, 512);
  } else {
    // Warm sunlit orb
    const sunX = theme === 'sunset' ? 540 : 680;
    const sunY = theme === 'sunset' ? 286 : 210;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, theme === 'sunset' ? 210 : 155);
    sunGrad.addColorStop(0, 'rgba(255, 253, 235, 0.96)');
    sunGrad.addColorStop(0.25, theme === 'sunset' ? 'rgba(251, 146, 60, 0.65)' : 'rgba(254, 240, 138, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Soft clouds
    for (let i = 0; i < 24; i++) {
      const cx = ((i * 149.3) % 1024);
      const cy = 95 + ((i * 37.1) % 140);
      const rx = 55 + (i % 5) * 24;
      const ry = 10 + (i % 4) * 5;
      const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
      const cloudCol = theme === 'sunset' ? '255, 198, 152' : '255, 255, 255';
      cg.addColorStop(0, `rgba(${cloudCol}, 0.34)`);
      cg.addColorStop(0.6, `rgba(${cloudCol}, 0.14)`);
      cg.addColorStop(1, `rgba(${cloudCol}, 0)`);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// COMPOSITE 3D HERO MODEL: TACTICAL MEDIEVAL RECURVE CROSSBOW (12+ PARTS)
// ---------------------------------------------------------------------------

export interface CrossbowRig {
  root: THREE.Group;
  muzzlePoint: THREE.Object3D;
  loadedBolt: THREE.Group;
  leftLimbPivot: THREE.Group;
  rightLimbPivot: THREE.Group;
  stringLeftMesh: THREE.Mesh;
  stringRightMesh: THREE.Mesh;
  nockCarriage: THREE.Mesh;
  sightGlowMat: THREE.MeshStandardMaterial;
  setDrawState: (draw01: number, boltVisible: boolean) => void;
}

export function createCrossbowRig(woodTex: THREE.CanvasTexture): CrossbowRig {
  const root = new THREE.Group();

  const walnutMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.58,
    metalness: 0.06,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    roughness: 0.24,
    metalness: 0.9,
  });
  const chromeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.16,
    metalness: 0.95,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a13b,
    roughness: 0.22,
    metalness: 0.92,
  });
  const limbCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.34,
    metalness: 0.45,
  });
  const stringMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.65,
    metalness: 0.1,
  });
  const sightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.4,
  });

  // 1. Sculpted walnut main stock body (pointing along -Z)
  const stockMain = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.125, 0.95), walnutMat);
  stockMain.position.set(0, -0.02, -0.15);
  root.add(stockMain);

  // Rear cheek rest & ergonomic shoulder butt
  const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.42), walnutMat);
  cheekRest.position.set(0, -0.065, 0.46);
  cheekRest.rotation.x = 0.16;
  root.add(cheekRest);

  // Brass decorative buttplate & inlays
  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.15, 0.03), brassMat);
  buttPlate.position.set(0, -0.098, 0.67);
  root.add(buttPlate);

  // 2. Machined dark steel flight rail + twin chrome bolt guide tracks
  const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.032, 1.05), darkSteelMat);
  railBase.position.set(0, 0.056, -0.26);
  root.add(railBase);

  for (const side of [-1, 1]) {
    const guide = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 1.02), chromeSteelMat);
    guide.position.set(side * 0.032, 0.078, -0.25);
    root.add(guide);
  }

  // 3. Engraved brass receiver housing & trigger guard
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.082, 0.24), brassMat);
  receiver.position.set(0, 0.025, 0.14);
  root.add(receiver);

  // Tactical optics bridge + glowing brass fiber-optic front & rear iron sights
  const sightBridge = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.025, 0.14), darkSteelMat);
  sightBridge.position.set(0, 0.115, 0.12);
  root.add(sightBridge);

  const rearSightRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 10, 24), brassMat);
  rearSightRing.position.set(0, 0.152, 0.12);
  root.add(rearSightRing);

  const rearSightDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 10), sightGlowMat);
  rearSightDot.position.set(0, 0.152, 0.12);
  root.add(rearSightDot);

  // 4. Heavy forged prod / riser assembly at the front (-Z = -0.74)
  const prodHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.15), darkSteelMat);
  prodHead.position.set(0, 0.02, -0.74);
  root.add(prodHead);

  const prodCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.17), brassMat);
  prodCap.position.set(0, 0.08, -0.74);
  root.add(prodCap);

  // Front stirrup loop (steel D-ring protruding forward)
  const stirrup = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 10, 24), darkSteelMat);
  stirrup.rotation.x = Math.PI / 2;
  stirrup.position.set(0, 0.005, -0.89);
  root.add(stirrup);

  // Front glowing sight bead on prod
  const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.048, 8), darkSteelMat);
  frontPost.position.set(0, 0.122, -0.76);
  root.add(frontPost);
  const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), sightGlowMat);
  frontBead.position.set(0, 0.148, -0.76);
  root.add(frontBead);

  // 5. Articulated Left & Right Recurve Limbs with brass pulley cams
  const createLimb = (dir: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(dir * 0.1, 0.035, -0.73);

    // Swept inner limb segment
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.064, 0.038), limbCarbonMat);
    inner.position.set(dir * 0.17, 0, 0.04);
    inner.rotation.y = dir * -0.22;
    pivot.add(inner);

    // Brass reinforcement collar mid-limb
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.072, 0.048), brassMat);
    collar.position.set(dir * 0.33, 0, 0.08);
    collar.rotation.y = dir * -0.3;
    pivot.add(collar);

    // Swept outer recurve tip segment
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.028), limbCarbonMat);
    outer.position.set(dir * 0.45, 0, 0.145);
    outer.rotation.y = dir * -0.42;
    pivot.add(outer);

    // Machined brass cam pulley at tip
    const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 16), brassMat);
    cam.position.set(dir * 0.58, 0, 0.21);
    pivot.add(cam);

    const camHub = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.032, 12), chromeSteelMat);
    camHub.position.set(dir * 0.58, 0, 0.21);
    pivot.add(camHub);

    return pivot;
  };

  const leftLimbPivot = createLimb(-1);
  const rightLimbPivot = createLimb(1);
  root.add(leftLimbPivot, rightLimbPivot);

  // 6. Dynamic Bowstring (two stretched cylinders connecting left/right tips to sliding nock carriage)
  const strGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6);
  strGeo.rotateX(Math.PI / 2); // align along Z for lookAt
  const stringLeftMesh = new THREE.Mesh(strGeo, stringMat);
  const stringRightMesh = new THREE.Mesh(strGeo, stringMat);
  root.add(stringLeftMesh, stringRightMesh);

  const nockCarriage = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.032), brassMat);
  nockCarriage.position.set(0, 0.082, -0.12);
  root.add(nockCarriage);

  // 7. Loaded 3D Bolt sitting in the rail channel
  const loadedBolt = createArrowBoltMesh(false);
  loadedBolt.position.set(0, 0.086, -0.45);
  root.add(loadedBolt);

  // Muzzle anchor (where flying bolts spawn)
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.086, -0.95);
  root.add(muzzlePoint);

  // Reusable local vectors for zero-GC bowstring tension updates
  const leftTip = new THREE.Vector3();
  const rightTip = new THREE.Vector3();
  const nockPos = new THREE.Vector3();
  const midL = new THREE.Vector3();
  const midR = new THREE.Vector3();
  const dirL = new THREE.Vector3();
  const dirR = new THREE.Vector3();
  const unitZ = new THREE.Vector3(0, 0, 1);

  const setDrawState = (draw01: number, boltVisible: boolean) => {
    const t = THREE.MathUtils.clamp(draw01, 0, 1);
    // Limbs flex backward smoothly as string draws
    const flexAngle = 0.04 + t * 0.22;
    leftLimbPivot.rotation.y = flexAngle;
    rightLimbPivot.rotation.y = -flexAngle;

    // Nock carriage slides from -0.52 (released) to -0.06 (fully cocked)
    const nockZ = THREE.MathUtils.lerp(-0.52, -0.06, t);
    nockCarriage.position.set(0, 0.084, nockZ);
    nockPos.set(0, 0.084, nockZ);

    // Compute rotated tip coordinates in crossbow local space
    const localTipX = 0.58;
    const localTipZ = 0.21;
    const cosF = Math.cos(flexAngle);
    const sinF = Math.sin(flexAngle);

    const lx = -localTipX * cosF + localTipZ * sinF;
    const lz = localTipX * sinF + localTipZ * cosF;
    leftTip.set(-0.1 + lx, 0.072, -0.73 + lz);
    rightTip.set(0.1 - lx, 0.072, -0.73 + lz);

    // Stretch left string segment in local space (zero allocations)
    midL.copy(leftTip).add(nockPos).multiplyScalar(0.5);
    stringLeftMesh.position.copy(midL);
    stringLeftMesh.scale.set(1, 1, leftTip.distanceTo(nockPos));
    dirL.copy(nockPos).sub(leftTip).normalize();
    stringLeftMesh.quaternion.setFromUnitVectors(unitZ, dirL);

    // Stretch right string segment in local space
    midR.copy(rightTip).add(nockPos).multiplyScalar(0.5);
    stringRightMesh.position.copy(midR);
    stringRightMesh.scale.set(1, 1, rightTip.distanceTo(nockPos));
    dirR.copy(nockPos).sub(rightTip).normalize();
    stringRightMesh.quaternion.setFromUnitVectors(unitZ, dirR);

    loadedBolt.visible = boltVisible;
    loadedBolt.position.set(0, 0.088, nockZ - 0.36);
  };

  setDrawState(1, true);

  return {
    root,
    muzzlePoint,
    loadedBolt,
    leftLimbPivot,
    rightLimbPivot,
    stringLeftMesh,
    stringRightMesh,
    nockCarriage,
    sightGlowMat,
    setDrawState,
  };
}

// ---------------------------------------------------------------------------
// COMPOSITE 3D BOLT / ARROW MESH (Pointing along -Z)
// ---------------------------------------------------------------------------

export function createArrowBoltMesh(goldenStreak = false): THREE.Group {
  const bolt = new THREE.Group();

  // Carbon/dark wood shaft (length 0.78 along Z)
  const shaftMat = new THREE.MeshStandardMaterial({
    color: goldenStreak ? 0x3b2f1d : 0x262626,
    roughness: 0.35,
    metalness: 0.45,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.76, 8), shaftMat);
  shaft.rotation.x = Math.PI / 2;
  bolt.add(shaft);

  // Brass collar behind broadhead
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.2,
    metalness: 0.92,
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.05, 8), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = -0.35;
  bolt.add(collar);

  // Forged steel broadhead tip pointing -Z
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.15,
    metalness: 0.96,
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 4), tipMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.43;
  bolt.add(tip);

  // 3 vibrant fletching vanes near rear (+Z)
  const vaneMat = new THREE.MeshStandardMaterial({
    color: goldenStreak ? 0xfacc15 : 0xef4444,
    emissive: goldenStreak ? 0xd97706 : 0x7f1d1d,
    emissiveIntensity: goldenStreak ? 0.6 : 0.25,
    roughness: 0.45,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const vaneGeo = new THREE.BoxGeometry(0.004, 0.052, 0.15);
  for (let i = 0; i < 3; i++) {
    const vaneHolder = new THREE.Group();
    vaneHolder.rotation.z = (i * Math.PI * 2) / 3;
    const vane = new THREE.Mesh(vaneGeo, vaneMat);
    vane.position.set(0, 0.028, 0.29);
    vaneHolder.add(vane);
    bolt.add(vaneHolder);
  }

  return bolt;
}

// ---------------------------------------------------------------------------
// COMPOSITE 3D POP-UP ARCHERY TARGET (Straw Boss + Iron Rim + Timber Stand)
// ---------------------------------------------------------------------------

export interface TargetVisualParts {
  root: THREE.Group;
  hingeGroup: THREE.Group;
  hitDisc: THREE.Mesh; // Dedicated raycast mesh on layer 1
  faceMesh: THREE.Mesh;
  rimMat: THREE.MeshStandardMaterial;
  faceCenterY: number;
}

export function createArcheryTargetRig(
  radius: number,
  faceTex: THREE.CanvasTexture,
  strawTex: THREE.CanvasTexture,
  woodTex: THREE.CanvasTexture,
  golden: boolean
): TargetVisualParts {
  const root = new THREE.Group();

  // Ground anchor pedestal (sits flush at y = 0)
  const timberMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: golden ? 0xd97706 : 0x334155,
    roughness: 0.3,
    metalness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: golden ? 0xfbbf24 : 0x475569,
    emissive: golden ? 0xb45309 : 0x000000,
    emissiveIntensity: golden ? 0.45 : 0,
    roughness: 0.28,
    metalness: 0.88,
  });

  // Base mechanical timber beam sitting on grass
  const baseBeam = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.45, 0.14, 0.36),
    timberMat
  );
  baseBeam.position.set(0, 0.07, 0);
  baseBeam.castShadow = true;
  baseBeam.receiveShadow = true;
  root.add(baseBeam);

  // Twin iron hinge brackets
  for (const s of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.2), ironMat);
    bracket.position.set(s * radius * 0.45, 0.16, 0);
    root.add(bracket);
  }

  // Hinge pivot group (flips smoothly from Math.PI/2 laid flat -> 0 upright!)
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, 0.16, 0);
  root.add(hingeGroup);

  const standHeight = radius * 1.12;
  const faceCenterY = standHeight;

  // Dual wooden A-frame support legs
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, standHeight * 1.05, 0.11), timberMat);
    leg.position.set(s * radius * 0.36, standHeight * 0.5, -0.06);
    leg.rotation.z = s * 0.14;
    leg.castShadow = true;
    hingeGroup.add(leg);
  }

  // Thick braided straw cylinder boss
  const strawMat = new THREE.MeshStandardMaterial({
    map: strawTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const bossDepth = 0.26;
  const boss = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, bossDepth, 36),
    strawMat
  );
  boss.rotation.x = Math.PI / 2;
  boss.position.set(0, faceCenterY, 0);
  boss.castShadow = true;
  boss.receiveShadow = true;
  hingeGroup.add(boss);

  // Forged iron / gold-plated bezel rim around target perimeter
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 10, 40), rimMat);
  rim.position.set(0, faceCenterY, bossDepth * 0.46);
  hingeGroup.add(rim);

  // Crisp tournament archery face circle (offset slightly forward to prevent Z-fighting)
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.65,
    metalness: golden ? 0.25 : 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const faceMesh = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.97, 40), faceMat);
  faceMesh.position.set(0, faceCenterY, bossDepth * 0.5 + 0.015);
  faceMesh.receiveShadow = true;
  hingeGroup.add(faceMesh);

  // Invisible raycast collision disc (slightly generous +4% edge margin so fast clicks feel crisp & fair)
  const hitDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.04, 24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitDisc.position.set(0, faceCenterY, bossDepth * 0.5 + 0.025);
  hitDisc.layers.set(1);
  hingeGroup.add(hitDisc);

  return {
    root,
    hingeGroup,
    hitDisc,
    faceMesh,
    rimMat,
    faceCenterY,
  };
}

// ---------------------------------------------------------------------------
// OUTDOOR ARCHERY RANGE ENVIRONMENT (Open Rolling Hills, Pavilion, Pine Forest)
// ---------------------------------------------------------------------------

export interface RangeEnvironmentHandles {
  pennants: THREE.Mesh[];
  skyMat: THREE.MeshBasicMaterial;
  groundMat: THREE.MeshStandardMaterial;
  hillMat: THREE.MeshStandardMaterial;
  lanternGroup: THREE.Group;
}

export function buildArcheryRangeEnvironment(
  scene: THREE.Scene,
  grassTex: THREE.CanvasTexture,
  woodTex: THREE.CanvasTexture,
  strawTex: THREE.CanvasTexture
): RangeEnvironmentHandles {
  const pennants: THREE.Mesh[] = [];

  // 1. Open Golden-Hour Sky Dome
  const skyGeo = new THREE.SphereGeometry(140, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyDomeTexture(),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 2. Extended sunlit grass meadow ground (no floating box!)
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  // 3. Gravel shooting terrace & timber distance lane rails (subtle visual depth cues)
  const timberMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.75,
    metalness: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7a766e,
    roughness: 0.88,
    metalness: 0.05,
  });

  // Left & Right low wooden range boundary fences
  for (const side of [-1, 1]) {
    const fenceX = side * 12.2;
    for (let z = -2; z >= -34; z -= 4.5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), timberMat);
      post.position.set(fenceX, 0.675, z);
      post.castShadow = true;
      post.receiveShadow = true;
      scene.add(post);
    }
    for (const h of [0.55, 1.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 34), timberMat);
      rail.position.set(fenceX, h, -18);
      rail.castShadow = true;
      scene.add(rail);
    }
  }

  // Subtle range yardage stone curbs across the grass (10m, 16m, 22m)
  for (const z of [-10, -16.5, -23]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.05, 0.22), stoneMat);
    curb.position.set(0, 0.025, z);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // 4. Timber & Straw Hay-Bale Safety Backstop Wall at z = -29 (behind furthest target row)
  const strawMat = new THREE.MeshStandardMaterial({
    map: strawTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  for (let x = -11; x <= 11; x += 2.2) {
    const baleBottom = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 1.2), strawMat);
    baleBottom.position.set(x, 0.6, -29.2);
    baleBottom.castShadow = true;
    baleBottom.receiveShadow = true;
    scene.add(baleBottom);

    if (Math.abs(x) <= 9) {
      const baleTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 1.1), strawMat);
      baleTop.position.set(x + 0.5, 1.72, -29.3);
      baleTop.castShadow = true;
      baleTop.receiveShadow = true;
      scene.add(baleTop);
    }
  }

  // Tall wooden tournament banner poles flanking the range with waving crimson/gold pennants
  const flagColors = [0xdc2626, 0xd97706, 0x0284c7, 0xdc2626];
  const polePositions: Array<[number, number]> = [
    [-11.8, -11],
    [11.8, -11],
    [-12.4, -23.5],
    [12.4, -23.5],
  ];
  polePositions.forEach(([px, pz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 10), timberMat);
    pole.position.set(px, 3.1, pz);
    pole.castShadow = true;
    scene.add(pole);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 })
    );
    finial.position.set(px, 6.25, pz);
    scene.add(finial);

    // Triangular pennant banner geometry anchored on left edge so rotation.y waves naturally
    const flagGeo = new THREE.PlaneGeometry(1.9, 0.62, 6, 1);
    flagGeo.translate(0.95, 0, 0);
    const flagMat = new THREE.MeshStandardMaterial({
      color: flagColors[idx % flagColors.length],
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(px + (px < 0 ? 0.1 : -0.1), 5.5, pz);
    flag.rotation.y = px < 0 ? 0.25 : Math.PI - 0.25;
    flag.userData.baseRotY = flag.rotation.y;
    flag.userData.phase = idx * 1.4;
    scene.add(flag);
    pennants.push(flag);
  });

  // 5. Rolling Green Foothills framing the outer horizon
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0x36512b,
    roughness: 0.94,
    metalness: 0.02,
  });
  const hillConfigs: Array<[number, number, number, number, number]> = [
    [-28, -46, 26, 8.5, 16],
    [22, -52, 32, 11, 18],
    [0, -64, 48, 14, 22],
    [-46, -24, 22, 6.5, 22],
    [46, -24, 22, 7.2, 22],
  ];
  for (const [hx, hz, rx, ry, rz] of hillConfigs) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, -ry * 0.28, hz);
    hill.receiveShadow = true;
    scene.add(hill);
  }

  // 6. Instanced Pine Forest Groves framing the perimeter (natural outdoor boundary!)
  const treePositions: Array<{ x: number; z: number; scale: number; tint: THREE.Color }> = [];
  for (let i = 0; i < 68; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 28) {
      // Back treeline behind backstop
      tx = -42 + (i / 27) * 84 + (Math.random() - 0.5) * 3;
      tz = -33 - Math.random() * 18;
    } else if (i < 48) {
      // Left grove
      tx = -16 - Math.random() * 22;
      tz = -4 - Math.random() * 36;
    } else {
      // Right grove
      tx = 16 + Math.random() * 22;
      tz = -4 - Math.random() * 36;
    }
    const scale = 0.85 + Math.random() * 0.65;
    const tint = new THREE.Color().setHSL(
      0.27 + (Math.random() - 0.5) * 0.05,
      0.38 + Math.random() * 0.14,
      0.22 + Math.random() * 0.1
    );
    treePositions.push({ x: tx, z: tz, scale, tint });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 7);
  trunkGeo.translate(0, 0.9, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3421, roughness: 0.9 });

  const coneLowerGeo = new THREE.ConeGeometry(1.55, 3.4, 8);
  coneLowerGeo.translate(0, 3.0, 0);
  const coneUpperGeo = new THREE.ConeGeometry(1.1, 2.8, 8);
  coneUpperGeo.translate(0, 4.9, 0);
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
  });

  const count = treePositions.length;
  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const lowerInst = new THREE.InstancedMesh(coneLowerGeo, foliageMat, count);
  const upperInst = new THREE.InstancedMesh(coneUpperGeo, foliageMat, count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = treePositions[i];
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);
    lowerInst.setMatrixAt(i, dummy.matrix);
    upperInst.setMatrixAt(i, dummy.matrix);
    lowerInst.setColorAt(i, t.tint);
    upperInst.setColorAt(i, t.tint.clone().offsetHSL(0.01, 0.03, 0.04));
  }
  trunksInst.instanceMatrix.needsUpdate = true;
  lowerInst.instanceMatrix.needsUpdate = true;
  upperInst.instanceMatrix.needsUpdate = true;
  if (lowerInst.instanceColor) lowerInst.instanceColor.needsUpdate = true;
  if (upperInst.instanceColor) upperInst.instanceColor.needsUpdate = true;
  trunksInst.computeBoundingSphere();
  lowerInst.computeBoundingSphere();
  upperInst.computeBoundingSphere();
  scene.add(trunksInst, lowerInst, upperInst);

  // 7. Hanging Wrought-Iron & Warm Glowing Lanterns on the 4 Banner Poles (for Sunset/Twilight scenes)
  const lanternGroup = new THREE.Group();
  lanternGroup.visible = false;
  const lanternFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.85,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });
  polePositions.forEach(([px, pz]) => {
    const dir = px < 0 ? 1 : -1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), lanternFrameMat);
    arm.position.set(px + dir * 0.45, 4.35, pz);
    lanternGroup.add(arm);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.48, 8), lanternGlowMat);
    bulb.position.set(px + dir * 0.82, 4.02, pz);
    lanternGroup.add(bulb);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 8), lanternFrameMat);
    cap.position.set(px + dir * 0.82, 4.35, pz);
    lanternGroup.add(cap);
  });
  scene.add(lanternGroup);

  return { pennants, skyMat, groundMat, hillMat, lanternGroup };
}

// ---------------------------------------------------------------------------
// SUNLIT COASTAL LAGOON 3D ENVIRONMENT (For 3D Crossbow Bubble Shooting)
// ---------------------------------------------------------------------------

function createLagoonSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#072a52');
  grad.addColorStop(0.26, '#0c528c');
  grad.addColorStop(0.47, '#38bdf8');
  grad.addColorStop(0.58, '#bae6fd');
  grad.addColorStop(0.65, '#fef3c7');
  grad.addColorStop(0.76, '#0d9488');
  grad.addColorStop(1.0, '#042f2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Bright coastal afternoon sun
  const sunGrad = ctx.createRadialGradient(340, 235, 10, 340, 235, 185);
  sunGrad.addColorStop(0, 'rgba(255, 253, 235, 0.96)');
  sunGrad.addColorStop(0.24, 'rgba(254, 240, 138, 0.52)');
  sunGrad.addColorStop(0.65, 'rgba(125, 211, 252, 0.16)');
  sunGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Billowy sunlit summer clouds
  for (let i = 0; i < 32; i++) {
    const cx = Math.random() * 1024;
    const cy = 95 + Math.random() * 145;
    const rx = 55 + Math.random() * 115;
    const ry = 10 + Math.random() * 20;
    const cg = ctx.createRadialGradient(cx, cy, 3, cx, cy, rx);
    cg.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    cg.addColorStop(0.6, 'rgba(224, 242, 254, 0.18)');
    cg.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWaterRippleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 0, 512, 512);

  // Sunlit caustic shimmer bands
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 26 + Math.random() * 74;
    const h = 4 + Math.random() * 8;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(186, 230, 253, 0.28)' : 'rgba(6, 182, 212, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface LagoonEnvironmentHandles {
  waterTex: THREE.CanvasTexture;
  buoys: THREE.Group[];
}

export function buildBubbleLagoonEnvironment(
  scene: THREE.Scene,
  woodTex: THREE.CanvasTexture,
  maxAnisotropy = 4
): LagoonEnvironmentHandles {
  const buoys: THREE.Group[] = [];

  // 1. Sunlit Coastal Sky Dome
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(150, 32, 20),
    new THREE.MeshBasicMaterial({
      map: createLagoonSkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  scene.add(skyDome);

  // 2. Shimmering Turquoise Lagoon Water Surface
  const waterTex = createWaterRippleTexture(maxAnisotropy);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0x14b8a6,
    roughness: 0.16,
    metalness: 0.35,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.35;
  water.receiveShadow = true;
  scene.add(water);

  // 3. Sunlit Wooden Pier Deck & Safety Railing Posts flanking the shooter
  const timberMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.68,
    metalness: 0.05,
  });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.35, 5.2), timberMat);
  pierDeck.position.set(0, 0.35, 4.4);
  pierDeck.receiveShadow = true;
  scene.add(pierDeck);

  // Flanking pier mooring posts with brass lantern caps
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.9,
  });
  for (const side of [-1, 1]) {
    for (const pz of [1.8, -5.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 12), timberMat);
      post.position.set(side * (pz > 0 ? 5.2 : 10.8), 0.75, pz);
      post.castShadow = true;
      scene.add(post);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), brassMat);
      cap.position.set(side * (pz > 0 ? 5.2 : 10.8), 1.9, pz);
      scene.add(cap);
    }
  }

  // 4. Floating Wooden Marker Buoys bobbing gently along the lagoon lanes
  const buoyRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, metalness: 0.1 });
  const buoyWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 });
  const buoySpots: Array<[number, number]> = [
    [-10.5, -13],
    [10.5, -13],
    [-11.8, -22],
    [11.8, -22],
  ];
  buoySpots.forEach(([bx, bz], idx) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.55, 14), buoyRedMat);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.18, 14), buoyWhiteMat);
    band.position.y = 0.08;
    const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 12), buoyRedMat);
    topCone.position.y = 0.46;
    g.add(base, band, topCone);
    g.position.set(bx, -0.22, bz);
    g.userData.phase = idx * 1.3;
    scene.add(g);
    buoys.push(g);
  });

  // 5. Coastal Sandstone & Emerald Tropical Islands framing the horizon
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9c8b70, roughness: 0.9, metalness: 0.02 });
  const foliageHillMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3e, roughness: 0.88, metalness: 0.02 });
  const islands: Array<[number, number, number, number, number]> = [
    [-30, -48, 22, 8, 15],
    [28, -54, 28, 10.5, 18],
    [0, -72, 46, 13, 20],
    [-48, -26, 18, 6.2, 18],
    [48, -28, 20, 6.8, 18],
  ];
  for (const [ix, iz, rx, ry, rz] of islands) {
    const rock = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), cliffMat);
    rock.scale.set(rx, ry * 0.65, rz);
    rock.position.set(ix, -ry * 0.25, iz);
    scene.add(rock);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), foliageHillMat);
    cap.scale.set(rx * 0.82, ry * 0.72, rz * 0.82);
    cap.position.set(ix, ry * 0.06, iz);
    scene.add(cap);
  }

  return { waterTex, buoys };
}

// ---------------------------------------------------------------------------
// COMPOSITE 3D HELIUM PARTY BALLOON (Teardrop Latex + Knot + Curled Ribbon)
// ---------------------------------------------------------------------------

export interface BalloonSharedGeometries {
  bodyGeo: THREE.LatheGeometry;
  knotRingGeo: THREE.TorusGeometry;
  knotLipGeo: THREE.ConeGeometry;
  ribbonGeo: THREE.TubeGeometry;
  shineGeo: THREE.SphereGeometry;
  hitProxyGeo: THREE.SphereGeometry;
  hitProxyMat: THREE.MeshBasicMaterial;
  shineMat: THREE.MeshBasicMaterial;
  ribbonMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createBalloonSharedGeometries(): BalloonSharedGeometries {
  // Authentic sculpted pear/teardrop helium balloon silhouette via LatheGeometry
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -1.06),
    new THREE.Vector2(0.11, -1.02),
    new THREE.Vector2(0.24, -0.88),
    new THREE.Vector2(0.46, -0.66),
    new THREE.Vector2(0.7, -0.38),
    new THREE.Vector2(0.9, -0.05),
    new THREE.Vector2(1.0, 0.28),
    new THREE.Vector2(0.98, 0.58),
    new THREE.Vector2(0.84, 0.86),
    new THREE.Vector2(0.58, 1.07),
    new THREE.Vector2(0.26, 1.18),
    new THREE.Vector2(0.0, 1.21),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 28);
  bodyGeo.computeVertexNormals();

  // Pinched rubber neck ring + flared tie lip
  const knotRingGeo = new THREE.TorusGeometry(0.1, 0.036, 8, 16);
  knotRingGeo.rotateX(Math.PI / 2);

  const knotLipGeo = new THREE.ConeGeometry(0.15, 0.15, 14);

  // Delicate curled satin ribbon string dangling beneath knot
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.34, 0.04),
    new THREE.Vector3(-0.09, -0.72, -0.04),
    new THREE.Vector3(0.09, -1.12, 0.03),
    new THREE.Vector3(-0.06, -1.5, -0.02),
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 18, 0.02, 6, false);

  const shineGeo = new THREE.SphereGeometry(0.22, 12, 10);
  const hitProxyGeo = new THREE.SphereGeometry(1.06, 16, 12);

  const hitProxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const shineMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.55,
    metalness: 0.05,
  });

  return {
    bodyGeo,
    knotRingGeo,
    knotLipGeo,
    ribbonGeo,
    shineGeo,
    hitProxyGeo,
    hitProxyMat,
    shineMat,
    ribbonMat,
    dispose: () => {
      bodyGeo.dispose();
      knotRingGeo.dispose();
      knotLipGeo.dispose();
      ribbonGeo.dispose();
      shineGeo.dispose();
      hitProxyGeo.dispose();
      hitProxyMat.dispose();
      shineMat.dispose();
      ribbonMat.dispose();
    },
  };
}

export interface HeliumBalloonVisualParts {
  root: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  hitMesh: THREE.Mesh;
  stringGroup: THREE.Group;
}

export function createHeliumBalloonRig(
  radius: number,
  colorNum: number,
  emissiveNum: number,
  shared: BalloonSharedGeometries
): HeliumBalloonVisualParts {
  const root = new THREE.Group();

  // Rich glossy latex material (distinctly opaque & vibrant over sunlit grass)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorNum,
    emissive: emissiveNum,
    emissiveIntensity: 0.14,
    roughness: 0.17,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    sheen: 0.35,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0xffffff),
  });

  const bodyMesh = new THREE.Mesh(shared.bodyGeo, bodyMat);
  bodyMesh.scale.setScalar(radius);
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // Pinched rubber neck collar + flared tied lip
  const knotRing = new THREE.Mesh(shared.knotRingGeo, bodyMat);
  knotRing.scale.setScalar(radius);
  knotRing.position.set(0, -1.07 * radius, 0);
  root.add(knotRing);

  const knotLip = new THREE.Mesh(shared.knotLipGeo, bodyMat);
  knotLip.scale.setScalar(radius);
  knotLip.position.set(0, -1.16 * radius, 0);
  root.add(knotLip);

  // Crisp glossy specular streak along upper-left curve
  const shine = new THREE.Mesh(shared.shineGeo, shared.shineMat);
  shine.position.set(-0.36 * radius, 0.56 * radius, 0.72 * radius);
  shine.scale.set(0.62 * radius, 1.25 * radius, 0.25 * radius);
  shine.rotation.set(-0.22, -0.35, 0.38);
  root.add(shine);

  // Hanging curled satin ribbon attached at the knot
  const stringGroup = new THREE.Group();
  stringGroup.position.set(0, -1.18 * radius, 0);
  const ribbonMesh = new THREE.Mesh(shared.ribbonGeo, shared.ribbonMat);
  ribbonMesh.scale.setScalar(radius);
  stringGroup.add(ribbonMesh);
  root.add(stringGroup);

  // Invisible hit proxy matching balloon dome silhouette (Layer 1)
  const hitMesh = new THREE.Mesh(shared.hitProxyGeo, shared.hitProxyMat);
  hitMesh.scale.set(radius * 1.04, radius * 1.18, radius * 1.04);
  hitMesh.position.set(0, 0.12 * radius, 0);
  hitMesh.layers.set(1);
  root.add(hitMesh);

  return {
    root,
    bodyMat,
    hitMesh,
    stringGroup,
  };
}

// ---------------------------------------------------------------------------
// COMPOSITE 3D WOODEN FESTIVAL & HEDGEROW BALLOON-RELEASE BARRIER
// Conceals the spawn zone underneath so helium balloons visibly rise out from
// behind a grounded carnival wooden screen & launch crates instead of bare grass
// ---------------------------------------------------------------------------

export interface BalloonReleaseBarrierHandles {
  root: THREE.Group;
  topY: number;
}

export function createBalloonReleaseBarrier(
  woodTex: THREE.CanvasTexture
): BalloonReleaseBarrierHandles {
  const root = new THREE.Group();

  const wallWidth = 23.6;
  const wallHeight = 2.08;

  const plankMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xd6b492,
    roughness: 0.78,
    metalness: 0.04,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x8f6239,
    roughness: 0.66,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.28,
    metalness: 0.86,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xc2935b,
    roughness: 0.72,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.82,
  });

  // 1. Primary Timber Plank Screen Wall (grounded flush at y = 0)
  const mainWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth, wallHeight, 0.36),
    plankMat
  );
  mainWall.position.set(0, wallHeight * 0.5, 0);
  mainWall.castShadow = true;
  mainWall.receiveShadow = true;
  root.add(mainWall);

  // Horizontal decorative wainscot rails + top bevelled timber cap
  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth + 0.35, 0.16, 0.54),
    trimWoodMat
  );
  topCap.position.set(0, wallHeight + 0.06, 0);
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  root.add(topCap);

  const midRail = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth + 0.1, 0.14, 0.44),
    trimWoodMat
  );
  midRail.position.set(0, 1.15, 0.02);
  root.add(midRail);

  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(wallWidth + 0.2, 0.24, 0.5),
    trimWoodMat
  );
  basePlinth.position.set(0, 0.12, 0.02);
  basePlinth.receiveShadow = true;
  root.add(basePlinth);

  // 2. Sturdy Vertical Timber Pillars with Forged Brass Finials
  const postXs = [-11.4, -7.6, -3.8, 0, 3.8, 7.6, 11.4];
  for (const px of postXs) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, wallHeight + 0.34, 0.48),
      trimWoodMat
    );
    post.position.set(px, (wallHeight + 0.34) * 0.5, 0.03);
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);

    const brassBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.52),
      brassMat
    );
    brassBand.position.set(px, wallHeight + 0.22, 0.03);
    root.add(brassBand);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), brassMat);
    finial.position.set(px, wallHeight + 0.44, 0.03);
    root.add(finial);
  }

  // 3. Festive Carnival Pennant Bunting draped along the Front Face
  const buntingColors = [0xef4444, 0xf59e0b, 0x0ea5e9, 0x10b981, 0xec4899];
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.24, 0);
  pennantShape.lineTo(0.24, 0);
  pennantShape.lineTo(0, -0.44);
  pennantShape.closePath();
  const pennantGeo = new THREE.ShapeGeometry(pennantShape);
  const buntingMats = buntingColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.65,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
  );

  for (let bay = 0; bay < postXs.length - 1; bay++) {
    const x0 = postXs[bay];
    const x1 = postXs[bay + 1];
    const flagsInBay = 5;
    for (let f = 0; f < flagsInBay; f++) {
      const t = (f + 0.5) / flagsInBay;
      const fx = THREE.MathUtils.lerp(x0 + 0.25, x1 - 0.25, t);
      const sag = Math.sin(t * Math.PI) * 0.24;
      const flag = new THREE.Mesh(pennantGeo, buntingMats[(bay * 5 + f) % buntingMats.length]);
      flag.position.set(fx, wallHeight - 0.06 - sag, 0.23);
      root.add(flag);
    }
  }

  // 4. Open-Top Wooden Balloon Launch Crates peeking just behind the Wall
  const crateXs = [-8.4, -4.2, 0, 4.2, 8.4];
  for (let i = 0; i < crateXs.length; i++) {
    const cx = crateXs[i];
    const crateGroup = new THREE.Group();
    crateGroup.position.set(cx, 0, -0.78);

    const crateBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.26, 0.95), crateMat);
    crateBox.position.set(0, 1.13, 0);
    crateBox.castShadow = true;
    crateBox.receiveShadow = true;
    crateGroup.add(crateBox);

    // Dark recessed launch chute opening on top of crate
    const chuteLip = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.72), ironMat);
    chuteLip.position.set(0, 2.27, 0);
    crateGroup.add(chuteLip);

    // Decorative front iron strap visible right over wall edge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.06), brassMat);
    badge.position.set(0, 2.16, 0.48);
    crateGroup.add(badge);

    root.add(crateGroup);
  }

  // 5. Lush Grounded Shrub & Hedge Border along the Base of the Wooden Wall
  const shrubGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const shrubTints = [0x2d5a27, 0x3a6e30, 0x244a20, 0x457b36];
  const shrubMats = shrubTints.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.02 })
  );

  for (let i = 0; i < 24; i++) {
    const sx = -11.2 + (i / 23) * 22.4 + ((i % 3) - 1) * 0.18;
    const scaleX = 0.85 + ((i * 37) % 10) * 0.05;
    const scaleY = 0.65 + ((i * 53) % 10) * 0.045;
    const scaleZ = 0.75 + ((i * 29) % 10) * 0.04;
    const shrub = new THREE.Mesh(shrubGeo, shrubMats[i % shrubMats.length]);
    shrub.scale.set(scaleX, scaleY, scaleZ);
    shrub.position.set(sx, scaleY * 0.34, 0.46 + (i % 2) * 0.14);
    shrub.rotation.y = i * 1.1;
    shrub.castShadow = true;
    shrub.receiveShadow = true;
    root.add(shrub);
  }

  return {
    root,
    topY: wallHeight + 0.14,
  };
}

