// 60 FPS HiDPI 2.5D Side-Scrolling Mech Highway Canvas Renderer
// Draws twilight cyber-industrial skyline parallax, armored perspective highway deck,
// articulated walking Assault Mech with auto-aiming rail-plasma cannon,
// detailed Cyber Drones, Electro-Mines, Bio-Plasma Barrels, Heavy Spider-Walker Mini-Bosses,
// ground-bouncing explosion sparks, shockwave rings, and kinetic shield flash VFX.

export type MechEnemyKind = 'mine' | 'drone' | 'scrap' | 'walker';

export interface MechEnemy {
  id: number;
  kind: MechEnemyKind;
  word: string;
  wordQueue: string[];
  maxHp: number;
  currentHp: number;
  typedIndex: number;
  // Normalized arena coordinates (x: 1.08 -> 0.14, y: 0..1 where groundLine is ~0.78)
  x: number;
  y: number;
  baseY: number;
  speed: number; // normalized X per second
  hoverPhase: number;
  rollAngle: number;
  hitFlash: number; // 0..1
  errorPulse: number; // 0..1
}

export interface MechPlasmaShot {
  id: number;
  startX: number; // px
  startY: number; // px
  targetX: number; // px
  targetY: number; // px
  progress: number; // 0..1
  speed: number;
  color: string;
  isFinisher: boolean;
}

export interface MechSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  bounces: boolean;
}

export interface MechShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface MechFloatingText {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DustMote {
  x: number; // 0..1
  y: number; // 0..0.78
  speed: number;
  size: number;
  alpha: number;
}

export interface MechRenderState {
  width: number;
  height: number;
  elapsed: number;
  scrollDist: number; // continuous world distance in px
  walkPhase: number; // radians for Mech leg stride
  accentColor: string;
  armor: number;
  maxArmor: number;
  shieldHitFlash: number; // 0..1
  armorRepairFlash: number; // 0..1
  screenShake: number; // px
  cannonAngle: number; // radians (0 = pointing right)
  cannonRecoil: number; // 0..1
  muzzleFlash: number; // 0..1
  lockedEnemyId: number | null;
  enemies: MechEnemy[];
  shots: MechPlasmaShot[];
  sparks: MechSpark[];
  shockwaves: MechShockwave[];
  floatingTexts: MechFloatingText[];
  dustMotes: DustMote[];
}

export function createDustMotes(count = 48): DustMote[] {
  const motes: DustMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: Math.random(),
      y: 0.08 + Math.random() * 0.68,
      speed: 0.03 + Math.random() * 0.08,
      size: 1 + Math.random() * 1.8,
      alpha: 0.14 + Math.random() * 0.28,
    });
  }
  return motes;
}

export function getMechMetrics(width: number, height: number) {
  const groundY = height * 0.79;
  const mechX = Math.max(96, Math.min(210, width * 0.15));
  const mechScale = Math.max(0.84, Math.min(1.15, height / 640));
  // Shoulder pivot of the cannon in screen pixels
  const cannonPivotX = mechX + 8 * mechScale;
  const cannonPivotY = groundY - 76 * mechScale;
  return { groundY, mechX, mechScale, cannonPivotX, cannonPivotY };
}

export function getCannonTipPosition(
  width: number,
  height: number,
  cannonAngle: number,
  recoil: number
) {
  const { cannonPivotX, cannonPivotY, mechScale } = getMechMetrics(width, height);
  const barrelLen = (52 - recoil * 9) * mechScale;
  return {
    x: cannonPivotX + Math.cos(cannonAngle) * barrelLen,
    y: cannonPivotY + Math.sin(cannonAngle) * barrelLen,
  };
}

export function renderMechScene(
  ctx: CanvasRenderingContext2D,
  state: MechRenderState
) {
  const { width, height, elapsed, scrollDist } = state;
  if (width <= 0 || height <= 0) return;

  const { groundY, mechX, mechScale } = getMechMetrics(width, height);

  ctx.save();

  // Micro screen-shake on damage or heavy Walker detonation
  if (state.screenShake > 0.2) {
    const sx = (Math.random() - 0.5) * state.screenShake * 2;
    const sy = (Math.random() - 0.5) * state.screenShake * 2;
    ctx.translate(sx, sy);
  }

  // =========================================================================
  // LAYER 1: TWILIGHT INDUSTRIAL SKY & ATMOSPHERIC HAZE (60% Dominant Canvas)
  // =========================================================================
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, '#050914');
  skyGrad.addColorStop(0.5, '#0b1426');
  skyGrad.addColorStop(0.86, '#13223a');
  skyGrad.addColorStop(1, '#1a2e4a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-16, -16, width + 32, groundY + 24);

  // Subtle horizon glow behind distant towers
  const horizonGlow = ctx.createRadialGradient(
    width * 0.62,
    groundY,
    20,
    width * 0.62,
    groundY,
    width * 0.62
  );
  horizonGlow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  horizonGlow.addColorStop(0.5, 'rgba(30, 58, 138, 0.08)');
  horizonGlow.addColorStop(1, 'rgba(5, 9, 20, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, width, groundY);

  // =========================================================================
  // LAYER 2: PARALLAX INDUSTRIAL SKYLINE & ELEVATED TRANSIT ARCHES
  // =========================================================================
  drawCityParallax(ctx, width, groundY, scrollDist, elapsed);

  // Atmospheric drifting dust motes
  for (let i = 0; i < state.dustMotes.length; i++) {
    const m = state.dustMotes[i];
    ctx.fillStyle = `rgba(186, 230, 253, ${m.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(m.x * width, m.y * height, m.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // =========================================================================
  // LAYER 3: 2.5D ARMORED PERSPECTIVE HIGHWAY DECK
  // =========================================================================
  drawHighwayDeck(ctx, width, height, groundY, scrollDist, state.accentColor);

  // =========================================================================
  // LAYER 4: TARGETING LASER SIGHTLINE TO LOCKED ENEMY
  // =========================================================================
  if (state.lockedEnemyId !== null) {
    const locked = state.enemies.find((e) => e.id === state.lockedEnemyId);
    if (locked) {
      const tip = getCannonTipPosition(width, height, state.cannonAngle, state.cannonRecoil);
      const tx = locked.x * width;
      const ty = locked.y * height;

      ctx.save();
      const beamGrad = ctx.createLinearGradient(tip.x, tip.y, tx, ty);
      beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0.55)');
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // LAYER 5: ARTICULATED ASSAULT MECH HERO + KINETIC BARRIER
  // =========================================================================
  drawAssaultMech(ctx, mechX, groundY, mechScale, state);

  // =========================================================================
  // LAYER 6: ENEMIES (Drones, Mines, Hazard Barrels, Heavy Spider-Walkers)
  // =========================================================================
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    const ex = e.x * width;
    const ey = e.y * height;
    const isLocked = e.id === state.lockedEnemyId;

    // Ground shadow beneath every enemy
    const shadowScale = e.kind === 'walker' ? 1.45 : e.kind === 'drone' ? 0.72 : 0.95;
    const altitudeFactor = e.kind === 'drone' ? Math.max(0.35, 1 - (groundY - ey) / (height * 0.7)) : 1;
    ctx.save();
    ctx.fillStyle = `rgba(2, 6, 23, ${(0.48 * altitudeFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(ex, groundY + 4, 28 * shadowScale * altitudeFactor, 6.5 * altitudeFactor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (e.kind === 'drone') {
      drawCyberDrone(ctx, ex, ey, e, isLocked, elapsed);
    } else if (e.kind === 'mine') {
      drawElectroMine(ctx, ex, ey, e, isLocked, elapsed);
    } else if (e.kind === 'scrap') {
      drawHazardBarrel(ctx, ex, ey, e, isLocked, elapsed);
    } else {
      drawHeavyWalker(ctx, ex, ey, e, isLocked, elapsed);
    }
  }

  // =========================================================================
  // LAYER 7: PLASMA SHOTS, SHOCKWAVES, GROUND-BOUNCING SPARKS & SCORE POPUPS
  // =========================================================================
  for (let i = 0; i < state.shots.length; i++) {
    const s = state.shots[i];
    const headT = Math.min(1, s.progress);
    const tailT = Math.max(0, s.progress - (s.isFinisher ? 0.42 : 0.3));
    const hx = s.startX + (s.targetX - s.startX) * headT;
    const hy = s.startY + (s.targetY - s.startY) * headT;
    const tx = s.startX + (s.targetX - s.startX) * tailT;
    const ty = s.startY + (s.targetY - s.startY) * tailT;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(tx, ty, hx, hy);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.65, s.color);
    grad.addColorStop(1, '#ffffff');

    ctx.strokeStyle = grad;
    ctx.lineWidth = s.isFinisher ? 7.5 : 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s.isFinisher ? 2.8 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tx + (hx - tx) * 0.45, ty + (hy - ty) * 0.45);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx, hy, s.isFinisher ? 5.2 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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

  for (let i = 0; i < state.sparks.length; i++) {
    const sp = state.sparks[i];
    const t = sp.life / sp.maxLife;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sp.color;
    const sz = Math.max(1, sp.size * (1 - t * 0.45));
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sz, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.floatingTexts.length; i++) {
    const ft = state.floatingTexts[i];
    const t = ft.life / ft.maxLife;
    const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
    const ry = ft.y - t * 42;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 18px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(2, 6, 23, 0.9)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ry);
    if (ft.subtext) {
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#34d399';
      ctx.fillText(ft.subtext, ft.x, ry + 17);
    }
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// MULTI-LAYER INDUSTRIAL SKYLINE PARALLAX
// ---------------------------------------------------------------------------
function drawCityParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scrollDist: number,
  elapsed: number
) {
  ctx.save();

  // Far Skyline (slow)
  const farSpan = 420;
  const farOffset = (scrollDist * 0.12) % farSpan;
  const farBuildings = [
    { x: 0, w: 72, h: 155, spire: true },
    { x: 84, w: 94, h: 112, spire: false },
    { x: 192, w: 62, h: 196, spire: true },
    { x: 268, w: 128, h: 132, spire: false },
  ];

  ctx.fillStyle = '#0c1629';
  for (let base = -farOffset - farSpan; base < width + farSpan; base += farSpan) {
    for (let i = 0; i < farBuildings.length; i++) {
      const b = farBuildings[i];
      const bx = base + b.x;
      const by = groundY - b.h;
      ctx.fillRect(bx, by, b.w, b.h);
      if (b.spire) {
        ctx.fillRect(bx + b.w * 0.48, by - 26, 3, 26);
        // Subtle aviation warning beacon
        const blink = 0.45 + 0.55 * Math.sin(elapsed * 2.4 + i * 2);
        ctx.fillStyle = `rgba(248, 113, 113, ${blink.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx + b.w * 0.48 + 1.5, by - 26, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c1629';
      }
    }
  }

  // Midground Industrial Structures & Lit Windows (medium speed)
  const midSpan = 520;
  const midOffset = (scrollDist * 0.34) % midSpan;
  const midStructures = [
    { x: 10, w: 110, h: 98, lit: '#38bdf8' },
    { x: 150, w: 86, h: 144, lit: '#fbbf24' },
    { x: 270, w: 140, h: 86, lit: '#38bdf8' },
    { x: 430, w: 68, h: 118, lit: '#22d3ee' },
  ];

  for (let base = -midOffset - midSpan; base < width + midSpan; base += midSpan) {
    for (let i = 0; i < midStructures.length; i++) {
      const s = midStructures[i];
      const sx = base + s.x;
      const sy = groundY - s.h;

      ctx.fillStyle = '#111e35';
      ctx.fillRect(sx, sy, s.w, s.h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, sy, s.w, 4);

      // Clean horizontal window strips (restraint, warm & cool industrial accents)
      ctx.fillStyle = s.lit;
      ctx.globalAlpha = 0.28;
      for (let wy = sy + 16; wy < groundY - 18; wy += 20) {
        ctx.fillRect(sx + 10, wy, s.w - 20, 3);
      }
      ctx.globalAlpha = 1;
    }

    // Elevated highway pylon & girder line
    const pylonX = base + 240;
    ctx.fillStyle = '#16253f';
    ctx.fillRect(pylonX, groundY - 56, 16, 56);
  }

  // Continuous elevated transit monorail beam
  ctx.fillStyle = '#172844';
  ctx.fillRect(0, groundY - 56, width, 6);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(0, groundY - 50, width, 1.5);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2.5D ARMORED PERSPECTIVE HIGHWAY DECK
// ---------------------------------------------------------------------------
function drawHighwayDeck(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  scrollDist: number,
  accentColor: string
) {
  ctx.save();

  // Base road deck metallic gradient
  const deckGrad = ctx.createLinearGradient(0, groundY, 0, height);
  deckGrad.addColorStop(0, '#0f1b2e');
  deckGrad.addColorStop(0.28, '#0b1322');
  deckGrad.addColorStop(1, '#060a12');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(-16, groundY, width + 32, height - groundY + 20);

  // Horizon guardrail neon-steel edge
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(0, groundY, width, 2.5);
  ctx.globalAlpha = 0.22;
  ctx.fillRect(0, groundY + 2.5, width, 7);
  ctx.globalAlpha = 1;

  // Perspective deck panel seams scrolling past at full speed
  const deckH = height - groundY;
  const tileSpacing = 92;
  const offset = scrollDist % tileSpacing;

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.4;
  for (let x = -offset - tileSpacing; x < width + tileSpacing * 2; x += tileSpacing) {
    // Diagonal perspective slant simulating 2.5D forward camera angle
    const skew = (x - width * 0.5) * 0.34;
    ctx.beginPath();
    ctx.moveTo(x, groundY + 2);
    ctx.lineTo(x + skew - 45, height + 10);
    ctx.stroke();
  }

  // Horizontal perspective lane lines
  const laneOffsets = [0.22, 0.52, 0.84];
  for (let i = 0; i < laneOffsets.length; i++) {
    const ly = groundY + deckH * laneOffsets[i];
    ctx.strokeStyle = i === 1 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = i === 1 ? 2 : 1;
    if (i === 1) ctx.setLineDash([28, 22]);
    else ctx.setLineDash([]);
    ctx.lineDashOffset = scrollDist * (1 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(width, ly);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ARTICULATED 2.5D ASSAULT MECH HERO
// ---------------------------------------------------------------------------
function drawAssaultMech(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  state: MechRenderState
) {
  const stride = state.walkPhase;
  const bob = Math.abs(Math.sin(stride)) * 4.5;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Ground contact shadow & subtle plasma floor reflection
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const floorGlow = ctx.createRadialGradient(14, 4, 2, 14, 4, 48);
  floorGlow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
  floorGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = floorGlow;
  ctx.fillRect(-38, -4, 108, 22);

  // Helper to draw an articulated armored Mech leg
  const drawLeg = (phase: number, isNear: boolean) => {
    const hipX = isNear ? -5 : 7;
    const hipY = -48 - bob;
    const swing = Math.sin(phase) * 0.42;
    const kneeBend = Math.max(0.15, 0.45 + Math.cos(phase) * 0.35);

    const thighLen = 24;
    const shinLen = 25;
    const kneeX = hipX + Math.sin(swing) * thighLen;
    const kneeY = hipY + Math.cos(swing) * thighLen;
    const ankleAngle = swing - kneeBend;
    const footX = kneeX + Math.sin(ankleAngle) * shinLen;
    const footY = Math.min(0, kneeY + Math.cos(ankleAngle) * shinLen);

    // Thigh armor
    ctx.strokeStyle = isNear ? '#94a3b8' : '#475569';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    // Hydraulic knee joint
    ctx.fillStyle = isNear ? '#38bdf8' : '#1e293b';
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Shin armor
    ctx.strokeStyle = isNear ? '#cbd5e1' : '#64748b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(footX, footY - 3);
    ctx.stroke();

    // Armored heavy foot boot
    ctx.fillStyle = isNear ? '#475569' : '#334155';
    ctx.strokeStyle = isNear ? '#94a3b8' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(footX - 8, footY - 6);
    ctx.lineTo(footX + 12, footY - 6);
    ctx.lineTo(footX + 16, footY + 1);
    ctx.lineTo(footX - 10, footY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // 1. Far Leg (behind torso)
  drawLeg(stride + Math.PI, false);

  // 2. Dorsal Jet-Vent Pack & Exhaust Plume
  ctx.save();
  ctx.translate(0, -bob);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-26, -86);
  ctx.lineTo(-10, -88);
  ctx.lineTo(-12, -56);
  ctx.lineTo(-28, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const jetFlicker = 0.8 + Math.sin(state.elapsed * 32) * 0.2;
  const jetGrad = ctx.createLinearGradient(-26, -60, -42 * jetFlicker, -46);
  jetGrad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
  jetGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = jetGrad;
  ctx.beginPath();
  ctx.moveTo(-24, -64);
  ctx.lineTo(-28, -58);
  ctx.lineTo(-44 * jetFlicker, -48);
  ctx.closePath();
  ctx.fill();

  // 3. Armored Chassis Torso
  const torsoGrad = ctx.createLinearGradient(-16, -94, 24, -46);
  torsoGrad.addColorStop(0, '#f8fafc');
  torsoGrad.addColorStop(0.45, '#cbd5e1');
  torsoGrad.addColorStop(1, '#475569');
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-14, -92);
  ctx.lineTo(18, -90);
  ctx.lineTo(24, -66);
  ctx.lineTo(14, -46);
  ctx.lineTo(-14, -48);
  ctx.lineTo(-18, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest Reactor Core Strip
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(6, -74, 11, 5);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(8, -73, 7, 2.5);

  // 4. Armored Head & Luminous Scanning Visor
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, -92);
  ctx.lineTo(-4, -110);
  ctx.lineTo(16, -110);
  ctx.lineTo(22, -98);
  ctx.lineTo(16, -90);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Comms antenna
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, -110);
  ctx.lineTo(-8, -124);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-8, -124, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Cyan Optic Visor
  const visorGrad = ctx.createLinearGradient(4, -106, 20, -97);
  visorGrad.addColorStop(0, '#e0f2fe');
  visorGrad.addColorStop(0.4, '#38bdf8');
  visorGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = visorGrad;
  ctx.beginPath();
  ctx.moveTo(4, -105);
  ctx.lineTo(19, -104);
  ctx.lineTo(18, -96);
  ctx.lineTo(5, -97);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // 5. Near Leg (in front of torso waist)
  drawLeg(stride, true);

  // 6. Auto-Aiming Heavy Rail-Plasma Arm Cannon (mounted at shoulder pivot)
  ctx.save();
  ctx.translate(8, -76 - bob);
  ctx.rotate(state.cannonAngle);

  const recoilX = -state.cannonRecoil * 9;

  // Armored Shoulder Pauldron
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Heavy Rail-Plasma Barrel Assembly
  ctx.translate(recoilX, 0);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.fillRect(4, -7.5, 44, 15);
  ctx.strokeRect(4, -7.5, 44, 15);

  // Glowing Plasma Energy Rails
  ctx.fillStyle = state.muzzleFlash > 0.1 ? '#ffffff' : '#38bdf8';
  ctx.fillRect(14, -2.2, 34, 4.4);

  // Barrel muzzle shroud
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(44, -9, 6, 18);

  // Muzzle Flash Bloom
  if (state.muzzleFlash > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flashR = 22 * state.muzzleFlash;
    const fGrad = ctx.createRadialGradient(54, 0, 1, 54, 0, flashR);
    fGrad.addColorStop(0, '#ffffff');
    fGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.85)');
    fGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.arc(54, 0, flashR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 7. Kinetic Energy Shield Flash (on damage absorb or Walker-kill repair)
  if (state.shieldHitFlash > 0.04 || state.armorRepairFlash > 0.04) {
    const isRepair = state.armorRepairFlash > state.shieldHitFlash;
    const alpha = Math.max(state.shieldHitFlash, state.armorRepairFlash);
    ctx.save();
    ctx.strokeStyle = isRepair
      ? `rgba(52, 211, 153, ${(alpha * 0.9).toFixed(2)})`
      : `rgba(248, 113, 113, ${(alpha * 0.95).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(4, -60, 68, -Math.PI * 0.65, Math.PI * 0.45);
    ctx.stroke();

    const sGrad = ctx.createRadialGradient(4, -60, 42, 4, -60, 72);
    sGrad.addColorStop(0, 'rgba(0,0,0,0)');
    sGrad.addColorStop(
      1,
      isRepair
        ? `rgba(52, 211, 153, ${(alpha * 0.28).toFixed(2)})`
        : `rgba(248, 113, 113, ${(alpha * 0.34).toFixed(2)})`
    );
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(4, -60, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ENEMY 1: CYBER TILT-ROTOR DRONE
// ---------------------------------------------------------------------------
function drawCyberDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: MechEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (isLocked) drawTargetReticle(ctx, 36, elapsed, '#fbbf24');

  const pitch = Math.sin(elapsed * 4 + e.hoverPhase) * 0.08 - 0.1;
  ctx.rotate(pitch);

  // Subtle downward cyan optic scanner cone
  const coneGrad = ctx.createLinearGradient(-12, 8, -44, 48);
  coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
  coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(-52, 34);
  ctx.lineTo(-26, 48);
  ctx.closePath();
  ctx.fill();

  // Rotor struts
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-24, -14);
  ctx.lineTo(0, -2);
  ctx.lineTo(24, -14);
  ctx.stroke();

  // Twin high-speed holographic rotor discs
  const spinW = 20 + Math.sin(elapsed * 42) * 3;
  [-24, 24].forEach((rx) => {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(rx, -16, spinW, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Angular Stealth Chassis
  ctx.fillStyle = e.hitFlash > 0.15 ? '#ffffff' : '#1e293b';
  ctx.strokeStyle = isLocked ? '#fbbf24' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(18, -9);
  ctx.lineTo(24, 3);
  ctx.lineTo(12, 13);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Sensor Eye facing left toward Mech
  ctx.fillStyle = e.errorPulse > 0.1 ? '#f43f5e' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(-11, 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-12.5, 1, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ENEMY 2: ROLLING ELECTRO-SPIKE MINE
// ---------------------------------------------------------------------------
function drawElectroMine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: MechEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (isLocked) drawTargetReticle(ctx, 36, elapsed, '#fbbf24');

  ctx.rotate(e.rollAngle);

  // 8 Metallic Impact Spikes
  ctx.fillStyle = e.hitFlash > 0.15 ? '#ffffff' : '#ef4444';
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-4.5, -16);
    ctx.lineTo(0, -29);
    ctx.lineTo(4.5, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Armored Sphere Body
  const bodyGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 19);
  if (e.hitFlash > 0.15) {
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(1, '#fca5a5');
  } else {
    bodyGrad.addColorStop(0, '#64748b');
    bodyGrad.addColorStop(0.6, '#334155');
    bodyGrad.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = isLocked ? '#fbbf24' : '#94a3b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pulsing Core
  const pulse = 7 + Math.sin(elapsed * 9 + e.hoverPhase) * 1.8;
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, 0, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fee2e2';
  ctx.beginPath();
  ctx.arc(0, 0, pulse * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ENEMY 3: PRESSURIZED BIO-PLASMA HAZARD BARREL
// ---------------------------------------------------------------------------
function drawHazardBarrel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: MechEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (isLocked) drawTargetReticle(ctx, 36, elapsed, '#fbbf24');

  const wobble = Math.sin(elapsed * 7 + e.hoverPhase) * 0.07;
  ctx.rotate(wobble);

  // Pressurized Canister Cylinder
  const cylGrad = ctx.createLinearGradient(-18, 0, 18, 0);
  if (e.hitFlash > 0.15) {
    cylGrad.addColorStop(0, '#ffffff');
    cylGrad.addColorStop(1, '#d9f99d');
  } else {
    cylGrad.addColorStop(0, '#365314');
    cylGrad.addColorStop(0.45, '#84cc16');
    cylGrad.addColorStop(0.75, '#bef264');
    cylGrad.addColorStop(1, '#3f6212');
  }
  ctx.fillStyle = cylGrad;
  ctx.strokeStyle = isLocked ? '#fbbf24' : '#d9f99d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-17, -26, 34, 48, 5);
  ctx.fill();
  ctx.stroke();

  // Heavy Titanium Containment Ribs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-19, -17, 38, 6);
  ctx.fillRect(-19, 7, 38, 6);

  // Glowing Hazard Core Window
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(10, 4);
  ctx.lineTo(-10, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ecfccb';
  ctx.beginPath();
  ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ENEMY 4: HEAVY ARMORED SPIDER-WALKER MINI-BOSS (3 HP Multi-Word Threat)
// ---------------------------------------------------------------------------
function drawHeavyWalker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: MechEnemy,
  isLocked: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (isLocked) drawTargetReticle(ctx, 56, elapsed, '#fbbf24');

  // 4 Articulated Mechanical Spider Legs
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? -1 : 1;
    const legIdx = i % 2;
    const step = Math.sin(elapsed * 7 + i * 1.6) * 8;
    const hipX = side * (16 + legIdx * 10);
    const kneeX = side * (34 + legIdx * 10);
    const kneeY = -12 + step * 0.4;
    const footX = side * (42 + legIdx * 8) + step * 0.5;
    const footY = 24;

    ctx.strokeStyle = legIdx === 0 ? '#64748b' : '#475569';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 0);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy Armored Walker Turret Hull
  const hullGrad = ctx.createLinearGradient(-34, -26, 34, 16);
  if (e.hitFlash > 0.15) {
    hullGrad.addColorStop(0, '#ffffff');
    hullGrad.addColorStop(1, '#fecaca');
  } else {
    hullGrad.addColorStop(0, '#94a3b8');
    hullGrad.addColorStop(0.4, '#4c1d95');
    hullGrad.addColorStop(1, '#881337');
  }
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = isLocked ? '#fbbf24' : '#f43f5e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-36, 4);
  ctx.lineTo(-26, -24);
  ctx.lineTo(24, -26);
  ctx.lineTo(36, 0);
  ctx.lineTo(24, 14);
  ctx.lineTo(-24, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Crimson Cyclops Cannon Eye
  const eyePulse = 8 + Math.sin(elapsed * 10) * 1.5;
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(-18, -4, eyePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-20, -5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// CRISP TARGET-LOCK RETICLE
// ---------------------------------------------------------------------------
function drawTargetReticle(
  ctx: CanvasRenderingContext2D,
  radius: number,
  elapsed: number,
  color: string
) {
  ctx.save();
  ctx.rotate(elapsed * 2.1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const start = (i * Math.PI) / 2 + 0.25;
    const end = ((i + 1) * Math.PI) / 2 - 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();
  }
  ctx.restore();
}
