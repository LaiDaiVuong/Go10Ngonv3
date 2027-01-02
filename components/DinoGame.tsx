import GameCoach, {type KeyFeedback} from './GameCoach';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GAME_WORDS } from '../constants';
import {
  MechEnemy,
  MechEnemyKind,
  MechPlasmaShot,
  MechSpark,
  MechShockwave,
  MechFloatingText,
  DustMote,
  createDustMotes,
  getMechMetrics,
  getCannonTipPosition,
  renderMechScene,
} from '../utils/mechCanvasRenderer';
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

interface DinoGameProps {
  onExit: () => void;
}

type DifficultyKey = 'super_easy' | 'easy' | 'normal' | 'hard' | 'super_hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

interface DifficultyConfig {
  id: DifficultyKey;
  label: string;
  subtitle: string;
  armor: number;
  baseSpeed: number; // normalized X per second
  spawnInterval: number; // seconds
  maxEnemies: number;
  walkerHp: number;
  walkerThreshold: number;
  accentColor: string;
  scoreMultiplier: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  super_easy: {
    id: 'super_easy',
    label: 'Siêu Dễ',
    subtitle: 'Tốc độ chậm • 5 Giáp',
    armor: 5,
    baseSpeed: 0.085,
    spawnInterval: 2.6,
    maxEnemies: 4,
    walkerHp: 2,
    walkerThreshold: 10,
    accentColor: '#14b8a6',
    scoreMultiplier: 1,
  },
  easy: {
    id: 'easy',
    label: 'Dễ',
    subtitle: 'Nhịp vừa phải • 4 Giáp',
    armor: 4,
    baseSpeed: 0.115,
    spawnInterval: 2.05,
    maxEnemies: 5,
    walkerHp: 3,
    walkerThreshold: 11,
    accentColor: '#10b981',
    scoreMultiplier: 1.2,
  },
  normal: {
    id: 'normal',
    label: 'Thường',
    subtitle: 'Cân bằng tiêu chuẩn • 4 Giáp',
    armor: 4,
    baseSpeed: 0.148,
    spawnInterval: 1.65,
    maxEnemies: 6,
    walkerHp: 3,
    walkerThreshold: 12,
    accentColor: '#06b6d4',
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    subtitle: 'Áp lực cao • 3 Giáp',
    armor: 3,
    baseSpeed: 0.185,
    spawnInterval: 1.32,
    maxEnemies: 7,
    walkerHp: 4,
    walkerThreshold: 14,
    accentColor: '#f97316',
    scoreMultiplier: 2,
  },
  super_hard: {
    id: 'super_hard',
    label: 'Siêu Khó',
    subtitle: 'Cường độ tối đa • 2 Giáp',
    armor: 2,
    baseSpeed: 0.225,
    spawnInterval: 1.05,
    maxEnemies: 8,
    walkerHp: 4,
    walkerThreshold: 15,
    accentColor: '#f43f5e',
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

const STORAGE_SCORES_KEY = 'mech_game_highscores_v2';
const STORAGE_MUTED_KEY = 'mech_game_muted';

const CLEAN_WORDS: string[] = Array.from(
  new Set(
    GAME_WORDS.map((w) => w.trim().toLowerCase()).filter(
      (w) => w.length >= 2 && /^[a-z]+$/.test(w)
    )
  )
);

interface EnemyLabelSnapshot {
  id: number;
  kind: MechEnemyKind;
  word: string;
  typedIndex: number;
  currentHp: number;
  maxHp: number;
  isLocked: boolean;
}

interface HudSnapshot {
  score: number;
  armor: number;
  maxArmor: number;
  kills: number;
  walkersDestroyed: number;
  combo: number;
  bestCombo: number;
  walkerActive: boolean;
  banner: string | null;
}

interface MechSimulation {
  width: number;
  height: number;
  elapsed: number;
  scrollDist: number;
  walkPhase: number;
  spawnTimer: number;
  nextId: number;
  score: number;
  armor: number;
  maxArmor: number;
  kills: number;
  killsSinceWalker: number;
  walkersDestroyed: number;
  walkerActive: boolean;
  combo: number;
  bestCombo: number;
  lockedEnemyId: number | null;
  cannonAngle: number;
  targetCannonAngle: number;
  cannonRecoil: number;
  muzzleFlash: number;
  shieldHitFlash: number;
  armorRepairFlash: number;
  screenShake: number;
  enemies: MechEnemy[];
  shots: MechPlasmaShot[];
  sparks: MechSpark[];
  shockwaves: MechShockwave[];
  floatingTexts: MechFloatingText[];
  dustMotes: DustMote[];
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

function pickUniqueWord(usedFirstLetters: Set<string>): string {
  const candidates = CLEAN_WORDS.filter((w) => !usedFirstLetters.has(w[0]));
  const pool = candidates.length > 0 ? candidates : CLEAN_WORDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickWordQueue(count: number, usedFirstLetters: Set<string>): string[] {
  const queue: string[] = [];
  const used = new Set<string>();
  const firstCandidates = CLEAN_WORDS.filter((w) => !usedFirstLetters.has(w[0]));
  const firstPool = firstCandidates.length > 0 ? firstCandidates : CLEAN_WORDS;
  const first = firstPool[Math.floor(Math.random() * firstPool.length)];
  queue.push(first);
  used.add(first);

  while (queue.length < count) {
    const next = CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)];
    if (!used.has(next) || used.size >= CLEAN_WORDS.length) {
      queue.push(next);
      used.add(next);
    }
  }
  return queue;
}

function createInitialSim(width = 1024, height = 640): MechSimulation {
  return {
    width,
    height,
    elapsed: 0,
    scrollDist: 0,
    walkPhase: 0,
    spawnTimer: 0.45,
    nextId: 1,
    score: 0,
    armor: DIFFICULTIES.normal.armor,
    maxArmor: DIFFICULTIES.normal.armor,
    kills: 0,
    killsSinceWalker: 0,
    walkersDestroyed: 0,
    walkerActive: false,
    combo: 0,
    bestCombo: 0,
    lockedEnemyId: null,
    cannonAngle: 0,
    targetCannonAngle: 0,
    cannonRecoil: 0,
    muzzleFlash: 0,
    shieldHitFlash: 0,
    armorRepairFlash: 0,
    screenShake: 0,
    enemies: [],
    shots: [],
    sparks: [],
    shockwaves: [],
    floatingTexts: [],
    dustMotes: createDustMotes(48),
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

const DinoGame: React.FC<DinoGameProps> = ({ onExit }) => {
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
  const [labels, setLabels] = useState<EnemyLabelSnapshot[]>([]);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    armor: DIFFICULTIES.normal.armor,
    maxArmor: DIFFICULTIES.normal.armor,
    kills: 0,
    walkersDestroyed: 0,
    combo: 0,
    bestCombo: 0,
    walkerActive: false,
    banner: null,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const armorHudRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<MechSimulation>(createInitialSim());
  const labelRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const phaseRef = useRef<GamePhase>(phase);
  const difficultyRef = useRef<DifficultyKey>(difficulty);
  const highScoresRef = useRef<Record<DifficultyKey, number>>(highScores);
  const bannerTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const tutStepRef = useRef<'none' | 'type_drone' | 'armor_walker'>('none');
  const lastTutSigRef = useRef('');
  const tutToastTimerRef = useRef<number | null>(null);
  const [tutorialStep, setTutorialStep] = useState<'none' | 'type_drone' | 'armor_walker'>('none');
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

  const syncLabels = useCallback(() => {
    const sim = simRef.current;
    setLabels(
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

  const syncHud = useCallback((overrides?: Partial<HudSnapshot>) => {
    const sim = simRef.current;
    setHud((prev) => ({
      ...prev,
      score: sim.score,
      armor: sim.armor,
      maxArmor: sim.maxArmor,
      kills: sim.kills,
      walkersDestroyed: sim.walkersDestroyed,
      combo: sim.combo,
      bestCombo: sim.bestCombo,
      walkerActive: sim.walkerActive,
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

  const spawnExplosion = useCallback(
    (
      x: number,
      y: number,
      kind: 'hit' | 'mine' | 'drone' | 'scrap' | 'walker' | 'shield'
    ) => {
      const sim = simRef.current;
      const count =
        kind === 'walker'
          ? 64
          : kind === 'hit'
          ? 8
          : kind === 'shield'
          ? 24
          : 28;

      const palette =
        kind === 'walker'
          ? ['#ffffff', '#fde047', '#fb923c', '#f43f5e', '#c084fc']
          : kind === 'drone'
          ? ['#ffffff', '#38bdf8', '#7dd3fc', '#fbbf24']
          : kind === 'scrap'
          ? ['#ffffff', '#bef264', '#84cc16', '#fde047']
          : kind === 'shield'
          ? ['#ffffff', '#f87171', '#fbbf24', '#38bdf8']
          : kind === 'hit'
          ? ['#ffffff', '#38bdf8', '#fbbf24']
          : ['#ffffff', '#f87171', '#fb923c', '#fde047'];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed =
          kind === 'walker'
            ? 100 + Math.random() * 290
            : kind === 'hit'
            ? 50 + Math.random() * 120
            : 75 + Math.random() * 210;
        sim.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === 'hit' ? 20 : 85),
          size:
            kind === 'walker'
              ? 2.2 + Math.random() * 4.8
              : kind === 'hit'
              ? 1.5 + Math.random() * 2.2
              : 1.8 + Math.random() * 3.4,
          life: 0,
          maxLife:
            kind === 'walker'
              ? 0.65 + Math.random() * 0.65
              : kind === 'hit'
              ? 0.18 + Math.random() * 0.14
              : 0.4 + Math.random() * 0.4,
          color: palette[Math.floor(Math.random() * palette.length)],
          bounces: kind !== 'hit',
        });
      }

      if (kind !== 'hit') {
        sim.shockwaves.push({
          x,
          y,
          radius: 10,
          maxRadius: kind === 'walker' ? 165 : kind === 'shield' ? 95 : 74,
          life: 0,
          maxLife: kind === 'walker' ? 0.62 : 0.36,
          color:
            kind === 'walker'
              ? '#fbbf24'
              : kind === 'drone'
              ? '#38bdf8'
              : kind === 'scrap'
              ? '#a3e635'
              : '#f87171',
          lineWidth: kind === 'walker' ? 5 : 3,
        });

        if (kind === 'walker') {
          sim.shockwaves.push({
            x,
            y,
            radius: 16,
            maxRadius: 230,
            life: 0,
            maxLife: 0.8,
            color: '#f43f5e',
            lineWidth: 3.5,
          });
        }
      }
    },
    []
  );

  const spawnEnemy = useCallback(
    (forceWalker = false) => {
      const sim = simRef.current;
      const cfg = DIFFICULTIES[difficultyRef.current];
      const usedFirstLetters = new Set<string>(sim.enemies.map((e) => e.word[0]));
      const { groundY } = getMechMetrics(sim.width, sim.height);
      const groundNorm = groundY / Math.max(1, sim.height);

      if (forceWalker) {
        const hp = cfg.walkerHp;
        const wordQueue = pickWordQueue(hp, usedFirstLetters);
        const walkerY = groundNorm - 26 / Math.max(1, sim.height);
        const walker: MechEnemy = {
          id: sim.nextId++,
          kind: 'walker',
          word: wordQueue[0],
          wordQueue: wordQueue.slice(1),
          maxHp: hp,
          currentHp: hp,
          typedIndex: 0,
          x: 1.07,
          y: walkerY,
          baseY: walkerY,
          speed: cfg.baseSpeed * 0.56,
          hoverPhase: Math.random() * Math.PI * 2,
          rollAngle: 0,
          hitFlash: 0,
          errorPulse: 0,
        };
        sim.enemies.push(walker);
        sim.walkerActive = true;
        hyperWarpAudio.playBossAlert();
        showBanner('CẢNH BÁO: ROBOT NHỆN HẠNG NẶNG XUẤT HIỆN', 2800);
        if (!hasSeenTypingFeature('mech', 'boss') && tutStepRef.current === 'none') {
          tutStepRef.current = 'armor_walker';
          lastTutSigRef.current = '';
          setTutorialStep('armor_walker');
        }
        syncLabels();
        syncHud();
        return;
      }

      if (sim.enemies.length >= cfg.maxEnemies) return;

      const r = Math.random();
      const kind: MechEnemyKind = r < 0.4 ? 'mine' : r < 0.8 ? 'drone' : 'scrap';
      const word = pickUniqueWord(usedFirstLetters);

      const baseY =
        kind === 'drone'
          ? 0.3 + Math.random() * 0.16
          : kind === 'mine'
          ? groundNorm - 22 / Math.max(1, sim.height)
          : groundNorm - 24 / Math.max(1, sim.height);

      const speedMult = kind === 'drone' ? 1.08 : kind === 'scrap' ? 0.92 : 1.0;

      const enemy: MechEnemy = {
        id: sim.nextId++,
        kind,
        word,
        wordQueue: [],
        maxHp: 1,
        currentHp: 1,
        typedIndex: 0,
        x: 1.06,
        y: baseY,
        baseY,
        speed: cfg.baseSpeed * speedMult * (0.92 + Math.random() * 0.16),
        hoverPhase: Math.random() * Math.PI * 2,
        rollAngle: 0,
        hitFlash: 0,
        errorPulse: 0,
      };

      sim.enemies.push(enemy);
      syncLabels();
    },
    [showBanner, syncHud, syncLabels]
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
      const prevDust = simRef.current.dustMotes;

      const fresh = createInitialSim(prevW, prevH);
      fresh.dustMotes = prevDust;
      fresh.armor = cfg.armor;
      fresh.maxArmor = cfg.armor;
      fresh.spawnTimer = 0.4;
      simRef.current = fresh;

      setIsNewRecord(false);
      setSettingsOpen(false);
      setLabels([]);
      lastTutSigRef.current = '';
      if (initTypingTutorialForRun('mech', activeDiff, ['boss'])) {
        tutStepRef.current = 'type_drone';
        setTutorialStep('type_drone');
        setTutorialSpot(null);
        fresh.spawnTimer = 0.05;
      } else {
        tutStepRef.current = 'none';
        setTutorialStep('none');
        setTutorialSpot(null);
      }
      setPhase('playing');
      syncHud({ banner: null });
    },
    [syncHud]
  );

  const handleSkipTutorial = useCallback(() => {
    if (tutStepRef.current === 'armor_walker') {
      markTypingFeatureSeen('mech', 'boss');
    } else {
      markTypingTutorialSeen('mech');
    }
    tutStepRef.current = 'none';
    lastTutSigRef.current = '';
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleAdvanceTutorial = useCallback(() => {
    if (tutStepRef.current === 'armor_walker') {
      markTypingFeatureSeen('mech', 'boss');
      tutStepRef.current = 'none';
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
      showTutorialToast('Hạ Robot Nhện để hồi +1 Giáp!');
    } else if (tutStepRef.current === 'type_drone') {
      markTypingTutorialSeen('mech');
      tutStepRef.current = 'none';
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
    }
  }, [showTutorialToast]);

  const handleOpenTutorial = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    if (simRef.current.walkerActive) {
      tutStepRef.current = 'armor_walker';
      lastTutSigRef.current = '';
      setTutorialStep('armor_walker');
      return;
    }
    if (simRef.current.enemies.length === 0) {
      spawnEnemy(false);
    }
    tutStepRef.current = 'type_drone';
    lastTutSigRef.current = '';
    setTutorialStep('type_drone');
    setTutorialSpot(null);
  }, [spawnEnemy]);

  const returnToMenu = useCallback(() => {
    const sim = simRef.current;
    sim.enemies = [];
    sim.shots = [];
    sim.sparks = [];
    sim.shockwaves = [];
    sim.floatingTexts = [];
    sim.lockedEnemyId = null;
    sim.walkerActive = false;
    sim.shieldHitFlash = 0;
    sim.armorRepairFlash = 0;
    sim.screenShake = 0;
    sim.targetCannonAngle = 0;

    setLabels([]);
    setSettingsOpen(false);
    setPhase('menu');
    syncHud({ banner: null });
  }, [syncHud]);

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
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      const cfg = DIFFICULTIES[difficultyRef.current];
      const canvas = canvasRef.current;
      const ctx = canvas ? canvas.getContext('2d') : null;

      if (currentPhase !== 'paused') {
        sim.elapsed += dt;

        // World scroll speed & Mech stride animation
        const worldSpeedPx =
          currentPhase === 'playing'
            ? cfg.baseSpeed * sim.width
            : currentPhase === 'menu'
            ? 85
            : 25;
        sim.scrollDist += worldSpeedPx * dt;
        sim.walkPhase += (worldSpeedPx / 42) * dt * 2.2;

        // Drift atmospheric dust motes
        for (let i = 0; i < sim.dustMotes.length; i++) {
          const m = sim.dustMotes[i];
          m.x -= m.speed * (currentPhase === 'playing' ? 1.4 : 0.7) * dt;
          if (m.x < -0.02) {
            m.x = 1.02;
            m.y = 0.08 + Math.random() * 0.68;
          }
        }

        // Decay weapon recoil, muzzle flash, shield glow, and screen shake
        sim.cannonRecoil = Math.max(0, sim.cannonRecoil - dt * 7);
        sim.muzzleFlash = Math.max(0, sim.muzzleFlash - dt * 11);
        sim.shieldHitFlash = Math.max(0, sim.shieldHitFlash - dt * 2.5);
        sim.armorRepairFlash = Math.max(0, sim.armorRepairFlash - dt * 1.8);
        sim.screenShake = Math.max(0, sim.screenShake - dt * 26);

        // Auto-aim Mech cannon toward locked target (or nearest enemy)
        const { groundY, mechX, cannonPivotX, cannonPivotY } = getMechMetrics(
          sim.width,
          sim.height
        );
        if (currentPhase === 'playing') {
          let aimTarget =
            sim.lockedEnemyId !== null
              ? sim.enemies.find((e) => e.id === sim.lockedEnemyId)
              : undefined;
          if (!aimTarget && sim.enemies.length > 0) {
            aimTarget = sim.enemies.reduce((best, cur) =>
              cur.x < best.x ? cur : best
            );
          }
          if (aimTarget) {
            const dx = aimTarget.x * sim.width - cannonPivotX;
            const dy = aimTarget.y * sim.height - cannonPivotY;
            const rawAngle = Math.atan2(dy, Math.max(40, dx));
            sim.targetCannonAngle = Math.max(-0.78, Math.min(0.42, rawAngle));
          } else {
            sim.targetCannonAngle = 0;
          }
        } else {
          sim.targetCannonAngle = Math.sin(sim.elapsed * 0.8) * 0.06;
        }
        sim.cannonAngle +=
          (sim.targetCannonAngle - sim.cannonAngle) * Math.min(1, dt * 15);

        // Update Plasma Shots
        for (let i = sim.shots.length - 1; i >= 0; i--) {
          const s = sim.shots[i];
          s.progress += s.speed * dt;
          if (s.progress >= 1.2) sim.shots.splice(i, 1);
        }

        // Update Shockwaves
        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const sw = sim.shockwaves[i];
          sw.life += dt;
          const t = Math.min(1, sw.life / sw.maxLife);
          sw.radius = sw.maxRadius * (1 - Math.pow(1 - t, 3));
          if (sw.life >= sw.maxLife) sim.shockwaves.splice(i, 1);
        }

        // Update Ground-Bouncing Sparks
        for (let i = sim.sparks.length - 1; i >= 0; i--) {
          const sp = sim.sparks[i];
          sp.life += dt;
          sp.vy += 420 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.bounces && sp.y >= groundY) {
            sp.y = groundY;
            sp.vy = -Math.abs(sp.vy) * 0.48;
            sp.vx *= 0.78;
          }
          if (sp.life >= sp.maxLife) sim.sparks.splice(i, 1);
        }

        // Update Floating Score Popups
        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.life += dt;
          if (ft.life >= ft.maxLife) sim.floatingTexts.splice(i, 1);
        }

        // Active Gameplay Step
        if (currentPhase === 'playing') {
          const tutPaused = tutStepRef.current !== 'none';
          if (!tutPaused || sim.enemies.length === 0) {
            sim.spawnTimer -= dt;
            if (sim.spawnTimer <= 0) {
              if (!sim.walkerActive && sim.killsSinceWalker >= cfg.walkerThreshold) {
                spawnEnemy(true);
                sim.spawnTimer = 2.4;
              } else {
                const cap = sim.walkerActive
                  ? Math.max(2, Math.floor(cfg.maxEnemies * 0.55))
                  : cfg.maxEnemies;
                if (sim.enemies.length < cap) {
                  spawnEnemy(false);
                }
                sim.spawnTimer = cfg.spawnInterval * (sim.walkerActive ? 1.55 : 1);
              }
            }
          }

          let labelsChanged = false;
          let armorHit = false;
          const collisionX = mechX + 44;

          for (let i = sim.enemies.length - 1; i >= 0; i--) {
            const e = sim.enemies[i];
            e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);
            e.errorPulse = Math.max(0, e.errorPulse - dt * 5);

            if (tutPaused) {
              if (e.x > 0.64) e.x -= Math.max(0.16, e.speed * 1.3) * dt;
            } else {
              e.x -= e.speed * dt;
            }
            if (e.kind === 'mine') {
              e.rollAngle -= e.speed * 18 * dt;
            } else if (e.kind === 'drone') {
              const hoverY = e.baseY + Math.sin(sim.elapsed * 3.4 + e.hoverPhase) * 0.022;
              if (e.x < 0.44) {
                const mechAimY = (groundY - 72) / Math.max(1, sim.height);
                const diveT = Math.max(0, Math.min(1, (0.44 - e.x) / 0.3));
                e.y = hoverY + (mechAimY - hoverY) * diveT;
              } else {
                e.y = hoverY;
              }
            }

            const ex = e.x * sim.width;
            const ey = e.y * sim.height;
            const hitMargin = e.kind === 'walker' ? 28 : 14;

            if (!tutPaused && ex - hitMargin <= collisionX) {
              armorHit = true;
              sim.armor = Math.max(0, sim.armor - 1);
              sim.combo = 0;
              sim.shieldHitFlash = 1.0;
              sim.screenShake = e.kind === 'walker' ? 13 : 9;
              spawnExplosion(collisionX + 12, ey, 'shield');
              hyperWarpAudio.playShieldHit();

              if (e.kind === 'walker' && sim.armor > 0) {
                // Kinetic barrier pushes the Heavy Walker back down the highway
                e.x = 0.72;
                sim.shockwaves.push({
                  x: collisionX + 10,
                  y: ey,
                  radius: 14,
                  maxRadius: 130,
                  life: 0,
                  maxLife: 0.45,
                  color: '#f87171',
                  lineWidth: 4,
                });
              } else {
                if (sim.lockedEnemyId === e.id) sim.lockedEnemyId = null;
                if (e.kind === 'walker') sim.walkerActive = false;
                sim.enemies.splice(i, 1);
                labelsChanged = true;
              }

              if (sim.armor <= 0) {
                triggerGameOver();
                break;
              }
            }
          }

          if (labelsChanged && phaseRef.current === 'playing') {
            syncLabels();
          }
          if (armorHit && phaseRef.current === 'playing') {
            syncHud();
          }
        }
      }

      // Render 2.5D Mech Highway Canvas
      if (ctx) {
        renderMechScene(ctx, {
          width: sim.width,
          height: sim.height,
          elapsed: sim.elapsed,
          scrollDist: sim.scrollDist,
          walkPhase: sim.walkPhase,
          accentColor: cfg.accentColor,
          armor: sim.armor,
          maxArmor: sim.maxArmor,
          shieldHitFlash: sim.shieldHitFlash,
          armorRepairFlash: sim.armorRepairFlash,
          screenShake: sim.screenShake,
          cannonAngle: sim.cannonAngle,
          cannonRecoil: sim.cannonRecoil,
          muzzleFlash: sim.muzzleFlash,
          lockedEnemyId: sim.lockedEnemyId,
          enemies: sim.enemies,
          shots: sim.shots,
          sparks: sim.sparks,
          shockwaves: sim.shockwaves,
          floatingTexts: sim.floatingTexts,
          dustMotes: sim.dustMotes,
        });
      }

      // Sync Topmost DOM Word Labels at 60 FPS
      if (sim.enemies.length > 0) {
        const w = sim.width;
        const h = sim.height;
        for (let i = 0; i < sim.enemies.length; i++) {
          const e = sim.enemies[i];
          const el = labelRefs.current.get(e.id);
          if (!el) continue;

          const ex = e.x * w;
          const ey = e.y * h;
          const lift = e.kind === 'walker' ? 50 : e.kind === 'drone' ? 36 : 42;
          const clampedX = Math.max(64, Math.min(w - 64, ex));
          const clampedY = Math.max(82, ey - lift);

          el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
          el.style.opacity = e.x > 1.03 ? '0' : '1';
        }
      }

      // Emit real-time spotlight coords for opening tutorial
      if (currentPhase === 'playing' && tutStepRef.current !== 'none' && sim.width > 0 && sim.height > 0) {
        if (tutStepRef.current === 'type_drone') {
          const target = sim.enemies[0];
          if (target) {
            const px = Math.round(Math.max(88, Math.min(sim.width - 88, target.x * sim.width)));
            const py = Math.round(Math.max(110, Math.min(sim.height - 110, target.y * sim.height - 20)));
            const sig = `drone:${px}:${py}:${sim.width}:${sim.height}:${target.word}`;
            if (sig !== lastTutSigRef.current) {
              lastTutSigRef.current = sig;
              setTutorialSpot({ x: px, y: py, w: 150, h: 110, vw: sim.width, vh: sim.height, word: target.word });
            }
          }
        } else if (tutStepRef.current === 'armor_walker' && armorHudRef.current && containerRef.current) {
          const cRect = containerRef.current.getBoundingClientRect();
          const aRect = armorHudRef.current.getBoundingClientRect();
          const x = Math.round(aRect.left - cRect.left - 8);
          const y = Math.round(aRect.top - cRect.top - 8);
          const w = Math.round(aRect.width + 16);
          const h = Math.round(aRect.height + 16);
          const sig = `armor:${x}:${y}:${w}:${h}:${sim.width}:${sim.height}`;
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
  }, [spawnEnemy, spawnExplosion, syncHud, syncLabels, triggerGameOver]);

  // Direct Global Typing + Backspace + ESC Pause Controls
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
        if (sim.lockedEnemyId !== null) {
          const locked = sim.enemies.find((e) => e.id === sim.lockedEnemyId);
          if (locked && locked.typedIndex > 0) {
            locked.typedIndex -= 1;
            if (locked.typedIndex === 0) sim.lockedEnemyId = null;
            syncLabels();
          } else {
            sim.lockedEnemyId = null;
            syncLabels();
          }
        }
        return;
      }

      const key = ev.key.toLowerCase();
      if (key.length !== 1 || !/^[a-z]$/.test(key)) return;
      ev.preventDefault();

      hyperWarpAudio.unlock();
      if (sim.enemies.length === 0) return;

      let target: MechEnemy | undefined;
      if (sim.lockedEnemyId !== null) {
        target = sim.enemies.find((e) => e.id === sim.lockedEnemyId);
        if (!target) sim.lockedEnemyId = null;
      }

      let newlyLocked = false;
      if (!target) {
        const matches = sim.enemies.filter(
          (e) => e.word[e.typedIndex] === key && e.x < 1.01
        );
        if (matches.length === 0) {
          sim.combo = 0;
          coachFeedback.current?.(key,false);
          hyperWarpAudio.playError();
          syncHud();
          return;
        }
        // Prioritize closest threat on the left
        matches.sort((a, b) => a.x - b.x);
        target = matches[0];
        sim.lockedEnemyId = target.id;
        newlyLocked = true;
      }

      const expected = target.word[target.typedIndex];
      if (key !== expected) {
        sim.combo = 0;
        target.errorPulse = 1;
        coachFeedback.current?.(key,false);
        hyperWarpAudio.playError();
        setErrorShakeId(target.id);
        if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
        errorTimerRef.current = window.setTimeout(() => setErrorShakeId(null), 190);
        syncHud();
        return;
      }

      // Aim cannon immediately & fire Plasma Shot!
      const { cannonPivotX, cannonPivotY } = getMechMetrics(sim.width, sim.height);
      const tx = target.x * sim.width;
      const ty = target.y * sim.height;
      const aimAngle = Math.max(
        -0.78,
        Math.min(0.42, Math.atan2(ty - cannonPivotY, Math.max(40, tx - cannonPivotX)))
      );
      sim.targetCannonAngle = aimAngle;
      sim.cannonAngle += (aimAngle - sim.cannonAngle) * 0.72;

      const tip = getCannonTipPosition(sim.width, sim.height, sim.cannonAngle, 0);
      coachFeedback.current?.(key,true);
      target.typedIndex += 1;
      target.hitFlash = 1;
      sim.cannonRecoil = 1;
      sim.muzzleFlash = 1;
      sim.combo += 1;
      if (sim.combo > sim.bestCombo) sim.bestCombo = sim.combo;

      const isWordComplete = target.typedIndex >= target.word.length;

      sim.shots.push({
        id: sim.nextId++,
        startX: tip.x,
        startY: tip.y,
        targetX: tx,
        targetY: ty,
        progress: 0,
        speed: isWordComplete ? 8.5 : 10,
        color: target.kind === 'walker' ? '#fbbf24' : '#38bdf8',
        isFinisher: isWordComplete,
      });

      spawnExplosion(tx, ty, 'hit');
      if (newlyLocked) hyperWarpAudio.playLockOn();
      hyperWarpAudio.playLaser(sim.combo);

      if (isWordComplete) {
        const cfg = DIFFICULTIES[difficultyRef.current];

        if (target.kind === 'walker' && target.wordQueue.length > 0) {
          target.currentHp = Math.max(1, target.currentHp - 1);
          target.word = target.wordQueue.shift()!;
          target.typedIndex = 0;
          const pts = Math.round(45 * cfg.scoreMultiplier);
          sim.score += pts;
          sim.screenShake = 5.5;
          spawnExplosion(tx, ty, 'mine');
          hyperWarpAudio.playArmorBreak();
          sim.floatingTexts.push({
            x: tx,
            y: ty - 28,
            text: `+${pts}`,
            color: '#fbbf24',
            life: 0,
            maxLife: 0.85,
          });
        } else {
          const idx = sim.enemies.findIndex((e) => e.id === target!.id);
          if (idx !== -1) sim.enemies.splice(idx, 1);
          sim.lockedEnemyId = null;

          if (target.kind === 'walker') {
            sim.walkerActive = false;
            sim.walkersDestroyed += 1;
            sim.killsSinceWalker = 0;
            const pts = Math.round(180 * cfg.scoreMultiplier);
            sim.score += pts;
            sim.screenShake = 13;
            spawnExplosion(tx, ty, 'walker');
            hyperWarpAudio.playExplosion('boss');
            hyperWarpAudio.playWaveClear();

            let repaired = false;
            if (sim.armor < sim.maxArmor) {
              sim.armor += 1;
              sim.armorRepairFlash = 1.0;
              repaired = true;
            }
            sim.floatingTexts.push({
              x: tx,
              y: ty - 34,
              text: `+${pts}`,
              subtext: repaired ? 'Hồi +1 Giáp Mech' : 'Hạ Robot Nhện!',
              color: '#fde047',
              life: 0,
              maxLife: 1.15,
            });
          } else {
            sim.kills += 1;
            if (!sim.walkerActive) sim.killsSinceWalker += 1;
            const basePts = target.kind === 'drone' ? 25 : 20;
            const comboBonus = Math.min(20, Math.floor(sim.combo / 4) * 4);
            const pts = Math.round((basePts + comboBonus) * cfg.scoreMultiplier);
            sim.score += pts;
            spawnExplosion(tx, ty, target.kind);
            hyperWarpAudio.playExplosion(target.kind === 'drone' ? 'medium' : 'small');
            sim.floatingTexts.push({
              x: tx,
              y: ty - 22,
              text: `+${pts}`,
              color: target.kind === 'scrap' ? '#bef264' : '#bae6fd',
              life: 0,
              maxLife: 0.82,
            });
          }
          if (tutStepRef.current === 'type_drone') {
            markTypingTutorialSeen('mech');
            tutStepRef.current = 'none';
            lastTutSigRef.current = '';
            setTutorialStep('none');
            setTutorialSpot(null);
          }
        }
      }

      syncLabels();
      syncHud();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spawnExplosion, syncHud, syncLabels]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      if (tutToastTimerRef.current) window.clearTimeout(tutToastTimerRef.current);
    };
  }, []);

  const currentDiffCfg = DIFFICULTIES[difficulty];
  const armorStatusLabel =
    hud.armor <= 1 ? 'Nguy kịch' : hud.armor === 2 && hud.maxArmor > 2 ? 'Cảnh báo' : null;

  return (
    <GameCoach phase={phase} difficulty={difficulty} feedback={coachFeedback}
      readTarget={()=>{
        const sim = simRef.current;
        return sim.enemies.find(e => e.id === sim.lockedEnemyId)
          ?? sim.enemies.find(e => tutorialStep === 'type_drone' && e.word === tutorialSpot?.word)
          ?? sim.enemies.filter(e => e.x < 1.01).sort((a,b) => a.x - b.x)[0];
      }}>
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#050914] text-slate-100 select-none font-hud"
    >
      {/* 60 FPS HiDPI 2.5D Mech Highway Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOPMOST LAYER: Crisp DOM Enemy Word Labels */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {labels.map((item) => {
            const typed = item.word.slice(0, item.typedIndex);
            const nextChar = item.word[item.typedIndex] ?? '';
            const rest = item.word.slice(item.typedIndex + 1);
            const isError = errorShakeId === item.id;
            const isWalker = item.kind === 'walker';

            return (
              <div
                key={item.id}
                ref={(node) => {
                  if (node) labelRefs.current.set(item.id, node);
                  else labelRefs.current.delete(item.id);
                }}
                className={`absolute top-0 left-0 will-change-transform flex flex-col items-center ${
                  item.isLocked ? 'z-50' : isWalker ? 'z-45' : 'z-40'
                }`}
              >
                {isWalker && (
                  <div className="mb-1 flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/92 border border-rose-500/60">
                    <span className="text-[10px] font-bold tracking-wider text-rose-300 uppercase mr-1">
                      ROBOT HẠNG NẶNG
                    </span>
                    {Array.from({ length: item.maxHp }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-3.5 rounded-[2px] ${
                          idx < item.currentHp
                            ? 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.85)]'
                            : 'bg-slate-700/80'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div
                  className={`px-3 py-1 rounded-lg border font-mono font-bold tracking-wider transition-colors ${
                    isWalker ? 'text-xl' : 'text-lg'
                  } ${
                    isError
                      ? 'bg-rose-950/95 border-rose-400 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.6)]'
                      : item.isLocked
                      ? 'bg-slate-950/95 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                      : isWalker
                      ? 'bg-slate-950/92 border-rose-400/80 shadow-[0_0_14px_rgba(244,63,94,0.35)]'
                      : 'bg-slate-950/85 border-cyan-400/45 shadow-md'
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

      {/* TOP HUD BAR (Unboxed Tabular Telemetry + Armor Bars + Gear Settings) */}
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
                <span className="text-slate-400 text-xs uppercase tracking-wider">Đã hạ</span>
                <span className="font-display-scifi text-lg font-bold text-cyan-300 tabular-nums">
                  {hud.kills + hud.walkersDestroyed}
                </span>
              </div>
              {hud.combo >= 5 && (
                <>
                  <span className="text-slate-700">/</span>
                  <span className="font-display-scifi text-sm font-bold text-amber-300 tabular-nums">
                    Chuỗi ×{hud.combo}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Mech Armor Integrity + Single Gear Settings Button */}
        <div className="flex items-center gap-3 pointer-events-auto relative">
          {(phase === 'playing' || phase === 'paused') && (
            <div ref={armorHudRef} className="flex items-center gap-2.5 bg-slate-950/75 border border-slate-800/90 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Giáp
              </span>
              <div
                className="flex items-center gap-1"
                aria-label={`Giáp Mech ${hud.armor} trên ${hud.maxArmor}`}
              >
                {Array.from({ length: hud.maxArmor }).map((_, idx) => {
                  const active = idx < hud.armor;
                  const barColor =
                    hud.armor <= 1
                      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                      : hud.armor === 2 && hud.maxArmor > 2
                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                      : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.75)]';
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
                  hud.armor <= 1
                    ? 'text-rose-400'
                    : hud.armor === 2 && hud.maxArmor > 2
                    ? 'text-amber-300'
                    : 'text-cyan-300'
                }`}
              >
                {hud.armor}/{hud.maxArmor}
              </span>
              {armorStatusLabel && (
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide ${
                    hud.armor <= 1 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  • {armorStatusLabel}
                </span>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <TypingTutorialReplayButton
              onClick={handleOpenTutorial}
              title="Xem lại hướng dẫn Chiến Binh Mech"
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
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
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
                      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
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

      {/* Heavy Walker Alert Banner */}
      {phase === 'playing' && hud.banner && (
        <div className="pointer-events-none absolute top-16 inset-x-0 z-40 flex justify-center px-4">
          <div className="px-5 py-2 rounded-lg bg-rose-950/90 border border-rose-400/80 shadow-[0_0_24px_rgba(244,63,94,0.45)]">
            <p className="font-display-scifi text-sm sm:text-base font-bold tracking-widest text-rose-200 uppercase">
              {hud.banner}
            </p>
          </div>
        </div>
      )}

      {/* TITLE & DIFFICULTY OVERLAY (Live Patrolling Mech Behind 50% Scrim) */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-slate-950/86 border border-cyan-400/30 shadow-2xl p-6 sm:p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400 mb-2">
              Tuần Tra Đại Lộ 2.5D
            </p>
            <h1 className="font-display-scifi text-3xl sm:text-4xl font-bold text-white tracking-wide">
              Chiến Binh Mech
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Gõ từ để khai hỏa pháo Plasma, tiêu diệt Drone, mìn điện từ và Robot Nhện hạng nặng.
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
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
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
              className="mt-6 w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 text-slate-950 font-display-scifi text-lg font-bold tracking-wider uppercase shadow-[0_0_24px_rgba(34,211,238,0.38)] transition-colors"
            >
              Kích Hoạt
            </button>

            <p className="mt-4 text-xs text-slate-400">
              Gõ trực tiếp trên bàn phím • Hạ Robot Nhện để hồi +1 Giáp • Nhấn <span className="font-mono text-slate-200">ESC</span> để tạm dừng
            </p>
          </div>
        </div>
      )}

      {/* ESC PAUSE MODAL */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-cyan-400/35 shadow-2xl p-6 text-center">
            <h2 className="font-display-scifi text-2xl font-bold text-white tracking-wide">
              Tạm Dừng
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Độ khó: <span className="text-cyan-300 font-semibold">{currentDiffCfg.label}</span> • Điểm{' '}
              <span className="font-mono text-slate-200 tabular-nums">
                {hud.score.toLocaleString()}
              </span>
            </p>

            <div className="mt-5 flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-sm font-semibold text-slate-200">Âm thanh hiệu ứng</span>
              <button
                type="button"
                onClick={toggleMute}
                className={`px-3.5 py-1 rounded-md text-xs font-bold transition-colors ${
                  !muted
                    ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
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
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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
              Giáp Mech Đã Quá Tải
            </p>
            <h2 className="mt-1 font-display-scifi text-3xl font-bold text-white">
              Kết Thúc Tuần Tra
            </h2>

            {isNewRecord && (
              <p className="mt-2 font-display-scifi text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                ★ Kỷ Lục Mới ({currentDiffCfg.label}) ★
              </p>
            )}

            <div className="mt-5 py-4 px-4 rounded-xl bg-slate-900/90 border border-slate-800">
              <div className="text-xs uppercase tracking-wider text-slate-400">Tổng Điểm</div>
              <div className="mt-1 font-display-scifi text-4xl font-bold text-cyan-300 tabular-nums">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                Kỷ lục {currentDiffCfg.label}: {(highScores[difficulty] ?? 0).toLocaleString()}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Mục tiêu hạ</div>
                <div className="font-display-scifi text-lg font-bold text-emerald-400 tabular-nums">
                  {hud.kills}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Robot Nhện</div>
                <div className="font-display-scifi text-lg font-bold text-rose-300 tabular-nums">
                  {hud.walkersDestroyed}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-2">
                <div className="text-[11px] text-slate-400">Chuỗi dài nhất</div>
                <div className="font-display-scifi text-lg font-bold text-amber-300 tabular-nums">
                  ×{hud.bestCombo}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="flex-1 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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
          preferredDock={tutorialStep === 'type_drone' ? 'bottom' : 'center-top'}
          spotlights={
            tutorialStep === 'type_drone'
              ? [{ kind: 'circle', x: tutorialSpot.x, y: tutorialSpot.y, r: 84, color: '#22d3ee' }]
              : [{ kind: 'rect', x: tutorialSpot.x, y: tutorialSpot.y, w: tutorialSpot.w, h: tutorialSpot.h, rx: 10, color: '#fbbf24' }]
          }
          keyIcon={tutorialStep === 'type_drone' ? 'letters' : 'shield'}
          keyHintText={tutorialStep === 'type_drone' ? (tutorialSpot.word?.[0] ?? 'A').toUpperCase() : undefined}
          title={
            tutorialStep === 'type_drone'
              ? 'Gõ từ để Mech khai hỏa'
              : 'Boss Robot Nhện đã xuất hiện!'
          }
          subtitle={
            tutorialStep === 'type_drone'
              ? `Gõ "${tutorialSpot.word || 'từ mẫu'}" để bắn hạ drone/mìn trước khi chạm vào Mech.`
              : 'Robot Nhện có nhiều lớp giáp — tiêu diệt Boss để hồi +1 Giáp cho Mech!'
          }
          badgeLabel={tutorialStep === 'type_drone' ? 'Bước 1/1' : 'Khả dụng ngay'}
          stepIndex={1}
          totalSteps={1}
          accent={tutorialStep === 'type_drone' ? 'cyan' : 'amber'}
          nextLabel="Đã hiểu"
          onNext={handleAdvanceTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TypingTutorialToast message={tutorialToast} accent="cyan" />}
    </div>
    </GameCoach>
  );
};

export default DinoGame;
