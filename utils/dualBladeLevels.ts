export type DualBiomeId = 'citadel' | 'mistwood' | 'stormpeak' | 'volcano';

export type EnemyLane = 'left' | 'right';
export type EnemyTier = 'raider' | 'elite';

export interface DualBiomeTheme {
  id: DualBiomeId;
  shortName: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogHex: number;
  fogDensity: number;
  keyLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  rimLightHex: number;
  stoneHex: number;
  accentHex: number;
  runeHex: number;
}

export const DUAL_BIOME_THEMES: Record<DualBiomeId, DualBiomeTheme> = {
  citadel: {
    id: 'citadel',
    shortName: 'I · CỔNG THÀNH',
    skyTop: '#0a1222',
    skyMid: '#162742',
    skyHorizon: '#273d59',
    fogHex: 0x1a2d47,
    fogDensity: 0.012,
    keyLightHex: 0xffe3c2,
    hemiSkyHex: 0x8cc0f0,
    hemiGroundHex: 0x262f40,
    rimLightHex: 0x6cb4f5,
    stoneHex: 0x5c6b80,
    accentHex: 0xd97706,
    runeHex: 0x38bdf8,
  },
  mistwood: {
    id: 'mistwood',
    shortName: 'II · RỪNG SƯƠNG',
    skyTop: '#07181e',
    skyMid: '#103038',
    skyHorizon: '#1c4a4e',
    fogHex: 0x14383d,
    fogDensity: 0.013,
    keyLightHex: 0xe3fae6,
    hemiSkyHex: 0x76dec9,
    hemiGroundHex: 0x1b2e2c,
    rimLightHex: 0x34d399,
    stoneHex: 0x4b6668,
    accentHex: 0x10b981,
    runeHex: 0x2dd4bf,
  },
  stormpeak: {
    id: 'stormpeak',
    shortName: 'III · ĐỈNH BÃO',
    skyTop: '#0c0f22',
    skyMid: '#1d2042',
    skyHorizon: '#303361',
    fogHex: 0x20234a,
    fogDensity: 0.013,
    keyLightHex: 0xdce7ff,
    hemiSkyHex: 0x98acf5,
    hemiGroundHex: 0x1e2038,
    rimLightHex: 0x818cf8,
    stoneHex: 0x575b78,
    accentHex: 0x6366f1,
    runeHex: 0x60a5fa,
  },
  volcano: {
    id: 'volcano',
    shortName: 'IV · PHÁO ĐÀI LỬA',
    skyTop: '#190b10',
    skyMid: '#34171b',
    skyHorizon: '#562622',
    fogHex: 0x38191a,
    fogDensity: 0.013,
    keyLightHex: 0xffcda3,
    hemiSkyHex: 0xeb9475,
    hemiGroundHex: 0x2a1514,
    rimLightHex: 0xf97316,
    stoneHex: 0x5c4646,
    accentHex: 0xf59e0b,
    runeHex: 0xfb923c,
  },
};

export const DUAL_BIOME_ORDER: DualBiomeId[] = ['citadel', 'mistwood', 'stormpeak', 'volcano'];

export interface DualStageSpec {
  id: number;
  title: string;
  biome: DualBiomeId;
  totalTargets: number;
  spawnInterval: number;
  travelSpeed: number; // Faster brisk charging speeds for thrilling melee timing!
  maxSimultaneous: number;
  eliteRatio: number;
  leftRatio: number;
  curveStrength: number;
  mapX: number;
  mapY: number;
}

export const DUAL_STAGES: DualStageSpec[] = [
  // Region I: Cổng Thành
  {
    id: 1,
    title: 'Trạm Gác Đầu Tiên',
    biome: 'citadel',
    totalTargets: 12,
    spawnInterval: 2.45,
    travelSpeed: 8.4,
    maxSimultaneous: 2,
    eliteRatio: 0,
    leftRatio: 0.5,
    curveStrength: 0.08,
    mapX: 11,
    mapY: 74,
  },
  {
    id: 2,
    title: 'Cầu Đá Hoàng Hôn',
    biome: 'citadel',
    totalTargets: 14,
    spawnInterval: 2.35,
    travelSpeed: 8.7,
    maxSimultaneous: 2,
    eliteRatio: 0,
    leftRatio: 0.5,
    curveStrength: 0.09,
    mapX: 20,
    mapY: 56,
  },
  {
    id: 3,
    title: 'Tháp Chuông Cảnh Giới',
    biome: 'citadel',
    totalTargets: 15,
    spawnInterval: 2.28,
    travelSpeed: 9.0,
    maxSimultaneous: 2,
    eliteRatio: 0.05,
    leftRatio: 0.5,
    curveStrength: 0.1,
    mapX: 28,
    mapY: 70,
  },

  // Region II: Rừng Sương
  {
    id: 4,
    title: 'Hành Lang Sương Mù',
    biome: 'mistwood',
    totalTargets: 16,
    spawnInterval: 2.2,
    travelSpeed: 9.2,
    maxSimultaneous: 2,
    eliteRatio: 0.08,
    leftRatio: 0.5,
    curveStrength: 0.11,
    mapX: 37,
    mapY: 46,
  },
  {
    id: 5,
    title: 'Đền Cổ Xanh Thẫm',
    biome: 'mistwood',
    totalTargets: 18,
    spawnInterval: 2.12,
    travelSpeed: 9.5,
    maxSimultaneous: 2,
    eliteRatio: 0.1,
    leftRatio: 0.5,
    curveStrength: 0.12,
    mapX: 46,
    mapY: 64,
  },
  {
    id: 6,
    title: 'Cổng Rễ Cổ Thụ',
    biome: 'mistwood',
    totalTargets: 19,
    spawnInterval: 2.05,
    travelSpeed: 9.7,
    maxSimultaneous: 2,
    eliteRatio: 0.12,
    leftRatio: 0.5,
    curveStrength: 0.13,
    mapX: 54,
    mapY: 38,
  },

  // Region III: Đỉnh Bão
  {
    id: 7,
    title: 'Trụ Sét Thiên Lôi',
    biome: 'stormpeak',
    totalTargets: 20,
    spawnInterval: 1.98,
    travelSpeed: 10.0,
    maxSimultaneous: 3,
    eliteRatio: 0.14,
    leftRatio: 0.5,
    curveStrength: 0.14,
    mapX: 62,
    mapY: 58,
  },
  {
    id: 8,
    title: 'Vực Gió Song Kiếm',
    biome: 'stormpeak',
    totalTargets: 22,
    spawnInterval: 1.92,
    travelSpeed: 10.2,
    maxSimultaneous: 3,
    eliteRatio: 0.16,
    leftRatio: 0.5,
    curveStrength: 0.15,
    mapX: 70,
    mapY: 36,
  },
  {
    id: 9,
    title: 'Đài Quan Sát Bão Tố',
    biome: 'stormpeak',
    totalTargets: 23,
    spawnInterval: 1.85,
    travelSpeed: 10.5,
    maxSimultaneous: 3,
    eliteRatio: 0.18,
    leftRatio: 0.5,
    curveStrength: 0.16,
    mapX: 77,
    mapY: 60,
  },

  // Region IV: Pháo Đài Lửa
  {
    id: 10,
    title: 'Cầu Nham Thạch',
    biome: 'volcano',
    totalTargets: 24,
    spawnInterval: 1.78,
    travelSpeed: 10.7,
    maxSimultaneous: 3,
    eliteRatio: 0.2,
    leftRatio: 0.5,
    curveStrength: 0.17,
    mapX: 84,
    mapY: 42,
  },
  {
    id: 11,
    title: 'Hỏa Ngục Thành Trì',
    biome: 'volcano',
    totalTargets: 26,
    spawnInterval: 1.72,
    travelSpeed: 11.0,
    maxSimultaneous: 3,
    eliteRatio: 0.22,
    leftRatio: 0.5,
    curveStrength: 0.18,
    mapX: 89,
    mapY: 64,
  },
  {
    id: 12,
    title: 'Ngai Vàng Pháo Đài',
    biome: 'volcano',
    totalTargets: 28,
    spawnInterval: 1.65,
    travelSpeed: 11.2,
    maxSimultaneous: 3,
    eliteRatio: 0.24,
    leftRatio: 0.5,
    curveStrength: 0.18,
    mapX: 93,
    mapY: 34,
  },
];

export interface DualBladeProgress {
  highestUnlocked: number;
  completedStages: number[];
  bestStars: Record<number, number>;
  bestScores: Record<number, number>;
  bestEndlessScore: number;
  bestEndlessKills: number;
  bestEndlessWave: number;
}

const STORAGE_KEY = 'dual_blade_citadel_progress_v1';

const DEFAULT_PROGRESS: DualBladeProgress = {
  highestUnlocked: 1,
  completedStages: [],
  bestStars: {},
  bestScores: {},
  bestEndlessScore: 0,
  bestEndlessKills: 0,
  bestEndlessWave: 0,
};

export function loadDualBladeProgress(): DualBladeProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<DualBladeProgress>;
    return {
      highestUnlocked: Math.max(1, Math.min(DUAL_STAGES.length, parsed.highestUnlocked ?? 1)),
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestEndlessScore: typeof parsed.bestEndlessScore === 'number' ? parsed.bestEndlessScore : 0,
      bestEndlessKills: typeof parsed.bestEndlessKills === 'number' ? parsed.bestEndlessKills : 0,
      bestEndlessWave: typeof parsed.bestEndlessWave === 'number' ? parsed.bestEndlessWave : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveDualBladeProgress(p: DualBladeProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage quota failures
  }
}

export function getStageById(id: number): DualStageSpec {
  return DUAL_STAGES.find((s) => s.id === id) ?? DUAL_STAGES[0];
}
