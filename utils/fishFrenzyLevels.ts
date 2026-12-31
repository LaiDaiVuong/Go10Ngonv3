export type ReefBiomeId = 'sunlit_reef' | 'emerald_lagoon' | 'coral_canyon' | 'abyssal_glow';

export type FishTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const MAX_FISH_TIER: FishTier = 10;
export const ALL_FISH_TIERS: FishTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export interface ReefBiomeTheme {
  id: ReefBiomeId;
  shortName: string;
  waterTop: string;
  waterMid: string;
  waterBottom: string;
  fogHex: number;
  fogDensity: number;
  sunLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  rimLightHex: number;
  sandHex: number;
  coralPalette: [number, number, number];
  kelpHex: number;
}

export const REEF_BIOME_THEMES: Record<ReefBiomeId, ReefBiomeTheme> = {
  sunlit_reef: {
    id: 'sunlit_reef',
    shortName: 'I · RẠN SAN HÔ NẮNG',
    waterTop: '#0c5b7c',
    waterMid: '#083b59',
    waterBottom: '#052238',
    fogHex: 0x093c58,
    fogDensity: 0.0155,
    sunLightHex: 0xfff0d4,
    hemiSkyHex: 0x5eead4,
    hemiGroundHex: 0x164e63,
    rimLightHex: 0x38bdf8,
    sandHex: 0xd4b98c,
    coralPalette: [0xe85d75, 0xf59e0b, 0xec4899],
    kelpHex: 0x15803d,
  },
  emerald_lagoon: {
    id: 'emerald_lagoon',
    shortName: 'II · VỊNH NGỌC BÍCH',
    waterTop: '#0b615d',
    waterMid: '#074042',
    waterBottom: '#042329',
    fogHex: 0x084244,
    fogDensity: 0.016,
    sunLightHex: 0xe6fff2,
    hemiSkyHex: 0x6ee7b7,
    hemiGroundHex: 0x11453e,
    rimLightHex: 0x2dd4bf,
    sandHex: 0xbec99c,
    coralPalette: [0xf97316, 0x14b8a6, 0xf43f5e],
    kelpHex: 0x0f766e,
  },
  coral_canyon: {
    id: 'coral_canyon',
    shortName: 'III · HẺM SAN HÔ ĐỎ',
    waterTop: '#16456e',
    waterMid: '#122b52',
    waterBottom: '#0b1836',
    fogHex: 0x122b50,
    fogDensity: 0.0165,
    sunLightHex: 0xffd7b5,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x281e42,
    rimLightHex: 0xfb7185,
    sandHex: 0xb39684,
    coralPalette: [0xf43f5e, 0xa855f7, 0xf59e0b],
    kelpHex: 0x1e6b58,
  },
  abyssal_glow: {
    id: 'abyssal_glow',
    shortName: 'IV · VỰC THẲM HUYỀN BÍ',
    waterTop: '#0e284d',
    waterMid: '#091836',
    waterBottom: '#040b1d',
    fogHex: 0x081834,
    fogDensity: 0.017,
    sunLightHex: 0xcbe8ff,
    hemiSkyHex: 0x60a5fa,
    hemiGroundHex: 0x111836,
    rimLightHex: 0x22d3ee,
    sandHex: 0x6d7d96,
    coralPalette: [0x06b6d4, 0x8b5cf6, 0xec4899],
    kelpHex: 0x0e7490,
  },
};

export const REEF_BIOME_ORDER: ReefBiomeId[] = [
  'sunlit_reef',
  'emerald_lagoon',
  'coral_canyon',
  'abyssal_glow',
];

export type FishStripeStyle =
  | 'neon'
  | 'clown'
  | 'butterfly'
  | 'angel'
  | 'puffer'
  | 'lionfish'
  | 'manta'
  | 'swordfish'
  | 'shark'
  | 'orca';

export interface FishSpeciesSpec {
  tier: FishTier;
  name: string;
  bodyScale: number;
  collisionRadius: number;
  baseSpeed: number;
  points: number;
  growthValue: number;
  primaryHex: number;
  secondaryHex: number;
  finHex: number;
  bellyHex: number;
  stripeStyle: FishStripeStyle;
}

export const FISH_SPECIES: Record<FishTier, FishSpeciesSpec> = {
  1: {
    tier: 1,
    name: 'Cá Neon',
    bodyScale: 0.44,
    collisionRadius: 0.44,
    baseSpeed: 3.7,
    points: 20,
    growthValue: 10,
    primaryHex: 0x38bdf8,
    secondaryHex: 0x0284c7,
    finHex: 0x7dd3fc,
    bellyHex: 0xe0f2fe,
    stripeStyle: 'neon',
  },
  2: {
    tier: 2,
    name: 'Cá Hề',
    bodyScale: 0.62,
    collisionRadius: 0.6,
    baseSpeed: 4.0,
    points: 45,
    growthValue: 16,
    primaryHex: 0xf97316,
    secondaryHex: 0xf8fafc,
    finHex: 0xfb923c,
    bellyHex: 0xffedd5,
    stripeStyle: 'clown',
  },
  3: {
    tier: 3,
    name: 'Cá Bướm Vàng',
    bodyScale: 0.82,
    collisionRadius: 0.78,
    baseSpeed: 4.3,
    points: 80,
    growthValue: 24,
    primaryHex: 0xfacc15,
    secondaryHex: 0x1e293b,
    finHex: 0xfde047,
    bellyHex: 0xfef9c3,
    stripeStyle: 'butterfly',
  },
  4: {
    tier: 4,
    name: 'Cá Thần Tiên',
    bodyScale: 1.02,
    collisionRadius: 0.94,
    baseSpeed: 4.5,
    points: 125,
    growthValue: 34,
    primaryHex: 0x2563eb,
    secondaryHex: 0xfbbf24,
    finHex: 0x60a5fa,
    bellyHex: 0xdbeafe,
    stripeStyle: 'angel',
  },
  5: {
    tier: 5,
    name: 'Cá Nóc Ngọc',
    bodyScale: 1.24,
    collisionRadius: 1.12,
    baseSpeed: 4.7,
    points: 185,
    growthValue: 46,
    primaryHex: 0x10b981,
    secondaryHex: 0x065f46,
    finHex: 0x34d399,
    bellyHex: 0xd1fae5,
    stripeStyle: 'puffer',
  },
  6: {
    tier: 6,
    name: 'Cá Sư Tử Đỏ',
    bodyScale: 1.48,
    collisionRadius: 1.28,
    baseSpeed: 5.0,
    points: 260,
    growthValue: 62,
    primaryHex: 0xdc2626,
    secondaryHex: 0xfef2f2,
    finHex: 0xfb7185,
    bellyHex: 0xfee2e2,
    stripeStyle: 'lionfish',
  },
  7: {
    tier: 7,
    name: 'Cá Đuối Lam',
    bodyScale: 1.74,
    collisionRadius: 1.48,
    baseSpeed: 5.4,
    points: 360,
    growthValue: 82,
    primaryHex: 0x6366f1,
    secondaryHex: 0x312e81,
    finHex: 0x818cf8,
    bellyHex: 0xe0e7ff,
    stripeStyle: 'manta',
  },
  8: {
    tier: 8,
    name: 'Cá Kiếm Bạc',
    bodyScale: 2.02,
    collisionRadius: 1.66,
    baseSpeed: 6.1,
    points: 490,
    growthValue: 108,
    primaryHex: 0x0284c7,
    secondaryHex: 0x0f172a,
    finHex: 0x38bdf8,
    bellyHex: 0xe2e8f0,
    stripeStyle: 'swordfish',
  },
  9: {
    tier: 9,
    name: 'Cá Mập Trắng',
    bodyScale: 2.34,
    collisionRadius: 1.9,
    baseSpeed: 6.3,
    points: 680,
    growthValue: 140,
    primaryHex: 0x475569,
    secondaryHex: 0x1e293b,
    finHex: 0x64748b,
    bellyHex: 0xf1f5f9,
    stripeStyle: 'shark',
  },
  10: {
    tier: 10,
    name: 'Cá Voi Sát Thủ',
    bodyScale: 2.72,
    collisionRadius: 2.18,
    baseSpeed: 6.6,
    points: 1000,
    growthValue: 190,
    primaryHex: 0x0f172a,
    secondaryHex: 0xf8fafc,
    finHex: 0x1e293b,
    bellyHex: 0xf8fafc,
    stripeStyle: 'orca',
  },
};

/** Cumulative growth points required to evolve to each Tier (1 -> 10) */
export const TIER_GROWTH_THRESHOLDS: Record<FishTier, number> = {
  1: 0,
  2: 60,
  3: 155,
  4: 295,
  5: 490,
  6: 760,
  7: 1120,
  8: 1590,
  9: 2190,
  10: 2950,
};

/** Visual 3D scale of the player's Hero Fish across all 10 Tiers */
export const PLAYER_TIER_SCALES: Record<FishTier, number> = {
  1: 0.56,
  2: 0.74,
  3: 0.94,
  4: 1.15,
  5: 1.38,
  6: 1.62,
  7: 1.88,
  8: 2.15,
  9: 2.44,
  10: 2.76,
};

export interface FishStageSpec {
  id: number;
  title: string;
  biome: ReefBiomeId;
  targetTier: FishTier;
  targetEaten: number;
  maxFishOnScreen: number;
  spawnInterval: number;
  predatorBias: number;
  speedScale: number;
  mapX: number;
  mapY: number;
}

export const FISH_STAGES: FishStageSpec[] = [
  // Region I: Rạn San Hô Nắng (Ải 1-4)
  {
    id: 1,
    title: 'Bãi Cát Ấm',
    biome: 'sunlit_reef',
    targetTier: 2,
    targetEaten: 10,
    maxFishOnScreen: 14,
    spawnInterval: 0.94,
    predatorBias: 0.16,
    speedScale: 0.86,
    mapX: 8,
    mapY: 72,
  },
  {
    id: 2,
    title: 'Vườn San Hô Non',
    biome: 'sunlit_reef',
    targetTier: 3,
    targetEaten: 16,
    maxFishOnScreen: 15,
    spawnInterval: 0.9,
    predatorBias: 0.2,
    speedScale: 0.9,
    mapX: 15,
    mapY: 46,
  },
  {
    id: 3,
    title: 'Luồng Nắng Vàng',
    biome: 'sunlit_reef',
    targetTier: 4,
    targetEaten: 22,
    maxFishOnScreen: 16,
    spawnInterval: 0.86,
    predatorBias: 0.23,
    speedScale: 0.93,
    mapX: 21,
    mapY: 68,
  },
  {
    id: 4,
    title: 'Rặng Thần Tiên',
    biome: 'sunlit_reef',
    targetTier: 4,
    targetEaten: 26,
    maxFishOnScreen: 16,
    spawnInterval: 0.84,
    predatorBias: 0.25,
    speedScale: 0.96,
    mapX: 27,
    mapY: 38,
  },

  // Region II: Vịnh Ngọc Bích (Ải 5-8)
  {
    id: 5,
    title: 'Rừng Tảo Xanh',
    biome: 'emerald_lagoon',
    targetTier: 5,
    targetEaten: 30,
    maxFishOnScreen: 17,
    spawnInterval: 0.82,
    predatorBias: 0.27,
    speedScale: 0.98,
    mapX: 34,
    mapY: 62,
  },
  {
    id: 6,
    title: 'Hồ Ngọc Bích',
    biome: 'emerald_lagoon',
    targetTier: 6,
    targetEaten: 35,
    maxFishOnScreen: 17,
    spawnInterval: 0.8,
    predatorBias: 0.29,
    speedScale: 1.0,
    mapX: 40,
    mapY: 34,
  },
  {
    id: 7,
    title: 'Hang Cá Sư Tử',
    biome: 'emerald_lagoon',
    targetTier: 6,
    targetEaten: 40,
    maxFishOnScreen: 18,
    spawnInterval: 0.78,
    predatorBias: 0.31,
    speedScale: 1.03,
    mapX: 46,
    mapY: 60,
  },
  {
    id: 8,
    title: 'Cổng Hải Lưu',
    biome: 'emerald_lagoon',
    targetTier: 7,
    targetEaten: 45,
    maxFishOnScreen: 18,
    spawnInterval: 0.76,
    predatorBias: 0.32,
    speedScale: 1.05,
    mapX: 52,
    mapY: 36,
  },

  // Region III: Hẻm San Hô Đỏ (Ải 9-12)
  {
    id: 9,
    title: 'Vách Đá Đỏ',
    biome: 'coral_canyon',
    targetTier: 7,
    targetEaten: 50,
    maxFishOnScreen: 18,
    spawnInterval: 0.74,
    predatorBias: 0.33,
    speedScale: 1.08,
    mapX: 58,
    mapY: 64,
  },
  {
    id: 10,
    title: 'Dòng Xoáy Cá Đuối',
    biome: 'coral_canyon',
    targetTier: 8,
    targetEaten: 55,
    maxFishOnScreen: 19,
    spawnInterval: 0.72,
    predatorBias: 0.35,
    speedScale: 1.1,
    mapX: 64,
    mapY: 38,
  },
  {
    id: 11,
    title: 'Mũi Kiếm Bạc',
    biome: 'coral_canyon',
    targetTier: 8,
    targetEaten: 60,
    maxFishOnScreen: 19,
    spawnInterval: 0.7,
    predatorBias: 0.36,
    speedScale: 1.12,
    mapX: 70,
    mapY: 66,
  },
  {
    id: 12,
    title: 'Thung Lũng Hoàng Hôn',
    biome: 'coral_canyon',
    targetTier: 9,
    targetEaten: 66,
    maxFishOnScreen: 20,
    spawnInterval: 0.68,
    predatorBias: 0.37,
    speedScale: 1.14,
    mapX: 76,
    mapY: 36,
  },

  // Region IV: Vực Thẳm Huyền Bí (Ải 13-16)
  {
    id: 13,
    title: 'Bờ Vực Sâu',
    biome: 'abyssal_glow',
    targetTier: 9,
    targetEaten: 72,
    maxFishOnScreen: 20,
    spawnInterval: 0.66,
    predatorBias: 0.38,
    speedScale: 1.16,
    mapX: 81,
    mapY: 62,
  },
  {
    id: 14,
    title: 'Lãnh Địa Cá Mập',
    biome: 'abyssal_glow',
    targetTier: 9,
    targetEaten: 78,
    maxFishOnScreen: 20,
    spawnInterval: 0.65,
    predatorBias: 0.39,
    speedScale: 1.18,
    mapX: 86,
    mapY: 36,
  },
  {
    id: 15,
    title: 'Hải Vực Sát Thủ',
    biome: 'abyssal_glow',
    targetTier: 10,
    targetEaten: 85,
    maxFishOnScreen: 21,
    spawnInterval: 0.64,
    predatorBias: 0.4,
    speedScale: 1.2,
    mapX: 91,
    mapY: 62,
  },
  {
    id: 16,
    title: 'Ngai Vàng Hải Vương',
    biome: 'abyssal_glow',
    targetTier: 10,
    targetEaten: 95,
    maxFishOnScreen: 21,
    spawnInterval: 0.62,
    predatorBias: 0.42,
    speedScale: 1.22,
    mapX: 95,
    mapY: 34,
  },
];

export interface FishFrenzyProgress {
  highestUnlocked: number;
  completedStages: number[];
  bestScores: Record<number, number>;
  bestEndlessScore: number;
  bestEndlessEaten: number;
  bestEndlessTier: number;
}

const STORAGE_KEY = 'fish_frenzy_3d_progress_v1';

const DEFAULT_PROGRESS: FishFrenzyProgress = {
  highestUnlocked: 1,
  completedStages: [],
  bestScores: {},
  bestEndlessScore: 0,
  bestEndlessEaten: 0,
  bestEndlessTier: 1,
};

export function loadFishFrenzyProgress(): FishFrenzyProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<FishFrenzyProgress>;
    return {
      highestUnlocked: Math.max(1, Math.min(FISH_STAGES.length, parsed.highestUnlocked ?? 1)),
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestEndlessScore: typeof parsed.bestEndlessScore === 'number' ? parsed.bestEndlessScore : 0,
      bestEndlessEaten: typeof parsed.bestEndlessEaten === 'number' ? parsed.bestEndlessEaten : 0,
      bestEndlessTier: typeof parsed.bestEndlessTier === 'number' ? parsed.bestEndlessTier : 1,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveFishFrenzyProgress(p: FishFrenzyProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage failures
  }
}

export function getFishStageById(id: number): FishStageSpec {
  return FISH_STAGES.find((s) => s.id === id) ?? FISH_STAGES[0];
}
