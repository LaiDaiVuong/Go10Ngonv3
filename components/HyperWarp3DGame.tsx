import GameCoach, {type KeyFeedback} from './GameCoach';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { hyperWarpAudio } from '../utils/hyperWarpAudio';
import {
  WordMode,
  DifficultyLevel,
  evaluateWordMatch,
  pickWordForTarget,
  pickBossWordSequence,
  stripVietnameseDiacritics,
  applyBuiltInTelex,
} from '../utils/hyperWarpWords';
import {
  createHullTexture,
  createAsteroidTexture,
  createStarfighterModel,
  createAsteroidModel,
  createPlasmaMineModel,
  createEscortCruiserModel,
  createBossDreadnoughtModel,
  createBossMissileModel,
  createSpaceFieldSystem,
  createTargetLockReticle,
  createSupernovaRig,
  disposeObject3D,
  StarfighterRig,
  TargetVisualRig,
  SupernovaRig,
} from '../utils/hyperWarpModels';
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

interface HyperWarp3DGameProps {
  onExit: () => void;
}

type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';
type CameraMode = 'chase' | 'cockpit_close';
type EnemyKind = 'asteroid' | 'mine' | 'cruiser' | 'boss';

interface SavedHyperWarpData {
  highScores: Record<WordMode, number>;
  wordMode: WordMode;
  difficulty: DifficultyLevel;
  muted: boolean;
  cameraMode: CameraMode;
  builtInTelex: boolean;
}

const STORAGE_KEY = 'go10ngon_hyperwarp_3d_v1';

const DEFAULT_SAVED_DATA: SavedHyperWarpData = {
  highScores: { vi_no_accent: 0, vi_accent: 0, en: 0 },
  wordMode: 'vi_no_accent',
  difficulty: 'normal',
  muted: false,
  cameraMode: 'chase',
  builtInTelex: false,
};

const VALID_DIFFICULTIES: DifficultyLevel[] = ['very_easy', 'easy', 'normal', 'hard', 'extreme'];

function loadSavedData(): SavedHyperWarpData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVED_DATA;
    const parsed = JSON.parse(raw) as Partial<SavedHyperWarpData>;
    const savedDiff =
      parsed.difficulty && VALID_DIFFICULTIES.includes(parsed.difficulty)
        ? parsed.difficulty
        : 'normal';
    return {
      highScores: {
        ...DEFAULT_SAVED_DATA.highScores,
        ...(parsed.highScores || {}),
      },
      wordMode: 'vi_no_accent',
      difficulty: savedDiff,
      muted: Boolean(parsed.muted),
      cameraMode: parsed.cameraMode || 'chase',
      builtInTelex: false,
    };
  } catch {
    return DEFAULT_SAVED_DATA;
  }
}

function saveData(data: SavedHyperWarpData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

// Runtime enemy entity living in engine ref
interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  words: string[];
  wordIndex: number;
  rig: TargetVisualRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  rotSpeedX: number;
  rotSpeedY: number;
  hitFlash: number;
  labelOffsetY: number;
  dying: boolean;
  bossAttackTimer?: number;
  bossMaxAttackTime?: number;
  bossTargetZ?: number;
  bossSalvoRemaining?: number;
  bossSalvoShotTimer?: number;
  bossNextSide?: -1 | 1;
}

// Non-targetable, uninterceptable Boss flank homing missile (no word label)
interface BossMissile {
  id: number;
  rig: TargetVisualRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  age: number;
  side: -1 | 1;
  trailTimer: number;
}

// Lightweight React snapshot for DOM word labels
interface LabelSnapshot {
  id: number;
  kind: EnemyKind;
  word: string;
  wordIndex: number;
  totalWords: number;
  isLocked: boolean;
  exactMatchLen: number;
  baseMatchLen: number;
  danger: boolean;
}

interface LaserBolt {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  targetId: number;
  isKillingShot: boolean;
  progress: number;
  duration: number;
  colorHex: number;
}

interface ShockwaveFX {
  ring: THREE.Mesh;
  core: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface DebrisParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  scale: number;
  age: number;
  maxAge: number;
  color: THREE.Color;
}

interface SupernovaFX {
  active: boolean;
  age: number;
  detonated: boolean;
  aftershockFired: boolean;
  launchPos: THREE.Vector3;
  origin: THREE.Vector3;
  blastRadius: number;
  hitEnemyIds: Set<number>;
  rig: SupernovaRig;
}

interface HudStats {
  score: number;
  wave: number;
  shield: number;
  maxShield: number;
  combo: number;
  maxCombo: number;
  overdriveTier: number; // 0, 1 (x2), 2 (x3), 3 (x4)
  novaCharge: number; // 0..100
  wpm: number;
  accuracy: number;
  bossesDefeated: number;
  wordsCleared: number;
  bossActive: boolean;
  bossHpCurrent: number;
  bossHpMax: number;
  bossChargeRatio: number; // 0..1 warning bar
  bannerText: string | null;
  bannerTone: 'cyan' | 'amber' | 'red';
}

// Zero-GC reusable math objects
const _vec3A = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colorCyan = new THREE.Color(0x06b6d4);
const _colorAmber = new THREE.Color(0xf59e0b);
const _colorMagenta = new THREE.Color(0xd946ef);
const _colorRed = new THREE.Color(0xef4444);
const _targetAccent = new THREE.Color(0x06b6d4);

const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  very_easy: 'Cực dễ',
  easy: 'Dễ',
  normal: 'Trung bình',
  hard: 'Khó',
  extreme: 'Siêu khó',
};

const DIFFICULTY_ORDER: DifficultyLevel[] = ['very_easy', 'easy', 'normal', 'hard', 'extreme'];

const OVERDRIVE_MULTIPLIERS = [1, 2, 3, 4];

const HyperWarp3DGame: React.FC<HyperWarp3DGameProps> = ({ onExit }) => {
  const initialSaved = useRef<SavedHyperWarpData>(loadSavedData());

  const coachFeedback = useRef<KeyFeedback | null>(null);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const wordMode: WordMode = 'vi_no_accent';
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialSaved.current.difficulty);
  const [muted, setMuted] = useState<boolean>(initialSaved.current.muted);
  const [cameraMode, setCameraMode] = useState<CameraMode>(initialSaved.current.cameraMode);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const builtInTelex = false;
  const [highScores, setHighScores] = useState<Record<WordMode, number>>(
    initialSaved.current.highScores
  );
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Typing input UI state
  const [typedInput, setTypedInput] = useState('');
  const [inputErrorFlash, setInputErrorFlash] = useState(false);
  const [labels, setLabels] = useState<LabelSnapshot[]>([]);

  const [hud, setHud] = useState<HudStats>({
    score: 0,
    wave: 1,
    shield: 5,
    maxShield: 5,
    combo: 0,
    maxCombo: 0,
    overdriveTier: 0,
    novaCharge: 0,
    wpm: 0,
    accuracy: 100,
    bossesDefeated: 0,
    wordsCleared: 0,
    bossActive: false,
    bossHpCurrent: 0,
    bossHpMax: 0,
    bossChargeRatio: 0,
    bannerText: null,
    bannerTone: 'cyan',
  });

  // Refs for isolated WebGL canvas, DOM word labels, radial flash & shockwave ring, and input
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const novaFlashRef = useRef<HTMLDivElement | null>(null);
  const novaRingHudRef = useRef<HTMLDivElement | null>(null);
  const novaBarRef = useRef<HTMLDivElement | null>(null);
  const lastTutSigRef = useRef('');
  const labelElementRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const completeEnemyWordRef = useRef<(enemy: EnemyEntity, fromNova?: boolean) => void>(() => {});
  const isComposingRef = useRef(false);
  const tutToastTimerRef = useRef<number | null>(null);
  const [tutorialStep, setTutorialStep] = useState<'none' | 'type_first' | 'nova_hud'>('none');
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
    return () => {
      if (tutToastTimerRef.current) window.clearTimeout(tutToastTimerRef.current);
    };
  }, []);

  // Mutable high-frequency game state ref (never tears down WebGL on React renders)
  const gameRef = useRef({
    phase: 'menu' as GamePhase,
    wordMode: initialSaved.current.wordMode,
    difficulty: initialSaved.current.difficulty,
    cameraMode: initialSaved.current.cameraMode,
    builtInTelex: initialSaved.current.builtInTelex,
    score: 0,
    wave: 1,
    waveKills: 0,
    waveKillTarget: 12,
    shield: 5,
    maxShield: 5,
    combo: 0,
    maxCombo: 0,
    overdriveTier: 0,
    novaCharge: 0,
    bossesDefeated: 0,
    wordsCleared: 0,
    correctKeystrokes: 0,
    totalKeystrokes: 0,
    startTimeMs: 0,
    lockedTargetId: null as number | null,
    typedBuffer: '',
    lastProgressLen: 0,
    nextEntityId: 1,
    spawnTimer: 1.2,
    shieldFlash: 0,
    novaFlash: 0,
    novaFovKick: 0,
    cameraShake: 0,
    timeScale: 1.0,
    slowMoTimer: 0,
    leftCannonNext: true,
    bannerTimer: 0,
    bannerText: null as string | null,
    bannerTone: 'cyan' as 'cyan' | 'amber' | 'red',
    tutStep: 'none' as 'none' | 'type_first' | 'nova_hud',
    enemies: [] as EnemyEntity[],
    bossMissiles: [] as BossMissile[],
    lasers: [] as LaserBolt[],
    shockwaves: [] as ShockwaveFX[],
    debris: [] as DebrisParticle[],
    supernova: null as SupernovaFX | null,
    // Three.js scene hooks populated by setup effect
    scene: null as THREE.Scene | null,
    starfighter: null as StarfighterRig | null,
    hullTex: null as THREE.CanvasTexture | null,
    rockTex: null as THREE.CanvasTexture | null,
    explosionLight: null as THREE.PointLight | null,
    muzzleLight: null as THREE.PointLight | null,
    bulletCoreGeo: null as THREE.CapsuleGeometry | null,
    bulletGlowGeo: null as THREE.CapsuleGeometry | null,
    bulletCoreMat: null as THREE.MeshBasicMaterial | null,
    bulletGlowCyan: null as THREE.MeshBasicMaterial | null,
    bulletGlowAmber: null as THREE.MeshBasicMaterial | null,
    shockRingGeo: null as THREE.TorusGeometry | null,
    shockCoreGeo: null as THREE.SphereGeometry | null,
  });

  // Sync preferences to ref & localStorage
  useEffect(() => {
    hyperWarpAudio.setMuted(muted);
    gameRef.current.wordMode = wordMode;
    gameRef.current.difficulty = difficulty;
    gameRef.current.cameraMode = cameraMode;
    gameRef.current.builtInTelex = builtInTelex;
    saveData({
      highScores,
      wordMode,
      difficulty,
      muted,
      cameraMode,
      builtInTelex,
    });
  }, [wordMode, difficulty, muted, cameraMode, builtInTelex, highScores]);

  useEffect(() => {
    gameRef.current.phase = phase;
    if (phase === 'playing') {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [phase]);

  // Helper: sync React HUD snapshot
  const syncHudSnapshot = useCallback(() => {
    const g = gameRef.current;
    const elapsedMin =
      g.startTimeMs > 0 ? Math.max((performance.now() - g.startTimeMs) / 60000, 0.05) : 0.05;
    const wpm = g.correctKeystrokes > 0 ? Math.round(g.correctKeystrokes / 5 / elapsedMin) : 0;
    const accuracy =
      g.totalKeystrokes > 0
        ? Math.round((g.correctKeystrokes / g.totalKeystrokes) * 100)
        : 100;

    const boss = g.enemies.find((e) => e.kind === 'boss');
    const bossHpMax = boss ? boss.words.length : 0;
    const bossHpCurrent = boss ? Math.max(0, boss.words.length - boss.wordIndex) : 0;
    const bossChargeRatio =
      boss && boss.bossMaxAttackTime && boss.bossAttackTimer !== undefined
        ? Math.min(1, Math.max(0, 1 - boss.bossAttackTimer / boss.bossMaxAttackTime))
        : 0;

    setHud({
      score: g.score,
      wave: g.wave,
      shield: g.shield,
      maxShield: g.maxShield,
      combo: g.combo,
      maxCombo: g.maxCombo,
      overdriveTier: g.overdriveTier,
      novaCharge: Math.round(g.novaCharge),
      wpm,
      accuracy,
      bossesDefeated: g.bossesDefeated,
      wordsCleared: g.wordsCleared,
      bossActive: Boolean(boss),
      bossHpCurrent,
      bossHpMax,
      bossChargeRatio,
      bannerText: g.bannerText,
      bannerTone: g.bannerTone,
    });
  }, []);

  // Helper: sync React DOM word labels (only called when list or match progress changes)
  const syncLabelSnapshots = useCallback(() => {
    const g = gameRef.current;
    const nextLabels: LabelSnapshot[] = g.enemies
      .filter((e) => !e.dying)
      .map((e) => {
        const activeWord = e.words[e.wordIndex] || '';
        const isLocked = g.lockedTargetId === e.id;
        let exactMatchLen = 0;
        let baseMatchLen = 0;
        if (isLocked && g.typedBuffer.length > 0) {
          const res = evaluateWordMatch(g.typedBuffer, activeWord, g.wordMode);
          exactMatchLen = res.exactPrefixLen;
          baseMatchLen = res.basePrefixLen;
        }
        const shipPos = g.starfighter?.group.position;
        const distToShip = shipPos
          ? Math.hypot(e.x - shipPos.x, e.y - shipPos.y, e.z - shipPos.z)
          : Math.abs(e.z - 5.2);
        return {
          id: e.id,
          kind: e.kind,
          word: activeWord,
          wordIndex: e.wordIndex,
          totalWords: e.words.length,
          isLocked,
          exactMatchLen,
          baseMatchLen,
          danger: e.kind !== 'boss' && distToShip < 22,
        };
      });
    setLabels(nextLabels);
  }, []);

  const showBanner = useCallback(
    (text: string, tone: 'cyan' | 'amber' | 'red', duration = 2.2) => {
      const g = gameRef.current;
      g.bannerText = text;
      g.bannerTone = tone;
      g.bannerTimer = duration;
      syncHudSnapshot();
    },
    [syncHudSnapshot]
  );

  // Spawn debris particles from pool
  const spawnDebrisBurst = useCallback(
    (x: number, y: number, z: number, count: number, colorHex: number, speedScale = 1) => {
      const g = gameRef.current;
      let spawned = 0;
      for (let i = 0; i < g.debris.length && spawned < count; i++) {
        const p = g.debris[i];
        if (!p.active) {
          p.active = true;
          p.x = x;
          p.y = y;
          p.z = z;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = (5 + Math.random() * 14) * speedScale;
          p.vx = Math.sin(phi) * Math.cos(theta) * spd;
          p.vy = Math.sin(phi) * Math.sin(theta) * spd;
          p.vz = Math.cos(phi) * spd + 4;
          p.rx = Math.random() * Math.PI;
          p.ry = Math.random() * Math.PI;
          p.vrx = (Math.random() - 0.5) * 14;
          p.vry = (Math.random() - 0.5) * 14;
          p.scale = (0.14 + Math.random() * 0.32) * Math.min(speedScale, 1.8);
          p.age = 0;
          p.maxAge = 0.45 + Math.random() * 0.55;
          p.color.setHex(colorHex);
          spawned++;
        }
      }
    },
    []
  );

  // Spawn expanding shockwave explosion
  const spawnShockwave = useCallback(
    (x: number, y: number, z: number, colorHex: number, maxScale = 4.2, maxAge = 0.48) => {
      const g = gameRef.current;
      if (!g.scene || !g.shockRingGeo || !g.shockCoreGeo) return;

      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ring = new THREE.Mesh(g.shockRingGeo, ringMat);
      ring.position.set(x, y, z);
      ring.scale.setScalar(0.2);

      const core = new THREE.Mesh(g.shockCoreGeo, coreMat);
      core.position.set(x, y, z);
      core.scale.setScalar(0.4);

      g.scene.add(ring, core);
      g.shockwaves.push({ ring, core, age: 0, maxAge, maxScale });

      if (g.explosionLight) {
        g.explosionLight.position.set(x, y, z + 2);
        g.explosionLight.color.setHex(colorHex);
        g.explosionLight.intensity = maxScale > 6 ? 22 : 12;
      }
    },
    []
  );

  // Fire a clearly visible glowing 3D plasma bullet from starfighter cannon to matching enemy
  const fireLaserAt = useCallback(
    (enemy: EnemyEntity, isKillingShot = false) => {
      const g = gameRef.current;
      if (
        !g.scene ||
        !g.starfighter ||
        !g.bulletCoreGeo ||
        !g.bulletGlowGeo ||
        !g.bulletCoreMat ||
        !g.bulletGlowCyan ||
        !g.bulletGlowAmber
      ) {
        return;
      }

      const muzzleLocal = g.leftCannonNext
        ? g.starfighter.leftMuzzleLocal
        : g.starfighter.rightMuzzleLocal;
      g.leftCannonNext = !g.leftCannonNext;

      g.starfighter.group.updateMatrixWorld();
      const start = muzzleLocal.clone().applyMatrix4(g.starfighter.group.matrixWorld);
      const end = new THREE.Vector3(enemy.x, enemy.y, enemy.z);

      const useAmber = g.overdriveTier >= 2 || isKillingShot;
      const glowMat = useAmber ? g.bulletGlowAmber : g.bulletGlowCyan;

      const boltGroup = new THREE.Group();
      const coreMesh = new THREE.Mesh(g.bulletCoreGeo, g.bulletCoreMat);
      const glowMesh = new THREE.Mesh(g.bulletGlowGeo, glowMat);
      boltGroup.add(coreMesh, glowMesh);
      boltGroup.position.copy(start);

      const dir = _vec3A.copy(end).sub(start).normalize();
      boltGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      if (isKillingShot) {
        boltGroup.scale.set(1.35, 1.35, 1.35);
      }

      g.scene.add(boltGroup);
      g.lasers.push({
        mesh: boltGroup,
        start,
        end,
        targetId: enemy.id,
        isKillingShot,
        progress: 0,
        duration: 0.17,
        colorHex: useAmber ? 0xfbbf24 : 0x22d3ee,
      });

      // Muzzle flash pulse at cannon tip
      if (g.muzzleLight) {
        g.muzzleLight.position.copy(start);
        g.muzzleLight.color.setHex(useAmber ? 0xfbbf24 : 0x38bdf8);
        g.muzzleLight.intensity = 10;
      }
    },
    []
  );

  // Remove enemy cleanly from Three.js scene
  const removeEnemy = useCallback((enemy: EnemyEntity) => {
    const g = gameRef.current;
    if (g.scene) {
      g.scene.remove(enemy.rig.group);
    }
    disposeObject3D(enemy.rig.group);
    labelElementRefs.current.delete(enemy.id);
    if (g.lockedTargetId === enemy.id) {
      g.lockedTargetId = null;
      g.typedBuffer = '';
      g.lastProgressLen = 0;
      setTypedInput('');
    }
  }, []);

  // Clear all active enemies & transient VFX
  const clearAllCombatEntities = useCallback(() => {
    const g = gameRef.current;
    g.enemies.forEach((e) => {
      if (g.scene) g.scene.remove(e.rig.group);
      disposeObject3D(e.rig.group);
    });
    g.enemies = [];

    g.bossMissiles.forEach((m) => {
      if (g.scene) g.scene.remove(m.rig.group);
      disposeObject3D(m.rig.group);
    });
    g.bossMissiles = [];
    labelElementRefs.current.clear();

    g.lasers.forEach((l) => {
      if (g.scene) g.scene.remove(l.mesh);
    });
    g.lasers = [];

    g.shockwaves.forEach((sw) => {
      if (g.scene) g.scene.remove(sw.ring, sw.core);
      (sw.ring.material as THREE.Material).dispose();
      (sw.core.material as THREE.Material).dispose();
    });
    g.shockwaves = [];

    g.debris.forEach((p) => {
      p.active = false;
    });

    if (g.supernova) {
      g.supernova.active = false;
      g.supernova.age = 0;
      g.supernova.detonated = false;
      g.supernova.aftershockFired = false;
      g.supernova.blastRadius = 0;
      g.supernova.hitEnemyIds.clear();
      g.supernova.rig.reset();
    }
    g.novaFlash = 0;
    g.novaFovKick = 0;
    if (novaFlashRef.current) {
      novaFlashRef.current.style.opacity = '0';
    }
    if (novaRingHudRef.current) {
      novaRingHudRef.current.style.opacity = '0';
      novaRingHudRef.current.style.transform = 'translate(-50%, -50%) scale(0.05)';
    }

    g.lockedTargetId = null;
    g.typedBuffer = '';
    g.lastProgressLen = 0;
    setTypedInput('');
    setLabels([]);
  }, []);

  // Spawn an enemy (asteroid, mine, cruiser, or boss)
  const spawnEnemy = useCallback(
    (forcedKind?: EnemyKind) => {
      const g = gameRef.current;
      if (!g.scene || !g.hullTex || !g.rockTex) return;

      const activeFirstLetters = new Set<string>();
      g.enemies.forEach((e) => {
        const w = e.words[e.wordIndex];
        if (w) activeFirstLetters.add(stripVietnameseDiacritics(w)[0]);
      });

      const kind: EnemyKind =
        forcedKind ||
        (Math.random() < 0.22
          ? 'mine'
          : Math.random() < 0.24 && g.wave >= 1
          ? 'cruiser'
          : 'asteroid');

      let words: string[];
      let rig: TargetVisualRig;
      let x = 0;
      let y = 0;
      let z = -85;
      let vx = 0;
      let vy = 0;
      let vz = 0;
      let speed = 11;
      let labelOffsetY = 1.9;
      let bossAttackTimer: number | undefined;
      let bossMaxAttackTime: number | undefined;

      const diffSpeedMult =
        g.difficulty === 'very_easy'
          ? 0.44
          : g.difficulty === 'easy'
          ? 0.58
          : g.difficulty === 'normal'
          ? 0.74
          : g.difficulty === 'hard'
          ? 0.88
          : 1.04;
      const waveSpeedBonus =
        (g.wave - 1) *
        (g.difficulty === 'very_easy'
          ? 0.35
          : g.difficulty === 'easy'
          ? 0.5
          : g.difficulty === 'normal'
          ? 0.65
          : g.difficulty === 'hard'
          ? 0.72
          : 0.85);

      let bossTargetZ: number | undefined;

      if (kind === 'boss') {
        words = pickBossWordSequence(g.wordMode, g.difficulty, g.wave);
        rig = createBossDreadnoughtModel(g.hullTex, words.length);
        x = (Math.random() - 0.5) * 12;
        y = 3.2;
        z = -95;
        speed =
          g.difficulty === 'very_easy'
            ? 22
            : g.difficulty === 'easy'
            ? 24
            : g.difficulty === 'normal'
            ? 26
            : g.difficulty === 'hard'
            ? 28
            : 30;
        labelOffsetY = 4.2;
        bossMaxAttackTime =
          g.difficulty === 'very_easy'
            ? 8.0
            : g.difficulty === 'easy'
            ? 7.0
            : g.difficulty === 'normal'
            ? 6.2
            : g.difficulty === 'hard'
            ? 5.6
            : 5.0;
        // Start first sequential flank missile salvo shortly after entering combat zone
        bossAttackTimer =
          g.difficulty === 'very_easy'
            ? 3.0
            : g.difficulty === 'easy'
            ? 2.6
            : g.difficulty === 'normal'
            ? 2.3
            : g.difficulty === 'hard'
            ? 2.0
            : 1.7;
        bossTargetZ = -36;
      } else {
        // Multi-directional open-space spawn sectors (left, right, high dive, low ambush, diagonals, deep center)
        const sector = Math.floor(Math.random() * 6);
        if (sector === 0) {
          // Left flank approach
          x = -22 - Math.random() * 20;
          y = -4 + Math.random() * 16;
          z = -46 - Math.random() * 32;
        } else if (sector === 1) {
          // Right flank approach
          x = 22 + Math.random() * 20;
          y = -4 + Math.random() * 16;
          z = -46 - Math.random() * 32;
        } else if (sector === 2) {
          // High overhead dive
          x = (Math.random() - 0.5) * 40;
          y = 16 + Math.random() * 12;
          z = -52 - Math.random() * 30;
        } else if (sector === 3) {
          // Low ambush ascent
          x = (Math.random() - 0.5) * 36;
          y = -13 - Math.random() * 7;
          z = -48 - Math.random() * 28;
        } else if (sector === 4) {
          // High diagonal swoop (left or right)
          const side = Math.random() < 0.5 ? -1 : 1;
          x = side * (18 + Math.random() * 18);
          y = 10 + Math.random() * 10;
          z = -56 - Math.random() * 30;
        } else {
          // Deep center space approach
          x = (Math.random() - 0.5) * 24;
          y = -3 + Math.random() * 13;
          z = -76 - Math.random() * 24;
        }

        if (kind === 'mine') {
          words = [pickWordForTarget(g.wordMode, g.difficulty, 'mine', activeFirstLetters)];
          rig = createPlasmaMineModel();
          speed = (11.2 + waveSpeedBonus) * diffSpeedMult;
          labelOffsetY = 1.45;
        } else if (kind === 'cruiser') {
          const w1 = pickWordForTarget(g.wordMode, g.difficulty, 'cruiser', activeFirstLetters);
          if (
            g.difficulty === 'very_easy' ||
            g.difficulty === 'easy' ||
            g.difficulty === 'normal'
          ) {
            // Cực dễ, Dễ, Trung bình: all regular enemies have strictly 1 HP (single word)
            words = [w1];
          } else {
            const w2 = pickWordForTarget(g.wordMode, g.difficulty, 'asteroid', activeFirstLetters);
            words = [w1, w2];
          }
          rig = createEscortCruiserModel(g.hullTex);
          speed = (8.4 + waveSpeedBonus * 0.8) * diffSpeedMult;
          labelOffsetY = 1.8;
        } else {
          words = [pickWordForTarget(g.wordMode, g.difficulty, 'asteroid', activeFirstLetters)];
          rig = createAsteroidModel(g.rockTex, 0.95 + Math.random() * 0.34);
          speed = (9.2 + waveSpeedBonus) * diffSpeedMult;
          labelOffsetY = 1.85;
        }

        // Compute normalized 3D converging velocity vector toward the starfighter
        const aimX = (Math.random() - 0.5) * 2.4;
        const aimY = -1.6 + (Math.random() - 0.5) * 1.4;
        const aimZ = 5.2;
        const dx = aimX - x;
        const dy = aimY - y;
        const dz = aimZ - z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
        vz = (dz / dist) * speed;
      }

      rig.group.position.set(x, y, z);
      g.scene.add(rig.group);

      const entity: EnemyEntity = {
        id: g.nextEntityId++,
        kind,
        words,
        wordIndex: 0,
        rig,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        speed,
        rotSpeedX: kind === 'asteroid' ? (Math.random() - 0.5) * 1.4 : 0,
        rotSpeedY: kind === 'asteroid' ? (Math.random() - 0.5) * 1.6 : 0,
        hitFlash: 0,
        labelOffsetY,
        dying: false,
        bossAttackTimer,
        bossMaxAttackTime,
        bossTargetZ,
        bossSalvoRemaining: kind === 'boss' ? 0 : undefined,
        bossSalvoShotTimer: kind === 'boss' ? 0 : undefined,
        bossNextSide: kind === 'boss' ? (Math.random() < 0.5 ? -1 : 1) : undefined,
      };

      g.enemies.push(entity);
      syncLabelSnapshots();
      syncHudSnapshot();
    },
    [syncHudSnapshot, syncLabelSnapshots]
  );

  // Launch a single uninterceptable Boss homing missile from either the left (-1) or right (+1) flank
  const launchSingleBossMissile = useCallback(
    (boss: EnemyEntity, side: -1 | 1) => {
      const g = gameRef.current;
      if (!g.scene) return;

      const missileSpeed =
        g.difficulty === 'very_easy'
          ? 8.0
          : g.difficulty === 'easy'
          ? 10.0
          : g.difficulty === 'normal'
          ? 12.5
          : g.difficulty === 'hard'
          ? 15.0
          : 18.0;

      const rig = createBossMissileModel();
      const mx = boss.x + side * 4.4;
      const my = boss.y + 0.35;
      const mz = boss.z + 1.4;

      // Stage 1: Blast strongly outward to the chosen flank before curving inward toward the starfighter
      const vx = side * (16.5 + Math.random() * 3.5);
      const vy = 2.0 + Math.random() * 2.8;
      const vz = 1.8;

      rig.group.position.set(mx, my, mz);
      rig.group.lookAt(mx + vx, my + vy, mz + vz);
      g.scene.add(rig.group);

      // Fiery ignition burst on that flank's launch bay
      spawnDebrisBurst(mx, my, mz, 12, 0xfb923c, 0.85);
      spawnShockwave(mx, my, mz, 0xef4444, 2.4, 0.32);

      g.bossMissiles.push({
        id: g.nextEntityId++,
        rig,
        x: mx,
        y: my,
        z: mz,
        vx,
        vy,
        vz,
        speed: missileSpeed,
        age: 0,
        side,
        trailTimer: 0,
      });

      g.cameraShake = Math.max(g.cameraShake, 0.25);
      hyperWarpAudio.playMissileLaunch(side);
    },
    [spawnDebrisBurst, spawnShockwave]
  );

  // Trigger Game Over & save high score
  const triggerGameOver = useCallback(() => {
    const g = gameRef.current;
    if (g.phase === 'gameover') return;
    g.phase = 'gameover';
    g.cameraShake = 1.6;
    g.timeScale = 0.3;
    g.slowMoTimer = 0.65;
    hyperWarpAudio.playExplosion('boss');
    hyperWarpAudio.playGameOver();

    if (g.starfighter) {
      const p = g.starfighter.group.position;
      spawnDebrisBurst(p.x, p.y, p.z, 70, 0x38bdf8, 1.3);
      spawnShockwave(p.x, p.y, p.z, 0xef4444, 7.5, 0.75);
    }

    setHighScores((prev) => {
      const currentBest = prev[g.wordMode] || 0;
      if (g.score > currentBest) {
        setIsNewRecord(true);
        return { ...prev, [g.wordMode]: g.score };
      }
      setIsNewRecord(false);
      return prev;
    });

    syncHudSnapshot();
    setPhase('gameover');
  }, [spawnDebrisBurst, spawnShockwave, syncHudSnapshot]);

  // Complete a word on an enemy (destroy or advance armor phase)
  const completeEnemyWord = useCallback(
    (enemy: EnemyEntity, fromNova = false) => {
      const g = gameRef.current;
      const mult = OVERDRIVE_MULTIPLIERS[g.overdriveTier] || 1;

      if (!fromNova) {
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.wordsCleared += 1;

        const prevTier = g.overdriveTier;
        const nextTier = g.combo >= 30 ? 3 : g.combo >= 18 ? 2 : g.combo >= 8 ? 1 : 0;
        g.overdriveTier = nextTier;
        if (nextTier > prevTier) {
          hyperWarpAudio.playOverdriveUp(nextTier);
          showBanner(`OVERDRIVE x${OVERDRIVE_MULTIPLIERS[nextTier]} KÍCH HOẠT!`, 'amber', 2.0);
        }
      }

      // Check if enemy has more words (Cruiser or Boss).
      // Supernova Ultimate obliterates regular enemies (including Cruisers) in one epic blast!
      if (enemy.wordIndex < enemy.words.length - 1 && (!fromNova || enemy.kind === 'boss')) {
        enemy.wordIndex += 1;
        enemy.hitFlash = 1.0;

        // If Boss, blow off one armor plate dramatically & reset its attack charge
        if (enemy.kind === 'boss') {
          const plates = enemy.rig.armorPlates;
          if (plates && plates.length > 0) {
            const popped = plates.pop()!;
            const worldPos = new THREE.Vector3();
            popped.getWorldPosition(worldPos);
            enemy.rig.group.remove(popped);
            disposeObject3D(popped);
            spawnDebrisBurst(worldPos.x, worldPos.y, worldPos.z, 34, 0xf59e0b, 1.35);
            spawnShockwave(worldPos.x, worldPos.y, worldPos.z, 0xf59e0b, 4.8, 0.45);
          }
          if (enemy.bossMaxAttackTime && enemy.bossAttackTimer !== undefined) {
            // Delay next missile salvo slightly on armor break without preventing Boss from attacking
            enemy.bossAttackTimer = Math.min(enemy.bossMaxAttackTime, enemy.bossAttackTimer + 1.1);
          }
          g.score += 180 * mult;
          g.cameraShake = Math.max(g.cameraShake, 0.55);
          hyperWarpAudio.playArmorBreak();
        } else {
          // Escort cruiser phase 1 cracked
          g.score += 80 * mult;
          g.cameraShake = Math.max(g.cameraShake, 0.3);
          spawnDebrisBurst(enemy.x, enemy.y, enemy.z, 18, 0xa855f7, 1.0);
          spawnShockwave(enemy.x, enemy.y, enemy.z, 0xa855f7, 2.8, 0.35);
          hyperWarpAudio.playArmorBreak();
        }

        // Clear typed input for next word on same target (keep locked!)
        g.typedBuffer = '';
        g.lastProgressLen = 0;
        setTypedInput('');
        syncLabelSnapshots();
        syncHudSnapshot();
        return;
      }

      // Enemy fully destroyed!
      const isBoss = enemy.kind === 'boss';
      const basePts =
        isBoss ? 1000 : enemy.kind === 'cruiser' ? 240 : enemy.kind === 'mine' ? 160 : 120;
      g.score += basePts * mult;

      if (!fromNova) {
        const novaGain = isBoss ? 50 : enemy.kind === 'cruiser' ? 28 : 18;
        const wasReady = g.novaCharge >= 100;
        g.novaCharge = Math.min(100, g.novaCharge + novaGain);
        if (!wasReady && g.novaCharge >= 100) {
          showBanner('SIÊU TÂN TINH NOVA SẴN SÀNG! NHẤN TAB', 'amber', 2.4);
          // Wait until 3 live enemies are on screen simultaneously before showing the Tab tutorial
        }
      }

      // Immediately unlock target & mark dying so player can type the next word with zero delay
      // while watching the final bullet smash into the target and detonate it!
      enemy.dying = true;
      if (g.lockedTargetId === enemy.id) {
        g.lockedTargetId = null;
        g.typedBuffer = '';
        g.lastProgressLen = 0;
        setTypedInput('');
      }

      if (fromNova) {
        // Nova destroys instantly without waiting for a bullet
        const explosionColor = isBoss
          ? 0xef4444
          : enemy.kind === 'cruiser'
          ? 0xa855f7
          : enemy.kind === 'mine'
          ? 0xf43f5e
          : 0xf59e0b;

        spawnDebrisBurst(
          enemy.x,
          enemy.y,
          enemy.z,
          isBoss ? 110 : enemy.kind === 'cruiser' ? 42 : 28,
          explosionColor,
          isBoss ? 1.85 : 1.15
        );
        spawnShockwave(
          enemy.x,
          enemy.y,
          enemy.z,
          explosionColor,
          isBoss ? 12.5 : enemy.kind === 'cruiser' ? 5.6 : 4.2,
          isBoss ? 0.85 : 0.48
        );
        g.cameraShake = Math.max(g.cameraShake, isBoss ? 1.5 : 0.42);
        hyperWarpAudio.playExplosion(isBoss ? 'boss' : enemy.kind === 'mine' ? 'small' : 'medium');
        g.enemies = g.enemies.filter((e) => e.id !== enemy.id);
        removeEnemy(enemy);
      }

      if (isBoss) {
        // Chain-detonate any remaining Boss missiles mid-air when the Boss is defeated
        g.bossMissiles.forEach((m) => {
          spawnDebrisBurst(m.x, m.y, m.z, 16, 0xfb923c, 0.9);
          spawnShockwave(m.x, m.y, m.z, 0xf97316, 3.0, 0.36);
          if (g.scene) g.scene.remove(m.rig.group);
          disposeObject3D(m.rig.group);
        });
        g.bossMissiles = [];

        g.bossesDefeated += 1;
        g.wave += 1;
        g.waveKills = 0;
        g.waveKillTarget = 12 + Math.min(g.wave * 2, 10);
        g.shield = Math.min(g.maxShield, g.shield + 1);
        g.timeScale = 0.28;
        g.slowMoTimer = 0.55;
        g.spawnTimer = 2.4;
        hyperWarpAudio.playWaveClear();
        showBanner(`TIÊU DIỆT BOSS! CHUYỂN SANG ĐỢT ${g.wave} (+1 KHIÊN)`, 'cyan', 2.8);
      } else {
        g.waveKills += 1;
        const bossExists = g.enemies.some((e) => e.kind === 'boss' && !e.dying);
        if (!bossExists && g.waveKills >= g.waveKillTarget) {
          hyperWarpAudio.playBossAlert();
          showBanner(`CẢNH BÁO: CHIẾN HẠM BOSS ĐỢT ${g.wave} ĐANG TỚI!`, 'red', 2.8);
          spawnEnemy('boss');
        }
      }

      if (g.tutStep === 'type_first' && !fromNova) {
        markTypingTutorialSeen('hyperwarp');
        g.tutStep = 'none';
        setTutorialStep('none');
        setTutorialSpot(null);
        lastTutSigRef.current = '';
      }

      syncLabelSnapshots();
      syncHudSnapshot();
    },
    [removeEnemy, showBanner, spawnDebrisBurst, spawnEnemy, spawnShockwave, syncHudSnapshot, syncLabelSnapshots]
  );

  const handleSkipTutorial = useCallback(() => {
    const g = gameRef.current;
    if (g.tutStep === 'nova_hud') {
      markTypingFeatureSeen('hyperwarp', 'nova');
    } else {
      markTypingTutorialSeen('hyperwarp');
    }
    g.tutStep = 'none';
    setTutorialStep('none');
    setTutorialSpot(null);
    lastTutSigRef.current = '';
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, []);

  const handleAdvanceTutorial = useCallback(() => {
    const g = gameRef.current;
    if (g.tutStep === 'nova_hud') {
      markTypingFeatureSeen('hyperwarp', 'nova');
      g.tutStep = 'none';
      setTutorialStep('none');
      setTutorialSpot(null);
      lastTutSigRef.current = '';
      showTutorialToast('Nhấn Tab bất cứ lúc nào khi Nova đầy 100%!');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else if (g.tutStep === 'type_first') {
      markTypingTutorialSeen('hyperwarp');
      g.tutStep = 'none';
      setTutorialStep('none');
      setTutorialSpot(null);
      lastTutSigRef.current = '';
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [showTutorialToast]);

  const seedInitialTutorialSpot = useCallback(() => {
    const rect = canvasMountRef.current?.getBoundingClientRect();
    const vw = rect && rect.width > 0 ? Math.round(rect.width) : 1280;
    const vh = rect && rect.height > 0 ? Math.round(rect.height) : 720;
    const firstEnemy = gameRef.current.enemies.find((e) => !e.dying);
    const word = firstEnemy?.words[firstEnemy.wordIndex] || '';
    lastTutSigRef.current = '';
    setTutorialSpot({
      x: Math.round(vw * 0.5),
      y: Math.round(vh * 0.44),
      w: 170,
      h: 118,
      vw,
      vh,
      word,
    });
  }, []);

  const handleOpenTutorial = useCallback(() => {
    const g = gameRef.current;
    if (g.phase !== 'playing') return;
    if (g.novaCharge >= 100) {
      g.tutStep = 'nova_hud';
      setTutorialStep('nova_hud');
      const mRect = canvasMountRef.current?.getBoundingClientRect();
      const bRect = novaBarRef.current?.getBoundingClientRect();
      const vw = mRect && mRect.width > 0 ? Math.round(mRect.width) : 1280;
      const vh = mRect && mRect.height > 0 ? Math.round(mRect.height) : 720;
      lastTutSigRef.current = '';
      setTutorialSpot(
        mRect && bRect && bRect.width > 0
          ? {
              x: Math.round(bRect.left - mRect.left - 8),
              y: Math.round(bRect.top - mRect.top - 8),
              w: Math.round(bRect.width + 16),
              h: Math.round(bRect.height + 16),
              vw,
              vh,
            }
          : { x: Math.round(vw * 0.5 - 140), y: vh - 96, w: 280, h: 64, vw, vh }
      );
      window.setTimeout(() => inputRef.current?.focus(), 20);
      return;
    }
    if (!g.enemies.some((e) => !e.dying)) {
      spawnEnemy('asteroid');
    }
    g.tutStep = 'type_first';
    setTutorialStep('type_first');
    seedInitialTutorialSpot();
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [seedInitialTutorialSpot, spawnEnemy]);

  // Keep ref synced so the 3D Supernova blast-wave loop can trigger progressive kills cleanly
  useEffect(() => {
    completeEnemyWordRef.current = completeEnemyWord;
  }, [completeEnemyWord]);

  // Activate Launched-Singularity 3D Supernova Ultimate
  const activateNovaUltimate = useCallback(() => {
    const g = gameRef.current;
    if (g.phase !== 'playing' || g.novaCharge < 100 || !g.supernova || g.supernova.active) return;

    if (g.tutStep === 'nova_hud') {
      markTypingFeatureSeen('hyperwarp', 'nova');
      g.tutStep = 'none';
      setTutorialStep('none');
      setTutorialSpot(null);
      lastTutSigRef.current = '';
    }

    g.novaCharge = 0;
    const shipPos = g.starfighter?.group.position;
    const launchX = shipPos ? shipPos.x : 0;
    const launchY = shipPos ? shipPos.y + 0.55 : -1.4;
    const launchZ = shipPos ? shipPos.z - 2.2 : 3.0;

    // Detonate squarely in the middle of the 3D battlefield (z = -34) so the ENTIRE multi-layer
    // Supernova fireball, 4 shockwave rings, and 24 light beams unfold right in front of the player!
    const targetX = launchX * 0.22;
    const targetY = 0.85;
    const targetZ = -34;

    const sn = g.supernova;
    sn.active = true;
    sn.age = 0;
    sn.detonated = false;
    sn.aftershockFired = false;
    sn.blastRadius = 0;
    sn.hitEnemyIds.clear();
    sn.launchPos.set(launchX, launchY, launchZ);
    sn.origin.set(targetX, targetY, targetZ);

    sn.rig.reset();
    sn.rig.group.position.copy(sn.launchPos);
    sn.rig.group.visible = true;
    sn.rig.chargeCore.visible = true;
    sn.rig.chargeHalo.visible = true;
    sn.rig.chargeRingA.visible = true;
    sn.rig.chargeRingB.visible = true;
    sn.rig.chargeCore.scale.setScalar(0.65);
    sn.rig.chargeHalo.scale.setScalar(0.8);
    sn.rig.chargeRingA.scale.setScalar(1.4);
    sn.rig.chargeRingB.scale.setScalar(1.4);

    g.cameraShake = Math.max(g.cameraShake, 0.55);
    hyperWarpAudio.playNovaEMP();
    showBanner('SIÊU TÂN TINH NOVA — KHAI HỎA!', 'amber', 2.6);

    syncHudSnapshot();
    inputRef.current?.focus();
  }, [showBanner, syncHudSnapshot]);

  // Start / Restart Run
  const startGame = useCallback(() => {
    hyperWarpAudio.unlock();
    clearAllCombatEntities();

    const g = gameRef.current;
    g.score = 0;
    g.wave = 1;
    g.waveKills = 0;
    g.waveKillTarget = 12;
    g.shield = 5;
    g.maxShield = 5;
    g.combo = 0;
    g.maxCombo = 0;
    g.overdriveTier = 0;
    g.novaCharge = 40; // Start with 40% charge so players unlock their first Supernova quickly!
    g.bossesDefeated = 0;
    g.wordsCleared = 0;
    g.correctKeystrokes = 0;
    g.totalKeystrokes = 0;
    g.startTimeMs = performance.now();
    g.spawnTimer = 0.7;
    g.shieldFlash = 0;
    g.cameraShake = 0;
    g.timeScale = 1.0;
    g.slowMoTimer = 0;
    g.phase = 'playing';

    setSettingsOpen(false);
    setIsNewRecord(false);
    setPhase('playing');
    spawnEnemy('asteroid');
    if (initTypingTutorialForRun('hyperwarp', g.difficulty, ['nova'])) {
      g.tutStep = 'type_first';
      setTutorialStep('type_first');
      seedInitialTutorialSpot();
    } else {
      g.tutStep = 'none';
      setTutorialStep('none');
      lastTutSigRef.current = '';
      setTutorialSpot(null);
      showBanner('ĐỢT 1 — KHAI HỎA!', 'cyan', 2.0);
    }
    syncHudSnapshot();
    window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [clearAllCombatEntities, seedInitialTutorialSpot, showBanner, spawnEnemy, syncHudSnapshot]);

  // Process typed text changes (works for both direct typing & Vietnamese IME)
  const processTypedValue = useCallback(
    (rawValue: string) => {
      const g = gameRef.current;
      if (g.phase !== 'playing') return;

      const value = rawValue.normalize('NFC');
      if (value.length === 0) {
        g.typedBuffer = '';
        g.lockedTargetId = null;
        g.lastProgressLen = 0;
        setTypedInput('');
        syncLabelSnapshots();
        return;
      }

      // 1. If we already have a locked target, verify it still exists and is alive
      let target = g.enemies.find((e) => e.id === g.lockedTargetId && !e.dying) || null;

      // 2. If no locked target, search for best matching enemy (closest 3D distance to ship first)
      if (!target) {
        const shipPos = g.starfighter?.group.position;
        const distSq = (e: EnemyEntity) => {
          const sx = shipPos ? shipPos.x : 0;
          const sy = shipPos ? shipPos.y : -2;
          const sz = shipPos ? shipPos.z : 5.2;
          const dx = e.x - sx;
          const dy = e.y - sy;
          const dz = e.z - sz;
          return dx * dx + dy * dy + dz * dz;
        };
        const sorted = g.enemies.filter((e) => !e.dying).sort((a, b) => distSq(a) - distSq(b));
        // Prefer exact prefix match first
        let best = sorted.find((e) => {
          const word = e.words[e.wordIndex] || '';
          const res = evaluateWordMatch(value, word, g.wordMode);
          return res.isExactComplete || res.exactPrefixLen > 0;
        });
        // Fallback to Vietnamese base-character prefix match
        if (!best && g.wordMode === 'vi_accent') {
          best = sorted.find((e) => {
            const word = e.words[e.wordIndex] || '';
            const res = evaluateWordMatch(value, word, g.wordMode);
            return res.isValidPrefix && res.basePrefixLen > 0;
          });
        }

        if (best) {
          target = best;
          g.lockedTargetId = best.id;
          g.lastProgressLen = 0;
          hyperWarpAudio.playLockOn();
        } else {
          // No enemy matches this starting character
          g.totalKeystrokes += 1;
          g.combo = 0;
          g.overdriveTier = 0;
          coachFeedback.current?.(value.slice(-1),false);
          hyperWarpAudio.playError();
          setInputErrorFlash(true);
          window.setTimeout(() => setInputErrorFlash(false), 180);

          g.typedBuffer = '';
          setTypedInput('');
          syncHudSnapshot();
          return;
        }
      }

      const activeWord = target.words[target.wordIndex] || '';
      const match = evaluateWordMatch(value, activeWord, g.wordMode);

      if (value.length > g.typedBuffer.length && (match.isExactComplete || match.isValidPrefix)) {
        coachFeedback.current?.(value.slice(-1),true);
      }
      if (match.isExactComplete) {
        g.correctKeystrokes += 1;
        g.totalKeystrokes += 1;
        const willDestroy = target.wordIndex >= target.words.length - 1;
        fireLaserAt(target, willDestroy);
        hyperWarpAudio.playLaser(g.combo);
        completeEnemyWord(target, false);
        return;
      }

      if (match.isValidPrefix) {
        const currentProgress = Math.max(match.exactPrefixLen, match.basePrefixLen);
        const exactIncreased = match.exactPrefixLen > g.lastProgressLen;
        const progressAdvanced = currentProgress > g.lastProgressLen || value.length > g.typedBuffer.length;

        g.typedBuffer = value;
        setTypedInput(value);

        if (progressAdvanced || exactIncreased) {
          g.correctKeystrokes += 1;
          g.totalKeystrokes += 1;
          g.lastProgressLen = currentProgress;
          fireLaserAt(target, false);
          hyperWarpAudio.playLaser(g.combo);
        }

        syncLabelSnapshots();
        syncHudSnapshot();
      } else {
        // Typo on locked target
        g.totalKeystrokes += 1;
        g.combo = 0;
        g.overdriveTier = 0;
        coachFeedback.current?.(value.slice(-1),false);
        hyperWarpAudio.playError();
        setInputErrorFlash(true);
        window.setTimeout(() => setInputErrorFlash(false), 180);

        if (g.wordMode !== 'vi_accent') {
          // Reject wrong char immediately so player stays right on track
          setTypedInput(g.typedBuffer);
        } else {
          // In Vietnamese accented mode, keep previous valid buffer unless backspace
          if (value.length < g.typedBuffer.length) {
            g.typedBuffer = value;
            setTypedInput(value);
          } else {
            setTypedInput(g.typedBuffer);
          }
        }
        syncHudSnapshot();
      }
    },
    [completeEnemyWord, fireLaserAt, spawnDebrisBurst, syncHudSnapshot, syncLabelSnapshots]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (isComposingRef.current) {
      // Show live IME composition in input box without rejecting mid-stroke
      setTypedInput(val);
      return;
    }
    processTypedValue(val);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    processTypedValue(e.currentTarget.value);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const g = gameRef.current;

    if (e.key === 'Tab') {
      e.preventDefault();
      activateNovaUltimate();
      return;
    }

    if (e.key === 'Escape') {
      // Handled centrally in window keydown listener so ESC always toggles Pause cleanly
      e.preventDefault();
      return;
    }

    // Optional built-in Telex handling (only when user explicitly toggles it on in vi_accent mode)
    if (
      g.phase === 'playing' &&
      g.wordMode === 'vi_accent' &&
      g.builtInTelex &&
      !isComposingRef.current &&
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      const transformed = applyBuiltInTelex(g.typedBuffer, e.key);
      processTypedValue(transformed);
    }
  };

  // Global keyboard shortcuts (keep typing focused & allow Tab / Escape to pause & resume)
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (g.phase === 'playing') {
          setSettingsOpen(false);
          setPhase('paused');
        } else if (g.phase === 'paused') {
          setPhase('playing');
          window.setTimeout(() => inputRef.current?.focus(), 20);
        } else {
          setSettingsOpen(false);
        }
        return;
      }

      if (g.phase === 'playing') {
        if (e.key === 'Tab') {
          e.preventDefault();
          activateNovaUltimate();
          return;
        }
        if (document.activeElement !== inputRef.current) {
          inputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [activateNovaUltimate]);

  // =========================================================================
  // MAIN THREE.JS WEBGL ENGINE LIFECYCLE (mounted once in isolated ref div)
  // =========================================================================
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    // 1. Software WebGL detection (renderer string only, never UA)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Trình duyệt hiện chưa hỗ trợ tăng tốc WebGL 3D.');
      return;
    }

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    // WebGL context loss/restore guards
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('Ngữ cảnh đồ họa 3D tạm gián đoạn. Đang thử khôi phục...');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 2. Scene, Expansive Deep-Space Fog & Studio RoomEnvironment reflection map
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040710);
    scene.fog = new THREE.FogExp2(0x040710, 0.0052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 360);
    camera.position.set(0, 3.2, 12.2);
    camera.lookAt(0, 0.5, -24);

    // 3. Calibrated Low-Glare 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1120, 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
    keyLight.position.set(12, 16, 18);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-12, -4, -18);
    scene.add(rimLight);

    const engineLight = new THREE.PointLight(0x38bdf8, 1.6, 12);
    engineLight.position.set(0, -0.5, 7.5);
    scene.add(engineLight);

    const muzzleLight = new THREE.PointLight(0x38bdf8, 0, 12);
    scene.add(muzzleLight);

    const explosionLight = new THREE.PointLight(0xf59e0b, 0, 130);
    scene.add(explosionLight);

    // 4. Calibrated Post-Processing Bloom (high threshold, low glare)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.28,
        0.24,
        0.96
      );
      composer.addPass(bloomPass);
    }

    // 5. Procedural Textures, Open Deep-Space Starfield, Target Reticle & Starfighter
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const hullTex = createHullTexture(maxAniso);
    const rockTex = createAsteroidTexture(maxAniso);

    const spaceField = createSpaceFieldSystem();
    scene.add(spaceField.group);

    const targetReticle = createTargetLockReticle();
    scene.add(targetReticle);

    const starfighter = createStarfighterModel(hullTex, isSoftwareGl);
    starfighter.group.position.set(0, -2.0, 5.2);
    scene.add(starfighter.group);

    // Pooled InstancedMesh for 3D explosion debris shards (560 max to fuel huge Supernova bursts)
    const DEBRIS_COUNT = 560;
    const debrisGeo = new THREE.OctahedronGeometry(0.5, 0);
    const debrisMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.72,
      roughness: 0.32,
      metalness: 0.5,
    });
    const debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_COUNT);
    debrisMesh.frustumCulled = false;
    scene.add(debrisMesh);

    const debrisPool: DebrisParticle[] = [];
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      debrisPool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        vrx: 0,
        vry: 0,
        scale: 0,
        age: 0,
        maxAge: 0.5,
        color: new THREE.Color(0xf59e0b),
      });
      _dummy.position.set(0, 0, 9999);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      debrisMesh.setMatrixAt(i, _dummy.matrix);
      debrisMesh.setColorAt(i, debrisPool[i].color);
    }
    debrisMesh.instanceMatrix.needsUpdate = true;
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;

    // Multi-stage 3D Supernova Ultimate Rig (reused, zero runtime allocations)
    const supernovaRig = createSupernovaRig();
    scene.add(supernovaRig.group);

    // Shared glowing 3D Plasma Bullet geometries/materials (bright white-hot core + glowing outer shell)
    const bulletCoreGeo = new THREE.CapsuleGeometry(0.14, 1.5, 6, 10);
    const bulletGlowGeo = new THREE.CapsuleGeometry(0.3, 2.1, 6, 10);
    const bulletCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const bulletGlowCyan = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const bulletGlowAmber = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const shockRingGeo = new THREE.TorusGeometry(1.0, 0.09, 8, 28);
    const shockCoreGeo = new THREE.SphereGeometry(0.95, 14, 14);

    // Store scene references into gameRef
    const g = gameRef.current;
    g.scene = scene;
    g.starfighter = starfighter;
    g.hullTex = hullTex;
    g.rockTex = rockTex;
    g.explosionLight = explosionLight;
    g.muzzleLight = muzzleLight;
    g.debris = debrisPool;
    g.supernova = {
      active: false,
      age: 0,
      detonated: false,
      aftershockFired: false,
      launchPos: new THREE.Vector3(0, -1.4, 3),
      origin: new THREE.Vector3(0, 0.85, -34),
      blastRadius: 0,
      hitEnemyIds: new Set<number>(),
      rig: supernovaRig,
    };
    g.bulletCoreGeo = bulletCoreGeo;
    g.bulletGlowGeo = bulletGlowGeo;
    g.bulletCoreMat = bulletCoreMat;
    g.bulletGlowCyan = bulletGlowCyan;
    g.bulletGlowAmber = bulletGlowAmber;
    g.shockRingGeo = shockRingGeo;
    g.shockCoreGeo = shockCoreGeo;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Handle responsive resize
    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    // 6. Frame-rate Independent Animation Loop with Software-WebGL Pacing
    const startTime = performance.now();
    let lastTime = startTime;
    let frameId = 0;
    let disposed = false;
    let hudTickAccumulator = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      // Smooth time dilation recovery (slow-motion on Nova / Boss explosion)
      if (g.slowMoTimer > 0) {
        g.slowMoTimer -= rawDt;
      } else {
        g.timeScale = THREE.MathUtils.damp(g.timeScale, 1.0, 6, rawDt);
      }
      const dt = g.phase === 'paused' ? 0 : rawDt * g.timeScale;

      // Determine tunnel mood color & overdrive factor
      const bossActive = g.enemies.some((e) => e.kind === 'boss');
      const overdriveFactor = g.phase === 'playing' ? g.overdriveTier / 3 : 0;

      if (bossActive && g.phase === 'playing') {
        _targetAccent.copy(_colorRed);
      } else if (g.overdriveTier >= 3) {
        _targetAccent.copy(_colorMagenta);
      } else if (g.overdriveTier >= 1) {
        _targetAccent.copy(_colorAmber);
      } else {
        _targetAccent.copy(_colorCyan);
      }

      // Open-space speed dust
      const spaceSpeed =
        g.phase === 'playing'
          ? 24 + g.wave * 2.5 + g.overdriveTier * 12
          : g.phase === 'menu'
          ? 18
          : 6;

      spaceField.update(dt, spaceSpeed, overdriveFactor, _targetAccent, elapsed);

      // Update Starfighter kinematics + active 3D aim & focus toward locked target
      const lockedEnemy = g.enemies.find((e) => e.id === g.lockedTargetId && !e.dying);
      const targetShipX =
        g.phase === 'playing' && lockedEnemy
          ? THREE.MathUtils.clamp(lockedEnemy.x * 0.24, -4.5, 4.5)
          : Math.sin(elapsed * 0.9) * 1.1;
      const targetShipY =
        g.phase === 'playing' && lockedEnemy
          ? THREE.MathUtils.clamp(lockedEnemy.y * 0.16 - 1.9, -3.2, -0.4)
          : -2.0 + Math.cos(elapsed * 1.3) * 0.28;

      const prevX = starfighter.group.position.x;
      starfighter.group.position.x = THREE.MathUtils.damp(
        starfighter.group.position.x,
        targetShipX,
        6.0,
        rawDt
      );
      starfighter.group.position.y = THREE.MathUtils.damp(
        starfighter.group.position.y,
        targetShipY,
        6.0,
        rawDt
      );

      const lateralVel = (starfighter.group.position.x - prevX) / Math.max(rawDt, 0.001);
      let targetYaw = -lateralVel * 0.025;
      let targetPitch = Math.sin(elapsed * 1.1) * 0.04;
      let targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.08, -0.58, 0.58);

      if (g.phase === 'playing' && lockedEnemy) {
        const dx = lockedEnemy.x - starfighter.group.position.x;
        const dy = lockedEnemy.y - starfighter.group.position.y;
        const dz = Math.max(4, starfighter.group.position.z - lockedEnemy.z);
        targetYaw = THREE.MathUtils.clamp(-Math.atan2(dx, dz), -0.68, 0.68);
        targetPitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.42, 0.45);
        targetRoll = THREE.MathUtils.clamp(-dx * 0.022 - lateralVel * 0.05, -0.62, 0.62);
      }

      starfighter.group.rotation.z = THREE.MathUtils.damp(
        starfighter.group.rotation.z,
        targetRoll,
        8.0,
        rawDt
      );
      starfighter.group.rotation.x = THREE.MathUtils.damp(
        starfighter.group.rotation.x,
        targetPitch,
        8.0,
        rawDt
      );
      starfighter.group.rotation.y = THREE.MathUtils.damp(
        starfighter.group.rotation.y,
        targetYaw,
        8.0,
        rawDt
      );

      // Snap & animate 3D target-lock reticle around focused enemy
      if (g.phase === 'playing' && lockedEnemy) {
        targetReticle.visible = true;
        targetReticle.position.set(lockedEnemy.x, lockedEnemy.y, lockedEnemy.z);
        const reticleScale =
          lockedEnemy.kind === 'boss'
            ? 2.65
            : lockedEnemy.kind === 'cruiser'
            ? 1.45
            : lockedEnemy.kind === 'mine'
            ? 0.95
            : 1.2;
        const pulse = reticleScale * (1 + Math.sin(elapsed * 10) * 0.05);
        targetReticle.scale.setScalar(pulse);
        targetReticle.lookAt(camera.position);
        targetReticle.rotateZ(elapsed * 2.2);
      } else {
        targetReticle.visible = false;
      }

      // Animate engine exhaust plumes & trim colors
      const plumePulse = 0.85 + Math.sin(elapsed * 42) * 0.18 + overdriveFactor * 0.65;
      starfighter.leftPlume.scale.set(1, 1, plumePulse);
      starfighter.rightPlume.scale.set(1, 1, plumePulse * 0.96);
      starfighter.trimMaterials.forEach((m) => {
        m.emissive.lerp(_targetAccent, Math.min(1, rawDt * 4));
      });
      engineLight.position.set(
        starfighter.group.position.x,
        starfighter.group.position.y - 0.2,
        starfighter.group.position.z + 2.2
      );
      engineLight.color.lerp(_targetAccent, Math.min(1, rawDt * 4));

      // Shield hit flash decay
      if (g.shieldFlash > 0) {
        g.shieldFlash = Math.max(0, g.shieldFlash - rawDt * 2.4);
        const sMat = starfighter.shieldMesh.material as THREE.MeshBasicMaterial;
        sMat.opacity = g.shieldFlash * 0.72;
        sMat.color.setHex(g.shield <= 1 ? 0xef4444 : 0x38bdf8);
        starfighter.shieldMesh.rotation.y += rawDt * 2.5;
      }

      // Dynamic camera mode + smooth focus tracking toward locked enemy + Overdrive/Supernova FOV kick
      const isCloseCam = g.cameraMode === 'cockpit_close';
      const targetCamX = starfighter.group.position.x * (isCloseCam ? 0.68 : 0.5);
      const targetCamY = starfighter.group.position.y + (isCloseCam ? 1.85 : 3.85);
      const targetCamZ = isCloseCam ? 8.3 : 12.2;
      if (!g.supernova?.active || g.supernova.detonated) {
        g.novaFovKick = THREE.MathUtils.damp(g.novaFovKick, 0, 3.8, rawDt);
      }
      const targetFov = THREE.MathUtils.clamp(
        (isCloseCam ? 72 : 64) + overdriveFactor * 10 + g.novaFovKick,
        54,
        96
      );

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5.5, rawDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 5.5, rawDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5.5, rawDt);

      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, rawDt);
        camera.updateProjectionMatrix();
      }

      // Apply damped camera shake
      if (g.cameraShake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * g.cameraShake * 0.7;
        camera.position.y += (Math.random() - 0.5) * g.cameraShake * 0.7;
        g.cameraShake = THREE.MathUtils.damp(g.cameraShake, 0, 8.5, rawDt);
      }

      // Smoothly focus camera lookAt toward the currently locked target
      const desiredLookX =
        g.phase === 'playing' && lockedEnemy
          ? THREE.MathUtils.clamp(lockedEnemy.x * 0.42, -11, 11)
          : starfighter.group.position.x * 0.35;
      const desiredLookY =
        g.phase === 'playing' && lockedEnemy
          ? THREE.MathUtils.clamp(lockedEnemy.y * 0.38, -5, 9)
          : starfighter.group.position.y * 0.25 + 0.6;
      const desiredLookZ =
        g.phase === 'playing' && lockedEnemy ? Math.min(-18, lockedEnemy.z * 0.65) : -28;

      if (!camera.userData.lookTarget) {
        camera.userData.lookTarget = new THREE.Vector3(0, 0.6, -28);
      }
      const lt = camera.userData.lookTarget as THREE.Vector3;
      lt.x = THREE.MathUtils.damp(lt.x, desiredLookX, 5.5, rawDt);
      lt.y = THREE.MathUtils.damp(lt.y, desiredLookY, 5.5, rawDt);
      lt.z = THREE.MathUtils.damp(lt.z, desiredLookZ, 5.5, rawDt);
      camera.lookAt(lt);

      // Decay dynamic explosion & muzzle lights
      if (explosionLight.intensity > 0.05) {
        explosionLight.intensity = THREE.MathUtils.damp(explosionLight.intensity, 0, 8, rawDt);
      }
      if (muzzleLight.intensity > 0.05) {
        muzzleLight.intensity = THREE.MathUtils.damp(muzzleLight.intensity, 0, 18, rawDt);
      }

      // Banner auto-clear timer
      if (g.bannerTimer > 0) {
        g.bannerTimer -= rawDt;
        if (g.bannerTimer <= 0 && g.bannerText) {
          g.bannerText = null;
          syncHudSnapshot();
        }
      }

      // ===============================================================
      // ACTIVE GAMEPLAY SIMULATION
      // ===============================================================
      if (g.phase === 'playing' && dt > 0) {
        // Enemy Spawning (5 graduated difficulty tiers)
        const hasBoss = g.enemies.some((e) => e.kind === 'boss');
        const maxActive =
          g.difficulty === 'very_easy'
            ? 3
            : g.difficulty === 'easy'
            ? Math.min(3 + Math.floor(g.wave / 3), 4)
            : g.difficulty === 'normal'
            ? Math.min(4 + Math.floor(g.wave / 3), 5)
            : g.difficulty === 'hard'
            ? Math.min(4 + Math.floor(g.wave / 2), 5)
            : Math.min(5 + Math.floor(g.wave / 2), 6);

        const tutPaused = g.tutStep !== 'none';
        const awaitingNovaTrio =
          g.novaCharge >= 100 && !hasSeenTypingFeature('hyperwarp', 'nova') && g.tutStep === 'none';

        if (!hasBoss && !tutPaused) {
          g.spawnTimer -= dt;
          if (awaitingNovaTrio && g.spawnTimer > 0.45) {
            g.spawnTimer = 0.45;
          }
          if (g.spawnTimer <= 0 && g.enemies.length < maxActive) {
            spawnEnemy();
            const baseInterval =
              g.difficulty === 'very_easy'
                ? 3.1
                : g.difficulty === 'easy'
                ? 2.55
                : g.difficulty === 'normal'
                ? 2.1
                : g.difficulty === 'hard'
                ? 1.85
                : 1.55;
            const waveStep =
              g.difficulty === 'very_easy' ? 0.05 : g.difficulty === 'easy' ? 0.06 : 0.08;
            g.spawnTimer = awaitingNovaTrio
              ? 0.45
              : Math.max(0.95, baseInterval - (g.wave - 1) * waveStep);
          }
        }

        // Open Supernova Tab tutorial only when 3 live enemies are simultaneously on screen
        if (awaitingNovaTrio) {
          const aliveCount = g.enemies.reduce((acc, e) => acc + (e.dying ? 0 : 1), 0);
          if (aliveCount >= 3) {
            g.tutStep = 'nova_hud';
            setTutorialStep('nova_hud');
            const mRect = canvasMountRef.current?.getBoundingClientRect();
            const bRect = novaBarRef.current?.getBoundingClientRect();
            const vw = mRect && mRect.width > 0 ? Math.round(mRect.width) : 1280;
            const vh = mRect && mRect.height > 0 ? Math.round(mRect.height) : 720;
            lastTutSigRef.current = '';
            setTutorialSpot(
              mRect && bRect && bRect.width > 0
                ? {
                    x: Math.round(bRect.left - mRect.left - 8),
                    y: Math.round(bRect.top - mRect.top - 8),
                    w: Math.round(bRect.width + 16),
                    h: Math.round(bRect.height + 16),
                    vw,
                    vh,
                  }
                : { x: Math.round(vw * 0.5 - 140), y: vh - 96, w: 280, h: 64, vw, vh }
            );
          }
        }

        // Advance enemies & check collisions / boss attacks
        let needLabelSync = false;
        let needHudSync = false;
        const hitEnemies: EnemyEntity[] = [];

        for (let i = 0; i < g.enemies.length; i++) {
          const e = g.enemies[i];
          if (e.dying) {
            // Brief recoil spin until final killing bullet hits
            e.rig.group.rotation.x += rawDt * 4;
            e.rig.group.rotation.y += rawDt * 4;
            continue;
          }
          const prevDist = Math.hypot(
            e.x - starfighter.group.position.x,
            e.y - starfighter.group.position.y,
            e.z - starfighter.group.position.z
          );
          const wasDanger = e.kind !== 'boss' && prevDist < 22;

          if (e.kind === 'boss') {
            // Fly in to combat zone, sweep across space, gradually advance toward the starfighter, and launch flank missile salvos!
            const targetZ = e.bossTargetZ ?? -36;
            if (e.z < targetZ) {
              const approachSpeed = e.z < -38 ? e.speed : 3.2;
              e.z = Math.min(targetZ, e.z + approachSpeed * dt);
            } else {
              // Gentle relentless forward pressure so Boss can eventually collide if left unchecked
              e.z += 0.65 * dt;
              e.bossTargetZ = Math.max(targetZ, e.z);
            }

            if (e.z >= -38) {
              e.x = Math.sin(elapsed * 0.65) * 8.2;
              e.y = 2.2 + Math.cos(elapsed * 0.95) * 2.6;

              // Difficulty-scaled sequential flank missile salvo (fires 1 missile at a time, alternating left/right!)
              const salvoCount =
                g.difficulty === 'very_easy'
                  ? 1
                  : g.difficulty === 'easy' || g.difficulty === 'normal'
                  ? 2
                  : g.difficulty === 'hard'
                  ? 3
                  : 4;
              const shotInterval =
                g.difficulty === 'very_easy'
                  ? 1.2
                  : g.difficulty === 'easy'
                  ? 1.1
                  : g.difficulty === 'normal'
                  ? 0.9
                  : g.difficulty === 'hard'
                  ? 0.72
                  : 0.55;

              if ((e.bossSalvoRemaining ?? 0) > 0) {
                // Currently firing a queued salvo one-by-one from alternating flanks
                e.bossSalvoShotTimer = (e.bossSalvoShotTimer ?? 0) - dt;
                if (e.rig.chargeRing) {
                  e.rig.chargeRing.scale.setScalar(1.45 + Math.sin(elapsed * 22) * 0.16);
                  e.rig.chargeRing.rotation.z += dt * 12;
                }
                if (e.bossSalvoShotTimer <= 0) {
                  const side: -1 | 1 = e.bossNextSide ?? -1;
                  e.bossNextSide = side === -1 ? 1 : -1;
                  e.bossSalvoRemaining = (e.bossSalvoRemaining ?? 1) - 1;
                  e.bossSalvoShotTimer = shotInterval;
                  launchSingleBossMissile(e, side);
                }
              } else if (e.bossAttackTimer !== undefined && e.bossMaxAttackTime) {
                e.bossAttackTimer -= dt;
                if (e.rig.chargeRing) {
                  const ratio = THREE.MathUtils.clamp(1 - e.bossAttackTimer / e.bossMaxAttackTime, 0, 1);
                  e.rig.chargeRing.scale.setScalar(0.65 + ratio * 1.05);
                  e.rig.chargeRing.rotation.z += dt * (2.5 + ratio * 8.5);
                }
                if (e.bossAttackTimer <= 0) {
                  // Start sequential flank salvo: fire missile #1 immediately, queue remaining one-by-one
                  e.bossAttackTimer = e.bossMaxAttackTime;
                  e.bossTargetZ = Math.min(4.0, (e.bossTargetZ ?? -36) + 4.8);
                  const side: -1 | 1 = e.bossNextSide ?? -1;
                  e.bossNextSide = side === -1 ? 1 : -1;
                  launchSingleBossMissile(e, side);
                  e.bossSalvoRemaining = Math.max(0, salvoCount - 1);
                  e.bossSalvoShotTimer = shotInterval;
                  showBanner('BOSS PHÓNG TÊN LỬA!', 'red', 1.5);
                  needHudSync = true;
                }
              }
            }
          } else if (tutPaused) {
            // Keep target gently floating in clear range during the guided tutorial
            if (e.z < -26) {
              e.x += e.vx * dt * 0.65;
              e.y += e.vy * dt * 0.65;
              e.z += e.vz * dt * 0.65;
            }
          } else {
            // Multi-directional 3D flight converging on the player starfighter
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.z += e.vz * dt;
          }

          e.rig.group.position.set(e.x, e.y, e.z);

          // Spin parts / orient cruisers toward player
          if (e.kind === 'asteroid') {
            e.rig.group.rotation.x += e.rotSpeedX * dt;
            e.rig.group.rotation.y += e.rotSpeedY * dt;
          } else if (e.kind === 'cruiser') {
            e.rig.group.lookAt(starfighter.group.position);
          } else if (e.kind === 'mine') {
            e.rig.spinParts[0].rotation.x += dt * 3.2;
            e.rig.spinParts[0].rotation.y += dt * 2.1;
            e.rig.spinParts[1].rotation.y -= dt * 3.4;
            e.rig.spinParts[1].rotation.z += dt * 2.6;
          } else if (e.kind === 'boss') {
            e.rig.spinParts[0].rotation.y += dt * 1.6;
            e.rig.spinParts[0].rotation.x += dt * 0.9;
            e.rig.spinParts[1].rotation.z += dt * 1.8;
            e.rig.spinParts[2].rotation.z -= dt * 1.1;
            e.rig.spinParts[2].rotation.y += dt * 0.6;
          }

          // Hit flash emissive pulse decay
          if (e.hitFlash > 0) {
            e.hitFlash = Math.max(0, e.hitFlash - rawDt * 4.5);
            e.rig.hitFlashMaterials.forEach((m) => {
              m.emissiveIntensity = 1.2 + e.hitFlash * 3.5;
            });
          } else {
            const locked = g.lockedTargetId === e.id;
            e.rig.hitFlashMaterials.forEach((m, idx) => {
              m.emissiveIntensity = locked ? (idx === 0 ? 1.25 : 2.5) : idx === 0 ? 0.78 : 1.95;
            });
          }

          const curDist = Math.hypot(
            e.x - starfighter.group.position.x,
            e.y - starfighter.group.position.y,
            e.z - starfighter.group.position.z
          );
          const isNowDanger = e.kind !== 'boss' && curDist < 22;
          if (isNowDanger !== wasDanger) {
            needLabelSync = true;
          }

          // Direct Boss ramming collision with player starfighter
          if (e.kind === 'boss' && (curDist < 6.4 || e.z >= -0.5)) {
            spawnDebrisBurst(e.x, e.y, 2.5, 42, 0xef4444, 1.45);
            spawnShockwave(e.x, e.y, 2.5, 0xef4444, 7.5, 0.55);
            // Recoil Boss back to combat range after ramming impact
            e.z = -30;
            e.bossTargetZ = -30;
            e.rig.group.position.set(e.x, e.y, e.z);
            g.shield -= 1;
            g.combo = 0;
            g.overdriveTier = 0;
            g.shieldFlash = 1.0;
            g.cameraShake = 1.45;
            hyperWarpAudio.playShieldHit();
            showBanner('BOSS VA CHẠM PHI THUYỀN! KHIÊN -1', 'red', 1.8);
            needHudSync = true;
            if (g.shield <= 0) {
              triggerGameOver();
              break;
            }
          }

          // Impact with player starfighter (true 3D distance or passed behind plane)
          if (e.kind !== 'boss' && (curDist < 3.6 || e.z > 5.4)) {
            hitEnemies.push(e);
          }
        }

        // Process enemies that collided with player ship (shield protected during guided tutorial)
        if (hitEnemies.length > 0 && g.phase === 'playing' && !tutPaused) {
          hitEnemies.forEach((he) => {
            g.enemies = g.enemies.filter((x) => x.id !== he.id);
            spawnDebrisBurst(he.x, he.y, 4.2, 24, 0xef4444, 1.0);
            spawnShockwave(he.x, he.y, 4.2, 0xef4444, 4.0, 0.42);
            removeEnemy(he);

            g.shield -= 1;
            g.combo = 0;
            g.overdriveTier = 0;
            g.shieldFlash = 1.0;
            g.cameraShake = 1.0;
            hyperWarpAudio.playShieldHit();
          });
          needLabelSync = true;
          needHudSync = true;
          if (g.shield <= 0) {
            triggerGameOver();
          }
        }

        // Update uninterceptable Boss homing missiles (2-stage flank launch -> curved homing strike)
        if (g.bossMissiles.length > 0 && g.phase === 'playing') {
          for (let i = g.bossMissiles.length - 1; i >= 0; i--) {
            const m = g.bossMissiles[i];
            m.age += dt;
            if (m.age < 0.9) {
              // Stage 1: flare outward left or right from Boss flank bay
              const drag = Math.exp(-0.95 * dt);
              m.vx *= drag;
              m.vy *= Math.exp(-0.8 * dt);
              m.vz += 6.5 * dt;
            } else {
              // Stage 2: curve smoothly straight into the player starfighter
              const tx = starfighter.group.position.x - m.x;
              const ty = starfighter.group.position.y + 0.15 - m.y;
              const tz = starfighter.group.position.z - m.z;
              const d = Math.hypot(tx, ty, tz) || 1;
              const desiredVx = (tx / d) * m.speed;
              const desiredVy = (ty / d) * m.speed;
              const desiredVz = (tz / d) * m.speed;
              const turn = Math.min(1, dt * 3.5);
              m.vx += (desiredVx - m.vx) * turn;
              m.vy += (desiredVy - m.vy) * turn;
              m.vz += (desiredVz - m.vz) * turn;
            }

            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.z += m.vz * dt;
            m.rig.group.position.set(m.x, m.y, m.z);

            _projVec.set(m.x + m.vx, m.y + m.vy, m.z + m.vz);
            m.rig.group.lookAt(_projVec);
            if (m.rig.spinParts[0]) {
              const flameScale = 0.8 + Math.sin(elapsed * 45 + m.id) * 0.34;
              m.rig.spinParts[0].scale.set(1, 1, flameScale);
            }

            // Fiery exhaust spark trail
            m.trailTimer += dt;
            if (m.trailTimer >= 0.08) {
              m.trailTimer = 0;
              spawnDebrisBurst(m.x, m.y, m.z, 1, 0xfb923c, 0.36);
            }

            const distToShip = Math.hypot(
              m.x - starfighter.group.position.x,
              m.y - starfighter.group.position.y,
              m.z - starfighter.group.position.z
            );

            if (distToShip < 3.4 || m.z > 5.2) {
              // Direct uninterceptable missile hit on starfighter shield!
              spawnDebrisBurst(m.x, m.y, 4.2, 26, 0xfb923c, 1.05);
              spawnShockwave(m.x, m.y, 4.2, 0xef4444, 4.2, 0.44);
              scene.remove(m.rig.group);
              disposeObject3D(m.rig.group);
              g.bossMissiles.splice(i, 1);

              g.shield -= 1;
              g.combo = 0;
              g.overdriveTier = 0;
              g.shieldFlash = 1.0;
              g.cameraShake = 1.1;
              hyperWarpAudio.playShieldHit();
              needHudSync = true;
              if (g.shield <= 0) {
                triggerGameOver();
                break;
              }
            }
          }
        }

        if (needLabelSync) syncLabelSnapshots();

        hudTickAccumulator += rawDt;
        if (needHudSync || hudTickAccumulator > 0.35) {
          hudTickAccumulator = 0;
          syncHudSnapshot();
        }
      }

      // ===============================================================
      // UPDATE PLASMA BULLETS (TRACK TARGETS & TRIGGER IMPACT/DETONATION)
      // ===============================================================
      for (let i = g.lasers.length - 1; i >= 0; i--) {
        const l = g.lasers[i];
        const targetEnemy = g.enemies.find((e) => e.id === l.targetId);
        if (targetEnemy) {
          l.end.set(targetEnemy.x, targetEnemy.y, targetEnemy.z);
        }

        l.progress += rawDt / l.duration;
        if (l.progress >= 1) {
          scene.remove(l.mesh);
          g.lasers.splice(i, 1);

          // Bullet impact!
          if (targetEnemy) {
            if (l.isKillingShot && targetEnemy.dying) {
              const isBoss = targetEnemy.kind === 'boss';
              const explosionColor = isBoss
                ? 0xef4444
                : targetEnemy.kind === 'cruiser'
                ? 0xa855f7
                : targetEnemy.kind === 'mine'
                ? 0xf43f5e
                : 0xf59e0b;

              spawnDebrisBurst(
                targetEnemy.x,
                targetEnemy.y,
                targetEnemy.z,
                isBoss ? 110 : targetEnemy.kind === 'cruiser' ? 42 : 30,
                explosionColor,
                isBoss ? 1.85 : 1.15
              );
              spawnShockwave(
                targetEnemy.x,
                targetEnemy.y,
                targetEnemy.z,
                explosionColor,
                isBoss ? 12.5 : targetEnemy.kind === 'cruiser' ? 5.6 : 4.2,
                isBoss ? 0.85 : 0.48
              );
              g.cameraShake = Math.max(g.cameraShake, isBoss ? 1.5 : 0.42);
              hyperWarpAudio.playExplosion(
                isBoss ? 'boss' : targetEnemy.kind === 'mine' ? 'small' : 'medium'
              );
              g.enemies = g.enemies.filter((e) => e.id !== targetEnemy.id);
              removeEnemy(targetEnemy);
            } else {
              // Non-lethal bullet hit: spark burst + bright hit flash + knockback along incoming vector!
              targetEnemy.hitFlash = 1.0;
              if (targetEnemy.kind !== 'boss') {
                targetEnemy.x -= targetEnemy.vx * 0.14;
                targetEnemy.y -= targetEnemy.vy * 0.14;
                targetEnemy.z -= targetEnemy.vz * 0.14;
              }
              spawnDebrisBurst(
                targetEnemy.x,
                targetEnemy.y,
                targetEnemy.z + 0.9,
                10,
                l.colorHex,
                0.72
              );
              spawnShockwave(
                targetEnemy.x,
                targetEnemy.y,
                targetEnemy.z + 0.9,
                l.colorHex,
                1.6,
                0.22
              );
            }
          }
        } else {
          l.mesh.position.lerpVectors(l.start, l.end, l.progress);
          const dir = _vec3A.copy(l.end).sub(l.start).normalize();
          l.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        }
      }

      for (let i = g.shockwaves.length - 1; i >= 0; i--) {
        const sw = g.shockwaves[i];
        sw.age += rawDt;
        const t = sw.age / sw.maxAge;
        if (t >= 1) {
          scene.remove(sw.ring, sw.core);
          (sw.ring.material as THREE.Material).dispose();
          (sw.core.material as THREE.Material).dispose();
          g.shockwaves.splice(i, 1);
        } else {
          const eased = 1 - Math.pow(1 - t, 3);
          sw.ring.scale.setScalar(0.25 + eased * sw.maxScale);
          (sw.ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
          sw.core.scale.setScalar(0.4 + eased * sw.maxScale * 0.52);
          (sw.core.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t * 1.45) * 0.95);
        }
      }

      // ===============================================================
      // CINEMATIC LAUNCHED-SINGULARITY SUPERNOVA DETONATION (LOW-GLARE)
      // ===============================================================
      let targetBloomStrength = 0.28;

      if (g.supernova && g.supernova.active && g.phase !== 'paused') {
        const sn = g.supernova;
        const rig = sn.rig;
        const FLIGHT_DUR = 0.22;
        const CHARGE_DUR = 0.42; // 0 -> 0.22s flight, 0.22 -> 0.42s implosion
        const AFTERSHOCK_DELAY = 0.24;
        const BLAST_DUR = 2.05;
        sn.age += rawDt;

        if (sn.age < FLIGHT_DUR) {
          // PHASE 1A: Singularity Core rockets forward from Starfighter to center of arena
          const f = sn.age / FLIGHT_DUR;
          const easeOut = 1 - Math.pow(1 - f, 2.2);
          rig.group.position.lerpVectors(sn.launchPos, sn.origin, easeOut);

          rig.chargeCore.scale.setScalar(0.7 + f * 1.0);
          rig.chargeHalo.scale.setScalar(0.95 + f * 1.3);
          rig.chargeRingA.scale.setScalar(1.4 + f * 10.5);
          rig.chargeRingB.scale.setScalar(1.4 + f * 11.2);
          rig.chargeCore.rotation.y += rawDt * 18;
          rig.chargeRingA.rotation.z += rawDt * 14;
          rig.chargeRingB.rotation.y -= rawDt * 14;

          spawnDebrisBurst(
            rig.group.position.x,
            rig.group.position.y,
            rig.group.position.z + 1.2,
            6,
            f < 0.5 ? 0x06b6d4 : 0xf59e0b,
            0.75
          );

          explosionLight.position.copy(rig.group.position);
          explosionLight.color.setHex(0x38bdf8);
          explosionLight.intensity = 9 + f * 10;
          targetBloomStrength = 0.38;
        } else if (sn.age < CHARGE_DUR) {
          // PHASE 1B: Space-Time Singularity Implosion at z = -34
          rig.group.position.copy(sn.origin);
          const t = (sn.age - FLIGHT_DUR) / (CHARGE_DUR - FLIGHT_DUR);
          const easeIn = t * t;

          const coreScale = THREE.MathUtils.lerp(2.0, 0.45, easeIn) + Math.sin(sn.age * 85) * 0.14;
          rig.chargeCore.scale.setScalar(coreScale);
          rig.chargeHalo.scale.setScalar(THREE.MathUtils.lerp(2.8, 0.65, easeIn));
          rig.chargeCore.rotation.y += rawDt * 24;
          rig.chargeCore.rotation.x += rawDt * 18;

          const ringScale = THREE.MathUtils.lerp(13.5, 0.9, easeIn);
          rig.chargeRingA.scale.setScalar(ringScale);
          rig.chargeRingB.scale.setScalar(ringScale * 1.08);
          rig.chargeRingA.rotation.z += rawDt * (14 + t * 26);
          rig.chargeRingA.rotation.x += rawDt * 9;
          rig.chargeRingB.rotation.y -= rawDt * (16 + t * 28);
          rig.chargeRingB.rotation.z += rawDt * 8;

          let pulled = 0;
          for (let i = 0; i < DEBRIS_COUNT && pulled < 14; i++) {
            const p = debrisPool[i];
            if (!p.active) {
              p.active = true;
              const theta = Math.random() * Math.PI * 2;
              const phi = Math.acos(2 * Math.random() - 1);
              const r = 13 + Math.random() * 11;
              const dx = Math.sin(phi) * Math.cos(theta);
              const dy = Math.sin(phi) * Math.sin(theta);
              const dz = Math.cos(phi);
              p.x = sn.origin.x + dx * r;
              p.y = sn.origin.y + dy * r;
              p.z = sn.origin.z + dz * r;
              const pullSpeed = r / Math.max(0.08, CHARGE_DUR - sn.age + 0.03);
              p.vx = -dx * pullSpeed;
              p.vy = -dy * pullSpeed;
              p.vz = -dz * pullSpeed;
              p.rx = Math.random() * Math.PI;
              p.ry = Math.random() * Math.PI;
              p.vrx = 14;
              p.vry = 14;
              p.scale = 0.22 + Math.random() * 0.24;
              p.age = 0;
              p.maxAge = 0.22;
              p.color.setHex(pulled % 2 === 0 ? 0x06b6d4 : 0xf59e0b);
              pulled++;
            }
          }

          g.novaFovKick = -6.5 * easeIn;
          g.cameraShake = Math.max(g.cameraShake, 0.32 + t * 0.68);

          explosionLight.position.copy(sn.origin);
          explosionLight.color.setHex(0x7dd3fc);
          explosionLight.intensity = 14 + easeIn * 14;
          targetBloomStrength = 0.44;
        } else {
          // PHASE 2 TRIGGER: SUPERNOVA DETONATION AT z = -34 (Rich color, controlled glare)
          rig.group.position.copy(sn.origin);
          if (!sn.detonated) {
            sn.detonated = true;

            rig.chargeCore.visible = false;
            rig.chargeHalo.visible = false;
            rig.chargeRingA.visible = false;
            rig.chargeRingB.visible = false;

            rig.coreFlash.visible = true;
            rig.innerFireball.visible = true;
            rig.plasmaShell.visible = true;
            rig.ionDome.visible = true;
            rig.outerHalo.visible = true;
            rig.ringPrimary.visible = true;
            rig.ringSecondary.visible = true;
            rig.ringTertiary.visible = true;
            rig.rayGroup.visible = true;

            rig.ringPrimary.rotation.set(Math.PI * 0.36, 0.14, 0);
            rig.ringSecondary.rotation.set(-Math.PI * 0.22, Math.PI * 0.28, 0.35);
            rig.ringTertiary.rotation.set(0.18, -Math.PI * 0.42, Math.PI * 0.48);

            explosionLight.position.set(sn.origin.x, sn.origin.y + 2, sn.origin.z + 10);
            explosionLight.color.setHex(0xfbbf24);
            explosionLight.intensity = 34;

            g.timeScale = 0.18;
            g.slowMoTimer = 0.34;
            g.cameraShake = 2.85;
            g.novaFovKick = 17.5;
            g.novaFlash = 0.55;

            // Massive 190-shard 360° multi-color supernova debris eruption
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 65, 0xf59e0b, 3.5);
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 55, 0x06b6d4, 4.0);
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 40, 0xea580c, 3.0);
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 30, 0xfde68a, 4.3);

            spawnShockwave(sn.origin.x, sn.origin.y, sn.origin.z, 0xf59e0b, 22, 0.82);
            spawnShockwave(sn.origin.x, sn.origin.y, sn.origin.z, 0x06b6d4, 32, 1.1);
          }

          const blastTime = sn.age - CHARGE_DUR;
          const p = Math.min(1, blastTime / BLAST_DUR);
          const easeOutCubic = 1 - Math.pow(1 - p, 3);
          const easeOutExpo = 1 - Math.pow(1 - p, 4);

          if (blastTime >= AFTERSHOCK_DELAY && !sn.aftershockFired) {
            sn.aftershockFired = true;
            rig.ringAftershock.visible = true;
            rig.ringAftershock.rotation.set(0.12, -0.1, 0);
            g.cameraShake = Math.max(g.cameraShake, 1.65);
            g.novaFlash = Math.max(g.novaFlash, 0.25);
            explosionLight.intensity = Math.max(explosionLight.intensity, 22);
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 45, 0xe11d48, 3.3);
            spawnDebrisBurst(sn.origin.x, sn.origin.y, sn.origin.z, 30, 0xf59e0b, 3.6);
          }

          // Gentle HDR bloom lift during peak explosion (never blinding)
          targetBloomStrength = 0.28 + Math.pow(1 - p, 2.0) * 0.28;

          sn.blastRadius = easeOutCubic * 145;

          // 1. Warm cream core flash (low glare)
          const coreT = Math.min(1, p / 0.48);
          rig.coreFlash.scale.setScalar(1.2 + (1 - Math.pow(1 - coreT, 3)) * 14.5);
          (rig.coreFlash.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - coreT, 1.7) * 0.66
          );

          // 2. Golden faceted inner nuclear fireball
          const innerT = Math.min(1, p / 0.72);
          rig.innerFireball.scale.setScalar(1.4 + (1 - Math.pow(1 - innerT, 2.8)) * 21);
          rig.innerFireball.rotation.y -= rawDt * 3.1;
          rig.innerFireball.rotation.z += rawDt * 2.2;
          (rig.innerFireball.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - innerT, 1.5) * 0.66
          );

          // 3. Turbulent orange -> deep crimson outer plasma shell
          const plasmaT = Math.min(1, p / 0.85);
          const plasmaMat = rig.plasmaShell.material as THREE.MeshBasicMaterial;
          rig.plasmaShell.scale.setScalar(1.6 + (1 - Math.pow(1 - plasmaT, 2.4)) * 30);
          rig.plasmaShell.rotation.y += rawDt * 2.2;
          rig.plasmaShell.rotation.x += rawDt * 1.5;
          plasmaMat.opacity = Math.max(0, Math.pow(1 - plasmaT, 1.4) * 0.6);
          if (plasmaT < 0.38) {
            plasmaMat.color.setHex(0xd97706);
          } else if (plasmaT < 0.72) {
            plasmaMat.color.setHex(0xea580c);
          } else {
            plasmaMat.color.setHex(0xb91c1c);
          }

          // 4. Electric cyan faceted EMP wavefront dome
          rig.ionDome.scale.setScalar(2.0 + easeOutCubic * 74);
          rig.ionDome.rotation.y -= rawDt * 2.4;
          rig.ionDome.rotation.z += rawDt * 1.3;
          (rig.ionDome.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - p, 1.25) * 0.48
          );

          // 5. Outer cosmic magenta-violet nebula halo
          rig.outerHalo.scale.setScalar(2.2 + easeOutCubic * 84);
          (rig.outerHalo.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - p, 1.55) * 0.28
          );

          // 6. Four colossal multi-axis shockwave rings
          rig.ringPrimary.scale.setScalar(1.8 + easeOutExpo * 64);
          rig.ringPrimary.rotation.z += rawDt * 1.9;
          (rig.ringPrimary.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - p, 1.15) * 0.76
          );

          rig.ringSecondary.scale.setScalar(2.0 + easeOutCubic * 84);
          rig.ringSecondary.rotation.z -= rawDt * 2.4;
          (rig.ringSecondary.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - p, 1.2) * 0.7
          );

          rig.ringTertiary.scale.setScalar(1.5 + easeOutExpo * 56);
          rig.ringTertiary.rotation.x += rawDt * 2.1;
          (rig.ringTertiary.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            Math.pow(1 - p, 1.25) * 0.65
          );

          if (sn.aftershockFired) {
            const afterT = Math.min(1, (blastTime - AFTERSHOCK_DELAY) / (BLAST_DUR - AFTERSHOCK_DELAY));
            const afterEase = 1 - Math.pow(1 - afterT, 3);
            rig.ringAftershock.scale.setScalar(1.5 + afterEase * 68);
            rig.ringAftershock.rotation.z += rawDt * 1.6;
            (rig.ringAftershock.material as THREE.MeshBasicMaterial).opacity = Math.max(
              0,
              Math.pow(1 - afterT, 1.3) * 0.68
            );
          }

          // 7. 24 radial supernova starburst light beams
          const rayT = Math.min(1, p / 0.72);
          const rayLen = 2.0 + (1 - Math.pow(1 - rayT, 3)) * 44;
          rig.rayGroup.scale.setScalar(rayLen);
          rig.rayGroup.rotation.y += rawDt * 0.85;
          rig.rayGroup.rotation.z += rawDt * 0.55;
          rig.rayMat.opacity = Math.max(0, Math.pow(1 - rayT, 1.45) * 0.62);

          // Screen-space expanding radial shockwave ring HUD pulse (soft, low glare)
          if (novaRingHudRef.current) {
            const ringHudT = Math.min(1, p / 0.65);
            const ringHudScale = 0.08 + (1 - Math.pow(1 - ringHudT, 2.5)) * 2.35;
            const ringHudOpacity = Math.max(0, Math.pow(1 - ringHudT, 1.7) * 0.52);
            novaRingHudRef.current.style.opacity = ringHudOpacity.toFixed(3);
            novaRingHudRef.current.style.transform = `translate(-50%, -50%) scale(${ringHudScale.toFixed(3)})`;
          }

          if (p < 0.55) {
            g.cameraShake = Math.max(g.cameraShake, (1 - p / 0.55) * 1.25);
          }

          // Progressive 3D Blast-Wave Enemy Annihilation
          if (g.phase === 'playing') {
            const enemySnapshot = g.enemies.slice();
            for (let i = 0; i < enemySnapshot.length; i++) {
              const e = enemySnapshot[i];
              if (e.dying || sn.hitEnemyIds.has(e.id)) continue;
              const distToBlast = Math.hypot(
                e.x - sn.origin.x,
                e.y - sn.origin.y,
                e.z - sn.origin.z
              );
              if (distToBlast <= sn.blastRadius + 6.0) {
                sn.hitEnemyIds.add(e.id);
                if (e.kind === 'boss') {
                  const wordsRemaining = e.words.length - e.wordIndex;
                  completeEnemyWordRef.current(e, true);
                  if (wordsRemaining > 2 && !e.dying) {
                    completeEnemyWordRef.current(e, true);
                  }
                  spawnShockwave(e.x, e.y, e.z, 0xf59e0b, 13, 0.78);
                  spawnDebrisBurst(e.x, e.y, e.z, 55, 0xea580c, 2.1);
                } else {
                  completeEnemyWordRef.current(e, true);
                }
              }
            }
          }

          if (p >= 1) {
            sn.active = false;
            sn.detonated = false;
            sn.aftershockFired = false;
            sn.hitEnemyIds.clear();
            rig.reset();
            if (novaRingHudRef.current) {
              novaRingHudRef.current.style.opacity = '0';
            }
          }
        }
      }

      // Smoothly restore bloom strength back to crisp 0.28 outside Supernova peak
      if (bloomPass && Math.abs(bloomPass.strength - targetBloomStrength) > 0.005) {
        bloomPass.strength = THREE.MathUtils.damp(
          bloomPass.strength,
          targetBloomStrength,
          6.5,
          rawDt
        );
      }

      // Smooth radial screen flash decay (pure CSS opacity on dedicated ref, zero React re-renders)
      if (g.novaFlash > 0.002) {
        g.novaFlash = THREE.MathUtils.damp(g.novaFlash, 0, 4.8, rawDt);
        if (g.novaFlash < 0.004) g.novaFlash = 0;
        if (novaFlashRef.current) {
          novaFlashRef.current.style.opacity = g.novaFlash.toFixed(3);
        }
      }

      // Update InstancedMesh debris shards (Zero-GC)
      let debrisDirty = false;
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const p = debrisPool[i];
        if (!p.active) continue;
        debrisDirty = true;
        p.age += rawDt;
        if (p.age >= p.maxAge) {
          p.active = false;
          _dummy.position.set(0, 0, 9999);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          debrisMesh.setMatrixAt(i, _dummy.matrix);
        } else {
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.z += p.vz * rawDt;
          p.vx *= 0.97;
          p.vy *= 0.97;
          p.rx += p.vrx * rawDt;
          p.ry += p.vry * rawDt;
          const lifeScale = p.scale * (1 - p.age / p.maxAge);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(p.rx, p.ry, 0);
          _dummy.scale.setScalar(Math.max(0.001, lifeScale));
          _dummy.updateMatrix();
          debrisMesh.setMatrixAt(i, _dummy.matrix);
          debrisMesh.setColorAt(i, p.color);
        }
      }
      if (debrisDirty) {
        debrisMesh.instanceMatrix.needsUpdate = true;
        if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
      }

      // ===============================================================
      // PROJECT 3D ENEMY POSITIONS TO TOPMOST 2D DOM LABELS (Anti-Overlap + Focus Priority)
      // ===============================================================
      const viewW = mount.clientWidth || window.innerWidth;
      const viewH = mount.clientHeight || window.innerHeight;
      camera.updateMatrixWorld();

      const hasLocked = g.lockedTargetId !== null;
      const projectedList: {
        el: HTMLDivElement;
        x: number;
        y: number;
        scale: number;
        opacity: number;
        zIndex: number;
        isLocked: boolean;
      }[] = [];

      for (let i = 0; i < g.enemies.length; i++) {
        const e = g.enemies[i];
        if (e.dying) continue;
        const el = labelElementRefs.current.get(e.id);
        if (!el) continue;

        _projVec.set(e.x, e.y + e.labelOffsetY, e.z);
        _projVec.project(camera);

        if (_projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }

        const isLocked = g.lockedTargetId === e.id;
        const dist = Math.hypot(
          e.x - starfighter.group.position.x,
          e.y - starfighter.group.position.y,
          e.z - starfighter.group.position.z
        );

        // Subtle upward lift above distant enemies so labels sit snugly above targets without covering them
        const farLiftPx =
          e.kind === 'boss'
            ? THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(dist, 30, 110, 6, 18), 6, 18)
            : THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(dist, 18, 95, 4, 16), 4, 16);

        const screenX = (_projVec.x * 0.5 + 0.5) * viewW;
        const screenY = (-_projVec.y * 0.5 + 0.5) * viewH - farLiftPx;
        const clampedX = Math.max(96, Math.min(viewW - 96, screenX));
        const clampedY = Math.max(108, Math.min(viewH - 96, screenY));

        const baseScale =
          e.kind === 'boss'
            ? 1.12
            : THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(dist, 105, 16, 0.84, 1.12), 0.84, 1.12);
        const finalScale = isLocked ? baseScale * 1.16 : baseScale;

        const baseOpacity =
          e.kind === 'boss' || isLocked
            ? 1
            : THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(dist, 115, 72, 0.55, 1), 0.55, 1);
        const finalOpacity = hasLocked && !isLocked ? baseOpacity * 0.62 : baseOpacity;

        projectedList.push({
          el,
          x: clampedX,
          y: clampedY,
          scale: finalScale,
          opacity: finalOpacity,
          zIndex: isLocked ? 200 : Math.max(10, Math.round(120 - dist)),
          isLocked,
        });
      }

      // Sort locked target first so it stays rock-solid; nudge any overlapping unlocked labels apart
      projectedList.sort((a, b) => (a.isLocked === b.isLocked ? b.zIndex - a.zIndex : a.isLocked ? -1 : 1));
      for (let i = 0; i < projectedList.length; i++) {
        for (let j = i + 1; j < projectedList.length; j++) {
          const a = projectedList[i];
          const b = projectedList[j];
          const dx = Math.abs(a.x - b.x);
          const dy = b.y - a.y;
          if (dx < 145 && Math.abs(dy) < 48) {
            const push = dy >= 0 ? 50 - dy : -50 - dy;
            b.y = Math.max(108, Math.min(viewH - 96, b.y + push));
          }
        }
      }

      for (let i = 0; i < projectedList.length; i++) {
        const item = projectedList[i];
        item.el.style.zIndex = String(item.zIndex);
        item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(
          1
        )}px, 0) translate(-50%, -100%) scale(${item.scale.toFixed(3)})`;
        item.el.style.opacity = item.opacity.toFixed(2);
      }

      // Emit real-time spotlight cutout rect for the direct typing tutorial
      if (g.phase === 'playing' && g.tutStep !== 'none') {
        if (g.tutStep === 'type_first') {
          const tutEnemy = g.enemies.find((e) => !e.dying);
          if (tutEnemy) {
            _projVec.set(tutEnemy.x, tutEnemy.y + tutEnemy.labelOffsetY * 0.5, tutEnemy.z);
            _projVec.project(camera);
            if (_projVec.z <= 1) {
              const sx = Math.round(Math.max(104, Math.min(viewW - 104, (_projVec.x * 0.5 + 0.5) * viewW)));
              const sy = Math.round(Math.max(120, Math.min(viewH - 120, (-_projVec.y * 0.5 + 0.5) * viewH)));
              const word = tutEnemy.words[tutEnemy.wordIndex] || '';
              const nextSig = `first:${sx}:${sy}:${viewW}:${viewH}:${word}`;
              if (nextSig !== lastTutSigRef.current) {
                lastTutSigRef.current = nextSig;
                setTutorialSpot({ x: sx, y: sy, w: 170, h: 118, vw: viewW, vh: viewH, word });
              }
            }
          }
        } else if (g.tutStep === 'nova_hud' && novaBarRef.current && mount) {
          const mRect = mount.getBoundingClientRect();
          const bRect = novaBarRef.current.getBoundingClientRect();
          const x = Math.round(bRect.left - mRect.left - 8);
          const y = Math.round(bRect.top - mRect.top - 8);
          const w = Math.round(bRect.width + 16);
          const h = Math.round(bRect.height + 16);
          const nextSig = `nova:${x}:${y}:${w}:${h}:${viewW}:${viewH}`;
          if (nextSig !== lastTutSigRef.current) {
            lastTutSigRef.current = nextSig;
            setTutorialSpot({ x, y, w, h, vw: viewW, vh: viewH });
          }
        }
      } else if (lastTutSigRef.current !== '') {
        lastTutSigRef.current = '';
        setTutorialSpot(null);
      }

      // Render frame
      if (isSoftwareGl || !composer) {
        renderer.render(scene, camera);
      } else {
        composer.render();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    // Cleanup everything on unmount
    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      clearAllCombatEntities();
      spaceField.dispose();
      disposeObject3D(targetReticle);
      disposeObject3D(starfighter.group);
      debrisGeo.dispose();
      debrisMat.dispose();
      supernovaRig.dispose();
      bulletCoreGeo.dispose();
      bulletGlowGeo.dispose();
      bulletCoreMat.dispose();
      bulletGlowCyan.dispose();
      bulletGlowAmber.dispose();
      shockRingGeo.dispose();
      shockCoreGeo.dispose();
      hullTex.dispose();
      rockTex.dispose();
      envRT.dispose();
      composer?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      g.scene = null;
      g.starfighter = null;
    };
  }, [clearAllCombatEntities, launchSingleBossMissile, removeEnemy, showBanner, spawnDebrisBurst, spawnEnemy, spawnShockwave, syncHudSnapshot, syncLabelSnapshots, triggerGameOver]);

  const currentBestScore = highScores[wordMode] || 0;
  const multiplier = OVERDRIVE_MULTIPLIERS[hud.overdriveTier] || 1;
  const novaReady = hud.novaCharge >= 100;

  return (
    <GameCoach phase={phase} difficulty={difficulty} feedback={coachFeedback}
      readTarget={()=>{
        const locked = labels.find(l => l.isLocked);
        const sample = tutorialStep === 'type_first' && labels.find(l => l.word === tutorialSpot?.word);
        const label = locked || sample || labels.find(l => l.danger) || labels[0];
        if (label) return {word: label.word, typedIndex: Math.max(label.exactMatchLen, label.baseMatchLen)};
      }}>
    <div
      className="relative w-full h-full overflow-hidden select-none bg-[#060913] text-slate-100 font-hud"
      onClick={() => {
        if (phase === 'playing') inputRef.current?.focus();
      }}
    >
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Supernova Detonation Soft Radial Screen Flash (Pure CSS opacity, low glare) */}
      <div
        ref={novaFlashRef}
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 46%, rgba(254,243,199,0.52) 0%, rgba(245,158,11,0.34) 30%, rgba(6,182,212,0.2) 58%, rgba(15,23,42,0) 88%)',
        }}
        className="pointer-events-none absolute inset-0 z-30"
      />

      {/* Screen-Space Expanding Supernova Shockwave Ring (Pure CSS transform/opacity) */}
      <div
        ref={novaRingHudRef}
        style={{
          opacity: 0,
          transform: 'translate(-50%, -50%) scale(0.05)',
          boxShadow:
            '0 0 36px rgba(245, 158, 11, 0.55), inset 0 0 24px rgba(6, 182, 212, 0.5)',
        }}
        className="pointer-events-none absolute left-1/2 top-[46%] z-30 w-[56vmax] h-[56vmax] rounded-full border-[4px] border-amber-300/80"
      />

      {/* WebGL Fallback Notice */}
      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#060913] p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-700/80 bg-[#0b1120] p-6">
            <h2 className="font-display-scifi text-2xl font-bold text-cyan-400 mb-2">
              Không thể khởi tạo khung hình 3D
            </h2>
            <p className="text-sm text-slate-300 mb-5">{webglError}</p>
            <button
              onClick={onExit}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
            >
              Quay lại Menu
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3D-TO-2D PROJECTED SEMANTIC DOM WORD LABELS (TOPMOST z-40 LAYER)  */}
      {/* ================================================================= */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {labels.map((lbl) => {
            const chars = Array.from(lbl.word);
            const nextCharIdx = Math.max(lbl.exactMatchLen, lbl.baseMatchLen);
            const borderColor = lbl.isLocked
              ? 'border-amber-400 bg-[#040710]/96 shadow-[0_0_24px_rgba(245,158,11,0.55)]'
              : lbl.kind === 'boss'
              ? 'border-red-500/90 bg-[#040710]/92 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
              : lbl.danger
              ? 'border-red-400/90 bg-[#040710]/92'
              : lbl.kind === 'cruiser'
              ? 'border-purple-400/75 bg-[#040710]/90'
              : 'border-cyan-400/50 bg-[#040710]/90';

            return (
              <div
                key={lbl.id}
                ref={(el) => {
                  if (el) labelElementRefs.current.set(lbl.id, el);
                  else labelElementRefs.current.delete(lbl.id);
                }}
                style={{ willChange: 'transform, opacity', opacity: 0 }}
                className={`absolute top-0 left-0 px-3.5 py-1.5 rounded-lg border ${borderColor}`}
              >
                {/* Lock-on corner brackets */}
                {lbl.isLocked && (
                  <>
                    <span className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-amber-400" />
                    <span className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-amber-400" />
                    <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-amber-400" />
                    <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-amber-400" />
                  </>
                )}

                {/* Boss or Cruiser multi-word progress bars */}
                {lbl.totalWords > 1 && (
                  <div className="flex items-center justify-center gap-1 mb-1">
                    {Array.from({ length: lbl.totalWords }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1 rounded-xs ${
                          idx < lbl.wordIndex
                            ? 'w-3 bg-slate-600'
                            : idx === lbl.wordIndex
                            ? lbl.kind === 'boss'
                              ? 'w-5 bg-red-400'
                              : 'w-4 bg-purple-400'
                            : 'w-3 bg-slate-300/60'
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Word characters with clear typed / next / remaining highlighting */}
                <div
                  className={`whitespace-nowrap font-bold tracking-wide ${
                    lbl.kind === 'boss' ? 'text-xl' : lbl.isLocked ? 'text-xl' : 'text-lg'
                  }`}
                >
                  {chars.map((ch, idx) => {
                    let cls = 'text-white';
                    if (idx < lbl.exactMatchLen) {
                      cls = 'text-emerald-400';
                    } else if (idx < lbl.baseMatchLen) {
                      cls = 'text-amber-300';
                    } else if (lbl.isLocked && idx === nextCharIdx) {
                      cls = 'text-amber-200 underline decoration-amber-400 decoration-2 underline-offset-4';
                    }
                    return (
                      <span key={idx} className={cls}>
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP HUD BAR (Zero Viewport Occlusion, Clean Unboxed Metadata)     */}
      {/* ================================================================= */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-5 py-3.5 bg-gradient-to-b from-[#060913]/90 via-[#060913]/55 to-transparent">
        {/* Left: Score · Wave · WPM · Best */}
        <div className="pointer-events-auto flex items-center gap-3 text-sm whitespace-nowrap shrink-0">
          <button
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg border border-slate-700/80 bg-[#0b1120]/90 hover:border-cyan-400/70 hover:text-cyan-300 text-slate-200 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
          >
            Thoát
          </button>

          {phase !== 'menu' && (
            <div className="flex items-center gap-3 text-slate-300">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-400">Điểm</span>
                <span className="font-display-scifi text-xl font-bold text-white tabular-nums">
                  {hud.score.toLocaleString('vi-VN')}
                </span>
              </div>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-400">Đợt</span>
                <span className="font-display-scifi text-lg font-bold text-cyan-400 tabular-nums">
                  {hud.wave}
                </span>
              </div>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
                ·
              </span>
              <div className="hidden sm:flex items-baseline gap-1.5">
                <span className="font-display-scifi text-base font-bold text-slate-200 tabular-nums">
                  {hud.wpm}
                </span>
                <span className="text-xs text-slate-400">WPM</span>
              </div>
              <span aria-hidden="true" className="text-slate-600 hidden md:inline">
                ·
              </span>
              <div className="hidden md:flex items-baseline gap-1.5">
                <span className="text-xs text-slate-400">Chính xác</span>
                <span className="font-display-scifi text-base font-bold text-emerald-400 tabular-nums">
                  {hud.accuracy}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Center: Boss Health Bar (only when Boss is active) */}
        {phase === 'playing' && hud.bossActive && (
          <div className="pointer-events-none flex flex-col items-center min-w-[220px] max-w-sm flex-1">
            <div className="w-full flex items-center justify-between text-xs font-bold mb-1">
              <span className="font-display-scifi text-red-400 tracking-wide">
                CHIẾN HẠM BOSS ĐỢT {hud.wave}
              </span>
              <span className="font-display-scifi text-slate-200 tabular-nums">
                Giáp {hud.bossHpCurrent}/{hud.bossHpMax}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-sm bg-slate-900/90 border border-red-500/50 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-all duration-200"
                style={{
                  width: `${hud.bossHpMax > 0 ? (hud.bossHpCurrent / hud.bossHpMax) * 100 : 0}%`,
                }}
              />
            </div>
            {/* Boss Attack Charge Warning */}
            <div className="w-full h-1 mt-1 bg-slate-900/80 overflow-hidden rounded-xs">
              <div
                className="h-full bg-red-500 transition-all duration-150"
                style={{ width: `${Math.round(hud.bossChargeRatio * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Right: Shield + Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase !== 'menu' && (
            <div className="flex items-center gap-1.5 mr-2" title="Khiên bảo vệ">
              <span className="text-xs text-slate-400 hidden sm:inline">Khiên</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: hud.maxShield }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-3.5 h-2 rounded-xs transition-colors ${
                      idx < hud.shield
                        ? hud.shield <= 1
                          ? 'bg-red-500'
                          : 'bg-cyan-400'
                        : 'bg-slate-800 border border-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {phase === 'playing' && (
            <TypingTutorialReplayButton
              onClick={() => handleOpenTutorial()}
              title="Xem lại hướng dẫn Chiến Cơ Không Gian"
            />
          )}

          {/* Compact Gear Settings Button (consolidates Camera, Audio & Pause) */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (phase === 'playing') {
                  setSettingsOpen(false);
                  setPhase('paused');
                } else if (phase === 'paused') {
                  setPhase('playing');
                  window.setTimeout(() => inputRef.current?.focus(), 20);
                } else {
                  setSettingsOpen((open) => !open);
                }
              }}
              aria-label="Cài đặt"
              title={phase === 'playing' ? 'Cài đặt & Tạm dừng (Esc)' : 'Cài đặt'}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                settingsOpen || phase === 'paused'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                  : 'border-slate-700/80 bg-[#0b1120]/90 hover:border-cyan-400/70 text-slate-200 hover:text-cyan-300'
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>

            {/* Compact Settings Popover (on Menu & Game Over screens) */}
            {settingsOpen && (phase === 'menu' || phase === 'gameover') && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-700/90 bg-[#0b1120] p-3.5 shadow-xl">
                <div className="text-xs font-bold text-slate-300 mb-3">Cài đặt</div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Góc nhìn</span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#050811] border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setCameraMode('chase')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          cameraMode === 'chase'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Xa
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraMode('cockpit_close')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          cameraMode === 'cockpit_close'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Cận
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Âm thanh</span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#050811] border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMuted(false)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          !muted
                            ? 'bg-cyan-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Bật
                      </button>
                      <button
                        type="button"
                        onClick={() => setMuted(true)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          muted
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Tắt
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* CENTER EVENT BANNER (Wave / Overdrive / Boss Warning)             */}
      {/* ================================================================= */}
      {phase === 'playing' && hud.bannerText && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20">
          <div
            className={`px-5 py-2 rounded-lg border bg-[#060913]/92 font-display-scifi text-sm sm:text-base font-bold tracking-wider whitespace-nowrap ${
              hud.bannerTone === 'red'
                ? 'border-red-500/80 text-red-400'
                : hud.bannerTone === 'amber'
                ? 'border-amber-400/80 text-amber-300'
                : 'border-cyan-400/80 text-cyan-300'
            }`}
          >
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Invisible fixed input so direct typing & OS Vietnamese IME work seamlessly with ZERO visible box */}
      <input
        ref={inputRef}
        type="text"
        value={typedInput}
        onChange={handleInputChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        onKeyDown={handleInputKeyDown}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Nhập phím bắn kẻ địch"
        className="fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none"
      />

      {/* ================================================================= */}
      {/* BOTTOM MINIMAL COMBAT BAR (No Input Box — Combo + Nova EMP only)  */}
      {/* ================================================================= */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <div
            ref={novaBarRef}
            className={`pointer-events-auto flex items-center gap-5 px-5 py-2.5 rounded-xl border bg-[#0b1120]/90 transition-colors ${
              inputErrorFlash ? 'border-red-500' : 'border-slate-700/75'
            }`}
          >
            {/* Combo & Overdrive Readout */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs text-slate-400">Combo</span>
              <span className="font-display-scifi text-xl font-bold text-white tabular-nums leading-none">
                {hud.combo}
              </span>
              <span
                className={`font-display-scifi text-xs font-bold tabular-nums ${
                  hud.overdriveTier >= 3
                    ? 'text-fuchsia-400'
                    : hud.overdriveTier >= 1
                    ? 'text-amber-400'
                    : 'text-slate-400'
                }`}
              >
                x{multiplier}
              </span>
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-slate-700/80" />

            {/* Nova EMP Charge & Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-28">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className={novaReady ? 'text-cyan-300 font-bold' : 'text-slate-400'}>
                    Nova EMP
                  </span>
                  <span className="font-display-scifi text-slate-200 tabular-nums">
                    {hud.novaCharge}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-xs bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      novaReady
                        ? 'bg-gradient-to-r from-cyan-400 to-amber-300'
                        : 'bg-cyan-500/80'
                    }`}
                    style={{ width: `${hud.novaCharge}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!novaReady}
                onClick={(e) => {
                  e.currentTarget.blur();
                  activateNovaUltimate();
                }}
                className={`px-3.5 py-2 rounded-lg font-display-scifi text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  novaReady
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 border border-slate-700/70 cursor-not-allowed'
                }`}
              >
                Chiêu cuối (Tab)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* LIVE HANGAR / START OVERLAY (50% Black Backdrop, Minimal Copy)    */}
      {/* ================================================================= */}
      {phase === 'menu' && !webglError && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end pb-10 px-4 bg-black/50">
          {/* Top-Center Clean Title */}
          <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 text-center w-full max-w-2xl px-4">
            <h1 className="font-display-scifi text-3xl sm:text-5xl font-bold text-white tracking-tight [text-wrap:balance]">
              Chiến Cơ Không Gian
            </h1>
          </div>

          {/* Bottom Compact Launch Console */}
          <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#070b14]/90 p-5">
            <div className="mb-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2.5">
                <span>Độ khó</span>
                <span className="text-cyan-300 tabular-nums">
                  Kỷ lục: {currentBestScore.toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 rounded-lg bg-[#040710] border border-slate-800">
                {DIFFICULTY_ORDER.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`px-2.5 py-2.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      difficulty === d
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    {DIFFICULTY_LABELS[d]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center pt-3 border-t border-slate-800/90">
              <button
                type="button"
                onClick={startGame}
                className="w-full sm:w-auto min-w-[220px] px-10 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display-scifi font-bold text-base tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Khởi Hành
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PAUSE OVERLAY                                                     */}
      {/* ================================================================= */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060913]/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0b1120] p-6 text-center">
            <h2 className="font-display-scifi text-2xl font-bold text-white mb-1">
              Tạm Dừng
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Độ khó: {DIFFICULTY_LABELS[difficulty]}
            </p>

            {/* Integrated Camera & Sound Controls */}
            <div className="rounded-xl border border-slate-800 bg-[#060a14] p-3.5 mb-5 space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">Góc nhìn</span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#0b1120] border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCameraMode('chase')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      cameraMode === 'chase'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Xa
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraMode('cockpit_close')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      cameraMode === 'cockpit_close'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Cận
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">Âm thanh</span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#0b1120] border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMuted(false)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      !muted
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Bật
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted(true)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      muted
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Tắt
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPhase('playing');
                  window.setTimeout(() => inputRef.current?.focus(), 20);
                }}
                className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Tiếp Tục (Esc)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  startGame();
                }}
                className="w-full py-2.5 rounded-xl border border-slate-700 hover:border-amber-400 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  clearAllCombatEntities();
                  setPhase('menu');
                }}
                className="w-full py-2.5 rounded-xl border border-slate-800 hover:border-slate-600 text-slate-400 hover:text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Đổi Độ Khó
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* GAME OVER MISSION SUMMARY OVERLAY                                 */}
      {/* ================================================================= */}
      {phase === 'gameover' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060913]/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0b1120] p-6">
            <div className="text-center mb-5">
              <div className="text-xs font-semibold text-amber-400 mb-1">
                {isNewRecord ? 'KỶ LỤC MỚI' : 'KẾT THÚC'}
              </div>
              <h2 className="font-display-scifi text-3xl font-bold text-white">
                {hud.score.toLocaleString('vi-VN')} điểm
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {DIFFICULTY_LABELS[difficulty]} · Kỷ lục:{' '}
                {Math.max(currentBestScore, hud.score).toLocaleString('vi-VN')}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3 rounded-xl border border-slate-800 bg-[#060913] text-center">
                <div className="text-[11px] text-slate-400">Tốc độ</div>
                <div className="font-display-scifi text-xl font-bold text-cyan-400 tabular-nums mt-0.5">
                  {hud.wpm} WPM
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-[#060913] text-center">
                <div className="text-[11px] text-slate-400">Chính xác</div>
                <div className="font-display-scifi text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
                  {hud.accuracy}%
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-[#060913] text-center">
                <div className="text-[11px] text-slate-400">Combo cao nhất</div>
                <div className="font-display-scifi text-xl font-bold text-amber-400 tabular-nums mt-0.5">
                  {hud.maxCombo}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-[#060913] text-center">
                <div className="text-[11px] text-slate-400">Boss đã hạ</div>
                <div className="font-display-scifi text-xl font-bold text-red-400 tabular-nums mt-0.5">
                  {hud.bossesDefeated}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={startGame}
                className="w-full sm:flex-1 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display-scifi font-bold text-sm tracking-wide transition-colors"
              >
                Chơi Lại Ngay
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllCombatEntities();
                  setPhase('menu');
                }}
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Đổi Chế Độ
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-800 hover:border-slate-600 text-slate-400 hover:text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Menu Game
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
          preferredDock={tutorialStep === 'type_first' ? 'bottom' : 'center-top'}
          spotlights={
            tutorialStep === 'type_first'
              ? [
                  {
                    kind: 'circle',
                    x: tutorialSpot.x,
                    y: tutorialSpot.y,
                    r: 86,
                    color: '#22d3ee',
                  },
                ]
              : [
                  {
                    kind: 'rect',
                    x: tutorialSpot.x,
                    y: tutorialSpot.y,
                    w: tutorialSpot.w,
                    h: tutorialSpot.h,
                    rx: 14,
                    color: '#fbbf24',
                  },
                ]
          }
          keyIcon={tutorialStep === 'type_first' ? 'letters' : 'space_enter'}
          keyHintText={
            tutorialStep === 'type_first'
              ? (tutorialSpot.word?.[0] ?? 'A').toUpperCase()
              : 'TAB'
          }
          title={
            tutorialStep === 'type_first'
              ? 'Gõ từ trên mục tiêu để bắn'
              : 'Siêu Tân Tinh Nova đã sẵn sàng!'
          }
          subtitle={
            tutorialStep === 'type_first'
              ? `Gõ "${tutorialSpot.word || 'từ mẫu'}" để khóa mục tiêu và khai hỏa laser. Nhấn Backspace để xóa khi gõ nhầm.`
              : 'Nhấn phím Tab (hoặc bấm nút) để kích hoạt Nova quét sạch toàn màn hình!'
          }
          badgeLabel={tutorialStep === 'type_first' ? 'Bước 1/1' : 'Khả dụng ngay'}
          stepIndex={1}
          totalSteps={1}
          accent={tutorialStep === 'type_first' ? 'cyan' : 'amber'}
          nextLabel={tutorialStep === 'nova_hud' ? 'Đã hiểu' : 'Đã hiểu'}
          onNext={handleAdvanceTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TypingTutorialToast message={tutorialToast} accent="cyan" />}
    </div>
    </GameCoach>
  );
};

export default HyperWarp3DGame;
