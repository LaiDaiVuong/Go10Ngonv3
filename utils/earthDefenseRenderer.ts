// 2.5D Orbital Earth Defense Canvas Renderer (60 FPS HiDPI)
// Draws 4-layer parallax space, curved luminous Earth horizon, atmospheric energy shield,
// 2.5D depth-scaled spacecraft (Interceptor, Scout, Cruiser, Boss Dreadnought), plasma bolts,
// shockwaves, shield ripples, and glowing debris particles.

export type EarthEnemyKind = 'scout' | 'cruiser' | 'boss';

export interface EarthEnemy {
  id: number;
  kind: EarthEnemyKind;
  word: string;
  wordQueue: string[];
  maxHp: number;
  currentHp: number;
  // Normalized arena coordinates (x: 0..1, y: -0.14..0.92)
  x: number;
  y: number;
  // 2.5D perspective depth (0 = far outer space horizon, 1 = low Earth orbit shield arc)
  depth: number;
  typedIndex: number;
  speed: number; // normalized units per second
  angle: number; // radians pointing toward impact target
  bankTilt: number; // subtle horizontal tilt
  hitFlash: number; // 0..1 white/amber flash on laser impact
  wobblePhase: number;
  targetX: number; // aim point along Earth shield arc (0.2..0.8)
  targetY: number;
}

export interface PlasmaBolt {
  id: number;
  startX: number; // px
  startY: number; // px
  targetX: number; // px
  targetY: number; // px
  progress: number; // 0..1
  speed: number;
  color: string;
  isBossShot: boolean;
}

export interface ExplosionParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glow: boolean;
  drag: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface ShieldRipple {
  angle: number; // radians along the Earth circle
  progress: number; // 0..1
  color: string;
  intensity: number;
}

export interface ParallaxStar {
  x: number; // 0..1
  y: number; // 0..1
  layer: 0 | 1 | 2 | 3; // 0 = farthest slow, 3 = closest fast streaks
  size: number;
  alpha: number;
  twinklePhase: number;
  hue: string;
}

export interface OrbitalRenderState {
  width: number;
  height: number;
  elapsed: number;
  earthRotation: number;
  shield: number;
  maxShield: number;
  shieldDamageFlash: number; // 0..1
  shieldRepairWave: number; // 0..1 (sweeps across shield on Boss defeat)
  screenShake: number; // px
  playerAngle: number; // radians (0 = straight up)
  playerRecoil: number; // 0..1
  muzzleFlash: number; // 0..1
  leftBarrelNext: boolean;
  lockedEnemyId: number | null;
  enemies: EarthEnemy[];
  bolts: PlasmaBolt[];
  particles: ExplosionParticle[];
  shockwaves: ShockwaveRing[];
  shieldRipples: ShieldRipple[];
  stars: ParallaxStar[];
}

export function createParallaxStars(count = 135): ParallaxStar[] {
  const hues = ['#ffffff', '#e0f2fe', '#bae6fd', '#fef3c7', '#c7d2fe'];
  const stars: ParallaxStar[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const layer: 0 | 1 | 2 | 3 = r < 0.42 ? 0 : r < 0.72 ? 1 : r < 0.9 ? 2 : 3;
    stars.push({
      x: Math.random(),
      y: Math.random(),
      layer,
      size: layer === 0 ? 0.9 + Math.random() * 0.7 : layer === 1 ? 1.3 + Math.random() * 0.9 : layer === 2 ? 1.8 + Math.random() * 1.1 : 2.1 + Math.random() * 1.0,
      alpha: layer === 0 ? 0.35 + Math.random() * 0.35 : layer === 1 ? 0.5 + Math.random() * 0.35 : 0.65 + Math.random() * 0.35,
      twinklePhase: Math.random() * Math.PI * 2,
      hue: hues[Math.floor(Math.random() * hues.length)],
    });
  }
  return stars;
}

/**
 * Shared Earth horizon geometry math so Canvas shield rendering, ship positioning,
 * and enemy collision checks stay 100% aligned across all viewport aspect ratios.
 */
export function getEarthGeometry(width: number, height: number) {
  const radius = Math.max(width * 1.05, height * 1.25);
  const cx = width * 0.5;
  // Earth horizon peeks smoothly ~15% up from the bottom edge
  const horizonTopY = height * 0.865;
  const cy = horizonTopY + radius;
  const shieldRadius = radius + Math.max(36, Math.min(58, height * 0.068));
  // Player Orbital Interceptor perches gracefully at the crown of the shield dome
  const playerX = cx;
  const playerY = cy - shieldRadius - 6;

  return {
    cx,
    cy,
    radius,
    shieldRadius,
    horizonTopY,
    playerX,
    playerY,
  };
}

/**
 * Compute 2.5D perspective scale from normalized Y depth (0 = far space, 1 = shield orbit)
 */
export function getDepthScale(yNorm: number, kind: EarthEnemyKind): number {
  const depth = Math.max(0, Math.min(1, (yNorm + 0.08) / 0.92));
  const perspective = 0.44 + Math.pow(depth, 1.12) * 0.76; // 0.44x -> 1.20x
  if (kind === 'boss') return 0.72 + depth * 0.42;
  if (kind === 'cruiser') return perspective * 1.12;
  return perspective;
}

/**
 * Returns the screen-space Y coordinate of the shield dome at a given screen X
 */
export function getShieldArcYAtX(xPx: number, width: number, height: number): number {
  const { cx, cy, shieldRadius } = getEarthGeometry(width, height);
  const dx = xPx - cx;
  const under = Math.max(0, shieldRadius * shieldRadius - dx * dx);
  return cy - Math.sqrt(under);
}

export function renderOrbitalScene(ctx: CanvasRenderingContext2D, state: OrbitalRenderState) {
  const { width, height, elapsed } = state;
  if (width <= 0 || height <= 0) return;

  const geo = getEarthGeometry(width, height);

  ctx.save();

  // Micro screen-shake on shield impact or Boss detonation
  if (state.screenShake > 0.2) {
    const sx = (Math.random() - 0.5) * state.screenShake * 2;
    const sy = (Math.random() - 0.5) * state.screenShake * 2;
    ctx.translate(sx, sy);
  }

  // =========================================================================
  // LAYER 1: DEEP ORBITAL SPACE & SUBTLE COSMIC NEBULA (60% Dominant Field)
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#040812');
  bgGrad.addColorStop(0.55, '#071124');
  bgGrad.addColorStop(0.84, '#0a1c3a');
  bgGrad.addColorStop(1, '#0c2448');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-16, -16, width + 32, height + 32);

  // Subtle upper-left cosmic nebula dust & upper-right deep indigo glow (restraint, no neon slop)
  const neb1 = ctx.createRadialGradient(
    width * 0.2,
    height * 0.22,
    10,
    width * 0.2,
    height * 0.22,
    width * 0.46
  );
  neb1.addColorStop(0, 'rgba(30, 64, 175, 0.14)');
  neb1.addColorStop(0.55, 'rgba(15, 23, 42, 0.05)');
  neb1.addColorStop(1, 'rgba(4, 8, 18, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, width, height);

  const neb2 = ctx.createRadialGradient(
    width * 0.82,
    height * 0.28,
    10,
    width * 0.82,
    height * 0.28,
    width * 0.38
  );
  neb2.addColorStop(0, 'rgba(14, 116, 144, 0.12)');
  neb2.addColorStop(0.6, 'rgba(30, 41, 59, 0.03)');
  neb2.addColorStop(1, 'rgba(4, 8, 18, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);

  // 4-Layer Parallax Starfield & Foreground Orbital Dust Streaks
  for (let i = 0; i < state.stars.length; i++) {
    const s = state.stars[i];
    const sx = s.x * width;
    const sy = s.y * height;
    const twinkle = 0.72 + 0.28 * Math.sin(elapsed * (1.4 + s.layer * 0.9) + s.twinklePhase);
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = s.hue;

    if (s.layer === 3) {
      // Closest layer: subtle vertical orbital motion streak for 2.5D depth speed
      const streakGrad = ctx.createLinearGradient(sx, sy - 10, sx, sy + 2);
      streakGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      streakGrad.addColorStop(1, s.hue);
      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = s.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 10);
      ctx.lineTo(sx, sy + 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // =========================================================================
  // LAYER 2: LUMINOUS CURVED EARTH HORIZON & RAYLEIGH ATMOSPHERE
  // =========================================================================
  drawCurvedEarth(ctx, geo, state.earthRotation, elapsed);

  // =========================================================================
  // LAYER 3: PLANETARY ATMOSPHERIC ENERGY SHIELD DOME & IMPACT RIPPLES
  // =========================================================================
  drawPlanetaryShield(ctx, geo, state);

  // =========================================================================
  // LAYER 4: 2.5D PERSPECTIVE ENEMIES & BOSS (sorted far -> near)
  // =========================================================================
  const sortedEnemies = [...state.enemies].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sortedEnemies.length; i++) {
    const e = sortedEnemies[i];
    const px = e.x * width;
    const py = e.y * height;
    const scale = getDepthScale(e.y, e.kind);
    const isLocked = e.id === state.lockedEnemyId;

    // Subtle targeting laser sightline from player ship to locked enemy
    if (isLocked) {
      ctx.save();
      const lineGrad = ctx.createLinearGradient(geo.playerX, geo.playerY - 12, px, py);
      lineGrad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      lineGrad.addColorStop(1, 'rgba(245, 158, 11, 0.42)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(geo.playerX, geo.playerY - 10);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
    }

    if (e.kind === 'boss') {
      drawBossDreadnought(ctx, px, py, scale, e, isLocked, elapsed);
    } else if (e.kind === 'cruiser') {
      drawHeavyCruiser(ctx, px, py, scale, e, isLocked, elapsed);
    } else {
      drawScoutShip(ctx, px, py, scale, e, isLocked, elapsed);
    }
  }

  // =========================================================================
  // LAYER 5: ORBITAL DEFENSE INTERCEPTOR (PLAYER SHIP)
  // =========================================================================
  drawOrbitalInterceptor(ctx, geo.playerX, geo.playerY, state);

  // =========================================================================
  // LAYER 6: PLASMA BOLTS, SHOCKWAVES & GLOWING EXPLOSION PARTICLES
  // =========================================================================
  // Plasma tracer bolts
  for (let i = 0; i < state.bolts.length; i++) {
    const b = state.bolts[i];
    const headT = Math.min(1, b.progress);
    const tailT = Math.max(0, b.progress - 0.32);
    const hx = b.startX + (b.targetX - b.startX) * headT;
    const hy = b.startY + (b.targetY - b.startY) * headT;
    const tx = b.startX + (b.targetX - b.startX) * tailT;
    const ty = b.startY + (b.targetY - b.startY) * tailT;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer plasma glow
    const grad = ctx.createLinearGradient(tx, ty, hx, hy);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.7, b.color);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = b.isBossShot ? 6.5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Hot white core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = b.isBossShot ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tx + (hx - tx) * 0.45, ty + (hy - ty) * 0.45);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Glowing plasma tip flare
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx, hy, b.isBossShot ? 4.2 : 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Shockwave rings
  for (let i = 0; i < state.shockwaves.length; i++) {
    const sw = state.shockwaves[i];
    const t = sw.life / sw.maxLife;
    const alpha = Math.pow(1 - t, 1.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - t * 0.65));
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Glowing debris & explosion particles
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    const t = p.life / p.maxLife;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    if (p.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    const sz = Math.max(0.8, p.size * (1 - t * 0.55));
    ctx.beginPath();
    ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// CURVED EARTH LIMB WITH ROTATING CONTINENTS, CLOUDS, CITY LIGHTS & HALO
// ---------------------------------------------------------------------------
function drawCurvedEarth(
  ctx: CanvasRenderingContext2D,
  geo: ReturnType<typeof getEarthGeometry>,
  earthRotation: number,
  elapsed: number
) {
  const { cx, cy, radius } = geo;

  ctx.save();

  // Outer Rayleigh Atmospheric Scattering Halo (soft, luminous sapphire-cyan)
  const atmoOuter = ctx.createRadialGradient(cx, cy, radius - 4, cx, cy, radius + 72);
  atmoOuter.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
  atmoOuter.addColorStop(0.24, 'rgba(14, 165, 233, 0.24)');
  atmoOuter.addColorStop(0.6, 'rgba(2, 132, 199, 0.06)');
  atmoOuter.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = atmoOuter;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 72, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  // Clip to Earth's curved globe body
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Deep ocean sapphire gradient (sunlit upper-left horizon -> rich twilight right)
  const oceanGrad = ctx.createRadialGradient(
    cx - radius * 0.18,
    cy - radius * 0.96,
    radius * 0.05,
    cx,
    cy,
    radius * 1.04
  );
  oceanGrad.addColorStop(0, '#1d6fb8');
  oceanGrad.addColorStop(0.32, '#0e4582');
  oceanGrad.addColorStop(0.68, '#08254d');
  oceanGrad.addColorStop(1, '#041229');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, geo.horizonTopY - 20, cx * 2, cy - geo.horizonTopY + 60);

  // Stylized slowly rotating continental land masses along the visible upper arc
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(earthRotation * 0.015);
  const landClusters = [
    { ang: -Math.PI / 2 - 0.26, dist: radius * 0.965, rx: 145, ry: 44, rot: -0.22 },
    { ang: -Math.PI / 2 - 0.05, dist: radius * 0.955, rx: 120, ry: 36, rot: 0.08 },
    { ang: -Math.PI / 2 + 0.16, dist: radius * 0.96, rx: 165, ry: 48, rot: 0.18 },
    { ang: -Math.PI / 2 + 0.38, dist: radius * 0.965, rx: 130, ry: 38, rot: 0.32 },
    { ang: -Math.PI / 2 - 0.45, dist: radius * 0.96, rx: 135, ry: 40, rot: -0.35 },
  ];
  landClusters.forEach((c) => {
    const lx = Math.cos(c.ang) * c.dist;
    const ly = Math.sin(c.ang) * c.dist;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(c.rot);
    const landGrad = ctx.createLinearGradient(-c.rx, -c.ry, c.rx, c.ry);
    landGrad.addColorStop(0, 'rgba(34, 139, 108, 0.42)');
    landGrad.addColorStop(0.55, 'rgba(22, 101, 88, 0.34)');
    landGrad.addColorStop(1, 'rgba(15, 76, 92, 0.22)');
    ctx.fillStyle = landGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Warm golden city-light constellations nestled on the twilight right side
  ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
  for (let i = 0; i < 28; i++) {
    const a = -Math.PI / 2 + 0.04 + (i * 0.017) + Math.sin(i * 3.1) * 0.01;
    const r = radius * (0.945 + ((i * 19) % 10) * 0.0042);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2 + i);
    ctx.globalAlpha = 0.45 * twinkle;
    ctx.beginPath();
    ctx.arc(px, py, i % 3 === 0 ? 1.8 : 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Soft swirling high-altitude cloud bands (drifting slightly faster than ground)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(earthRotation * 0.024);
  const cloudBands = [
    { ang: -Math.PI / 2 - 0.18, dist: radius * 0.978, rx: 190, ry: 20, rot: -0.16 },
    { ang: -Math.PI / 2 + 0.06, dist: radius * 0.982, rx: 220, ry: 18, rot: 0.05 },
    { ang: -Math.PI / 2 + 0.28, dist: radius * 0.976, rx: 170, ry: 22, rot: 0.25 },
    { ang: -Math.PI / 2 - 0.36, dist: radius * 0.98, rx: 165, ry: 18, rot: -0.32 },
  ];
  cloudBands.forEach((cb) => {
    const bx = Math.cos(cb.ang) * cb.dist;
    const by = Math.sin(cb.ang) * cb.dist;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(cb.rot);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, cb.rx, cb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  // Crisp bright orbital limb rim highlight along the horizon
  const rimGrad = ctx.createRadialGradient(cx, cy, radius - 26, cx, cy, radius);
  rimGrad.addColorStop(0, 'rgba(125, 211, 252, 0)');
  rimGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.34)');
  rimGrad.addColorStop(1, 'rgba(224, 242, 254, 0.85)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// PLANETARY ATMOSPHERIC ENERGY SHIELD DOME & LOCALIZED IMPACT RIPPLES
// ---------------------------------------------------------------------------
function drawPlanetaryShield(
  ctx: CanvasRenderingContext2D,
  geo: ReturnType<typeof getEarthGeometry>,
  state: OrbitalRenderState
) {
  const { cx, cy, shieldRadius } = geo;
  const { shield, maxShield, shieldDamageFlash, shieldRepairWave, elapsed } = state;

  if (shield <= 0 && shieldDamageFlash <= 0.01) return;

  const isCritical = shield <= 1;
  const isWarning = shield === 2;
  const baseRgb =
    shieldDamageFlash > 0.15
      ? '248, 113, 113'
      : isCritical
      ? '239, 68, 68'
      : isWarning
      ? '251, 191, 36'
      : '56, 189, 248';

  const pulse = isCritical ? 0.65 + 0.35 * Math.sin(elapsed * 9) : 0.86 + 0.14 * Math.sin(elapsed * 2.4);
  const startAng = Math.PI * 1.18;
  const endAng = Math.PI * 1.82;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft translucent dome energy band
  const domeBand = ctx.createRadialGradient(
    cx,
    cy,
    shieldRadius - 22,
    cx,
    cy,
    shieldRadius + 14
  );
  domeBand.addColorStop(0, `rgba(${baseRgb}, 0)`);
  domeBand.addColorStop(0.65, `rgba(${baseRgb}, ${(0.12 + shieldDamageFlash * 0.25) * pulse})`);
  domeBand.addColorStop(0.86, `rgba(${baseRgb}, ${(0.34 + shieldDamageFlash * 0.32) * pulse})`);
  domeBand.addColorStop(1, `rgba(${baseRgb}, 0)`);
  ctx.fillStyle = domeBand;
  ctx.beginPath();
  ctx.arc(cx, cy, shieldRadius + 14, startAng, endAng);
  ctx.arc(cx, cy, shieldRadius - 22, endAng, startAng, true);
  ctx.closePath();
  ctx.fill();

  // Crisp primary outer shield energy rim
  ctx.strokeStyle = `rgba(${baseRgb}, ${(0.62 + shieldDamageFlash * 0.35) * pulse})`;
  ctx.lineWidth = 2.2 + shieldDamageFlash * 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, shieldRadius, startAng, endAng);
  ctx.stroke();

  // Subtle segmented orbital lattice nodes along the shield curve (representing shield integrity)
  const segments = Math.max(12, maxShield * 4);
  const span = endAng - startAng;
  ctx.lineWidth = 1.2;
  for (let i = 1; i < segments; i++) {
    const a = startAng + (span * i) / segments;
    const x1 = cx + Math.cos(a) * (shieldRadius - 9);
    const y1 = cy + Math.sin(a) * (shieldRadius - 9);
    const x2 = cx + Math.cos(a) * (shieldRadius + 1);
    const y2 = cy + Math.sin(a) * (shieldRadius + 1);
    const shimmer = 0.2 + 0.25 * Math.sin(elapsed * 3.2 - i * 0.55);
    ctx.strokeStyle = `rgba(${baseRgb}, ${shimmer * pulse})`;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Sweeping Emerald/Cyan Repair Wave across horizon on Boss Defeat
  if (shieldRepairWave > 0.01) {
    const t = 1 - shieldRepairWave; // 0 -> 1
    const spread = 0.08 + t * 0.36;
    const centerAng = Math.PI * 1.5;
    ctx.strokeStyle = `rgba(52, 211, 153, ${shieldRepairWave * 0.95})`;
    ctx.lineWidth = 5 * shieldRepairWave;
    ctx.beginPath();
    ctx.arc(cx, cy, shieldRadius, centerAng - spread, centerAng + spread);
    ctx.stroke();
  }

  // Localized impact ripples expanding along the curved shield dome
  for (let i = 0; i < state.shieldRipples.length; i++) {
    const rip = state.shieldRipples[i];
    const alpha = Math.max(0, 1 - rip.progress) * rip.intensity;
    const arcSpan = 0.03 + rip.progress * 0.22;
    ctx.strokeStyle = rip.color.replace('ALPHA', alpha.toFixed(2));
    ctx.lineWidth = 4.5 * (1 - rip.progress * 0.5);
    ctx.beginPath();
    ctx.arc(cx, cy, shieldRadius, rip.angle - arcSpan, rip.angle + arcSpan);
    ctx.stroke();

    // Inner bright flare at impact epicenter
    const ix = cx + Math.cos(rip.angle) * shieldRadius;
    const iy = cy + Math.sin(rip.angle) * shieldRadius;
    const flareR = 14 + rip.progress * 44;
    const flare = ctx.createRadialGradient(ix, iy, 1, ix, iy, flareR);
    flare.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(2)})`);
    flare.addColorStop(0.4, rip.color.replace('ALPHA', (alpha * 0.5).toFixed(2)));
    flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(ix, iy, flareR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// PLAYER ORBITAL DEFENSE INTERCEPTOR (Swiveling Twin-Cannon Starfighter)
// ---------------------------------------------------------------------------
function drawOrbitalInterceptor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: OrbitalRenderState
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(state.playerAngle);

  // Subtle recoil kickback along the ship's local Y axis when firing
  const recoilPx = state.playerRecoil * 5.5;
  ctx.translate(0, recoilPx);

  // Twin Ion Thruster Plumes
  const flicker = 0.84 + Math.sin(state.elapsed * 38) * 0.16;
  const drawPlume = (ox: number) => {
    const pGrad = ctx.createLinearGradient(ox, 18, ox, 18 + 24 * flicker);
    pGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    pGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.72)');
    pGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(ox - 4.5, 18);
    ctx.lineTo(ox + 4.5, 18);
    ctx.lineTo(ox, 18 + 24 * flicker);
    ctx.closePath();
    ctx.fill();
  };
  drawPlume(-9);
  drawPlume(9);

  // Swept Outer Armor Wings (2.5D metallic bevel shading)
  const wingGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  wingGrad.addColorStop(0, '#334155');
  wingGrad.addColorStop(0.35, '#64748b');
  wingGrad.addColorStop(0.5, '#cbd5e1');
  wingGrad.addColorStop(0.65, '#64748b');
  wingGrad.addColorStop(1, '#334155');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(12, -4);
  ctx.lineTo(36, 16);
  ctx.lineTo(31, 22);
  ctx.lineTo(13, 15);
  ctx.lineTo(9, 21);
  ctx.lineTo(-9, 21);
  ctx.lineTo(-13, 15);
  ctx.lineTo(-31, 22);
  ctx.lineTo(-36, 16);
  ctx.lineTo(-12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing accent strips
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.lineTo(-28, 15);
  ctx.moveTo(15, 2);
  ctx.lineTo(28, 15);
  ctx.stroke();

  // Twin Wing-Mounted Plasma Cannons
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-20, -14, 3.6, 20);
  ctx.fillRect(16.4, -14, 3.6, 20);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-19.4, -16, 2.4, 5);
  ctx.fillRect(17, -16, 2.4, 5);

  // Central Fuselage Spine
  const hullGrad = ctx.createLinearGradient(0, -30, 0, 20);
  hullGrad.addColorStop(0, '#f1f5f9');
  hullGrad.addColorStop(0.55, '#94a3b8');
  hullGrad.addColorStop(1, '#475569');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(10, 4);
  ctx.lineTo(7, 20);
  ctx.lineTo(-7, 20);
  ctx.lineTo(-10, 4);
  ctx.closePath();
  ctx.fill();

  // Luminous Cockpit Canopy
  const canopyGrad = ctx.createLinearGradient(0, -14, 0, 4);
  canopyGrad.addColorStop(0, '#bae6fd');
  canopyGrad.addColorStop(0.5, '#0ea5e9');
  canopyGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -5, 4.4, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle Flash Bloom on active cannon barrel
  if (state.muzzleFlash > 0.05) {
    const mx = state.leftBarrelNext ? 18.2 : -18.2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flashR = 14 * state.muzzleFlash;
    const fGrad = ctx.createRadialGradient(mx, -17, 1, mx, -17, flashR);
    fGrad.addColorStop(0, `rgba(255, 255, 255, ${state.muzzleFlash})`);
    fGrad.addColorStop(0.45, `rgba(56, 189, 248, ${state.muzzleFlash * 0.75})`);
    fGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.arc(mx, -17, flashR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2.5D ENEMY SCOUT RAIDER (Agile Swept-Wing Invader)
// ---------------------------------------------------------------------------
function drawScoutShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  enemy: EarthEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Rotating 2.5D Lock-on Reticle behind/around ship
  if (isLocked) {
    drawLockReticle(ctx, 32, elapsed, '#f59e0b');
  }

  ctx.rotate(enemy.angle);

  // Rear Crimson/Violet Engine Trail
  const trailLen = 18 + Math.sin(elapsed * 30 + enemy.id) * 4;
  const trailGrad = ctx.createLinearGradient(0, -14, 0, -14 - trailLen);
  trailGrad.addColorStop(0, isLocked ? 'rgba(251, 146, 60, 0.9)' : 'rgba(232, 121, 249, 0.85)');
  trailGrad.addColorStop(1, 'rgba(192, 38, 211, 0)');
  ctx.fillStyle = trailGrad;
  ctx.beginPath();
  ctx.moveTo(-5, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(0, -14 - trailLen);
  ctx.closePath();
  ctx.fill();

  // Main Swept Hull (bright enough to pop crisply against dark space)
  const hullGrad = ctx.createLinearGradient(-22, -16, 22, 22);
  if (enemy.hitFlash > 0.15) {
    hullGrad.addColorStop(0, '#ffffff');
    hullGrad.addColorStop(1, '#fde68a');
  } else if (isLocked) {
    hullGrad.addColorStop(0, '#fca5a5');
    hullGrad.addColorStop(0.5, '#ef4444');
    hullGrad.addColorStop(1, '#991b1b');
  } else {
    hullGrad.addColorStop(0, '#c4b5fd');
    hullGrad.addColorStop(0.5, '#7c3aed');
    hullGrad.addColorStop(1, '#4c1d95');
  }

  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = isLocked ? '#fde047' : '#ddd6fe';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 22); // Forward nose pointing down toward Earth
  ctx.lineTo(24, -8);
  ctx.lineTo(13, -15);
  ctx.lineTo(6, -6);
  ctx.lineTo(0, -16);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-13, -15);
  ctx.lineTo(-24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Sensor Eye Core
  ctx.fillStyle = enemy.hitFlash > 0.15 ? '#ffffff' : isLocked ? '#fef08a' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2.5D HEAVY ASSAULT CRUISER (Armored Dual-Engine Invader)
// ---------------------------------------------------------------------------
function drawHeavyCruiser(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  enemy: EarthEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (isLocked) {
    drawLockReticle(ctx, 38, elapsed, '#f59e0b');
  }

  ctx.rotate(enemy.angle);

  // Twin Thruster Trails
  const trailLen = 20 + Math.sin(elapsed * 26 + enemy.id) * 4;
  [-12, 12].forEach((ox) => {
    const tGrad = ctx.createLinearGradient(ox, -16, ox, -16 - trailLen);
    tGrad.addColorStop(0, 'rgba(251, 113, 133, 0.9)');
    tGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(ox - 4.5, -16);
    ctx.lineTo(ox + 4.5, -16);
    ctx.lineTo(ox, -16 - trailLen);
    ctx.closePath();
    ctx.fill();
  });

  // Armored Chassis
  const bodyGrad = ctx.createLinearGradient(-28, -18, 28, 24);
  if (enemy.hitFlash > 0.15) {
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(1, '#fef08a');
  } else if (isLocked) {
    bodyGrad.addColorStop(0, '#fdba74');
    bodyGrad.addColorStop(0.5, '#f97316');
    bodyGrad.addColorStop(1, '#9a3412');
  } else {
    bodyGrad.addColorStop(0, '#cbd5e1');
    bodyGrad.addColorStop(0.45, '#64748b');
    bodyGrad.addColorStop(1, '#334155');
  }

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = isLocked ? '#fde047' : '#f472b6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(14, 10);
  ctx.lineTo(28, 4);
  ctx.lineTo(24, -14);
  ctx.lineTo(10, -18);
  ctx.lineTo(-10, -18);
  ctx.lineTo(-24, -14);
  ctx.lineTo(-28, 4);
  ctx.lineTo(-14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Core Slit
  ctx.fillStyle = isLocked ? '#fef08a' : '#fb7185';
  ctx.fillRect(-9, -2, 18, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -0.5, 10, 2);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2.5D ORBITAL DREADNOUGHT BOSS (Multi-Segmented Armored Mothership)
// ---------------------------------------------------------------------------
function drawBossDreadnought(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  boss: EarthEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (isLocked) {
    drawLockReticle(ctx, 74, elapsed, '#ef4444');
  }

  // Triple Massive Dreadnought Thrusters
  [-32, 0, 32].forEach((ox, idx) => {
    const len = (idx === 1 ? 38 : 26) + Math.sin(elapsed * 32 + idx) * 6;
    const tGrad = ctx.createLinearGradient(ox, -42, ox, -42 - len);
    tGrad.addColorStop(0, 'rgba(254, 215, 170, 0.95)');
    tGrad.addColorStop(0.4, 'rgba(239, 68, 68, 0.8)');
    tGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(ox - (idx === 1 ? 10 : 6), -42);
    ctx.lineTo(ox + (idx === 1 ? 10 : 6), -42);
    ctx.lineTo(ox, -42 - len);
    ctx.closePath();
    ctx.fill();
  });

  // Main Dreadnought Armored Hull
  const hullGrad = ctx.createLinearGradient(-64, -42, 64, 52);
  if (boss.hitFlash > 0.15) {
    hullGrad.addColorStop(0, '#ffffff');
    hullGrad.addColorStop(1, '#fecaca');
  } else {
    hullGrad.addColorStop(0, '#94a3b8');
    hullGrad.addColorStop(0.35, '#4c1d95');
    hullGrad.addColorStop(0.7, '#9d174d');
    hullGrad.addColorStop(1, '#4c0519');
  }

  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = isLocked ? '#fbbf24' : '#f472b6';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(24, 34);
  ctx.lineTo(66, 6);
  ctx.lineTo(54, -36);
  ctx.lineTo(24, -44);
  ctx.lineTo(-24, -44);
  ctx.lineTo(-54, -36);
  ctx.lineTo(-66, 6);
  ctx.lineTo(-24, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Detachable Radial Armor Plates (visually reflect remaining Boss HP!)
  const hpRatio = boss.maxHp > 0 ? boss.currentHp / boss.maxHp : 1;
  const visiblePlates = Math.max(1, Math.ceil(hpRatio * 6));
  for (let i = 0; i < 6; i++) {
    if (i >= visiblePlates) continue;
    const angle = (i / 6) * Math.PI * 2 + elapsed * 0.45;
    const px = Math.cos(angle) * 34;
    const py = Math.sin(angle) * 26;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = boss.hitFlash > 0.15 ? '#ffffff' : '#64748b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-10, -4.5, 20, 9);
    ctx.strokeRect(-10, -4.5, 20, 9);
    ctx.restore();
  }

  // Central Spinning Reactor Ring & Unstable Plasma Core
  ctx.save();
  ctx.rotate(-elapsed * 1.8);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const corePulse = 12 + Math.sin(elapsed * 8) * 2;
  const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, corePulse + 8);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.45, '#ef4444');
  coreGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, corePulse + 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// CRISP 2.5D TARGET-LOCK RETICLE
// ---------------------------------------------------------------------------
function drawLockReticle(
  ctx: CanvasRenderingContext2D,
  radius: number,
  elapsed: number,
  color: string
) {
  ctx.save();
  ctx.rotate(elapsed * 1.9);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  // 4 Corner Arcs
  for (let i = 0; i < 4; i++) {
    const start = (i * Math.PI) / 2 + 0.25;
    const end = ((i + 1) * Math.PI) / 2 - 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();

    // Small inward tick
    const mid = (start + end) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(mid) * (radius + 5), Math.sin(mid) * (radius + 5));
    ctx.lineTo(Math.cos(mid) * (radius - 4), Math.sin(mid) * (radius - 4));
    ctx.stroke();
  }
  ctx.restore();
}
