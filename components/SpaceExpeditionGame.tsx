import GameCoach, {type KeyFeedback} from './GameCoach';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { GAME_WORDS } from '../constants';
import {
  SpaceWeaponType,
  SpaceEnemy,
  SpaceProjectile,
  SpaceBossProjectile,
  SpaceVisualLaser,
  SpaceVisualLightning,
  SpaceLootItem,
  SpaceParticle,
  SpaceShockwave,
  SpaceFloatingText,
  SpaceNukeState,
  createSpaceStars,
  createSpaceNebulae,
  updateSpaceBackdrop,
  renderSpaceExpeditionScene,
} from '../utils/spaceExpeditionRenderer';
import { spaceAudio } from '../utils/spaceExpeditionAudio';
import {
  TypingSpotlightTutorial,
  TypingTutorialReplayButton,
  TypingTutorialToast,
  TypingSpotlightShape,
  hasSeenTypingTutorial,
  markTypingTutorialSeen,
  hasSeenTypingFeature,
  markTypingFeatureSeen,
  initTypingTutorialForRun,
} from './TypingSpotlightTutorial';

type ExpeditionTutStep = 'none' | 'move_ship' | 'loot_word' | 'weapon_dock' | 'nuke_btn';

interface SpaceExpeditionGameProps {
  onExit: () => void;
}

type GameState = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory';
type GameMode = 'campaign' | 'survival';
type Difficulty = 'easy' | 'normal' | 'hard';

const PLAYER_Y = 90;
const BOSS_SPAWN_THRESHOLD = 50;

const WEAPONS: Record<
  SpaceWeaponType,
  { label: string; colorClass: string; borderClass: string; accentHex: string }
> = {
  machine: {
    label: 'Machine Gun',
    colorClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/70',
    accentHex: '#22d3ee',
  },
  minigun: {
    label: 'Gatling',
    colorClass: 'text-amber-300',
    borderClass: 'border-amber-400/70',
    accentHex: '#facc15',
  },
  laser: {
    label: 'Laser',
    colorClass: 'text-rose-400',
    borderClass: 'border-rose-400/70',
    accentHex: '#fb7185',
  },
  electric: {
    label: 'Súng Điện',
    colorClass: 'text-purple-300',
    borderClass: 'border-purple-400/70',
    accentHex: '#c084fc',
  },
  rocket: {
    label: 'Tên Lửa',
    colorClass: 'text-orange-400',
    borderClass: 'border-orange-400/70',
    accentHex: '#fb923c',
  },
  bow: {
    label: 'Thần Cung',
    colorClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/70',
    accentHex: '#34d399',
  },
};

const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; subtitle: string; spawnRateMult: number; enemyHpMult: number; lives: number }
> = {
  easy: { label: 'Dễ', subtitle: '5 mạng · Nhịp chậm', spawnRateMult: 1.2, enemyHpMult: 0.8, lives: 5 },
  normal: { label: 'Thường', subtitle: '3 mạng · Cân bằng', spawnRateMult: 1.0, enemyHpMult: 1.0, lives: 3 },
  hard: { label: 'Khó', subtitle: '1 mạng · Khốc liệt', spawnRateMult: 0.7, enemyHpMult: 1.5, lives: 1 },
};

const SPECIAL_CHARS = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];

const WEAPON_PREFIX_MAP: Record<SpaceWeaponType, number> = {
  machine: 1,
  minigun: 2,
  laser: 3,
  electric: 4,
  rocket: 5,
  bow: 6,
};

const generateRandomWord = () => GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)];
const generateMissileCode = () => SPECIAL_CHARS[Math.floor(Math.random() * SPECIAL_CHARS.length)];
const generateWeaponCode = (prefix: number) =>
  `${prefix}${Math.floor(Math.random() * 10)}${Math.floor(Math.random() * 10)}`;

const generateLightningPoints = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): Array<{ x: number; y: number }> => {
  const segments = 8;
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  const dx = (x2 - x1) / segments;
  const dy = (y2 - y1) / segments;
  for (let i = 1; i < segments; i++) {
    pts.push({
      x: x1 + dx * i + (Math.random() - 0.5) * 2.4,
      y: y1 + dy * i + (Math.random() - 0.5) * 2.4,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
};

// Crisp vector icons for each weapon in the compact Armory dock
const WeaponIcon: React.FC<{ type: SpaceWeaponType; className?: string }> = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case 'machine':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path d="M8 19V7M16 19V7M8 5l2-2h4l2 2M5 13h14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'minigun':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="15" cy="13.5" r="1.2" fill="currentColor" />
          <circle cx="9" cy="13.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'laser':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path d="M12 3v18M7 8l5-5 5 5M8 16h8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'electric':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path d="M12 2c3 3 4 7 4 12l-4 3-4-3c0-5 1-9 4-12z" strokeLinejoin="round" />
          <path d="M8 12l-3 3v3l3-1M16 12l3 3v3l-3-1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <path d="M5 17C8 7 16 7 19 17" strokeLinecap="round" />
          <path d="M5 17h14M12 4v15M9 7l3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

const SpaceExpeditionGame: React.FC<SpaceExpeditionGameProps> = ({ onExit }) => {
  const coachFeedback = useRef<KeyFeedback | null>(null);
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [gameMode, setGameMode] = useState<GameMode>('campaign');
  const [isMuted, setIsMuted] = useState(false);

  // Lightweight HUD state (synced from engine refs)
  const [score, setScore] = useState(0);
  const [weaponLevel, setWeaponLevel] = useState(1);
  const [missileCount, setMissileCount] = useState(1);
  const [currentWeapon, setCurrentWeapon] = useState<SpaceWeaponType>('machine');
  const [currentWave, setCurrentWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [waveProgress, setWaveProgress] = useState(0);
  const [bossHud, setBossHud] = useState<{ hp: number; maxHp: number; isFinal: boolean } | null>(null);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);

  const [isPlayerDead, setIsPlayerDead] = useState(false);

  // Weapon switching codes & typing focus
  const [weaponWords, setWeaponWords] = useState<Record<SpaceWeaponType, string>>({
    machine: generateWeaponCode(WEAPON_PREFIX_MAP.machine),
    minigun: generateWeaponCode(WEAPON_PREFIX_MAP.minigun),
    laser: generateWeaponCode(WEAPON_PREFIX_MAP.laser),
    electric: generateWeaponCode(WEAPON_PREFIX_MAP.electric),
    rocket: generateWeaponCode(WEAPON_PREFIX_MAP.rocket),
    bow: generateWeaponCode(WEAPON_PREFIX_MAP.bow),
  });
  const [missileSentence, setMissileSentence] = useState(generateMissileCode());
  const [missileTypedIndex, setMissileTypedIndex] = useState(0);
  const [activeTargetId, setActiveTargetId] = useState<number | 'missile' | SpaceWeaponType | null>(null);
  const [nukeActiveHud, setNukeActiveHud] = useState(false);

  // Canvas & container refs
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef({ width: 1280, height: 720 });
  const nukeBtnRef = useRef<HTMLDivElement | null>(null);
  const armoryRef = useRef<HTMLDivElement | null>(null);

  // Opening interactive tutorial state
  const [tutStep, setTutStep] = useState<ExpeditionTutStep>('none');
  const tutStepRef = useRef<ExpeditionTutStep>('none');
  const [tutToast, setTutToast] = useState<string | null>(null);
  const lastTutSigRef = useRef('');
  const [tutLayout, setTutLayout] = useState<{
    vw: number;
    vh: number;
    playerX: number;
    loot: { x: number; y: number; word: string } | null;
    nukeRect: { x: number; y: number; w: number; h: number } | null;
    armoryRect: { x: number; y: number; w: number; h: number } | null;
  }>({
    vw: 1280,
    vh: 720,
    playerX: 50,
    loot: null,
    nukeRect: null,
    armoryRect: null,
  });

  const setTutorialStep = useCallback((next: ExpeditionTutStep) => {
    tutStepRef.current = next;
    setTutStep(next);
  }, []);

  const ensureTutorialLoot = useCallback(() => {
    if (itemsRef.current.length === 0) {
      const sampleWord = 'power';
      itemsRef.current.push({
        id: nextEntityIdRef.current++,
        type: 'upgrade',
        x: 50,
        y: 36,
        word: sampleWord,
        typedIndex: 0,
      });
    }
  }, []);

  const measureTutorialLayout = useCallback(() => {
    const container = containerRef.current;
    const cRect = container?.getBoundingClientRect();
    const vw = cRect ? Math.max(320, Math.round(cRect.width)) : viewportRef.current.width;
    const vh = cRect ? Math.max(240, Math.round(cRect.height)) : viewportRef.current.height;
    const toRel = (el: HTMLElement | null) => {
      if (!el || !cRect) return null;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      return {
        x: r.left - cRect.left - 6,
        y: r.top - cRect.top - 6,
        w: r.width + 12,
        h: r.height + 12,
      };
    };
    const firstLoot = itemsRef.current[0];
    const nextLayout = {
      vw,
      vh,
      playerX: playerXRef.current,
      loot: firstLoot ? { x: firstLoot.x, y: firstLoot.y, word: firstLoot.word } : null,
      nukeRect: toRel(nukeBtnRef.current),
      armoryRect: toRel(armoryRef.current),
    };
    const sig = JSON.stringify({
      vw: nextLayout.vw,
      vh: nextLayout.vh,
      px: Math.round(nextLayout.playerX),
      lx: nextLayout.loot ? Math.round(nextLayout.loot.x) : -1,
      ly: nextLayout.loot ? Math.round(nextLayout.loot.y) : -1,
      lw: nextLayout.loot?.word ?? '',
      nr: nextLayout.nukeRect ? [Math.round(nextLayout.nukeRect.x), Math.round(nextLayout.nukeRect.y), Math.round(nextLayout.nukeRect.w), Math.round(nextLayout.nukeRect.h)] : null,
      ar: nextLayout.armoryRect ? [Math.round(nextLayout.armoryRect.x), Math.round(nextLayout.armoryRect.y), Math.round(nextLayout.armoryRect.w), Math.round(nextLayout.armoryRect.h)] : null,
    });
    if (sig !== lastTutSigRef.current) {
      lastTutSigRef.current = sig;
      setTutLayout(nextLayout);
    }
  }, []);

  const showTutToast = useCallback((msg: string) => {
    setTutToast(msg);
    window.setTimeout(() => {
      setTutToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const finishTutorial = useCallback(
    (msg?: string) => {
      if (tutStepRef.current === 'loot_word') {
        markTypingFeatureSeen('expedition', 'loot');
      } else {
        markTypingTutorialSeen('expedition');
      }
      setTutorialStep('none');
      lastSpawnTimeRef.current = Date.now();
      if (msg) showTutToast(msg);
    },
    [setTutorialStep, showTutToast]
  );

  const advanceToLootStep = useCallback(() => {
    setTutorialStep('weapon_dock');
    window.requestAnimationFrame(measureTutorialLayout);
  }, [measureTutorialLayout, setTutorialStep]);

  const replayTutorial = useCallback(() => {
    if (gameState !== 'playing') return;
    lastTutSigRef.current = '';
    if (itemsRef.current.length > 0) {
      setTutorialStep('loot_word');
    } else {
      setTutorialStep('move_ship');
    }
    window.requestAnimationFrame(measureTutorialLayout);
  }, [gameState, measureTutorialLayout, setTutorialStep]);

  // Mutable 60FPS simulation refs
  const starsRef = useRef(createSpaceStars(170));
  const nebulaeRef = useRef(createSpaceNebulae());
  const enemiesRef = useRef<SpaceEnemy[]>([]);
  const projectilesRef = useRef<SpaceProjectile[]>([]);
  const bossProjectilesRef = useRef<SpaceBossProjectile[]>([]);
  const itemsRef = useRef<SpaceLootItem[]>([]);
  const lasersRef = useRef<SpaceVisualLaser[]>([]);
  const lightningsRef = useRef<SpaceVisualLightning[]>([]);
  const particlesRef = useRef<SpaceParticle[]>([]);
  const shockwavesRef = useRef<SpaceShockwave[]>([]);
  const floatingTextsRef = useRef<SpaceFloatingText[]>([]);

  const nukeStateRef = useRef<SpaceNukeState>({
    active: false,
    phase: 'flight',
    x: 50,
    y: 100,
    shockwaveRadius: 0,
    flashOpacity: 0,
  });

  // Gameplay counters & player kinematics refs
  const playerXRef = useRef(50);
  const playerBankRef = useRef(0);
  const playerRecoilRef = useRef(0);
  const movementRef = useRef({ left: false, right: false });
  const screenShakeRef = useRef(0);
  const warpBoostRef = useRef(0);
  const elapsedRef = useRef(0);

  const scoreRef = useRef(0);
  const weaponLevelRef = useRef(1);
  const currentWeaponRef = useRef<SpaceWeaponType>('machine');
  const missileCountRef = useRef(1);
  const currentWaveRef = useRef(1);
  const livesRef = useRef(3);
  const isPlayerDeadRef = useRef(false);
  const invincibleUntilRef = useRef(0);
  const activeTargetIdRef = useRef<number | 'missile' | SpaceWeaponType | null>(null);

  const lastShotTimeRef = useRef(0);
  const lastSpawnTimeRef = useRef(0);
  const lastBossFireTimeRef = useRef(0);
  const bossSpawnedRef = useRef(false);
  const enemiesSpawnedCountRef = useRef(0);
  const rocketAlternatorRef = useRef(0);
  const nextEntityIdRef = useRef(1);
  const timeoutsRef = useRef<number[]>([]);

  const clearScheduledTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timeoutsRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => clearScheduledTimeouts();
  }, [clearScheduledTimeouts]);

  useEffect(() => {
    activeTargetIdRef.current = activeTargetId;
  }, [activeTargetId]);

  // Helper to spawn crisp particle bursts in screen pixels
  const spawnBurst = useCallback(
    (
      normX: number,
      normY: number,
      count: number,
      color: string,
      options?: { speed?: number; size?: number; shards?: boolean; smoke?: boolean; shockwaveRadius?: number }
    ) => {
      const { width, height } = viewportRef.current;
      const px = (normX / 100) * width;
      const py = (normY / 100) * height;
      const baseSpeed = options?.speed ?? 190;
      const baseSize = options?.size ?? 3.4;

      // Cap total particles for rock-solid 60fps even at Lv70 Gatling/Rocket mayhem
      if (particlesRef.current.length > 360) {
        particlesRef.current.splice(0, particlesRef.current.length - 300);
      }

      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = baseSpeed * (0.25 + Math.random() * 0.95);
        particlesRef.current.push({
          x: px,
          y: py,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: baseSize * (0.6 + Math.random() * 0.8),
          life: 0.28 + Math.random() * 0.34,
          maxLife: 0.62,
          color: i % 4 === 0 ? '#ffffff' : color,
          kind: options?.shards && i % 3 === 0 ? 'shard' : 'spark',
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 10,
          drag: 0.94,
        });
      }

      if (options?.smoke) {
        for (let i = 0; i < 4; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 25 + Math.random() * 55;
          particlesRef.current.push({
            x: px,
            y: py,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: 10 + Math.random() * 10,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75,
            color: '#94a3b8',
            kind: 'smoke',
            drag: 0.96,
          });
        }
      }

      if (options?.shockwaveRadius && options.shockwaveRadius > 0) {
        shockwavesRef.current.push({
          x: px,
          y: py,
          radius: 8,
          maxRadius: options.shockwaveRadius,
          life: 0.42,
          maxLife: 0.42,
          color,
          lineWidth: 3.5,
        });
      }
    },
    []
  );

  const spawnFloatingText = useCallback((normX: number, normY: number, text: string, color: string) => {
    const { width, height } = viewportRef.current;
    floatingTextsRef.current.push({
      x: (normX / 100) * width,
      y: (normY / 100) * height - 12,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }, []);

  const showBanner = useCallback(
    (label: string) => {
      setWaveBanner(label);
      scheduleTimeout(() => {
        setWaveBanner((cur) => (cur === label ? null : cur));
      }, 2200);
    },
    [scheduleTimeout]
  );

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    spaceAudio.setMuted(next);
  };

  const startGame = () => {
    clearScheduledTimeouts();
    const startingLives = DIFFICULTY_CONFIG[difficulty].lives;

    scoreRef.current = 0;
    weaponLevelRef.current = 1;
    missileCountRef.current = 1;
    currentWeaponRef.current = 'machine';
    currentWaveRef.current = 1;
    livesRef.current = startingLives;
    playerXRef.current = 50;
    playerBankRef.current = 0;
    playerRecoilRef.current = 0;
    movementRef.current = { left: false, right: false };
    isPlayerDeadRef.current = false;
    invincibleUntilRef.current = 0;
    bossSpawnedRef.current = false;
    enemiesSpawnedCountRef.current = 0;
    rocketAlternatorRef.current = 0;
    screenShakeRef.current = 0;
    warpBoostRef.current = 0.85;
    lastShotTimeRef.current = 0;
    lastSpawnTimeRef.current = Date.now();
    lastBossFireTimeRef.current = Date.now();

    enemiesRef.current = [];
    projectilesRef.current = [];
    bossProjectilesRef.current = [];
    itemsRef.current = [];
    lasersRef.current = [];
    lightningsRef.current = [];
    particlesRef.current = [];
    shockwavesRef.current = [];
    floatingTextsRef.current = [];
    nukeStateRef.current = {
      active: false,
      phase: 'flight',
      x: 50,
      y: 100,
      shockwaveRadius: 0,
      flashOpacity: 0,
    };

    setScore(0);
    setWeaponLevel(1);
    setMissileCount(1);
    setCurrentWeapon('machine');
    setCurrentWave(1);
    setLives(startingLives);
    setWaveProgress(0);
    setBossHud(null);
    setIsPlayerDead(false);
    setNukeActiveHud(false);
    setActiveTargetId(null);
    setMissileTypedIndex(0);
    setMissileSentence(generateMissileCode());
    setWeaponWords({
      machine: generateWeaponCode(WEAPON_PREFIX_MAP.machine),
      minigun: generateWeaponCode(WEAPON_PREFIX_MAP.minigun),
      laser: generateWeaponCode(WEAPON_PREFIX_MAP.laser),
      electric: generateWeaponCode(WEAPON_PREFIX_MAP.electric),
      rocket: generateWeaponCode(WEAPON_PREFIX_MAP.rocket),
      bow: generateWeaponCode(WEAPON_PREFIX_MAP.bow),
    });

    setGameState('playing');
    if (initTypingTutorialForRun('expedition', difficulty, ['loot'])) {
      lastTutSigRef.current = '';
      setTutorialStep('move_ship');
      window.requestAnimationFrame(measureTutorialLayout);
    } else {
      setTutorialStep('none');
      showBanner(gameMode === 'campaign' ? 'WAVE 1 / 20' : 'WAVE 1 · SINH TỒN');
    }
  };

  const killPlayer = useCallback(() => {
    if (isPlayerDeadRef.current) return;

    const remainingLives = livesRef.current - 1;
    livesRef.current = remainingLives;
    setLives(remainingLives);

    isPlayerDeadRef.current = true;
    setIsPlayerDead(true);
    screenShakeRef.current = 14;

    spaceAudio.playPlayerHit();
    spawnBurst(playerXRef.current, PLAYER_Y, 34, '#38bdf8', {
      speed: 280,
      size: 4.5,
      shards: true,
      smoke: true,
      shockwaveRadius: 110,
    });

    if (remainingLives < 0) {
      scheduleTimeout(() => {
        setGameState('gameover');
      }, 950);
      return;
    }

    // Weapon level penalty on death
    const curLv = weaponLevelRef.current;
    const nextLv = curLv >= 10 ? curLv - 5 : curLv >= 5 ? curLv - 2 : Math.max(1, curLv - 1);
    weaponLevelRef.current = nextLv;
    setWeaponLevel(nextLv);

    // Respawn after 2s with 3s shield invincibility
    scheduleTimeout(() => {
      if (livesRef.current < 0) return;
      isPlayerDeadRef.current = false;
      setIsPlayerDead(false);
      invincibleUntilRef.current = Date.now() + 3000;
      spawnFloatingText(playerXRef.current, PLAYER_Y - 5, 'KHIÊN BẢO VỆ 3s', '#38bdf8');
    }, 2000);
  }, [scheduleTimeout, spawnBurst, spawnFloatingText]);

  const togglePause = useCallback(() => {
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const launchMissile = useCallback(() => {
    if (missileCountRef.current <= 0 || nukeStateRef.current.active) return;
    nukeStateRef.current = {
      active: true,
      phase: 'flight',
      x: playerXRef.current,
      y: PLAYER_Y,
      shockwaveRadius: 0,
      flashOpacity: 0,
    };
    missileCountRef.current = Math.max(0, missileCountRef.current - 1);
    setMissileCount(missileCountRef.current);
    setNukeActiveHud(true);
    setActiveTargetId(null);
    setMissileTypedIndex(0);
    setMissileSentence(generateMissileCode());
    spaceAudio.playWeaponShot('rocket');
  }, []);

  const collectItem = useCallback(
    (item: SpaceLootItem) => {
      scoreRef.current += 50;
      setScore(scoreRef.current);

      if (item.type === 'upgrade') {
        const nextLv = Math.min(weaponLevelRef.current + 1, 70);
        weaponLevelRef.current = nextLv;
        setWeaponLevel(nextLv);
        spawnBurst(item.x, item.y, 16, '#facc15', { speed: 150, shockwaveRadius: 48 });
        spawnFloatingText(item.x, item.y, `VŨ KHÍ LV.${nextLv}`, '#fde047');
        spaceAudio.playCollect('upgrade');
      } else if (item.type === 'missile') {
        missileCountRef.current += 1;
        setMissileCount(missileCountRef.current);
        spawnBurst(item.x, item.y, 16, '#fb7185', { speed: 150, shockwaveRadius: 48 });
        spawnFloatingText(item.x, item.y, '+1 TÊN LỬA', '#fda4af');
        spaceAudio.playCollect('missile');
      } else {
        livesRef.current += 1;
        setLives(livesRef.current);
        spawnBurst(item.x, item.y, 16, '#34d399', { speed: 150, shockwaveRadius: 48 });
        spawnFloatingText(item.x, item.y, '+1 MẠNG', '#6ee7b7');
        spaceAudio.playCollect('health');
      }

      setActiveTargetId(null);
      itemsRef.current = itemsRef.current.filter((i) => i.id !== item.id);
      if (tutStepRef.current === 'loot_word') {
        markTypingFeatureSeen('expedition', 'loot');
        setTutorialStep('none');
        lastSpawnTimeRef.current = Date.now();
      }
    },
    [measureTutorialLayout, setTutorialStep, spawnBurst, spawnFloatingText]
  );

  // Canvas DPI ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      viewportRef.current = { width: w, height: h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Main 60FPS Canvas Animation & Physics Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const checkAndSpawnLoot = (x: number, y: number, enemyType: string) => {
      if (enemyType !== 'ship' && enemyType !== 'boss') return;
      let itemType: 'health' | 'upgrade' | 'missile' | null = null;
      const rand = Math.random();
      if (enemyType === 'boss') {
        itemType = Math.random() > 0.5 ? 'upgrade' : 'missile';
      } else {
        if (rand < 0.05) itemType = 'missile';
        else if (rand < 0.06) itemType = 'health';
        else if (rand < 0.35) itemType = 'upgrade';
      }

      if (itemType) {
        itemsRef.current.push({
          id: nextEntityIdRef.current++,
          word: generateRandomWord(),
          type: itemType,
          x: Math.max(12, Math.min(88, x)),
          y,
          typedIndex: 0,
          phase: Math.random() * Math.PI * 2,
        });
        if (!hasSeenTypingFeature('expedition', 'loot') && tutStepRef.current === 'none') {
          lastTutSigRef.current = '';
          setTutorialStep('loot_word');
          window.requestAnimationFrame(measureTutorialLayout);
        }
      }
    };

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const step = dt * 60; // Normalized to 60fps baseline
      elapsedRef.current += dt;

      const { width, height } = viewportRef.current;

      // Always drift cosmic backdrop smoothly (except when paused)
      if (gameState !== 'paused') {
        updateSpaceBackdrop(starsRef.current, nebulaeRef.current, dt, warpBoostRef.current);
        if (warpBoostRef.current > 0) {
          warpBoostRef.current = Math.max(0, warpBoostRef.current - dt * 0.85);
        }
      }

      if (gameState === 'playing') {
        const now = Date.now();
        let scoreAdd = 0;

        // Smooth decay of camera shake & ship recoil
        if (screenShakeRef.current > 0) {
          screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 36);
        }
        if (playerRecoilRef.current > 0) {
          playerRecoilRef.current = Math.max(0, playerRecoilRef.current - dt * 7);
        }

        // 0. PLAYER KINEMATICS + BANKING TILT
        let targetBank = 0;
        if (movementRef.current.left) {
          playerXRef.current = Math.max(5, playerXRef.current - 0.55 * step);
          targetBank = -1;
        }
        if (movementRef.current.right) {
          playerXRef.current = Math.min(95, playerXRef.current + 0.55 * step);
          targetBank = 1;
        }
        playerBankRef.current += (targetBank - playerBankRef.current) * Math.min(1, dt * 11);
        const currentPlayerX = playerXRef.current;

        let currentEnemies = enemiesRef.current;
        let currentProjs = projectilesRef.current;
        let newBossProjectiles = bossProjectilesRef.current;

        // --- NUKE LOGIC ---
        const nuke = nukeStateRef.current;
        if (nuke.active) {
          if (nuke.phase === 'flight') {
            nuke.y -= 0.85 * step;
            // Trail smoke behind warhead
            if (Math.random() < 0.7) {
              particlesRef.current.push({
                x: (nuke.x / 100) * width + (Math.random() - 0.5) * 10,
                y: (nuke.y / 100) * height + 36,
                vx: (Math.random() - 0.5) * 28,
                vy: 60 + Math.random() * 45,
                size: 8 + Math.random() * 6,
                life: 0.45,
                maxLife: 0.45,
                color: '#cbd5e1',
                kind: 'smoke',
                drag: 0.96,
              });
            }
            if (nuke.y <= 50) {
              nuke.phase = 'explosion';
              nuke.shockwaveRadius = 2;
              nuke.flashOpacity = 1;
              screenShakeRef.current = 20;
              spaceAudio.playExplosion('nuke');
              spawnBurst(50, 50, 48, '#fb923c', { speed: 420, size: 5.5, shards: true });

              newBossProjectiles = [];
              bossProjectilesRef.current = [];

              currentEnemies = currentEnemies.filter((e) => {
                if (e.type === 'boss') {
                  e.hp -= 200;
                  e.hitFlash = 1;
                  if (e.hp <= 0) {
                    scoreAdd += e.isFinalBoss ? 5000 : 500;
                    spawnBurst(e.x, e.y, 44, '#f97316', {
                      speed: 320,
                      size: 5,
                      shards: true,
                      smoke: true,
                      shockwaveRadius: 140,
                    });
                    checkAndSpawnLoot(e.x, e.y, e.type);
                    return false;
                  }
                  return true;
                }
                scoreAdd += 10;
                spawnBurst(e.x, e.y, 16, '#38bdf8', { speed: 220, shards: true });
                checkAndSpawnLoot(e.x, e.y, e.type);
                return false;
              });
            }
          } else {
            nuke.shockwaveRadius += 4.1 * step;
            if (nuke.flashOpacity > 0) nuke.flashOpacity = Math.max(0, nuke.flashOpacity - 0.03 * step);
            if (nuke.shockwaveRadius > 155) {
              nuke.active = false;
              setNukeActiveHud(false);
            }
          }
        }

        const isNukeActive = nuke.active;
        const isNukeExploding = nuke.active && nuke.phase === 'explosion';

        // 1. WAVE & BOSS LOGIC
        const bossActive = currentEnemies.some((e) => e.type === 'boss');
        const spawnedCount = enemiesSpawnedCountRef.current;

        if (!bossSpawnedRef.current && !bossActive && spawnedCount >= BOSS_SPAWN_THRESHOLD) {
          const wave = currentWaveRef.current;
          const isFinalBoss = gameMode === 'campaign' && wave === 20;
          let bossHp = Math.floor(300 * Math.pow(1.1, wave - 1));
          let bossSpeed = 0.05;
          if (isFinalBoss) {
            bossHp = 10000;
            bossSpeed = 0.08;
          } else if (gameMode === 'survival') {
            bossHp = Math.floor(300 * Math.pow(1.15, wave - 1));
          }

          currentEnemies.push({
            id: nextEntityIdRef.current++,
            type: 'boss',
            x: 50,
            y: -14,
            hp: bossHp,
            maxHp: bossHp,
            speed: bossSpeed,
            isFinalBoss,
            targetX: 50,
            targetY: 22,
            hitFlash: 0,
          });
          bossSpawnedRef.current = true;
          spaceAudio.playBossWarning();
          showBanner(isFinalBoss ? 'CẢNH BÁO: TRÙM CUỐI XUẤT HIỆN!' : `CẢNH BÁO: BOSS WAVE ${wave}!`);
        }

        // Advance wave when Boss is defeated
        if (bossSpawnedRef.current && !bossActive) {
          if (gameMode === 'campaign' && currentWaveRef.current === 20) {
            enemiesRef.current = [];
            setBossHud(null);
            setGameState('victory');
            return;
          } else {
            const nextWave = currentWaveRef.current + 1;
            currentWaveRef.current = nextWave;
            setCurrentWave(nextWave);
            bossSpawnedRef.current = false;
            enemiesSpawnedCountRef.current = 0;
            warpBoostRef.current = 1.0;
            showBanner(gameMode === 'campaign' ? `WAVE ${nextWave} / 20` : `WAVE ${nextWave}`);
          }
        }

        // 2. NORMAL ENEMY SPAWN (paused while opening tutorial is active)
        if (tutStepRef.current === 'none' && !isNukeActive && !bossActive && spawnedCount < BOSS_SPAWN_THRESHOLD) {
          const diffConfig = DIFFICULTY_CONFIG[difficulty];
          const baseInterval = Math.max(500, 2000 - currentWaveRef.current * 100);
          const spawnInterval = baseInterval * diffConfig.spawnRateMult;

          if (now - lastSpawnTimeRef.current > spawnInterval) {
            const isAsteroid = Math.random() > 0.7;
            const hpMult = diffConfig.enemyHpMult + currentWaveRef.current * 0.1;
            const baseHp = isAsteroid ? 15 : 10;

            currentEnemies.push({
              id: nextEntityIdRef.current++,
              type: isAsteroid ? 'asteroid' : 'ship',
              x: Math.random() * 82 + 9,
              y: -8,
              hp: baseHp * hpMult,
              maxHp: baseHp * hpMult,
              speed: isAsteroid ? 0.05 : 0.1,
              hitFlash: 0,
              rotation: Math.random() * Math.PI * 2,
              rotSpeed: (Math.random() - 0.5) * 1.4,
              seed: Math.random() * 1000,
              wobblePhase: Math.random() * Math.PI * 2,
            });
            enemiesSpawnedCountRef.current++;
            lastSpawnTimeRef.current = now;
          }
        }

        // 3. WEAPON FIRE LOGIC
        const weapon = currentWeaponRef.current;
        const level = weaponLevelRef.current;
        const canShoot = !isPlayerDeadRef.current;

        let fireRate = 500;
        if (weapon === 'machine') fireRate = Math.max(150, 400 - level * 20);
        if (weapon === 'minigun') fireRate = 1000 / (10 + level);
        if (weapon === 'laser') fireRate = 2200;
        if (weapon === 'rocket') fireRate = level >= 20 ? 350 : 2000;
        if (weapon === 'bow') {
          fireRate = level >= 70 ? 300 : Math.max(600, 1500 - level * 15);
        }
        if (weapon === 'electric') fireRate = 0;

        let projColor = '';
        let projScaleMult = 1;
        if (level >= 70) {
          projColor = `hsl(${(now / 5) % 360}, 100%, 60%)`;
          projScaleMult = 3.0;
        } else if (level >= 60) {
          projColor = '#000000';
          projScaleMult = 2.5;
        } else if (level >= 50) {
          projColor = '#92400e';
          projScaleMult = 2.0;
        } else if (level >= 40) {
          projColor = '#ef4444';
          projScaleMult = 1.5;
        }

        // -- ELECTRIC CONTINUOUS CHAIN LIGHTNING --
        if (canShoot && !isNukeActive && weapon === 'electric') {
          let electricColor = '#e0f2fe';
          let electricWidth = level < 10 ? 0.8 + level * 0.4 : 4.4 + (level - 10) * 0.1;
          let chainCount = 2;
          if (level >= 10) {
            electricColor = '#22d3ee';
            chainCount = 4;
          }
          if (level >= 20) {
            electricColor = '#a855f7';
            chainCount = 8;
          }
          if (level >= 30) chainCount = 10;
          if (level >= 40) {
            electricColor = '#ef4444';
            chainCount = 12;
            electricWidth *= 1.5;
          }
          if (level >= 50) {
            electricColor = '#d97706';
            chainCount = 16;
            electricWidth *= 2.0;
          }
          if (level >= 60) {
            electricColor = '#000000';
            chainCount = 20;
            electricWidth *= 2.5;
          }
          if (level >= 70) {
            electricColor = `hsl(${(now / 5) % 360}, 100%, 60%)`;
            chainCount = 30;
            electricWidth *= 3.0;
          }

          const dmgPerFrame = (0.03 + level * 0.01) * step;
          const targets: SpaceEnemy[] = [];
          const remaining = [...currentEnemies];
          let currentSource = { x: currentPlayerX, y: PLAYER_Y - 3 };

          for (let i = 0; i < chainCount; i++) {
            let closest: SpaceEnemy | null = null;
            let minDist = Infinity;
            let closestIdx = -1;
            for (let idx = 0; idx < remaining.length; idx++) {
              const e = remaining[idx];
              if (e.y < 0 || e.y > 105) continue;
              const d = (e.x - currentSource.x) ** 2 + (e.y - currentSource.y) ** 2;
              if (d < minDist) {
                minDist = d;
                closest = e;
                closestIdx = idx;
              }
            }
            if (closest) {
              targets.push(closest);
              remaining.splice(closestIdx, 1);
              currentSource = { x: closest.x, y: closest.y };
            } else {
              break;
            }
          }

          const newLightnings: SpaceVisualLightning[] = [];
          let prevPt = { x: currentPlayerX, y: PLAYER_Y - 3 };
          if (targets.length > 0) spaceAudio.playWeaponShot('electric');

          targets.forEach((t) => {
            t.hp -= dmgPerFrame;
            t.hitFlash = Math.max(t.hitFlash || 0, 0.35);
            newLightnings.push({
              id: nextEntityIdRef.current++,
              points: generateLightningPoints(prevPt.x, prevPt.y, t.x, t.y),
              opacity: 1,
              color: electricColor,
              width: electricWidth,
            });
            prevPt = { x: t.x, y: t.y };
            if (Math.random() > 0.78) {
              spawnBurst(t.x, t.y, 2, electricColor === '#000000' ? '#e2e8f0' : electricColor, {
                speed: 120,
                size: 2.2,
              });
            }
          });
          lightningsRef.current = newLightnings;
        } else {
          lightningsRef.current = [];
        }

        // -- DISCRETE WEAPONS --
        if (canShoot && !isNukeActive && weapon !== 'electric' && now - lastShotTimeRef.current > fireRate) {
          playerRecoilRef.current = weapon === 'laser' ? 0.9 : weapon === 'rocket' ? 0.75 : 0.38;
          spaceAudio.playWeaponShot(weapon);

          if (weapon === 'minigun') {
            const damage = 0.5 + level * 0.05;
            const speed = 4.5;
            let maxSpread = Math.max(5, 50 - level * 2);
            if (level >= 50) maxSpread = 2;

            let bulletCount = 1;
            if (level >= 10) bulletCount = 2;
            if (level >= 20) bulletCount = 3;
            if (level >= 30) bulletCount = 4;
            if (level >= 40) bulletCount = 5;
            if (level >= 50) bulletCount = 6;
            if (level >= 60) bulletCount = 8;
            if (level >= 70) bulletCount = 12;

            for (let i = 0; i < bulletCount; i++) {
              const angleRad = ((Math.random() - 0.5) * 2 * maxSpread * Math.PI) / 180;
              currentProjs.push({
                id: nextEntityIdRef.current++,
                type: 'bullet',
                x: currentPlayerX,
                y: PLAYER_Y - 4,
                vx: Math.sin(angleRad) * speed * 0.5,
                vy: -Math.cos(angleRad) * speed,
                speed,
                isHoming: false,
                damage,
                blastRadius: 0,
                scale: 0.38 * projScaleMult,
                color: projColor || '#facc15',
                trail: [],
              });
            }
          } else if (weapon === 'machine') {
            const bulletSpeed = 1.8;
            let offsets = [0];
            if (level >= 5 && level < 10) offsets = [-2, 0, 2];
            else if (level >= 10 && level < 40) offsets = [-3, -1, 1, 3];
            else if (level >= 40 && level < 50) offsets = [-4, -2, 0, 2, 4];
            else if (level >= 50 && level < 60) offsets = [-6, -4, -2, 0, 2, 4, 6];
            else if (level >= 60 && level < 70) offsets = [-8, -6, -4, -2, 0, 2, 4, 6, 8];
            else if (level >= 70) offsets = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10];

            const isHoming = level >= 20;
            const dmg = 1 + level * 0.1;

            offsets.forEach((off) => {
              currentProjs.push({
                id: nextEntityIdRef.current++,
                type: 'bullet',
                x: currentPlayerX + off,
                y: PLAYER_Y - 4,
                vx: off * 0.15,
                vy: -bulletSpeed,
                speed: bulletSpeed,
                isHoming,
                damage: dmg,
                blastRadius: 0,
                scale: 1 * projScaleMult,
                color: projColor || '#38bdf8',
                trail: [],
              });
            });
          } else if (weapon === 'laser') {
            let laserWidth = 0.45 + level * 0.05;
            let laserColor = '#f43f5e';
            let damage = 10 + level * 5;

            if (level >= 20) {
              laserWidth = 1.3;
              laserColor = '#a855f7';
              damage = 100;
            }
            if (level >= 30) damage = 150;
            if (level >= 40) {
              laserWidth = 2.0;
              laserColor = '#ef4444';
              damage = 200;
            }
            if (level >= 50) {
              laserWidth = 3.0;
              laserColor = '#d97706';
              damage = 300;
            }
            if (level >= 60) {
              laserWidth = 4.0;
              laserColor = '#000000';
              damage = 500;
            }
            if (level >= 70) {
              laserWidth = 6.0;
              laserColor = `hsl(${(now / 5) % 360}, 100%, 60%)`;
              damage = 1000;
            }

            lasersRef.current.push({
              id: nextEntityIdRef.current++,
              x: currentPlayerX,
              width: laserWidth,
              opacity: 1.0,
              color: laserColor,
            });
            screenShakeRef.current = Math.max(screenShakeRef.current, 5);

            const hitWidth = level >= 20 ? 8 : 4.5;
            currentEnemies.forEach((e) => {
              if (Math.abs(e.x - currentPlayerX) < hitWidth) {
                e.hp -= damage;
                e.hitFlash = 1;
                spawnBurst(e.x, e.y, 10, laserColor === '#000000' ? '#c084fc' : laserColor, {
                  speed: 200,
                  size: 3.5,
                });
              }
            });
          } else if (weapon === 'rocket') {
            const rocketSpeed = 0.65;
            const rocketDamage = 5 + level * 0.5;
            const baseScale = 1.2 * projScaleMult;
            let baseRadius = 35 * projScaleMult;
            if (level >= 20) baseRadius = 60 * projScaleMult;
            if (level >= 30) baseRadius = 80 * projScaleMult;
            if (level >= 60) baseRadius = 120 * projScaleMult;

            const configs: Array<{ off: number; scale: number; dmg: number; rad: number; vx: number }> = [];
            if (level >= 70) {
              configs.push({ off: -8, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.2 });
              configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.1 });
              configs.push({ off: 0, scale: 1.5 * projScaleMult, dmg: rocketDamage * 1.5, rad: baseRadius * 1.5, vx: 0 });
              configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.1 });
              configs.push({ off: 8, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.2 });
            } else if (level >= 20) {
              const cycle = rocketAlternatorRef.current;
              if (level >= 30) {
                const mode = cycle % 3;
                if (mode === 0) configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.15 });
                else if (mode === 1) configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.15 });
                else configs.push({ off: 0, scale: 1.6 * projScaleMult, dmg: rocketDamage * 1.5, rad: baseRadius * 1.5, vx: 0 });
              } else {
                const mode = cycle % 2;
                configs.push({ off: mode === 0 ? -3 : 3, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0 });
              }
              rocketAlternatorRef.current++;
            } else {
              if (level >= 10) {
                configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.15 });
                configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.15 });
              } else {
                configs.push({ off: 0, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0 });
              }
            }

            configs.forEach((cfg) => {
              currentProjs.push({
                id: nextEntityIdRef.current++,
                type: 'rocket',
                x: currentPlayerX + cfg.off,
                y: PLAYER_Y - 4,
                vx: cfg.vx,
                vy: -rocketSpeed,
                speed: rocketSpeed,
                isHoming: true,
                damage: cfg.dmg,
                blastRadius: cfg.rad,
                scale: cfg.scale,
                color: projColor || '#fb923c',
                trail: [],
              });
            });
          } else if (weapon === 'bow') {
            let arrowColor = '#fbbf24';
            let arrowScale = 0.65 * projScaleMult;
            if (level >= 30) {
              arrowColor = '#c084fc';
              arrowScale = 0.85 * projScaleMult;
            }
            if (level >= 40) {
              arrowColor = '#000000';
              arrowScale = 1.0 * projScaleMult;
            }

            if (level >= 70) {
              const speed = 0.85;
              const angle = -Math.PI / 2;
              currentProjs.push({
                id: nextEntityIdRef.current++,
                type: 'arrow',
                x: currentPlayerX,
                y: PLAYER_Y - 3,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                speed,
                isHoming: true,
                damage: 20 + level * 2,
                blastRadius: 0,
                scale: 1.2 * projScaleMult,
                rotation: angle,
                pierceLeft: 9999,
                ignoredIds: [],
                hitCooldowns: {},
                color: '#000000',
                isUltimate: true,
                trail: [],
              });
            } else {
              let arrowCount = 1;
              if (level >= 5) arrowCount = 2;
              if (level >= 10) arrowCount = 3;
              if (level >= 20) arrowCount = 5;

              const speed = 0.42;
              const arrowDamage = 3 + level;
              const basePierce = 1 + Math.floor(level / 5);
              const spreadAngle = 0.1;
              const startAngle = -Math.PI / 2 - ((arrowCount - 1) * spreadAngle) / 2;

              for (let i = 0; i < arrowCount; i++) {
                const angle = startAngle + i * spreadAngle;
                const isCenter = arrowCount % 2 !== 0 && i === Math.floor(arrowCount / 2);
                const thisScale = level >= 10 && isCenter ? arrowScale * 1.45 : arrowScale;
                currentProjs.push({
                  id: nextEntityIdRef.current++,
                  type: 'arrow',
                  x: currentPlayerX,
                  y: PLAYER_Y - 3,
                  vx: Math.cos(angle) * speed,
                  vy: Math.sin(angle) * speed,
                  speed,
                  isHoming: true,
                  damage: arrowDamage,
                  blastRadius: 0,
                  scale: thisScale,
                  rotation: angle,
                  pierceLeft: basePierce,
                  ignoredIds: [],
                  color: arrowColor,
                  trail: [],
                });
              }
            }
          }

          lastShotTimeRef.current = now;
        }

        // 4. PROJECTILE PHYSICS & TRAILS
        currentProjs = currentProjs.filter((p) => {
          if (p.isHoming) {
            let closestEnemy: SpaceEnemy | null = null;
            let minDist = Infinity;
            const isUlt = p.isUltimate;

            for (let i = 0; i < currentEnemies.length; i++) {
              const e = currentEnemies[i];
              if (!isUlt && p.ignoredIds?.includes(e.id)) continue;
              if (isUlt && p.hitCooldowns && p.hitCooldowns[e.id] && now - p.hitCooldowns[e.id] < 500) continue;
              const dSq = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
              if (dSq < minDist && e.y > 0 && e.y < 90) {
                minDist = dSq;
                closestEnemy = e;
              }
            }

            if (closestEnemy && minDist < 3200) {
              const dx = closestEnemy.x - p.x;
              const dy = closestEnemy.y - p.y;
              const dist = Math.max(0.01, Math.sqrt(minDist));
              let steer = 0.2;
              if (p.type === 'arrow') steer = 0.055;
              if (p.type === 'rocket') steer = 0.085;
              if (isUlt) steer = 0.4;
              const k = Math.min(1, steer * step);
              p.vx = p.vx * (1 - k) + (dx / dist) * p.speed * k;
              p.vy = p.vy * (1 - k) + (dy / dist) * p.speed * k;
              if (p.type === 'arrow') p.rotation = Math.atan2(p.vy, p.vx);
            }
          }

          if (p.trail) {
            p.trail.push({ x: p.x, y: p.y });
            const maxTrail = p.type === 'arrow' ? 8 : p.type === 'rocket' ? 7 : 3;
            if (p.trail.length > maxTrail) p.trail.shift();
          }

          p.x += p.vx * step;
          p.y += p.vy * step;

          return p.y > -10 && p.y < 105 && p.x > -2 && p.x < 102;
        });

        // 5. ENEMY & BOSS PHYSICS
        const isInvincibleNow = now < invincibleUntilRef.current;
        currentEnemies = currentEnemies.filter((e) => {
          if (e.hitFlash && e.hitFlash > 0) {
            e.hitFlash = Math.max(0, e.hitFlash - dt * 5.5);
          }

          if (e.type === 'boss') {
            let tx = e.targetX ?? 50;
            let ty = e.targetY ?? 22;
            const dx = tx - e.x;
            const dy = ty - e.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 2) {
              tx = 14 + Math.random() * 72;
              ty = 12 + Math.random() * 28;
            } else {
              const moveSpeed = e.speed * 4 * step;
              e.x += (dx / dist) * moveSpeed;
              e.y += (dy / dist) * moveSpeed;
            }
            e.targetX = tx;
            e.targetY = ty;

            // Boss Firing
            const fireInterval = e.isFinalBoss ? 1200 : 2000;
            if (!isNukeActive && now - lastBossFireTimeRef.current > fireInterval) {
              const distToPlayerX = currentPlayerX - e.x;
              const distToPlayerY = PLAYER_Y - e.y;
              const distToPlayer = Math.max(1, Math.sqrt(distToPlayerX ** 2 + distToPlayerY ** 2));
              const attackType = Math.random();
              const isFinal = !!e.isFinalBoss;

              if (attackType < 0.34) {
                const orbSpeed = isFinal ? 1.0 : 0.8;
                newBossProjectiles.push({
                  id: nextEntityIdRef.current++,
                  type: 'orb',
                  x: e.x,
                  y: e.y + 9,
                  vx: (distToPlayerX / distToPlayer) * orbSpeed,
                  vy: (distToPlayerY / distToPlayer) * orbSpeed,
                  isFinal,
                });
                if (isFinal) {
                  [-0.22, 0.22].forEach((spread) => {
                    newBossProjectiles.push({
                      id: nextEntityIdRef.current++,
                      type: 'orb',
                      x: e.x,
                      y: e.y + 9,
                      vx: (distToPlayerX / distToPlayer + spread) * orbSpeed,
                      vy: (distToPlayerY / distToPlayer) * orbSpeed,
                      isFinal,
                    });
                  });
                }
              } else if (attackType < 0.67) {
                const count = isFinal ? 4 : 2;
                for (let i = 0; i < count; i++) {
                  const side = i % 2 === 0 ? 1 : -1;
                  newBossProjectiles.push({
                    id: nextEntityIdRef.current++,
                    type: 'missile',
                    x: e.x + side * 8,
                    y: e.y + 6,
                    vx: (Math.random() - 0.5) * 0.45,
                    vy: 0.6,
                    curve: (Math.random() * 0.09 + 0.05) * side,
                    isFinal,
                  });
                }
              } else {
                const count = isFinal ? 3 : 1;
                for (let i = 0; i < count; i++) {
                  newBossProjectiles.push({
                    id: nextEntityIdRef.current++,
                    type: 'bomb',
                    x: isFinal ? e.x + (i - 1) * 14 : e.x,
                    y: e.y + 9,
                    vx: 0,
                    vy: 0.3,
                    isFinal,
                  });
                }
              }
              lastBossFireTimeRef.current = now;
            }
            return true;
          }

          // Normal Enemy & Asteroid movement
          e.y += e.speed * step;
          if (e.type === 'asteroid') {
            e.rotation = (e.rotation || 0) + (e.rotSpeed || 0.7) * dt;
          }

          // Player Collision (paused during tutorial)
          if (tutStepRef.current === 'none' && !isPlayerDeadRef.current && !isInvincibleNow) {
            const d = Math.sqrt((e.x - currentPlayerX) ** 2 + (e.y - PLAYER_Y) ** 2);
            if (d < 5.5) {
              killPlayer();
              spawnBurst(e.x, e.y, 18, '#ef4444', { speed: 220, shards: true });
              return false;
            }
          }

          return e.y < 108;
        });

        // --- BOSS PROJECTILE PHYSICS & COLLISIONS ---
        newBossProjectiles = newBossProjectiles.filter((b) => {
          if (b.type === 'missile' && b.curve) {
            b.vx += Math.sin(now / 200) * b.curve * step;
          }
          b.x += b.vx * step;
          b.y += b.vy * step;

          if (b.y >= 105 || b.x <= 0 || b.x >= 100) return false;

          const hitRadius = b.type === 'bomb' ? 7 : 4.8;
          if (tutStepRef.current === 'none' && !isPlayerDeadRef.current && !isInvincibleNow) {
            const d = Math.sqrt((b.x - currentPlayerX) ** 2 + (b.y - PLAYER_Y) ** 2);
            if (d < hitRadius) {
              killPlayer();
              return false;
            }
          }
          return true;
        });

        // 6. COLLISIONS
        if (!isNukeExploding) {
          lasersRef.current = lasersRef.current.filter((l) => {
            l.opacity -= 0.042 * step;
            return l.opacity > 0;
          });

          currentEnemies = currentEnemies.filter((e) => {
            let hits = 0;
            const hitbox = e.type === 'boss' ? 16 : e.type === 'asteroid' ? 5.5 : 4.8;

            currentProjs = currentProjs.filter((p) => {
              const dist = Math.sqrt((p.x - e.x) ** 2 + (p.y - e.y) ** 2);
              if (dist >= hitbox) return true;

              e.hitFlash = 1;

              if (p.type === 'arrow') {
                if (p.isUltimate) {
                  if (!p.hitCooldowns) p.hitCooldowns = {};
                  if (p.hitCooldowns[e.id] && now - p.hitCooldowns[e.id] < 500) return true;
                  p.hitCooldowns[e.id] = now;
                  e.hp -= p.damage;
                  spawnBurst(p.x, p.y, 8, '#c084fc', { speed: 170, size: 3 });
                  return true;
                }
                if (p.ignoredIds && p.ignoredIds.includes(e.id)) return true;
                e.hp -= p.damage;
                spawnBurst(p.x, p.y, 6, p.color === '#000000' ? '#e2e8f0' : p.color || '#fbbf24', {
                  speed: 150,
                  size: 2.6,
                });
                if (p.pierceLeft && p.pierceLeft > 0) {
                  p.pierceLeft--;
                  if (!p.ignoredIds) p.ignoredIds = [];
                  p.ignoredIds.push(e.id);
                  return true;
                }
                return false;
              }

              if (p.type === 'bullet') {
                hits += p.damage;
                spawnBurst(p.x, p.y, 4, p.color === '#000000' ? '#e2e8f0' : p.color || '#38bdf8', {
                  speed: 130,
                  size: 2.3,
                });
                return false;
              }

              // ROCKET AOE DETONATION
              hits += p.damage;
              spaceAudio.playExplosion('medium');
              screenShakeRef.current = Math.max(screenShakeRef.current, 6);
              const blastPx = Math.min(220, (p.blastRadius / 100) * width * 0.55);
              spawnBurst(p.x, p.y, 20, '#fb923c', {
                speed: 240,
                size: 3.8,
                smoke: true,
                shockwaveRadius: blastPx,
              });

              currentEnemies.forEach((splashEnemy) => {
                if (splashEnemy.id === e.id) return;
                const splashDist = Math.sqrt((splashEnemy.x - p.x) ** 2 + (splashEnemy.y - p.y) ** 2);
                if (splashDist < p.blastRadius) {
                  splashEnemy.hp -= p.damage * 0.5;
                  splashEnemy.hitFlash = 0.8;
                }
              });
              return false;
            });

            e.hp -= hits;

            if (e.hp <= 0) {
              const pts = e.type === 'boss' ? (e.isFinalBoss ? 5000 : 500) : 10;
              scoreAdd += pts;
              if (e.type === 'boss') {
                spaceAudio.playExplosion('boss');
                screenShakeRef.current = 18;
                spawnBurst(e.x, e.y, 50, e.isFinalBoss ? '#ef4444' : '#c084fc', {
                  speed: 340,
                  size: 5,
                  shards: true,
                  smoke: true,
                  shockwaveRadius: 170,
                });
                spawnFloatingText(e.x, e.y, `+${pts}`, '#fde047');
              } else {
                spaceAudio.playExplosion('small');
                spawnBurst(e.x, e.y, 14, e.type === 'asteroid' ? '#f59e0b' : '#fb7185', {
                  speed: 200,
                  size: 3.4,
                  shards: true,
                  shockwaveRadius: 34,
                });
              }
              checkAndSpawnLoot(e.x, e.y, e.type);
              return false;
            }
            return true;
          });
        }

        // 7. LOOT MOVEMENT (float calmly around center while teaching loot typing)
        itemsRef.current = itemsRef.current.filter((item) => {
          if (tutStepRef.current === 'loot_word') {
            if (item.y < 36) item.y = Math.min(36, item.y + 0.055 * step);
            else item.y = 36 + Math.sin(elapsedRef.current * 2.2) * 1.4;
            return true;
          }
          item.y += 0.055 * step;
          if (item.y >= 104) {
            if (activeTargetIdRef.current === item.id) {
              setActiveTargetId(null);
            }
            return false;
          }
          return true;
        });

        // 8. PARTICLE, SHOCKWAVE & FLOATING TEXT UPDATES
        particlesRef.current = particlesRef.current.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.drag) {
            const d = Math.pow(pt.drag, step);
            pt.vx *= d;
            pt.vy *= d;
          }
          if (pt.rotSpeed) pt.rotation = (pt.rotation || 0) + pt.rotSpeed * dt;
          pt.life -= dt;
          return pt.life > 0;
        });

        shockwavesRef.current = shockwavesRef.current.filter((sw) => {
          sw.life -= dt;
          return sw.life > 0;
        });

        floatingTextsRef.current = floatingTextsRef.current.filter((ft) => {
          ft.y -= 34 * dt;
          ft.life -= dt;
          return ft.life > 0;
        });

        enemiesRef.current = currentEnemies;
        projectilesRef.current = currentProjs;
        bossProjectilesRef.current = newBossProjectiles;

        if (scoreAdd > 0) {
          scoreRef.current += scoreAdd;
        }

        // Throttled HUD sync (~12Hz) so React never bottlenecks 60fps canvas rendering
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          setScore(scoreRef.current);
          setWaveProgress(Math.min(BOSS_SPAWN_THRESHOLD, enemiesSpawnedCountRef.current));
          const activeBoss = currentEnemies.find((e) => e.type === 'boss');
          if (activeBoss) {
            setBossHud({
              hp: Math.max(0, Math.ceil(activeBoss.hp)),
              maxHp: Math.ceil(activeBoss.maxHp),
              isFinal: !!activeBoss.isFinalBoss,
            });
          } else {
            setBossHud((prev) => (prev ? null : prev));
          }
          if (tutStepRef.current !== 'none') {
            measureTutorialLayout();
          }
        }
      }

      // Render Canvas Frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderSpaceExpeditionScene(ctx, {
          width,
          height,
          elapsed: elapsedRef.current,
          playerX: playerXRef.current,
          playerY: PLAYER_Y,
          playerBank: playerBankRef.current,
          playerRecoil: playerRecoilRef.current,
          weapon: currentWeaponRef.current,
          weaponLevel: weaponLevelRef.current,
          isPlayerDead: isPlayerDeadRef.current,
          isPlayerInvincible: Date.now() < invincibleUntilRef.current,
          activeTargetItemId: typeof activeTargetIdRef.current === 'number' ? activeTargetIdRef.current : null,
          enemies: enemiesRef.current,
          projectiles: projectilesRef.current,
          bossProjectiles: bossProjectilesRef.current,
          items: itemsRef.current,
          lasers: lasersRef.current,
          lightnings: lightningsRef.current,
          particles: particlesRef.current,
          shockwaves: shockwavesRef.current,
          floatingTexts: floatingTextsRef.current,
          nuke: nukeStateRef.current,
          stars: starsRef.current,
          nebulae: nebulaeRef.current,
          screenShake: screenShakeRef.current,
          warpBoost: warpBoostRef.current,
          isMenuBackdrop: gameState === 'menu',
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, difficulty, gameMode, killPlayer, measureTutorialLayout, showBanner, spawnBurst, spawnFloatingText]);

  // Keyboard Input Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (gameState === 'playing' || gameState === 'paused')) {
        e.preventDefault();
        togglePause();
        return;
      }

      if (gameState !== 'playing' || nukeStateRef.current.active) return;
      if (isPlayerDeadRef.current) return;

      if (e.key === 'ArrowLeft') {
        movementRef.current.left = true;
        e.preventDefault();
        if (tutStepRef.current === 'move_ship') advanceToLootStep();
        return;
      }
      if (e.key === 'ArrowRight') {
        movementRef.current.right = true;
        e.preventDefault();
        if (tutStepRef.current === 'move_ship') advanceToLootStep();
        return;
      }

      if (e.key.length !== 1) return;
      const char = e.key;
      const charLower = char.toLowerCase();

      if (activeTargetId !== null) {
        if (activeTargetId === 'missile') {
          const expected = missileSentence[missileTypedIndex];
          coachFeedback.current?.(char, char === expected);
          if (char === expected) {
            const nextIdx = missileTypedIndex + 1;
            if (nextIdx >= missileSentence.length) {
              launchMissile();
            } else {
              spaceAudio.playKeyTick();
              setMissileTypedIndex(nextIdx);
            }
          } else {
            setActiveTargetId(null);
            setMissileTypedIndex(0);
          }
        } else if (
          typeof activeTargetId === 'string' &&
          (['machine', 'minigun', 'laser', 'electric', 'rocket', 'bow'] as string[]).includes(activeTargetId)
        ) {
          const wType = activeTargetId as SpaceWeaponType;
          const word = weaponWords[wType];
          const idx = missileTypedIndex;
          coachFeedback.current?.(char, char === word[idx]);
          if (char === word[idx]) {
            const nextIdx = idx + 1;
            if (nextIdx >= word.length) {
              currentWeaponRef.current = wType;
              setCurrentWeapon(wType);
              setWeaponWords((prev) => ({ ...prev, [wType]: generateWeaponCode(WEAPON_PREFIX_MAP[wType]) }));
              setActiveTargetId(null);
              setMissileTypedIndex(0);
              spaceAudio.playCollect('weapon');
              spawnFloatingText(playerXRef.current, PLAYER_Y - 6, WEAPONS[wType].label, WEAPONS[wType].accentHex);
            } else {
              spaceAudio.playKeyTick();
              setMissileTypedIndex(nextIdx);
            }
          } else {
            setActiveTargetId(null);
            setMissileTypedIndex(0);
          }
        } else {
          const targetItem = itemsRef.current.find((i) => i.id === activeTargetId);
          if (targetItem) {
            const expected = targetItem.word[targetItem.typedIndex];
            coachFeedback.current?.(char, charLower === expected);
            if (charLower === expected) {
              const nextIdx = targetItem.typedIndex + 1;
              if (nextIdx >= targetItem.word.length) {
                collectItem(targetItem);
              } else {
                spaceAudio.playKeyTick();
                targetItem.typedIndex = nextIdx;
              }
            } else {
              setActiveTargetId(null);
            }
          } else {
            setActiveTargetId(null);
          }
        }
        return;
      }

      // 1. Nuke Missile (Special Symbol)
      if (missileCountRef.current > 0 && missileSentence.startsWith(char)) {
        coachFeedback.current?.(char,true);
        if (missileSentence.length === 1) {
          launchMissile();
        } else {
          spaceAudio.playKeyTick();
          setActiveTargetId('missile');
          setMissileTypedIndex(1);
        }
        return;
      }

      // 2. Falling Loot Items (Words)
      const matchingItem = itemsRef.current.find((i) => i.word.startsWith(charLower));
      if (matchingItem) {
        coachFeedback.current?.(char,true);
        if (matchingItem.word.length === 1) {
          collectItem(matchingItem);
        } else {
          spaceAudio.playKeyTick();
          matchingItem.typedIndex = 1;
          setActiveTargetId(matchingItem.id);
        }
        return;
      }

      // 3. Weapon Switch Codes (3 Digits)
      const targetWeapon = (Object.keys(weaponWords) as SpaceWeaponType[]).find(
        (w) => w !== currentWeapon && weaponWords[w].startsWith(char)
      );
      coachFeedback.current?.(char,!!targetWeapon);
      if (targetWeapon) {
        if (weaponWords[targetWeapon].length === 1) {
          currentWeaponRef.current = targetWeapon;
          setCurrentWeapon(targetWeapon);
          setWeaponWords((prev) => ({ ...prev, [targetWeapon]: generateWeaponCode(WEAPON_PREFIX_MAP[targetWeapon]) }));
          setActiveTargetId(null);
          setMissileTypedIndex(0);
          spaceAudio.playCollect('weapon');
        } else {
          spaceAudio.playKeyTick();
          setActiveTargetId(targetWeapon);
          setMissileTypedIndex(1);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') movementRef.current.left = false;
      if (e.key === 'ArrowRight') movementRef.current.right = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    gameState,
    activeTargetId,
    missileTypedIndex,
    currentWeapon,
    missileSentence,
    weaponWords,
    collectItem,
    launchMissile,
    spawnFloatingText,
    togglePause,
    advanceToLootStep,
  ]);

  const weaponLevelTierColor =
    weaponLevel >= 70
      ? 'text-fuchsia-300'
      : weaponLevel >= 60
      ? 'text-slate-100'
      : weaponLevel >= 50
      ? 'text-amber-400'
      : weaponLevel >= 40
      ? 'text-rose-400'
      : 'text-amber-300';

  return (
    <GameCoach phase={gameState} difficulty={difficulty} feedback={coachFeedback}
      idle="Dùng ← → để lái tàu"
      readTarget={()=>{
        if (isPlayerDeadRef.current || nukeStateRef.current.active || tutStep === 'move_ship') return;
        if (activeTargetId === 'missile' || tutStep === 'nuke_btn')
          return {word: missileSentence, typedIndex: missileTypedIndex, label: 'Tên lửa'};
        if (typeof activeTargetId === 'string')
          return {word: weaponWords[activeTargetId], typedIndex: missileTypedIndex, label: 'Đổi vũ khí'};
        const item = activeTargetId !== null
          ? itemsRef.current.find(i => i.id === activeTargetId)
          : itemsRef.current[0];
        if (item && tutStep !== 'weapon_dock')
          return {word:item.word, typedIndex:activeTargetId === null ? 0 : item.typedIndex, label:'Nhặt vật phẩm'};
        if (tutStep === 'weapon_dock') {
          const id = (Object.keys(weaponWords) as SpaceWeaponType[]).find(w => w !== currentWeapon);
          if (id) return {word:weaponWords[id],typedIndex:0,label:'Đổi vũ khí'};
        }
      }}>
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#040616] text-slate-100 select-none">
      {/* 60FPS HiDPI Deep-Space Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* ======================= TITLE MENU OVERLAY ======================= */}
      {gameState === 'menu' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/40 backdrop-blur-[2px]">
          <div className="w-full max-w-2xl rounded-2xl bg-[#0b1228]/90 border border-indigo-400/25 shadow-2xl p-8">
            <div className="flex items-start justify-between gap-4 mb-7">
              <div>
                <p className="text-xs font-medium text-cyan-300/90 tracking-wide mb-1.5">
                  Phi vụ thám hiểm thiên hà · Luyện gõ phím chiến thuật
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  Thám Hiểm Vũ Trụ
                </h1>
              </div>
              <button
                onClick={toggleMute}
                className="px-3 py-2 rounded-lg bg-slate-900/80 border border-white/15 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {isMuted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-7">
              {/* Mode Select */}
              <div>
                <h3 className="text-sm font-semibold text-slate-200 mb-3">Chế độ chơi</h3>
                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => setGameMode('campaign')}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      gameMode === 'campaign'
                        ? 'bg-indigo-600/30 border-indigo-400 text-white'
                        : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-semibold text-sm">Chiến dịch (20 Wave)</div>
                    <div className="text-xs text-slate-400 mt-0.5">Chinh phục Trùm Cuối ở Wave 20</div>
                  </button>
                  <button
                    onClick={() => setGameMode('survival')}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      gameMode === 'survival'
                        ? 'bg-indigo-600/30 border-indigo-400 text-white'
                        : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-semibold text-sm">Sinh tồn (Vô tận)</div>
                    <div className="text-xs text-slate-400 mt-0.5">Đợt tấn công tăng dần không giới hạn</div>
                  </button>
                </div>
              </div>

              {/* Difficulty Select */}
              <div>
                <h3 className="text-sm font-semibold text-slate-200 mb-3">Độ khó</h3>
                <div className="flex flex-col gap-2">
                  {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map((d) => {
                    const cfg = DIFFICULTY_CONFIG[d];
                    const active = difficulty === d;
                    return (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border transition-colors ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400 text-white'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-semibold text-sm">{cfg.label}</span>
                        <span className="text-xs text-slate-400">{cfg.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Concise Keybind Guide */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 border-t border-white/10 pt-4 mb-7">
              <span>
                <strong className="text-cyan-300 font-mono">← / →</strong> Di chuyển tàu
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                <strong className="text-amber-300 font-mono">Gõ từ</strong> Nhặt nâng cấp & mạng
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                <strong className="text-indigo-300 font-mono">Mã 3 số</strong> Đổi 6 loại vũ khí
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                <strong className="text-rose-300 font-mono">Ký tự đặc biệt</strong> Phóng Tên lửa
              </span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={onExit}
                className="px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Quay lại
              </button>
              <button
                onClick={startGame}
                className="px-7 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/25 transition-colors whitespace-nowrap"
              >
                Bắt đầu thám hiểm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= IN-GAME HUD ======================= */}
      {gameState !== 'menu' && (
        <>
          {/* Sleek Single-Row Top HUD Strip */}
          <div className="absolute top-3 left-4 right-4 z-30 flex items-center justify-between gap-4 pointer-events-none">
            {/* Left: Lives & Score */}
            <div className="pointer-events-auto flex items-center gap-4 px-4 py-2 rounded-xl bg-[#070d22]/80 border border-white/15 backdrop-blur-md text-sm">
              <div className="flex items-center gap-1.5 font-bold text-rose-400 tabular-nums whitespace-nowrap">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                <span>{Math.max(0, lives)}</span>
              </div>
              <span className="text-slate-600" aria-hidden="true">/</span>
              <div className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {score.toLocaleString()} <span className="text-xs font-normal text-slate-400">điểm</span>
              </div>
              <span className="text-slate-600" aria-hidden="true">/</span>
              <div className={`font-mono font-bold tabular-nums whitespace-nowrap ${weaponLevelTierColor}`}>
                LV.{weaponLevel}
              </div>
              {isPlayerDead && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-xs font-bold text-rose-400 whitespace-nowrap">Đang hồi sinh...</span>
                </>
              )}
            </div>

            {/* Center: Wave & Boss Approach Progress */}
            <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-xl bg-[#070d22]/80 border border-white/15 backdrop-blur-md text-xs">
              <span className="font-bold text-indigo-300 tabular-nums whitespace-nowrap">
                Wave {currentWave}
                {gameMode === 'campaign' ? ' / 20' : ''}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 whitespace-nowrap">Tiến độ Boss</span>
                <div className="w-24 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-150"
                    style={{ width: `${Math.min(100, (waveProgress / BOSS_SPAWN_THRESHOLD) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-slate-200 tabular-nums whitespace-nowrap">
                  {waveProgress}/{BOSS_SPAWN_THRESHOLD}
                </span>
              </div>
            </div>

            {/* Right: Tutorial Replay, Sound & Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-2">
              <TypingTutorialReplayButton onClick={replayTutorial} />
              <button
                onClick={toggleMute}
                title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="px-3 py-2 rounded-xl bg-[#070d22]/80 hover:bg-slate-800/90 border border-white/15 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors whitespace-nowrap"
              >
                {isMuted ? 'Tắt tiếng' : 'Âm thanh'}
              </button>
              <button
                onClick={togglePause}
                className="px-3.5 py-2 rounded-xl bg-[#070d22]/80 hover:bg-slate-800/90 border border-white/15 text-xs font-semibold text-slate-100 backdrop-blur-md transition-colors whitespace-nowrap"
              >
                Tạm dừng
              </button>
            </div>
          </div>

          {/* Dedicated Boss Health Bar */}
          {bossHud && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4 pointer-events-none">
              <div className="px-4 py-2 rounded-xl bg-[#0b0d24]/85 border border-rose-400/35 backdrop-blur-md shadow-xl">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className={`font-bold ${bossHud.isFinal ? 'text-rose-400' : 'text-purple-300'}`}>
                    {bossHud.isFinal ? 'Trùm Cuối · Chiến Hạm Hủy Diệt' : `Chiến Hạm Boss · Wave ${currentWave}`}
                  </span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {bossHud.hp.toLocaleString()} / {bossHud.maxHp.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      bossHud.isFinal
                        ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-400'
                        : 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-400'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, (bossHud.hp / bossHud.maxHp) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Wave / Boss Announcement Toast */}
          {waveBanner && (
            <div className="absolute top-28 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <div className="px-6 py-2 rounded-xl bg-indigo-950/90 border border-cyan-400/40 text-cyan-200 font-bold text-sm tracking-wide shadow-lg">
                {waveBanner}
              </div>
            </div>
          )}

          {/* LEFT PANEL: TACTICAL NUKE MODULE */}
          <div ref={nukeBtnRef} className="absolute left-4 top-1/2 -translate-y-1/2 w-40 z-20">
            <button
              type="button"
              onClick={() => {
                if (missileCount > 0 && !nukeActiveHud) launchMissile();
              }}
              disabled={missileCount <= 0 || nukeActiveHud}
              className={`w-full text-left p-3.5 rounded-xl border backdrop-blur-md transition-all ${
                missileCount > 0 && !nukeActiveHud
                  ? activeTargetId === 'missile'
                    ? 'bg-rose-950/85 border-rose-400 ring-2 ring-rose-400/50 cursor-pointer'
                    : 'bg-[#080f26]/80 border-rose-500/40 hover:border-rose-400 cursor-pointer'
                  : 'bg-[#070c1e]/70 border-white/10 opacity-75 cursor-default'
              }`}
              title={missileCount > 0 ? 'Gõ ký tự hiển thị hoặc bấm chuột để phóng tên lửa' : 'Hết tên lửa'}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-300">Tên lửa Nuke</span>
                <span className={`font-mono font-bold text-base tabular-nums ${missileCount > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                  x{missileCount}
                </span>
              </div>

              {missileCount > 0 ? (
                <div>
                  <div className="bg-slate-950/85 rounded-lg py-2 px-3 font-mono font-extrabold text-xl text-center border border-rose-500/40 text-amber-300">
                    {missileSentence.split('').map((char, i) => (
                      <span
                        key={i}
                        className={i < missileTypedIndex ? 'text-emerald-400' : 'text-amber-300'}
                      >
                        {char}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400 text-center mt-1.5">Gõ phím hoặc bấm</div>
                </div>
              ) : (
                <div className="text-center py-2 text-xs text-slate-500 font-medium bg-slate-950/50 rounded-lg border border-white/5">
                  Chưa có đạn
                </div>
              )}
            </button>
          </div>

          {/* RIGHT PANEL: COMPACT WEAPON ARMORY DOCK */}
          <div ref={armoryRef} className="absolute right-4 top-1/2 -translate-y-1/2 w-44 flex flex-col gap-2 z-20">
            {(Object.keys(WEAPONS) as SpaceWeaponType[]).map((type) => {
              const isActive = currentWeapon === type;
              const isTarget = activeTargetId === type;
              const w = WEAPONS[type];
              return (
                <div
                  key={type}
                  className={`px-3 py-2.5 rounded-xl border backdrop-blur-md transition-all ${
                    isActive
                      ? `bg-[#0e1938]/90 ${w.borderClass} ${w.colorClass} shadow-lg`
                      : isTarget
                      ? 'bg-slate-900/90 border-white text-white ring-1 ring-white/60'
                      : 'bg-[#070d22]/75 border-white/10 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <WeaponIcon type={type} className="w-4 h-4 shrink-0" />
                      <span className="font-semibold text-xs truncate">{w.label}</span>
                    </div>
                    {isActive ? (
                      <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">Đang dùng</span>
                    ) : (
                      <span className="font-mono text-xs font-bold tracking-wider bg-slate-950/80 px-2 py-0.5 rounded border border-white/10 whitespace-nowrap">
                        {weaponWords[type].split('').map((char, i) => (
                          <span
                            key={i}
                            className={isTarget && i < missileTypedIndex ? 'text-emerald-400' : 'text-slate-300'}
                          >
                            {char}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {tutStep !== 'none' && (() => {
            const vw = tutLayout.vw;
            const vh = tutLayout.vh;
            if (tutStep === 'move_ship') {
              const px = (tutLayout.playerX / 100) * vw;
              const py = (PLAYER_Y / 100) * vh;
              const spotlights: TypingSpotlightShape[] = [
                { kind: 'circle', x: px, y: py, r: 64, color: '#22d3ee' },
              ];
              return (
                <TypingSpotlightTutorial
                  spotlights={spotlights}
                  viewportWidth={vw}
                  viewportHeight={vh}
                  preferredDock="center-top"
                  keyIcon="arrows_lr"
                  title="Di chuyển phi thuyền"
                  subtitle="Nhấn phím ← hoặc → để né đạn và áp sát địch. Phi thuyền sẽ tự động bắn!"
                  stepIndex={1}
                  totalSteps={missileCount > 0 ? 3 : 2}
                  accent="cyan"
                  nextLabel="Tiếp tục →"
                  onNext={advanceToLootStep}
                  onSkip={() => finishTutorial()}
                />
              );
            }
            if (tutStep === 'loot_word') {
              const loot = tutLayout.loot;
              const lx = loot ? (loot.x / 100) * vw : vw * 0.5;
              const ly = loot ? (loot.y / 100) * vh : vh * 0.36;
              const word = loot?.word ?? 'power';
              return (
                <TypingSpotlightTutorial
                  spotlights={[{ kind: 'circle', x: lx, y: ly, r: 68, color: '#34d399' }]}
                  viewportWidth={vw}
                  viewportHeight={vh}
                  preferredDock="bottom"
                  keyIcon="letters"
                  keyHintText={word[0]?.toUpperCase() || 'P'}
                  title="Vật phẩm vừa rơi!"
                  subtitle={`Gõ từ "${word}" để nâng cấp vũ khí, hồi mạng hoặc nhận thêm tên lửa!`}
                  badgeLabel="Khả dụng ngay"
                  stepIndex={1}
                  totalSteps={1}
                  accent="emerald"
                  nextLabel="Đã hiểu"
                  onNext={() => finishTutorial('Gõ từ trên vật phẩm để nhặt bất cứ lúc nào!')}
                  onSkip={() => finishTutorial()}
                />
              );
            }
            if (tutStep === 'weapon_dock') {
              const rect = tutLayout.armoryRect ?? { x: vw - 198, y: vh * 0.5 - 150, w: 188, h: 300 };
              return (
                <TypingSpotlightTutorial
                  spotlights={[{ kind: 'rect', x: rect.x, y: rect.y, w: rect.w, h: rect.h, rx: 16, color: '#fbbf24' }]}
                  viewportWidth={vw}
                  viewportHeight={vh}
                  preferredDock="bottom"
                  keyIcon="digits"
                  title="Đổi 6 loại vũ khí"
                  subtitle="Gõ mã 3 chữ số cạnh mỗi súng để đổi vũ khí (Laser, Súng Điện, Tên Lửa, Thần Cung…)."
                  stepIndex={2}
                  totalSteps={missileCount > 0 ? 3 : 2}
                  accent="amber"
                  nextLabel={missileCount > 0 ? 'Tiếp tục →' : 'Đã hiểu'}
                  onNext={() => {
                    if (missileCount > 0) {
                      setTutorialStep('nuke_btn');
                      window.requestAnimationFrame(measureTutorialLayout);
                    } else {
                      finishTutorial('Chúc phi công thắng lợi!');
                    }
                  }}
                  onSkip={() => finishTutorial()}
                />
              );
            }
            const nukeRect = tutLayout.nukeRect ?? { x: 10, y: vh * 0.5 - 70, w: 172, h: 140 };
            return (
              <TypingSpotlightTutorial
                spotlights={[{ kind: 'rect', x: nukeRect.x, y: nukeRect.y, w: nukeRect.w, h: nukeRect.h, rx: 16, color: '#fb7185' }]}
                viewportWidth={vw}
                viewportHeight={vh}
                preferredDock="bottom-right"
                keyIcon="symbol"
                keyHintText={missileSentence}
                title="Tên lửa Nuke đang sẵn sàng!"
                subtitle={`Gõ ký tự "${missileSentence}" hoặc bấm trực tiếp vào ô này để quét sạch chiến trường!`}
                stepIndex={3}
                totalSteps={3}
                accent="rose"
                nextLabel="Đã hiểu"
                onNext={() => finishTutorial('Chúc phi công thắng lợi!')}
                onSkip={() => finishTutorial()}
              />
            );
          })()}

          {tutToast && <TypingTutorialToast message={tutToast} accent="cyan" />}
        </>
      )}

      {/* ======================= PAUSE OVERLAY ======================= */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-6">
          <div className="w-full max-w-sm rounded-2xl bg-[#0b1228]/95 border border-white/15 p-7 text-center shadow-2xl">
            <h2 className="text-2xl font-extrabold text-white mb-2">Tạm dừng</h2>
            <p className="text-sm text-slate-400 mb-6 tabular-nums">
              Wave {currentWave} · {score.toLocaleString()} điểm · Vũ khí Lv.{weaponLevel}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={togglePause}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap"
              >
                Tiếp tục
              </button>
              <button
                onClick={startGame}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Chơi lại từ đầu
              </button>
              <button
                onClick={() => setGameState('menu')}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-medium text-sm transition-colors whitespace-nowrap"
              >
                Menu chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= VICTORY OVERLAY ======================= */}
      {gameState === 'victory' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#0b1228]/95 border border-amber-400/40 p-8 text-center shadow-2xl">
            <p className="text-xs font-semibold text-amber-300 mb-1.5">Hoàn thành chiến dịch</p>
            <h2 className="text-3xl font-extrabold text-white mb-2">Chiến Thắng!</h2>
            <p className="text-sm text-slate-300 mb-6">Bạn đã tiêu diệt Trùm Cuối và bảo vệ thành công thiên hà.</p>

            <div className="grid grid-cols-2 gap-3 mb-7 text-left">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="text-xs text-slate-400">Tổng điểm</div>
                <div className="text-xl font-mono font-bold text-amber-300 tabular-nums mt-0.5">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="text-xs text-slate-400">Cấp vũ khí</div>
                <div className="text-xl font-mono font-bold text-cyan-300 tabular-nums mt-0.5">
                  LV.{weaponLevel}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={startGame}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap"
              >
                Chơi lại
              </button>
              <button
                onClick={() => setGameState('menu')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Menu chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= GAME OVER OVERLAY ======================= */}
      {gameState === 'gameover' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#0b1228]/95 border border-rose-500/35 p-8 text-center shadow-2xl">
            <p className="text-xs font-semibold text-rose-400 mb-1.5">Phi thuyền bị phá hủy</p>
            <h2 className="text-3xl font-extrabold text-white mb-6">Kết Thúc Phi Vụ</h2>

            <div className="grid grid-cols-3 gap-3 mb-7 text-left">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="text-xs text-slate-400">Điểm</div>
                <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="text-xs text-slate-400">Wave</div>
                <div className="text-lg font-mono font-bold text-indigo-300 tabular-nums mt-0.5">
                  {currentWave}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="text-xs text-slate-400">Vũ khí</div>
                <div className="text-lg font-mono font-bold text-amber-300 tabular-nums mt-0.5">
                  LV.{weaponLevel}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={startGame}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap"
              >
                Chơi lại
              </button>
              <button
                onClick={() => setGameState('menu')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Menu chính
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </GameCoach>
  );
};

export default SpaceExpeditionGame;
