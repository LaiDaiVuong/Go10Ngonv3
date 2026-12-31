export type BiomeId = 'valley' | 'crystal' | 'sunset' | 'astral';

export interface PathSegment {
  /** Center X, Z and full Width (X) / Depth (Z) of a walkable elevated stone slab */
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface StaticPillar {
  x: number;
  z: number;
  radius: number;
}

export interface SlidingGate {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  halfW: number;
  halfD: number;
  speed: number;
  phase: number;
}

export interface RotatingSpinner {
  x: number;
  z: number;
  armLength: number;
  armHalfWidth: number;
  speed: number; // rad/s
  phase: number;
  arms: 2 | 4;
}

export interface StarCollectible {
  x: number;
  z: number;
}

export interface DragStageSpec {
  id: number;
  title: string;
  biome: BiomeId;
  biomeLabel: string;
  start: { x: number; z: number; radius: number };
  goal: { x: number; z: number; radius: number };
  segments: PathSegment[];
  pillars: StaticPillar[];
  gates: SlidingGate[];
  spinners: RotatingSpinner[];
  stars: StarCollectible[];
  parTimeSec: number;
}

export interface ObstacleHitResult {
  hit: boolean;
  /** Outward unit vector pushing Knight cleanly away from the obstacle */
  nx: number;
  nz: number;
}

export const BIOME_TABS: Array<{ id: BiomeId; shortLabel: string; fullLabel: string; range: string }> = [
  { id: 'valley', shortLabel: 'Ngọc Bích', fullLabel: 'Thung Lũng Ngọc Bích', range: '1–6' },
  { id: 'crystal', shortLabel: 'Pha Lê', fullLabel: 'Quần Đảo Pha Lê', range: '7–12' },
  { id: 'sunset', shortLabel: 'Hoàng Hôn', fullLabel: 'Hẻm Núi Hoàng Hôn', range: '13–18' },
  { id: 'astral', shortLabel: 'Tinh Tú', fullLabel: 'Thánh Địa Tinh Tú', range: '19–24' },
];

export const DRAG_STAGES: DragStageSpec[] = [
  // =========================================================================
  // BIOME 1: THUNG LŨNG NGỌC BÍCH (Màn 1–6)
  // =========================================================================
  {
    id: 1,
    title: 'Cầu Thẳng',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.5, z: 0, radius: 1.55 },
    goal: { x: 7.5, z: 0, radius: 1.6 },
    segments: [{ x: 0, z: 0, w: 18.2, d: 3.4 }],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -3.2, z: 0 },
      { x: 0, z: 0 },
      { x: 3.2, z: 0 },
    ],
    parTimeSec: 8,
  },
  {
    id: 2,
    title: 'Khúc Cua Gió',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.5, z: 3.6, radius: 1.5 },
    goal: { x: 7.5, z: -3.6, radius: 1.55 },
    segments: [
      { x: -3.8, z: 3.6, w: 10.6, d: 3.0 },
      { x: 0, z: 0, w: 3.0, d: 10.2 },
      { x: 3.8, z: -3.6, w: 10.6, d: 3.0 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -3.0, z: 3.6 },
      { x: 0, z: 0 },
      { x: 3.0, z: -3.6 },
    ],
    parTimeSec: 10,
  },
  {
    id: 3,
    title: 'Đường Chữ S',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.8, z: -3.8, radius: 1.48 },
    goal: { x: 7.8, z: 3.8, radius: 1.52 },
    segments: [
      { x: -5.4, z: -3.8, w: 7.6, d: 2.85 },
      { x: -2.9, z: 0.0, w: 2.85, d: 10.45 },
      { x: 0.0, z: 3.8, w: 8.65, d: 2.85 },
      { x: 2.9, z: 0.0, w: 2.85, d: 10.45 },
      { x: 5.4, z: -3.8, w: 7.6, d: 2.85 },
      { x: 7.8, z: 0.0, w: 2.85, d: 10.45 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -2.9, z: 0 },
      { x: 0, z: 3.8 },
      { x: 2.9, z: 0 },
      { x: 7.8, z: 0 },
    ],
    parTimeSec: 14,
  },
  {
    id: 4,
    title: 'Cầu Đôi Nhánh',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.8, z: 0, radius: 1.5 },
    goal: { x: 7.8, z: 0, radius: 1.55 },
    segments: [
      { x: -5.8, z: 0, w: 6.4, d: 3.0 },
      { x: -3.8, z: 0, w: 2.6, d: 9.2 },
      { x: 0.0, z: -3.4, w: 10.2, d: 2.4 },
      { x: 0.0, z: 3.4, w: 10.2, d: 2.4 },
      { x: 3.8, z: 0, w: 2.6, d: 9.2 },
      { x: 5.8, z: 0, w: 6.4, d: 3.0 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: 0, z: -3.4 },
      { x: -3.8, z: 0 },
      { x: 3.8, z: 0 },
    ],
    parTimeSec: 12,
  },
  {
    id: 5,
    title: 'Vườn Trụ Cổ',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.8, z: 0, radius: 1.48 },
    goal: { x: 7.8, z: 0, radius: 1.52 },
    segments: [
      { x: -6.2, z: 0, w: 5.6, d: 3.2 },
      { x: 0, z: 0, w: 10.4, d: 7.2 },
      { x: 6.2, z: 0, w: 5.6, d: 3.2 },
    ],
    pillars: [
      { x: -2.2, z: 1.0, radius: 0.9 },
      { x: 2.2, z: -1.0, radius: 0.9 },
    ],
    gates: [],
    spinners: [],
    stars: [
      { x: -2.2, z: -1.6 },
      { x: 0, z: 0 },
      { x: 2.2, z: 1.6 },
    ],
    parTimeSec: 11,
  },
  {
    id: 6,
    title: 'Cổng Đá Nhịp Nhàng',
    biome: 'valley',
    biomeLabel: 'Thung Lũng Ngọc Bích',
    start: { x: -7.8, z: 0, radius: 1.48 },
    goal: { x: 7.8, z: 0, radius: 1.52 },
    segments: [{ x: 0, z: 0, w: 18.8, d: 4.4 }],
    pillars: [],
    gates: [
      { x1: 0, z1: -1.5, x2: 0, z2: 1.5, halfW: 0.48, halfD: 0.92, speed: 1.1, phase: 0 },
    ],
    spinners: [],
    stars: [
      { x: -3.8, z: 0 },
      { x: 0, z: 0 },
      { x: 3.8, z: 0 },
    ],
    parTimeSec: 11,
  },

  // =========================================================================
  // BIOME 2: QUẦN ĐẢO PHA LÊ (Màn 7–12)
  // =========================================================================
  {
    id: 7,
    title: 'Bến Đá Zic-Zắc',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -8.0, z: 4.0, radius: 1.45 },
    goal: { x: 8.0, z: 4.0, radius: 1.5 },
    segments: [
      { x: -8.0, z: 0.0, w: 2.65, d: 10.6 },
      { x: -4.0, z: -4.0, w: 10.6, d: 2.65 },
      { x: 0.0, z: -0.2, w: 2.65, d: 10.2 },
      { x: 4.0, z: 3.6, w: 10.6, d: 2.65 },
      { x: 8.0, z: 3.8, w: 3.0, d: 3.0 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -8.0, z: -1.5 },
      { x: -4.0, z: -4.0 },
      { x: 0.0, z: 0.0 },
      { x: 4.0, z: 3.6 },
    ],
    parTimeSec: 13,
  },
  {
    id: 8,
    title: 'Rừng Cột Pha Lê',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -7.8, z: 0, radius: 1.45 },
    goal: { x: 7.8, z: 0, radius: 1.5 },
    segments: [
      { x: -6.4, z: 0, w: 5.4, d: 3.2 },
      { x: 0, z: 0, w: 10.8, d: 7.4 },
      { x: 6.4, z: 0, w: 5.4, d: 3.2 },
    ],
    pillars: [
      { x: -2.8, z: 0.9, radius: 0.92 },
      { x: 0.2, z: -1.6, radius: 0.92 },
      { x: 3.0, z: 1.2, radius: 0.92 },
    ],
    gates: [],
    spinners: [],
    stars: [
      { x: -2.8, z: -1.9 },
      { x: 0.2, z: 1.5 },
      { x: 3.0, z: -1.6 },
    ],
    parTimeSec: 12,
  },
  {
    id: 9,
    title: 'Cổng Pha Lê Trượt',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -8.0, z: 0, radius: 1.45 },
    goal: { x: 8.0, z: 0, radius: 1.5 },
    segments: [{ x: 0, z: 0, w: 19.0, d: 4.2 }],
    pillars: [],
    gates: [
      { x1: -2.6, z1: -1.45, x2: -2.6, z2: 1.45, halfW: 0.48, halfD: 0.92, speed: 1.25, phase: 0 },
      { x1: 2.8, z1: 1.45, x2: 2.8, z2: -1.45, halfW: 0.48, halfD: 0.92, speed: 1.25, phase: 1.1 },
    ],
    spinners: [],
    stars: [
      { x: -5.0, z: 0 },
      { x: 0.1, z: 0 },
      { x: 5.2, z: 0 },
    ],
    parTimeSec: 12,
  },
  {
    id: 10,
    title: 'Vòng Cung Biển Xanh',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -7.6, z: 3.8, radius: 1.45 },
    goal: { x: 7.6, z: 3.8, radius: 1.5 },
    segments: [
      { x: -7.6, z: 0.0, w: 2.6, d: 10.2 },
      { x: 0.0, z: -3.8, w: 17.8, d: 2.8 },
      { x: 7.6, z: 0.0, w: 2.6, d: 10.2 },
    ],
    pillars: [
      { x: -2.6, z: -3.8, radius: 0.58 },
      { x: 2.6, z: -3.8, radius: 0.58 },
    ],
    gates: [],
    spinners: [],
    stars: [
      { x: -7.6, z: -1.0 },
      { x: 0, z: -3.8 },
      { x: 7.6, z: -1.0 },
    ],
    parTimeSec: 13,
  },
  {
    id: 11,
    title: 'Xoáy Nước Pha Lê',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -8.0, z: 0, radius: 1.45 },
    goal: { x: 8.0, z: 0, radius: 1.5 },
    segments: [
      { x: -6.4, z: 0, w: 5.8, d: 3.1 },
      { x: 0, z: 0, w: 9.2, d: 8.4 },
      { x: 6.4, z: 0, w: 5.8, d: 3.1 },
    ],
    pillars: [],
    gates: [],
    spinners: [
      { x: 0, z: 0, armLength: 3.25, armHalfWidth: 0.34, speed: 0.85, phase: 0, arms: 2 },
    ],
    stars: [
      { x: 0, z: -2.7 },
      { x: 0, z: 2.7 },
      { x: 3.3, z: 0 },
    ],
    parTimeSec: 13,
  },
  {
    id: 12,
    title: 'Cảng Đá Liên Hoàn',
    biome: 'crystal',
    biomeLabel: 'Quần Đảo Pha Lê',
    start: { x: -8.0, z: -3.6, radius: 1.42 },
    goal: { x: 8.0, z: 3.6, radius: 1.48 },
    segments: [
      { x: -4.2, z: -3.6, w: 10.4, d: 2.8 },
      { x: 0.0, z: 0.0, w: 3.4, d: 10.0 },
      { x: 4.2, z: 3.6, w: 10.4, d: 2.8 },
    ],
    pillars: [{ x: 0, z: -1.8, radius: 0.62 }],
    gates: [
      { x1: 0, z1: 0.6, x2: 0, z2: 2.8, halfW: 0.68, halfD: 0.42, speed: 1.3, phase: 0.5 },
    ],
    spinners: [],
    stars: [
      { x: -3.6, z: -3.6 },
      { x: 0, z: 0.2 },
      { x: 3.6, z: 3.6 },
    ],
    parTimeSec: 14,
  },

  // =========================================================================
  // BIOME 3: HẺM NÚI HOÀNG HÔN (Màn 13–18)
  // =========================================================================
  {
    id: 13,
    title: 'Hẻm Đá Hẹp',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.2, z: 4.0, radius: 1.4 },
    goal: { x: 8.2, z: -4.0, radius: 1.45 },
    segments: [
      { x: -5.2, z: 4.0, w: 8.4, d: 2.35 },
      { x: -2.2, z: 0.2, w: 2.35, d: 9.95 },
      { x: 1.2, z: -3.6, w: 9.15, d: 2.35 },
      { x: 4.6, z: 0.0, w: 2.35, d: 9.55 },
      { x: 6.4, z: 3.6, w: 5.95, d: 2.35 },
      { x: 8.2, z: -0.2, w: 2.35, d: 9.95 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -2.2, z: 0.2 },
      { x: 1.2, z: -3.6 },
      { x: 4.6, z: 1.5 },
      { x: 8.2, z: 0.0 },
    ],
    parTimeSec: 15,
  },
  {
    id: 14,
    title: 'Cầu Đôi Canh Gác',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.2, z: -3.2, radius: 1.4 },
    goal: { x: 8.2, z: 3.2, radius: 1.45 },
    segments: [
      { x: -4.1, z: -3.2, w: 10.8, d: 3.1 },
      { x: 0.0, z: 0.0, w: 3.3, d: 9.5 },
      { x: 4.1, z: 3.2, w: 10.8, d: 3.1 },
    ],
    pillars: [{ x: 0, z: 0, radius: 0.65 }],
    gates: [
      { x1: -3.8, z1: -4.3, x2: -3.8, z2: -2.1, halfW: 0.44, halfD: 0.72, speed: 1.4, phase: 0 },
      { x1: 3.8, z1: 2.1, x2: 3.8, z2: 4.3, halfW: 0.44, halfD: 0.72, speed: 1.4, phase: 1.6 },
    ],
    spinners: [],
    stars: [
      { x: -3.8, z: -3.2 },
      { x: 0.0, z: 2.8 },
      { x: 3.8, z: 3.2 },
    ],
    parTimeSec: 14,
  },
  {
    id: 15,
    title: 'Vòng Xoay Thái Dương',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.2, z: 0, radius: 1.4 },
    goal: { x: 8.2, z: 0, radius: 1.45 },
    segments: [
      { x: -6.4, z: 0, w: 6.0, d: 3.0 },
      { x: 0, z: 0, w: 9.2, d: 8.4 },
      { x: 6.4, z: 0, w: 6.0, d: 3.0 },
    ],
    pillars: [],
    gates: [],
    spinners: [
      { x: 0, z: 0, armLength: 3.45, armHalfWidth: 0.36, speed: 1.02, phase: 0, arms: 2 },
    ],
    stars: [
      { x: 0, z: -2.8 },
      { x: 0, z: 2.8 },
      { x: 3.4, z: 0 },
    ],
    parTimeSec: 13,
  },
  {
    id: 16,
    title: 'Giao Lộ Hoàng Hôn',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.2, z: 0, radius: 1.4 },
    goal: { x: 8.2, z: 0, radius: 1.45 },
    segments: [
      { x: 0, z: 0, w: 19.2, d: 3.4 },
      { x: -2.8, z: 0, w: 3.2, d: 8.2 },
      { x: 2.8, z: 0, w: 3.2, d: 8.2 },
    ],
    pillars: [
      { x: -2.8, z: 0, radius: 0.72 },
      { x: 2.8, z: 0, radius: 0.72 },
    ],
    gates: [
      { x1: 0, z1: -1.35, x2: 0, z2: 1.35, halfW: 0.44, halfD: 0.78, speed: 1.45, phase: 0.2 },
    ],
    spinners: [],
    stars: [
      { x: -2.8, z: -2.6 },
      { x: 0, z: 0 },
      { x: 2.8, z: 2.6 },
    ],
    parTimeSec: 14,
  },
  {
    id: 17,
    title: 'Cối Xay Đôi',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.4, z: 0, radius: 1.4 },
    goal: { x: 8.4, z: 0, radius: 1.45 },
    segments: [
      { x: -6.8, z: 0, w: 5.4, d: 2.8 },
      { x: -3.0, z: 0, w: 6.4, d: 7.4 },
      { x: 3.0, z: 0, w: 6.4, d: 7.4 },
      { x: 6.8, z: 0, w: 5.4, d: 2.8 },
    ],
    pillars: [],
    gates: [],
    spinners: [
      { x: -3.0, z: 0, armLength: 2.55, armHalfWidth: 0.32, speed: 0.95, phase: 0, arms: 2 },
      { x: 3.0, z: 0, armLength: 2.55, armHalfWidth: 0.32, speed: -0.95, phase: 1.2, arms: 2 },
    ],
    stars: [
      { x: -3.0, z: -2.4 },
      { x: 0, z: 0 },
      { x: 3.0, z: 2.4 },
    ],
    parTimeSec: 15,
  },
  {
    id: 18,
    title: 'Hẻm Núi Thử Thách',
    biome: 'sunset',
    biomeLabel: 'Hẻm Núi Hoàng Hôn',
    start: { x: -8.4, z: 3.6, radius: 1.38 },
    goal: { x: 8.4, z: -3.6, radius: 1.45 },
    segments: [
      { x: -5.8, z: 3.6, w: 7.4, d: 2.5 },
      { x: -3.4, z: 0.4, w: 2.5, d: 8.9 },
      { x: 0.2, z: 0.0, w: 7.6, d: 7.2 },
      { x: 5.2, z: -3.6, w: 8.6, d: 2.5 },
    ],
    pillars: [],
    gates: [
      { x1: 5.2, z1: -4.5, x2: 5.2, z2: -2.7, halfW: 0.4, halfD: 0.62, speed: 1.45, phase: 0.4 },
    ],
    spinners: [
      { x: 0.2, z: 0.0, armLength: 2.75, armHalfWidth: 0.32, speed: 1.05, phase: 0, arms: 2 },
    ],
    stars: [
      { x: -3.4, z: 1.2 },
      { x: 0.2, z: -2.4 },
      { x: 5.2, z: -3.6 },
    ],
    parTimeSec: 16,
  },

  // =========================================================================
  // BIOME 4: THÁNH ĐỊA TINH TÚ (Màn 19–24)
  // =========================================================================
  {
    id: 19,
    title: 'Mê Cung Ánh Sao',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: -4.2, radius: 1.38 },
    goal: { x: 8.4, z: 4.2, radius: 1.45 },
    segments: [
      { x: -4.8, z: -4.2, w: 9.4, d: 2.25 },
      { x: -1.2, z: -0.9, w: 2.25, d: 8.8 },
      { x: -4.6, z: 2.4, w: 9.0, d: 2.25 },
      { x: -8.0, z: 3.6, w: 2.25, d: 4.6 },
      { x: -1.8, z: 4.6, w: 14.6, d: 2.25 },
      { x: 4.4, z: 0.2, w: 2.25, d: 11.0 },
      { x: 6.4, z: -4.2, w: 6.2, d: 2.25 },
      { x: 8.4, z: 0.0, w: 2.25, d: 10.6 },
    ],
    pillars: [],
    gates: [],
    spinners: [],
    stars: [
      { x: -1.2, z: -1.0 },
      { x: -7.8, z: 4.2 },
      { x: 4.4, z: 0.0 },
      { x: 8.4, z: -1.0 },
    ],
    parTimeSec: 18,
  },
  {
    id: 20,
    title: 'Hành Lang Tinh Tú',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: 0, radius: 1.38 },
    goal: { x: 8.4, z: 0, radius: 1.45 },
    segments: [
      { x: -6.2, z: 0, w: 6.8, d: 3.0 },
      { x: 0.0, z: 0, w: 8.2, d: 7.8 },
      { x: 6.2, z: 0, w: 6.8, d: 3.0 },
    ],
    pillars: [],
    gates: [
      { x1: -5.4, z1: -1.1, x2: -5.4, z2: 1.1, halfW: 0.42, halfD: 0.68, speed: 1.42, phase: 0 },
      { x1: 5.4, z1: 1.1, x2: 5.4, z2: -1.1, halfW: 0.42, halfD: 0.68, speed: 1.42, phase: 1.5 },
    ],
    spinners: [
      { x: 0, z: 0, armLength: 3.2, armHalfWidth: 0.34, speed: -1.08, phase: 0.4, arms: 2 },
    ],
    stars: [
      { x: -5.4, z: 0 },
      { x: 0, z: -2.6 },
      { x: 0, z: 2.6 },
      { x: 5.4, z: 0 },
    ],
    parTimeSec: 15,
  },
  {
    id: 21,
    title: 'Chữ Thập Vũ Trụ',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: 0, radius: 1.38 },
    goal: { x: 8.4, z: 0, radius: 1.45 },
    segments: [
      { x: -6.4, z: 0, w: 6.0, d: 3.0 },
      { x: 0, z: 0, w: 9.4, d: 8.8 },
      { x: 6.4, z: 0, w: 6.0, d: 3.0 },
    ],
    pillars: [],
    gates: [],
    spinners: [
      { x: 0, z: 0, armLength: 3.5, armHalfWidth: 0.32, speed: 0.72, phase: 0, arms: 4 },
    ],
    stars: [
      { x: -2.2, z: -2.2 },
      { x: 2.2, z: -2.2 },
      { x: 2.2, z: 2.2 },
      { x: -2.2, z: 2.2 },
    ],
    parTimeSec: 15,
  },
  {
    id: 22,
    title: 'Cầu Xoắn Ngân Hà',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: 4.2, radius: 1.38 },
    goal: { x: 0.0, z: 0.0, radius: 1.5 },
    segments: [
      { x: 0.0, z: 4.2, w: 19.0, d: 2.25 },
      { x: 8.4, z: 0.0, w: 2.25, d: 10.6 },
      { x: 0.0, z: -4.2, w: 19.0, d: 2.25 },
      { x: -8.4, z: -2.0, w: 2.25, d: 6.6 },
      { x: -4.2, z: 0.0, w: 10.6, d: 2.35 },
    ],
    pillars: [
      { x: 1.2, z: 4.2, radius: 0.5 },
      { x: -1.4, z: -4.2, radius: 0.5 },
    ],
    gates: [],
    spinners: [],
    stars: [
      { x: 4.8, z: 4.2 },
      { x: 8.4, z: 0.0 },
      { x: 2.0, z: -4.2 },
      { x: -5.2, z: 0.0 },
    ],
    parTimeSec: 19,
  },
  {
    id: 23,
    title: 'Tam Cổng Hộ Vệ',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: 0, radius: 1.38 },
    goal: { x: 8.4, z: 0, radius: 1.45 },
    segments: [{ x: 0, z: 0, w: 19.6, d: 4.3 }],
    pillars: [
      { x: -2.2, z: 0, radius: 0.62 },
      { x: 2.2, z: 0, radius: 0.62 },
    ],
    gates: [
      { x1: -4.6, z1: -1.45, x2: -4.6, z2: 1.45, halfW: 0.42, halfD: 0.85, speed: 1.35, phase: 0 },
      { x1: 0.0, z1: 1.45, x2: 0.0, z2: -1.45, halfW: 0.42, halfD: 0.85, speed: 1.45, phase: 1.2 },
      { x1: 4.6, z1: -1.45, x2: 4.6, z2: 1.45, halfW: 0.42, halfD: 0.85, speed: 1.35, phase: 2.4 },
    ],
    spinners: [],
    stars: [
      { x: -4.6, z: 0 },
      { x: 0, z: 0 },
      { x: 4.6, z: 0 },
    ],
    parTimeSec: 15,
  },
  {
    id: 24,
    title: 'Đỉnh Cao Hiệp Sĩ',
    biome: 'astral',
    biomeLabel: 'Thánh Địa Tinh Tú',
    start: { x: -8.4, z: 3.8, radius: 1.38 },
    goal: { x: 8.4, z: -3.8, radius: 1.45 },
    segments: [
      { x: -6.4, z: 3.8, w: 6.2, d: 2.5 },
      { x: -4.4, z: 0.0, w: 2.5, d: 10.1 },
      { x: 0.0, z: -3.8, w: 11.3, d: 2.6 },
      { x: 0.0, z: 0.0, w: 6.8, d: 6.8 },
      { x: 4.4, z: 3.8, w: 11.3, d: 2.5 },
      { x: 8.4, z: 0.0, w: 2.5, d: 10.1 },
    ],
    pillars: [
      { x: -4.4, z: -2.4, radius: 0.56 },
      { x: 8.4, z: 2.2, radius: 0.56 },
    ],
    gates: [
      { x1: 4.2, z1: 2.8, x2: 4.2, z2: 4.7, halfW: 0.4, halfD: 0.62, speed: 1.5, phase: 0.8 },
    ],
    spinners: [
      { x: 0, z: 0, armLength: 2.85, armHalfWidth: 0.34, speed: 1.12, phase: 0, arms: 2 },
    ],
    stars: [
      { x: -4.4, z: 0.4 },
      { x: 0, z: -3.8 },
      { x: 4.2, z: 3.8 },
      { x: 8.4, z: -0.6 },
    ],
    parTimeSec: 18,
  },
];

/** Check if point (x, z) lies safely on any walkable slab or start/goal sanctuary pad */
export function isPointOnSafePath(
  x: number,
  z: number,
  spec: DragStageSpec,
  edgeGrace = 0.2
): boolean {
  const ds = Math.hypot(x - spec.start.x, z - spec.start.z);
  if (ds <= spec.start.radius + edgeGrace) return true;

  const dg = Math.hypot(x - spec.goal.x, z - spec.goal.z);
  if (dg <= spec.goal.radius + edgeGrace) return true;

  for (let i = 0; i < spec.segments.length; i++) {
    const seg = spec.segments[i];
    if (
      Math.abs(x - seg.x) <= seg.w * 0.5 + edgeGrace &&
      Math.abs(z - seg.z) <= seg.d * 0.5 + edgeGrace
    ) {
      return true;
    }
  }
  return false;
}

/** Evaluate oscillating position of a sliding gate at elapsed time t */
export function evalGatePosition(gate: SlidingGate, elapsedSec: number): { x: number; z: number } {
  const u = 0.5 + 0.5 * Math.sin(elapsedSec * gate.speed + gate.phase);
  return {
    x: gate.x1 + (gate.x2 - gate.x1) * u,
    z: gate.z1 + (gate.z2 - gate.z1) * u,
  };
}

/** Evaluate obstacle collision AND return outward knockback unit normal away from the obstacle */
export function checkObstacleHitDetailed(
  x: number,
  z: number,
  heroRadius: number,
  spec: DragStageSpec,
  elapsedSec: number
): ObstacleHitResult {
  // 1. Static stone/crystal pillars
  for (let i = 0; i < spec.pillars.length; i++) {
    const p = spec.pillars[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < p.radius + heroRadius) {
      const inv = dist > 0.001 ? 1 / dist : 1;
      return { hit: true, nx: dist > 0.001 ? dx * inv : 0, nz: dist > 0.001 ? dz * inv : 1 };
    }
  }

  // 2. Sliding guardian gates (axis-aligned rounded box check + outward normal)
  for (let i = 0; i < spec.gates.length; i++) {
    const g = spec.gates[i];
    const pos = evalGatePosition(g, elapsedSec);
    const rx = x - pos.x;
    const rz = z - pos.z;
    const clampedX = Math.max(-g.halfW, Math.min(g.halfW, rx));
    const clampedZ = Math.max(-g.halfD, Math.min(g.halfD, rz));
    const dx = rx - clampedX;
    const dz = rz - clampedZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < heroRadius * heroRadius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        return { hit: true, nx: dx / dist, nz: dz / dist };
      }
      // Deep inside gate center: push out along nearest edge
      const penX = g.halfW - Math.abs(rx);
      const penZ = g.halfD - Math.abs(rz);
      if (penX < penZ) return { hit: true, nx: rx >= 0 ? 1 : -1, nz: 0 };
      return { hit: true, nx: 0, nz: rz >= 0 ? 1 : -1 };
    }
  }

  // 3. Rotating rune-blade spinners
  for (let i = 0; i < spec.spinners.length; i++) {
    const sp = spec.spinners[i];
    const relX = x - sp.x;
    const relZ = z - sp.z;
    const distSq = relX * relX + relZ * relZ;
    const maxR = sp.armLength + heroRadius;
    if (distSq > maxR * maxR) continue;

    // Hub center collision
    const hubR = 0.55 + heroRadius;
    if (distSq < hubR * hubR) {
      const d = Math.sqrt(distSq);
      return { hit: true, nx: d > 0.001 ? relX / d : 0, nz: d > 0.001 ? relZ / d : 1 };
    }

    const angle = elapsedSec * sp.speed + sp.phase;
    const testBar = (barAngle: number): ObstacleHitResult | null => {
      const c = Math.cos(-barAngle);
      const s = Math.sin(-barAngle);
      const lx = relX * c - relZ * s;
      const lz = relX * s + relZ * c;
      const cx = Math.max(-sp.armLength, Math.min(sp.armLength, lx));
      const cz = Math.max(-sp.armHalfWidth, Math.min(sp.armHalfWidth, lz));
      const dx = lx - cx;
      const dz = lz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < heroRadius * heroRadius) {
        // Combine normal outward from bar + tangential sweep direction of rotating blade!
        const tangSign = sp.speed >= 0 ? 1 : -1;
        const lnx = dx;
        const lnz = dz + (Math.abs(dz) < 0.05 ? tangSign * (lx >= 0 ? 1 : -1) * 0.6 : 0);
        const len = Math.hypot(lnx, lnz) || 1;
        const ux = lnx / len;
        const uz = lnz / len;
        // Rotate local normal back to world space
        const wc = Math.cos(barAngle);
        const ws = Math.sin(barAngle);
        return {
          hit: true,
          nx: ux * wc - uz * ws,
          nz: ux * ws + uz * wc,
        };
      }
      return null;
    };

    const hitA = testBar(angle);
    if (hitA) return hitA;
    if (sp.arms === 4) {
      const hitB = testBar(angle + Math.PI * 0.5);
      if (hitB) return hitB;
    }
  }

  return { hit: false, nx: 0, nz: 0 };
}

export function checkObstacleHit(
  x: number,
  z: number,
  heroRadius: number,
  spec: DragStageSpec,
  elapsedSec: number
): boolean {
  return checkObstacleHitDetailed(x, z, heroRadius, spec, elapsedSec).hit;
}
