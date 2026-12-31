import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GAME_WORDS } from '../constants';
import {
  BulletType,
  WeaponVisualKind,
  ZombieEntity,
  ZombieKind,
  ZombieProjectile,
  NuclearMissile,
  NuclearCloud,
  NuclearCrater,
  TerrainPatch,
  BeamEffect,
  ZombieShockwave,
  ZombieParticle,
  ShellCasing,
  RainStreak,
  ZombieFloatingText,
  BULLET_VISUALS,
  TURRET_CONE_HALF_ANGLE,
  createRainStreaks,
  createBattlefieldTerrain,
  getOutpostGeometry,
  renderZombieScene,
} from '../utils/zombieCanvasRenderer';
import { hyperWarpAudio } from '../utils/hyperWarpAudio';
import {
  TypingSpotlightTutorial,
  TypingTutorialReplayButton,
  TypingTutorialToast,
  hasSeenTypingTutorial,
  markTypingTutorialSeen,
  hasSeenTypingFeature,
  markTypingFeatureSeen,
  initTypingTutorialForRun,
} from './TypingSpotlightTutorial';

type ZombieTutStep = 'none' | 'regular_ammo' | 'special_slot' | 'nuclear_slot';

interface ZombieDefenseGameProps {
  onExit: () => void;
}

type DifficultyKey = 'super_easy' | 'easy' | 'normal' | 'hard' | 'super_hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

interface AmmoSlot {
  id: number;
  word: string; // 1 word regular, 2 words Special, 5 words Nuclear
  type: BulletType | 'special' | 'nuclear';
  empowered: boolean;
  isSpecial: boolean;
  isNuclear?: boolean;
  status: 'ready' | 'reloading';
  reloadProgress: number; // 0..1
  reloadDuration: number; // seconds
  reloadElapsed: number; // seconds
  typedIndex: number;
}

interface BarrageState {
  active: boolean;
  kind: 'gatling' | 'rocket';
  remaining: number; // seconds (starts at 2.0s)
  fireAccum: number;
}

interface DifficultyConfig {
  id: DifficultyKey;
  label: string;
  subtitle: string;
  barricadeHp: number;
  hpMult: number;
  speedMult: number;
  spawnInterval: number;
  bossInterval: number;
  scoreMultiplier: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  super_easy: {
    id: 'super_easy',
    label: 'Siêu Dễ',
    subtitle: 'Rất chậm • 6 Hàng Rào',
    barricadeHp: 6,
    hpMult: 0.52,
    speedMult: 0.48,
    spawnInterval: 3.45,
    bossInterval: 14,
    scoreMultiplier: 1,
  },
  easy: {
    id: 'easy',
    label: 'Dễ',
    subtitle: 'Nhịp chậm • 5 Hàng Rào',
    barricadeHp: 5,
    hpMult: 0.65,
    speedMult: 0.68,
    spawnInterval: 2.6,
    bossInterval: 16,
    scoreMultiplier: 1.2,
  },
  normal: {
    id: 'normal',
    label: 'Thường',
    subtitle: 'Vừa sức • 5 Hàng Rào',
    barricadeHp: 5,
    hpMult: 0.82,
    speedMult: 0.85,
    spawnInterval: 2.15,
    bossInterval: 18,
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    subtitle: 'Cân bằng • 4 Hàng Rào',
    barricadeHp: 4,
    hpMult: 1.0,
    speedMult: 1.0,
    spawnInterval: 1.75,
    bossInterval: 20,
    scoreMultiplier: 2,
  },
  super_hard: {
    id: 'super_hard',
    label: 'Siêu Khó',
    subtitle: 'Đông & nhanh • 3 Hàng Rào',
    barricadeHp: 3,
    hpMult: 1.32,
    speedMult: 1.22,
    spawnInterval: 1.4,
    bossInterval: 22,
    scoreMultiplier: 2.5,
  },
};

const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.super_easy,
  DIFFICULTIES.easy,
  DIFFICULTIES.normal,
  DIFFICULTIES.hard,
  DIFFICULTIES.super_hard,
];

const REGULAR_AMMO_SLOTS = 6;
const RELOAD_SECONDS = 1.85;
const SPECIAL_RELOAD_SECONDS = 15;
const NUCLEAR_INITIAL_COOLDOWN = 20;
const NUCLEAR_RELOAD_SECONDS = 30;
const NUKE_BLAST_RADIUS = 275;
const EMPOWERED_AMMO_CHANCE = 0.18;
const EMPOWERED_SPECIAL_CHANCE = 0.25;
const EMPOWERED_NUCLEAR_CHANCE = 0.28;
const BARRAGE_DURATION = 2.0;

const STORAGE_SCORES_KEY = 'zombie_defense_highscores_v2';
const STORAGE_MUTED_KEY = 'zombie_defense_muted';

const CLEAN_WORDS: string[] = Array.from(
  new Set(
    GAME_WORDS.map((w) => w.trim().toLowerCase()).filter(
      (w) => w.length >= 2 && /^[a-z]+$/.test(w)
    )
  )
);

interface HudSnapshot {
  score: number;
  wave: number;
  kills: number;
  bossKills: number;
  barricadeHp: number;
  maxBarricadeHp: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  banner: string | null;
}

interface ZombieSimulation {
  width: number;
  height: number;
  elapsed: number;
  nextId: number;
  score: number;
  wave: number;
  kills: number;
  bossKills: number;
  spawnsSinceBoss: number;
  spawnTimer: number;
  barricadeHp: number;
  maxBarricadeHp: number;
  barricadeHitFlash: number;
  barricadeRepairFlash: number;
  screenShake: number;
  turretAngle: number;
  targetTurretAngle: number;
  turretRecoil: number;
  muzzleFlash: number;
  muzzleColor: string;
  barrelSpin: number;
  activeWeapon: WeaponVisualKind;
  activeWeaponEmpowered: boolean;
  weaponSwapAnim: number;
  nuclearLauncherDeploy: number;
  nuclearButtonFlash: number;
  nukeFlash: number;
  barrage: BarrageState;
  typedPrefix: string;
  ammo: AmmoSlot[];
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

function loadHighScores(): Record<DifficultyKey, number> {
  const defaults: Record<DifficultyKey, number> = {
    super_easy: 0,
    easy: 0,
    normal: 0,
    hard: 0,
    super_hard: 0,
  };
  try {
    const raw = localStorage.getItem(STORAGE_SCORES_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function saveHighScores(scores: Record<DifficultyKey, number>) {
  try {
    localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota issues
  }
}

function loadMutedPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function getRandomBulletType(): BulletType {
  const r = Math.random();
  if (r < 0.3) return 'explosive';
  if (r < 0.56) return 'piercing';
  if (r < 0.76) return 'cluster';
  if (r < 0.9) return 'lightning';
  return 'laser';
}

function getWeaponDamage(type: BulletType, empowered: boolean): number {
  const mult = empowered ? 2.55 : 1;
  switch (type) {
    case 'piercing':
      return Math.round(34 * mult);
    case 'explosive':
      return Math.round(48 * mult);
    case 'cluster':
      return Math.round(24 * mult);
    case 'laser':
      return Math.round(74 * mult);
    case 'lightning':
      return Math.round(30 * mult);
  }
}

function getVisualForSlot(slot: AmmoSlot): WeaponVisualKind {
  if (slot.isNuclear) return 'nuclear';
  if (slot.isSpecial) {
    return slot.empowered ? 'rocket' : 'gatling';
  }
  return slot.type as BulletType;
}

function pickDistinctSingleWord(existingSlots: AmmoSlot[]): string {
  const usedFirstWords = new Set<string>(
    existingSlots.map((s) => s.word.split(' ')[0])
  );
  const usedFirstLetters = new Set<string>(
    existingSlots.filter((s) => s.status === 'ready').map((s) => s.word[0])
  );
  const ideal = CLEAN_WORDS.filter(
    (w) => !usedFirstWords.has(w) && !usedFirstLetters.has(w[0])
  );
  if (ideal.length > 0) return ideal[Math.floor(Math.random() * ideal.length)];
  const distinct = CLEAN_WORDS.filter((w) => !usedFirstWords.has(w));
  const pool = distinct.length > 0 ? distinct : CLEAN_WORDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickTwoWordPhrase(existingSlots: AmmoSlot[]): string {
  const w1 = pickDistinctSingleWord(existingSlots);
  let w2 = CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)];
  for (let i = 0; i < 6 && w2 === w1; i++) {
    w2 = CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)];
  }
  return `${w1} ${w2}`;
}

function pickFiveWordPhrase(existingSlots: AmmoSlot[]): string {
  const shortPool = CLEAN_WORDS.filter((w) => w.length >= 2 && w.length <= 5);
  const pool = shortPool.length >= 12 ? shortPool : CLEAN_WORDS;
  const usedFirstLetters = new Set<string>(
    existingSlots.filter((s) => s.status === 'ready').map((s) => s.word[0])
  );
  const firstCandidates = pool.filter((w) => !usedFirstLetters.has(w[0]));
  const firstPool = firstCandidates.length > 0 ? firstCandidates : pool;

  const picked: string[] = [firstPool[Math.floor(Math.random() * firstPool.length)]];
  const chosenSet = new Set<string>(picked);
  while (picked.length < 5) {
    const cand = pool[Math.floor(Math.random() * pool.length)];
    if (!chosenSet.has(cand)) {
      chosenSet.add(cand);
      picked.push(cand);
    }
  }
  return picked.join(' ');
}

function findDensestZombieCluster(
  zombies: ZombieEntity[],
  width: number,
  height: number,
  barricadeX: number
): { x: number; y: number } {
  const living = zombies.filter((z) => z.hp > 0);
  if (living.length === 0) {
    return {
      x: barricadeX + (width - barricadeX) * 0.56,
      y: height * 0.5,
    };
  }

  let bestScore = -1;
  let bestCenter = { x: living[0].x, y: living[0].y };
  const evalRadius = 190;

  for (let i = 0; i < living.length; i++) {
    const anchor = living[i];
    let weightSum = 0;
    let sumX = 0;
    let sumY = 0;
    for (let j = 0; j < living.length; j++) {
      const other = living[j];
      const d = Math.hypot(other.x - anchor.x, other.y - anchor.y);
      if (d <= evalRadius) {
        const w = other.kind === 'boss' ? 3.5 : other.kind === 'tank' ? 1.6 : 1.0;
        weightSum += w;
        sumX += other.x * w;
        sumY += other.y * w;
      }
    }
    if (weightSum > bestScore) {
      bestScore = weightSum;
      bestCenter = { x: sumX / weightSum, y: sumY / weightSum };
    }
  }

  return {
    x: Math.max(barricadeX + 95, Math.min(width - 65, bestCenter.x)),
    y: Math.max(92, Math.min(height - 82, bestCenter.y)),
  };
}

function createAmmoRack(startId: number): AmmoSlot[] {
  const slots: AmmoSlot[] = [];
  const guaranteed: BulletType[] = ['piercing', 'explosive', 'cluster', 'lightning', 'laser'];

  // 6 regular special-ammo slots
  for (let i = 0; i < REGULAR_AMMO_SLOTS; i++) {
    const word = pickDistinctSingleWord(slots);
    const type = i < guaranteed.length ? guaranteed[i] : getRandomBulletType();
    const empowered =
      i === REGULAR_AMMO_SLOTS - 1
        ? Math.random() < 0.35
        : Math.random() < EMPOWERED_AMMO_CHANCE;
    slots.push({
      id: startId + i,
      word,
      type,
      empowered,
      isSpecial: false,
      isNuclear: false,
      status: 'ready',
      reloadProgress: 1,
      reloadDuration: RELOAD_SECONDS,
      reloadElapsed: RELOAD_SECONDS,
      typedIndex: 0,
    });
  }

  // Dedicated Special Heavy Weapon slot (2-word activation, 15s cooldown)
  const specialWord = pickTwoWordPhrase(slots);
  slots.push({
    id: startId + REGULAR_AMMO_SLOTS,
    word: specialWord,
    type: 'special',
    empowered: Math.random() < EMPOWERED_SPECIAL_CHANCE,
    isSpecial: true,
    isNuclear: false,
    status: 'ready',
    reloadProgress: 1,
    reloadDuration: SPECIAL_RELOAD_SECONDS,
    reloadElapsed: SPECIAL_RELOAD_SECONDS,
    typedIndex: 0,
  });

  // Dedicated Nuclear Missile slot below Special (starts on 20s initial cooldown, then 30s, 5-word sentence)
  const nuclearWord = pickFiveWordPhrase(slots);
  slots.push({
    id: startId + REGULAR_AMMO_SLOTS + 1,
    word: nuclearWord,
    type: 'nuclear',
    empowered: Math.random() < EMPOWERED_NUCLEAR_CHANCE,
    isSpecial: false,
    isNuclear: true,
    status: 'reloading',
    reloadProgress: 0,
    reloadDuration: NUCLEAR_INITIAL_COOLDOWN,
    reloadElapsed: 0,
    typedIndex: 0,
  });

  return slots;
}

function createInitialSim(width = 1024, height = 640): ZombieSimulation {
  return {
    width,
    height,
    elapsed: 0,
    nextId: 100,
    score: 0,
    wave: 1,
    kills: 0,
    bossKills: 0,
    spawnsSinceBoss: 0,
    spawnTimer: 0.65,
    barricadeHp: DIFFICULTIES.normal.barricadeHp,
    maxBarricadeHp: DIFFICULTIES.normal.barricadeHp,
    barricadeHitFlash: 0,
    barricadeRepairFlash: 0,
    screenShake: 0,
    turretAngle: 0,
    targetTurretAngle: 0,
    turretRecoil: 0,
    muzzleFlash: 0,
    muzzleColor: '#38bdf8',
    barrelSpin: 0,
    activeWeapon: 'piercing',
    activeWeaponEmpowered: false,
    weaponSwapAnim: 0,
    nuclearLauncherDeploy: 0,
    nuclearButtonFlash: 0,
    nukeFlash: 0,
    barrage: {
      active: false,
      kind: 'gatling',
      remaining: 0,
      fireAccum: 0,
    },
    typedPrefix: '',
    ammo: createAmmoRack(1),
    terrain: createBattlefieldTerrain(),
    craters: [],
    nukes: [],
    clouds: [],
    zombies: [],
    projectiles: [],
    beams: [],
    shockwaves: [],
    particles: [],
    shells: [],
    rain: createRainStreaks(55),
    floatingTexts: [],
  };
}

const WeaponIcon: React.FC<{
  type: BulletType | 'special' | 'nuclear';
  empowered?: boolean;
  className?: string;
}> = ({ type, empowered = false, className = 'w-4 h-4' }) => {
  if (type === 'nuclear') {
    // Radiation Trefoil Icon
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <circle cx="12" cy="12" r="2.3" />
        <path d="M12 2a10 10 0 0 0-8.66 5l4.33 2.5A5 5 0 0 1 12 7V2Z" />
        <path d="M20.66 7A10 10 0 0 0 12 2v5a5 5 0 0 1 4.33 2.5L20.66 7Z" />
        <path d="M12 22a10 10 0 0 0 8.66-5l-4.33-2.5A5 5 0 0 1 12 17v5Z" opacity="0" />
        <path d="M7.67 14.5 3.34 17A10 10 0 0 0 12 22v-5a5 5 0 0 1-4.33-2.5Z" />
        <path d="M16.33 14.5A5 5 0 0 1 12 17v5a10 10 0 0 0 8.66-5l-4.33-2.5Z" />
      </svg>
    );
  }
  if (type === 'special') {
    if (empowered) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
          <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
        <path d="M3 8h13M3 12h16M3 16h13M16 6l5 6-5 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  switch (type) {
    case 'piercing':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <path d="M4 12h16m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'explosive':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <circle cx="12" cy="13" r="6" />
          <path d="M12 7V3m-3 2 3-2 3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cluster':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <circle cx="12" cy="7" r="2.8" />
          <circle cx="7" cy="16" r="2.8" />
          <circle cx="17" cy="16" r="2.8" />
        </svg>
      );
    case 'laser':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <path d="M3 12h18M12 5l2 3m0 8-2 3M7 8l2 2m0 4-2 2" strokeLinecap="round" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
          <path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

const GearIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);

const ZombieDefenseGame: React.FC<ZombieDefenseGameProps> = ({ onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [difficulty, setDifficulty] = useState<DifficultyKey>('normal');
  const [muted, setMuted] = useState<boolean>(() => loadMutedPreference());
  const [highScores, setHighScores] = useState<Record<DifficultyKey, number>>(() =>
    loadHighScores()
  );
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ammoView, setAmmoView] = useState<AmmoSlot[]>(() => createAmmoRack(1));
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    wave: 1,
    kills: 0,
    bossKills: 0,
    barricadeHp: DIFFICULTIES.normal.barricadeHp,
    maxBarricadeHp: DIFFICULTIES.normal.barricadeHp,
    bossHp: null,
    bossMaxHp: null,
    banner: null,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const regularRackRef = useRef<HTMLDivElement | null>(null);
  const specialSlotRef = useRef<HTMLDivElement | null>(null);
  const nuclearSlotRef = useRef<HTMLDivElement | null>(null);

  const [tutStep, setTutStep] = useState<ZombieTutStep>('none');
  const tutStepRef = useRef<ZombieTutStep>('none');
  const tutPreviewActiveRef = useRef(false);
  const tutResumeTimerRef = useRef<number | null>(null);
  const [tutToast, setTutToast] = useState<string | null>(null);
  const [tutLayout, setTutLayout] = useState<{
    vw: number;
    vh: number;
    regularRect: { x: number; y: number; w: number; h: number } | null;
    specialRect: { x: number; y: number; w: number; h: number } | null;
    nuclearRect: { x: number; y: number; w: number; h: number } | null;
  }>({
    vw: 1280,
    vh: 720,
    regularRect: null,
    specialRect: null,
    nuclearRect: null,
  });

  const clearTutPreview = useCallback(() => {
    if (tutResumeTimerRef.current !== null) {
      window.clearTimeout(tutResumeTimerRef.current);
      tutResumeTimerRef.current = null;
    }
    tutPreviewActiveRef.current = false;
  }, []);

  const setTutorialStep = useCallback((next: ZombieTutStep) => {
    tutStepRef.current = next;
    setTutStep(next);
  }, []);

  useEffect(() => {
    return () => clearTutPreview();
  }, [clearTutPreview]);

  const measureTutorialLayout = useCallback(() => {
    const container = containerRef.current;
    const cRect = container?.getBoundingClientRect();
    if (!cRect) return;
    const toRel = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      return {
        x: r.left - cRect.left - 5,
        y: r.top - cRect.top - 5,
        w: r.width + 10,
        h: r.height + 10,
      };
    };
    setTutLayout({
      vw: Math.max(320, Math.round(cRect.width)),
      vh: Math.max(240, Math.round(cRect.height)),
      regularRect: toRel(regularRackRef.current),
      specialRect: toRel(specialSlotRef.current),
      nuclearRect: toRel(nuclearSlotRef.current),
    });
  }, []);

  const showTutToast = useCallback((msg: string) => {
    setTutToast(msg);
    window.setTimeout(() => {
      setTutToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const finishTutorial = useCallback(
    (msg?: string) => {
      clearTutPreview();
      if (tutStepRef.current === 'nuclear_slot') {
        markTypingFeatureSeen('zombie', 'nuclear');
      } else if (tutStepRef.current === 'special_slot') {
        markTypingFeatureSeen('zombie', 'special');
      } else {
        markTypingTutorialSeen('zombie');
      }
      setTutorialStep('none');
      if (msg) showTutToast(msg);
    },
    [clearTutPreview, setTutorialStep, showTutToast]
  );

  const replayTutorial = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const sim = simRef.current;
    const nuc = sim.ammo.find((s) => s.isNuclear);
    const sp = sim.ammo.find((s) => s.isSpecial);
    if (nuc && nuc.status === 'ready') {
      setTutorialStep('nuclear_slot');
    } else if (sp && sp.status === 'ready') {
      setTutorialStep('special_slot');
    } else {
      setTutorialStep('regular_ammo');
    }
    window.requestAnimationFrame(measureTutorialLayout);
  }, [measureTutorialLayout, setTutorialStep]);

  useEffect(() => {
    if (tutStep === 'none') return;
    const onResize = () => measureTutorialLayout();
    measureTutorialLayout();
    const id = window.setTimeout(measureTutorialLayout, 120);
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('resize', onResize);
    };
  }, [tutStep, measureTutorialLayout]);
  const simRef = useRef<ZombieSimulation>(createInitialSim());
  const phaseRef = useRef<GamePhase>(phase);
  const difficultyRef = useRef<DifficultyKey>(difficulty);
  const highScoresRef = useRef<Record<DifficultyKey, number>>(highScores);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  useEffect(() => {
    highScoresRef.current = highScores;
  }, [highScores]);

  useEffect(() => {
    hyperWarpAudio.setMuted(muted);
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, String(muted));
    } catch {
      // Ignore storage issues
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      hyperWarpAudio.setMuted(next);
      if (!next) hyperWarpAudio.unlock();
      return next;
    });
  }, []);

  const syncAmmoView = useCallback(() => {
    setAmmoView(simRef.current.ammo.map((s) => ({ ...s })));
  }, []);

  const syncHud = useCallback((overrides?: Partial<HudSnapshot>) => {
    const sim = simRef.current;
    const boss = sim.zombies.find((z) => z.kind === 'boss');
    setHud((prev) => ({
      ...prev,
      score: sim.score,
      wave: sim.wave,
      kills: sim.kills,
      bossKills: sim.bossKills,
      barricadeHp: sim.barricadeHp,
      maxBarricadeHp: sim.maxBarricadeHp,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : null,
      bossMaxHp: boss ? Math.ceil(boss.maxHp) : null,
      ...overrides,
    }));
  }, []);

  const showBanner = useCallback((text: string, durationMs = 2400) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setHud((prev) => ({ ...prev, banner: text }));
    bannerTimerRef.current = window.setTimeout(() => {
      setHud((prev) => ({ ...prev, banner: null }));
    }, durationMs);
  }, []);

  const switchTurretWeapon = useCallback(
    (weapon: WeaponVisualKind, empowered: boolean, forceAnim = false) => {
      const sim = simRef.current;
      if (
        forceAnim ||
        sim.activeWeapon !== weapon ||
        sim.activeWeaponEmpowered !== empowered
      ) {
        sim.activeWeapon = weapon;
        sim.activeWeaponEmpowered = empowered;
        sim.weaponSwapAnim = 1.0;
      }
    },
    []
  );

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      kind:
        | 'hit'
        | 'explosive'
        | 'mega_explosive'
        | 'rocket'
        | 'zombie_die'
        | 'boss_die'
        | 'barricade'
        | 'lightning'
    ) => {
      const sim = simRef.current;
      const count =
        kind === 'boss_die'
          ? 74
          : kind === 'mega_explosive'
          ? 56
          : kind === 'explosive'
          ? 36
          : kind === 'rocket'
          ? 28
          : kind === 'barricade'
          ? 24
          : kind === 'zombie_die'
          ? 18
          : kind === 'lightning'
          ? 15
          : 7;

      const palette =
        kind === 'boss_die'
          ? ['#ffffff', '#34d399', '#fde047', '#f97316', '#f43f5e']
          : kind === 'mega_explosive'
          ? ['#ffffff', '#fde047', '#fb923c', '#ef4444', '#f43f5e']
          : kind === 'explosive' || kind === 'rocket'
          ? ['#ffffff', '#fef08a', '#fb923c', '#ef4444']
          : kind === 'lightning'
          ? ['#ffffff', '#22d3ee', '#fde047']
          : kind === 'barricade'
          ? ['#ffffff', '#f87171', '#fbbf24']
          : kind === 'zombie_die'
          ? ['#a3e635', '#22c55e', '#10b981', '#fef08a']
          : ['#ffffff', '#fde047', '#38bdf8'];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed =
          kind === 'boss_die' || kind === 'mega_explosive'
            ? 100 + Math.random() * 310
            : kind === 'explosive' || kind === 'rocket'
            ? 80 + Math.random() * 230
            : 45 + Math.random() * 145;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size:
            kind === 'boss_die' || kind === 'mega_explosive'
              ? 2.4 + Math.random() * 5.2
              : kind === 'explosive' || kind === 'rocket'
              ? 2 + Math.random() * 4
              : 1.5 + Math.random() * 2.8,
          life: 0,
          maxLife:
            kind === 'boss_die' || kind === 'mega_explosive'
              ? 0.65 + Math.random() * 0.65
              : kind === 'explosive' || kind === 'rocket'
              ? 0.35 + Math.random() * 0.4
              : 0.24 + Math.random() * 0.28,
          color: palette[Math.floor(Math.random() * palette.length)],
          glow: true,
          drag: 0.93,
        });
      }

      if (kind !== 'hit') {
        sim.shockwaves.push({
          x,
          y,
          radius: 8,
          maxRadius:
            kind === 'boss_die'
              ? 200
              : kind === 'mega_explosive'
              ? 225
              : kind === 'explosive'
              ? 128
              : kind === 'rocket'
              ? 96
              : kind === 'barricade'
              ? 85
              : 46,
          life: 0,
          maxLife:
            kind === 'boss_die' || kind === 'mega_explosive'
              ? 0.65
              : kind === 'explosive' || kind === 'rocket'
              ? 0.4
              : 0.3,
          color:
            kind === 'boss_die'
              ? '#34d399'
              : kind === 'mega_explosive'
              ? '#fde047'
              : kind === 'explosive' || kind === 'rocket'
              ? '#f97316'
              : kind === 'lightning'
              ? '#22d3ee'
              : kind === 'barricade'
              ? '#f87171'
              : '#4ade80',
          lineWidth:
            kind === 'boss_die' || kind === 'mega_explosive'
              ? 5.5
              : kind === 'explosive' || kind === 'rocket'
              ? 3.8
              : 2.4,
        });

        if (kind === 'mega_explosive') {
          sim.shockwaves.push({
            x,
            y,
            radius: 18,
            maxRadius: 270,
            life: 0,
            maxLife: 0.78,
            color: '#ef4444',
            lineWidth: 4,
          });
        }
      }
    },
    []
  );

  const fireSpecialAmmo = useCallback(
    (slot: AmmoSlot) => {
      const sim = simRef.current;
      const { turretX, turretY, barricadeX, launcherX, launcherY } = getOutpostGeometry(
        sim.width,
        sim.height
      );
      const isEmpowered = slot.empowered;

      // Mark slot reloading
      slot.status = 'reloading';
      slot.reloadElapsed = 0;
      slot.reloadProgress = 0;
      slot.typedIndex = 0;

      // Clear dark spotlight overlay immediately when firing a guided weapon so the player sees the firepower clearly
      if (slot.isNuclear && tutStepRef.current === 'nuclear_slot') {
        markTypingFeatureSeen('zombie', 'nuclear');
        clearTutPreview();
        tutPreviewActiveRef.current = true;
        setTutorialStep('none');
        tutResumeTimerRef.current = window.setTimeout(() => {
          tutResumeTimerRef.current = null;
          tutPreviewActiveRef.current = false;
        }, 2000);
      } else if (slot.isSpecial && tutStepRef.current === 'special_slot') {
        markTypingFeatureSeen('zombie', 'special');
        clearTutPreview();
        tutPreviewActiveRef.current = true;
        setTutorialStep('none');
        tutResumeTimerRef.current = window.setTimeout(() => {
          tutResumeTimerRef.current = null;
          tutPreviewActiveRef.current = false;
          if (phaseRef.current !== 'playing') return;
          const nucReady = simRef.current.ammo.some((s) => s.isNuclear && s.status === 'ready');
          if (nucReady && !hasSeenTypingFeature('zombie', 'nuclear') && tutStepRef.current === 'none') {
            setTutorialStep('nuclear_slot');
            window.requestAnimationFrame(measureTutorialLayout);
          }
        }, 1600);
      } else if (!slot.isSpecial && !slot.isNuclear && tutStepRef.current === 'regular_ammo') {
        markTypingTutorialSeen('zombie');
        clearTutPreview();
        tutPreviewActiveRef.current = true;
        setTutorialStep('none');
        tutResumeTimerRef.current = window.setTimeout(() => {
          tutResumeTimerRef.current = null;
          tutPreviewActiveRef.current = false;
          if (phaseRef.current !== 'playing') return;
          const specialReady = simRef.current.ammo.some((s) => s.isSpecial && s.status === 'ready');
          if (specialReady && !hasSeenTypingFeature('zombie', 'special') && tutStepRef.current === 'none') {
            setTutorialStep('special_slot');
            window.requestAnimationFrame(measureTutorialLayout);
          }
        }, 1150);
      }

      // NUCLEAR MISSILE SLOT: Curved high-arc launch from side launcher onto densest zombie cluster!
      if (slot.isNuclear) {
        slot.reloadDuration = NUCLEAR_RELOAD_SECONDS;
        sim.nuclearButtonFlash = 1.0;
        sim.nuclearLauncherDeploy = 1.0;

        const target = findDensestZombieCluster(
          sim.zombies,
          sim.width,
          sim.height,
          barricadeX
        );
        const startX = launcherX + 12;
        const startY = launcherY - 10;
        const ctrlX = startX + (target.x - startX) * (isEmpowered ? 0.45 : 0.42);
        const ctrlY =
          Math.min(startY, target.y) -
          Math.max(isEmpowered ? 275 : 240, sim.height * (isEmpowered ? 0.48 : 0.44));

        sim.nukes.push({
          id: sim.nextId++,
          startX,
          startY,
          ctrlX,
          ctrlY,
          targetX: target.x,
          targetY: target.y,
          x: startX,
          y: startY,
          angle: Math.atan2(ctrlY - startY, ctrlX - startX),
          elapsed: 0,
          duration: isEmpowered ? 1.85 : 1.55,
          empowered: isEmpowered,
          trail: [{ x: startX, y: startY, alpha: 1 }],
        });

        // Fiery ignition smoke & exhaust blast at the side launcher pad
        const ignitionCount = isEmpowered ? 38 : 26;
        for (let k = 0; k < ignitionCount; k++) {
          const a = Math.random() * Math.PI * 2;
          const sp = (isEmpowered ? 45 : 35) + Math.random() * (isEmpowered ? 175 : 135);
          const isSmoke = k % 3 === 2;
          sim.particles.push({
            x: startX + (Math.random() - 0.5) * 14,
            y: startY + (Math.random() - 0.5) * 10,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: (isEmpowered ? 4 : 3) + Math.random() * (isEmpowered ? 6 : 4.5),
            life: 0,
            maxLife: 0.45 + Math.random() * 0.45,
            color: isSmoke
              ? '#a8a29e'
              : isEmpowered
              ? k % 2 === 0
                ? '#fef08a'
                : '#f97316'
              : k % 2 === 0
              ? '#fde047'
              : '#ea580c',
            glow: !isSmoke,
            drag: 0.91,
          });
        }
        sim.screenShake = Math.max(sim.screenShake, isEmpowered ? 13 : 8);
        hyperWarpAudio.playBossAlert();
        hyperWarpAudio.playMissileLaunch(1);
        if (isEmpowered) hyperWarpAudio.playMissileLaunch(-1);
        showBanner(isEmpowered ? '★ Siêu Hạt Nhân' : '☢ Tên Lửa Hạt Nhân', 1500);
        syncAmmoView();
        return;
      }

      // SPECIAL SLOT: 2-second Gatling or Homing Rocket Barrage!
      if (slot.isSpecial) {
        const barrageKind: 'gatling' | 'rocket' = isEmpowered ? 'rocket' : 'gatling';
        switchTurretWeapon(barrageKind, isEmpowered, true);
        sim.barrage = {
          active: true,
          kind: barrageKind,
          remaining: BARRAGE_DURATION,
          fireAccum: 0.1, // fire immediately on first tick
        };
        sim.screenShake = Math.max(sim.screenShake, isEmpowered ? 9 : 5.5);
        hyperWarpAudio.playWaveClear();
        showBanner(isEmpowered ? '★ Mưa Tên Lửa' : 'Mưa Đạn', 1350);
        syncAmmoView();
        return;
      }

      const bulletType = slot.type as BulletType;
      if (!sim.barrage.active) {
        switchTurretWeapon(bulletType, isEmpowered, false);
      }

      // Aim at nearest zombie
      let targetX = sim.width * 0.85;
      let targetY = turretY;
      if (sim.zombies.length > 0) {
        const nearest = sim.zombies.reduce((best, cur) =>
          cur.x < best.x ? cur : best
        );
        targetX = nearest.x;
        targetY = nearest.y;
      }

      const angle = Math.atan2(targetY - turretY, Math.max(30, targetX - turretX));
      if (!sim.barrage.active) {
        sim.targetTurretAngle = angle;
        sim.turretAngle = angle;
      }
      sim.turretRecoil = 1;
      sim.muzzleFlash = 1;
      sim.muzzleColor = isEmpowered ? '#fde047' : BULLET_VISUALS[bulletType].color;
      sim.barrelSpin += 2.5;

      const muzzleX = turretX + Math.cos(angle) * 58;
      const muzzleY = turretY + Math.sin(angle) * 58;

      // Eject brass casing
      const ejectAngle = angle + Math.PI * 0.55 + (Math.random() - 0.5) * 0.4;
      sim.shells.push({
        x: turretX + Math.cos(angle) * 14,
        y: turretY + Math.sin(angle) * 14,
        vx: Math.cos(ejectAngle) * (75 + Math.random() * 55),
        vy: Math.sin(ejectAngle) * (75 + Math.random() * 55),
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 18,
        life: 0,
        maxLife: 1.5,
      });

      const damage = getWeaponDamage(bulletType, isEmpowered);

      if (isEmpowered) {
        sim.floatingTexts.push({
          x: turretX + 16,
          y: turretY - 42,
          text: `★ ${BULLET_VISUALS[bulletType].label}`,
          color: '#fde047',
          life: 0,
          maxLife: 0.72,
        });
      }

      if (bulletType === 'laser') {
        const rayLen = Math.hypot(sim.width, sim.height);
        const endX = muzzleX + Math.cos(angle) * rayLen;
        const endY = muzzleY + Math.sin(angle) * rayLen;

        sim.beams.push({
          id: sim.nextId++,
          kind: 'laser',
          points: [
            { x: muzzleX, y: muzzleY },
            { x: endX, y: endY },
          ],
          color: BULLET_VISUALS.laser.color,
          life: 0,
          maxLife: isEmpowered ? 0.42 : 0.28,
          width: isEmpowered ? 34 : 14,
          empowered: isEmpowered,
        });

        sim.screenShake = Math.max(sim.screenShake, isEmpowered ? 11 : 5);
        hyperWarpAudio.playLaser(isEmpowered ? 18 : 12);
        if (isEmpowered) hyperWarpAudio.playExplosion('medium');

        const dirX = Math.cos(angle);
        const dirY = Math.sin(angle);
        const hitWidth = isEmpowered ? 56 : 26;
        for (let i = 0; i < sim.zombies.length; i++) {
          const z = sim.zombies[i];
          const relX = z.x - muzzleX;
          const relY = z.y - muzzleY;
          const proj = relX * dirX + relY * dirY;
          if (proj < -10) continue;
          const perp = Math.abs(relX * -dirY + relY * dirX);
          if (perp <= z.radius + hitWidth) {
            z.hp -= damage;
            z.damageFlash = 1;
            spawnBurst(z.x, z.y, isEmpowered ? 'explosive' : 'hit');
          }
        }
      } else if (bulletType === 'piercing' && isEmpowered) {
        // Empowered Piercing: Triple fan of massive hyper-rail bolts!
        const spread = [-0.09, 0, 0.09];
        for (let s = 0; s < spread.length; s++) {
          const a = angle + spread[s];
          sim.projectiles.push({
            id: sim.nextId++,
            type: 'piercing',
            x: muzzleX,
            y: muzzleY,
            vx: Math.cos(a) * 1120,
            vy: Math.sin(a) * 1120,
            damage,
            hitIds: [],
            empowered: true,
          });
        }
        sim.screenShake = Math.max(sim.screenShake, 7.5);
        hyperWarpAudio.playLaser(16);
        hyperWarpAudio.playArmorBreak();
      } else {
        const speed = bulletType === 'explosive' ? (isEmpowered ? 720 : 760) : 980;
        sim.projectiles.push({
          id: sim.nextId++,
          type: bulletType,
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          damage,
          hitIds: [],
          empowered: isEmpowered,
        });

        if (bulletType === 'explosive') {
          hyperWarpAudio.playExplosion(isEmpowered ? 'medium' : 'small');
        } else if (bulletType === 'lightning') {
          hyperWarpAudio.playLockOn();
          hyperWarpAudio.playLaser(isEmpowered ? 14 : 6);
        } else {
          hyperWarpAudio.playLaser(isEmpowered ? 12 : 4);
        }
      }

      syncAmmoView();
    },
    [clearTutPreview, measureTutorialLayout, setTutorialStep, showBanner, spawnBurst, switchTurretWeapon, syncAmmoView]
  );

  const triggerGameOver = useCallback(() => {
    const sim = simRef.current;
    const diff = difficultyRef.current;
    const prevBest = highScoresRef.current[diff] ?? 0;

    if (sim.score > prevBest) {
      const updated = { ...highScoresRef.current, [diff]: sim.score };
      setHighScores(updated);
      saveHighScores(updated);
      setIsNewRecord(true);
    } else {
      setIsNewRecord(false);
    }

    hyperWarpAudio.playGameOver();
    setSettingsOpen(false);
    setPhase('gameover');
    syncHud({ banner: null });
  }, [syncHud]);

  const startGame = useCallback(
    (selectedDiff?: DifficultyKey) => {
      const activeDiff = selectedDiff ?? difficultyRef.current;
      if (selectedDiff) {
        setDifficulty(selectedDiff);
        difficultyRef.current = selectedDiff;
      }
      hyperWarpAudio.unlock();

      const cfg = DIFFICULTIES[activeDiff];
      const prevW = simRef.current.width;
      const prevH = simRef.current.height;
      const prevRain = simRef.current.rain;

      const fresh = createInitialSim(prevW, prevH);
      fresh.rain = prevRain;
      fresh.barricadeHp = cfg.barricadeHp;
      fresh.maxBarricadeHp = cfg.barricadeHp;
      fresh.spawnTimer = 0.35;
      simRef.current = fresh;

      setIsNewRecord(false);
      setSettingsOpen(false);
      setAmmoView(fresh.ammo.map((s) => ({ ...s })));
      setPhase('playing');
      syncHud({ banner: null });
      clearTutPreview();
      initTypingTutorialForRun('zombie', activeDiff, ['special', 'nuclear']);
      setTutorialStep('none');
    },
    [clearTutPreview, measureTutorialLayout, setTutorialStep, syncHud]
  );

  const returnToMenu = useCallback(() => {
    const sim = simRef.current;
    sim.zombies = [];
    sim.projectiles = [];
    sim.nukes = [];
    sim.clouds = [];
    sim.craters = [];
    sim.beams = [];
    sim.shockwaves = [];
    sim.particles = [];
    sim.shells = [];
    sim.floatingTexts = [];
    sim.typedPrefix = '';
    sim.barrage.active = false;
    sim.barrage.remaining = 0;
    sim.nuclearLauncherDeploy = 0;
    sim.nuclearButtonFlash = 0;
    sim.nukeFlash = 0;
    sim.barricadeHitFlash = 0;
    sim.barricadeRepairFlash = 0;
    sim.screenShake = 0;

    setSettingsOpen(false);
    setPhase('menu');
    syncHud({ banner: null, bossHp: null, bossMaxHp: null });
  }, [syncHud]);

  // ResizeObserver for HiDPI Canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.width = rect.width;
      simRef.current.height = rect.height;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Main 60 FPS Simulation & Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let ammoUiTimer = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const sim = simRef.current;
      const currentPhase = phaseRef.current;
      const cfg = DIFFICULTIES[difficultyRef.current];
      const { turretX, turretY, barricadeX } = getOutpostGeometry(sim.width, sim.height);
      const canvas = canvasRef.current;
      const ctx = canvas ? canvas.getContext('2d') : null;

      if (currentPhase !== 'paused') {
        sim.elapsed += dt;

        // Rain streaks
        for (let i = 0; i < sim.rain.length; i++) {
          const rn = sim.rain[i];
          rn.y += rn.speed * dt;
          rn.x -= rn.speed * 0.22 * dt;
          if (rn.y > 1.05 || rn.x < -0.05) {
            rn.y = -0.04;
            rn.x = Math.random() * 1.15;
          }
        }

        // Decay turret, swap animation, nuclear remote/launcher & barricade VFX
        sim.turretRecoil = Math.max(0, sim.turretRecoil - dt * 8);
        sim.muzzleFlash = Math.max(0, sim.muzzleFlash - dt * 11);
        sim.weaponSwapAnim = Math.max(0, sim.weaponSwapAnim - dt * 4.4);
        sim.nuclearButtonFlash = Math.max(0, sim.nuclearButtonFlash - dt * 3.5);
        sim.nukeFlash = Math.max(0, sim.nukeFlash - dt * 1.9);
        sim.barricadeHitFlash = Math.max(0, sim.barricadeHitFlash - dt * 2.4);
        sim.barricadeRepairFlash = Math.max(0, sim.barricadeRepairFlash - dt * 1.8);
        sim.screenShake = Math.max(0, sim.screenShake - dt * 26);

        // Auto-stow nuclear remote once launch finishes and nuclear slot is on cooldown
        const nukeReady = sim.ammo.some((s) => s.isNuclear && s.status === 'ready');
        if (
          sim.activeWeapon === 'nuclear' &&
          !nukeReady &&
          sim.nukes.length === 0 &&
          sim.nuclearButtonFlash <= 0.05
        ) {
          sim.activeWeapon = 'piercing';
          sim.activeWeaponEmpowered = false;
          sim.weaponSwapAnim = 1.0;
        }

        // Smoothly deploy/retract adjacent Nuclear Missile Launcher when holding nuclear remote or missile in flight
        const wantLauncher = sim.activeWeapon === 'nuclear' || sim.nukes.length > 0 ? 1 : 0;
        sim.nuclearLauncherDeploy +=
          (wantLauncher - sim.nuclearLauncherDeploy) * Math.min(1, dt * 8.5);
        if (wantLauncher === 0 && sim.nuclearLauncherDeploy < 0.01) {
          sim.nuclearLauncherDeploy = 0;
        }

        // Update billowing Mushroom Clouds
        for (let i = sim.clouds.length - 1; i >= 0; i--) {
          const cl = sim.clouds[i];
          cl.life += dt;
          if (cl.life >= cl.maxLife) sim.clouds.splice(i, 1);
        }

        // Turret aiming: stay locked steady during special barrage; otherwise track nearest zombie
        if (currentPhase === 'playing' && sim.barrage.active) {
          // Intentionally keep turretAngle unchanged so the character does not rotate during special fire
        } else if (currentPhase === 'playing' && sim.zombies.length > 0) {
          const nearest = sim.zombies.reduce((best, cur) =>
            cur.x < best.x ? cur : best
          );
          sim.targetTurretAngle = Math.atan2(
            nearest.y - turretY,
            Math.max(40, nearest.x - turretX)
          );
          sim.turretAngle +=
            (sim.targetTurretAngle - sim.turretAngle) * Math.min(1, dt * 11);
        } else {
          sim.targetTurretAngle = Math.sin(sim.elapsed * 0.55) * 0.36;
          sim.turretAngle +=
            (sim.targetTurretAngle - sim.turretAngle) * Math.min(1, dt * 6);
        }

        // Update Shell Casings
        for (let i = sim.shells.length - 1; i >= 0; i--) {
          const sh = sim.shells[i];
          sh.life += dt;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.vx *= Math.pow(0.9, dt * 60);
          sh.vy *= Math.pow(0.9, dt * 60);
          sh.angle += sh.vAngle * dt;
          sh.vAngle *= Math.pow(0.92, dt * 60);
          if (sh.life >= sh.maxLife) sim.shells.splice(i, 1);
        }

        // Update Beams
        for (let i = sim.beams.length - 1; i >= 0; i--) {
          const b = sim.beams[i];
          b.life += dt;
          if (b.life >= b.maxLife) sim.beams.splice(i, 1);
        }

        // Update Shockwaves
        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const sw = sim.shockwaves[i];
          sw.life += dt;
          const t = Math.min(1, sw.life / sw.maxLife);
          sw.radius = sw.maxRadius * (1 - Math.pow(1 - t, 3));
          if (sw.life >= sw.maxLife) sim.shockwaves.splice(i, 1);
        }

        // Update Particles
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const dragPow = Math.pow(p.drag, dt * 60);
          p.vx *= dragPow;
          p.vy *= dragPow;
          if (p.life >= p.maxLife) sim.particles.splice(i, 1);
        }

        // Update Floating Texts
        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.life += dt;
          if (ft.life >= ft.maxLife) sim.floatingTexts.splice(i, 1);
        }

        // ACTIVE GAMEPLAY STEP
        if (currentPhase === 'playing') {
          let hudDirty = false;
          let anyReloading = false;
          let ammoCompleted = false;

          // 0. SPECIAL 2-SECOND GATLING / HOMING ROCKET BARRAGE (Strictly inside existing searchlight cone, character stays still)
          if (sim.barrage.active) {
            sim.barrage.remaining -= dt;
            sim.barrage.fireAccum += dt;

            const isRocket = sim.barrage.kind === 'rocket';
            const fireInterval = isRocket ? 0.088 : 0.036; // ~11 rockets/s or ~28 bullets/s

            while (sim.barrage.fireAccum >= fireInterval && sim.barrage.remaining > 0) {
              sim.barrage.fireAccum -= fireInterval;

              // Fire randomly strictly within the visible searchlight cone ahead of the character
              // without rotating the character (sim.turretAngle remains locked!)
              const baseAngle = sim.turretAngle;
              const shotAngle =
                baseAngle + (Math.random() * 2 - 1) * (TURRET_CONE_HALF_ANGLE * 0.94);

              sim.turretRecoil = isRocket ? 0.75 : 0.4;
              sim.muzzleFlash = 1;
              sim.muzzleColor = isRocket ? '#f97316' : '#facc15';
              sim.barrelSpin += 1.8;

              const muzzleX = turretX + Math.cos(baseAngle) * 58;
              const muzzleY = turretY + Math.sin(baseAngle) * 58;

              if (isRocket) {
                // Stage 1: Launch outward within the searchlight cone, then Stage 2 auto-seeks nearest zombie
                const launchSpeed = 620 + Math.random() * 110;
                const podLateral = (Math.random() * 2 - 1) * 10;
                const spawnX = muzzleX - Math.sin(baseAngle) * podLateral;
                const spawnY = muzzleY + Math.cos(baseAngle) * podLateral;
                sim.projectiles.push({
                  id: sim.nextId++,
                  type: 'rocket',
                  x: spawnX,
                  y: spawnY,
                  vx: Math.cos(shotAngle) * launchSpeed,
                  vy: Math.sin(shotAngle) * launchSpeed,
                  damage: 62,
                  hitIds: [],
                  empowered: true,
                  age: 0,
                  homingDelay: 0.34 + Math.random() * 0.14,
                  isHomingActive: false,
                });
                sim.screenShake = Math.max(sim.screenShake, 3.6);
                hyperWarpAudio.playMissileLaunch(Math.random() < 0.5 ? -1 : 1);
              } else {
                const bulletSpeed = 1120 + Math.random() * 160;
                sim.projectiles.push({
                  id: sim.nextId++,
                  type: 'gatling',
                  x: muzzleX,
                  y: muzzleY,
                  vx: Math.cos(shotAngle) * bulletSpeed,
                  vy: Math.sin(shotAngle) * bulletSpeed,
                  damage: 24,
                  hitIds: [],
                });

                // Rapid brass shell ejection relative to locked turret orientation
                const ejectAngle = baseAngle + Math.PI * 0.55 + (Math.random() - 0.5) * 0.4;
                sim.shells.push({
                  x: turretX + Math.cos(baseAngle) * 14,
                  y: turretY + Math.sin(baseAngle) * 14,
                  vx: Math.cos(ejectAngle) * (80 + Math.random() * 60),
                  vy: Math.sin(ejectAngle) * (80 + Math.random() * 60),
                  angle: Math.random() * Math.PI * 2,
                  vAngle: (Math.random() - 0.5) * 20,
                  life: 0,
                  maxLife: 1.2,
                });
                if (Math.random() < 0.45) {
                  hyperWarpAudio.playLaser(2);
                }
              }
            }

            if (sim.barrage.remaining <= 0) {
              sim.barrage.active = false;
              sim.barrage.remaining = 0;
            }
          }

          // 1. Update Ammo Reloading
          for (let i = 0; i < sim.ammo.length; i++) {
            const slot = sim.ammo[i];
            if (slot.status === 'reloading') {
              anyReloading = true;
              slot.reloadElapsed += dt;
              slot.reloadProgress = Math.min(1, slot.reloadElapsed / slot.reloadDuration);
              if (slot.reloadElapsed >= slot.reloadDuration) {
                slot.status = 'ready';
                slot.reloadProgress = 1;
                if (slot.isNuclear) {
                  slot.word = pickFiveWordPhrase(sim.ammo);
                  slot.reloadDuration = NUCLEAR_RELOAD_SECONDS;
                  slot.empowered = Math.random() < EMPOWERED_NUCLEAR_CHANCE;
                  if (!hasSeenTypingFeature('zombie', 'nuclear') && tutStepRef.current === 'none' && !tutPreviewActiveRef.current) {
                    setTutorialStep('nuclear_slot');
                    window.requestAnimationFrame(measureTutorialLayout);
                  }
                } else if (slot.isSpecial) {
                  slot.word = pickTwoWordPhrase(sim.ammo);
                  slot.empowered = Math.random() < EMPOWERED_SPECIAL_CHANCE;
                  if (
                    hasSeenTypingTutorial('zombie') &&
                    !hasSeenTypingFeature('zombie', 'special') &&
                    tutStepRef.current === 'none' &&
                    !tutPreviewActiveRef.current
                  ) {
                    setTutorialStep('special_slot');
                    window.requestAnimationFrame(measureTutorialLayout);
                  }
                } else {
                  slot.type = getRandomBulletType();
                  slot.word = pickDistinctSingleWord(sim.ammo);
                  slot.empowered = Math.random() < EMPOWERED_AMMO_CHANCE;
                }
                slot.typedIndex =
                  sim.typedPrefix.length > 0 && slot.word.startsWith(sim.typedPrefix)
                    ? sim.typedPrefix.length
                    : 0;
                ammoCompleted = true;
              }
            }
          }

          ammoUiTimer += dt;
          if (ammoCompleted || (anyReloading && ammoUiTimer >= 0.08)) {
            ammoUiTimer = 0;
            syncAmmoView();
          }

          // 2. Spawn Zombies & Giant Boss (hold new spawns during tutorial or bright firepower preview)
          const tutHold = tutStepRef.current !== 'none' || tutPreviewActiveRef.current;
          const activeBoss = sim.zombies.find((z) => z.kind === 'boss');
          if (!tutHold) {
            sim.spawnTimer -= dt;
          }
          if (!tutHold && !activeBoss && sim.spawnTimer <= 0) {
            if (sim.spawnsSinceBoss >= cfg.bossInterval) {
              const bossHp = Math.round((340 + sim.wave * 150) * cfg.hpMult);
              sim.zombies.push({
                id: sim.nextId++,
                kind: 'boss',
                x: sim.width + 54,
                y: sim.height * 0.52,
                hp: bossHp,
                maxHp: bossHp,
                speed: 22 * cfg.speedMult,
                radius: 46,
                stridePhase: Math.random() * Math.PI * 2,
                damageFlash: 0,
              });
              sim.spawnsSinceBoss = 0;
              hyperWarpAudio.playBossAlert();
              showBanner(`CẢNH BÁO: BOSS ĐỘT BIẾN ĐỢT ${sim.wave}`, 2800);
              hudDirty = true;
            } else {
              const r = Math.random();
              let kind: ZombieKind = 'normal';
              let hp = (36 + sim.wave * 10) * cfg.hpMult;
              let speed = (46 + sim.wave * 3.2) * cfg.speedMult;
              let radius = 20;

              if (r > 0.82) {
                kind = 'tank';
                hp *= 2.5;
                speed *= 0.64;
                radius = 27;
              } else if (r > 0.58) {
                kind = 'runner';
                hp *= 0.65;
                speed *= 1.48;
                radius = 17;
              }

              const safeTop = 86;
              const safeBot = Math.max(safeTop + 60, sim.height - 54);
              sim.zombies.push({
                id: sim.nextId++,
                kind,
                x: sim.width + 32,
                y: safeTop + Math.random() * (safeBot - safeTop),
                hp,
                maxHp: hp,
                speed: speed * (0.9 + Math.random() * 0.2),
                radius,
                stridePhase: Math.random() * Math.PI * 2,
                damageFlash: 0,
              });
              sim.spawnsSinceBoss += 1;
            }

            const waveFactor = Math.max(0.58, 1 - (sim.wave - 1) * 0.065);
            sim.spawnTimer = cfg.spawnInterval * waveFactor;
          }

          // 3. Advance Zombies & Check Barricade Breach (freeze completely while tutorial is active)
          for (let i = sim.zombies.length - 1; i >= 0; i--) {
            const z = sim.zombies[i];
            z.damageFlash = Math.max(0, z.damageFlash - dt * 6);

            if (tutHold) {
              continue;
            }
            z.x -= z.speed * dt;

            // Trigger basic shooting guide only once the first zombie is clearly visible on screen
            if (
              !hasSeenTypingTutorial('zombie') &&
              z.x <= sim.width - 75
            ) {
              setTutorialStep('regular_ammo');
              window.requestAnimationFrame(measureTutorialLayout);
              continue;
            }
            if (z.x - z.radius <= barricadeX + 10) {
              sim.barricadeHp = Math.max(0, sim.barricadeHp - 1);
              sim.barricadeHitFlash = 1.0;
              sim.screenShake = z.kind === 'boss' ? 14 : 9.5;
              spawnBurst(barricadeX + 14, z.y, 'barricade');
              hyperWarpAudio.playShieldHit();
              hudDirty = true;

              if (z.kind === 'boss' && sim.barricadeHp > 0) {
                z.x = Math.min(sim.width - 70, barricadeX + 260);
              } else {
                sim.zombies.splice(i, 1);
              }

              if (sim.barricadeHp <= 0) {
                triggerGameOver();
                break;
              }
            }
          }

          if (phaseRef.current === 'playing') {
            // 4. Advance Projectiles & Resolve Collisions
            const extraProjectiles: ZombieProjectile[] = [];

            for (let i = sim.projectiles.length - 1; i >= 0; i--) {
              const p = sim.projectiles[i];
              p.age = (p.age ?? 0) + dt;

              // Empowered Rocket 2-stage flight: launch far forward, then home in on nearest target
              if (p.type === 'rocket' && p.homingDelay !== undefined && p.age >= p.homingDelay) {
                if (!p.isHomingActive) {
                  p.isHomingActive = true;
                  // Seeker ignition flash sparks
                  for (let sp = 0; sp < 5; sp++) {
                    const a = Math.random() * Math.PI * 2;
                    sim.particles.push({
                      x: p.x,
                      y: p.y,
                      vx: Math.cos(a) * (40 + Math.random() * 60),
                      vy: Math.sin(a) * (40 + Math.random() * 60),
                      size: 2.2 + Math.random() * 1.8,
                      life: 0,
                      maxLife: 0.2,
                      color: '#fef08a',
                      glow: true,
                      drag: 0.88,
                    });
                  }
                }

                // Locate nearest living zombie from the rocket's current position
                let nearest: ZombieEntity | null = null;
                let bestDist = Infinity;
                for (let j = 0; j < sim.zombies.length; j++) {
                  const z = sim.zombies[j];
                  if (z.hp <= 0) continue;
                  const d = Math.hypot(z.x - p.x, z.y - p.y);
                  if (d < bestDist) {
                    bestDist = d;
                    nearest = z;
                  }
                }

                if (nearest) {
                  const curAngle = Math.atan2(p.vy, p.vx);
                  const targetAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
                  const angleDiff = Math.atan2(
                    Math.sin(targetAngle - curAngle),
                    Math.cos(targetAngle - curAngle)
                  );
                  const turnRate = bestDist < 170 ? 14.5 : 9.8;
                  const maxTurn = turnRate * dt;
                  const nextAngle =
                    curAngle + Math.max(-maxTurn, Math.min(maxTurn, angleDiff));
                  const curSpeed = Math.hypot(p.vx, p.vy);
                  const nextSpeed = Math.min(840, curSpeed + 420 * dt);
                  p.vx = Math.cos(nextAngle) * nextSpeed;
                  p.vy = Math.sin(nextAngle) * nextSpeed;
                }
              }

              p.x += p.vx * dt;
              p.y += p.vy * dt;

              // Glowing exhaust smoke behind flying rockets (brighter when homing)
              if (p.type === 'rocket' && Math.random() < (p.isHomingActive ? 0.65 : 0.42)) {
                sim.particles.push({
                  x: p.x,
                  y: p.y,
                  vx: (Math.random() - 0.5) * 28,
                  vy: (Math.random() - 0.5) * 28,
                  size: p.isHomingActive ? 3 + Math.random() * 2.2 : 2.4 + Math.random() * 2,
                  life: 0,
                  maxLife: 0.25,
                  color: p.isHomingActive ? '#fde047' : '#fdba74',
                  glow: true,
                  drag: 0.9,
                });
              }

              const pad = p.type === 'rocket' ? 120 : 45;
              if (
                p.x < -pad ||
                p.x > sim.width + pad + 20 ||
                p.y < -pad ||
                p.y > sim.height + pad ||
                (p.type === 'rocket' && p.age > 4.2)
              ) {
                sim.projectiles.splice(i, 1);
                continue;
              }

              let hitTarget: ZombieEntity | null = null;
              for (let j = 0; j < sim.zombies.length; j++) {
                const z = sim.zombies[j];
                if (p.hitIds.includes(z.id)) continue;
                const dist = Math.hypot(z.x - p.x, z.y - p.y);
                const extraPad =
                  p.type === 'explosive' || p.type === 'rocket'
                    ? 15
                    : p.empowered
                    ? 14
                    : 10;
                if (dist <= z.radius + extraPad) {
                  hitTarget = z;
                  break;
                }
              }

              if (!hitTarget) continue;

              if (p.type === 'explosive' || p.type === 'rocket') {
                const aoeRadius =
                  p.type === 'rocket' ? 102 : p.empowered ? 225 : 128;
                for (let j = 0; j < sim.zombies.length; j++) {
                  const z = sim.zombies[j];
                  if (Math.hypot(z.x - p.x, z.y - p.y) <= aoeRadius + z.radius) {
                    z.hp -= p.damage;
                    z.damageFlash = 1;
                  }
                }
                sim.screenShake = Math.max(
                  sim.screenShake,
                  p.type === 'rocket' ? 6 : p.empowered ? 13 : 7.5
                );
                spawnBurst(
                  p.x,
                  p.y,
                  p.type === 'rocket'
                    ? 'rocket'
                    : p.empowered
                    ? 'mega_explosive'
                    : 'explosive'
                );
                hyperWarpAudio.playExplosion(
                  p.empowered && p.type === 'explosive' ? 'boss' : 'medium'
                );
                sim.projectiles.splice(i, 1);
              } else if (p.type === 'cluster') {
                hitTarget.hp -= p.damage;
                hitTarget.damageFlash = 1;
                spawnBurst(p.x, p.y, p.empowered ? 'explosive' : 'hit');
                hyperWarpAudio.playArmorBreak();

                const baseAngle = Math.atan2(p.vy, p.vx);
                const offsets = p.empowered
                  ? [-0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64]
                  : [-0.42, -0.21, 0, 0.21, 0.42];
                for (let k = 0; k < offsets.length; k++) {
                  const a = baseAngle + offsets[k];
                  extraProjectiles.push({
                    id: sim.nextId++,
                    type: 'piercing',
                    x: p.x,
                    y: p.y,
                    vx: Math.cos(a) * (p.empowered ? 940 : 820),
                    vy: Math.sin(a) * (p.empowered ? 940 : 820),
                    damage: p.damage * (p.empowered ? 0.85 : 0.72),
                    hitIds: [hitTarget.id],
                    empowered: p.empowered,
                    isSubCluster: !p.empowered, // Empowered sub-warheads pierce!
                  });
                }
                sim.projectiles.splice(i, 1);
              } else if (p.type === 'lightning') {
                hitTarget.hp -= p.damage;
                hitTarget.damageFlash = 1;
                const chainPts: { x: number; y: number }[] = [
                  { x: hitTarget.x, y: hitTarget.y },
                ];
                const visited = new Set<number>([hitTarget.id]);
                let curr: ZombieEntity = hitTarget;
                const maxHops = p.empowered ? 7 : 3;
                const jumpRange = p.empowered ? 295 : 210;

                for (let hop = 0; hop < maxHops; hop++) {
                  let bestNext: ZombieEntity | null = null;
                  let bestDist = jumpRange;
                  for (let j = 0; j < sim.zombies.length; j++) {
                    const cand = sim.zombies[j];
                    if (visited.has(cand.id) || cand.hp <= 0) continue;
                    const d = Math.hypot(cand.x - curr.x, cand.y - curr.y);
                    if (d < bestDist) {
                      bestDist = d;
                      bestNext = cand;
                    }
                  }
                  if (!bestNext) break;
                  bestNext.hp -= p.damage * (p.empowered ? 0.9 : 0.8);
                  bestNext.damageFlash = 1;
                  visited.add(bestNext.id);
                  chainPts.push({ x: bestNext.x, y: bestNext.y });
                  spawnBurst(bestNext.x, bestNext.y, 'lightning');
                  curr = bestNext;
                }

                if (chainPts.length >= 2) {
                  sim.beams.push({
                    id: sim.nextId++,
                    kind: 'lightning',
                    points: chainPts,
                    color: '#22d3ee',
                    life: 0,
                    maxLife: p.empowered ? 0.34 : 0.24,
                    width: p.empowered ? 9 : 6,
                    empowered: p.empowered,
                  });
                }
                if (p.empowered) sim.screenShake = Math.max(sim.screenShake, 7);
                spawnBurst(hitTarget.x, hitTarget.y, 'lightning');
                sim.projectiles.splice(i, 1);
              } else if (p.type === 'gatling') {
                hitTarget.hp -= p.damage;
                hitTarget.damageFlash = 1;
                spawnBurst(p.x, p.y, 'hit');
                sim.projectiles.splice(i, 1);
              } else {
                // Piercing rail slug passes straight through enemies
                hitTarget.hp -= p.damage;
                hitTarget.damageFlash = 1;
                p.hitIds.push(hitTarget.id);
                spawnBurst(p.x, p.y, 'hit');
                if (p.isSubCluster) {
                  sim.projectiles.splice(i, 1);
                }
              }
            }

            if (extraProjectiles.length > 0) {
              sim.projectiles.push(...extraProjectiles);
            }

            // 4B. Advance Curved Nuclear Missiles & Detonate Realistic Mushroom Cloud + Permanent Crater
            for (let i = sim.nukes.length - 1; i >= 0; i--) {
              const nk = sim.nukes[i];
              const isEmp = Boolean(nk.empowered);
              nk.elapsed += dt;
              const rawT = Math.min(1, nk.elapsed / nk.duration);
              // Smooth ballistic pacing: brisk launch, dramatic hang near apex, accelerating plunge
              const u = rawT < 0.5 ? rawT * 0.94 : 0.47 + (rawT - 0.5) * 1.06;
              const t = Math.min(1, u);
              const inv = 1 - t;

              const nx = inv * inv * nk.startX + 2 * inv * t * nk.ctrlX + t * t * nk.targetX;
              const ny = inv * inv * nk.startY + 2 * inv * t * nk.ctrlY + t * t * nk.targetY;
              const dx = 2 * inv * (nk.ctrlX - nk.startX) + 2 * t * (nk.targetX - nk.ctrlX);
              const dy = 2 * inv * (nk.ctrlY - nk.startY) + 2 * t * (nk.targetY - nk.ctrlY);

              nk.x = nx;
              nk.y = ny;
              nk.angle = Math.atan2(dy, dx);
              nk.trail.push({ x: nx, y: ny, alpha: 1 });
              const maxTrail = isEmp ? 36 : 26;
              if (nk.trail.length > maxTrail) nk.trail.shift();

              // Exhaust smoke & incandescent thruster sparks along ballistic curve
              if (Math.random() < (isEmp ? 0.92 : 0.72)) {
                const isSpark = Math.random() < (isEmp ? 0.6 : 0.45);
                sim.particles.push({
                  x: nx + (Math.random() - 0.5) * (isEmp ? 10 : 5),
                  y: ny + (Math.random() - 0.5) * (isEmp ? 10 : 5),
                  vx: (Math.random() - 0.5) * (isEmp ? 55 : 35),
                  vy: (Math.random() - 0.5) * (isEmp ? 55 : 35),
                  size: (isEmp ? 5 : 3.5) + Math.random() * (isEmp ? 4.5 : 3),
                  life: 0,
                  maxLife: isEmp ? 0.58 : 0.42,
                  color: isSpark
                    ? isEmp
                      ? '#fef08a'
                      : '#fdba74'
                    : '#a8a29e',
                  glow: isSpark,
                  drag: 0.92,
                });
              }

              if (rawT >= 1) {
                // THERMONUCLEAR DETONATION!
                const ix = nk.targetX;
                const iy = nk.targetY;
                const mapSpan = Math.max(sim.width, sim.height);

                sim.nukeFlash = isEmp ? 1.25 : 1.0;
                sim.screenShake = isEmp ? 30 : 22;
                hyperWarpAudio.playExplosion('boss');

                // Volumetric multi-phase realistic mushroom cloud
                sim.clouds.push({
                  id: sim.nextId++,
                  x: ix,
                  y: iy,
                  life: 0,
                  maxLife: isEmp ? 5.0 : 4.2,
                  radius: isEmp ? 235 : 185,
                  empowered: isEmp,
                });

                // Permanent scarred crater persisted on the battlefield ground all match!
                const craterR = isEmp ? 108 + Math.random() * 16 : 74 + Math.random() * 14;
                const debrisCount = isEmp ? 24 : 16;
                const debris: NuclearCrater['debris'] = [];
                const shades = ['#44403c', '#57534e', '#292524', '#78716c'];
                for (let d = 0; d < debrisCount; d++) {
                  debris.push({
                    angle: (d / debrisCount) * Math.PI * 2 + Math.random() * 0.35,
                    dist: craterR * (0.76 + Math.random() * 0.48),
                    size: (isEmp ? 3.2 : 2.5) + Math.random() * (isEmp ? 5.5 : 4.5),
                    shade: shades[d % shades.length],
                  });
                }
                sim.craters.push({
                  id: sim.nextId++,
                  x: ix,
                  y: iy,
                  radius: craterR,
                  seed: Math.random() * Math.PI * 2,
                  empowered: isEmp,
                  debris,
                });

                // Concentric nuclear blast & Mach-stem shockwaves
                if (isEmp) {
                  sim.shockwaves.push(
                    {
                      x: ix,
                      y: iy,
                      radius: 18,
                      maxRadius: mapSpan * 0.92,
                      life: 0,
                      maxLife: 1.05,
                      color: '#fef08a',
                      lineWidth: 9,
                    },
                    {
                      x: ix,
                      y: iy,
                      radius: 28,
                      maxRadius: mapSpan * 0.96,
                      life: 0,
                      maxLife: 1.32,
                      color: '#f97316',
                      lineWidth: 7,
                    },
                    {
                      x: ix,
                      y: iy,
                      radius: 12,
                      maxRadius: mapSpan * 0.65,
                      life: 0,
                      maxLife: 0.72,
                      color: '#ffffff',
                      lineWidth: 8,
                    },
                    {
                      x: ix,
                      y: iy,
                      radius: 22,
                      maxRadius: NUKE_BLAST_RADIUS * 1.45,
                      life: 0,
                      maxLife: 0.9,
                      color: '#ef4444',
                      lineWidth: 5,
                    }
                  );
                } else {
                  sim.shockwaves.push(
                    {
                      x: ix,
                      y: iy,
                      radius: 16,
                      maxRadius: NUKE_BLAST_RADIUS,
                      life: 0,
                      maxLife: 0.75,
                      color: '#fef08a',
                      lineWidth: 7,
                    },
                    {
                      x: ix,
                      y: iy,
                      radius: 26,
                      maxRadius: NUKE_BLAST_RADIUS * 1.28,
                      life: 0,
                      maxLife: 1.02,
                      color: '#f97316',
                      lineWidth: 5,
                    },
                    {
                      x: ix,
                      y: iy,
                      radius: 10,
                      maxRadius: NUKE_BLAST_RADIUS * 0.78,
                      life: 0,
                      maxLife: 0.56,
                      color: '#ffffff',
                      lineWidth: 6,
                    }
                  );
                }

                // Realistic layered blast debris: incandescent plasma sparks + heavy dark charcoal ash & soil chunks
                const glowPalette = ['#ffffff', '#fef08a', '#fb923c', '#ef4444'];
                const ashPalette = ['#1c1917', '#292524', '#44403c', '#78716c'];
                const totalParticles = isEmp ? 145 : 96;
                const glowCutoff = isEmp ? 95 : 64;
                for (let p = 0; p < totalParticles; p++) {
                  const a = Math.random() * Math.PI * 2;
                  const isGlowing = p < glowCutoff;
                  const sp =
                    (isEmp ? 120 : 85) +
                    Math.random() * (isEmp ? (isGlowing ? 540 : 380) : isGlowing ? 390 : 280);
                  sim.particles.push({
                    x: ix + (Math.random() - 0.5) * 18,
                    y: iy + (Math.random() - 0.5) * 18,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp,
                    size: (isGlowing ? 2.4 : 4.2) + Math.random() * (isEmp ? 6.8 : 5.2),
                    life: 0,
                    maxLife: (isGlowing ? 0.65 : 1.05) + Math.random() * (isEmp ? 1.1 : 0.85),
                    color: isGlowing
                      ? glowPalette[Math.floor(Math.random() * glowPalette.length)]
                      : ashPalette[Math.floor(Math.random() * ashPalette.length)],
                    glow: isGlowing,
                    drag: isGlowing ? 0.93 : 0.91,
                  });
                }

                // Empowered Super-Nuke wipes EVERY zombie across the ENTIRE map; standard nuke devastates huge zone!
                if (isEmp) {
                  for (let j = 0; j < sim.zombies.length; j++) {
                    const z = sim.zombies[j];
                    z.hp -= 9999;
                    z.damageFlash = 1;
                  }
                } else {
                  for (let j = 0; j < sim.zombies.length; j++) {
                    const z = sim.zombies[j];
                    if (Math.hypot(z.x - ix, z.y - iy) <= NUKE_BLAST_RADIUS + z.radius) {
                      const nukeDmg =
                        z.kind === 'boss'
                          ? Math.max(460, Math.round(z.maxHp * 0.68))
                          : 9999;
                      z.hp -= nukeDmg;
                      z.damageFlash = 1;
                    }
                  }
                }

                sim.nukes.splice(i, 1);
                hudDirty = true;
              }
            }

            // 5. Resolve Dead Zombies & Boss Victory Wave Clear
            let bossDied = false;
            for (let i = sim.zombies.length - 1; i >= 0; i--) {
              const z = sim.zombies[i];
              if (z.hp <= 0) {
                hudDirty = true;
                if (z.kind === 'boss') {
                  bossDied = true;
                  const pts = Math.round((450 + sim.wave * 100) * cfg.scoreMultiplier);
                  sim.score += pts;
                  sim.bossKills += 1;
                  sim.wave += 1;
                  sim.screenShake = 15;
                  spawnBurst(z.x, z.y, 'boss_die');
                  hyperWarpAudio.playExplosion('boss');
                  hyperWarpAudio.playWaveClear();

                  let repaired = false;
                  if (sim.barricadeHp < sim.maxBarricadeHp) {
                    sim.barricadeHp += 1;
                    sim.barricadeRepairFlash = 1.0;
                    repaired = true;
                  }
                  sim.floatingTexts.push({
                    x: z.x,
                    y: z.y - 24,
                    text: `+${pts}`,
                    color: '#fde047',
                    life: 0,
                    maxLife: 1.2,
                  });
                  showBanner(
                    repaired
                      ? `HẠ BOSS THÀNH CÔNG • HỒI +1 HÀNG RÀO`
                      : `HẠ BOSS THÀNH CÔNG • ĐỢT ${sim.wave}`,
                    2400
                  );
                } else {
                  const basePts = z.kind === 'tank' ? 35 : z.kind === 'runner' ? 20 : 15;
                  const pts = Math.round(basePts * cfg.scoreMultiplier);
                  sim.score += pts;
                  sim.kills += 1;
                  spawnBurst(z.x, z.y, 'zombie_die');
                  sim.floatingTexts.push({
                    x: z.x,
                    y: z.y - 16,
                    text: `+${pts}`,
                    color: '#a7f3d0',
                    life: 0,
                    maxLife: 0.75,
                  });
                }
                sim.zombies.splice(i, 1);
              }
            }

            if (bossDied && sim.zombies.length > 0) {
              for (let i = 0; i < sim.zombies.length; i++) {
                const rem = sim.zombies[i];
                sim.score += Math.round(10 * cfg.scoreMultiplier);
                sim.kills += 1;
                spawnBurst(rem.x, rem.y, 'zombie_die');
              }
              sim.zombies = [];
            }

            if (hudDirty || sim.zombies.some((z) => z.kind === 'boss')) {
              syncHud();
            }
          }
        }
      }

      // Render 60 FPS Night-Outpost Canvas
      if (ctx) {
        renderZombieScene(ctx, {
          width: sim.width,
          height: sim.height,
          elapsed: sim.elapsed,
          barricadeX,
          turretX,
          turretY,
          turretAngle: sim.turretAngle,
          turretRecoil: sim.turretRecoil,
          muzzleFlash: sim.muzzleFlash,
          muzzleColor: sim.muzzleColor,
          barrelSpin: sim.barrelSpin,
          activeWeapon: sim.activeWeapon,
          activeWeaponEmpowered: sim.activeWeaponEmpowered,
          weaponSwapAnim: sim.weaponSwapAnim,
          nuclearLauncherDeploy: sim.nuclearLauncherDeploy,
          nuclearReady: sim.ammo.some((s) => s.isNuclear && s.status === 'ready'),
          nuclearEmpowered: sim.ammo.some((s) => s.isNuclear && s.status === 'ready' && s.empowered),
          nuclearButtonFlash: sim.nuclearButtonFlash,
          nukeFlash: sim.nukeFlash,
          barricadeHp: sim.barricadeHp,
          maxBarricadeHp: sim.maxBarricadeHp,
          barricadeHitFlash: sim.barricadeHitFlash,
          barricadeRepairFlash: sim.barricadeRepairFlash,
          screenShake: sim.screenShake,
          terrain: sim.terrain,
          craters: sim.craters,
          nukes: sim.nukes,
          clouds: sim.clouds,
          zombies: sim.zombies,
          projectiles: sim.projectiles,
          beams: sim.beams,
          shockwaves: sim.shockwaves,
          particles: sim.particles,
          shells: sim.shells,
          rain: sim.rain,
          floatingTexts: sim.floatingTexts,
        });
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [showBanner, spawnBurst, syncAmmoView, syncHud, triggerGameOver]);

  // Direct Global Typing for Special Ammo + Instant Weapon-Swap Animation + ESC Pause
  useEffect(() => {
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

      if (ev.key === 'Escape') {
        ev.preventDefault();
        if (phaseRef.current === 'playing') {
          setSettingsOpen(false);
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        } else {
          setSettingsOpen(false);
        }
        return;
      }

      if (phaseRef.current !== 'playing') return;

      const sim = simRef.current;

      if (ev.key === 'Backspace') {
        ev.preventDefault();
        sim.typedPrefix = sim.typedPrefix.slice(0, -1);
        const matched: AmmoSlot[] = [];
        sim.ammo.forEach((slot) => {
          if (
            slot.status === 'ready' &&
            sim.typedPrefix.length > 0 &&
            slot.word.startsWith(sim.typedPrefix)
          ) {
            slot.typedIndex = sim.typedPrefix.length;
            matched.push(slot);
          } else {
            slot.typedIndex = 0;
          }
        });
        if (!sim.barrage.active && matched.length > 0) {
          switchTurretWeapon(getVisualForSlot(matched[0]), matched[0].empowered);
        }
        syncAmmoView();
        return;
      }

      const key = ev.key.toLowerCase();
      if (key.length !== 1 || !/^[a-z ]$/.test(key)) return;
      ev.preventDefault();

      hyperWarpAudio.unlock();

      // Match helper: supports typing space OR auto-skipping the space between 2 words in the Special slot
      const resolveMatches = (prefix: string, typedChar: string) => {
        const direct = prefix + typedChar;
        const directMatches = sim.ammo.filter(
          (s) => s.status === 'ready' && s.word.startsWith(direct)
        );
        if (directMatches.length > 0) {
          return { nextPrefix: direct, matches: directMatches };
        }
        // If user typed first letter of 2nd word directly without pressing Space
        if (typedChar !== ' ' && prefix.length > 0) {
          const withSpace = `${prefix} ${typedChar}`;
          const spaceMatches = sim.ammo.filter(
            (s) => s.status === 'ready' && s.word.startsWith(withSpace)
          );
          if (spaceMatches.length > 0) {
            return { nextPrefix: withSpace, matches: spaceMatches };
          }
        }
        return { nextPrefix: direct, matches: [] as AmmoSlot[] };
      };

      let { nextPrefix, matches } = resolveMatches(sim.typedPrefix, key);

      if (matches.length > 0) {
        sim.typedPrefix = nextPrefix;
        sim.ammo.forEach((slot) => {
          slot.typedIndex =
            slot.status === 'ready' && slot.word.startsWith(nextPrefix)
              ? nextPrefix.length
              : 0;
        });

        // Switch gunner's weapon immediately with animated swap!
        const leadSlot = matches[0];
        if (!sim.barrage.active) {
          switchTurretWeapon(getVisualForSlot(leadSlot), leadSlot.empowered);
        }

        const exact = matches.find((s) => s.word === nextPrefix);
        if (exact) {
          sim.typedPrefix = '';
          sim.ammo.forEach((s) => {
            s.typedIndex = 0;
          });
          fireSpecialAmmo(exact);
        } else {
          hyperWarpAudio.playLockOn();
          syncAmmoView();
        }
      } else if (key !== ' ') {
        // Forgiving switch: try starting another ready slot with this letter
        const freshMatches = sim.ammo.filter(
          (s) => s.status === 'ready' && s.word.startsWith(key)
        );
        if (freshMatches.length > 0) {
          sim.typedPrefix = key;
          sim.ammo.forEach((slot) => {
            slot.typedIndex =
              slot.status === 'ready' && slot.word.startsWith(key) ? 1 : 0;
          });
          if (!sim.barrage.active) {
            switchTurretWeapon(
              getVisualForSlot(freshMatches[0]),
              freshMatches[0].empowered
            );
          }
          const exactSingle = freshMatches.find((s) => s.word === key);
          if (exactSingle) {
            sim.typedPrefix = '';
            sim.ammo.forEach((s) => {
              s.typedIndex = 0;
            });
            fireSpecialAmmo(exactSingle);
          } else {
            hyperWarpAudio.playLockOn();
            syncAmmoView();
          }
        } else {
          sim.typedPrefix = '';
          sim.ammo.forEach((s) => {
            s.typedIndex = 0;
          });
          hyperWarpAudio.playError();
          syncAmmoView();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fireSpecialAmmo, switchTurretWeapon, syncAmmoView]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const currentDiffCfg = DIFFICULTIES[difficulty];
  const barricadeStatusLabel =
    hud.barricadeHp <= 1
      ? 'Nguy kịch'
      : hud.barricadeHp === 2 && hud.maxBarricadeHp > 2
      ? 'Cảnh báo'
      : null;

  const regularAmmo = ammoView.filter((s) => !s.isSpecial && !s.isNuclear);
  const specialSlot = ammoView.find((s) => s.isSpecial);
  const nuclearSlot = ammoView.find((s) => s.isNuclear);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#1c1814] text-slate-100 select-none font-hud"
    >
      {/* 60 FPS HiDPI Night-Outpost Battlefield Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOP HUD BAR */}
      <header className="absolute top-0 inset-x-0 z-50 flex items-center justify-between px-4 sm:px-6 py-3 pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-sm font-semibold transition-colors"
          >
            ← Thoát
          </button>

          {(phase === 'playing' || phase === 'paused') && (
            <div className="hidden sm:flex items-center gap-4 text-sm">
              <div className="flex items-baseline gap-1.5">
                <span className="text-slate-400 text-xs uppercase tracking-wider">Điểm</span>
                <span className="font-display-scifi text-lg font-bold text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <span className="text-slate-700">/</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-slate-400 text-xs uppercase tracking-wider">Đợt</span>
                <span className="font-display-scifi text-lg font-bold text-emerald-400 tabular-nums">
                  {hud.wave}
                </span>
              </div>
              <span className="text-slate-700">/</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-slate-400 text-xs uppercase tracking-wider">Đã hạ</span>
                <span className="font-display-scifi text-lg font-bold text-amber-300 tabular-nums">
                  {hud.kills}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Barricade Integrity + Single Gear Settings Button */}
        <div className="flex items-center gap-3 pointer-events-auto relative">
          {(phase === 'playing' || phase === 'paused') && (
            <div className="flex items-center gap-2.5 bg-slate-950/80 border border-slate-800/90 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Hàng Rào
              </span>
              <div
                className="flex items-center gap-1"
                aria-label={`Hàng rào phòng thủ ${hud.barricadeHp} trên ${hud.maxBarricadeHp}`}
              >
                {Array.from({ length: hud.maxBarricadeHp }).map((_, idx) => {
                  const active = idx < hud.barricadeHp;
                  const barColor =
                    hud.barricadeHp <= 1
                      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                      : hud.barricadeHp === 2 && hud.maxBarricadeHp > 2
                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                      : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]';
                  return (
                    <span
                      key={idx}
                      className={`h-2.5 w-4 rounded-[2px] transition-all duration-200 ${
                        active ? barColor : 'bg-slate-800'
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  hud.barricadeHp <= 1
                    ? 'text-rose-400'
                    : hud.barricadeHp === 2 && hud.maxBarricadeHp > 2
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {hud.barricadeHp}/{hud.maxBarricadeHp}
              </span>
              {barricadeStatusLabel && (
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide ${
                    hud.barricadeHp <= 1 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  • {barricadeStatusLabel}
                </span>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <TypingTutorialReplayButton onClick={replayTutorial} />
          )}

          {/* Single Gear Settings / Pause Button */}
          <button
            type="button"
            onClick={() => {
              if (phase === 'playing') setPhase('paused');
              else if (phase === 'paused') setPhase('playing');
              else setSettingsOpen((o) => !o);
            }}
            title={phase === 'playing' ? 'Tạm dừng & Cài đặt (Esc)' : 'Cài đặt âm thanh'}
            aria-label={phase === 'playing' ? 'Tạm dừng và cài đặt' : 'Cài đặt'}
            className={`p-2 rounded-lg border transition-colors ${
              phase === 'paused' || settingsOpen
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/80 text-slate-200 hover:text-white'
            }`}
          >
            <GearIcon className="w-5 h-5" />
          </button>

          {settingsOpen && (phase === 'menu' || phase === 'gameover') && (
            <div className="absolute right-0 top-12 w-56 rounded-xl bg-slate-950/95 border border-slate-700/90 shadow-2xl p-3.5 z-50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-200">Âm thanh</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    !muted
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {muted ? 'Đang Tắt' : 'Đang Bật'}
                </button>
              </div>
              <p className="mt-2.5 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                Nhấn <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">ESC</kbd> khi đang chơi để tạm dừng.
              </p>
            </div>
          )}
        </div>
      </header>

      {/* BOSS HP BAR */}
      {phase === 'playing' && hud.bossHp !== null && hud.bossMaxHp !== null && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 w-[min(460px,54vw)] z-40">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-200 mb-1 px-0.5">
            <span>Boss Đột Biến — Đợt {hud.wave}</span>
            <span className="font-mono tabular-nums">
              {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="h-3.5 rounded-md bg-slate-950/90 border border-rose-500/70 overflow-hidden shadow-[0_0_16px_rgba(244,63,94,0.45)]">
            <div
              className="h-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400 transition-all duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* COMPACT TRANSIENT BANNER */}
      {phase === 'playing' && hud.banner && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-40 transition-all ${
            hud.bossHp !== null ? 'top-[5.25rem]' : 'top-14'
          }`}
        >
          <div className="px-3 py-1 rounded-md bg-slate-950/85 border border-amber-400/60 shadow-[0_0_12px_rgba(251,191,36,0.22)]">
            <p className="font-display-scifi text-[11px] font-bold tracking-wider text-amber-200 uppercase whitespace-nowrap">
              {hud.banner}
            </p>
          </div>
        </div>
      )}

      {/* LEFT AMMO DOCK + SPECIAL WEAPON + NUCLEAR MISSILE SLOT */}
      {(phase === 'playing' || phase === 'paused') && (
        <aside className="absolute left-3 top-14 bottom-3 w-44 sm:w-52 z-40 flex flex-col rounded-xl bg-stone-950/90 border border-stone-700/80 shadow-2xl p-2">
          <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-stone-800 px-0.5">
            <span className="font-display-scifi text-xs font-bold uppercase tracking-wider text-emerald-400">
              Kho Đạn
            </span>
            <span className="text-[11px] font-mono text-stone-400 tabular-nums">
              {ammoView.filter((s) => s.status === 'ready').length}/{ammoView.length}
            </span>
          </div>

          {/* 6 Regular Ammo Slots (with occasional Empowered Golden Rounds!) */}
          <div ref={regularRackRef} className="flex-1 flex flex-col gap-1 overflow-y-auto min-h-0">
            {regularAmmo.map((slot) => {
              const vis = BULLET_VISUALS[slot.type as BulletType];
              const isLoading = slot.status === 'reloading';
              const isMatched = !isLoading && slot.typedIndex > 0;
              const isEmp = !isLoading && slot.empowered;
              const typed = slot.word.slice(0, slot.typedIndex);
              const nextChar = slot.word[slot.typedIndex] ?? '';
              const rest = slot.word.slice(slot.typedIndex + 1);

              return (
                <div
                  key={slot.id}
                  className={`relative rounded-lg border px-2 py-1.5 transition-colors overflow-hidden shrink-0 ${
                    isLoading
                      ? 'bg-stone-900/45 border-stone-800/80 opacity-60'
                      : isMatched
                      ? isEmp
                        ? 'bg-amber-950/75 border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.45)]'
                        : 'bg-stone-900 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                      : isEmp
                      ? 'bg-amber-950/45 border-amber-400/85 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                      : 'bg-stone-900/85 border-stone-700/75'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isLoading
                          ? 'bg-stone-800 text-stone-500'
                          : isEmp
                          ? 'bg-amber-400 text-stone-950 shadow-[0_0_10px_rgba(251,191,36,0.75)]'
                          : `${vis.badgeBg} text-slate-950`
                      }`}
                    >
                      <WeaponIcon type={slot.type} className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 leading-none">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wide truncate ${
                            isEmp ? 'text-amber-300' : 'text-stone-400'
                          }`}
                        >
                          {isLoading ? 'Đang nạp' : isEmp ? `★ ${vis.label}` : vis.label}
                        </span>
                      </div>

                      {isLoading ? (
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400/80 transition-all duration-75"
                            style={{ width: `${Math.round(slot.reloadProgress * 100)}%` }}
                          />
                        </div>
                      ) : (
                        <div className="font-mono text-sm sm:text-base font-bold tracking-wide leading-tight truncate mt-0.5">
                          <span className="text-emerald-400">{typed}</span>
                          {nextChar && (
                            <span
                              className={
                                isMatched
                                  ? 'text-amber-300 underline decoration-2 underline-offset-2'
                                  : 'text-white'
                              }
                            >
                              {nextChar}
                            </span>
                          )}
                          <span className="text-stone-200">{rest}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* BOTTOM HEAVY WEAPONS SECTION: Special (2-word) + Nuclear Missile (5-word) */}
          <div className="mt-1.5 pt-1.5 border-t border-stone-700/80 shrink-0 flex flex-col gap-1.5">
            {/* SPECIAL WEAPON SLOT (2-Word Activation: Mưa Gatling / Mưa Tên Lửa) */}
            {specialSlot && (() => {
              const isLoading = specialSlot.status === 'reloading';
              const isMatched = !isLoading && specialSlot.typedIndex > 0;
              const isEmp = !isLoading && specialSlot.empowered;
              const typed = specialSlot.word.slice(0, specialSlot.typedIndex);
              const nextChar = specialSlot.word[specialSlot.typedIndex] ?? '';
              const rest = specialSlot.word.slice(specialSlot.typedIndex + 1);
              const secsLeft = Math.max(
                1,
                Math.ceil(specialSlot.reloadDuration - specialSlot.reloadElapsed)
              );

              return (
                <div
                  ref={specialSlotRef}
                  className={`rounded-lg border p-1.5 transition-colors ${
                    isLoading
                      ? 'bg-stone-900/55 border-stone-800 opacity-70'
                      : isMatched
                      ? isEmp
                        ? 'bg-orange-950/80 border-amber-300 shadow-[0_0_16px_rgba(249,115,22,0.5)]'
                        : 'bg-amber-950/75 border-amber-300 shadow-[0_0_14px_rgba(250,204,21,0.4)]'
                      : isEmp
                      ? 'bg-gradient-to-br from-orange-950/70 to-amber-950/60 border-orange-400/90'
                      : 'bg-stone-900/95 border-amber-400/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isLoading
                          ? 'bg-stone-800 text-stone-500'
                          : isEmp
                          ? 'bg-orange-500 text-stone-950'
                          : 'bg-amber-400 text-stone-950'
                      }`}
                    >
                      <WeaponIcon type="special" empowered={isEmp} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[10px] font-extrabold uppercase tracking-wider truncate ${
                          isLoading
                            ? 'text-stone-400'
                            : isEmp
                            ? 'text-orange-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {isLoading
                          ? `Hồi chiêu ${secsLeft}s`
                          : isEmp
                          ? '★ Mưa Tên Lửa'
                          : 'Mưa Gatling'}
                      </div>
                      <div className="text-[9px] text-stone-400 leading-none mt-0.5 truncate">
                        {isLoading ? 'Vũ khí đặc biệt' : '2 từ • Góc phía trước'}
                      </div>
                    </div>
                  </div>

                  {isLoading ? (
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400/85 transition-all duration-75"
                        style={{ width: `${Math.round(specialSlot.reloadProgress * 100)}%` }}
                      />
                    </div>
                  ) : (
                    <div className="mt-1 px-1.5 py-0.5 rounded bg-stone-950/85 border border-white/10 font-mono text-xs font-bold tracking-wide text-center truncate">
                      <span className="text-emerald-400">{typed}</span>
                      {nextChar && (
                        <span
                          className={
                            isMatched
                              ? 'text-amber-300 underline decoration-2 underline-offset-2'
                              : 'text-white'
                          }
                        >
                          {nextChar === ' ' ? '␣' : nextChar}
                        </span>
                      )}
                      <span className="text-stone-200">{rest}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* NUCLEAR MISSILE SLOT (5-Word Sentence, 20s Start / 30s Cooldown, Empowerable) */}
            {nuclearSlot && (() => {
              const isLoading = nuclearSlot.status === 'reloading';
              const isEmp = nuclearSlot.empowered;
              const isMatched = !isLoading && nuclearSlot.typedIndex > 0;
              const typed = nuclearSlot.word.slice(0, nuclearSlot.typedIndex);
              const nextChar = nuclearSlot.word[nuclearSlot.typedIndex] ?? '';
              const rest = nuclearSlot.word.slice(nuclearSlot.typedIndex + 1);
              const secsLeft = Math.max(
                1,
                Math.ceil(nuclearSlot.reloadDuration - nuclearSlot.reloadElapsed)
              );

              return (
                <div
                  ref={nuclearSlotRef}
                  className={`rounded-lg border p-1.5 transition-colors ${
                    isLoading
                      ? 'bg-stone-900/55 border-stone-800 opacity-75'
                      : isMatched
                      ? isEmp
                        ? 'bg-gradient-to-br from-amber-950/95 via-rose-950/90 to-stone-950 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.7)]'
                        : 'bg-rose-950/90 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.65)]'
                      : isEmp
                      ? 'bg-gradient-to-br from-amber-950/85 via-rose-950/80 to-stone-950 border-amber-400/90 shadow-[0_0_18px_rgba(251,191,36,0.42)]'
                      : 'bg-gradient-to-br from-rose-950/80 to-stone-950 border-red-500/80 shadow-[0_0_14px_rgba(239,68,68,0.28)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isLoading
                          ? 'bg-stone-800 text-stone-500'
                          : isEmp
                          ? 'bg-gradient-to-br from-amber-300 via-orange-400 to-red-500 text-stone-950 shadow-[0_0_14px_rgba(251,191,36,0.85)]'
                          : 'bg-red-500 text-yellow-200 shadow-[0_0_12px_rgba(239,68,68,0.75)]'
                      }`}
                    >
                      <WeaponIcon type="nuclear" empowered={isEmp} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[10px] font-extrabold uppercase tracking-wider truncate ${
                          isLoading
                            ? 'text-stone-400'
                            : isEmp
                            ? 'text-amber-300'
                            : 'text-red-300'
                        }`}
                      >
                        {isLoading
                          ? `Nạp hạt nhân ${secsLeft}s`
                          : isEmp
                          ? '★ Siêu Hạt Nhân'
                          : 'Tên Lửa Hạt Nhân'}
                      </div>
                      <div
                        className={`text-[9px] leading-none mt-0.5 truncate ${
                          !isLoading && isEmp ? 'text-amber-200/85 font-semibold' : 'text-stone-400'
                        }`}
                      >
                        {isLoading
                          ? 'Chờ kích hoạt'
                          : isEmp
                          ? '5 từ • Quét sạch toàn bản đồ'
                          : '5 từ • Hủy diệt diện rộng'}
                      </div>
                    </div>
                  </div>

                  {isLoading ? (
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-red-500/90 transition-all duration-75"
                        style={{ width: `${Math.round(nuclearSlot.reloadProgress * 100)}%` }}
                      />
                    </div>
                  ) : (
                    <div
                      className={`mt-1 px-1.5 py-1 rounded bg-stone-950/90 border font-mono text-[11px] font-bold tracking-wide text-center leading-snug break-words ${
                        isEmp ? 'border-amber-400/50' : 'border-red-500/30'
                      }`}
                    >
                      <span className="text-emerald-400">{typed}</span>
                      {nextChar && (
                        <span
                          className={
                            isMatched
                              ? 'text-yellow-300 underline decoration-2 underline-offset-2'
                              : 'text-white'
                          }
                        >
                          {nextChar === ' ' ? '␣' : nextChar}
                        </span>
                      )}
                      <span className="text-stone-200">{rest}</span>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </aside>
      )}

      {/* TITLE & DIFFICULTY OVERLAY */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-stone-950/90 border border-amber-500/35 shadow-2xl p-6 sm:p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-400 mb-2">
              Chiến Trường Tiền Tuyến 2.5D
            </p>
            <h1 className="font-display-scifi text-3xl sm:text-4xl font-bold text-white tracking-wide">
              Pháo Thủ Diệt Zombie
            </h1>
            <p className="mt-2 text-sm text-stone-300">
              Gõ từ trong Kho Đạn để đổi súng và khai hỏa. Săn đạn <span className="text-amber-300 font-semibold">Cường Hóa</span>, gõ 2 từ xả <span className="text-orange-300 font-semibold">Mưa Đạn / Tên Lửa</span> và gõ 5 từ phóng <span className="text-red-400 font-semibold">Tên Lửa Hạt Nhân</span>!
            </p>

            {/* 5 Difficulty Selector Cards */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {DIFFICULTY_LIST.map((cfg) => {
                const selected = difficulty === cfg.id;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => setDifficulty(cfg.id)}
                    className={`rounded-xl px-2.5 py-2.5 border text-center transition-all ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(52,211,153,0.28)]'
                        : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <div className="text-sm font-bold leading-tight">{cfg.label}</div>
                    <div className="mt-1 text-[11px] font-mono text-slate-400 tabular-nums">
                      {(highScores[cfg.id] ?? 0) > 0
                        ? highScores[cfg.id].toLocaleString()
                        : '—'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 text-xs text-slate-300">
              <span>{currentDiffCfg.subtitle}</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono text-amber-300 tabular-nums">
                Kỷ lục: {(highScores[difficulty] ?? 0).toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => startGame(difficulty)}
              className="mt-6 w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-display-scifi text-lg font-bold tracking-wider uppercase shadow-[0_0_24px_rgba(16,185,129,0.38)] transition-colors"
            >
              Tử Thủ
            </button>

            <p className="mt-4 text-xs text-slate-400">
              Hạ Boss Đột Biến sẽ quét sạch đợt Zombie và hồi +1 Hàng Rào • Nhấn <span className="font-mono text-slate-200">ESC</span> để tạm dừng
            </p>
          </div>
        </div>
      )}

      {/* ESC PAUSE MODAL */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-emerald-400/35 shadow-2xl p-6 text-center">
            <h2 className="font-display-scifi text-2xl font-bold text-white tracking-wide">
              Tạm Dừng
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Độ khó: <span className="text-emerald-300 font-semibold">{currentDiffCfg.label}</span> • Đợt{' '}
              <span className="font-mono text-slate-200 tabular-nums">{hud.wave}</span>
            </p>

            <div className="mt-5 flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-sm font-semibold text-slate-200">Âm thanh hiệu ứng</span>
              <button
                type="button"
                onClick={toggleMute}
                className={`px-3.5 py-1 rounded-md text-xs font-bold transition-colors ${
                  !muted
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {muted ? 'Tắt' : 'Bật'}
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
              >
                Tiếp Tục (Esc)
              </button>
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold transition-colors"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={returnToMenu}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white text-sm font-semibold transition-colors"
              >
                Đổi Độ Khó
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER SUMMARY OVERLAY */}
      {phase === 'gameover' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/92 border border-rose-500/40 shadow-2xl p-6 sm:p-7 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">
              Hàng Rào Đã Thất Thủ
            </p>
            <h2 className="mt-1 font-display-scifi text-3xl font-bold text-white">
              Kết Thúc Trận Chiến
            </h2>

            {isNewRecord && (
              <p className="mt-2 font-display-scifi text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                ★ Kỷ Lục Mới ({currentDiffCfg.label}) ★
              </p>
            )}

            <div className="mt-5 py-4 px-4 rounded-xl bg-slate-900/90 border border-slate-800">
              <div className="text-xs uppercase tracking-wider text-slate-400">Tổng Điểm</div>
              <div className="mt-1 font-display-scifi text-4xl font-bold text-emerald-400 tabular-nums">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                Kỷ lục {currentDiffCfg.label}: {(highScores[difficulty] ?? 0).toLocaleString()}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Đợt đạt được</div>
                <div className="font-display-scifi text-lg font-bold text-white tabular-nums">
                  {hud.wave}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Zombie đã hạ</div>
                <div className="font-display-scifi text-lg font-bold text-emerald-400 tabular-nums">
                  {hud.kills}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Boss đã hạ</div>
                <div className="font-display-scifi text-lg font-bold text-amber-300 tabular-nums">
                  {hud.bossKills}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={returnToMenu}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold transition-colors"
              >
                Đổi Độ Khó
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'playing' && tutStep !== 'none' && (() => {
        const vw = tutLayout.vw;
        const vh = tutLayout.vh;
        if (tutStep === 'regular_ammo') {
          const rect = tutLayout.regularRect ?? { x: 14, y: 92, w: 204, h: 310 };
          const firstReady = regularAmmo.find((s) => s.status === 'ready') ?? regularAmmo[0];
          const sampleWord = firstReady?.word ?? 'ban';
          return (
            <TypingSpotlightTutorial
              spotlights={[{ kind: 'rect', x: rect.x, y: rect.y, w: rect.w, h: rect.h, rx: 14, color: '#34d399' }]}
              viewportWidth={vw}
              viewportHeight={vh}
              preferredDock="center-top"
              lockDock
              keyIcon="letters"
              keyHintText={sampleWord[0]?.toUpperCase() || 'A'}
              title="Zombie xuất hiện! Gõ từ để bắn"
              subtitle={`Zombie đang tạm dừng — gõ "${sampleWord}" (hoặc ô sáng bất kỳ) để bắn thẳng vào mục tiêu!`}
              badgeLabel="Bước 1/1"
              stepIndex={1}
              totalSteps={1}
              accent="emerald"
              nextLabel="Đã hiểu"
              onNext={() => {
                markTypingTutorialSeen('zombie');
                const spReady = simRef.current.ammo.some((s) => s.isSpecial && s.status === 'ready');
                if (spReady && !hasSeenTypingFeature('zombie', 'special')) {
                  setTutorialStep('special_slot');
                  window.requestAnimationFrame(measureTutorialLayout);
                } else {
                  setTutorialStep('none');
                }
              }}
              onSkip={() => finishTutorial()}
            />
          );
        }
        if (tutStep === 'special_slot') {
          const rect = tutLayout.specialRect ?? { x: 14, y: vh - 220, w: 204, h: 86 };
          const spPhrase = specialSlot?.word ?? '2 từ';
          return (
            <TypingSpotlightTutorial
              spotlights={[{ kind: 'rect', x: rect.x, y: rect.y, w: rect.w, h: rect.h, rx: 14, color: '#fbbf24' }]}
              viewportWidth={vw}
              viewportHeight={vh}
              preferredDock="center-top"
              lockDock
              keyIcon="combo_words"
              title="Vũ khí đặc biệt đã sẵn sàng!"
              subtitle={`Zombie đang tạm dừng — gõ "${spPhrase}" để xả Mưa Gatling / Tên Lửa quét góc phía trước!`}
              badgeLabel="Khả dụng ngay"
              stepIndex={1}
              totalSteps={1}
              accent="amber"
              nextLabel="Đã hiểu"
              onNext={() => finishTutorial('Gõ 2 từ để kích hoạt Mưa Đạn / Tên Lửa!')}
              onSkip={() => finishTutorial()}
            />
          );
        }
        const nukeRect = tutLayout.nuclearRect ?? { x: 14, y: vh - 118, w: 204, h: 98 };
        const nucPhrase = nuclearSlot?.word ?? '5 từ';
        return (
          <TypingSpotlightTutorial
            spotlights={[{ kind: 'rect', x: nukeRect.x, y: nukeRect.y, w: nukeRect.w, h: nukeRect.h, rx: 14, color: '#fb7185' }]}
            viewportWidth={vw}
            viewportHeight={vh}
            preferredDock="center-top"
            lockDock
            keyIcon="space_enter"
            keyHintText="5 TỪ"
            title="Tên Lửa Hạt Nhân đã sẵn sàng!"
            subtitle={`Zombie đang tạm dừng — gõ "${nucPhrase}" để phóng hạt nhân hủy diệt toàn bản đồ!`}
            badgeLabel="Khả dụng ngay"
            stepIndex={1}
            totalSteps={1}
            accent="rose"
            nextLabel="Đã hiểu"
            onNext={() => finishTutorial('Tên Lửa Hạt Nhân sẵn sàng khai hỏa!')}
            onSkip={() => finishTutorial()}
          />
        );
      })()}

      {tutToast && <TypingTutorialToast message={tutToast} accent="emerald" />}
    </div>
  );
};

export default ZombieDefenseGame;
