import GameCoach, {type KeyFeedback} from './GameCoach';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GAME_WORDS } from '../constants';
import {
  BubbleEntity,
  BubblePaletteId,
  DropletParticle,
  PopRing,
  FloatingScoreText,
  AmbientMote,
  SurfaceSplash,
  BUBBLE_PALETTES,
  createAmbientMotes,
  renderBubbleScene,
} from '../utils/bubbleCanvasRenderer';
import { bubbleAudio } from '../utils/bubbleAudio';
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

interface BubbleGameProps {
  onExit: () => void;
}

type DifficultyKey = 'super_easy' | 'easy' | 'normal' | 'hard' | 'super_hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

interface DifficultyConfig {
  id: DifficultyKey;
  label: string;
  subtitle: string;
  lives: number;
  spawnInterval: number; // seconds
  maxBubbles: number;
  baseSpeed: number; // normalized screen height per second
  scoreMultiplier: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  super_easy: {
    id: 'super_easy',
    label: 'Siêu Dễ',
    subtitle: 'Trôi thật chậm • 5 mạng',
    lives: 5,
    spawnInterval: 2.3,
    maxBubbles: 5,
    baseSpeed: 0.062,
    scoreMultiplier: 1,
  },
  easy: {
    id: 'easy',
    label: 'Dễ',
    subtitle: 'Nhẹ nhàng • 5 mạng',
    lives: 5,
    spawnInterval: 1.85,
    maxBubbles: 6,
    baseSpeed: 0.082,
    scoreMultiplier: 1.2,
  },
  normal: {
    id: 'normal',
    label: 'Thường',
    subtitle: 'Nhịp cân bằng • 4 mạng',
    lives: 4,
    spawnInterval: 1.48,
    maxBubbles: 7,
    baseSpeed: 0.104,
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    subtitle: 'Trôi nhanh • 3 mạng',
    lives: 3,
    spawnInterval: 1.18,
    maxBubbles: 8,
    baseSpeed: 0.132,
    scoreMultiplier: 2,
  },
  super_hard: {
    id: 'super_hard',
    label: 'Siêu Khó',
    subtitle: 'Thử thách tối đa • 2 mạng',
    lives: 2,
    spawnInterval: 0.94,
    maxBubbles: 9,
    baseSpeed: 0.162,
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

const REGULAR_PALETTES: BubblePaletteId[] = ['aqua', 'rose', 'lilac', 'mint'];
const STORAGE_SCORES_KEY = 'bubble_game_highscores_v2';
const STORAGE_MUTED_KEY = 'bubble_game_muted';

const CLEAN_WORDS: string[] = Array.from(
  new Set(
    GAME_WORDS.map((w) => w.trim().toLowerCase()).filter(
      (w) => w.length >= 2 && /^[a-z]+$/.test(w)
    )
  )
);

interface BubbleLabelSnapshot {
  id: number;
  word: string;
  typedIndex: number;
  isLocked: boolean;
  isGolden: boolean;
  nearSurface: boolean;
}

interface HudSnapshot {
  score: number;
  lives: number;
  maxLives: number;
  popped: number;
  combo: number;
  bestCombo: number;
}

interface BubbleSimulation {
  width: number;
  height: number;
  elapsed: number;
  spawnTimer: number;
  nextId: number;
  score: number;
  lives: number;
  maxLives: number;
  popped: number;
  combo: number;
  bestCombo: number;
  escapeFlash: number;
  lockedBubbleId: number | null;
  bubbles: BubbleEntity[];
  droplets: DropletParticle[];
  rings: PopRing[];
  floatingTexts: FloatingScoreText[];
  ambientMotes: AmbientMote[];
  surfaceSplashes: SurfaceSplash[];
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

function createInitialSim(width = 1024, height = 640): BubbleSimulation {
  return {
    width,
    height,
    elapsed: 0,
    spawnTimer: 0.3,
    nextId: 1,
    score: 0,
    lives: DIFFICULTIES.easy.lives,
    maxLives: DIFFICULTIES.easy.lives,
    popped: 0,
    combo: 0,
    bestCombo: 0,
    escapeFlash: 0,
    lockedBubbleId: null,
    bubbles: [],
    droplets: [],
    rings: [],
    floatingTexts: [],
    ambientMotes: createAmbientMotes(72),
    surfaceSplashes: [],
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

const BubbleGame: React.FC<BubbleGameProps> = ({ onExit }) => {
  const coachFeedback = useRef<KeyFeedback | null>(null);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [difficulty, setDifficulty] = useState<DifficultyKey>('easy');
  const [muted, setMuted] = useState<boolean>(() => loadMutedPreference());
  const [highScores, setHighScores] = useState<Record<DifficultyKey, number>>(() =>
    loadHighScores()
  );
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [labels, setLabels] = useState<BubbleLabelSnapshot[]>([]);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    lives: DIFFICULTIES.easy.lives,
    maxLives: DIFFICULTIES.easy.lives,
    popped: 0,
    combo: 0,
    bestCombo: 0,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<BubbleSimulation>(createInitialSim());
  const labelRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const phaseRef = useRef<GamePhase>(phase);
  const difficultyRef = useRef<DifficultyKey>(difficulty);
  const highScoresRef = useRef<Record<DifficultyKey, number>>(highScores);
  const tutStepRef = useRef<'none' | 'pop_normal' | 'pop_golden'>('none');
  const tutBubbleIdRef = useRef<number | null>(null);
  const lastTutSigRef = useRef('');
  const tutToastTimerRef = useRef<number | null>(null);
  const [tutorialStep, setTutorialStep] = useState<'none' | 'pop_normal' | 'pop_golden'>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    x: number;
    y: number;
    r: number;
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
    return () => {
      if (tutToastTimerRef.current) window.clearTimeout(tutToastTimerRef.current);
    };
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
    bubbleAudio.setMuted(muted);
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      bubbleAudio.setMuted(next);
      if (!next) bubbleAudio.unlock();
      return next;
    });
  }, []);

  const syncLabels = useCallback(() => {
    const sim = simRef.current;
    setLabels(
      sim.bubbles.map((b) => ({
        id: b.id,
        word: b.word,
        typedIndex: b.typedIndex,
        isLocked: b.id === sim.lockedBubbleId,
        isGolden: b.isGolden,
        nearSurface: b.y < 0.22,
      }))
    );
  }, []);

  const syncHud = useCallback(() => {
    const sim = simRef.current;
    setHud({
      score: sim.score,
      lives: sim.lives,
      maxLives: sim.maxLives,
      popped: sim.popped,
      combo: sim.combo,
      bestCombo: sim.bestCombo,
    });
  }, []);

  const spawnPopVfx = useCallback((bubble: BubbleEntity, pointsAwarded: number, healedLife: boolean) => {
    const sim = simRef.current;
    const px = bubble.x * sim.width;
    const py = bubble.y * sim.height;
    const pal = BUBBLE_PALETTES[bubble.palette];

    // Expanding crisp soap-film shockwave rings
    sim.rings.push({
      x: px,
      y: py,
      radius: bubble.radius * 0.9,
      maxRadius: bubble.radius * (bubble.isGolden ? 2.35 : 1.9),
      life: 0,
      maxLife: bubble.isGolden ? 0.45 : 0.34,
      color: pal.ring,
      lineWidth: bubble.isGolden ? 4 : 2.8,
    });

    if (bubble.isGolden) {
      sim.rings.push({
        x: px,
        y: py,
        radius: bubble.radius * 0.5,
        maxRadius: bubble.radius * 2.8,
        life: 0,
        maxLife: 0.56,
        color: '#ffffff',
        lineWidth: 2,
      });
    }

    // Glistening water droplets bursting radially with gentle gravity
    const count = bubble.isGolden ? 28 : 18;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = (bubble.isGolden ? 115 : 85) + Math.random() * 145;
      sim.droplets.push({
        x: px + Math.cos(angle) * bubble.radius * 0.65,
        y: py + Math.sin(angle) * bubble.radius * 0.65,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        radius: 2.2 + Math.random() * (bubble.isGolden ? 4.4 : 3.4),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35,
        color: i % 3 === 0 ? '#ffffff' : pal.droplet,
        hasHighlight: true,
      });
    }

    // Floating score feedback
    sim.floatingTexts.push({
      x: px,
      y: py - 8,
      text: `+${pointsAwarded}`,
      subtext: healedLife
        ? '+1 Mạng'
        : bubble.isGolden
        ? 'Bong Bóng Vàng ×2'
        : sim.combo >= 6 && sim.combo % 3 === 0
        ? `Chuỗi ×${sim.combo}`
        : undefined,
      color: bubble.isGolden ? '#fde047' : '#e0f2fe',
      life: 0,
      maxLife: 0.95,
    });
  }, []);

  const spawnBubble = useCallback(() => {
    const sim = simRef.current;
    const cfg = DIFFICULTIES[difficultyRef.current];
    if (sim.bubbles.length >= cfg.maxBubbles) return;

    const usedFirstLetters = new Set<string>(sim.bubbles.map((b) => b.word[0]));
    const word = pickUniqueWord(usedFirstLetters);

    // Choose horizontal spawn lane avoiding overlap with recent bottom bubbles
    let baseX = 0.12 + Math.random() * 0.76;
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = 0.1 + Math.random() * 0.8;
      const tooClose = sim.bubbles.some(
        (b) => b.y > 0.72 && Math.abs(b.baseX - candidate) < 0.16
      );
      if (!tooClose) {
        baseX = candidate;
        break;
      }
    }

    const isGolden = sim.popped >= 3 && Math.random() < 0.12;
    const palette: BubblePaletteId = isGolden
      ? 'golden'
      : REGULAR_PALETTES[Math.floor(Math.random() * REGULAR_PALETTES.length)];

    // Gentle speed progression as player pops more bubbles
    const progressBoost = 1 + Math.min(0.42, sim.popped * 0.008);
    const speedJitter = 0.88 + Math.random() * 0.25;
    const radius = Math.max(46, Math.min(64, 34 + word.length * 5.2));

    const bubble: BubbleEntity = {
      id: sim.nextId++,
      word,
      typedIndex: 0,
      x: baseX,
      baseX,
      y: 1.09,
      radius,
      speed: cfg.baseSpeed * progressBoost * speedJitter * (isGolden ? 1.12 : 1),
      wobbleAmp: 0.018 + Math.random() * 0.022,
      wobbleFreq: 1.1 + Math.random() * 0.8,
      wobblePhase: Math.random() * Math.PI * 2,
      breathPhase: Math.random() * Math.PI * 2,
      palette,
      isGolden,
      hitPulse: 0,
      errorPulse: 0,
    };

    sim.bubbles.push(bubble);
    if (isGolden && !hasSeenTypingFeature('bubble', 'golden') && tutStepRef.current === 'none') {
      tutStepRef.current = 'pop_golden';
      tutBubbleIdRef.current = bubble.id;
      lastTutSigRef.current = '';
      setTutorialStep('pop_golden');
    }
    syncLabels();
  }, [syncLabels]);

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

    bubbleAudio.playGameOver();
    setSettingsOpen(false);
    setPhase('gameover');
    syncHud();
  }, [syncHud]);

  const startGame = useCallback(
    (selectedDiff?: DifficultyKey) => {
      const activeDiff = selectedDiff ?? difficultyRef.current;
      if (selectedDiff) {
        setDifficulty(selectedDiff);
        difficultyRef.current = selectedDiff;
      }
      bubbleAudio.unlock();

      const cfg = DIFFICULTIES[activeDiff];
      const prevW = simRef.current.width;
      const prevH = simRef.current.height;
      const prevMotes = simRef.current.ambientMotes;

      const fresh = createInitialSim(prevW, prevH);
      fresh.ambientMotes = prevMotes;
      fresh.lives = cfg.lives;
      fresh.maxLives = cfg.lives;
      fresh.spawnTimer = 0.25;
      simRef.current = fresh;

      setIsNewRecord(false);
      setSettingsOpen(false);
      setLabels([]);
      lastTutSigRef.current = '';
      if (initTypingTutorialForRun('bubble', activeDiff, ['golden'])) {
        tutStepRef.current = 'pop_normal';
        tutBubbleIdRef.current = null;
        setTutorialStep('pop_normal');
        setTutorialSpot(null);
        fresh.spawnTimer = 0.05;
      } else {
        tutStepRef.current = 'none';
        tutBubbleIdRef.current = null;
        setTutorialStep('none');
        setTutorialSpot(null);
      }
      setPhase('playing');
      syncHud();
    },
    [syncHud]
  );

  const spawnTutorialGoldenBubble = useCallback(() => {
    const sim = simRef.current;
    const cfg = DIFFICULTIES[difficultyRef.current];
    const used = new Set(sim.bubbles.map((b) => b.word[0]));
    const pool = CLEAN_WORDS.filter((w) => w.length >= 3 && w.length <= 5 && !used.has(w[0]));
    const word = (pool[Math.floor(Math.random() * pool.length)] ?? 'gold');
    const id = sim.nextId++;
    sim.bubbles.push({
      id,
      word,
      typedIndex: 0,
      x: 0.5,
      baseX: 0.5,
      y: 0.66,
      radius: 58,
      speed: cfg.baseSpeed * 0.55,
      wobbleAmp: 0.015,
      wobbleFreq: 1.2,
      wobblePhase: 0,
      breathPhase: 0,
      palette: 'golden',
      isGolden: true,
      hitPulse: 0,
      errorPulse: 0,
    });
    tutBubbleIdRef.current = id;
    syncLabels();
  }, [syncLabels]);

  const handleSkipTutorial = useCallback(() => {
    if (tutStepRef.current === 'pop_golden') {
      markTypingFeatureSeen('bubble', 'golden');
    } else {
      markTypingTutorialSeen('bubble');
    }
    tutStepRef.current = 'none';
    tutBubbleIdRef.current = null;
    lastTutSigRef.current = '';
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleAdvanceTutorial = useCallback(() => {
    if (tutStepRef.current === 'pop_golden') {
      markTypingFeatureSeen('bubble', 'golden');
      tutStepRef.current = 'none';
      tutBubbleIdRef.current = null;
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
      showTutorialToast('Bong bóng Vàng cho ×2 điểm và hồi +1 mạng!');
    } else if (tutStepRef.current === 'pop_normal') {
      markTypingTutorialSeen('bubble');
      tutStepRef.current = 'none';
      tutBubbleIdRef.current = null;
      lastTutSigRef.current = '';
      setTutorialStep('none');
      setTutorialSpot(null);
    }
  }, [showTutorialToast]);

  const handleOpenTutorial = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const existingGolden = simRef.current.bubbles.find((b) => b.isGolden);
    if (existingGolden) {
      tutStepRef.current = 'pop_golden';
      tutBubbleIdRef.current = existingGolden.id;
      lastTutSigRef.current = '';
      setTutorialStep('pop_golden');
      setTutorialSpot(null);
      return;
    }
    if (simRef.current.bubbles.length === 0) {
      spawnBubble();
    }
    tutStepRef.current = 'pop_normal';
    tutBubbleIdRef.current = simRef.current.bubbles[0]?.id ?? null;
    lastTutSigRef.current = '';
    setTutorialStep('pop_normal');
    setTutorialSpot(null);
  }, [spawnBubble]);

  const returnToMenu = useCallback(() => {
    const sim = simRef.current;
    sim.bubbles = [];
    sim.droplets = [];
    sim.rings = [];
    sim.floatingTexts = [];
    sim.surfaceSplashes = [];
    sim.lockedBubbleId = null;
    sim.escapeFlash = 0;

    setLabels([]);
    setSettingsOpen(false);
    setPhase('menu');
  }, []);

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

  // Main 60 FPS Animation & Simulation Loop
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

      if (currentPhase !== 'paused') {
        sim.elapsed += dt;
        sim.escapeFlash = Math.max(0, sim.escapeFlash - dt * 2.1);

        // Drift ambient underwater micro-bubbles smoothly
        for (let i = 0; i < sim.ambientMotes.length; i++) {
          const m = sim.ambientMotes[i];
          m.y -= m.speed * dt;
          if (m.y < -0.04) {
            m.y = 1.04;
            m.x = Math.random();
          }
        }

        // Update Pop Rings
        for (let i = sim.rings.length - 1; i >= 0; i--) {
          const r = sim.rings[i];
          r.life += dt;
          const t = Math.min(1, r.life / r.maxLife);
          r.radius = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 2.2)) * dt * 12;
          if (r.life >= r.maxLife) sim.rings.splice(i, 1);
        }

        // Update Water Droplets (with subtle gravity arc)
        for (let i = sim.droplets.length - 1; i >= 0; i--) {
          const d = sim.droplets[i];
          d.life += dt;
          d.vy += 280 * dt;
          d.vx *= Math.pow(0.95, dt * 60);
          d.vy *= Math.pow(0.97, dt * 60);
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.life >= d.maxLife) sim.droplets.splice(i, 1);
        }

        // Update Floating Score Popups
        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.life += dt;
          if (ft.life >= ft.maxLife) sim.floatingTexts.splice(i, 1);
        }

        // Update Top Surface Escape Splashes
        for (let i = sim.surfaceSplashes.length - 1; i >= 0; i--) {
          const sp = sim.surfaceSplashes[i];
          sp.progress += dt * 1.65;
          if (sp.progress >= 1) sim.surfaceSplashes.splice(i, 1);
        }

        // Active Gameplay Step
        if (currentPhase === 'playing') {
          const cfg = DIFFICULTIES[difficultyRef.current];

          const tutPaused = tutStepRef.current !== 'none';
          if (!tutPaused || sim.bubbles.length === 0) {
            sim.spawnTimer -= dt;
            if (sim.spawnTimer <= 0) {
              if (tutStepRef.current === 'pop_golden') {
                spawnTutorialGoldenBubble();
              } else {
                spawnBubble();
                if (tutStepRef.current === 'pop_normal' && sim.bubbles.length > 0) {
                  tutBubbleIdRef.current = sim.bubbles[0].id;
                }
              }
              const paceScale = Math.max(0.68, 1 - sim.popped * 0.0055);
              sim.spawnTimer = cfg.spawnInterval * paceScale;
            }
          }

          let labelsChanged = false;
          let escapedAny = false;

          for (let i = sim.bubbles.length - 1; i >= 0; i--) {
            const b = sim.bubbles[i];
            const prevNear = b.y < 0.22;

            if (tutPaused) {
              // Keep guided bubbles floating cleanly in the middle of the lagoon
              const stopY = tutStepRef.current === 'pop_golden' ? 0.52 : 0.58;
              if (b.y > stopY) {
                b.y -= Math.max(0.14, b.speed * 1.4) * dt;
              }
            } else {
              b.y -= b.speed * dt;
            }
            const sway = Math.sin(sim.elapsed * b.wobbleFreq + b.wobblePhase) * b.wobbleAmp;
            b.x = Math.max(0.08, Math.min(0.92, b.baseX + sway));
            b.hitPulse = Math.max(0, b.hitPulse - dt * 5.5);
            b.errorPulse = Math.max(0, b.errorPulse - dt * 4.8);

            const nowNear = b.y < 0.22;
            if (prevNear !== nowNear) {
              labelsChanged = true;
            }

            // Check if bubble reached the top water surface boundary (safe during tutorial)
            const topEdgePx = b.y * sim.height - b.radius * 0.4;
            if (!tutPaused && topEdgePx <= 12) {
              escapedAny = true;
              labelsChanged = true;
              const escapePx = b.x * sim.width;

              sim.surfaceSplashes.push({
                x: escapePx,
                progress: 0,
                color: '#fda4af',
              });
              sim.escapeFlash = 1.0;
              sim.lives = Math.max(0, sim.lives - 1);
              sim.combo = 0;

              if (sim.lockedBubbleId === b.id) {
                sim.lockedBubbleId = null;
              }
              sim.bubbles.splice(i, 1);
              bubbleAudio.playEscape();

              if (sim.lives <= 0) {
                triggerGameOver();
                break;
              }
            }
          }

          if (labelsChanged && phaseRef.current === 'playing') {
            syncLabels();
          }
          if (escapedAny && phaseRef.current === 'playing') {
            syncHud();
          }
        }
      }

      // Render 60 FPS Sunlit Lagoon Canvas
      if (ctx) {
        renderBubbleScene(ctx, {
          width: sim.width,
          height: sim.height,
          elapsed: sim.elapsed,
          escapeFlash: sim.escapeFlash,
          lockedBubbleId: sim.lockedBubbleId,
          bubbles: sim.bubbles,
          droplets: sim.droplets,
          rings: sim.rings,
          floatingTexts: sim.floatingTexts,
          ambientMotes: sim.ambientMotes,
          surfaceSplashes: sim.surfaceSplashes,
        });
      }

      // Sync Topmost DOM Word Labels directly at 60 FPS
      if (sim.bubbles.length > 0) {
        const w = sim.width;
        const h = sim.height;
        for (let i = 0; i < sim.bubbles.length; i++) {
          const b = sim.bubbles[i];
          const el = labelRefs.current.get(b.id);
          if (!el) continue;

          const px = b.x * w;
          const py = b.y * h;
          const clampedX = Math.max(54, Math.min(w - 54, px));
          const clampedY = Math.max(64, Math.min(h - 24, py));
          el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = b.y > 1.05 ? '0' : '1';
        }
      }

      // Emit real-time spotlight coords around active tutorial bubble
      if (currentPhase === 'playing' && tutStepRef.current !== 'none' && sim.width > 0 && sim.height > 0) {
        const target =
          sim.bubbles.find((b) => b.id === tutBubbleIdRef.current) ||
          (tutStepRef.current === 'pop_golden' ? sim.bubbles.find((b) => b.isGolden) : sim.bubbles[0]);
        if (target) {
          tutBubbleIdRef.current = target.id;
          const px = Math.round(Math.max(76, Math.min(sim.width - 76, target.x * sim.width)));
          const py = Math.round(Math.max(96, Math.min(sim.height - 96, target.y * sim.height)));
          const r = Math.round(Math.max(70, target.radius + 24));
          const sig = `${tutStepRef.current}:${px}:${py}:${r}:${target.word}:${sim.width}:${sim.height}`;
          if (sig !== lastTutSigRef.current) {
            lastTutSigRef.current = sig;
            setTutorialSpot({ x: px, y: py, r, vw: sim.width, vh: sim.height, word: target.word });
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
  }, [spawnBubble, spawnTutorialGoldenBubble, syncHud, syncLabels, triggerGameOver]);

  // Direct Global Typing + Backspace + ESC Pause Handler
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
        if (sim.lockedBubbleId !== null) {
          const locked = sim.bubbles.find((b) => b.id === sim.lockedBubbleId);
          if (locked && locked.typedIndex > 0) {
            locked.typedIndex -= 1;
            if (locked.typedIndex === 0) {
              sim.lockedBubbleId = null;
            }
            syncLabels();
          } else {
            sim.lockedBubbleId = null;
            syncLabels();
          }
        }
        return;
      }

      const key = ev.key.toLowerCase();
      if (key.length !== 1 || !/^[a-z]$/.test(key)) return;
      ev.preventDefault();

      bubbleAudio.unlock();
      if (sim.bubbles.length === 0) return;

      let target: BubbleEntity | undefined;
      if (sim.lockedBubbleId !== null) {
        target = sim.bubbles.find((b) => b.id === sim.lockedBubbleId);
        if (!target) sim.lockedBubbleId = null;
      }

      if (!target) {
        const matches = sim.bubbles.filter(
          (b) => b.word[b.typedIndex] === key && b.y < 1.05
        );
        if (matches.length === 0) {
          sim.combo = 0;
          coachFeedback.current?.(key,false);
          bubbleAudio.playError();
          syncHud();
          return;
        }
        // Prioritize bubble closest to the top surface (lowest y)
        matches.sort((a, b) => a.y - b.y);
        target = matches[0];
        sim.lockedBubbleId = target.id;
      }

      const expected = target.word[target.typedIndex];
      if (key !== expected) {
        sim.combo = 0;
        target.errorPulse = 1;
        coachFeedback.current?.(key,false);
        bubbleAudio.playError();
        syncHud();
        return;
      }

      // Correct character!
      coachFeedback.current?.(key,true);
      target.typedIndex += 1;
      target.hitPulse = 1;
      sim.combo += 1;
      if (sim.combo > sim.bestCombo) sim.bestCombo = sim.combo;

      // Subtle ripple pulse around locked bubble
      sim.rings.push({
        x: target.x * sim.width,
        y: target.y * sim.height,
        radius: target.radius * 0.96,
        maxRadius: target.radius * 1.32,
        life: 0,
        maxLife: 0.22,
        color: target.isGolden ? '#fde047' : '#a7f3d0',
        lineWidth: 2,
      });

      if (target.typedIndex >= target.word.length) {
        // POP THE BUBBLE!
        const cfg = DIFFICULTIES[difficultyRef.current];
        const basePoints = target.isGolden ? 20 : 10;
        const comboBonus = Math.min(20, Math.floor(sim.combo / 5) * 4);
        const pointsAwarded = Math.round((basePoints + comboBonus) * cfg.scoreMultiplier);

        sim.score += pointsAwarded;
        sim.popped += 1;

        let healedLife = false;
        if (target.isGolden && sim.lives < sim.maxLives) {
          sim.lives += 1;
          healedLife = true;
        }

        spawnPopVfx(target, pointsAwarded, healedLife);
        bubbleAudio.playPop(target.isGolden, sim.combo);

        const idx = sim.bubbles.findIndex((b) => b.id === target!.id);
        if (idx !== -1) sim.bubbles.splice(idx, 1);
        sim.lockedBubbleId = null;

        if (tutStepRef.current === 'pop_normal') {
          markTypingTutorialSeen('bubble');
          tutStepRef.current = 'none';
          tutBubbleIdRef.current = null;
          lastTutSigRef.current = '';
          setTutorialStep('none');
          setTutorialSpot(null);
        } else if (tutStepRef.current === 'pop_golden' && target.isGolden) {
          markTypingFeatureSeen('bubble', 'golden');
          tutStepRef.current = 'none';
          tutBubbleIdRef.current = null;
          lastTutSigRef.current = '';
          setTutorialStep('none');
          setTutorialSpot(null);
          showTutorialToast('Tuyệt vời! Ưu tiên bong bóng Vàng để nhân đôi điểm & hồi mạng!');
        }
      } else {
        bubbleAudio.playKeyPlink(sim.combo);
      }

      syncLabels();
      syncHud();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTutorialToast, spawnPopVfx, spawnTutorialGoldenBubble, syncHud, syncLabels]);

  const currentDiffCfg = DIFFICULTIES[difficulty];
  const livesStatusLabel =
    hud.lives <= 1 ? 'Nguy kịch' : hud.lives === 2 && hud.maxLives > 2 ? 'Cảnh báo' : null;

  return (
    <GameCoach phase={phase} difficulty={difficulty} feedback={coachFeedback}
      readTarget={()=>{
        const sim = simRef.current;
        return sim.bubbles.find(b => b.id === sim.lockedBubbleId)
          ?? sim.bubbles.find(b => tutorialStep !== 'none' && b.word === tutorialSpot?.word)
          ?? sim.bubbles.filter(b => b.y < 1.05).sort((a,b) => a.y - b.y)[0];
      }}>
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#082f49] text-slate-100 select-none font-hud"
    >
      {/* 60 FPS HiDPI Sunlit Lagoon Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOPMOST LAYER: Razor-Sharp Word Labels Centered Inside Each Bubble */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {labels.map((item) => {
            const typed = item.word.slice(0, item.typedIndex);
            const nextChar = item.word[item.typedIndex] ?? '';
            const rest = item.word.slice(item.typedIndex + 1);

            return (
              <div
                key={item.id}
                ref={(node) => {
                  if (node) labelRefs.current.set(item.id, node);
                  else labelRefs.current.delete(item.id);
                }}
                className={`absolute top-0 left-0 will-change-transform flex flex-col items-center ${
                  item.isLocked ? 'z-50' : 'z-40'
                }`}
              >
                {item.isGolden && (
                  <span className="mb-0.5 text-[10px] font-display-scifi font-bold tracking-wider uppercase text-amber-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    ×2 Vàng
                  </span>
                )}
                <div
                  className={`px-2.5 py-0.5 rounded-lg border font-mono text-lg font-bold tracking-wider transition-colors ${
                    item.isLocked
                      ? item.isGolden
                        ? 'bg-slate-950/88 border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                        : 'bg-slate-950/88 border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.45)]'
                      : item.nearSurface
                      ? 'bg-rose-950/85 border-rose-300/80 shadow-[0_0_12px_rgba(251,113,133,0.45)]'
                      : 'bg-slate-950/72 border-white/25 shadow-sm'
                  }`}
                >
                  <span className="text-emerald-300">{typed}</span>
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

      {/* TOP HUD BAR (Unboxed Tabular Telemetry + Lives Orbs + Single Gear Settings) */}
      <header className="absolute top-0 inset-x-0 z-50 flex items-center justify-between px-4 sm:px-6 py-3 pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg bg-slate-950/60 hover:bg-slate-950/80 border border-white/20 text-white text-sm font-semibold transition-colors"
          >
            ← Thoát
          </button>

          {(phase === 'playing' || phase === 'paused') && (
            <div className="hidden sm:flex items-center gap-4 text-sm drop-shadow-[0_1px_3px_rgba(8,47,73,0.85)]">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sky-100/80 text-xs uppercase tracking-wider">Điểm</span>
                <span className="font-display-scifi text-lg font-bold text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <span className="text-white/35">/</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-sky-100/80 text-xs uppercase tracking-wider">Đã vỡ</span>
                <span className="font-display-scifi text-lg font-bold text-cyan-200 tabular-nums">
                  {hud.popped}
                </span>
              </div>
              {hud.combo >= 4 && (
                <>
                  <span className="text-white/35">/</span>
                  <span className="font-display-scifi text-sm font-bold text-amber-200 tabular-nums">
                    Chuỗi ×{hud.combo}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Lives Indicator + Gear Settings */}
        <div className="flex items-center gap-3 pointer-events-auto relative">
          {(phase === 'playing' || phase === 'paused') && (
            <div className="flex items-center gap-2.5 bg-slate-950/65 border border-white/20 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-100">
                Mạng
              </span>
              <div
                className="flex items-center gap-1.5"
                aria-label={`Còn ${hud.lives} trên ${hud.maxLives} mạng`}
              >
                {Array.from({ length: hud.maxLives }).map((_, idx) => {
                  const active = idx < hud.lives;
                  const orbClass =
                    hud.lives <= 1
                      ? 'bg-rose-400 border-rose-200 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
                      : hud.lives === 2 && hud.maxLives > 2
                      ? 'bg-amber-300 border-amber-100 shadow-[0_0_8px_rgba(252,211,77,0.8)]'
                      : 'bg-cyan-300 border-white/90 shadow-[0_0_8px_rgba(103,232,249,0.85)]';
                  return (
                    <span
                      key={idx}
                      className={`h-3 w-3 rounded-full border transition-all duration-200 ${
                        active ? orbClass : 'bg-slate-800/80 border-slate-600/60'
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  hud.lives <= 1
                    ? 'text-rose-300'
                    : hud.lives === 2 && hud.maxLives > 2
                    ? 'text-amber-200'
                    : 'text-cyan-200'
                }`}
              >
                {hud.lives}/{hud.maxLives}
              </span>
              {livesStatusLabel && (
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide ${
                    hud.lives <= 1 ? 'text-rose-300' : 'text-amber-200'
                  }`}
                >
                  • {livesStatusLabel}
                </span>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <TypingTutorialReplayButton
              onClick={handleOpenTutorial}
              title="Xem lại hướng dẫn Bong Bóng"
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
                ? 'bg-cyan-400/25 border-cyan-300 text-white'
                : 'bg-slate-950/60 hover:bg-slate-950/80 border-white/20 text-white'
            }`}
          >
            <GearIcon className="w-5 h-5" />
          </button>

          {/* Compact Sound Settings Popover (Menu / Game Over) */}
          {settingsOpen && (phase === 'menu' || phase === 'gameover') && (
            <div className="absolute right-0 top-12 w-56 rounded-xl bg-slate-950/92 border border-sky-300/30 shadow-2xl p-3.5 z-50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-100">Âm thanh</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    !muted
                      ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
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

      {/* TITLE & DIFFICULTY MENU OVERLAY */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-slate-950/82 border border-sky-300/30 shadow-2xl p-6 sm:p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300 mb-2">
              Đại Dương Ánh Nắng
            </p>
            <h1 className="font-display-scifi text-3xl sm:text-4xl font-bold text-white tracking-wide">
              Bong Bóng Từ Vựng
            </h1>
            <p className="mt-2 text-sm text-sky-100/85">
              Gõ chính xác từ bên trong bong bóng trước khi chúng nổi lên mặt nước. Bong bóng Vàng tặng điểm ×2 và hồi 1 mạng.
            </p>

            {/* 5 Difficulty Selector Buttons */}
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
                        ? 'bg-cyan-400/20 border-cyan-300 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                        : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-sky-400/50 hover:text-white'
                    }`}
                  >
                    <div className="text-sm font-bold leading-tight">{cfg.label}</div>
                    <div className="mt-1 text-[11px] font-mono text-sky-200/75 tabular-nums">
                      {(highScores[cfg.id] ?? 0) > 0
                        ? highScores[cfg.id].toLocaleString()
                        : '—'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 text-xs text-sky-100/85">
              <span>{currentDiffCfg.subtitle}</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono text-amber-300 tabular-nums">
                Kỷ lục: {(highScores[difficulty] ?? 0).toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => startGame(difficulty)}
              className="mt-6 w-full py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 active:bg-cyan-500 text-slate-950 font-display-scifi text-lg font-bold tracking-wider uppercase shadow-[0_0_24px_rgba(34,211,238,0.38)] transition-colors"
            >
              Bắt Đầu
            </button>

            <p className="mt-4 text-xs text-slate-400">
              Gõ trực tiếp trên bàn phím • <span className="font-mono text-slate-200">Backspace</span> để xóa ký tự • <span className="font-mono text-slate-200">ESC</span> để tạm dừng
            </p>
          </div>
        </div>
      )}

      {/* ESC PAUSE MODAL */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/92 border border-sky-300/35 shadow-2xl p-6 text-center">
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
                    ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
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
                className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/92 border border-sky-300/35 shadow-2xl p-6 sm:p-7 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">
              Bong Bóng Đã Bay Mất
            </p>
            <h2 className="mt-1 font-display-scifi text-3xl font-bold text-white">
              Kết Thúc Màn Chơi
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

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-3">
                <div className="text-[11px] text-slate-400">Bong bóng đã vỡ</div>
                <div className="font-display-scifi text-lg font-bold text-emerald-300 tabular-nums">
                  {hud.popped}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/75 border border-slate-800/80 py-2.5 px-3">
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
                className="flex-1 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display-scifi font-bold tracking-wide transition-colors"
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
          preferredDock="bottom"
          spotlights={[
            {
              kind: 'circle',
              x: tutorialSpot.x,
              y: tutorialSpot.y,
              r: tutorialSpot.r,
              color: tutorialStep === 'pop_golden' ? '#fbbf24' : '#22d3ee',
            },
          ]}
          keyIcon="letters"
          keyHintText={(tutorialSpot.word?.[0] ?? 'A').toUpperCase()}
          title={
            tutorialStep === 'pop_normal'
              ? 'Gõ từ để làm vỡ bong bóng'
              : 'Bong bóng Vàng đã xuất hiện!'
          }
          subtitle={
            tutorialStep === 'pop_normal'
              ? `Gõ "${tutorialSpot.word || 'từ mẫu'}" trước khi bong bóng nổi lên khỏi mặt nước.`
              : `Gõ "${tutorialSpot.word || 'vàng'}" để nhận ×2 điểm thưởng và hồi +1 mạng nếu đang thiếu!`
          }
          badgeLabel={tutorialStep === 'pop_normal' ? 'Bước 1/1' : 'Khả dụng ngay'}
          stepIndex={1}
          totalSteps={1}
          accent={tutorialStep === 'pop_normal' ? 'cyan' : 'amber'}
          nextLabel="Đã hiểu"
          onNext={handleAdvanceTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TypingTutorialToast message={tutorialToast} accent="amber" />}
    </div>
    </GameCoach>
  );
};

export default BubbleGame;
