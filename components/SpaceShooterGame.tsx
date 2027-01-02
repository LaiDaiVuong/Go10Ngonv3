import GameCoach, {type KeyFeedback} from './GameCoach';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GAME_WORDS } from '../constants';
import {
  EarthEnemy,
  EarthEnemyKind,
  PlasmaBolt,
  ExplosionParticle,
  ShockwaveRing,
  ShieldRipple,
  ParallaxStar,
  createParallaxStars,
  getEarthGeometry,
  getDepthScale,
  getShieldArcYAtX,
  renderOrbitalScene,
} from '../utils/earthDefenseRenderer';
import { hyperWarpAudio } from '../utils/hyperWarpAudio';
import {
  TypingSpotlightTutorial,
  TypingTutorialToast,
  TypingTutorialReplayButton,
  hasSeenTypingTutorial,
  markTypingTutorialSeen,
  hasSeenTypingFeature,
  markTypingFeatureSeen,
  initTypingTutorialForRun,
} from './TypingSpotlightTutorial';

export interface SpaceShooterGameProps {
  onExit: () => void;
}

type DifficultyKey = 'super_easy' | 'easy' | 'normal' | 'hard' | 'super_hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

interface DifficultyConfig {
  id: DifficultyKey;
  label: string;
  subtitle: string;
  spawnInterval: number; // seconds
  maxEnemies: number;
  baseSpeed: number; // normalized units/sec
  cruiserChance: number;
  bossHp: number;
  bossThreshold: number; // kills before Boss arrives
  scoreMultiplier: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  super_easy: {
    id: 'super_easy',
    label: 'Siêu Dễ',
    subtitle: 'Tốc độ chậm • Boss 3 HP',
    spawnInterval: 2.35,
    maxEnemies: 4,
    baseSpeed: 0.048,
    cruiserChance: 0.14,
    bossHp: 3,
    bossThreshold: 10,
    scoreMultiplier: 1,
  },
  easy: {
    id: 'easy',
    label: 'Dễ',
    subtitle: 'Nhịp vừa phải • Boss 3 HP',
    spawnInterval: 1.9,
    maxEnemies: 5,
    baseSpeed: 0.063,
    cruiserChance: 0.24,
    bossHp: 3,
    bossThreshold: 12,
    scoreMultiplier: 1.2,
  },
  normal: {
    id: 'normal',
    label: 'Thường',
    subtitle: 'Cân bằng tiêu chuẩn • Boss 4 HP',
    spawnInterval: 1.52,
    maxEnemies: 6,
    baseSpeed: 0.078,
    cruiserChance: 0.34,
    bossHp: 4,
    bossThreshold: 14,
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    subtitle: 'Tàu tiến nhanh • Boss 5 HP',
    spawnInterval: 1.22,
    maxEnemies: 7,
    baseSpeed: 0.095,
    cruiserChance: 0.44,
    bossHp: 5,
    bossThreshold: 16,
    scoreMultiplier: 2,
  },
  super_hard: {
    id: 'super_hard',
    label: 'Siêu Khó',
    subtitle: 'Cường độ cực đại • Boss 6 HP',
    spawnInterval: 0.96,
    maxEnemies: 8,
    baseSpeed: 0.114,
    cruiserChance: 0.54,
    bossHp: 6,
    bossThreshold: 18,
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

const MAX_SHIELD = 5;
const STORAGE_SCORES_KEY = 'earth_defense_highscores_v2';
const STORAGE_MUTED_KEY = 'earth_defense_muted';

// Deduplicated clean lowercase word list from GAME_WORDS
const CLEAN_WORDS: string[] = Array.from(
  new Set(
    GAME_WORDS.map((w) => w.trim().toLowerCase()).filter(
      (w) => w.length >= 2 && /^[a-z]+$/.test(w)
    )
  )
);

interface WordLabelSnapshot {
  id: number;
  kind: EarthEnemyKind;
  word: string;
  typedIndex: number;
  currentHp: number;
  maxHp: number;
  isLocked: boolean;
}

interface HudSnapshot {
  score: number;
  wave: number;
  shield: number;
  combo: number;
  kills: number;
  bossKills: number;
  killsToBoss: number;
  bossActive: boolean;
  bossBanner: string | null;
  repairBanner: boolean;
}

interface SimulationState {
  width: number;
  height: number;
  elapsed: number;
  earthRotation: number;
  spawnTimer: number;
  nextId: number;
  score: number;
  wave: number;
  shield: number;
  combo: number;
  kills: number;
  killsSinceBoss: number;
  bossKills: number;
  bossActive: boolean;
  lockedEnemyId: number | null;
  playerAngle: number;
  targetPlayerAngle: number;
  playerRecoil: number;
  muzzleFlash: number;
  leftBarrelNext: boolean;
  shieldDamageFlash: number;
  shieldRepairWave: number;
  screenShake: number;
  enemies: EarthEnemy[];
  bolts: PlasmaBolt[];
  particles: ExplosionParticle[];
  shockwaves: ShockwaveRing[];
  shieldRipples: ShieldRipple[];
  stars: ParallaxStar[];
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
    const parsed = JSON.parse(raw);
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

function saveHighScores(scores: Record<DifficultyKey, number>) {
  try {
    localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota errors
  }
}

function loadMutedPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function pickUniqueWord(usedFirstLetters: Set<string>, preferLonger = false): string {
  const pool = preferLonger
    ? CLEAN_WORDS.filter((w) => w.length >= 4)
    : CLEAN_WORDS;
  const candidates = pool.filter((w) => !usedFirstLetters.has(w[0]));
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
}

function pickBossWordQueue(count: number, usedFirstLetters: Set<string>): string[] {
  const queue: string[] = [];
  const usedWords = new Set<string>();
  const longerPool = CLEAN_WORDS.filter((w) => w.length >= 4);
  const firstCandidates = longerPool.filter((w) => !usedFirstLetters.has(w[0]));
  const firstPool = firstCandidates.length > 0 ? firstCandidates : longerPool;
  const firstWord = firstPool[Math.floor(Math.random() * firstPool.length)];
  queue.push(firstWord);
  usedWords.add(firstWord);

  while (queue.length < count) {
    const pick = CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)];
    if (!usedWords.has(pick) || usedWords.size >= CLEAN_WORDS.length) {
      queue.push(pick);
      usedWords.add(pick);
    }
  }
  return queue;
}

function createInitialSim(width = 1024, height = 640): SimulationState {
  return {
    width,
    height,
    elapsed: 0,
    earthRotation: 0,
    spawnTimer: 0.4,
    nextId: 1,
    score: 0,
    wave: 1,
    shield: MAX_SHIELD,
    combo: 0,
    kills: 0,
    killsSinceBoss: 0,
    bossKills: 0,
    bossActive: false,
    lockedEnemyId: null,
    playerAngle: 0,
    targetPlayerAngle: 0,
    playerRecoil: 0,
    muzzleFlash: 0,
    leftBarrelNext: true,
    shieldDamageFlash: 0,
    shieldRepairWave: 0,
    screenShake: 0,
    enemies: [],
    bolts: [],
    particles: [],
    shockwaves: [],
    shieldRipples: [],
    stars: createParallaxStars(140),
  };
}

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

const SpaceShooterGame: React.FC<SpaceShooterGameProps> = ({ onExit }) => {
  const coachFeedback = useRef<KeyFeedback | null>(null);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [difficulty, setDifficulty] = useState<DifficultyKey>('normal');
  const [muted, setMuted] = useState<boolean>(() => loadMutedPreference());
  const [highScores, setHighScores] = useState<Record<DifficultyKey, number>>(() =>
    loadHighScores()
  );
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [errorShakeId, setErrorShakeId] = useState<number | null>(null);
  const [wordLabels, setWordLabels] = useState<WordLabelSnapshot[]>([]);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    wave: 1,
    shield: MAX_SHIELD,
    combo: 0,
    kills: 0,
    bossKills: 0,
    killsToBoss: DIFFICULTIES.normal.bossThreshold,
    bossActive: false,
    bossBanner: null,
    repairBanner: false,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shieldHudRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<SimulationState>(createInitialSim());
  const labelRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const phaseRef = useRef<GamePhase>(phase);
  const difficultyRef = useRef<DifficultyKey>(difficulty);
  const highScoresRef = useRef<Record<DifficultyKey, number>>(highScores);
  const bannerTimerRef = useRef<number | null>(null);
  const repairTimerRef = useRef<number | null>(null);
  const errorShakeTimerRef = useRef<number | null>(null);
  const tutStepRef = useRef<'none' | 'type_ship' | 'shield_boss'>('none');
  const lastTutSigRef = useRef('');
  const tutToastTimerRef = useRef<number | null>(null);
  const [tutorialStep, setTutorialStep] = useState<'none' | 'type_ship' | 'shield_boss'>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    vw: number;
    vh: number;
    word?: string;
  } | null>(null);
  const [tutorialToast, setTutorialToast] = useState<string | null>(null);

  const showTutorialToast = useCallback((msg: string) => {
    setTutorialToast(msg);
    if (tutToastTimerRef.current) window.clearTimeout(tutToastTimerRef.current);
    tutToastTimerRef.current = window.setTimeout(() => setTutorialToast(null), 2600);
  }, []);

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
      // Ignore storage errors
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      hyperWarpAudio.setMuted(next);
      if (!next) {
        hyperWarpAudio.unlock();
      }
      return next;
    });
  }, []);

  const syncLabelsSnapshot = useCallback(() => {
    const sim = simRef.current;
    setWordLabels(
      sim.enemies.map((e) => ({
        id: e.id,
        kind: e.kind,
        word: e.word,
        typedIndex: e.typedIndex,
        currentHp: e.currentHp,
        maxHp: e.maxHp,
        isLocked: e.id === sim.lockedEnemyId,
      }))
    );
  }, []);

  const syncHudSnapshot = useCallback(
    (overrides?: Partial<HudSnapshot>) => {
      const sim = simRef.current;
      const cfg = DIFFICULTIES[difficultyRef.current];
      setHud((prev) => ({
        ...prev,
        score: sim.score,
        wave: sim.wave,
        shield: sim.shield,
        combo: sim.combo,
        kills: sim.kills,
        bossKills: sim.bossKills,
        killsToBoss: Math.max(0, cfg.bossThreshold - sim.killsSinceBoss),
        bossActive: sim.bossActive,
        ...overrides,
      }));
    },
    []
  );

  const showBossBanner = useCallback((text: string) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setHud((prev) => ({ ...prev, bossBanner: text }));
    bannerTimerRef.current = window.setTimeout(() => {
      setHud((prev) => ({ ...prev, bossBanner: null }));
    }, 2600);
  }, []);

  const showRepairBanner = useCallback(() => {
    if (repairTimerRef.current) window.clearTimeout(repairTimerRef.current);
    setHud((prev) => ({ ...prev, repairBanner: true }));
    repairTimerRef.current = window.setTimeout(() => {
      setHud((prev) => ({ ...prev, repairBanner: false }));
    }, 2200);
  }, []);

  const spawnExplosion = useCallback(
    (
      x: number,
      y: number,
      intensity: 'hit' | 'small' | 'medium' | 'boss' | 'shield'
    ) => {
      const sim = simRef.current;
      const count =
        intensity === 'boss'
          ? 76
          : intensity === 'medium'
          ? 38
          : intensity === 'small'
          ? 24
          : intensity === 'shield'
          ? 28
          : 8;

      const palette =
        intensity === 'boss'
          ? ['#ffffff', '#fde047', '#fb923c', '#f43f5e', '#c084fc']
          : intensity === 'shield'
          ? ['#ffffff', '#38bdf8', '#fbbf24', '#f87171']
          : intensity === 'hit'
          ? ['#ffffff', '#38bdf8', '#fbbf24']
          : ['#ffffff', '#fde047', '#fb923c', '#38bdf8'];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speedBase =
          intensity === 'boss'
            ? 90 + Math.random() * 290
            : intensity === 'hit'
            ? 45 + Math.random() * 110
            : 65 + Math.random() * 200;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speedBase,
          vy: Math.sin(angle) * speedBase,
          size:
            intensity === 'boss'
              ? 2.2 + Math.random() * 5.2
              : intensity === 'hit'
              ? 1.5 + Math.random() * 2.5
              : 1.8 + Math.random() * 3.8,
          life: 0,
          maxLife:
            intensity === 'boss'
              ? 0.65 + Math.random() * 0.75
              : intensity === 'hit'
              ? 0.2 + Math.random() * 0.16
              : 0.35 + Math.random() * 0.42,
          color: palette[Math.floor(Math.random() * palette.length)],
          glow: true,
          drag: intensity === 'boss' ? 0.955 : 0.94,
        });
      }

      if (intensity !== 'hit') {
        sim.shockwaves.push({
          x,
          y,
          radius: 8,
          maxRadius:
            intensity === 'boss'
              ? 185
              : intensity === 'medium'
              ? 88
              : intensity === 'shield'
              ? 78
              : 62,
          life: 0,
          maxLife: intensity === 'boss' ? 0.68 : 0.38,
          color:
            intensity === 'boss'
              ? '#fbbf24'
              : intensity === 'shield'
              ? '#f87171'
              : '#38bdf8',
          lineWidth: intensity === 'boss' ? 5 : 3.2,
        });

        if (intensity === 'boss') {
          sim.shockwaves.push({
            x,
            y,
            radius: 16,
            maxRadius: 245,
            life: 0,
            maxLife: 0.85,
            color: '#f43f5e',
            lineWidth: 3.5,
          });
        }
      }
    },
    []
  );

  const spawnEnemy = useCallback(
    (forceBoss = false) => {
      const sim = simRef.current;
      const cfg = DIFFICULTIES[difficultyRef.current];
      const usedFirstLetters = new Set<string>(sim.enemies.map((e) => e.word[0]));

      if (forceBoss) {
        const bossHp = cfg.bossHp + Math.min(3, Math.floor((sim.wave - 1) * 0.5));
        const wordQueue = pickBossWordQueue(bossHp, usedFirstLetters);
        const boss: EarthEnemy = {
          id: sim.nextId++,
          kind: 'boss',
          word: wordQueue[0],
          wordQueue: wordQueue.slice(1),
          maxHp: bossHp,
          currentHp: bossHp,
          x: 0.5,
          y: -0.06,
          depth: 0,
          typedIndex: 0,
          speed: Math.max(0.022, cfg.baseSpeed * 0.34),
          angle: 0,
          bankTilt: 0,
          hitFlash: 0,
          wobblePhase: Math.random() * Math.PI * 2,
          targetX: 0.5,
          targetY: 0.84,
        };
        sim.enemies.push(boss);
        sim.bossActive = true;
        hyperWarpAudio.playBossAlert();
        showBossBanner(`CẢNH BÁO: CHIẾN HẠM BOSS ĐỢT ${sim.wave}`);
        if (!hasSeenTypingFeature('earth_defense', 'boss') && tutStepRef.current === 'none') {
          tutStepRef.current = 'shield_boss';
          lastTutSigRef.current = '';
          setTutorialStep('shield_boss');
        }
        syncLabelsSnapshot();
        syncHudSnapshot();
        return;
      }

      if (sim.enemies.length >= cfg.maxEnemies) return;

      const isCruiser = Math.random() < cfg.cruiserChance;
      const kind: EarthEnemyKind = isCruiser ? 'cruiser' : 'scout';
      const word = pickUniqueWord(usedFirstLetters, isCruiser);

      // Avoid horizontal bunching with newly spawned enemies near the top
      let spawnX = 0.14 + Math.random() * 0.72;
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = 0.12 + Math.random() * 0.76;
        const tooClose = sim.enemies.some(
          (e) => e.y < 0.25 && Math.abs(e.x - candidate) < 0.14
        );
        if (!tooClose) {
          spawnX = candidate;
          break;
        }
      }

      // Target a natural point along the curved Earth shield
      const targetX = Math.max(0.22, Math.min(0.78, spawnX + (0.5 - spawnX) * 0.35));
      const waveFactor = 1 + Math.min(0.45, (sim.wave - 1) * 0.075);
      const speedJitter = 0.88 + Math.random() * 0.24;
      const kindSpeed = isCruiser ? 0.84 : 1.05;

      const enemy: EarthEnemy = {
        id: sim.nextId++,
        kind,
        word,
        wordQueue: [],
        maxHp: 1,
        currentHp: 1,
        x: spawnX,
        y: -0.05,
        depth: 0,
        typedIndex: 0,
        speed: cfg.baseSpeed * waveFactor * speedJitter * kindSpeed,
        angle: 0,
        bankTilt: 0,
        hitFlash: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        targetX,
        targetY: 0.85,
      };

      sim.enemies.push(enemy);
      syncLabelsSnapshot();
    },
    [showBossBanner, syncHudSnapshot, syncLabelsSnapshot]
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
    syncHudSnapshot();
  }, [syncHudSnapshot]);

  const startGame = useCallback(
    (selectedDiff?: DifficultyKey) => {
      const activeDiff = selectedDiff ?? difficultyRef.current;
      if (selectedDiff) {
        setDifficulty(selectedDiff);
        difficultyRef.current = selectedDiff;
      }
      hyperWarpAudio.unlock();

      const prevWidth = simRef.current.width;
      const prevHeight = simRef.current.height;
      const prevStars = simRef.current.stars;
      const prevRot = simRef.current.earthRotation;

      const fresh = createInitialSim(prevWidth, prevHeight);
      fresh.stars = prevStars;
      fresh.earthRotation = prevRot;
      fresh.spawnTimer = 0.35;
      simRef.current = fresh;

      setIsNewRecord(false);
      setSettingsOpen(false);
      setWordLabels([]);
      lastTutSigRef.current = '';
      if (initTypingTutorialForRun('earth_defense', activeDiff, ['boss'])) {
        tutStepRef.current = 'type_ship';
        setTutorialStep('type_ship');
        setTutorialSpot(null);
        fresh.spawnTimer = 0.05;
      } else {
        tutStepRef.current = 'none';
        setTutorialStep('none');
        setTutorialSpot(null);
      }
      setPhase('playing');
      syncHudSnapshot({ bossBanner: null, repairBanner: false });
    },
    [syncHudSnapshot]
  );

  const handleSkipTutorial = useCallback(() => {
    if (tutStepRef.current === 'shield_boss') {
      markTypingFeatureSeen('earth_defense', 'boss');
    } else {
      markTypingTutorialSeen('earth_defense');
    }
    tutStepRef.current = 'none';
    lastTutSigRef.current = '';
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleAdvanceTutorial = useCallback(() => {
    if (tutStepRef.current === 'shield_boss') {
      markTypingFeatureSeen('earth_defense', 'boss');
      tutStepRef.current = 'none';
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
      showTutorialToast('Hạ Boss Chiến Hạm để hồi +1 Khiên!');
    } else if (tutStepRef.current === 'type_ship') {
      markTypingTutorialSeen('earth_defense');
      tutStepRef.current = 'none';
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
    }
  }, [showTutorialToast]);

  const handleOpenTutorial = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    if (simRef.current.bossActive) {
      tutStepRef.current = 'shield_boss';
      lastTutSigRef.current = '';
      setTutorialStep('shield_boss');
      return;
    }
    if (simRef.current.enemies.length === 0) {
      spawnEnemy(false);
    }
    tutStepRef.current = 'type_ship';
    lastTutSigRef.current = '';
    setTutorialStep('type_ship');
    setTutorialSpot(null);
  }, [spawnEnemy]);

  const returnToMenu = useCallback(() => {
    const sim = simRef.current;
    sim.enemies = [];
    sim.bolts = [];
    sim.particles = [];
    sim.shockwaves = [];
    sim.shieldRipples = [];
    sim.lockedEnemyId = null;
    sim.bossActive = false;
    sim.shield = MAX_SHIELD;
    sim.shieldDamageFlash = 0;
    sim.shieldRepairWave = 0;
    sim.screenShake = 0;
    sim.targetPlayerAngle = 0;

    setWordLabels([]);
    setSettingsOpen(false);
    setPhase('menu');
    syncHudSnapshot({ bossBanner: null, repairBanner: false });
  }, [syncHudSnapshot]);

  // ResizeObserver for crisp HiDPI Canvas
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
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      simRef.current.width = rect.width;
      simRef.current.height = rect.height;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Main 60 FPS requestAnimationFrame Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const sim = simRef.current;
      const currentPhase = phaseRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas ? canvas.getContext('2d') : null;

      // Keep Earth & stars alive on menu/gameover, freeze simulation completely while paused
      if (currentPhase !== 'paused') {
        sim.elapsed += dt;
        sim.earthRotation += dt * (currentPhase === 'playing' ? 0.022 : 0.014);

        // Drift 4-layer parallax stars
        const starBoost = currentPhase === 'playing' ? 1 : 0.5;
        for (let i = 0; i < sim.stars.length; i++) {
          const s = sim.stars[i];
          const layerSpeed =
            s.layer === 0 ? 0.008 : s.layer === 1 ? 0.018 : s.layer === 2 ? 0.036 : 0.075;
          s.y += layerSpeed * starBoost * dt;
          if (s.y > 1.04) {
            s.y = -0.04;
            s.x = Math.random();
          }
        }

        // Smooth decay of player recoil, muzzle flash, screen shake, shield effects
        sim.playerRecoil = Math.max(0, sim.playerRecoil - dt * 6.5);
        sim.muzzleFlash = Math.max(0, sim.muzzleFlash - dt * 11);
        sim.shieldDamageFlash = Math.max(0, sim.shieldDamageFlash - dt * 2.4);
        sim.screenShake = Math.max(0, sim.screenShake - dt * 26);

        if (sim.shieldRepairWave > 0) {
          sim.shieldRepairWave = Math.max(0, sim.shieldRepairWave - dt * 0.95);
        }

        // Smoothly swivel player interceptor toward locked target (or gently back to center)
        if (currentPhase === 'playing' && sim.lockedEnemyId !== null) {
          const locked = sim.enemies.find((e) => e.id === sim.lockedEnemyId);
          if (locked) {
            const geo = getEarthGeometry(sim.width, sim.height);
            const dx = locked.x * sim.width - geo.playerX;
            const dy = locked.y * sim.height - geo.playerY;
            const desired = Math.atan2(dx, -dy);
            sim.targetPlayerAngle = Math.max(-1.15, Math.min(1.15, desired));
          } else {
            sim.targetPlayerAngle = 0;
          }
        } else if (currentPhase === 'menu') {
          sim.targetPlayerAngle = Math.sin(sim.elapsed * 0.65) * 0.14;
        } else {
          sim.targetPlayerAngle = 0;
        }
        sim.playerAngle += (sim.targetPlayerAngle - sim.playerAngle) * Math.min(1, dt * 14);

        // Update Plasma Bolts
        for (let i = sim.bolts.length - 1; i >= 0; i--) {
          const b = sim.bolts[i];
          b.progress += b.speed * dt;
          if (b.progress >= 1.25) {
            sim.bolts.splice(i, 1);
          }
        }

        // Update Shockwaves
        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const sw = sim.shockwaves[i];
          sw.life += dt;
          const t = Math.min(1, sw.life / sw.maxLife);
          sw.radius = sw.maxRadius * (1 - Math.pow(1 - t, 3));
          if (sw.life >= sw.maxLife) {
            sim.shockwaves.splice(i, 1);
          }
        }

        // Update Shield Ripples
        for (let i = sim.shieldRipples.length - 1; i >= 0; i--) {
          const rip = sim.shieldRipples[i];
          rip.progress += dt * 1.45;
          if (rip.progress >= 1) {
            sim.shieldRipples.splice(i, 1);
          }
        }

        // Update Explosion Particles
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const dragPow = Math.pow(p.drag, dt * 60);
          p.vx *= dragPow;
          p.vy *= dragPow;
          if (p.life >= p.maxLife) {
            sim.particles.splice(i, 1);
          }
        }

        // Gameplay simulation step
        if (currentPhase === 'playing') {
          const cfg = DIFFICULTIES[difficultyRef.current];
          const geo = getEarthGeometry(sim.width, sim.height);

          const tutPaused = tutStepRef.current !== 'none';
          // Spawn cadence
          if (!tutPaused || sim.enemies.length === 0) {
            sim.spawnTimer -= dt;
            if (sim.spawnTimer <= 0) {
              if (!sim.bossActive && sim.killsSinceBoss >= cfg.bossThreshold) {
                spawnEnemy(true);
                sim.spawnTimer = 2.6;
              } else {
                const cap = sim.bossActive ? Math.max(2, Math.floor(cfg.maxEnemies * 0.5)) : cfg.maxEnemies;
                if (sim.enemies.length < cap) {
                  spawnEnemy(false);
                }
                const waveIntervalScale = Math.max(0.68, 1 - (sim.wave - 1) * 0.045);
                sim.spawnTimer =
                  cfg.spawnInterval * waveIntervalScale * (sim.bossActive ? 1.55 : 1);
              }
            }
          }

          // Advance enemies & check Curved Earth Shield collision
          let enemiesMutated = false;
          let shieldBreached = false;

          for (let i = sim.enemies.length - 1; i >= 0; i--) {
            const e = sim.enemies[i];
            e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);

            // Smooth horizontal drift toward curved Earth shield aim point
            if (e.kind === 'boss') {
              const targetSway = 0.5 + Math.sin(sim.elapsed * 0.72 + e.wobblePhase) * 0.22;
              const vx = (targetSway - e.x) * 1.4;
              e.x += vx * dt;
              e.y += e.speed * dt;
              e.bankTilt = vx * 0.6;
              e.angle = 0;
            } else if (tutPaused) {
              // Keep enemy cruising gently in safe upper orbit while tutorial is active
              if (e.y < 0.32) {
                e.y += e.speed * dt * 0.85;
              }
            } else {
              const dxNorm = e.targetX - e.x;
              const dyNorm = Math.max(0.08, e.targetY - e.y);
              const steerX = (dxNorm / dyNorm) * e.speed * 0.55;
              const sway = Math.sin(sim.elapsed * 2.1 + e.wobblePhase) * 0.012;
              e.x = Math.max(0.07, Math.min(0.93, e.x + (steerX + sway) * dt));
              e.y += e.speed * dt;
              e.angle = Math.atan2(-(steerX + sway) * sim.width, e.speed * sim.height) * 0.55;
              e.bankTilt = steerX * 0.4;
            }

            e.depth = Math.max(0, Math.min(1, (e.y + 0.08) / 0.92));

            // Check collision against the curved Planetary Shield arc
            const px = e.x * sim.width;
            const py = e.y * sim.height;
            const scale = getDepthScale(e.y, e.kind);
            const shipNoseOffset = e.kind === 'boss' ? 46 * scale : e.kind === 'cruiser' ? 28 * scale : 20 * scale;
            const shieldY = getShieldArcYAtX(px, sim.width, sim.height);

            if (!tutPaused && py + shipNoseOffset >= shieldY - 2) {
              shieldBreached = true;
              const impactY = shieldY;
              const impactAngle = Math.atan2(impactY - geo.cy, px - geo.cx);

              sim.shield = Math.max(0, sim.shield - 1);
              sim.combo = 0;
              sim.shieldDamageFlash = 1.0;
              sim.screenShake = e.kind === 'boss' ? 12 : 8.5;

              sim.shieldRipples.push({
                angle: impactAngle,
                progress: 0,
                color: sim.shield <= 2 ? 'rgba(248, 113, 113, ALPHA)' : 'rgba(251, 191, 36, ALPHA)',
                intensity: 1,
              });
              spawnExplosion(px, impactY, 'shield');
              hyperWarpAudio.playShieldHit();

              if (e.kind === 'boss' && sim.shield > 0) {
                // Boss rebounds into upper orbit so player can continue fighting it
                e.y = 0.16;
                sim.shockwaves.push({
                  x: px,
                  y: impactY,
                  radius: 14,
                  maxRadius: 135,
                  life: 0,
                  maxLife: 0.48,
                  color: '#f87171',
                  lineWidth: 4,
                });
              } else {
                if (sim.lockedEnemyId === e.id) {
                  sim.lockedEnemyId = null;
                }
                sim.enemies.splice(i, 1);
                enemiesMutated = true;
              }

              if (sim.shield <= 0) {
                triggerGameOver();
                break;
              }
            }
          }

          if (enemiesMutated) {
            syncLabelsSnapshot();
          }
          if (shieldBreached && phaseRef.current === 'playing') {
            syncHudSnapshot();
          }
        }
      }

      // Render 2.5D Orbital Canvas Scene
      if (ctx) {
        renderOrbitalScene(ctx, {
          width: sim.width,
          height: sim.height,
          elapsed: sim.elapsed,
          earthRotation: sim.earthRotation,
          shield: sim.shield,
          maxShield: MAX_SHIELD,
          shieldDamageFlash: sim.shieldDamageFlash,
          shieldRepairWave: sim.shieldRepairWave,
          screenShake: sim.screenShake,
          playerAngle: sim.playerAngle,
          playerRecoil: sim.playerRecoil,
          muzzleFlash: sim.muzzleFlash,
          leftBarrelNext: sim.leftBarrelNext,
          lockedEnemyId: sim.lockedEnemyId,
          enemies: sim.enemies,
          bolts: sim.bolts,
          particles: sim.particles,
          shockwaves: sim.shockwaves,
          shieldRipples: sim.shieldRipples,
          stars: sim.stars,
        });
      }

      // Position Topmost DOM Word Labels smoothly at 60 FPS without React re-renders
      if (sim.enemies.length > 0) {
        const w = sim.width;
        const h = sim.height;
        for (let i = 0; i < sim.enemies.length; i++) {
          const e = sim.enemies[i];
          const el = labelRefs.current.get(e.id);
          if (!el) continue;

          const px = e.x * w;
          const py = e.y * h;
          const scale = getDepthScale(e.y, e.kind);
          const lift = e.kind === 'boss' ? 56 * scale + 12 : e.kind === 'cruiser' ? 34 * scale + 10 : 25 * scale + 9;
          const clampedX = Math.max(66, Math.min(w - 66, px));
          const clampedY = Math.max(82, py - lift);

          el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
          el.style.opacity = e.y < -0.04 ? '0' : '1';
        }
      }

      // Emit real-time spotlight coordinates for opening tutorial
      if (currentPhase === 'playing' && tutStepRef.current !== 'none' && sim.width > 0 && sim.height > 0) {
        if (tutStepRef.current === 'type_ship') {
          const target = sim.enemies[0];
          if (target) {
            const px = Math.round(Math.max(88, Math.min(sim.width - 88, target.x * sim.width)));
            const py = Math.round(Math.max(110, Math.min(sim.height - 110, target.y * sim.height - 16)));
            const sig = `ship:${px}:${py}:${sim.width}:${sim.height}:${target.word}`;
            if (sig !== lastTutSigRef.current) {
              lastTutSigRef.current = sig;
              setTutorialSpot({ x: px, y: py, w: 150, h: 100, vw: sim.width, vh: sim.height, word: target.word });
            }
          }
        } else if (tutStepRef.current === 'shield_boss' && shieldHudRef.current && containerRef.current) {
          const cRect = containerRef.current.getBoundingClientRect();
          const sRect = shieldHudRef.current.getBoundingClientRect();
          const x = Math.round(sRect.left - cRect.left - 8);
          const y = Math.round(sRect.top - cRect.top - 8);
          const w = Math.round(sRect.width + 16);
          const h = Math.round(sRect.height + 16);
          const sig = `shield:${x}:${y}:${w}:${h}:${sim.width}:${sim.height}`;
          if (sig !== lastTutSigRef.current) {
            lastTutSigRef.current = sig;
            setTutorialSpot({ x, y, w, h, vw: sim.width, vh: sim.height });
          }
        }
      } else if (lastTutSigRef.current !== '') {
        lastTutSigRef.current = '';
        setTutorialSpot(null);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [spawnEnemy, spawnExplosion, syncHudSnapshot, syncLabelsSnapshot, triggerGameOver]);

  // Direct Global Typing + ESC Pause Controls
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

      const key = ev.key.toLowerCase();
      if (key.length !== 1 || !/^[a-z]$/.test(key)) return;
      ev.preventDefault();

      hyperWarpAudio.unlock();
      const sim = simRef.current;
      if (sim.enemies.length === 0) return;

      let target: EarthEnemy | undefined;

      if (sim.lockedEnemyId !== null) {
        target = sim.enemies.find((e) => e.id === sim.lockedEnemyId);
        if (!target) {
          sim.lockedEnemyId = null;
        }
      }

      let newlyLocked = false;
      if (!target) {
        // Find matching enemies starting with pressed letter, preferring closest to Earth (or Boss)
        const matches = sim.enemies.filter(
          (e) => e.word[e.typedIndex] === key && e.y > -0.04
        );
        if (matches.length === 0) {
          sim.combo = 0;
          coachFeedback.current?.(key,false);
          hyperWarpAudio.playError();
          syncHudSnapshot();
          return;
        }
        matches.sort((a, b) => {
          if (a.kind === 'boss' && b.kind !== 'boss') return -1;
          if (b.kind === 'boss' && a.kind !== 'boss') return 1;
          return b.y - a.y;
        });
        target = matches[0];
        sim.lockedEnemyId = target.id;
        newlyLocked = true;
      }

      // Verify expected character on locked target
      const expectedChar = target.word[target.typedIndex];
      if (key !== expectedChar) {
        sim.combo = 0;
        coachFeedback.current?.(key,false);
        hyperWarpAudio.playError();
        setErrorShakeId(target.id);
        if (errorShakeTimerRef.current) window.clearTimeout(errorShakeTimerRef.current);
        errorShakeTimerRef.current = window.setTimeout(() => setErrorShakeId(null), 190);
        syncHudSnapshot();
        return;
      }

      // Correct keystroke: swivel interceptor, fire twin-cannon plasma bolt, flash target
      const geo = getEarthGeometry(sim.width, sim.height);
      const tx = target.x * sim.width;
      const ty = target.y * sim.height;
      const aimAngle = Math.max(-1.15, Math.min(1.15, Math.atan2(tx - geo.playerX, -(ty - geo.playerY))));
      sim.targetPlayerAngle = aimAngle;
      sim.playerAngle += (aimAngle - sim.playerAngle) * 0.65;

      const useLeft = sim.leftBarrelNext;
      sim.leftBarrelNext = !useLeft;
      const mx = useLeft ? -18.2 : 18.2;
      const my = -17;
      const cosA = Math.cos(sim.playerAngle);
      const sinA = Math.sin(sim.playerAngle);
      const startX = geo.playerX + mx * cosA - my * sinA;
      const startY = geo.playerY + mx * sinA + my * cosA;

      sim.playerRecoil = 1;
      sim.muzzleFlash = 1;
      target.hitFlash = 1;
      coachFeedback.current?.(key,true);
      target.typedIndex += 1;
      sim.combo += 1;

      sim.bolts.push({
        id: sim.nextId++,
        startX,
        startY,
        targetX: tx,
        targetY: ty,
        progress: 0,
        speed: 7.5,
        color: target.kind === 'boss' ? '#fbbf24' : '#38bdf8',
        isBossShot: target.kind === 'boss',
      });

      spawnExplosion(tx, ty, 'hit');
      if (newlyLocked) {
        hyperWarpAudio.playLockOn();
      }
      hyperWarpAudio.playLaser(sim.combo);

      // Check word completion
      if (target.typedIndex >= target.word.length) {
        const cfg = DIFFICULTIES[difficultyRef.current];

        if (target.kind === 'boss' && target.wordQueue.length > 0) {
          // Armor plate shattered — advance to Boss's next word
          target.currentHp = Math.max(1, target.currentHp - 1);
          target.word = target.wordQueue.shift()!;
          target.typedIndex = 0;
          sim.score += Math.round(60 * cfg.scoreMultiplier);
          sim.screenShake = 5.5;
          spawnExplosion(tx, ty, 'medium');
          hyperWarpAudio.playArmorBreak();
        } else {
          // Target destroyed!
          const idx = sim.enemies.findIndex((e) => e.id === target!.id);
          if (idx !== -1) {
            sim.enemies.splice(idx, 1);
          }
          sim.lockedEnemyId = null;

          if (target.kind === 'boss') {
            sim.bossActive = false;
            sim.bossKills += 1;
            sim.killsSinceBoss = 0;
            sim.wave += 1;
            const bonus = Math.round((320 + sim.wave * 40) * cfg.scoreMultiplier);
            sim.score += bonus;
            sim.screenShake = 14;
            spawnExplosion(tx, ty, 'boss');
            hyperWarpAudio.playExplosion('boss');
            hyperWarpAudio.playWaveClear();

            // Repair +1 Earth Shield charge on Boss victory
            if (sim.shield < MAX_SHIELD) {
              sim.shield = Math.min(MAX_SHIELD, sim.shield + 1);
              sim.shieldRepairWave = 1.0;
              showRepairBanner();
            } else {
              sim.shieldRepairWave = 0.85;
            }
          } else {
            sim.kills += 1;
            if (!sim.bossActive) {
              sim.killsSinceBoss += 1;
            }
            const basePts = target.kind === 'cruiser' ? 35 : 20;
            const comboBonus = Math.min(25, Math.floor(sim.combo / 4) * 5);
            sim.score += Math.round((basePts + comboBonus) * cfg.scoreMultiplier);
            spawnExplosion(tx, ty, target.kind === 'cruiser' ? 'medium' : 'small');
            hyperWarpAudio.playExplosion(target.kind === 'cruiser' ? 'medium' : 'small');
          }
          if (tutStepRef.current === 'type_ship') {
            markTypingTutorialSeen('earth_defense');
            tutStepRef.current = 'none';
            lastTutSigRef.current = '';
            setTutorialStep('none');
            setTutorialSpot(null);
          }
        }
      }

      syncLabelsSnapshot();
      syncHudSnapshot();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRepairBanner, spawnExplosion, syncHudSnapshot, syncLabelsSnapshot]);

  // Clean up banner timers on unmount
  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (repairTimerRef.current) window.clearTimeout(repairTimerRef.current);
      if (errorShakeTimerRef.current) window.clearTimeout(errorShakeTimerRef.current);
      if (tutToastTimerRef.current) window.clearTimeout(tutToastTimerRef.current);
    };
  }, []);

  const currentDiffCfg = DIFFICULTIES[difficulty];
  const shieldStatusLabel =
    hud.shield <= 1 ? 'Nguy kịch' : hud.shield === 2 ? 'Cảnh báo' : null;

  return (
    <GameCoach phase={phase} difficulty={difficulty} feedback={coachFeedback}
      readTarget={()=>{
        const sim = simRef.current;
        return sim.enemies.find(e => e.id === sim.lockedEnemyId)
          ?? sim.enemies.find(e => tutorialStep === 'type_ship' && e.word === tutorialSpot?.word)
          ?? sim.enemies.filter(e => e.y > -0.04).sort((a,b) =>
            Number(b.kind === 'boss') - Number(a.kind === 'boss') || b.y - a.y)[0];
      }}>
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#040812] text-slate-100 select-none font-hud"
    >
      {/* 60 FPS HiDPI 2.5D Orbital Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOPMOST LAYER: Crisp DOM Enemy Word Labels (z-40) */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {wordLabels.map((item) => {
            const typed = item.word.slice(0, item.typedIndex);
            const nextChar = item.word[item.typedIndex] ?? '';
            const rest = item.word.slice(item.typedIndex + 1);
            const isError = errorShakeId === item.id;
            const isBoss = item.kind === 'boss';

            return (
              <div
                key={item.id}
                ref={(node) => {
                  if (node) labelRefs.current.set(item.id, node);
                  else labelRefs.current.delete(item.id);
                }}
                className={`absolute top-0 left-0 will-change-transform flex flex-col items-center ${
                  item.isLocked ? 'z-50' : isBoss ? 'z-45' : 'z-40'
                }`}
              >
                {/* Segmented Boss Armor Integrity Pips */}
                {isBoss && (
                  <div className="mb-1 flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/90 border border-rose-500/60">
                    <span className="text-[10px] font-bold tracking-wider text-rose-300 uppercase mr-1">
                      BOSS
                    </span>
                    {Array.from({ length: item.maxHp }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-3.5 rounded-[2px] transition-colors ${
                          idx < item.currentHp
                            ? 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]'
                            : 'bg-slate-700/80'
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Crisp Word Plate */}
                <div
                  className={`px-3 py-1 rounded-lg border font-mono font-bold tracking-wider transition-colors ${
                    isBoss ? 'text-xl' : 'text-lg'
                  } ${
                    isError
                      ? 'bg-rose-950/95 border-rose-400 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.6)]'
                      : item.isLocked
                      ? 'bg-slate-950/95 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                      : isBoss
                      ? 'bg-slate-950/92 border-rose-400/85 shadow-[0_0_14px_rgba(244,63,94,0.35)]'
                      : 'bg-slate-950/85 border-sky-400/45 shadow-md'
                  }`}
                >
                  <span className="text-emerald-400">{typed}</span>
                  {nextChar && (
                    <span
                      className={
                        item.isLocked
                          ? 'text-amber-300 underline decoration-2 underline-offset-4'
                          : 'text-white'
                      }
                    >
                      {nextChar}
                    </span>
                  )}
                  <span className="text-slate-100">{rest}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TOP HUD BAR (Clean, Unboxed Metadata + Shield Bars + Gear Settings) */}
      <header className="absolute top-0 inset-x-0 z-50 flex items-center justify-between px-4 sm:px-6 py-3 pointer-events-none">
        {/* Left: Exit + Live Telemetry */}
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
                <span className="font-display-scifi text-lg font-bold text-sky-300 tabular-nums">
                  {hud.wave}
                </span>
              </div>
              <span className="text-slate-700">/</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-slate-400 text-xs uppercase tracking-wider">
                  {hud.bossActive ? 'Mục tiêu' : 'Boss sau'}
                </span>
                <span
                  className={`font-display-scifi text-sm font-bold tabular-nums ${
                    hud.bossActive ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {hud.bossActive ? 'CHIẾN HẠM' : `${hud.killsToBoss} tàu`}
                </span>
              </div>
              {hud.combo >= 6 && (
                <>
                  <span className="text-slate-700">/</span>
                  <span className="font-display-scifi text-sm font-bold text-emerald-400 tabular-nums">
                    Chuỗi ×{hud.combo}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Planetary Shield Integrity + Single Gear Settings Button */}
        <div className="flex items-center gap-3 pointer-events-auto relative">
          {(phase === 'playing' || phase === 'paused') && (
            <div ref={shieldHudRef} className="flex items-center gap-2.5 bg-slate-950/75 border border-slate-800/90 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Khiên
              </span>
              <div className="flex items-center gap-1" aria-label={`Khiên Trái Đất ${hud.shield} trên ${MAX_SHIELD}`}>
                {Array.from({ length: MAX_SHIELD }).map((_, idx) => {
                  const active = idx < hud.shield;
                  const barColor =
                    hud.shield <= 1
                      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                      : hud.shield === 2
                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                      : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]';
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
                  hud.shield <= 1
                    ? 'text-rose-400'
                    : hud.shield === 2
                    ? 'text-amber-300'
                    : 'text-sky-300'
                }`}
              >
                {hud.shield}/{MAX_SHIELD}
              </span>
              {shieldStatusLabel && (
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide ${
                    hud.shield <= 1 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  • {shieldStatusLabel}
                </span>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <TypingTutorialReplayButton
              onClick={handleOpenTutorial}
              title="Xem lại hướng dẫn Bảo Vệ Trái Đất"
            />
          )}

          {/* Single Consolidated Gear Settings / Pause Button */}
          <button
            type="button"
            onClick={() => {
              if (phase === 'playing') {
                setPhase('paused');
              } else if (phase === 'paused') {
                setPhase('playing');
              } else {
                setSettingsOpen((o) => !o);
              }
            }}
            title={phase === 'playing' ? 'Tạm dừng & Cài đặt (Esc)' : 'Cài đặt âm thanh'}
            aria-label={phase === 'playing' ? 'Tạm dừng và cài đặt' : 'Cài đặt'}
            className={`p-2 rounded-lg border transition-colors ${
              phase === 'paused' || settingsOpen
                ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/80 text-slate-200 hover:text-white'
            }`}
          >
            <GearIcon className="w-5 h-5" />
          </button>

          {/* Compact Sound Popover (Menu & Game Over) */}
          {settingsOpen && (phase === 'menu' || phase === 'gameover') && (
            <div className="absolute right-0 top-12 w-56 rounded-xl bg-slate-950/95 border border-slate-700/90 shadow-2xl p-3.5 z-50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-200">Âm thanh</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    !muted
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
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

      {/* Boss Alert & Shield Repair Transient Banners */}
      {phase === 'playing' && hud.bossBanner && (
        <div className="pointer-events-none absolute top-16 inset-x-0 z-40 flex justify-center px-4">
          <div className="px-5 py-2 rounded-lg bg-rose-950/90 border border-rose-400/80 shadow-[0_0_24px_rgba(244,63,94,0.45)]">
            <p className="font-display-scifi text-sm sm:text-base font-bold tracking-widest text-rose-200 uppercase">
              {hud.bossBanner}
            </p>
          </div>
        </div>
      )}

      {phase === 'playing' && hud.repairBanner && !hud.bossBanner && (
        <div className="pointer-events-none absolute top-16 inset-x-0 z-40 flex justify-center px-4">
          <div className="px-4 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.4)]">
            <p className="font-display-scifi text-xs sm:text-sm font-bold tracking-wider text-emerald-200 uppercase">
              Hạ Boss thành công • Phục hồi +1 Khiên Khí Quyển
            </p>
          </div>
        </div>
      )}

      {/* TITLE / DIFFICULTY OVERLAY (Live 2.5D Earth Animated Behind 50% Scrim) */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-slate-950/85 border border-sky-400/30 shadow-2xl p-6 sm:p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-400 mb-2">
              Phòng Thủ Quỹ Đạo 2.5D
            </p>
            <h1 className="font-display-scifi text-3xl sm:text-4xl font-bold text-white tracking-wide">
              Bảo Vệ Trái Đất
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Gõ chính xác từ khóa trên phi thuyền địch để khai hỏa và bảo vệ Khiên Khí Quyển.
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
                        ? 'bg-sky-500/20 border-sky-400 text-white shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                        : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <div className="text-sm font-bold leading-tight">{cfg.label}</div>
                    <div className="mt-1 text-[11px] font-mono text-slate-400 tabular-nums">
                      {(highScores[cfg.id] ?? 0) > 0
                        ? `${highScores[cfg.id].toLocaleString()}`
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
              className="mt-6 w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display-scifi text-lg font-bold tracking-wider uppercase shadow-[0_0_24px_rgba(56,189,248,0.4)] transition-colors"
            >
              Chiến Đấu
            </button>

            <p className="mt-4 text-xs text-slate-400">
              Gõ trực tiếp trên bàn phím • 5 mức Khiên Trái Đất • Nhấn <span className="font-mono text-slate-200">ESC</span> để tạm dừng
            </p>
          </div>
        </div>
      )}

      {/* ESC PAUSE MODAL */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-sky-400/35 shadow-2xl p-6 text-center">
            <h2 className="font-display-scifi text-2xl font-bold text-white tracking-wide">
              Tạm Dừng
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Độ khó: <span className="text-sky-300 font-semibold">{currentDiffCfg.label}</span> • Đợt{' '}
              <span className="font-mono text-slate-200 tabular-nums">{hud.wave}</span>
            </p>

            {/* Inline Audio Setting */}
            <div className="mt-5 flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-sm font-semibold text-slate-200">Âm thanh hiệu ứng</span>
              <button
                type="button"
                onClick={toggleMute}
                className={`px-3.5 py-1 rounded-md text-xs font-bold transition-colors ${
                  !muted
                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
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
                className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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
              Khiên Khí Quyển Đã Vỡ
            </p>
            <h2 className="mt-1 font-display-scifi text-3xl font-bold text-white">
              Kết Thúc Nhiệm Vụ
            </h2>

            {isNewRecord && (
              <p className="mt-2 font-display-scifi text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                ★ Kỷ Lục Mới ({currentDiffCfg.label}) ★
              </p>
            )}

            <div className="mt-5 py-4 px-4 rounded-xl bg-slate-900/90 border border-slate-800">
              <div className="text-xs uppercase tracking-wider text-slate-400">Tổng Điểm</div>
              <div className="mt-1 font-display-scifi text-4xl font-bold text-sky-300 tabular-nums">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                Kỷ lục {currentDiffCfg.label}: {(highScores[difficulty] ?? 0).toLocaleString()}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Đợt</div>
                <div className="font-display-scifi text-lg font-bold text-white tabular-nums">
                  {hud.wave}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Tàu đã hạ</div>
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
                className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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

      {/* Direct In-Game Spotlight Tutorial */}
      {phase === 'playing' && tutorialStep !== 'none' && tutorialSpot && (
        <TypingSpotlightTutorial
          viewportWidth={tutorialSpot.vw}
          viewportHeight={tutorialSpot.vh}
          preferredDock={tutorialStep === 'type_ship' ? 'bottom' : 'center-top'}
          spotlights={
            tutorialStep === 'type_ship'
              ? [{ kind: 'circle', x: tutorialSpot.x, y: tutorialSpot.y, r: 82, color: '#38bdf8' }]
              : [{ kind: 'rect', x: tutorialSpot.x, y: tutorialSpot.y, w: tutorialSpot.w, h: tutorialSpot.h, rx: 10, color: '#fbbf24' }]
          }
          keyIcon={tutorialStep === 'type_ship' ? 'letters' : 'shield'}
          keyHintText={tutorialStep === 'type_ship' ? (tutorialSpot.word?.[0] ?? 'A').toUpperCase() : undefined}
          title={
            tutorialStep === 'type_ship'
              ? 'Gõ từ trên tàu để bắn plasma'
              : 'Boss Chiến Hạm đã xuất hiện!'
          }
          subtitle={
            tutorialStep === 'type_ship'
              ? `Gõ "${tutorialSpot.word || 'từ mẫu'}" để tiêu diệt tàu địch trước khi chạm lá chắn Trái Đất.`
              : 'Boss có nhiều lớp giáp — gõ liên tiếp từng từ để hạ gục và hồi +1 Khiên!'
          }
          badgeLabel={tutorialStep === 'type_ship' ? 'Bước 1/1' : 'Khả dụng ngay'}
          stepIndex={1}
          totalSteps={1}
          accent={tutorialStep === 'type_ship' ? 'sky' : 'amber'}
          nextLabel="Đã hiểu"
          onNext={handleAdvanceTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TypingTutorialToast message={tutorialToast} accent="sky" />}
    </div>
    </GameCoach>
  );
};

export default SpaceShooterGame;
