// High-DPI 60FPS Deep-Space Expedition Canvas 2D Renderer
// Rich indigo/violet/cyan deep-space nebula, ringed exoplanet backdrop, multi-layer parallax stars,
// banking metallic starfighter with weapon-adaptive hardpoints & holographic bow,
// detailed alien raiders, faceted cratered asteroids, Dreadnought & Final Bosses,
// multi-pass plasma lasers, forked chain lightning, homing missiles, celestial arrows,
// thermonuclear shockwaves, particle bursts, and crisp targeting word tags.

export type SpaceWeaponType = 'machine' | 'laser' | 'electric' | 'rocket' | 'minigun' | 'bow';

export interface SpaceEnemy {
  id: number;
  type: 'ship' | 'asteroid' | 'boss';
  x: number; // 0-100%
  y: number; // 0-100%
  hp: number;
  maxHp: number;
  speed: number;
  isFinalBoss?: boolean;
  targetX?: number;
  targetY?: number;
  hitFlash?: number; // 0..1
  rotation?: number;
  rotSpeed?: number;
  seed?: number;
  wobblePhase?: number;
}

export interface SpaceProjectile {
  id: number;
  type: 'bullet' | 'rocket' | 'arrow';
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  isHoming: boolean;
  damage: number;
  blastRadius: number;
  scale: number;
  color?: string;
  rotation?: number;
  pierceLeft?: number;
  ignoredIds?: number[];
  hitCooldowns?: Record<number, number>;
  isUltimate?: boolean;
  trail?: Array<{ x: number; y: number }>;
}

export interface SpaceBossProjectile {
  id: number;
  type: 'orb' | 'missile' | 'bomb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  curve?: number;
  isFinal?: boolean;
  age?: number;
}

export interface SpaceVisualLaser {
  id: number;
  x: number; // 0..100
  width: number; // percentage width
  opacity: number;
  color: string;
}

export interface SpaceVisualLightning {
  id: number;
  points: Array<{ x: number; y: number }>; // normalized 0..100 coords
  opacity: number;
  color: string;
  width: number;
}

export interface SpaceLootItem {
  id: number;
  word: string;
  type: 'upgrade' | 'health' | 'missile';
  x: number; // 0..100
  y: number; // 0..100
  typedIndex: number;
  phase?: number;
}

export interface SpaceParticle {
  x: number; // px
  y: number; // px
  vx: number; // px/sec
  vy: number; // px/sec
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'smoke' | 'shard' | 'glow';
  rotation?: number;
  rotSpeed?: number;
  drag?: number;
}

export interface SpaceShockwave {
  x: number; // px
  y: number; // px
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface SpaceFloatingText {
  x: number; // px
  y: number; // px
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SpaceNukeState {
  active: boolean;
  phase: 'flight' | 'explosion';
  x: number; // 0..100
  y: number; // 0..100
  shockwaveRadius: number; // 0..150
  flashOpacity: number; // 0..1
}

export interface SpaceStar {
  x: number; // 0..1
  y: number; // 0..1
  layer: 0 | 1 | 2 | 3;
  size: number;
  alpha: number;
  twinklePhase: number;
  color: string;
}

export interface SpaceNebulaCloud {
  x: number; // 0..1
  y: number; // 0..1
  radius: number; // relative to min(w,h)
  color: string;
  speedY: number;
  driftPhase: number;
}

export interface SpaceRenderScene {
  width: number;
  height: number;
  elapsed: number; // seconds
  playerX: number; // 0..100
  playerY: number; // 0..100 (90)
  playerBank: number; // -1..1
  playerRecoil: number; // 0..1
  weapon: SpaceWeaponType;
  weaponLevel: number;
  isPlayerDead: boolean;
  isPlayerInvincible: boolean;
  activeTargetItemId: number | null;
  enemies: SpaceEnemy[];
  projectiles: SpaceProjectile[];
  bossProjectiles: SpaceBossProjectile[];
  items: SpaceLootItem[];
  lasers: SpaceVisualLaser[];
  lightnings: SpaceVisualLightning[];
  particles: SpaceParticle[];
  shockwaves: SpaceShockwave[];
  floatingTexts: SpaceFloatingText[];
  nuke: SpaceNukeState;
  stars: SpaceStar[];
  nebulae: SpaceNebulaCloud[];
  screenShake: number;
  warpBoost: number; // 0..1 wave transition surge
  isMenuBackdrop?: boolean;
}

export function createSpaceStars(count = 160): SpaceStar[] {
  const palette = ['#ffffff', '#e0f2fe', '#c7d2fe', '#e9d5ff', '#bae6fd', '#fde68a'];
  const stars: SpaceStar[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const layer: 0 | 1 | 2 | 3 = r < 0.42 ? 0 : r < 0.72 ? 1 : r < 0.9 ? 2 : 3;
    stars.push({
      x: Math.random(),
      y: Math.random(),
      layer,
      size:
        layer === 0
          ? 0.8 + Math.random() * 0.7
          : layer === 1
          ? 1.2 + Math.random() * 0.9
          : layer === 2
          ? 1.7 + Math.random() * 1.1
          : 2.0 + Math.random() * 1.2,
      alpha: layer === 0 ? 0.35 + Math.random() * 0.35 : layer === 1 ? 0.55 + Math.random() * 0.3 : 0.75 + Math.random() * 0.25,
      twinklePhase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  }
  return stars;
}

export function createSpaceNebulae(): SpaceNebulaCloud[] {
  return [
    { x: 0.22, y: 0.22, radius: 0.52, color: 'rgba(79, 70, 229, 0.19)', speedY: 0.008, driftPhase: 0.2 },
    { x: 0.78, y: 0.36, radius: 0.48, color: 'rgba(124, 58, 237, 0.16)', speedY: 0.011, driftPhase: 1.7 },
    { x: 0.5, y: 0.72, radius: 0.56, color: 'rgba(14, 116, 144, 0.15)', speedY: 0.009, driftPhase: 3.1 },
    { x: 0.14, y: 0.82, radius: 0.42, color: 'rgba(109, 40, 217, 0.14)', speedY: 0.013, driftPhase: 4.4 },
    { x: 0.86, y: 0.12, radius: 0.44, color: 'rgba(34, 211, 238, 0.12)', speedY: 0.01, driftPhase: 5.5 },
  ];
}

export function updateSpaceBackdrop(stars: SpaceStar[], nebulae: SpaceNebulaCloud[], dt: number, warpBoost: number) {
  const speedMult = 1 + warpBoost * 3.8;
  const layerSpeeds = [0.018, 0.045, 0.095, 0.18];
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    s.y += layerSpeeds[s.layer] * speedMult * dt;
    if (s.y > 1.03) {
      s.y = -0.03;
      s.x = Math.random();
    }
  }
  for (let i = 0; i < nebulae.length; i++) {
    const n = nebulae[i];
    n.y += n.speedY * (1 + warpBoost * 1.5) * dt;
    if (n.y > 1.35) {
      n.y = -0.35;
      n.x = 0.15 + Math.random() * 0.7;
    }
  }
}

// Deterministic pseudo-random helper for asteroid facets
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function getWeaponAccent(weapon: SpaceWeaponType, level: number, elapsed: number): string {
  if (level >= 70) {
    const hue = (elapsed * 180) % 360;
    return `hsl(${hue}, 95%, 62%)`;
  }
  if (level >= 60) return '#e2e8f0';
  if (level >= 50) return '#d97706';
  if (level >= 40) return '#ef4444';
  switch (weapon) {
    case 'machine':
      return '#22d3ee';
    case 'minigun':
      return '#facc15';
    case 'laser':
      return '#f43f5e';
    case 'electric':
      return '#c084fc';
    case 'rocket':
      return '#fb923c';
    case 'bow':
      return '#34d399';
  }
}

function drawRingedExoplanet(ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number) {
  const px = width * 0.82;
  const py = height * 0.21 + Math.sin(elapsed * 0.15) * 8;
  const r = Math.max(46, Math.min(82, Math.min(width, height) * 0.088));

  ctx.save();
  ctx.translate(px, py);

  // Outer atmospheric halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.82, 0, 0, r * 1.9);
  halo.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
  halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
  halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Back half of planetary rings
  ctx.save();
  ctx.rotate(-0.34);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.15, r * 0.44, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.22)';
  ctx.lineWidth = Math.max(6, r * 0.14);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.78, r * 0.35, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.stroke();
  ctx.restore();

  // Planet sphere body
  const bodyGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  bodyGrad.addColorStop(0, '#4338ca');
  bodyGrad.addColorStop(0.45, '#1e1b4b');
  bodyGrad.addColorStop(0.85, '#0b0f2a');
  bodyGrad.addColorStop(1, '#040614');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle gas bands clipped to planet
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(-0.34);
  ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
  ctx.fillRect(-r * 1.2, -r * 0.36, r * 2.4, r * 0.16);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
  ctx.fillRect(-r * 1.2, r * 0.08, r * 2.4, r * 0.2);
  ctx.restore();

  // Crescent sunlit rim
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.8, Math.PI * 0.92, Math.PI * 1.68);
  ctx.stroke();

  // Front half of planetary rings
  ctx.save();
  ctx.rotate(-0.34);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.15, r * 0.44, 0, 0, Math.PI);
  ctx.strokeStyle = 'rgba(199, 210, 254, 0.32)';
  ctx.lineWidth = Math.max(6, r * 0.14);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.78, r * 0.35, 0, 0, Math.PI);
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.24)';
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawPlayerShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bank: number,
  recoil: number,
  weapon: SpaceWeaponType,
  weaponLevel: number,
  isInvincible: boolean,
  elapsed: number
) {
  const accent = getWeaponAccent(weapon, weaponLevel, elapsed);
  const bobY = Math.sin(elapsed * 4.5) * 2.2 + recoil * 5.5;
  const scaleX = 1 - Math.abs(bank) * 0.14;
  const tilt = bank * 0.2;

  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.rotate(tilt);

  // Subtle cyan under-engine glow aura
  const engineAura = ctx.createRadialGradient(0, 28, 4, 0, 28, 46);
  engineAura.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
  engineAura.addColorStop(0.55, 'rgba(99, 102, 241, 0.14)');
  engineAura.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = engineAura;
  ctx.beginPath();
  ctx.arc(0, 28, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(scaleX, 1);

  // Twin plasma thruster exhaust cones
  const flicker = 0.85 + Math.sin(elapsed * 48) * 0.18 + Math.random() * 0.12;
  [-11, 11].forEach((nx) => {
    const flameLen = (22 + Math.abs(bank) * 6) * flicker;
    const outerGrad = ctx.createLinearGradient(nx, 20, nx, 20 + flameLen);
    outerGrad.addColorStop(0, '#ffffff');
    outerGrad.addColorStop(0.3, '#38bdf8');
    outerGrad.addColorStop(0.75, '#6366f1');
    outerGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(nx - 5.5, 20);
    ctx.lineTo(nx + 5.5, 20);
    ctx.lineTo(nx, 20 + flameLen);
    ctx.closePath();
    ctx.fill();
  });

  // Weapon-specific wing hardpoints
  if (weapon === 'rocket') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.4;
    [-25, 25].forEach((px) => {
      ctx.beginPath();
      ctx.roundRect(px - 4.5, -2, 9, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(px, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
    });
  } else if (weapon === 'minigun') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    [-20, 20].forEach((px) => {
      ctx.fillRect(px - 3, -18, 6, 22);
      ctx.strokeRect(px - 3, -18, 6, 22);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 2, -20, 4, 3);
      ctx.fillStyle = '#475569';
    });
  } else if (weapon === 'electric') {
    [-23, 23].forEach((px) => {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, 2, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(px, 2, 2.5 + Math.sin(elapsed * 30) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Swept Outer Wings (metallic indigo/slate)
  const wingGrad = ctx.createLinearGradient(-38, 0, 38, 22);
  wingGrad.addColorStop(0, '#1e3a8a');
  wingGrad.addColorStop(0.5, '#0f172a');
  wingGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(38, 16);
  ctx.lineTo(33, 26);
  ctx.lineTo(15, 19);
  ctx.lineTo(10, 24);
  ctx.lineTo(-10, 24);
  ctx.lineTo(-15, 19);
  ctx.lineTo(-33, 26);
  ctx.lineTo(-38, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner armor wing plates
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(22, 12);
  ctx.lineTo(12, 20);
  ctx.lineTo(-12, 20);
  ctx.lineTo(-22, 12);
  ctx.closePath();
  ctx.fill();

  // Central fuselage needle
  const hullGrad = ctx.createLinearGradient(-12, -34, 12, 22);
  hullGrad.addColorStop(0, '#e2e8f0');
  hullGrad.addColorStop(0.35, '#94a3b8');
  hullGrad.addColorStop(0.75, '#334155');
  hullGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -37);
  ctx.lineTo(12, -6);
  ctx.lineTo(14, 19);
  ctx.lineTo(7, 23);
  ctx.lineTo(-7, 23);
  ctx.lineTo(-14, 19);
  ctx.lineTo(-12, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Weapon accent trim stripes along wings
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.lineTo(-29, 17);
  ctx.moveTo(14, 2);
  ctx.lineTo(29, 17);
  ctx.stroke();

  // Cockpit canopy glass (luminous cyan-emerald gradient)
  const canopyGrad = ctx.createLinearGradient(0, -18, 0, 6);
  canopyGrad.addColorStop(0, '#cffafe');
  canopyGrad.addColorStop(0.45, '#06b6d4');
  canopyGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -6, 5.2, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Specular highlight on canopy
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-1.8, -10.5, 1.5, 4.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Central reactor core glow dot
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 13, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Wingtip strobe lights
  const strobe = 0.55 + Math.sin(elapsed * 8) * 0.45;
  ctx.fillStyle = `rgba(244, 114, 182, ${strobe})`;
  ctx.beginPath();
  ctx.arc(-35, 19, 2.6, 0, Math.PI * 2);
  ctx.arc(35, 19, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Holographic Energy Bow projection when Bow weapon is active
  if (weapon === 'bow') {
    ctx.save();
    ctx.translate(0, -26);
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-34, 12);
    ctx.quadraticCurveTo(0, -26, 34, 12);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-34, 12);
    ctx.quadraticCurveTo(0, -24, 34, 12);
    ctx.stroke();

    // Glowing bowstring
    ctx.strokeStyle = 'rgba(236, 253, 245, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-34, 12);
    ctx.lineTo(0, 14 + recoil * 8);
    ctx.lineTo(34, 12);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // undo bank scale

  // Invincibility rotating energy shield dome
  if (isInvincible) {
    const pulse = 0.5 + Math.sin(elapsed * 16) * 0.28;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse + 0.2})`;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.16})`;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(elapsed * 2.4);
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 53, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawAlienRaider(ctx: CanvasRenderingContext2D, x: number, y: number, enemy: SpaceEnemy, elapsed: number) {
  const wobble = Math.sin(elapsed * 3.5 + (enemy.wobblePhase || 0)) * 0.08;
  const flash = enemy.hitFlash || 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wobble);

  // Rear thruster trail (upward since enemy flies down)
  const flame = 12 + Math.sin(elapsed * 36 + enemy.id) * 4;
  const tGrad = ctx.createLinearGradient(0, -16, 0, -16 - flame);
  tGrad.addColorStop(0, '#f472b6');
  tGrad.addColorStop(0.5, '#e11d48');
  tGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = tGrad;
  ctx.beginPath();
  ctx.moveTo(-5, -16);
  ctx.lineTo(5, -16);
  ctx.lineTo(0, -16 - flame);
  ctx.closePath();
  ctx.fill();

  // Outer wing fangs
  const hullGrad = ctx.createLinearGradient(0, -20, 0, 24);
  hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : '#881337');
  hullGrad.addColorStop(0.55, flash > 0.2 ? '#fecdd3' : '#be185d');
  hullGrad.addColorStop(1, flash > 0.2 ? '#ffffff' : '#4c0519');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = flash > 0.2 ? '#ffffff' : '#fb7185';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(10, 6);
  ctx.lineTo(25, -4);
  ctx.lineTo(20, -18);
  ctx.lineTo(9, -11);
  ctx.lineTo(0, -20);
  ctx.lineTo(-9, -11);
  ctx.lineTo(-20, -18);
  ctx.lineTo(-25, -4);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark inner carapace
  ctx.fillStyle = '#3b0764';
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(9, -5);
  ctx.lineTo(0, -13);
  ctx.lineTo(-9, -5);
  ctx.closePath();
  ctx.fill();

  // Glowing alien cockpit eye
  ctx.fillStyle = '#fda4af';
  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.ellipse(0, 1, 4.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();

  // Compact HP bar only when damaged
  if (enemy.hp < enemy.maxHp) {
    drawMiniHpBar(ctx, x, y - 28, 38, Math.max(0, enemy.hp / enemy.maxHp), '#f43f5e');
  }
}

function drawSculptedAsteroid(ctx: CanvasRenderingContext2D, x: number, y: number, enemy: SpaceEnemy) {
  const seed = enemy.seed || enemy.id;
  const flash = enemy.hitFlash || 0;
  const baseR = 23 + seededRandom(seed + 9) * 8;
  const vertices = 9;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(enemy.rotation || 0);

  // Build jagged rock silhouette
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < vertices; i++) {
    const a = (i / vertices) * Math.PI * 2;
    const rad = baseR * (0.76 + seededRandom(seed + i * 3.7) * 0.36);
    pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
  }

  // Rock body directional gradient (lit top-left, shadowed bottom-right)
  const rockGrad = ctx.createRadialGradient(-baseR * 0.35, -baseR * 0.35, 3, 0, 0, baseR * 1.15);
  if (flash > 0.25) {
    rockGrad.addColorStop(0, '#ffffff');
    rockGrad.addColorStop(0.6, '#fed7aa');
    rockGrad.addColorStop(1, '#9a3412');
  } else {
    rockGrad.addColorStop(0, '#94a3b8');
    rockGrad.addColorStop(0.45, '#475569');
    rockGrad.addColorStop(0.85, '#1e293b');
    rockGrad.addColorStop(1, '#0f172a');
  }

  ctx.fillStyle = rockGrad;
  ctx.strokeStyle = flash > 0.25 ? '#ffffff' : '#64748b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Facet ridge lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pts[0].x * 0.65, pts[0].y * 0.65);
  ctx.lineTo(pts[3].x * 0.4, pts[3].y * 0.4);
  ctx.lineTo(pts[6].x * 0.6, pts[6].y * 0.6);
  ctx.stroke();

  // Craters
  const c1x = (seededRandom(seed + 11) - 0.5) * baseR * 0.7;
  const c1y = (seededRandom(seed + 12) - 0.5) * baseR * 0.7;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.beginPath();
  ctx.arc(c1x, c1y, baseR * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const c2x = -c1x * 0.75;
  const c2y = -c1y * 0.6 + 4;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.beginPath();
  ctx.arc(c2x, c2y, baseR * 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Glowing mineral vein glint
  const veinColor = seededRandom(seed + 19) > 0.5 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(251, 191, 36, 0.6)';
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-baseR * 0.28, baseR * 0.12);
  ctx.lineTo(baseR * 0.08, -baseR * 0.06);
  ctx.lineTo(baseR * 0.24, baseR * 0.15);
  ctx.stroke();

  ctx.restore();

  if (enemy.hp < enemy.maxHp) {
    drawMiniHpBar(ctx, x, y - baseR - 10, 42, Math.max(0, enemy.hp / enemy.maxHp), '#f59e0b');
  }
}

function drawBossShip(ctx: CanvasRenderingContext2D, x: number, y: number, enemy: SpaceEnemy, elapsed: number) {
  const isFinal = !!enemy.isFinalBoss;
  const flash = enemy.hitFlash || 0;
  const scale = isFinal ? 1.28 : 1.0;
  const pulse = 0.75 + Math.sin(elapsed * 6) * 0.25;

  const primary = isFinal ? '#ef4444' : '#a855f7';
  const secondary = isFinal ? '#f59e0b' : '#ec4899';
  const darkHull = isFinal ? '#450a0a' : '#2e1065';
  const midHull = isFinal ? '#991b1b' : '#581c87';
  const rim = isFinal ? '#fecaca' : '#e9d5ff';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ambient dreadnought aura
  const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 118);
  aura.addColorStop(0, isFinal ? 'rgba(239, 68, 68, 0.28)' : 'rgba(168, 85, 247, 0.26)');
  aura.addColorStop(0.6, isFinal ? 'rgba(153, 27, 27, 0.08)' : 'rgba(88, 28, 135, 0.08)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();

  // Final Boss rotating runic energy ring
  if (isFinal) {
    ctx.save();
    ctx.rotate(elapsed * 0.8);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, -4, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Rear heavy ion thrusters
  [-48, -24, 24, 48].forEach((tx) => {
    const fl = 18 + Math.sin(elapsed * 32 + tx) * 5;
    const grad = ctx.createLinearGradient(tx, -46, tx, -46 - fl);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, secondary);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tx - 6, -44);
    ctx.lineTo(tx + 6, -44);
    ctx.lineTo(tx, -44 - fl);
    ctx.closePath();
    ctx.fill();
  });

  // Outer Armored Wing Blades
  const hullGrad = ctx.createLinearGradient(0, -56, 0, 74);
  hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : darkHull);
  hullGrad.addColorStop(0.45, flash > 0.2 ? '#fecaca' : midHull);
  hullGrad.addColorStop(1, flash > 0.2 ? '#ffffff' : '#0f172a');

  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = flash > 0.2 ? '#ffffff' : rim;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.lineTo(28, 42);
  ctx.lineTo(52, 50);
  ctx.lineTo(88, -12);
  ctx.lineTo(76, -48);
  ctx.lineTo(44, -36);
  ctx.lineTo(28, -56);
  ctx.lineTo(-28, -56);
  ctx.lineTo(-44, -36);
  ctx.lineTo(-76, -48);
  ctx.lineTo(-88, -12);
  ctx.lineTo(-52, 50);
  ctx.lineTo(-28, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Secondary armor plating seams
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(48, -6);
  ctx.lineTo(36, -34);
  ctx.lineTo(-36, -34);
  ctx.lineTo(-48, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Twin Forward Heavy Cannon Pods
  [-38, 38].forEach((cx) => {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 7, 26, 14, 34, 4);
    ctx.fill();
    ctx.stroke();

    // Glowing muzzle energy tip
    ctx.fillStyle = secondary;
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 10 * pulse;
    ctx.beginPath();
    ctx.arc(cx, 60, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Central Swirling Reactor Core
  ctx.save();
  ctx.translate(0, -2);
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, isFinal ? 24 : 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spinning reactor arcs
  ctx.rotate(-elapsed * 2.5);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, isFinal ? 16 : 12, a, a + 1.1);
    ctx.stroke();
  }

  // Hot glowing heart
  const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, isFinal ? 14 : 10);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.5, secondary);
  coreGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, (isFinal ? 14 : 10) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawMiniHpBar(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, ratio: number, color: string) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2 + 0.5, y + 0.5, Math.max(0, (w - 1) * ratio), 3.5, 1.5);
  ctx.fill();
  ctx.restore();
}

function drawProjectiles(ctx: CanvasRenderingContext2D, width: number, height: number, projectiles: SpaceProjectile[], elapsed: number) {
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    const px = (p.x / 100) * width;
    const py = (p.y / 100) * height;
    const isVoid = p.color === '#000000';
    const baseColor = p.color || (p.type === 'rocket' ? '#fb923c' : p.type === 'arrow' ? '#fbbf24' : '#38bdf8');
    const glowColor = isVoid ? '#e2e8f0' : baseColor;

    // Motion ribbon trail
    if (p.trail && p.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let t = 1; t < p.trail.length; t++) {
        const a = p.trail[t - 1];
        const b = p.trail[t];
        const frac = t / p.trail.length;
        ctx.strokeStyle = isVoid ? `rgba(192, 132, 252, ${frac * 0.55})` : glowColor;
        ctx.globalAlpha = frac * (p.type === 'arrow' ? 0.55 : 0.35);
        ctx.lineWidth = Math.max(1.5, (p.type === 'rocket' ? 4.5 : 3) * p.scale * frac);
        ctx.beginPath();
        ctx.moveTo((a.x / 100) * width, (a.y / 100) * height);
        ctx.lineTo((b.x / 100) * width, (b.y / 100) * height);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);

    if (p.type === 'bullet') {
      const angle = Math.atan2(p.vy, p.vx) + Math.PI / 2;
      ctx.rotate(angle);
      const bw = Math.max(3.5, 5.5 * p.scale);
      const bh = Math.max(14, 22 * p.scale);

      ctx.shadowColor = glowColor;
      ctx.shadowBlur = isVoid ? 14 : 10;

      // Outer plasma capsule
      ctx.fillStyle = isVoid ? '#09090b' : baseColor;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bw / 2);
      ctx.fill();

      if (isVoid) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        // White-hot inner core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(-bw * 0.24, -bh * 0.36, bw * 0.48, bh * 0.72, bw * 0.24);
        ctx.fill();
      }
    } else if (p.type === 'rocket') {
      const angle = Math.atan2(p.vy, p.vx) + Math.PI / 2;
      ctx.rotate(angle);
      const s = Math.min(2.4, Math.max(0.85, p.scale * 0.72));
      ctx.scale(s, s);

      // Flame tail
      const fl = 14 + Math.sin(elapsed * 55 + p.id) * 4;
      const fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.5, '#f97316');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(4, 12);
      ctx.lineTo(0, 12 + fl);
      ctx.closePath();
      ctx.fill();

      // Stabilizer fins
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-9, 14);
      ctx.lineTo(-3, 12);
      ctx.moveTo(4, 6);
      ctx.lineTo(9, 14);
      ctx.lineTo(3, 12);
      ctx.fill();

      // Metallic fuselage
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-4.5, -10, 9, 22, 2);
      ctx.fill();
      ctx.stroke();

      // Glowing Warhead
      ctx.fillStyle = isVoid ? '#09090b' : baseColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-4.5, -10);
      ctx.lineTo(0, -21);
      ctx.lineTo(4.5, -10);
      ctx.closePath();
      ctx.fill();
      if (isVoid) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else if (p.type === 'arrow') {
      const angle = p.rotation !== undefined ? p.rotation : Math.atan2(p.vy, p.vx);
      ctx.rotate(angle);
      const s = Math.min(2.6, Math.max(0.75, p.scale * 1.15));
      ctx.scale(s, s);

      const arrowGlow = p.isUltimate ? '#c084fc' : glowColor;
      ctx.shadowColor = arrowGlow;
      ctx.shadowBlur = p.isUltimate ? 18 : 12;

      // Energy fletching
      ctx.fillStyle = p.isUltimate ? '#a855f7' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-24, -6);
      ctx.lineTo(-14, -2);
      ctx.lineTo(-14, 2);
      ctx.lineTo(-24, 6);
      ctx.closePath();
      ctx.fill();

      // Shaft
      ctx.strokeStyle = isVoid ? '#09090b' : baseColor;
      ctx.lineWidth = p.isUltimate ? 3.4 : 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();

      // Inner luminous filament
      ctx.strokeStyle = p.isUltimate ? '#f5d0fe' : '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      // Barbed Celestial Arrowhead
      ctx.fillStyle = isVoid ? '#09090b' : baseColor;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(9, -6.5);
      ctx.lineTo(13, 0);
      ctx.lineTo(9, 6.5);
      ctx.closePath();
      ctx.fill();
      if (isVoid || p.isUltimate) {
        ctx.strokeStyle = p.isUltimate ? '#f0abfc' : '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

function drawBossProjectiles(ctx: CanvasRenderingContext2D, width: number, height: number, list: SpaceBossProjectile[], elapsed: number) {
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const px = (b.x / 100) * width;
    const py = (b.y / 100) * height;

    ctx.save();
    ctx.translate(px, py);

    if (b.type === 'orb') {
      const r = b.isFinal ? 13 : 9.5;
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.5);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, b.isFinal ? '#f97316' : '#f43f5e');
      grad.addColorStop(0.7, b.isFinal ? 'rgba(239, 68, 68, 0.7)' : 'rgba(225, 29, 72, 0.65)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.type === 'missile') {
      const angle = Math.atan2(b.vy, b.vx);
      ctx.rotate(angle);
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-8, -5.5);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-8, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fdf4ff';
      ctx.beginPath();
      ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Proximity Bomb Mine
      const r = b.isFinal ? 16 : 12.5;
      const pulse = 0.6 + Math.sin(elapsed * 16 + b.id) * 0.4;
      ctx.rotate(elapsed * 2.2);

      // Spikes
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
        ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5));
        ctx.stroke();
      }

      // Armored shell
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blinking core
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawLasers(ctx: CanvasRenderingContext2D, width: number, height: number, playerY: number, lasers: SpaceVisualLaser[]) {
  const beamBottom = (playerY / 100) * height - 28;
  for (let i = 0; i < lasers.length; i++) {
    const l = lasers[i];
    const lx = (l.x / 100) * width;
    const isVoid = l.color === '#000000';
    const pxW = Math.max(4, (l.width / 100) * width);

    ctx.save();
    ctx.globalAlpha = Math.max(0, l.opacity);

    // Wide outer additive plasma halo
    ctx.globalCompositeOperation = 'lighter';
    const haloW = pxW * 2.8;
    const outerGrad = ctx.createLinearGradient(lx - haloW / 2, 0, lx + haloW / 2, 0);
    const haloColor = isVoid ? '#a855f7' : l.color;
    outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
    outerGrad.addColorStop(0.3, haloColor);
    outerGrad.addColorStop(0.5, '#ffffff');
    outerGrad.addColorStop(0.7, haloColor);
    outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(lx - haloW / 2, 0, haloW, beamBottom);

    // Core beam
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = isVoid ? '#09090b' : '#ffffff';
    ctx.fillRect(lx - pxW * 0.28, 0, pxW * 0.56, beamBottom);

    // Muzzle flash ring at ship nose
    const muzzleGrad = ctx.createRadialGradient(lx, beamBottom, 2, lx, beamBottom, pxW * 2.1);
    muzzleGrad.addColorStop(0, '#ffffff');
    muzzleGrad.addColorStop(0.45, haloColor);
    muzzleGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.arc(lx, beamBottom, pxW * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawLightnings(ctx: CanvasRenderingContext2D, width: number, height: number, lightnings: SpaceVisualLightning[]) {
  if (lightnings.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < lightnings.length; i++) {
    const l = lightnings[i];
    if (l.points.length < 2) continue;
    const isVoid = l.color === '#000000';
    const glowColor = isVoid ? '#e2e8f0' : l.color;
    const baseW = Math.min(12, Math.max(1.8, l.width * 1.15));

    const tracePath = () => {
      ctx.beginPath();
      l.points.forEach((pt, idx) => {
        const px = (pt.x / 100) * width;
        const py = (pt.y / 100) * height;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
    };

    // Pass 1: Outer bloom
    ctx.globalAlpha = l.opacity * 0.45;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = baseW * 3.2;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 16;
    tracePath();
    ctx.stroke();

    // Pass 2: Main bolt
    ctx.globalAlpha = l.opacity;
    ctx.strokeStyle = isVoid ? '#18181b' : l.color;
    ctx.lineWidth = baseW * 1.3;
    ctx.shadowBlur = 6;
    tracePath();
    ctx.stroke();

    // Pass 3: White hot filament
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, baseW * 0.45);
    ctx.shadowBlur = 0;
    tracePath();
    ctx.stroke();

    // Impact node flare at endpoint
    const end = l.points[l.points.length - 1];
    const ex = (end.x / 100) * width;
    const ey = (end.y / 100) * height;
    const nodeGrad = ctx.createRadialGradient(ex, ey, 1, ex, ey, 16);
    nodeGrad.addColorStop(0, '#ffffff');
    nodeGrad.addColorStop(0.5, glowColor);
    nodeGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nodeGrad;
    ctx.beginPath();
    ctx.arc(ex, ey, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLootItems(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  items: SpaceLootItem[],
  activeTargetItemId: number | null,
  elapsed: number
) {
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const ix = (item.x / 100) * width;
    const iy = (item.y / 100) * height;
    const isTarget = activeTargetItemId === item.id;
    const bob = Math.sin(elapsed * 5 + (item.phase || i)) * 3.5;

    const palette =
      item.type === 'upgrade'
        ? { main: '#facc15', glow: 'rgba(250, 204, 21, 0.45)', bg: 'rgba(113, 63, 18, 0.72)' }
        : item.type === 'health'
        ? { main: '#34d399', glow: 'rgba(52, 211, 153, 0.45)', bg: 'rgba(6, 78, 59, 0.72)' }
        : { main: '#fb7185', glow: 'rgba(251, 113, 133, 0.45)', bg: 'rgba(136, 19, 55, 0.72)' };

    ctx.save();
    ctx.translate(ix, iy + bob);

    // Lock-on rotating targeting brackets when actively typing this item
    if (isTarget) {
      ctx.save();
      ctx.rotate(elapsed * 2.2);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer orb glow
    const orbGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    orbGlow.addColorStop(0, palette.glow);
    orbGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Crystalline orb housing
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = isTarget ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp vector icon inside orb (no blurry emojis)
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = palette.main;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (item.type === 'upgrade') {
      // Double upward chevron
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(0, -4);
      ctx.lineTo(6, 3);
      ctx.moveTo(-5, 9);
      ctx.lineTo(0, 3);
      ctx.lineTo(5, 9);
      ctx.strokeStyle = palette.main;
      ctx.stroke();
    } else if (item.type === 'health') {
      // Crisp medical plus
      ctx.fillStyle = palette.main;
      ctx.fillRect(-2.8, -8, 5.6, 16);
      ctx.fillRect(-8, -2.8, 16, 5.6);
    } else {
      // Mini warhead icon
      ctx.fillStyle = palette.main;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(5, 0);
      ctx.lineTo(3, 8);
      ctx.lineTo(-3, 8);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
    }

    // High-contrast typed word label below orb
    const typed = item.word.slice(0, item.typedIndex);
    const rest = item.word.slice(item.typedIndex);
    ctx.font = '700 13px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    const fullW = ctx.measureText(item.word).width;
    const typedW = ctx.measureText(typed).width;
    const boxW = fullW + 18;
    const boxH = 24;
    const boxY = 23;

    ctx.fillStyle = isTarget ? 'rgba(6, 78, 59, 0.92)' : 'rgba(6, 10, 26, 0.9)';
    ctx.strokeStyle = isTarget ? '#34d399' : palette.main;
    ctx.lineWidth = isTarget ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, boxY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const textStartX = -fullW / 2;
    const textY = boxY + boxH / 2 + 0.5;

    if (typed.length > 0) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText(typed, textStartX, textY);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(rest, textStartX + typedW, textY);

    ctx.restore();
  }
}

function drawNuke(ctx: CanvasRenderingContext2D, width: number, height: number, nuke: SpaceNukeState, elapsed: number) {
  if (!nuke.active) return;

  if (nuke.phase === 'flight') {
    const nx = (nuke.x / 100) * width;
    const ny = (nuke.y / 100) * height;

    ctx.save();
    ctx.translate(nx, ny);

    // Exhaust plume
    const fl = 42 + Math.sin(elapsed * 60) * 10;
    const plume = ctx.createLinearGradient(0, 34, 0, 34 + fl);
    plume.addColorStop(0, '#ffffff');
    plume.addColorStop(0.3, '#fde047');
    plume.addColorStop(0.7, '#f97316');
    plume.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(-12, 34);
    ctx.lineTo(12, 34);
    ctx.lineTo(0, 34 + fl);
    ctx.closePath();
    ctx.fill();

    // Heavy fins
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(-26, 36);
    ctx.lineTo(-8, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(12, 16);
    ctx.lineTo(26, 36);
    ctx.lineTo(8, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cylindrical warhead body
    const bodyGrad = ctx.createLinearGradient(-12, 0, 12, 0);
    bodyGrad.addColorStop(0, '#64748b');
    bodyGrad.addColorStop(0.4, '#f1f5f9');
    bodyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-12, -26, 24, 60, 4);
    ctx.fill();

    // Red Nose Cone
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(0, -52);
    ctx.lineTo(12, -26);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Radiation band
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-12, -8, 24, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -8, 8, 8);

    ctx.restore();
  } else {
    // Thermonuclear shockwave rings + flash
    const cx = width * 0.5;
    const cy = height * 0.5;
    const r = (nuke.shockwaveRadius / 100) * Math.max(width, height) * 0.72;
    const alpha = Math.max(0, Math.min(1, nuke.flashOpacity));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer plasma wave
    ctx.strokeStyle = `rgba(251, 146, 60, ${alpha * 0.85})`;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner white-cyan shock ring
    ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    // Core glow
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(10, r * 0.75));
    core.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.9})`);
    core.addColorStop(0.45, `rgba(253, 224, 71, ${alpha * 0.45})`);
    core.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(10, r * 0.75), 0, Math.PI * 2);
    ctx.fill();

    // Screen flash wash
    if (alpha > 0.02) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(255, 250, 240, ${alpha * 0.55})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }
}

export function renderSpaceExpeditionScene(ctx: CanvasRenderingContext2D, scene: SpaceRenderScene) {
  const { width, height, elapsed } = scene;
  if (width <= 0 || height <= 0) return;

  ctx.save();

  // Micro camera shake
  if (scene.screenShake > 0.15) {
    const sx = (Math.random() - 0.5) * scene.screenShake * 2;
    const sy = (Math.random() - 0.5) * scene.screenShake * 2;
    ctx.translate(sx, sy);
  }

  // 1. DEEP COSMIC GRADIENT BACKDROP (indigo/violet/midnight matching cover art)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#040616');
  bg.addColorStop(0.45, '#090e29');
  bg.addColorStop(0.82, '#0e1538');
  bg.addColorStop(1, '#060a1e');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // 2. VOLUMETRIC DRIFTING NEBULA CLOUDS
  const minDim = Math.min(width, height);
  for (let i = 0; i < scene.nebulae.length; i++) {
    const n = scene.nebulae[i];
    const nx = n.x * width + Math.sin(elapsed * 0.2 + n.driftPhase) * 24;
    const ny = n.y * height;
    const nr = n.radius * minDim;
    const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
    grad.addColorStop(0, n.color);
    grad.addColorStop(1, 'rgba(4, 6, 22, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. DISTANT RINGED EXOPLANET
  drawRingedExoplanet(ctx, width, height, elapsed);

  // 4. 4-LAYER PARALLAX STARFIELD + WARP STREAKS
  for (let i = 0; i < scene.stars.length; i++) {
    const s = scene.stars[i];
    const sx = s.x * width;
    const sy = s.y * height;
    const twinkle = 0.68 + Math.sin(elapsed * (2.2 + s.layer) + s.twinklePhase) * 0.32;
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = s.color;

    if (s.layer === 3 || scene.warpBoost > 0.1) {
      const streakLen = (s.layer === 3 ? 8 : 3) + scene.warpBoost * (18 + s.layer * 10);
      ctx.fillRect(sx - s.size * 0.4, sy - streakLen, s.size * 0.8, streakLen);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  if (scene.isMenuBackdrop) {
    // Showcase player fighter cruising gently in menu background
    drawPlayerShip(
      ctx,
      width * 0.5,
      height * 0.83,
      Math.sin(elapsed * 0.8) * 0.28,
      0,
      'machine',
      1,
      false,
      elapsed
    );
    ctx.restore();
    return;
  }

  // 5. SHOCKWAVES (UNDER ENTITIES)
  for (let i = 0; i < scene.shockwaves.length; i++) {
    const sw = scene.shockwaves[i];
    const progress = 1 - sw.life / sw.maxLife;
    const curR = sw.radius + (sw.maxRadius - sw.radius) * progress;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (sw.life / sw.maxLife) * 0.65);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - progress * 0.6));
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. LASER BEAMS & CHAIN LIGHTNING
  drawLasers(ctx, width, height, scene.playerY, scene.lasers);
  drawLightnings(ctx, width, height, scene.lightnings);

  // 7. PLAYER PROJECTILES
  drawProjectiles(ctx, width, height, scene.projectiles, elapsed);

  // 8. ENEMIES & BOSSES
  for (let i = 0; i < scene.enemies.length; i++) {
    const e = scene.enemies[i];
    const ex = (e.x / 100) * width;
    const ey = (e.y / 100) * height;
    if (e.type === 'boss') {
      drawBossShip(ctx, ex, ey, e, elapsed);
    } else if (e.type === 'asteroid') {
      drawSculptedAsteroid(ctx, ex, ey, e);
    } else {
      drawAlienRaider(ctx, ex, ey, e, elapsed);
    }
  }

  // 9. BOSS PROJECTILES
  drawBossProjectiles(ctx, width, height, scene.bossProjectiles, elapsed);

  // 10. PLAYER STARFIGHTER
  if (!scene.isPlayerDead) {
    const px = (scene.playerX / 100) * width;
    const py = (scene.playerY / 100) * height;
    drawPlayerShip(
      ctx,
      px,
      py,
      scene.playerBank,
      scene.playerRecoil,
      scene.weapon,
      scene.weaponLevel,
      scene.isPlayerInvincible,
      elapsed
    );
  }

  // 11. PARTICLES (SPARKS, SMOKE, DEBRIS SHARDS)
  for (let i = 0; i < scene.particles.length; i++) {
    const pt = scene.particles[i];
    const frac = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = pt.kind === 'smoke' ? frac * 0.35 : frac;
    if (pt.kind === 'glow' || pt.kind === 'spark') {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.fillStyle = pt.color;
    if (pt.kind === 'shard') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation || 0);
      const s = pt.size * (0.4 + frac * 0.6);
      ctx.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
    } else {
      const r = pt.kind === 'smoke' ? pt.size * (1.8 - frac * 0.8) : Math.max(0.8, pt.size * frac);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 12. LOOT ORBS & TYPING LABELS (DRAWN ABOVE EFFECTS FOR 100% READABILITY)
  drawLootItems(ctx, width, height, scene.items, scene.activeTargetItemId, elapsed);

  // 13. FLOATING SCORE / UPGRADE POPUPS
  for (let i = 0; i < scene.floatingTexts.length; i++) {
    const ft = scene.floatingTexts[i];
    const frac = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, frac * 1.6);
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 14. NUKE FLIGHT & THERMONUCLEAR DETONATION
  drawNuke(ctx, width, height, scene.nuke, elapsed);

  ctx.restore();
}
