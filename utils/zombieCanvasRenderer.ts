// 60 FPS HiDPI 2.5D War-Torn Battlefield Canvas Renderer for Pháo Thủ Diệt Zombie
// Renders earthy war-torn terrain (mud, tank treads, scrub, rocks, permanent nuclear craters),
// fortified sandbag & barbed-wire trench barricade, battlefield soldier with 7 swappable weapons
// + red-button nuclear remote, deployable side Nuclear Missile Launcher, curved ICBM trajectory,
// volumetric mushroom cloud explosions, articulated Zombie classes, and brass shell casings.

export type BulletType = 'piercing' | 'explosive' | 'cluster' | 'laser' | 'lightning';
export type WeaponVisualKind = BulletType | 'gatling' | 'rocket' | 'nuclear';
export type ZombieKind = 'normal' | 'tank' | 'runner' | 'boss';

export const TURRET_CONE_SLOPE = 0.28;
export const TURRET_CONE_HALF_ANGLE = Math.atan(TURRET_CONE_SLOPE);

export interface ZombieEntity {
  id: number;
  kind: ZombieKind;
  x: number; // px
  y: number; // px
  hp: number;
  maxHp: number;
  speed: number; // px per second
  radius: number;
  stridePhase: number;
  damageFlash: number; // 0..1
}

export interface ZombieProjectile {
  id: number;
  type: BulletType | 'gatling' | 'rocket';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  hitIds: number[];
  empowered?: boolean;
  isSubCluster?: boolean;
  age?: number;
  homingDelay?: number;
  isHomingActive?: boolean;
}

export interface NuclearMissile {
  id: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  angle: number;
  elapsed: number;
  duration: number;
  empowered?: boolean;
  trail: { x: number; y: number; alpha: number }[];
}

export interface NuclearCloud {
  id: number;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  empowered?: boolean;
}

export interface NuclearCrater {
  id: number;
  x: number;
  y: number;
  radius: number;
  seed: number;
  empowered?: boolean;
  debris: { angle: number; dist: number; size: number; shade: string }[];
}

export interface BeamEffect {
  id: number;
  kind: 'laser' | 'lightning';
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
  empowered?: boolean;
}

export interface ZombieShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface ZombieParticle {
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

export interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
}

export interface RainStreak {
  x: number; // 0..1
  y: number; // 0..1
  length: number;
  speed: number;
  alpha: number;
}

export interface ZombieFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TerrainPatch {
  x: number; // 0..1
  y: number; // 0..1
  rx: number;
  ry: number;
  rot: number;
  kind: 'mud' | 'dirt' | 'scorch' | 'grass' | 'rock';
  alpha: number;
}

export interface ZombieRenderState {
  width: number;
  height: number;
  elapsed: number;
  barricadeX: number; // px
  turretX: number; // px
  turretY: number; // px
  turretAngle: number; // radians
  turretRecoil: number; // 0..1
  muzzleFlash: number; // 0..1
  muzzleColor: string;
  barrelSpin: number;
  activeWeapon: WeaponVisualKind;
  activeWeaponEmpowered: boolean;
  weaponSwapAnim: number; // 0..1 (1 = just swapped, smoothly settles to 0)
  nuclearLauncherDeploy: number; // 0..1 (adjacent silo/rail deployment)
  nuclearReady: boolean;
  nuclearEmpowered: boolean;
  nuclearButtonFlash: number; // 0..1
  nukeFlash: number; // 0..1 full-screen flash on detonation
  barricadeHp: number;
  maxBarricadeHp: number;
  barricadeHitFlash: number; // 0..1
  barricadeRepairFlash: number; // 0..1
  screenShake: number; // px
  terrain: TerrainPatch[];
  craters: NuclearCrater[];
  nukes: NuclearMissile[];
  clouds: NuclearCloud[];
  zombies: ZombieEntity[];
  projectiles: ZombieProjectile[];
  beams: BeamEffect[];
  shockwaves: ZombieShockwave[];
  particles: ZombieParticle[];
  shells: ShellCasing[];
  rain: RainStreak[];
  floatingTexts: ZombieFloatingText[];
}

export const BULLET_VISUALS: Record<
  BulletType,
  { label: string; color: string; glow: string; badgeBg: string }
> = {
  piercing: {
    label: 'Xuyên Phá',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.75)',
    badgeBg: 'bg-sky-500',
  },
  explosive: {
    label: 'Đạn Nổ',
    color: '#f97316',
    glow: 'rgba(249, 115, 22, 0.8)',
    badgeBg: 'bg-orange-500',
  },
  cluster: {
    label: 'Đạn Chùm',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.8)',
    badgeBg: 'bg-amber-400',
  },
  laser: {
    label: 'Tia Laser',
    color: '#e879f9',
    glow: 'rgba(232, 121, 249, 0.85)',
    badgeBg: 'bg-fuchsia-500',
  },
  lightning: {
    label: 'Đạn Sét',
    color: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.85)',
    badgeBg: 'bg-cyan-400',
  },
};

export function createRainStreaks(count = 55): RainStreak[] {
  const arr: RainStreak[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      x: Math.random(),
      y: Math.random(),
      length: 10 + Math.random() * 14,
      speed: 0.55 + Math.random() * 0.4,
      alpha: 0.06 + Math.random() * 0.1,
    });
  }
  return arr;
}

export function createBattlefieldTerrain(): TerrainPatch[] {
  const patches: TerrainPatch[] = [];
  // Large earthy mud & dry soil regions
  for (let i = 0; i < 24; i++) {
    patches.push({
      x: 0.18 + Math.random() * 0.82,
      y: Math.random(),
      rx: 38 + Math.random() * 88,
      ry: 22 + Math.random() * 54,
      rot: Math.random() * Math.PI,
      kind: i % 3 === 0 ? 'mud' : i % 3 === 1 ? 'dirt' : 'scorch',
      alpha: 0.24 + Math.random() * 0.22,
    });
  }
  // Dry battlefield scrub grass tufts
  for (let i = 0; i < 28; i++) {
    patches.push({
      x: 0.22 + Math.random() * 0.76,
      y: 0.06 + Math.random() * 0.88,
      rx: 8 + Math.random() * 14,
      ry: 5 + Math.random() * 9,
      rot: Math.random() * Math.PI,
      kind: 'grass',
      alpha: 0.32 + Math.random() * 0.28,
    });
  }
  // Scattered battlefield rocks & pebbles
  for (let i = 0; i < 36; i++) {
    patches.push({
      x: 0.2 + Math.random() * 0.78,
      y: 0.05 + Math.random() * 0.9,
      rx: 2.5 + Math.random() * 5.5,
      ry: 2 + Math.random() * 4,
      rot: Math.random() * Math.PI,
      kind: 'rock',
      alpha: 0.45 + Math.random() * 0.35,
    });
  }
  return patches;
}

export function getOutpostGeometry(width: number, height: number) {
  const turretX = Math.max(52, Math.min(width * .105, 130));
  const turretY = height * 0.52;
  const barricadeX = turretX + 54;
  // Adjacent Heavy Nuclear Missile TEL Launcher pad parked right beside the soldier's bunker
  const launcherX = turretX - 12;
  const launcherY = Math.max(108, turretY - 96);
  return { turretX, turretY, barricadeX, launcherX, launcherY };
}

export function renderZombieScene(
  ctx: CanvasRenderingContext2D,
  state: ZombieRenderState
) {
  const { width, height, elapsed, barricadeX, turretX, turretY } = state;
  if (width <= 0 || height <= 0) return;

  const { launcherX, launcherY } = getOutpostGeometry(width, height);

  ctx.save();

  // Camera shake on explosions, barricade impact, Boss kill, or Nuclear strike
  if (state.screenShake > 0.2) {
    const sx = (Math.random() - 0.5) * state.screenShake * 2;
    const sy = (Math.random() - 0.5) * state.screenShake * 2;
    ctx.translate(sx, sy);
  }

  // =========================================================================
  // LAYER 1: WAR-TORN BATTLEFIELD TERRAIN (Earth, Mud, Tank Treads, Scrub)
  // =========================================================================
  drawBattlefieldTerrain(ctx, width, height, barricadeX, turretY, state.terrain);

  // =========================================================================
  // LAYER 1B: PERMANENT NUCLEAR IMPACT CRATERS (Persisted all match!)
  // =========================================================================
  for (let i = 0; i < state.craters.length; i++) {
    drawPermanentCrater(ctx, state.craters[i], elapsed);
  }

  // =========================================================================
  // LAYER 2: VOLUMETRIC TURRET SEARCHLIGHT CONE
  // =========================================================================
  ctx.save();
  ctx.translate(turretX, turretY);
  ctx.rotate(state.turretAngle);
  const coneLen = Math.max(width * 0.72, 540);
  const lightGrad = ctx.createRadialGradient(20, 0, 10, 20, 0, coneLen);
  lightGrad.addColorStop(
    0,
    state.activeWeapon === 'nuclear'
      ? 'rgba(248, 113, 113, 0.2)'
      : state.activeWeaponEmpowered
      ? 'rgba(253, 224, 71, 0.22)'
      : 'rgba(254, 243, 199, 0.16)'
  );
  lightGrad.addColorStop(0.48, 'rgba(253, 224, 71, 0.06)');
  lightGrad.addColorStop(1, 'rgba(20, 16, 12, 0)');
  ctx.fillStyle = lightGrad;
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(coneLen, -coneLen * TURRET_CONE_SLOPE);
  ctx.lineTo(coneLen, coneLen * TURRET_CONE_SLOPE);
  ctx.lineTo(16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // LAYER 3: FORTIFIED SANDBAG TRENCH & BARBED-WIRE BARRICADE WALL
  // =========================================================================
  drawSandbagBarricade(ctx, barricadeX, height, state);

  // =========================================================================
  // LAYER 4: EJECTED BRASS SHELL CASINGS ON DIRT FLOOR
  // =========================================================================
  for (let i = 0; i < state.shells.length; i++) {
    const sh = state.shells[i];
    const alpha = Math.max(0, 1 - sh.life / sh.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-3.5, -1.4, 7, 2.8);
    ctx.restore();
  }

  // =========================================================================
  // LAYER 5A: HEAVY ADJACENT NUCLEAR MISSILE LAUNCHER PAD (Deploys when typing Nuke)
  // =========================================================================
  if (state.nuclearLauncherDeploy > 0.02 || state.nukes.length > 0) {
    drawNuclearLauncherPad(
      ctx,
      launcherX,
      launcherY,
      turretX,
      turretY,
      Math.max(state.nuclearLauncherDeploy, state.nukes.length > 0 ? 1 : 0),
      state.nuclearReady && state.nukes.length === 0,
      state.nuclearEmpowered || state.nukes.some((n) => n.empowered),
      elapsed
    );
  }

  // =========================================================================
  // LAYER 5B: SANDBAG BUNKER & BATTLEFIELD SOLDIER WITH 7 WEAPONS + NUKE REMOTE
  // =========================================================================
  drawBattlefieldSoldier(ctx, turretX, turretY, state);

  // =========================================================================
  // LAYER 5C: GROUND TARGETING RETICLES FOR INBOUND NUCLEAR MISSILES
  // =========================================================================
  for (let i = 0; i < state.nukes.length; i++) {
    drawNuclearTargetReticle(ctx, state.nukes[i], elapsed);
  }

  // =========================================================================
  // LAYER 6: ARTICULATED ZOMBIE HORDE (Sorted top-to-bottom for 2.5D overlap)
  // =========================================================================
  const sortedZombies = [...state.zombies].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sortedZombies.length; i++) {
    drawZombie(ctx, sortedZombies[i], elapsed);
  }

  // =========================================================================
  // LAYER 7: PROJECTILES, GATLING TRACERS, HOMING ROCKETS & BEAMS
  // =========================================================================
  for (let i = 0; i < state.projectiles.length; i++) {
    const p = state.projectiles[i];
    const angle = Math.atan2(p.vy, p.vx);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);

    if (p.type === 'rocket') {
      const homing = Boolean(p.isHomingActive);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const plumeTail = homing ? -46 : -30;
      const plumeGrad = ctx.createLinearGradient(plumeTail, 0, -6, 0);
      plumeGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
      plumeGrad.addColorStop(0.5, homing ? '#fde047' : '#f97316');
      plumeGrad.addColorStop(1, homing ? '#ffffff' : '#fef08a');
      ctx.strokeStyle = plumeGrad;
      ctx.lineWidth = homing ? 10 : 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(plumeTail, 0);
      ctx.lineTo(-6, 0);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-8, -3.5, 15, 7);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(7, -3.5);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(7, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-8, -3.5);
      ctx.lineTo(-13, -7);
      ctx.lineTo(-4, -3.5);
      ctx.moveTo(-8, 3.5);
      ctx.lineTo(-13, 7);
      ctx.lineTo(-4, 3.5);
      ctx.fill();

      if (homing) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(13.5, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (p.type === 'gatling') {
      ctx.globalCompositeOperation = 'lighter';
      const gGrad = ctx.createLinearGradient(-22, 0, 6, 0);
      gGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
      gGrad.addColorStop(0.7, '#facc15');
      gGrad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = gGrad;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
    } else if (p.type === 'explosive') {
      ctx.globalCompositeOperation = 'lighter';
      const empScale = p.empowered ? 1.55 : 1;
      const tailGrad = ctx.createLinearGradient(-32 * empScale, 0, 8, 0);
      tailGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
      tailGrad.addColorStop(0.55, p.empowered ? '#ef4444' : '#f97316');
      tailGrad.addColorStop(1, '#fef08a');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 8.5 * empScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30 * empScale, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, 0, 5.5 * empScale, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'lightning') {
      ctx.globalCompositeOperation = 'lighter';
      const r = p.empowered ? 20 : 13;
      const orbGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      orbGrad.addColorStop(0, '#ffffff');
      orbGrad.addColorStop(0.45, p.empowered ? '#fde047' : '#22d3ee');
      orbGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const vis = BULLET_VISUALS[p.type];
      const len = p.empowered ? 44 : p.isSubCluster ? 18 : 30;
      const bGrad = ctx.createLinearGradient(-len, 0, 6, 0);
      bGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      bGrad.addColorStop(0.6, p.empowered ? '#fde047' : vis.color);
      bGrad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = bGrad;
      ctx.lineWidth = p.empowered ? 8 : p.isSubCluster ? 3.5 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, 0, p.empowered ? 4.5 : p.isSubCluster ? 2.2 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Laser Beams & Jagged Chain Lightning Arcs
  for (let i = 0; i < state.beams.length; i++) {
    const b = state.beams[i];
    const t = b.life / b.maxLife;
    const alpha = Math.pow(1 - t, 1.3);
    if (b.points.length < 2) continue;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (b.kind === 'laser') {
      const p0 = b.points[0];
      const p1 = b.points[1];
      if (b.empowered) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = b.width * 1.65 * (1.2 - t * 0.4);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * (1.2 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2.5, b.width * 0.38 * (1 - t * 0.4));
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    } else {
      const jagged: { x: number; y: number }[] = [];
      for (let s = 0; s < b.points.length - 1; s++) {
        const a = b.points[s];
        const c = b.points[s + 1];
        const segs = 5;
        for (let k = 0; k < segs; k++) {
          const f = k / segs;
          const jitter = k === 0 ? 0 : (Math.random() - 0.5) * (b.empowered ? 24 : 18);
          jagged.push({
            x: a.x + (c.x - a.x) * f + jitter * 0.4,
            y: a.y + (c.y - a.y) * f + jitter,
          });
        }
      }
      jagged.push(b.points[b.points.length - 1]);

      ctx.strokeStyle = b.empowered ? '#fde047' : b.color;
      ctx.lineWidth = b.empowered ? 9 : 6;
      ctx.beginPath();
      jagged.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.empowered ? 3.2 : 2;
      ctx.beginPath();
      jagged.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    ctx.restore();
  }

  // Shockwaves
  for (let i = 0; i < state.shockwaves.length; i++) {
    const sw = state.shockwaves[i];
    const t = sw.life / sw.maxLife;
    const alpha = Math.pow(1 - t, 1.45);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - t * 0.6));
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    const t = pt.life / pt.maxLife;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    if (pt.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(0.8, pt.size * (1 - t * 0.5)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // LAYER 8: IN-FLIGHT CURVED NUCLEAR MISSILES & VOLUMETRIC MUSHROOM CLOUDS
  // =========================================================================
  for (let i = 0; i < state.nukes.length; i++) {
    drawNuclearMissileInFlight(ctx, state.nukes[i]);
  }
  for (let i = 0; i < state.clouds.length; i++) {
    drawMushroomCloud(ctx, state.clouds[i]);
  }

  // Subtle Battlefield Drizzle / Ash Streaks
  ctx.save();
  ctx.strokeStyle = 'rgba(214, 211, 209, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < state.rain.length; i++) {
    const rn = state.rain[i];
    const rx = rn.x * width;
    const ry = rn.y * height;
    ctx.globalAlpha = rn.alpha;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - rn.length * 0.25, ry + rn.length);
    ctx.stroke();
  }
  ctx.restore();

  // Floating Score / Status Popups
  for (let i = 0; i < state.floatingTexts.length; i++) {
    const ft = state.floatingTexts[i];
    const t = ft.life / ft.maxLife;
    const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(2, 6, 23, 0.9)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y - t * 28);
    ctx.restore();
  }

  // Full-screen incandescent detonation flash on Nuclear impact
  if (state.nukeFlash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, state.nukeFlash * 0.85);
    const flashGrad = ctx.createRadialGradient(
      width * 0.58,
      height * 0.5,
      20,
      width * 0.58,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    flashGrad.addColorStop(0, '#ffffff');
    flashGrad.addColorStop(0.45, '#fef08a');
    flashGrad.addColorStop(1, 'rgba(249, 115, 22, 0.25)');
    ctx.fillStyle = flashGrad;
    ctx.fillRect(-20, -20, width + 40, height + 40);
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// WAR-TORN EARTH & DIRT BATTLEFIELD TERRAIN
// ---------------------------------------------------------------------------
function drawBattlefieldTerrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  barricadeX: number,
  turretY: number,
  terrain: TerrainPatch[]
) {
  // Base rich earthy soil gradient (dark olive-brown trench ground -> war-torn dirt field)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#286458');
  bgGrad.addColorStop(0.45, '#50966f');
  bgGrad.addColorStop(1, '#287569');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-16, -16, width + 32, height + 32);

  // Darker fortified trench ground behind the sandbag line (left of barricade)
  const trenchGrad = ctx.createLinearGradient(0, 0, barricadeX + 10, 0);
  trenchGrad.addColorStop(0, '#133c49');
  trenchGrad.addColorStop(1, '#28655e');
  ctx.fillStyle = trenchGrad;
  ctx.fillRect(-16, -16, barricadeX + 24, height + 32);

  // Subtle dirt road / armored convoy corridor with parallel tank tread ruts
  ctx.save();
  const roadGrad = ctx.createLinearGradient(0, turretY - 95, 0, turretY + 95);
  roadGrad.addColorStop(0, 'rgba(120, 96, 70, 0)');
  roadGrad.addColorStop(0.5, 'rgba(255, 224, 141, 0.29)');
  roadGrad.addColorStop(1, 'rgba(120, 96, 70, 0)');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(barricadeX + 8, turretY - 95, width - barricadeX, 190);

  // Tank track tread marks across the battlefield mud
  ctx.strokeStyle = 'rgba(25, 52, 28, 0.19)';
  ctx.lineWidth = 7;
  ctx.setLineDash([6, 7]);
  [-44, -22, 22, 44].forEach((offsetY) => {
    ctx.beginPath();
    ctx.moveTo(barricadeX + 24, turretY + offsetY);
    ctx.quadraticCurveTo(
      barricadeX + (width - barricadeX) * 0.48,
      turretY + offsetY + (offsetY > 0 ? 12 : -8),
      width,
      turretY + offsetY * 0.85
    );
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.restore();

  // Organic soil patches, mud puddles, charred earth, scrub grass & pebbles
  for (let i = 0; i < terrain.length; i++) {
    const tp = terrain[i];
    const px = tp.x * width;
    const py = tp.y * height;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tp.rot);
    ctx.globalAlpha = tp.alpha*.58;

    if (tp.kind === 'mud') {
      ctx.fillStyle = '#14100d';
      ctx.beginPath();
      ctx.ellipse(0, 0, tp.rx, tp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (tp.kind === 'dirt') {
      ctx.fillStyle = '#3b2f24';
      ctx.beginPath();
      ctx.ellipse(0, 0, tp.rx, tp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (tp.kind === 'scorch') {
      const scGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, tp.rx * 0.75);
      scGrad.addColorStop(0, 'rgba(12, 10, 9, 0.75)');
      scGrad.addColorStop(1, 'rgba(12, 10, 9, 0)');
      ctx.fillStyle = scGrad;
      ctx.beginPath();
      ctx.arc(0, 0, tp.rx * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (tp.kind === 'grass') {
      ctx.strokeStyle = '#4d5c33';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(b * 2.4, 2);
        ctx.lineTo(b * 3.8, -tp.ry);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.ellipse(0, 0, tp.rx, tp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.ellipse(-tp.rx * 0.25, -tp.ry * 0.25, tp.rx * 0.45, tp.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Eerie toxic war-fog creeping along the far right spawn border
  const rightFog = ctx.createLinearGradient(width - 150, 0, width, 0);
  rightFog.addColorStop(0, 'rgba(16, 185, 129, 0)');
  rightFog.addColorStop(1, 'rgba(16, 185, 129, 0.13)');
  ctx.fillStyle = rightFog;
  ctx.fillRect(width - 150, 0, 150, height);
}

// ---------------------------------------------------------------------------
// PERMANENT NUCLEAR IMPACT CRATER (Stays on the battlefield forever!)
// ---------------------------------------------------------------------------
function drawPermanentCrater(
  ctx: CanvasRenderingContext2D,
  c: NuclearCrater,
  elapsed: number
) {
  ctx.save();
  ctx.translate(c.x, c.y);

  // Outer blast scorch & ash halo
  const scorchGrad = ctx.createRadialGradient(0, 0, c.radius * 0.55, 0, 0, c.radius * 1.48);
  scorchGrad.addColorStop(0, 'rgba(10, 8, 7, 0.88)');
  scorchGrad.addColorStop(0.55, 'rgba(20, 16, 13, 0.58)');
  scorchGrad.addColorStop(1, 'rgba(20, 16, 13, 0)');
  ctx.fillStyle = scorchGrad;
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Radial blast fracture lines etched in the dirt
  ctx.strokeStyle = 'rgba(9, 7, 6, 0.72)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + c.seed;
    const len = c.radius * (0.95 + ((i * 37) % 10) * 0.045);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * c.radius * 0.3, Math.sin(a) * c.radius * 0.3);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }

  // Raised displaced earthen crater rim (lit subtly on bottom-right for 2.5D depth)
  const rimGrad = ctx.createLinearGradient(-c.radius, -c.radius, c.radius, c.radius);
  rimGrad.addColorStop(0, '#44362a');
  rimGrad.addColorStop(0.5, '#2c231c');
  rimGrad.addColorStop(1, '#574636');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, c.radius * 0.96, c.radius * 0.84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep recessed charred pit interior
  const pitGrad = ctx.createRadialGradient(
    -c.radius * 0.14,
    -c.radius * 0.14,
    c.radius * 0.08,
    0,
    0,
    c.radius * 0.8
  );
  pitGrad.addColorStop(0, '#070605');
  pitGrad.addColorStop(0.68, '#14100d');
  pitGrad.addColorStop(1, '#261e18');
  ctx.fillStyle = pitGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, c.radius * 0.78, c.radius * 0.67, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lingering smoldering radioactive ember cracks deep in the crater core
  const isEmp = Boolean(c.empowered);
  const pulse = (isEmp ? 0.42 : 0.28) + Math.sin(elapsed * 2.2 + c.seed) * 0.16;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = isEmp ? '#fbbf24' : '#f97316';
  ctx.lineWidth = isEmp ? 2.2 : 1.6;
  const crackCount = isEmp ? 8 : 5;
  for (let i = 0; i < crackCount; i++) {
    const a = (i / crackCount) * Math.PI * 2 + c.seed * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      Math.cos(a) * c.radius * (isEmp ? 0.48 : 0.34),
      Math.sin(a) * c.radius * (isEmp ? 0.4 : 0.28)
    );
    ctx.stroke();
  }
  const coreRadius = c.radius * (isEmp ? 0.46 : 0.35);
  const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, coreRadius);
  coreGlow.addColorStop(0, isEmp ? 'rgba(254, 240, 138, 0.72)' : 'rgba(251, 146, 60, 0.55)');
  coreGlow.addColorStop(0.5, isEmp ? 'rgba(249, 115, 22, 0.38)' : 'rgba(251, 146, 60, 0.18)');
  coreGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scattered blasted earth rocks & chunks around the rim
  for (let i = 0; i < c.debris.length; i++) {
    const d = c.debris[i];
    const dx = Math.cos(d.angle) * d.dist;
    const dy = Math.sin(d.angle) * d.dist * 0.88;
    ctx.fillStyle = d.shade;
    ctx.beginPath();
    ctx.arc(dx, dy, d.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// FORTIFIED SANDBAG WALL & BARBED-WIRE TRENCH BARRICADE
// ---------------------------------------------------------------------------
function drawSandbagBarricade(
  ctx: CanvasRenderingContext2D,
  barricadeX: number,
  height: number,
  state: ZombieRenderState
) {
  ctx.save();

  const ratio = state.maxBarricadeHp > 0 ? state.barricadeHp / state.maxBarricadeHp : 1;
  const lineColor =
    state.barricadeHitFlash > 0.1
      ? '#f87171'
      : state.barricadeRepairFlash > 0.1
      ? '#34d399'
      : ratio <= 0.25
      ? '#f87171'
      : ratio <= 0.5
      ? '#fbbf24'
      : '#22c55e';

  // Wooden trench wall backing beam
  ctx.fillStyle = '#3b2a1e';
  ctx.fillRect(barricadeX - 13, 0, 6, height);

  // Stacked tactical sandbags along the defensive line
  const bagH = 26;
  for (let y = 4; y < height - 4; y += bagH + 2) {
    const stagger = ((Math.floor(y / (bagH + 2)) % 2) - 0.5) * 3;
    ctx.fillStyle = '#786851';
    ctx.strokeStyle = '#3d3326';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(barricadeX - 8 + stagger, y, 16, bagH, 6);
    ctx.fill();
    ctx.stroke();

    // Sandbag stitched seam highlight
    ctx.strokeStyle = 'rgba(214, 198, 171, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(barricadeX - 4 + stagger, y + 6);
    ctx.lineTo(barricadeX + 4 + stagger, y + 6);
    ctx.moveTo(barricadeX - 4 + stagger, y + bagH - 6);
    ctx.lineTo(barricadeX + 4 + stagger, y + bagH - 6);
    ctx.stroke();
  }

  // Coiled razor barbed-wire along the front face of the sandbag wall
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 1.25;
  ctx.globalAlpha = 0.72;
  for (let y = 10; y < height - 10; y += 20) {
    ctx.beginPath();
    ctx.arc(barricadeX + 12, y, 7, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Perimeter integrity status laser / tripwire line
  ctx.save();
  ctx.strokeStyle = lineColor;
  ctx.globalAlpha = 0.55 + Math.max(state.barricadeHitFlash, state.barricadeRepairFlash) * 0.45;
  ctx.lineWidth = 2.2 + state.barricadeHitFlash * 3;
  ctx.beginPath();
  ctx.moveTo(barricadeX + 18, 0);
  ctx.lineTo(barricadeX + 18, height);
  ctx.stroke();
  ctx.restore();

  if (state.barricadeHitFlash > 0.05) {
    const hitGrad = ctx.createLinearGradient(barricadeX - 10, 0, barricadeX + 58, 0);
    hitGrad.addColorStop(0, `rgba(248, 113, 113, ${(state.barricadeHitFlash * 0.42).toFixed(2)})`);
    hitGrad.addColorStop(1, 'rgba(248, 113, 113, 0)');
    ctx.fillStyle = hitGrad;
    ctx.fillRect(barricadeX - 10, 0, 68, height);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// LARGE HIGH-DETAIL MOBILE HEAVY ICBM NUCLEAR LAUNCHER PLATFORM
// ---------------------------------------------------------------------------
function drawNuclearLauncherPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  turretX: number,
  turretY: number,
  deploy: number,
  missileLoaded: boolean,
  empowered: boolean,
  elapsed: number
) {
  ctx.save();

  // Armored tactical firing cable linking the launcher pad to the soldier's bunker
  ctx.save();
  ctx.globalAlpha = Math.min(0.92, deploy * 1.2);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 32);
  ctx.bezierCurveTo(x - 24, y + 54, turretX - 28, turretY - 38, turretX - 16, turretY - 22);
  ctx.stroke();
  ctx.strokeStyle = empowered ? '#facc15' : '#dc2626';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 32);
  ctx.bezierCurveTo(x - 24, y + 54, turretX - 28, turretY - 38, turretX - 16, turretY - 22);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.translate(x, y);
  const scale = 0.45 + 0.55 * deploy;
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, deploy * 1.45);

  // Ground drop shadow beneath heavy mobile platform
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.roundRect(-48, -34, 96, 74, 10);
  ctx.fill();

  // 4 Heavy Hydraulic Stabilizer Outriggers with Anchor Pads & Metallic Pistons
  const legs = [
    { x1: -36, y1: -26, x2: -54, y2: -38 },
    { x1: -36, y1: 26, x2: -54, y2: 38 },
    { x1: 36, y1: -26, x2: 52, y2: -38 },
    { x1: 36, y1: 26, x2: 52, y2: 38 },
  ];
  legs.forEach((lg) => {
    // Outer hydraulic sleeve
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lg.x1, lg.y1);
    ctx.lineTo(lg.x2, lg.y2);
    ctx.stroke();

    // Inner gleaming hydraulic chrome piston rod
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(lg.x1 + (lg.x2 - lg.x1) * 0.35, lg.y1 + (lg.y2 - lg.y1) * 0.35);
    ctx.lineTo(lg.x2, lg.y2);
    ctx.stroke();

    // Anchored steel footpad dug into earth
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(lg.x2 - 6, lg.y2 - 5, 12, 10, 2);
    ctx.fill();
    ctx.stroke();
  });

  // Main Reinforced Armored Steel Chassis Deck (84 x 64)
  const deckGrad = ctx.createLinearGradient(-42, -32, 42, 32);
  deckGrad.addColorStop(0, '#2c2926');
  deckGrad.addColorStop(0.5, '#1f1d1b');
  deckGrad.addColorStop(1, '#133c49');
  ctx.fillStyle = deckGrad;
  ctx.strokeStyle = empowered ? '#fde047' : '#eab308';
  ctx.lineWidth = empowered ? 2.6 : 2;
  ctx.beginPath();
  ctx.roundRect(-42, -32, 84, 64, 7);
  ctx.fill();
  ctx.stroke();

  // Inner armored panel bevel & steel rivets
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-37, -27, 74, 54);
  ctx.fillStyle = '#a8a29e';
  [
    [-34, -24],
    [34, -24],
    [-34, 24],
    [34, 24],
    [0, -24],
    [0, 24],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Diagonal Yellow-Black Radiation Hazard Chevrons along top & bottom edges
  for (let s = -32; s <= 22; s += 11) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(s, -31, 6, 4.5);
    ctx.fillRect(s, 26.5, 6, 4.5);
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(s + 6, -31, 5, 4.5);
    ctx.fillRect(s + 6, 26.5, 5, 4.5);
  }

  // Side Command & Telemetry Module (bottom-left of launcher deck)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-35, 9, 18, 15);
  ctx.strokeRect(-35, 9, 18, 15);
  const blink = Math.sin(elapsed * 9) > 0;
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(-32, 12, 3.5, 3.5);
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.fillRect(-26, 12, 3.5, 3.5);
  ctx.fillStyle = empowered ? '#fde047' : '#f59e0b';
  ctx.fillRect(-32, 18, 10, 3);

  // Recessed Blast Exhaust Deflector Pit & Cooling Grates
  ctx.fillStyle = '#0c0a09';
  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-4, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blast deflector louvers inside exhaust pit
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2;
  for (let gy = -12; gy <= 12; gy += 6) {
    ctx.beginPath();
    ctx.moveTo(-16, gy);
    ctx.lineTo(8, gy);
    ctx.stroke();
  }

  // Heavy Tilted Steel Truss Erector Gantry & Launch Rail
  ctx.save();
  ctx.translate(2, -1);
  ctx.rotate(-0.62);

  // Twin hydraulic lift cylinders flanking the gantry
  ctx.fillStyle = '#78716c';
  ctx.fillRect(-24, -14, 24, 3.8);
  ctx.fillRect(-24, 10.2, 24, 3.8);
  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(0, -13, 12, 2);
  ctx.fillRect(0, 11, 12, 2);

  // Main reinforced steel launch cradle frame
  ctx.fillStyle = '#3f3a36';
  ctx.strokeStyle = '#a8a29e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-28, -11, 56, 22, 3);
  ctx.fill();
  ctx.stroke();

  // Cross-truss structural bracing inside gantry
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 1.2;
  for (let gx = -22; gx <= 18; gx += 10) {
    ctx.beginPath();
    ctx.moveTo(gx, -10);
    ctx.lineTo(gx + 8, 10);
    ctx.moveTo(gx + 8, -10);
    ctx.lineTo(gx, 10);
    ctx.stroke();
  }

  if (missileLoaded) {
    // Pulsing launch-ready aura (Blazing Gold-Crimson for Empowered Super-Nuke!)
    const readyPulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = empowered ? 36 : 24;
    const auraGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, auraR);
    auraGrad.addColorStop(
      0,
      empowered
        ? `rgba(253, 224, 71, ${(0.55 + readyPulse * 0.35).toFixed(2)})`
        : `rgba(239, 68, 68, ${(0.35 + readyPulse * 0.3).toFixed(2)})`
    );
    auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(10, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (empowered) {
      // COLOSSAL SUPER-HEAVY EMPOWERED THERMONUCLEAR ICBM ON RAIL!
      // Twin side strap-on solid rocket boosters
      [-11.5, 11.5].forEach((by) => {
        ctx.fillStyle = '#d6d3d1';
        ctx.strokeStyle = '#44403c';
        ctx.lineWidth = 1;
        ctx.fillRect(-26, by - 3.6, 30, 7.2);
        ctx.strokeRect(-26, by - 3.6, 30, 7.2);
        // Golden booster nose tip
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(4, by - 3.6);
        ctx.lineTo(11, by);
        ctx.lineTo(4, by + 3.6);
        ctx.closePath();
        ctx.fill();
        // Booster exhaust nozzle
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-29, by - 2.6, 3.5, 5.2);
      });

      // Massive central core fuselage
      const bodyGrad = ctx.createLinearGradient(0, -9, 0, 9);
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.5, '#e7e5e4');
      bodyGrad.addColorStop(1, '#a8a29e');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-24, -8.5, 44, 17);
      ctx.strokeRect(-24, -8.5, 44, 17);

      // Dual gold-black radiation hazard rings
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -8.5, 12, 17);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(1, -8.5, 2.6, 17);
      ctx.fillRect(5.5, -8.5, 2.6, 17);

      // Heavy armored crimson-gold thermonuclear warhead cone
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(20, -8.5);
      ctx.lineTo(39, 0);
      ctx.lineTo(20, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing golden tip beacon
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(36, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Oversized stabilizer fins
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-24, -8.5);
      ctx.lineTo(-34, -18);
      ctx.lineTo(-14, -8.5);
      ctx.moveTo(-24, 8.5);
      ctx.lineTo(-34, 18);
      ctx.lineTo(-14, 8.5);
      ctx.fill();
    } else {
      // Standard Heavy Tactical ICBM on Rail (Larger & More Detailed!)
      const bodyGrad = ctx.createLinearGradient(0, -7, 0, 7);
      bodyGrad.addColorStop(0, '#fafaf9');
      bodyGrad.addColorStop(0.55, '#d6d3d1');
      bodyGrad.addColorStop(1, '#78716c');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-21, -7, 38, 14);
      ctx.strokeRect(-21, -7, 38, 14);

      // Stage separation seam & fuel pipes
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, -7);
      ctx.lineTo(-5, 7);
      ctx.stroke();

      // Yellow-black radiation band
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3, -7, 8, 14);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(5.8, -7, 2.4, 14);

      // Crimson warhead nose cone
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(17, -7);
      ctx.lineTo(32, 0);
      ctx.lineTo(17, 7);
      ctx.closePath();
      ctx.fill();

      // Exhaust bell & heavy tail fins
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-25, -4.5, 4, 9);
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-21, -7);
      ctx.lineTo(-30, -14.5);
      ctx.lineTo(-11, -7);
      ctx.moveTo(-21, 7);
      ctx.lineTo(-30, 14.5);
      ctx.lineTo(-11, 7);
      ctx.fill();
    }
  } else {
    // Scorched smoking launch cradle immediately after liftoff
    const glow = ctx.createRadialGradient(-16, 0, 2, -16, 0, 15);
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-16, 0, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// SANDBAG BUNKER & BATTLEFIELD SOLDIER WITH 7 WEAPONS + NUKE RED-BUTTON REMOTE
// ---------------------------------------------------------------------------
function getWeaponAccentColor(weapon: WeaponVisualKind, empowered: boolean): string {
  if (weapon === 'nuclear') return '#ef4444';
  if (empowered) return '#fde047';
  if (weapon === 'gatling') return '#facc15';
  if (weapon === 'rocket') return '#f97316';
  return BULLET_VISUALS[weapon].color;
}

function drawBattlefieldSoldier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: ZombieRenderState
) {
  ctx.save();
  ctx.translate(x, y);

  const accent = getWeaponAccentColor(state.activeWeapon, state.activeWeaponEmpowered);
  const isNuclear = state.activeWeapon === 'nuclear';

  // Timber Duckboard Firing Platform Floor
  ctx.fillStyle = '#292018';
  ctx.strokeStyle = '#443527';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Plank lines on wooden duckboard
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.45)';
  ctx.lineWidth = 1.4;
  for (let py = -24; py <= 24; py += 12) {
    const chord = Math.sqrt(Math.max(0, 33 * 33 - py * py));
    ctx.beginPath();
    ctx.moveTo(-chord, py);
    ctx.lineTo(chord, py);
    ctx.stroke();
  }

  // Ring of Defensive Sandbags Around the Soldier's Bunker
  const bagCount = 10;
  for (let i = 0; i < bagCount; i++) {
    const a = (i / bagCount) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#786851' : '#6b5c46';
    ctx.strokeStyle = '#362d21';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(30, -9, 11, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Subtle weapon-colored tactical ring inside bunker
  ctx.strokeStyle = accent;
  ctx.globalAlpha = state.activeWeaponEmpowered || isNuclear ? 0.68 : 0.36;
  ctx.lineWidth = state.activeWeaponEmpowered || isNuclear ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Expanding equip ring pulse when swapping weapon
  if (state.weaponSwapAnim > 0.05) {
    const prog = 1 - state.weaponSwapAnim;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = state.weaponSwapAnim * 0.85;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 25 + prog * 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Rotating Battlefield Soldier & Active Weapon / Nuclear Remote
  ctx.rotate(state.turretAngle);

  const swapSlideX = -Math.sin(state.weaponSwapAnim * Math.PI) * 16;
  const swapScale = 1 - Math.sin(state.weaponSwapAnim * Math.PI) * 0.14;
  const swapRot = Math.sin(state.weaponSwapAnim * Math.PI) * 0.22;
  const recoil = isNuclear ? 0 : -state.turretRecoil * 7;

  // Ammo Feed Belt for ballistic heavy weapons
  if (
    state.activeWeapon === 'gatling' ||
    state.activeWeapon === 'piercing' ||
    state.activeWeapon === 'cluster'
  ) {
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = state.activeWeapon === 'gatling' ? 6 : 4.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.quadraticCurveTo(10, 28, 18, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Soldier Ground Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-3, 4, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Olive-Drab Camo Combat Vest & Shoulder Armor
  ctx.fillStyle = '#3f4f2f';
  ctx.strokeStyle = state.activeWeaponEmpowered
    ? '#fde047'
    : isNuclear
    ? '#f87171'
    : '#26301b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-19, -20, 25, 40, 10);
  ctx.fill();
  ctx.stroke();

  // Tactical plate carrier pouches & backpack straps
  ctx.fillStyle = '#53663e';
  ctx.fillRect(-14, -14, 11, 8);
  ctx.fillRect(-14, 6, 11, 8);
  ctx.fillStyle = '#2b3620';
  ctx.fillRect(-17, -6, 6, 12);

  // Camo Sleeves & Gloved Hands Gripping Weapon or Nuclear Remote
  ctx.strokeStyle = '#4d5f39';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -17);
  ctx.lineTo(13 + swapSlideX * 0.35, isNuclear ? -8 : -9);
  ctx.moveTo(-3, 17);
  ctx.lineTo(13 + swapSlideX * 0.35, isNuclear ? 8 : 9);
  ctx.stroke();

  // Dark Tactical Gloves
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(14 + swapSlideX * 0.35, isNuclear ? -8 : -9, 4, 0, Math.PI * 2);
  ctx.arc(14 + swapSlideX * 0.35, isNuclear ? 8 : 9, 4, 0, Math.PI * 2);
  ctx.fill();

  // Mounted Weapon Group OR Nuclear Detonator Remote
  ctx.save();
  ctx.translate(recoil + swapSlideX, 0);
  ctx.rotate(swapRot);
  ctx.scale(swapScale, swapScale);

  const muzzleX = drawActiveWeaponModel(
    ctx,
    state.activeWeapon,
    state.activeWeaponEmpowered,
    state.barrelSpin,
    state.elapsed,
    state.nuclearButtonFlash
  );

  // Dynamic Muzzle Flash (not drawn when holding Nuclear Remote)
  if (!isNuclear && state.muzzleFlash > 0.06) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = (state.activeWeaponEmpowered ? 30 : 22) * state.muzzleFlash;
    const fGrad = ctx.createRadialGradient(muzzleX + 4, 0, 2, muzzleX + 4, 0, r);
    fGrad.addColorStop(0, '#ffffff');
    fGrad.addColorStop(0.45, state.muzzleColor);
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.arc(muzzleX + 4, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Military Combat Helmet with Camo Band & Glowing Tactical Goggles
  ctx.fillStyle = '#364428';
  ctx.strokeStyle = '#65784c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-5, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet camo net strap
  ctx.strokeStyle = '#252f1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-5, 0, 9.5, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  // Tactical Goggles / Visor Band tinted with active weapon color
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-3, 0, 9.2, -0.72, 0.72);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the unmistakable silhouette for each of the 7 swappable weapons
 * PLUS the military Red-Button Nuclear Detonator Remote when typing the Nuclear phrase!
 */
function drawActiveWeaponModel(
  ctx: CanvasRenderingContext2D,
  weapon: WeaponVisualKind,
  empowered: boolean,
  barrelSpin: number,
  elapsed: number,
  nuclearButtonFlash: number
): number {
  const empStroke = empowered ? '#fde047' : '#94a3b8';

  switch (weapon) {
    case 'nuclear': {
      // Rugged Military Nuclear Detonator Remote with Pulsing RED Button!
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(11, -11, 20, 22, 4);
      ctx.fill();
      ctx.stroke();

      // Side tactical radio antenna pointing forward
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(31, -7);
      ctx.lineTo(44, -9);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(44, -9, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Status LEDs on remote
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(14, -8, 3, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(14, 5, 3, 3);

      // Big pulsing glowing RED LAUNCH BUTTON in center of remote
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 9);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.45 * pulse + nuclearButtonFlash * 0.5).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(22, 0, 10 + nuclearButtonFlash * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(22, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = nuclearButtonFlash > 0.2 ? '#ffffff' : '#ef4444';
      ctx.beginPath();
      ctx.arc(22, 0, 4.8, 0, Math.PI * 2);
      ctx.fill();
      return 34;
    }

    case 'piercing': {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = empStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(6, -10, 22, 20, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.fillRect(28, -7, 34, 4.5);
      ctx.fillRect(28, 2.5, 34, 4.5);

      ctx.fillStyle = empowered ? '#fde047' : '#38bdf8';
      ctx.fillRect(24, -2, 36, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(30, -0.9, 28, 1.8);
      return 62;
    }

    case 'explosive': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = empStroke;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(16, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.fillRect(24, -8.5, 24, 17);
      ctx.strokeRect(24, -8.5, 24, 17);
      ctx.fillStyle = empowered ? '#fde047' : '#f97316';
      ctx.fillRect(38, -8.5, 5, 17);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(46, -10, 6, 20);
      return 52;
    }

    case 'cluster': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = empStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(6, -11, 22, 22, 4);
      ctx.fill();
      ctx.stroke();

      const angles = [-0.2, 0, 0.2];
      angles.forEach((a) => {
        ctx.save();
        ctx.translate(26, 0);
        ctx.rotate(a);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, -3, 24, 6);
        ctx.fillStyle = empowered ? '#fde047' : '#facc15';
        ctx.fillRect(19, -3.5, 5, 7);
        ctx.restore();
      });
      return 50;
    }

    case 'laser': {
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = empowered ? '#fde047' : '#e879f9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(6, -10, 24, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#312e81';
      ctx.fillRect(30, -4.5, 28, 9);
      ctx.fillStyle = empowered ? '#fde047' : '#e879f9';
      ctx.fillRect(22, -2, 36, 4);

      [35, 44, 53].forEach((rx) => {
        ctx.fillStyle = empowered ? '#fef08a' : '#f0abfc';
        ctx.fillRect(rx, -8.5, 3, 17);
      });
      return 58;
    }

    case 'lightning': {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = empowered ? '#fde047' : '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(6, -10, 22, 20, 4);
      ctx.fill();
      ctx.stroke();

      [30, 37, 44].forEach((cx) => {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx, -8, 4.5, 16);
        ctx.fillStyle = empowered ? '#fde047' : '#22d3ee';
        ctx.fillRect(cx + 1.2, -9.5, 2, 19);
      });

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(48, -5);
      ctx.lineTo(59, -8);
      ctx.moveTo(48, 5);
      ctx.lineTo(59, 8);
      ctx.stroke();

      const sparkJitter = Math.sin(elapsed * 45) * 3;
      ctx.strokeStyle = empowered ? '#fde047' : '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(59, -8);
      ctx.lineTo(57 + sparkJitter, 0);
      ctx.lineTo(59, 8);
      ctx.stroke();
      return 60;
    }

    case 'gatling': {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(5, -14, 25, 28, 4);
      ctx.fill();
      ctx.stroke();

      const offsets = [-10, -5, 0, 5, 10];
      offsets.forEach((by, idx) => {
        const bright = (Math.floor(barrelSpin * 2) + idx) % 3 === 0;
        ctx.fillStyle = bright ? '#f8fafc' : '#64748b';
        ctx.fillRect(30, by - 1.8, 34, 3.6);
      });

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(42, -13, 5, 26);
      ctx.fillRect(57, -13, 5, 26);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(43.5, -13, 2, 26);
      return 64;
    }

    case 'rocket': {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(4, -18, 44, 36, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f97316';
      ctx.fillRect(10, -18, 6, 36);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(16, -18, 3, 36);

      const pods = [-12, -4, 4, 12];
      pods.forEach((py) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(44, py - 3.2, 8, 6.4);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(50, py - 2.8);
        ctx.lineTo(56, py);
        ctx.lineTo(50, py + 2.8);
        ctx.closePath();
        ctx.fill();
      });
      return 56;
    }
  }
}

// ---------------------------------------------------------------------------
// NUCLEAR TARGETING RETICLE, CURVED IN-FLIGHT ICBM & MUSHROOM CLOUD
// ---------------------------------------------------------------------------
function drawNuclearTargetReticle(
  ctx: CanvasRenderingContext2D,
  nuke: NuclearMissile,
  elapsed: number
) {
  const prog = Math.min(1, nuke.elapsed / nuke.duration);
  const pulse = 0.65 + 0.35 * Math.sin(elapsed * 16);
  const isEmp = Boolean(nuke.empowered);
  const baseR = isEmp ? 215 : 145;

  ctx.save();
  ctx.translate(nuke.targetX, nuke.targetY);

  // Subtle crimson/gold danger zone blast footprint preview
  ctx.fillStyle = isEmp
    ? `rgba(249, 115, 22, ${(0.1 + prog * 0.16).toFixed(2)})`
    : `rgba(220, 38, 38, ${(0.08 + prog * 0.12).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating dashed danger ring
  ctx.strokeStyle = isEmp
    ? `rgba(253, 224, 71, ${(0.65 + pulse * 0.35).toFixed(2)})`
    : `rgba(248, 113, 113, ${(0.55 + pulse * 0.35).toFixed(2)})`;
  ctx.lineWidth = isEmp ? 3 : 2.2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, baseR, elapsed * 1.6, elapsed * 1.6 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (isEmp) {
    // Secondary counter-rotating crimson apocalypse ring
    ctx.strokeStyle = `rgba(239, 68, 68, ${(0.5 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.68, -elapsed * 2.1, -elapsed * 2.1 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Shrinking impact-countdown ring closing in to center at impact!
  const shrinkR = Math.max(12, baseR * (1 - prog));
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = isEmp ? 3.2 : 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, shrinkR, 0, Math.PI * 2);
  ctx.stroke();

  // Center crosshair
  ctx.strokeStyle = isEmp ? '#fde047' : '#ef4444';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.stroke();

  ctx.restore();
}

function drawNuclearMissileInFlight(
  ctx: CanvasRenderingContext2D,
  nuke: NuclearMissile
) {
  const isEmp = Boolean(nuke.empowered);

  // Thick curved smoke & incandescent contrail along ballistic arc
  if (nuke.trail.length > 1) {
    ctx.save();
    for (let i = 1; i < nuke.trail.length; i++) {
      const a = nuke.trail[i - 1];
      const b = nuke.trail[i];
      const frac = i / nuke.trail.length;
      ctx.strokeStyle =
        frac > 0.68
          ? isEmp
            ? `rgba(254, 240, 138, ${(frac * 0.88).toFixed(2)})`
            : `rgba(253, 224, 71, ${(frac * 0.78).toFixed(2)})`
          : `rgba(168, 162, 158, ${(frac * 0.48).toFixed(2)})`;
      ctx.lineWidth = (isEmp ? 6 : 3.5) + frac * (isEmp ? 20 : 12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dramatic 2.5D altitude scaling (Empowered Super-Nuke is COLOSSAL!)
  const prog = Math.min(1, nuke.elapsed / nuke.duration);
  const altScale = (isEmp ? 1.62 : 1.12) + Math.sin(prog * Math.PI) * (isEmp ? 0.78 : 0.56);

  ctx.save();
  ctx.translate(nuke.x, nuke.y);
  ctx.rotate(nuke.angle);
  ctx.scale(altScale, altScale);

  // Blazing multi-nozzle nuclear booster flame
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flameLen = isEmp ? -78 : -54;
  const flameGrad = ctx.createLinearGradient(flameLen, 0, -14, 0);
  flameGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
  flameGrad.addColorStop(0.45, '#f97316');
  flameGrad.addColorStop(0.8, '#fde047');
  flameGrad.addColorStop(1, '#ffffff');
  ctx.strokeStyle = flameGrad;
  ctx.lineWidth = isEmp ? 22 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(flameLen, 0);
  ctx.lineTo(-14, 0);
  ctx.stroke();

  if (isEmp) {
    // Side strap-on booster exhaust plumes
    [-11, 11].forEach((by) => {
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-54, by);
      ctx.lineTo(-18, by);
      ctx.stroke();
    });
  }
  ctx.restore();

  if (isEmp) {
    // Twin side strap-on boosters for the Colossal Super-Nuke
    [-10.5, 10.5].forEach((by) => {
      ctx.fillStyle = '#e7e5e4';
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 1;
      ctx.fillRect(-19, by - 3.4, 24, 6.8);
      ctx.strokeRect(-19, by - 3.4, 24, 6.8);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(5, by - 3.4);
      ctx.lineTo(12, by);
      ctx.lineTo(5, by + 3.4);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Heavy ICBM Shaded Metallic White-Steel Fuselage
  const bodyGrad = ctx.createLinearGradient(0, -8, 0, 8);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.55, '#e7e5e4');
  bodyGrad.addColorStop(1, '#a8a29e');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-18, -7.2, 36, 14.4);
  ctx.strokeRect(-18, -7.2, 36, 14.4);

  // Yellow & Black Radiation Hazard Bands
  ctx.fillStyle = '#facc15';
  ctx.fillRect(1, -7.2, isEmp ? 11 : 7.5, 14.4);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(4, -7.2, 2.2, 14.4);
  if (isEmp) {
    ctx.fillRect(8, -7.2, 2.2, 14.4);
  }

  // Crimson Warhead Nose Cone (Gold-rimmed when Empowered)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(18, -7.2);
  ctx.lineTo(isEmp ? 36 : 31, 0);
  ctx.lineTo(18, 7.2);
  ctx.closePath();
  ctx.fill();
  if (isEmp) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Heavy Tail Fins
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-18, -7.2);
  ctx.lineTo(-27, -15.5);
  ctx.lineTo(-10, -7.2);
  ctx.moveTo(-18, 7.2);
  ctx.lineTo(-27, 15.5);
  ctx.lineTo(-10, 7.2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ULTRA-REALISTIC MULTI-PHASE THERMONUCLEAR DETONATION & MUSHROOM CLOUD
// ---------------------------------------------------------------------------
function drawMushroomCloud(ctx: CanvasRenderingContext2D, cloud: NuclearCloud) {
  const t = Math.min(1, cloud.life / cloud.maxLife);
  const scale = cloud.empowered ? 1.48 : 1.04;
  const rise = 1 - Math.pow(1 - Math.min(1, t * 1.38), 3);
  const expand = 1 + t * 0.22;
  const fade = t < 0.66 ? 1 : Math.max(0, 1 - (t - 0.66) / 0.34);
  const heat = Math.max(0, 1 - t * 1.18);

  const stemH = 165 * rise * scale;
  const capY = -stemH;
  const capRx = (54 + 110 * rise) * scale * expand;
  const capRy = (34 + 58 * rise) * scale * expand;
  const stemW = (26 + 22 * rise) * scale;

  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.globalAlpha = fade;

  // 1. GROUND THERMAL ILLUMINATION (Blinding warm reflection cast across the dirt)
  if (heat > 0.04) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const groundGlowR = (150 + 210 * rise) * scale;
    const gGrad = ctx.createRadialGradient(0, 4, 8, 0, 4, groundGlowR);
    gGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.58 * heat).toFixed(2)})`);
    gGrad.addColorStop(0.45, `rgba(249, 115, 22, ${(0.34 * heat).toFixed(2)})`);
    gGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, groundGlowR, groundGlowR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. FAST-EXPANDING TRANSLUCENT MACH-STEM CONDENSATION VAPOR DOME (Early phase 0..0.38)
  if (t < 0.38) {
    const domeT = t / 0.38;
    const domeR = (50 + 290 * Math.pow(domeT, 0.72)) * scale;
    const domeAlpha = Math.pow(1 - domeT, 1.5) * 0.52;
    ctx.save();
    const domeGrad = ctx.createRadialGradient(0, -10, domeR * 0.78, 0, -10, domeR);
    domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    domeGrad.addColorStop(0.86, `rgba(245, 245, 244, ${(domeAlpha * 0.75).toFixed(2)})`);
    domeGrad.addColorStop(0.96, `rgba(255, 255, 255, ${domeAlpha.toFixed(2)})`);
    domeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, 6, domeR, domeR * 0.62, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. TURBULENT BASE DUST SURGE SKIRT (Rolling dense earth & debris billows along ground)
  const surgeCount = 10;
  const surgeR = (62 + 135 * rise) * scale;
  for (let i = 0; i < surgeCount; i++) {
    const frac = (i / (surgeCount - 1)) * 2 - 1; // -1..1
    const sx = frac * surgeR * 0.85;
    const sy = 10 - (1 - Math.abs(frac)) * 16 * scale;
    const sr = (26 + 24 * rise) * scale * (1 - Math.abs(frac) * 0.25);
    const sGrad = ctx.createRadialGradient(sx, sy - sr * 0.2, sr * 0.15, sx, sy, sr);
    sGrad.addColorStop(0, heat > 0.25 ? `rgba(251, 146, 60, ${(0.55 * heat + 0.18).toFixed(2)})` : 'rgba(120, 113, 108, 0.72)');
    sGrad.addColorStop(0.55, 'rgba(68, 64, 60, 0.74)');
    sGrad.addColorStop(1, 'rgba(28, 25, 23, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.35, sr * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. RISING TURBULENT FIRE-AND-ASH COLUMN STEM (Dark soot shell + incandescent inner plasma veins)
  const stemSegs = 8;
  for (let s = 0; s < stemSegs; s++) {
    const f = s / (stemSegs - 1);
    const sy = 6 + capY * f;
    const sway = Math.sin(f * Math.PI * 2 + t * 5) * 4 * scale;
    const radiusX = stemW * (1.12 - Math.sin(f * Math.PI) * 0.42) * (1 + t * 0.12);
    const radiusY = (stemH / stemSegs) * 1.18 + 10 * scale;

    // Outer charred soot column billow
    const colGrad = ctx.createRadialGradient(
      sway,
      sy,
      radiusX * 0.15,
      sway,
      sy,
      radiusX * 1.15
    );
    colGrad.addColorStop(
      0,
      heat > 0.12
        ? `rgba(253, 186, 116, ${(0.88 * heat + 0.12).toFixed(2)})`
        : 'rgba(120, 113, 108, 0.78)'
    );
    colGrad.addColorStop(0.5, 'rgba(68, 64, 60, 0.85)');
    colGrad.addColorStop(1, 'rgba(24, 21, 19, 0)');
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.ellipse(sway, sy, radiusX * 1.15, radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bright molten convective core surging up inside the stem
  if (heat > 0.1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const innerStem = ctx.createLinearGradient(0, 8, 0, capY + 12);
    innerStem.addColorStop(0, `rgba(255, 255, 255, ${(0.75 * heat).toFixed(2)})`);
    innerStem.addColorStop(0.45, `rgba(253, 224, 71, ${(0.62 * heat).toFixed(2)})`);
    innerStem.addColorStop(0.85, `rgba(249, 115, 22, ${(0.48 * heat).toFixed(2)})`);
    innerStem.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = innerStem;
    ctx.beginPath();
    ctx.moveTo(-stemW * 0.48, 8);
    ctx.quadraticCurveTo(-stemW * 0.22, capY * 0.5, -stemW * 0.36, capY + 14);
    ctx.lineTo(stemW * 0.36, capY + 14);
    ctx.quadraticCurveTo(stemW * 0.22, capY * 0.5, stemW * 0.48, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 5. DUAL CONDENSATION WILSON VAPOR RINGS AROUND THE RISING STEM
  [
    { frac: 0.42, wMult: 1.75, alpha: 0.58 },
    { frac: 0.66, wMult: 2.25, alpha: 0.44 },
  ].forEach((ring) => {
    const rAlpha = ring.alpha * Math.max(0, 1 - t * 0.82);
    if (rAlpha <= 0.03) return;
    ctx.save();
    ctx.strokeStyle = `rgba(245, 245, 244, ${rAlpha.toFixed(2)})`;
    ctx.lineWidth = (7.5 - t * 3.5) * scale;
    ctx.beginPath();
    ctx.ellipse(
      0,
      capY * ring.frac,
      stemW * ring.wMult + rise * 34 * scale,
      (11 + rise * 7) * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  });

  // 6. VOLUMETRIC 14-LOBE BILLOWING TOROIDAL MUSHROOM CAP (Charcoal Folds + Internal Fire)
  // Back/outer dark soot silhouette puffs
  const outerLobes = [
    { ox: -capRx * 0.72, oy: 12 * scale, r: capRy * 0.7 },
    { ox: capRx * 0.72, oy: 12 * scale, r: capRy * 0.7 },
    { ox: -capRx * 0.56, oy: -capRy * 0.26, r: capRy * 0.78 },
    { ox: capRx * 0.56, oy: -capRy * 0.26, r: capRy * 0.78 },
    { ox: -capRx * 0.28, oy: -capRy * 0.56, r: capRy * 0.86 },
    { ox: capRx * 0.28, oy: -capRy * 0.56, r: capRy * 0.86 },
    { ox: 0, oy: -capRy * 0.66, r: capRy * 0.94 },
  ];

  for (let i = 0; i < outerLobes.length; i++) {
    const lb = outerLobes[i];
    const puffGrad = ctx.createRadialGradient(
      lb.ox,
      capY + lb.oy + lb.r * 0.32,
      lb.r * 0.12,
      lb.ox,
      capY + lb.oy,
      lb.r
    );
    puffGrad.addColorStop(
      0,
      heat > 0.16
        ? `rgba(234, 88, 12, ${(0.82 * heat + 0.15).toFixed(2)})`
        : 'rgba(87, 83, 78, 0.92)'
    );
    puffGrad.addColorStop(0.55, 'rgba(54, 49, 46, 0.94)');
    puffGrad.addColorStop(0.86, 'rgba(28, 25, 23, 0.9)');
    puffGrad.addColorStop(1, 'rgba(20, 17, 15, 0)');
    ctx.fillStyle = puffGrad;
    ctx.beginPath();
    ctx.arc(lb.ox, capY + lb.oy, lb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling incandescent inner toroidal ring billows (burning core peeking through folds)
  const innerLobes = [
    { ox: -capRx * 0.44, oy: 10 * scale, r: capRy * 0.62 },
    { ox: capRx * 0.44, oy: 10 * scale, r: capRy * 0.62 },
    { ox: -capRx * 0.22, oy: -capRy * 0.18, r: capRy * 0.68 },
    { ox: capRx * 0.22, oy: -capRy * 0.18, r: capRy * 0.68 },
    { ox: 0, oy: 8 * scale, r: capRy * 0.66 },
    { ox: 0, oy: -capRy * 0.34, r: capRy * 0.74 },
  ];

  for (let i = 0; i < innerLobes.length; i++) {
    const lb = innerLobes[i];
    const rollGrad = ctx.createRadialGradient(
      lb.ox,
      capY + lb.oy + lb.r * 0.28,
      lb.r * 0.08,
      lb.ox,
      capY + lb.oy,
      lb.r
    );
    if (heat > 0.25) {
      rollGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.9 * heat).toFixed(2)})`);
      rollGrad.addColorStop(0.42, `rgba(249, 115, 22, ${(0.85 * heat + 0.1).toFixed(2)})`);
      rollGrad.addColorStop(0.78, 'rgba(68, 64, 60, 0.85)');
      rollGrad.addColorStop(1, 'rgba(28, 25, 23, 0)');
    } else {
      rollGrad.addColorStop(0, `rgba(220, 38, 38, ${(0.45 * heat + 0.15).toFixed(2)})`);
      rollGrad.addColorStop(0.5, 'rgba(87, 83, 78, 0.86)');
      rollGrad.addColorStop(1, 'rgba(41, 37, 36, 0)');
    }
    ctx.fillStyle = rollGrad;
    ctx.beginPath();
    ctx.arc(lb.ox, capY + lb.oy, lb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. BLINDING WHITE-HOT THERMONUCLEAR FIREBALL FLASH (Early detonation core 0..0.48)
  if (t < 0.48) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fbAlpha = Math.pow(1 - t / 0.48, 1.35);
    const fbGrad = ctx.createRadialGradient(0, capY + 12 * scale, 4, 0, capY + 6 * scale, capRx * 0.85);
    fbGrad.addColorStop(0, `rgba(255, 255, 255, ${(fbAlpha * 0.96).toFixed(2)})`);
    fbGrad.addColorStop(0.32, `rgba(254, 240, 138, ${(fbAlpha * 0.84).toFixed(2)})`);
    fbGrad.addColorStop(0.68, `rgba(249, 115, 22, ${(fbAlpha * 0.5).toFixed(2)})`);
    fbGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = fbGrad;
    ctx.beginPath();
    ctx.ellipse(0, capY + 6 * scale, capRx * 0.88, capRy * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// ARTICULATED ZOMBIE HORDE (Walker, Runner, Tank, Giant Boss)
// ---------------------------------------------------------------------------
function drawZombie(
  ctx: CanvasRenderingContext2D,
  z: ZombieEntity,
  elapsed: number
) {
  const isBoss = z.kind === 'boss';
  const isTank = z.kind === 'tank';
  const isRunner = z.kind === 'runner';
  const scale = isBoss ? 2.15 : isTank ? 1.55 : isRunner ? 1.04 : 1.23;

  const wobbleSpeed = isRunner ? 11 : isBoss ? 3.5 : isTank ? 4.5 : 6.2;
  const sway = Math.sin(elapsed * wobbleSpeed + z.stridePhase);
  const armReach = Math.cos(elapsed * wobbleSpeed + z.stridePhase) * 3.5;

  ctx.save();
  ctx.translate(z.x, z.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(10, 8, 6, 0.58)';
  ctx.beginPath();
  ctx.ellipse(2, 10 * scale, 18 * scale, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isBoss) {
    const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
    aura.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
    aura.addColorStop(0.6, 'rgba(220, 38, 38, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.rotate(sway * 0.08);

  const skin =
    z.damageFlash > 0.18
      ? '#ffffff'
      : isBoss
      ? '#059669'
      : isTank
      ? '#047857'
      : isRunner
      ? '#a3e635'
      : '#10b981';
  const coat =
    z.damageFlash > 0.18
      ? '#fecaca'
      : isBoss
      ? '#1e293b'
      : isTank
      ? '#334155'
      : isRunner
      ? '#7f1d1d'
      : '#475569';

  ctx.strokeStyle = skin;
  ctx.lineWidth = isBoss ? 6.5 : isTank ? 5.5 : 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -10);
  ctx.lineTo(-22 - armReach, -8 + sway * 2);
  ctx.moveTo(-2, 10);
  ctx.lineTo(-21 + armReach, 9 - sway * 2);
  ctx.stroke();

  if (isBoss) {
    ctx.fillStyle = '#065f46';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1;
    [-10, 0, 10].forEach((sy) => {
      ctx.beginPath();
      ctx.moveTo(8, sy - 4);
      ctx.lineTo(22, sy);
      ctx.lineTo(8, sy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  ctx.fillStyle = coat;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(2, 0, isTank || isBoss ? 13 : 10, isTank || isBoss ? 16 : 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isTank) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-3, -16, 10, 6);
    ctx.fillRect(-3, 10, 10, 6);
  }

  ctx.fillStyle = skin;
  ctx.strokeStyle = '#064e3b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-3, 0, isBoss ? 10.5 : 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // A rounded face with two big eyes, looking towards the fence.
  const radius=isBoss?14:12;
  const face=ctx.createRadialGradient(-7,-6,1,-3,0,radius);
  face.addColorStop(0,z.damageFlash>.18?'white':'#ceff9d');
  face.addColorStop(1,skin);
  ctx.fillStyle=face;
  ctx.beginPath();ctx.arc(-3,0,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
  for(const x of [-9,0]){
    ctx.fillStyle='white';
    ctx.beginPath();ctx.arc(x,-2,4.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#0b2243';
    ctx.beginPath();ctx.arc(x-1,-2,2.75,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='white';
    ctx.beginPath();ctx.arc(x-1.7,-3,1,0,Math.PI*2);ctx.fill();
  }
  ctx.beginPath();ctx.arc(-5,3,4,.2,Math.PI-.2);ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillRect(-5,5,2.5,3);

  ctx.restore();

  if (!isBoss && (z.hp < z.maxHp || isTank)) {
    const barW = isTank ? 42 : 30;
    const barH = 4;
    const bx = -barW * 0.5;
    const by = -22 * scale - 6;
    const hpRatio = Math.max(0, Math.min(1, z.hp / z.maxHp));

    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
    ctx.fillRect(bx, by, barW * hpRatio, barH);
  }

  ctx.restore();
}
