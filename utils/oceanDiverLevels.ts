export type OceanZoneId = 'reef' | 'emerald' | 'abyss' | 'volcanic';

export interface OceanObstacleSpec {
  /** World X distance along the canyon (starting from x = 0 at spawn) */
  x: number;
  kind: 'coral_bottom' | 'coral_top' | 'coral_gate' | 'jellyfish' | 'mine';
  /** Vertical center Y for jellyfish/mine/gate-gap, or tip height for single spires */
  y: number;
  /** Gap half-height for coral_gate, or hazard radius for jellyfish/mine */
  size: number;
  /** Optional bobbing amplitude & speed for animated jellyfish/mines */
  bobAmp?: number;
  bobSpeed?: number;
  phase?: number;
}

export interface OceanPearlSpec {
  x: number;
  y: number;
  kind: 'pearl' | 'golden_pearl' | 'boost_ring';
}

export interface OceanStageSpec {
  id: number;
  title: string;
  zone: OceanZoneId;
  zoneLabel: string;
  /** Forward swim speed in world units/sec */
  swimSpeed: number;
  /** Total distance to the sunken Treasure Archway */
  length: number;
  obstacles: OceanObstacleSpec[];
  pearls: OceanPearlSpec[];
  /** Number of pearls needed for high star rating */
  targetPearls: number;
}

export const OCEAN_ZONE_TABS: Array<{
  id: OceanZoneId;
  shortLabel: string;
  fullLabel: string;
  range: string;
}> = [
  { id: 'reef', shortLabel: 'San Hô', fullLabel: 'Rạn San Hô Ánh Nắng', range: '1–3' },
  { id: 'emerald', shortLabel: 'Hang Ngọc', fullLabel: 'Hang Động Ngọc Lục Bảo', range: '4–6' },
  { id: 'abyss', shortLabel: 'Rừng Sứa', fullLabel: 'Rừng Sứa Phát Quang', range: '7–9' },
  { id: 'volcanic', shortLabel: 'Dung Nham', fullLabel: 'Hẻm Núi Dung Nham Sâu', range: '10–12' },
];

export const OCEAN_ZONE_ORDER: OceanZoneId[] = ['reef', 'emerald', 'abyss', 'volcanic'];

export const DIVE_MIN_Y = -4.2;
export const DIVE_MAX_Y = 4.2;

/** Deterministic pseudo-random helper so every stage layout is handcrafted & repeatable */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface StagePatternConfig {
  id: number;
  title: string;
  zone: OceanZoneId;
  zoneLabel: string;
  swimSpeed: number;
  length: number;
  waveFreq: number;
  waveAmp: number;
  gateGapHalf: number;
  gateEvery: number;
  jellyCount: number;
  mineCount: number;
  ringEvery: number;
  seed: number;
}

/** Generate a relaxed, guaranteed-fair 3D ocean course tailored to scroll-wheel training */
function buildStage(cfg: StagePatternConfig): OceanStageSpec {
  const rand = seeded(cfg.seed);
  const obstacles: OceanObstacleSpec[] = [];
  const pearls: OceanPearlSpec[] = [];

  // Smooth safe path curve y(x) that guides the player through unhurried scroll-up & scroll-down rhythms
  const safePathY = (x: number): number => {
    const t = x / cfg.length;
    const primary = Math.sin(t * Math.PI * 2 * cfg.waveFreq + cfg.id * 0.9) * cfg.waveAmp;
    const secondary =
      Math.cos(t * Math.PI * 2 * (cfg.waveFreq * 0.5) + cfg.id * 1.7) * (cfg.waveAmp * 0.3);
    return Math.max(-2.85, Math.min(2.85, primary + secondary));
  };

  // Place pearls & golden boost rings along the undulating scroll-training sine ribbon
  const pearlStep = 5.0;
  let pearlIdx = 0;
  for (let x = 15; x <= cfg.length - 12; x += pearlStep) {
    const py = safePathY(x);
    pearlIdx++;
    if (cfg.ringEvery > 0 && pearlIdx % cfg.ringEvery === 0) {
      pearls.push({ x, y: py, kind: 'boost_ring' });
    } else if (pearlIdx % 5 === 0) {
      pearls.push({ x, y: py, kind: 'golden_pearl' });
    } else {
      pearls.push({ x, y: py, kind: 'pearl' });
    }
  }

  // Place generous coral gates & spires framing the safe curve
  const gateSpacing = cfg.gateEvery;
  let gateIndex = 0;
  for (let x = 24; x <= cfg.length - 18; x += gateSpacing) {
    const gapY = safePathY(x);
    gateIndex++;
    if (cfg.id <= 2 && gateIndex % 2 === 1) {
      // Gentle intro: alternate single top/bottom spires first
      if (gapY >= 0) {
        obstacles.push({
          x,
          kind: 'coral_bottom',
          y: gapY - cfg.gateGapHalf - 0.55,
          size: 0.9,
        });
      } else {
        obstacles.push({
          x,
          kind: 'coral_top',
          y: gapY + cfg.gateGapHalf + 0.55,
          size: 0.9,
        });
      }
    } else {
      obstacles.push({
        x,
        kind: 'coral_gate',
        y: gapY,
        size: cfg.gateGapHalf,
      });
    }
  }

  // Add floating bioluminescent jellyfish well clear of the safe lane
  for (let j = 0; j < cfg.jellyCount; j++) {
    const frac = (j + 0.65) / (cfg.jellyCount + 0.45);
    const x = 22 + frac * (cfg.length - 40);
    const pathY = safePathY(x);
    const placeAbove = pathY < 0.2;
    const jy = placeAbove
      ? Math.min(3.5, pathY + 2.85 + rand() * 0.65)
      : Math.max(-3.5, pathY - 2.85 - rand() * 0.65);
    obstacles.push({
      x,
      kind: 'jellyfish',
      y: jy,
      size: 0.72,
      bobAmp: 0.35 + rand() * 0.3,
      bobSpeed: 1.15 + rand() * 0.7,
      phase: rand() * Math.PI * 2,
    });
  }

  // Add deep-sea mines in later zones well outside the safe corridor
  for (let m = 0; m < cfg.mineCount; m++) {
    const frac = (m + 0.5) / (cfg.mineCount + 0.4);
    const x = 30 + frac * (cfg.length - 50);
    const pathY = safePathY(x);
    const placeBelow = pathY > -0.2;
    const my = placeBelow
      ? Math.max(-3.45, pathY - 2.75 - rand() * 0.5)
      : Math.min(3.45, pathY + 2.75 + rand() * 0.5);
    obstacles.push({
      x,
      kind: 'mine',
      y: my,
      size: 0.68,
      bobAmp: 0.22 + rand() * 0.25,
      bobSpeed: 1.0 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
    });
  }

  return {
    id: cfg.id,
    title: cfg.title,
    zone: cfg.zone,
    zoneLabel: cfg.zoneLabel,
    swimSpeed: cfg.swimSpeed,
    length: cfg.length,
    obstacles,
    pearls,
    targetPearls: Math.max(8, Math.floor(pearls.length * 0.65)),
  };
}

/** Smooth continuous path curve for Endless Mode (never repeats abruptly) */
export function endlessPathY(x: number): number {
  const wave1 = Math.sin(x * 0.048) * 1.95;
  const wave2 = Math.cos(x * 0.023 + 1.3) * 0.85;
  return Math.max(-2.8, Math.min(2.8, wave1 + wave2));
}

/** Stream the next relaxed chunk of pearls, rings, corals, jellyfish & mines for Endless Mode */
export function generateEndlessChunk(
  chunkIndex: number,
  startX: number,
  chunkLength = 26
): { obstacles: OceanObstacleSpec[]; pearls: OceanPearlSpec[] } {
  const rand = seeded(9001 + chunkIndex * 373);
  const obstacles: OceanObstacleSpec[] = [];
  const pearls: OceanPearlSpec[] = [];

  // Gentle pearl ribbon following the smooth scroll wave
  const pearlStep = 5.2;
  for (let localX = 0; localX < chunkLength - 0.5; localX += pearlStep) {
    const x = startX + localX;
    const py = endlessPathY(x);
    const stepNum = Math.round(x / pearlStep);
    if (stepNum > 0 && stepNum % 9 === 0) {
      pearls.push({ x, y: py, kind: 'boost_ring' });
    } else if (stepNum % 5 === 0) {
      pearls.push({ x, y: py, kind: 'golden_pearl' });
    } else {
      pearls.push({ x, y: py, kind: 'pearl' });
    }
  }

  // Gentle progression: spacious coral gap narrows only very slightly over long runs
  const gapHalf = Math.max(2.15, 2.65 - chunkIndex * 0.015);
  const gateX = startX + chunkLength * 0.45;
  const gapY = endlessPathY(gateX);

  if (chunkIndex % 3 === 0) {
    // Open single spire for relaxing variety
    if (gapY >= 0) {
      obstacles.push({
        x: gateX,
        kind: 'coral_bottom',
        y: gapY - gapHalf - 0.45,
        size: 0.9,
      });
    } else {
      obstacles.push({
        x: gateX,
        kind: 'coral_top',
        y: gapY + gapHalf + 0.45,
        size: 0.9,
      });
    }
  } else {
    obstacles.push({
      x: gateX,
      kind: 'coral_gate',
      y: gapY,
      size: gapHalf,
    });
  }

  // Occasional gentle jellyfish or mine safely off-lane
  const hazardX = startX + chunkLength * 0.85;
  const hazPathY = endlessPathY(hazardX);
  const placeAbove = hazPathY < 0.1;
  const hy = placeAbove
    ? Math.min(3.5, hazPathY + 2.85 + rand() * 0.55)
    : Math.max(-3.5, hazPathY - 2.85 - rand() * 0.55);

  if (chunkIndex >= 1 && chunkIndex % 2 === 1) {
    obstacles.push({
      x: hazardX,
      kind: 'jellyfish',
      y: hy,
      size: 0.7,
      bobAmp: 0.32 + rand() * 0.25,
      bobSpeed: 1.1 + rand() * 0.6,
      phase: rand() * Math.PI * 2,
    });
  } else if (chunkIndex >= 4 && chunkIndex % 4 === 0) {
    obstacles.push({
      x: hazardX,
      kind: 'mine',
      y: hy,
      size: 0.66,
      bobAmp: 0.22 + rand() * 0.2,
      bobSpeed: 1.0 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    });
  }

  return { obstacles, pearls };
}

export const OCEAN_STAGES: OceanStageSpec[] = [
  // ZONE 1: RẠN SAN HÔ ÁNH NẮNG (Màn 1–3) — Chậm rãi, làm quen cuộn chuột
  buildStage({
    id: 1,
    title: 'Làn Nước Trong',
    zone: 'reef',
    zoneLabel: 'Rạn San Hô Ánh Nắng',
    swimSpeed: 4.6,
    length: 120,
    waveFreq: 1.4,
    waveAmp: 1.85,
    gateGapHalf: 2.65,
    gateEvery: 28,
    jellyCount: 1,
    mineCount: 0,
    ringEvery: 7,
    seed: 101,
  }),
  buildStage({
    id: 2,
    title: 'Vòm San Hô Đỏ',
    zone: 'reef',
    zoneLabel: 'Rạn San Hô Ánh Nắng',
    swimSpeed: 4.9,
    length: 135,
    waveFreq: 1.8,
    waveAmp: 2.1,
    gateGapHalf: 2.55,
    gateEvery: 26,
    jellyCount: 2,
    mineCount: 0,
    ringEvery: 7,
    seed: 202,
  }),
  buildStage({
    id: 3,
    title: 'Dòng Hải Lưu Vàng',
    zone: 'reef',
    zoneLabel: 'Rạn San Hô Ánh Nắng',
    swimSpeed: 5.2,
    length: 148,
    waveFreq: 2.2,
    waveAmp: 2.3,
    gateGapHalf: 2.45,
    gateEvery: 25,
    jellyCount: 3,
    mineCount: 0,
    ringEvery: 6,
    seed: 303,
  }),

  // ZONE 2: HANG ĐỘNG NGỌC LỤC BẢO (Màn 4–6)
  buildStage({
    id: 4,
    title: 'Cửa Hang Ngọc',
    zone: 'emerald',
    zoneLabel: 'Hang Động Ngọc Lục Bảo',
    swimSpeed: 5.5,
    length: 155,
    waveFreq: 2.4,
    waveAmp: 2.4,
    gateGapHalf: 2.4,
    gateEvery: 24,
    jellyCount: 3,
    mineCount: 1,
    ringEvery: 6,
    seed: 404,
  }),
  buildStage({
    id: 5,
    title: 'Nhũ Đá Pha Lê',
    zone: 'emerald',
    zoneLabel: 'Hang Động Ngọc Lục Bảo',
    swimSpeed: 5.8,
    length: 165,
    waveFreq: 2.7,
    waveAmp: 2.5,
    gateGapHalf: 2.35,
    gateEvery: 23.5,
    jellyCount: 4,
    mineCount: 2,
    ringEvery: 6,
    seed: 505,
  }),
  buildStage({
    id: 6,
    title: 'Mê Cung Lục Bảo',
    zone: 'emerald',
    zoneLabel: 'Hang Động Ngọc Lục Bảo',
    swimSpeed: 6.1,
    length: 175,
    waveFreq: 3.0,
    waveAmp: 2.6,
    gateGapHalf: 2.3,
    gateEvery: 23,
    jellyCount: 4,
    mineCount: 2,
    ringEvery: 5,
    seed: 606,
  }),

  // ZONE 3: RỪNG SỨA PHÁT QUANG (Màn 7–9)
  buildStage({
    id: 7,
    title: 'Đèn Lồng Đại Dương',
    zone: 'abyss',
    zoneLabel: 'Rừng Sứa Phát Quang',
    swimSpeed: 6.3,
    length: 180,
    waveFreq: 3.1,
    waveAmp: 2.65,
    gateGapHalf: 2.26,
    gateEvery: 23,
    jellyCount: 6,
    mineCount: 2,
    ringEvery: 6,
    seed: 707,
  }),
  buildStage({
    id: 8,
    title: 'Vũ Điệu Sứa Hồng',
    zone: 'abyss',
    zoneLabel: 'Rừng Sứa Phát Quang',
    swimSpeed: 6.6,
    length: 190,
    waveFreq: 3.4,
    waveAmp: 2.7,
    gateGapHalf: 2.22,
    gateEvery: 22.5,
    jellyCount: 7,
    mineCount: 2,
    ringEvery: 5,
    seed: 808,
  }),
  buildStage({
    id: 9,
    title: 'Đền Thờ Atlantis',
    zone: 'abyss',
    zoneLabel: 'Rừng Sứa Phát Quang',
    swimSpeed: 6.9,
    length: 198,
    waveFreq: 3.6,
    waveAmp: 2.75,
    gateGapHalf: 2.18,
    gateEvery: 22,
    jellyCount: 7,
    mineCount: 3,
    ringEvery: 5,
    seed: 909,
  }),

  // ZONE 4: HẺM NÚI DUNG NHAM SÂU (Màn 10–12)
  buildStage({
    id: 10,
    title: 'Mạch Nóng Đáy Biển',
    zone: 'volcanic',
    zoneLabel: 'Hẻm Núi Dung Nham Sâu',
    swimSpeed: 7.1,
    length: 205,
    waveFreq: 3.8,
    waveAmp: 2.8,
    gateGapHalf: 2.15,
    gateEvery: 22,
    jellyCount: 6,
    mineCount: 4,
    ringEvery: 5,
    seed: 1010,
  }),
  buildStage({
    id: 11,
    title: 'Khe Nứt Hỏa Thạch',
    zone: 'volcanic',
    zoneLabel: 'Hẻm Núi Dung Nham Sâu',
    swimSpeed: 7.4,
    length: 215,
    waveFreq: 4.0,
    waveAmp: 2.8,
    gateGapHalf: 2.12,
    gateEvery: 21.5,
    jellyCount: 7,
    mineCount: 4,
    ringEvery: 5,
    seed: 1111,
  }),
  buildStage({
    id: 12,
    title: 'Kho Báu Vực Thẳm',
    zone: 'volcanic',
    zoneLabel: 'Hẻm Núi Dung Nham Sâu',
    swimSpeed: 7.7,
    length: 225,
    waveFreq: 4.2,
    waveAmp: 2.85,
    gateGapHalf: 2.08,
    gateEvery: 21,
    jellyCount: 8,
    mineCount: 5,
    ringEvery: 5,
    seed: 1212,
  }),
];
