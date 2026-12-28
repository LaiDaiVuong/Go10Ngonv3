// 60 FPS HiDPI Sunlit Lagoon Canvas Renderer for Bong Bóng
// Renders sunlit water-surface caustics, volumetric sunbeams, swaying seabed flora,
// 3-layer ambient micro-bubbles, iridescent thin-film soap bubbles, pop droplets,
// shockwave rings, and floating score popups.

export type BubblePaletteId = 'aqua' | 'rose' | 'lilac' | 'mint' | 'golden';

export interface BubbleEntity {
  id: number;
  word: string;
  typedIndex: number;
  // Normalized coordinates (x: 0..1, y: 1.12 -> -0.05)
  x: number;
  baseX: number;
  y: number;
  radius: number; // base radius in px
  speed: number; // normalized vertical speed per second
  wobbleAmp: number; // normalized horizontal sway amplitude
  wobbleFreq: number;
  wobblePhase: number;
  breathPhase: number;
  palette: BubblePaletteId;
  isGolden: boolean;
  hitPulse: number; // 0..1 squash bounce on correct keystroke
  errorPulse: number; // 0..1 red shake flash on wrong key
}

export interface DropletParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  hasHighlight: boolean;
}

export interface PopRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface FloatingScoreText {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number; // 0..1
  y: number; // 0..1
  layer: 0 | 1 | 2;
  radius: number;
  speed: number;
  wobblePhase: number;
  alpha: number;
}

export interface SurfaceSplash {
  x: number; // px
  progress: number; // 0..1
  color: string;
}

export interface BubbleRenderState {
  width: number;
  height: number;
  elapsed: number;
  escapeFlash: number; // 0..1 subtle crimson surface alert when a bubble escapes
  lockedBubbleId: number | null;
  bubbles: BubbleEntity[];
  droplets: DropletParticle[];
  rings: PopRing[];
  floatingTexts: FloatingScoreText[];
  ambientMotes: AmbientMote[];
  surfaceSplashes: SurfaceSplash[];
}

interface PaletteColors {
  coreFill: string;
  midFill: string;
  rimA: string;
  rimB: string;
  rimC: string;
  droplet: string;
  ring: string;
}

export const BUBBLE_PALETTES: Record<BubblePaletteId, PaletteColors> = {
  aqua: {
    coreFill: 'rgba(186, 230, 253, 0.14)',
    midFill: 'rgba(56, 189, 248, 0.24)',
    rimA: 'rgba(125, 211, 252, 0.88)',
    rimB: 'rgba(244, 114, 182, 0.58)',
    rimC: 'rgba(167, 243, 208, 0.72)',
    droplet: '#7dd3fc',
    ring: '#bae6fd',
  },
  rose: {
    coreFill: 'rgba(252, 231, 243, 0.15)',
    midFill: 'rgba(244, 114, 182, 0.22)',
    rimA: 'rgba(249, 168, 212, 0.88)',
    rimB: 'rgba(125, 211, 252, 0.62)',
    rimC: 'rgba(253, 230, 138, 0.68)',
    droplet: '#f9a8d4',
    ring: '#fbcfe8',
  },
  lilac: {
    coreFill: 'rgba(237, 233, 254, 0.15)',
    midFill: 'rgba(167, 139, 250, 0.24)',
    rimA: 'rgba(196, 181, 253, 0.88)',
    rimB: 'rgba(103, 232, 249, 0.62)',
    rimC: 'rgba(249, 168, 212, 0.65)',
    droplet: '#c4b5fd',
    ring: '#ddd6fe',
  },
  mint: {
    coreFill: 'rgba(209, 250, 229, 0.14)',
    midFill: 'rgba(52, 211, 153, 0.22)',
    rimA: 'rgba(110, 231, 183, 0.88)',
    rimB: 'rgba(125, 211, 252, 0.68)',
    rimC: 'rgba(254, 240, 138, 0.62)',
    droplet: '#6ee7b7',
    ring: '#a7f3d0',
  },
  golden: {
    coreFill: 'rgba(254, 249, 195, 0.20)',
    midFill: 'rgba(251, 191, 36, 0.30)',
    rimA: 'rgba(253, 224, 71, 0.95)',
    rimB: 'rgba(251, 146, 60, 0.78)',
    rimC: 'rgba(255, 255, 255, 0.92)',
    droplet: '#fde047',
    ring: '#fef08a',
  },
};

export function createAmbientMotes(count = 68): AmbientMote[] {
  const motes: AmbientMote[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const layer: 0 | 1 | 2 = r < 0.5 ? 0 : r < 0.82 ? 1 : 2;
    motes.push({
      x: Math.random(),
      y: Math.random(),
      layer,
      radius:
        layer === 0
          ? 1.5 + Math.random() * 2.2
          : layer === 1
          ? 3 + Math.random() * 3.5
          : 5.5 + Math.random() * 4.5,
      speed: layer === 0 ? 0.015 : layer === 1 ? 0.032 : 0.056,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: layer === 0 ? 0.16 : layer === 1 ? 0.22 : 0.28,
    });
  }
  return motes;
}

export function renderBubbleScene(
  ctx: CanvasRenderingContext2D,
  state: BubbleRenderState
) {
  const { width, height, elapsed } = state;
  if (width <= 0 || height <= 0) return;

  ctx.save();

  // =========================================================================
  // LAYER 1: SUNLIT OCEANIC LAGOON GRADIENT (60% Calm Dominant Field)
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0ea5e9');
  bgGrad.addColorStop(0.16, '#0284c7');
  bgGrad.addColorStop(0.48, '#0369a1');
  bgGrad.addColorStop(0.8, '#0c4a6e');
  bgGrad.addColorStop(1, '#082f49');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle sunlit surface glow pool centered slightly left-of-top
  const sunGlow = ctx.createRadialGradient(
    width * 0.48,
    -height * 0.08,
    20,
    width * 0.48,
    height * 0.04,
    Math.max(width * 0.65, height * 0.55)
  );
  sunGlow.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
  sunGlow.addColorStop(0.38, 'rgba(125, 211, 252, 0.16)');
  sunGlow.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // =========================================================================
  // LAYER 2: VOLUMETRIC SUNBEAMS (SOFT CAUSTIC GOD RAYS)
  // =========================================================================
  drawSunbeams(ctx, width, height, elapsed);

  // =========================================================================
  // LAYER 3: DISTANT SWAYING SEABED CORAL & KELP SILHOUETTES
  // =========================================================================
  drawSeabedSilhouette(ctx, width, height, elapsed);

  // =========================================================================
  // LAYER 4: AMBIENT PARALLAX MICRO-BUBBLES
  // =========================================================================
  for (let i = 0; i < state.ambientMotes.length; i++) {
    const m = state.ambientMotes[i];
    const mx = m.x * width + Math.sin(elapsed * (0.9 + m.layer * 0.35) + m.wobblePhase) * (6 + m.layer * 5);
    const my = m.y * height;

    ctx.save();
    ctx.globalAlpha = m.alpha;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = m.layer === 2 ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.arc(mx, my, m.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (m.radius >= 3.2) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(mx - m.radius * 0.32, my - m.radius * 0.32, m.radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // LAYER 5: SHIMMERING WATER SURFACE BOUNDARY AT TOP
  // =========================================================================
  drawWaterSurface(ctx, width, elapsed, state.escapeFlash, state.surfaceSplashes);

  // =========================================================================
  // LAYER 6: ACTIVE IRIDESCENT WORD BUBBLES (locked drawn last on top)
  // =========================================================================
  const ordered = [...state.bubbles].sort((a, b) => {
    if (a.id === state.lockedBubbleId) return 1;
    if (b.id === state.lockedBubbleId) return -1;
    return a.radius - b.radius;
  });

  for (let i = 0; i < ordered.length; i++) {
    const b = ordered[i];
    const isLocked = b.id === state.lockedBubbleId;
    drawIridescentBubble(ctx, b, width, height, elapsed, isLocked);
  }

  // =========================================================================
  // LAYER 7: POP SHOCKWAVE RINGS, WATER DROPLETS & FLOATING SCORE POPUPS
  // =========================================================================
  for (let i = 0; i < state.rings.length; i++) {
    const r = state.rings[i];
    const t = r.life / r.maxLife;
    const alpha = Math.pow(1 - t, 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, r.lineWidth * (1 - t * 0.7));
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < state.droplets.length; i++) {
    const d = state.droplets[i];
    const t = d.life / d.maxLife;
    const alpha = Math.max(0, 1 - t * t);
    const rad = Math.max(0.8, d.radius * (1 - t * 0.45));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
    ctx.fill();

    if (d.hasHighlight && rad > 1.8) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(d.x - rad * 0.3, d.y - rad * 0.3, rad * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (let i = 0; i < state.floatingTexts.length; i++) {
    const ft = state.floatingTexts[i];
    const t = ft.life / ft.maxLife;
    const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
    const riseY = ft.y - t * 44;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 20px "Chakra Petch", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(8, 47, 73, 0.75)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, riseY);

    if (ft.subtext) {
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(ft.subtext, ft.x, riseY + 18);
    }
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// VOLUMETRIC SUNBEAMS
// ---------------------------------------------------------------------------
function drawSunbeams(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number
) {
  const beams = [
    { xPct: 0.18, topW: 65, botW: 190, drift: 0.22, alpha: 0.075 },
    { xPct: 0.38, topW: 95, botW: 250, drift: 0.17, alpha: 0.095 },
    { xPct: 0.56, topW: 80, botW: 220, drift: 0.25, alpha: 0.08 },
    { xPct: 0.77, topW: 70, botW: 195, drift: 0.19, alpha: 0.065 },
  ];

  ctx.save();
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const sway = Math.sin(elapsed * b.drift + i * 1.9) * 32;
    const pulse = 0.8 + 0.2 * Math.sin(elapsed * 0.55 + i * 2.4);
    const xTop = width * b.xPct + sway;
    const xBot = xTop + width * 0.08 + sway * 0.4;

    const grad = ctx.createLinearGradient(xTop, 0, xBot, height * 0.85);
    grad.addColorStop(0, `rgba(224, 242, 254, ${(b.alpha * pulse).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(125, 211, 252, ${(b.alpha * 0.45 * pulse).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(xTop - b.topW * 0.5, 0);
    ctx.lineTo(xTop + b.topW * 0.5, 0);
    ctx.lineTo(xBot + b.botW * 0.5, height * 0.9);
    ctx.lineTo(xBot - b.botW * 0.5, height * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SUBTLE SEABED REEF & SWAYING KELP SILHOUETTES
// ---------------------------------------------------------------------------
function drawSeabedSilhouette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number
) {
  ctx.save();

  // Far seabed ridge
  ctx.fillStyle = 'rgba(7, 37, 60, 0.65)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.93);
  ctx.quadraticCurveTo(width * 0.22, height * 0.87, width * 0.45, height * 0.92);
  ctx.quadraticCurveTo(width * 0.72, height * 0.97, width, height * 0.89);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Gentle swaying aquatic kelp fronds at left & right edges (unobtrusive framing)
  const kelpPositions = [0.06, 0.11, 0.16, 0.84, 0.9, 0.95];
  for (let i = 0; i < kelpPositions.length; i++) {
    const kx = width * kelpPositions[i];
    const kh = 56 + (i % 3) * 28;
    const sway = Math.sin(elapsed * 1.15 + i * 1.3) * 14;
    ctx.strokeStyle = 'rgba(12, 74, 110, 0.72)';
    ctx.lineWidth = 5 - (i % 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, height + 4);
    ctx.quadraticCurveTo(kx + sway * 0.5, height - kh * 0.5, kx + sway, height - kh);
    ctx.stroke();
  }

  // Near seabed ridge
  ctx.fillStyle = 'rgba(5, 29, 48, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.96);
  ctx.quadraticCurveTo(width * 0.3, height * 0.92, width * 0.58, height * 0.965);
  ctx.quadraticCurveTo(width * 0.82, height * 0.99, width, height * 0.945);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// TOP SHIMMERING WATER SURFACE & ESCAPE SPLASHES
// ---------------------------------------------------------------------------
function drawWaterSurface(
  ctx: CanvasRenderingContext2D,
  width: number,
  elapsed: number,
  escapeFlash: number,
  splashes: SurfaceSplash[]
) {
  ctx.save();

  // Subtle translucent ripple ribbon along top edge
  const surfaceY = 14;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= width; x += 28) {
    const wave =
      Math.sin(x * 0.015 + elapsed * 2.2) * 3.5 +
      Math.cos(x * 0.028 - elapsed * 1.5) * 2;
    ctx.lineTo(x, surfaceY + wave);
  }
  ctx.lineTo(width, 0);
  ctx.closePath();

  const surfGrad = ctx.createLinearGradient(0, 0, 0, 26);
  surfGrad.addColorStop(
    0,
    escapeFlash > 0.05
      ? `rgba(251, 113, 133, ${(0.25 + escapeFlash * 0.35).toFixed(2)})`
      : 'rgba(224, 242, 254, 0.42)'
  );
  surfGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = surfGrad;
  ctx.fill();

  // Bright surface refraction crest line
  ctx.beginPath();
  for (let x = 0; x <= width; x += 24) {
    const wave =
      Math.sin(x * 0.015 + elapsed * 2.2) * 3.5 +
      Math.cos(x * 0.028 - elapsed * 1.5) * 2;
    if (x === 0) ctx.moveTo(x, surfaceY + wave);
    else ctx.lineTo(x, surfaceY + wave);
  }
  ctx.strokeStyle =
    escapeFlash > 0.05
      ? `rgba(253, 164, 175, ${(0.45 + escapeFlash * 0.5).toFixed(2)})`
      : 'rgba(224, 242, 254, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Escape surface splashes
  for (let i = 0; i < splashes.length; i++) {
    const sp = splashes[i];
    const alpha = Math.max(0, 1 - sp.progress);
    const rx = 18 + sp.progress * 68;
    const ry = 5 + sp.progress * 10;
    ctx.strokeStyle = sp.color;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 2.4 * (1 - sp.progress * 0.6);
    ctx.beginPath();
    ctx.ellipse(sp.x, surfaceY + 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// IRIDESCENT 2.5D THIN-FILM SOAP / WATER BUBBLE
// ---------------------------------------------------------------------------
function drawIridescentBubble(
  ctx: CanvasRenderingContext2D,
  b: BubbleEntity,
  width: number,
  height: number,
  elapsed: number,
  isLocked: boolean
) {
  const px = b.x * width;
  const py = b.y * height;
  const pal = BUBBLE_PALETTES[b.palette];
  const nearSurface = b.y < 0.22;

  // Organic breathing wobble + keystroke bounce squash/stretch
  const breath = Math.sin(elapsed * 2.8 + b.breathPhase) * 0.032;
  const pulseBoost = b.hitPulse * 0.11;
  const scaleX = (1 + breath + pulseBoost) * (isLocked ? 1.07 : 1);
  const scaleY = (1 - breath + pulseBoost * 0.85) * (isLocked ? 1.07 : 1);
  const r = b.radius;

  // Gentle error shake offset if player mistyped on this locked bubble
  const shakeX = b.errorPulse > 0 ? Math.sin(elapsed * 55) * b.errorPulse * 6 : 0;

  ctx.save();
  ctx.translate(px + shakeX, py);

  // Danger halo when approaching top water surface
  if (nearSurface) {
    const urgency = 0.5 + 0.5 * Math.sin(elapsed * 11);
    const dangerGrad = ctx.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.38);
    dangerGrad.addColorStop(0, 'rgba(251, 113, 133, 0)');
    dangerGrad.addColorStop(0.65, `rgba(251, 113, 133, ${(0.28 + urgency * 0.22).toFixed(2)})`);
    dangerGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = dangerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden bonus soft radiance
  if (b.isGolden) {
    const goldHalo = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.42);
    goldHalo.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
    goldHalo.addColorStop(0.6, 'rgba(251, 191, 36, 0.12)');
    goldHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = goldHalo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.scale(scaleX, scaleY);

  // 1. Translucent refractive glass/soap body
  const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.08, 0, 0, r);
  bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  bodyGrad.addColorStop(0.55, pal.coreFill);
  bodyGrad.addColorStop(0.84, pal.midFill);
  bodyGrad.addColorStop(1, pal.rimA);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // 2. Iridescent thin-film interference rim sweep (rotates subtly as bubble floats)
  const rimAngle = elapsed * 0.55 + b.breathPhase;
  const rx1 = Math.cos(rimAngle) * r;
  const ry1 = Math.sin(rimAngle) * r;
  const rimGrad = ctx.createLinearGradient(-rx1, -ry1, rx1, ry1);
  rimGrad.addColorStop(0, pal.rimA);
  rimGrad.addColorStop(0.5, pal.rimB);
  rimGrad.addColorStop(1, pal.rimC);

  ctx.strokeStyle = b.errorPulse > 0.15 ? 'rgba(251, 113, 133, 0.95)' : rimGrad;
  ctx.lineWidth = isLocked ? 3.2 : 2.1;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.8, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Inner caustic lower crescent reflection (warm light bouncing up from lagoon)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, Math.PI * 0.14, Math.PI * 0.72);
  ctx.strokeStyle = b.isGolden
    ? 'rgba(254, 240, 138, 0.65)'
    : 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // 4. Primary glossy upper-left specular window highlight
  ctx.save();
  ctx.rotate(-0.62);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.62, r * 0.28, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Secondary tiny pinpoint specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.46, r * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Crisp Target-Lock Progress Arc when typing this bubble
  if (isLocked && b.word.length > 0) {
    const progress = b.typedIndex / b.word.length;
    ctx.save();
    // Subtle full guide ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Active emerald/gold completion arc
    ctx.strokeStyle = b.isGolden ? '#fde047' : '#34d399';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}
