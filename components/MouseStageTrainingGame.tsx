import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildArcheryRangeEnvironment,
  createArcheryTargetRig,
  createArrowBoltMesh,
  createBalloonReleaseBarrier,
  createBalloonSharedGeometries,
  createCrossbowRig,
  createFieldGrassTexture,
  createHeliumBalloonRig,
  createStrawTexture,
  createTargetFaceTexture,
  createThemedSkyTexture,
  createWoodTexture,
  StageSceneTheme,
  TargetVisualParts,
} from '../utils/crossbow3DModels';
import { crossbowAudio } from '../utils/crossbowAudio';
import { CrossbowMode, CrossbowModeSwitcher } from './CrossbowModeBar';
import ResetProgressButton from './ResetProgressButton';
import {
  InGameSpotlightTutorial,
  TutorialCompleteToast,
  isMouseTutorialsSuppressed,
} from './MouseStageTutorial';

type CrossbowTutorialStep = 'none' | 'hover' | 'click';

interface MouseStageTrainingGameProps {
  onExit: () => void;
  activeMode?: CrossbowMode;
  onChangeMode?: (mode: CrossbowMode) => void;
}

type GamePhase = 'intro' | 'playing' | 'paused' | 'stage_clear' | 'stage_failed';
type StageMode = 'targets' | 'bubbles' | 'mixed';

interface StageSpec {
  stage: number;
  title: string;
  sceneTheme: StageSceneTheme;
  sceneLabel: string;
  mode: StageMode;
  goalHits: number;
  timeLimitSec: number;
  maxSimultaneous: number;
  targetRadius: number;
  targetLifetimeSec: number;
  moveChance: number;
  moveSpeed: number;
  bubbleMinRadius: number;
  bubbleMaxRadius: number;
  bubbleRiseSpeed: number;
  bubbleSwayAmp: number;
  spawnInterval: number;
}

const CRAFTED_STAGES: StageSpec[] = [
  {
    stage: 1,
    title: 'Bia Lớn',
    sceneTheme: 'morning',
    sceneLabel: 'Sân Cỏ Sáng',
    mode: 'targets',
    goalHits: 6,
    timeLimitSec: 32,
    maxSimultaneous: 1,
    targetRadius: 1.42,
    targetLifetimeSec: 16,
    moveChance: 0,
    moveSpeed: 0,
    bubbleMinRadius: 1.2,
    bubbleMaxRadius: 1.45,
    bubbleRiseSpeed: 0.85,
    bubbleSwayAmp: 0.15,
    spawnInterval: 0.3,
  },
  {
    stage: 2,
    title: 'Bia Cỡ Vừa',
    sceneTheme: 'morning',
    sceneLabel: 'Sân Cỏ Sáng',
    mode: 'targets',
    goalHits: 8,
    timeLimitSec: 30,
    maxSimultaneous: 2,
    targetRadius: 1.2,
    targetLifetimeSec: 14,
    moveChance: 0,
    moveSpeed: 0,
    bubbleMinRadius: 1.1,
    bubbleMaxRadius: 1.35,
    bubbleRiseSpeed: 1.0,
    bubbleSwayAmp: 0.2,
    spawnInterval: 0.35,
  },
  {
    stage: 3,
    title: 'Bóng Bay Chậm',
    sceneTheme: 'festival',
    sceneLabel: 'Lễ Hội Bóng Bay',
    mode: 'bubbles',
    goalHits: 8,
    timeLimitSec: 34,
    maxSimultaneous: 2,
    targetRadius: 1.15,
    targetLifetimeSec: 12,
    moveChance: 0,
    moveSpeed: 0,
    bubbleMinRadius: 1.05,
    bubbleMaxRadius: 1.32,
    bubbleRiseSpeed: 0.95,
    bubbleSwayAmp: 0.22,
    spawnInterval: 0.85,
  },
  {
    stage: 4,
    title: 'Liên Hoàn',
    sceneTheme: 'sunset',
    sceneLabel: 'Hoàng Hôn',
    mode: 'targets',
    goalHits: 10,
    timeLimitSec: 30,
    maxSimultaneous: 2,
    targetRadius: 1.04,
    targetLifetimeSec: 11,
    moveChance: 0.15,
    moveSpeed: 1.2,
    bubbleMinRadius: 0.96,
    bubbleMaxRadius: 1.2,
    bubbleRiseSpeed: 1.25,
    bubbleSwayAmp: 0.35,
    spawnInterval: 0.3,
  },
  {
    stage: 5,
    title: 'Bia Trượt Ngang',
    sceneTheme: 'sunset',
    sceneLabel: 'Hoàng Hôn',
    mode: 'targets',
    goalHits: 10,
    timeLimitSec: 34,
    maxSimultaneous: 2,
    targetRadius: 1.02,
    targetLifetimeSec: 11.5,
    moveChance: 0.55,
    moveSpeed: 1.4,
    bubbleMinRadius: 0.96,
    bubbleMaxRadius: 1.2,
    bubbleRiseSpeed: 1.2,
    bubbleSwayAmp: 0.35,
    spawnInterval: 0.36,
  },
  {
    stage: 6,
    title: 'Săn Bóng Bay',
    sceneTheme: 'festival',
    sceneLabel: 'Lễ Hội Bóng Bay',
    mode: 'bubbles',
    goalHits: 10,
    timeLimitSec: 38,
    maxSimultaneous: 3,
    targetRadius: 0.98,
    targetLifetimeSec: 11.5,
    moveChance: 0,
    moveSpeed: 0,
    bubbleMinRadius: 0.92,
    bubbleMaxRadius: 1.18,
    bubbleRiseSpeed: 1.25,
    bubbleSwayAmp: 0.42,
    spawnInterval: 0.72,
  },
  {
    stage: 7,
    title: 'Hồng Tâm Nhỏ',
    sceneTheme: 'twilight',
    sceneLabel: 'Đấu Trường Đêm',
    mode: 'targets',
    goalHits: 11,
    timeLimitSec: 38,
    maxSimultaneous: 3,
    targetRadius: 0.94,
    targetLifetimeSec: 11.5,
    moveChance: 0.25,
    moveSpeed: 1.45,
    bubbleMinRadius: 0.9,
    bubbleMaxRadius: 1.14,
    bubbleRiseSpeed: 1.32,
    bubbleSwayAmp: 0.45,
    spawnInterval: 0.36,
  },
  {
    stage: 8,
    title: 'Bia & Bóng Bay',
    sceneTheme: 'festival',
    sceneLabel: 'Lễ Hội Bóng Bay',
    mode: 'mixed',
    goalHits: 12,
    timeLimitSec: 42,
    maxSimultaneous: 3,
    targetRadius: 0.96,
    targetLifetimeSec: 11.5,
    moveChance: 0.32,
    moveSpeed: 1.55,
    bubbleMinRadius: 0.88,
    bubbleMaxRadius: 1.14,
    bubbleRiseSpeed: 1.38,
    bubbleSwayAmp: 0.48,
    spawnInterval: 0.56,
  },
  {
    stage: 9,
    title: 'Phản Xạ Nhanh',
    sceneTheme: 'twilight',
    sceneLabel: 'Đấu Trường Đêm',
    mode: 'targets',
    goalHits: 13,
    timeLimitSec: 40,
    maxSimultaneous: 3,
    targetRadius: 0.88,
    targetLifetimeSec: 10.5,
    moveChance: 0.45,
    moveSpeed: 1.75,
    bubbleMinRadius: 0.84,
    bubbleMaxRadius: 1.1,
    bubbleRiseSpeed: 1.45,
    bubbleSwayAmp: 0.52,
    spawnInterval: 0.34,
  },
  {
    stage: 10,
    title: 'Cao Thủ',
    sceneTheme: 'twilight',
    sceneLabel: 'Đấu Trường Đêm',
    mode: 'mixed',
    goalHits: 15,
    timeLimitSec: 45,
    maxSimultaneous: 3,
    targetRadius: 0.84,
    targetLifetimeSec: 10,
    moveChance: 0.52,
    moveSpeed: 1.9,
    bubbleMinRadius: 0.82,
    bubbleMaxRadius: 1.08,
    bubbleRiseSpeed: 1.52,
    bubbleSwayAmp: 0.55,
    spawnInterval: 0.48,
  },
];

function getStageSpec(stageNum: number): StageSpec {
  if (stageNum <= CRAFTED_STAGES.length) {
    return CRAFTED_STAGES[Math.max(1, stageNum) - 1];
  }
  const extra = stageNum - CRAFTED_STAGES.length;
  const themes: Array<{ theme: StageSceneTheme; label: string }> = [
    { theme: 'morning', label: 'Sân Cỏ Sáng' },
    { theme: 'festival', label: 'Lễ Hội Bóng Bay' },
    { theme: 'sunset', label: 'Hoàng Hôn' },
    { theme: 'twilight', label: 'Đấu Trường Đêm' },
  ];
  const mode: StageMode = extra % 3 === 0 ? 'bubbles' : extra % 2 === 0 ? 'targets' : 'mixed';
  const picked =
    mode === 'bubbles'
      ? themes[1]
      : themes[(stageNum - 1) % themes.length];
  return {
    stage: stageNum,
    title: `Màn ${stageNum}`,
    sceneTheme: picked.theme,
    sceneLabel: picked.label,
    mode,
    goalHits: Math.min(24, 15 + extra),
    timeLimitSec: Math.max(36, 45 - Math.floor(extra / 2)),
    maxSimultaneous: extra >= 3 ? 4 : 3,
    targetRadius: Math.max(0.7, 0.84 - extra * 0.018),
    targetLifetimeSec: Math.max(7.5, 10 - extra * 0.2),
    moveChance: Math.min(0.8, 0.52 + extra * 0.03),
    moveSpeed: Math.min(2.6, 1.9 + extra * 0.09),
    bubbleMinRadius: Math.max(0.68, 0.82 - extra * 0.015),
    bubbleMaxRadius: Math.max(0.92, 1.08 - extra * 0.015),
    bubbleRiseSpeed: Math.min(2.3, 1.52 + extra * 0.09),
    bubbleSwayAmp: Math.min(0.85, 0.55 + extra * 0.04),
    spawnInterval: Math.max(0.32, 0.48 - extra * 0.015),
  };
}

const STORAGE_PROGRESS_KEY = 'mouse_stage_training_progress_v1';
const MISS_PENALTY = 15;

const BALLOON_COLORS = [
  { color: 0xef4444, emissive: 0x7f1d1d, hex: '#f87171' }, // Festive Crimson
  { color: 0xf59e0b, emissive: 0x92400e, hex: '#fbbf24' }, // Sunny Gold
  { color: 0x0ea5e9, emissive: 0x075985, hex: '#38bdf8' }, // Sky Azure
  { color: 0x10b981, emissive: 0x065f46, hex: '#34d399' }, // Emerald Green
  { color: 0xec4899, emissive: 0x831843, hex: '#f472b6' }, // Vibrant Magenta
  { color: 0x8b5cf6, emissive: 0x4c1d95, hex: '#a78bfa' }, // Royal Violet
];

interface SavedProgress {
  completedStages: number[];
  stageBestScores: Record<number, number>;
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const completed = Array.isArray(parsed.completedStages)
        ? parsed.completedStages.filter((n: unknown) => typeof n === 'number')
        : [];
      const bestMap =
        parsed.stageBestScores && typeof parsed.stageBestScores === 'object'
          ? parsed.stageBestScores
          : {};
      return {
        completedStages: completed,
        stageBestScores: bestMap,
      };
    }
  } catch {
    // ignore storage failures
  }
  return { completedStages: [], stageBestScores: {} };
}

function saveProgress(p: SavedProgress) {
  try {
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore storage failures
  }
}

interface HudSnapshot {
  stage: number;
  stageTitle: string;
  stageHits: number;
  stageGoal: number;
  timeLeft: number;
  totalScore: number;
  stageScore: number;
  combo: number;
  accuracy: number;
  avgReactionMs: number;
  stageMisses: number;
}

interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  highlight: boolean;
}

// Unified 3D entity for either a wooden pop-up target or a rising 3D bubble
interface StageTarget {
  id: number;
  kind: 'target';
  parts: TargetVisualParts;
  radius: number;
  baseX: number;
  z: number;
  spawnedAt: number;
  age: number;
  maxAge: number;
  state: 'rising' | 'active' | 'hit' | 'dropping';
  hingeAngle: number;
  hingeVel: number;
  hitTimer: number;
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
  hovered: boolean;
}

interface StageBubble {
  id: number;
  kind: 'bubble';
  group: THREE.Group;
  shellMat: THREE.MeshPhysicalMaterial;
  hitSphere: THREE.Mesh;
  stringGroup: THREE.Group;
  radius: number;
  colorNum: number;
  colorHex: string;
  baseX: number;
  z: number;
  y: number;
  riseSpeed: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  wobblePhase: number;
  age: number;
  spawnedAt: number;
  popped: boolean;
  hovered: boolean;
  maxY: number;
}

interface FlyingBolt {
  mesh: THREE.Group;
  trailMesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  arcHeight: number;
  elapsed: number;
  duration: number;
  hitTarget: {
    entity: StageTarget;
    localHitPos: THREE.Vector3;
    tier: 'bullseye' | 'inner' | 'mid' | 'outer';
    points: number;
    comboAtHit: number;
    screenX: number;
    screenY: number;
  } | null;
  hitBubble: {
    entity: StageBubble;
    points: number;
    comboAtHit: number;
    precisionCenter: boolean;
    screenX: number;
    screenY: number;
  } | null;
}

interface StuckBolt {
  mesh: THREE.Group;
  age: number;
  maxAge: number;
  baseRotX: number;
  quiverAmp: number;
  attached: boolean;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  gravity: number;
  disposeMat: boolean;
}

interface Ring3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

// Reusable module-scope math objects (zero per-frame GC)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _upVec = new THREE.Vector3(0, 1, 0);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _backstopPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 28.5);
const _aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 15);

const MouseStageTrainingGame: React.FC<MouseStageTrainingGameProps> = ({
  onExit,
  activeMode = 'stage_training',
  onChangeMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const crosshairRef = useRef<HTMLDivElement | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(loadProgress);
  const [selectedStartStage, setSelectedStartStage] = useState<number>(1);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [muted, setMuted] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [tutorialStep, setTutorialStep] = useState<CrossbowTutorialStep>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    x: number;
    y: number;
    r: number;
    vw: number;
    vh: number;
    isBalloon: boolean;
  } | null>(null);
  const [tutorialToast, setTutorialToast] = useState<string | null>(null);
  const seenTutorialsRef = useRef<Set<number>>(new Set());
  const toastTimeoutRef = useRef<number>(0);
  const [hud, setHud] = useState<HudSnapshot>({
    stage: 1,
    stageTitle: CRAFTED_STAGES[0].title,
    stageHits: 0,
    stageGoal: CRAFTED_STAGES[0].goalHits,
    timeLeft: CRAFTED_STAGES[0].timeLimitSec,
    totalScore: 0,
    stageScore: 0,
    combo: 0,
    accuracy: 100,
    avgReactionMs: 0,
    stageMisses: 0,
  });

  const simRef = useRef({
    phase: 'intro' as GamePhase,
    stageNum: 1,
    stageHits: 0,
    stageMisses: 0,
    stageScore: 0,
    totalScore: 0,
    combo: 0,
    timeLeft: CRAFTED_STAGES[0].timeLimitSec,
    reactionSumMs: 0,
    reactionCount: 0,
    lastCountdownSec: -1,
    stageClearPending: false,
    stageClearHold: 0,
    nextId: 1,
    progress: loadProgress(),
    aimWorld: new THREE.Vector3(0, 2.2, -15),
    smoothAimWorld: new THREE.Vector3(0, 2.2, -15),
    recoilZ: 0,
    recoilPitch: 0,
    fovKick: 0,
    drawProgress: 1,
    reloadTimer: 0,
    hoveringAny: false,
    crosshairPulse: 0,
    spawnTimer: 0,
    tutorialStep: 'none' as CrossbowTutorialStep,
    tutorialEntityId: -1,
    startStageFn: null as ((stageNumber: number, withTutorial: boolean) => void) | null,
    previewStageFn: null as ((stageNumber: number) => void) | null,
    startLiveTutorialFn: null as (() => void) | null,
  });

  const pushCallout = useCallback(
    (x: number, y: number, text: string, color: string, highlight: boolean, subtext?: string) => {
      const id = Date.now() + Math.random();
      setCallouts((prev) => [...prev.slice(-7), { id, x, y, text, subtext, color, highlight }]);
      window.setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 780);
    },
    []
  );

  const syncHudFromSim = useCallback(() => {
    const s = simRef.current;
    const spec = getStageSpec(s.stageNum);
    const totalShots = s.stageHits + s.stageMisses;
    const accuracy = totalShots > 0 ? Math.round((s.stageHits / totalShots) * 100) : 100;
    const avgReactionMs = s.reactionCount > 0 ? Math.round(s.reactionSumMs / s.reactionCount) : 0;

    setHud({
      stage: s.stageNum,
      stageTitle: spec.title,
      stageHits: s.stageHits,
      stageGoal: spec.goalHits,
      timeLeft: Math.max(0, s.timeLeft),
      totalScore: s.stageScore,
      stageScore: s.stageScore,
      combo: s.combo,
      accuracy,
      avgReactionMs,
      stageMisses: s.stageMisses,
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      crossbowAudio.muted = next;
      return next;
    });
  }, []);

  const handleSelectIntroStage = useCallback((stageNumber: number) => {
    setSelectedStartStage(stageNumber);
    simRef.current.previewStageFn?.(stageNumber);
  }, []);

  const showTutorialToast = useCallback((msg: string) => {
    window.clearTimeout(toastTimeoutRef.current);
    setTutorialToast(msg);
    toastTimeoutRef.current = window.setTimeout(() => setTutorialToast(null), 1800);
  }, []);

  const handleStartStage = useCallback((stageNumber: number) => {
    setSelectedStartStage(stageNumber);
    setTutorialToast(null);
    const shouldGuide = stageNumber <= 3 && !seenTutorialsRef.current.has(stageNumber) && !isMouseTutorialsSuppressed();
    simRef.current.phase = 'playing';
    setPhase('playing');
    simRef.current.startStageFn?.(stageNumber, shouldGuide);
  }, []);

  const handleSkipTutorial = useCallback(() => {
    seenTutorialsRef.current.add(simRef.current.stageNum);
    simRef.current.tutorialStep = 'none';
    simRef.current.tutorialEntityId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleOpenTutorial = useCallback(() => {
    if (simRef.current.phase === 'playing') {
      simRef.current.startLiveTutorialFn?.();
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    const s = simRef.current;
    if (s.phase === 'playing') {
      s.phase = 'paused';
      setPhase('paused');
    } else if (s.phase === 'paused') {
      s.phase = 'playing';
      setPhase('playing');
    }
  }, []);

  const handleBackToIntro = useCallback(() => {
    simRef.current.tutorialStep = 'none';
    simRef.current.tutorialEntityId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    setTutorialToast(null);
    simRef.current.phase = 'intro';
    setPhase('intro');
    simRef.current.previewStageFn?.(selectedStartStage);
  }, [selectedStartStage]);

  const handleResetProgress = useCallback(() => {
    const fresh: SavedProgress = { completedStages: [], stageBestScores: {} };
    seenTutorialsRef.current.clear();
    simRef.current.progress = fresh;
    saveProgress(fresh);
    setProgress(fresh);
    setSelectedStartStage(1);
    simRef.current.stageNum = 1;
    simRef.current.previewStageFn?.(1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleTogglePause();
      } else if ((e.key === 'Enter' || e.key === ' ') && simRef.current.phase === 'stage_clear') {
        e.preventDefault();
        handleStartStage(simRef.current.stageNum + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStartStage, handleTogglePause]);

  // -------------------------------------------------------------------------
  // THREE.JS 3D TRAINING ARENA LIFECYCLE
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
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
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const getViewportSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight));
      return { w, h };
    };

    const initialSize = getViewportSize();
    let lastW = initialSize.w;
    let lastH = initialSize.h;
    renderer.setSize(lastW, lastH, false);

    const domEl = renderer.domElement;
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => e.preventDefault();
    domEl.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc89a74);
    scene.fog = new THREE.FogExp2(0xd5a982, 0.0112);

    const camera = new THREE.PerspectiveCamera(49, lastW / Math.max(1, lastH), 0.1, 220);
    camera.position.set(0, 2.42, 5.25);
    camera.lookAt(0, 2.0, -15);
    scene.add(camera);

    const syncViewportSize = (force = false) => {
      if (!container) return;
      const { w, h } = getViewportSize();
      if (!force && w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
    };

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x5c4732, 0.88);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    sunLight.position.set(16, 24, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.6);
    rimLight.position.set(-14, 10, -24);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodTexture('#5a3820', '#361e0f', maxAniso);
    const grassTex = createFieldGrassTexture(maxAniso);
    const strawTex = createStrawTexture(maxAniso);
    const stdTargetTex = createTargetFaceTexture(false, maxAniso);

    const rangeEnv = buildArcheryRangeEnvironment(scene, grassTex, woodTex, strawTex);
    const { pennants } = rangeEnv;

    // Pre-generate 4 distinct sky domes so each independent stage swaps scenery instantaneously
    const skyTextures: Record<StageSceneTheme, THREE.CanvasTexture> = {
      morning: createThemedSkyTexture('morning'),
      festival: createThemedSkyTexture('festival'),
      sunset: createThemedSkyTexture('sunset'),
      twilight: createThemedSkyTexture('twilight'),
    };
    const initialSkyTex = rangeEnv.skyMat.map;

    const applySceneTheme = (theme: StageSceneTheme) => {
      rangeEnv.skyMat.map = skyTextures[theme];
      rangeEnv.skyMat.needsUpdate = true;
      rangeEnv.lanternGroup.visible = theme === 'twilight' || theme === 'sunset';

      if (theme === 'morning') {
        scene.background = new THREE.Color(0x9bd2f5);
        scene.fog = new THREE.FogExp2(0xbfe2f7, 0.0092);
        hemiLight.color.setHex(0xd6f0ff);
        hemiLight.groundColor.setHex(0x526b3f);
        hemiLight.intensity = 1.02;
        sunLight.color.setHex(0xfffbeb);
        sunLight.intensity = 2.15;
        sunLight.position.set(14, 28, 14);
        rimLight.color.setHex(0xbae6fd);
        rimLight.intensity = 0.55;
        rangeEnv.groundMat.color.setHex(0xffffff);
        rangeEnv.hillMat.color.setHex(0x3f6b35);
      } else if (theme === 'festival') {
        scene.background = new THREE.Color(0x7dd3fc);
        scene.fog = new THREE.FogExp2(0xa6e1fa, 0.0086);
        hemiLight.color.setHex(0xe0f7ff);
        hemiLight.groundColor.setHex(0x4d733c);
        hemiLight.intensity = 1.08;
        sunLight.color.setHex(0xfffef0);
        sunLight.intensity = 2.25;
        sunLight.position.set(-10, 30, 16);
        rimLight.color.setHex(0x7dd3fc);
        rimLight.intensity = 0.65;
        rangeEnv.groundMat.color.setHex(0xf4fff0);
        rangeEnv.hillMat.color.setHex(0x3a7038);
      } else if (theme === 'sunset') {
        scene.background = new THREE.Color(0xd97d54);
        scene.fog = new THREE.FogExp2(0xdd8d61, 0.0115);
        hemiLight.color.setHex(0xffc999);
        hemiLight.groundColor.setHex(0x4d3428);
        hemiLight.intensity = 0.88;
        sunLight.color.setHex(0xffb86c);
        sunLight.intensity = 2.35;
        sunLight.position.set(20, 14, -8);
        rimLight.color.setHex(0xf97316);
        rimLight.intensity = 0.72;
        rangeEnv.groundMat.color.setHex(0xf0d6be);
        rangeEnv.hillMat.color.setHex(0x4a422b);
      } else {
        // twilight
        scene.background = new THREE.Color(0x161c3a);
        scene.fog = new THREE.FogExp2(0x1e254a, 0.0118);
        hemiLight.color.setHex(0x818cf8);
        hemiLight.groundColor.setHex(0x1e293b);
        hemiLight.intensity = 0.92;
        sunLight.color.setHex(0xdbeafe);
        sunLight.intensity = 1.65;
        sunLight.position.set(-14, 22, 12);
        rimLight.color.setHex(0xf59e0b);
        rimLight.intensity = 0.95;
        rangeEnv.groundMat.color.setHex(0x9fb2cc);
        rangeEnv.hillMat.color.setHex(0x1e2a3a);
      }
    };

    // Grounded 3D Wooden Festival & Hedge Barrier concealing the balloon launch zone
    const balloonBarrier = createBalloonReleaseBarrier(woodTex);
    balloonBarrier.root.position.set(0, 0, -13.4);
    balloonBarrier.root.visible = false;
    scene.add(balloonBarrier.root);

    const configureBarrierForMode = (mode: StageMode) => {
      if (mode === 'targets') {
        balloonBarrier.root.visible = false;
      } else if (mode === 'bubbles') {
        balloonBarrier.root.visible = true;
        balloonBarrier.root.position.set(0, 0, -11.6);
      } else {
        balloonBarrier.root.visible = true;
        balloonBarrier.root.position.set(0, 0, -13.4);
      }
    };

    const crossbow = createCrossbowRig(woodTex);
    const crossbowAnchor = new THREE.Group();
    crossbowAnchor.position.set(0, 1.76, 4.18);
    crossbowAnchor.add(crossbow.root);
    scene.add(crossbowAnchor);

    // Shared geometries/materials (Helium Balloons + Impact VFX)
    const balloonShared = createBalloonSharedGeometries();
    const splinterGeo = new THREE.BoxGeometry(0.065, 0.032, 0.16);
    const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
    const ringGeo = new THREE.RingGeometry(0.15, 0.25, 32);
    const trailGeo = new THREE.CylinderGeometry(0.008, 0.022, 1.25, 6);
    trailGeo.rotateX(Math.PI / 2);
    trailGeo.translate(0, 0, 0.72);

    const splinterMatWood = new THREE.MeshStandardMaterial({ color: 0xb48a4e, roughness: 0.8 });
    const sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const sparkMatDust = new THREE.MeshBasicMaterial({ color: 0xd6c7a9 });

    const stageTargets: StageTarget[] = [];
    const stageBubbles: StageBubble[] = [];
    const raycastMeshes: THREE.Object3D[] = [];
    const flyingBolts: FlyingBolt[] = [];
    const stuckBolts: StuckBolt[] = [];
    const particles: Particle3D[] = [];
    const rings: Ring3D[] = [];

    const removeTarget = (t: StageTarget) => {
      scene.remove(t.parts.root);
      const idx = raycastMeshes.indexOf(t.parts.hitDisc);
      if (idx !== -1) raycastMeshes.splice(idx, 1);
    };

    const removeBubble = (b: StageBubble) => {
      scene.remove(b.group);
      b.shellMat.dispose();
      const idx = raycastMeshes.indexOf(b.hitSphere);
      if (idx !== -1) raycastMeshes.splice(idx, 1);
    };

    const clearEntities = () => {
      for (const t of stageTargets) removeTarget(t);
      stageTargets.length = 0;

      for (const b of stageBubbles) removeBubble(b);
      stageBubbles.length = 0;

      for (const fb of flyingBolts) {
        scene.remove(fb.mesh);
        scene.remove(fb.trailMesh);
      }
      flyingBolts.length = 0;

      for (const sb of stuckBolts) {
        if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
      }
      stuckBolts.length = 0;

      for (const p of particles) {
        scene.remove(p.mesh);
        if (p.disposeMat) (p.mesh.material as THREE.Material).dispose();
      }
      particles.length = 0;

      for (const r of rings) {
        scene.remove(r.mesh);
        r.mat.dispose();
      }
      rings.length = 0;
    };

    const spawnBurst = (pos: THREE.Vector3, colorHexNum: number, count: number, isMiss = false) => {
      for (let i = 0; i < count; i++) {
        const useCustomMat = !isMiss && i % 2 === 1;
        const mat = isMiss
          ? sparkMatDust
          : useCustomMat
          ? new THREE.MeshBasicMaterial({ color: colorHexNum })
          : i % 3 === 0
          ? sparkMatGold
          : splinterMatWood;
        const mesh = new THREE.Mesh(isMiss || useCustomMat ? sparkGeo : splinterGeo, mat);
        mesh.position.copy(pos);
        mesh.scale.setScalar(0.65 + Math.random() * 0.8);
        scene.add(mesh);

        const sp = (isMiss ? 2.2 : 4.0) + Math.random() * 5.2;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.random() * Math.PI * 0.7;
        particles.push({
          mesh,
          vx: Math.cos(th) * Math.sin(ph) * sp,
          vy: 1.6 + Math.cos(ph) * sp * 0.85,
          vz: 1.0 + Math.random() * 3.5,
          age: 0,
          maxAge: 0.38 + Math.random() * 0.32,
          gravity: isMiss ? 8 : 12,
          disposeMat: useCustomMat,
        });
      }

      if (!isMiss) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: colorHexNum,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(pos);
        ringMesh.position.z += 0.08;
        ringMesh.lookAt(camera.position);
        scene.add(ringMesh);
        rings.push({ mesh: ringMesh, mat: ringMat, age: 0, maxAge: 0.3, maxScale: 4.0 });
      }
    };

    const spawnStageTarget = (spec: StageSpec, isDemo = false) => {
      // In mixed mode, place wooden targets cleanly in front of the balloon-release barrier
      const lanes = spec.mode === 'mixed' ? [-9.2, -11.2] : [-10.5, -15.5, -20.0];
      let chosenX = 0;
      let chosenZ = lanes[Math.min(1, lanes.length - 1)];

      for (let attempt = 0; attempt < 20; attempt++) {
        const laneZ = lanes[Math.floor(Math.random() * lanes.length)];
        const distFromCam = Math.abs(camera.position.z - laneZ);
        const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
        const halfW = halfH * camera.aspect;
        const safeHalfW = Math.max(2.0, Math.min(9.0, halfW * 0.7 - spec.targetRadius));
        const candX = THREE.MathUtils.randFloat(-safeHalfW, safeHalfW);

        const overlaps = stageTargets.some(
          (other) =>
            other.state !== 'dropping' &&
            Math.abs(other.baseX - candX) < spec.targetRadius + other.radius + 1.4 &&
            Math.abs(other.z - laneZ) < 6.2
        );
        if (!overlaps || attempt === 19) {
          chosenX = candX;
          chosenZ = laneZ;
          break;
        }
      }

      const parts = createArcheryTargetRig(
        spec.targetRadius,
        stdTargetTex,
        strawTex,
        woodTex,
        false
      );
      parts.root.position.set(chosenX, 0, chosenZ);
      parts.root.rotation.y = Math.atan2(-chosenX, camera.position.z - chosenZ) * 0.5;
      parts.hingeGroup.rotation.x = isDemo ? 0 : -Math.PI * 0.48;

      const isMoving = !isDemo && Math.random() < spec.moveChance;
      const entity: StageTarget = {
        id: simRef.current.nextId++,
        kind: 'target',
        parts,
        radius: spec.targetRadius,
        baseX: chosenX,
        z: chosenZ,
        spawnedAt: performance.now(),
        age: 0,
        maxAge: spec.targetLifetimeSec,
        state: isDemo ? 'active' : 'rising',
        hingeAngle: isDemo ? 0 : -Math.PI * 0.48,
        hingeVel: 0,
        hitTimer: 0,
        moveAmp: isMoving ? THREE.MathUtils.randFloat(1.3, 2.2) : 0,
        moveSpeed: isMoving ? spec.moveSpeed * (0.85 + Math.random() * 0.3) : 0,
        movePhase: Math.random() * Math.PI * 2,
        hovered: false,
      };

      parts.hitDisc.userData.stageEntity = entity;
      scene.add(parts.root);
      stageTargets.push(entity);
      raycastMeshes.push(parts.hitDisc);

      if (!isDemo) crossbowAudio.playTargetPop();
    };

    const spawnStageBubble = (spec: StageSpec, initialY?: number) => {
      // Launch helium balloons strictly from behind the wooden festival barrier & crates
      const barrierZ = balloonBarrier.root.position.z;
      const lanes = [barrierZ - 1.5, barrierZ - 3.4, barrierZ - 5.4];
      const laneZ = lanes[Math.floor(Math.random() * lanes.length)];
      const distFromCam = Math.abs(camera.position.z - laneZ);
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
      const halfW = halfH * camera.aspect;
      const safeHalfW = Math.max(2.2, Math.min(8.8, halfW * 0.7 - spec.bubbleMaxRadius));

      // Align near one of the 5 wooden balloon-release crates when within view, with natural offset
      const crateXs = [-8.4, -4.2, 0, 4.2, 8.4].filter((cx) => Math.abs(cx) <= safeHalfW + 0.4);
      let baseX = THREE.MathUtils.randFloat(-safeHalfW, safeHalfW);
      if (crateXs.length > 0 && Math.random() < 0.78) {
        const chosenCrate = crateXs[Math.floor(Math.random() * crateXs.length)];
        baseX = THREE.MathUtils.clamp(
          chosenCrate + THREE.MathUtils.randFloat(-0.65, 0.65),
          -safeHalfW,
          safeHalfW
        );
      }

      const radius = THREE.MathUtils.randFloat(spec.bubbleMinRadius, spec.bubbleMaxRadius);
      const pal = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
      const balloonRig = createHeliumBalloonRig(radius, pal.color, pal.emissive, balloonShared);

      // Start concealed behind the wooden wall / crates so the balloon rises visibly from behind it
      const concealedY = Math.max(0.5, balloonBarrier.topY - radius * 1.15);
      const startY = initialY ?? concealedY;
      const lookCenterY = THREE.MathUtils.lerp(camera.position.y, 2.0, distFromCam / 20.25);
      const maxY = lookCenterY + halfH + radius * 1.85;

      balloonRig.root.position.set(baseX, startY, laneZ);

      const entity: StageBubble = {
        id: simRef.current.nextId++,
        kind: 'bubble',
        group: balloonRig.root,
        shellMat: balloonRig.bodyMat,
        hitSphere: balloonRig.hitMesh,
        stringGroup: balloonRig.stringGroup,
        radius,
        colorNum: pal.color,
        colorHex: pal.hex,
        baseX,
        z: laneZ,
        y: startY,
        riseSpeed: spec.bubbleRiseSpeed * (0.88 + Math.random() * 0.25),
        swayAmp: spec.bubbleSwayAmp * (0.7 + Math.random() * 0.5),
        swayFreq: 1.3 + Math.random() * 0.9,
        swayPhase: Math.random() * Math.PI * 2,
        wobblePhase: Math.random() * Math.PI * 2,
        age: 0,
        spawnedAt: performance.now(),
        popped: false,
        hovered: false,
        maxY,
      };

      balloonRig.hitMesh.userData.stageEntity = entity;
      scene.add(balloonRig.root);
      stageBubbles.push(entity);
      raycastMeshes.push(balloonRig.hitMesh);
    };

    const spawnForStage = (spec: StageSpec, initialYOverride?: number) => {
      if (spec.mode === 'targets') {
        spawnStageTarget(spec, false);
      } else if (spec.mode === 'bubbles') {
        spawnStageBubble(spec, initialYOverride);
      } else {
        // Mixed mode alternates smoothly between targets in front and helium balloons behind barrier
        const activeT = stageTargets.filter((t) => t.state === 'rising' || t.state === 'active').length;
        const activeB = stageBubbles.filter((b) => !b.popped).length;
        if (activeT <= activeB) spawnStageTarget(spec, false);
        else spawnStageBubble(spec, initialYOverride);
      }
    };

    const spawnShowcaseForStage = (stageNumber: number) => {
      clearEntities();
      const spec = getStageSpec(stageNumber);
      applySceneTheme(spec.sceneTheme);
      configureBarrierForMode(spec.mode);

      if (spec.mode === 'targets') {
        spawnStageTarget(spec, true);
        if (stageTargets[0]) {
          stageTargets[0].baseX = 0;
          stageTargets[0].z = -14.5;
          stageTargets[0].parts.root.position.set(0, 0, -14.5);
          stageTargets[0].parts.root.rotation.y = 0;
        }
      } else if (spec.mode === 'bubbles') {
        spawnStageBubble(spec, 3.6);
        if (stageBubbles[0]) {
          stageBubbles[0].baseX = -2.4;
          stageBubbles[0].z = -14.0;
          stageBubbles[0].y = 3.6;
          stageBubbles[0].group.position.set(-2.4, 3.6, -14.0);
        }
        spawnStageBubble(spec, 4.1);
        if (stageBubbles[1]) {
          stageBubbles[1].baseX = 2.6;
          stageBubbles[1].z = -15.2;
          stageBubbles[1].y = 4.1;
          stageBubbles[1].group.position.set(2.6, 4.1, -15.2);
        }
      } else {
        spawnStageTarget(spec, true);
        if (stageTargets[0]) {
          stageTargets[0].baseX = -2.9;
          stageTargets[0].z = -10.4;
          stageTargets[0].parts.root.position.set(-2.9, 0, -10.4);
        }
        spawnStageBubble(spec, 3.7);
        if (stageBubbles[0]) {
          stageBubbles[0].baseX = 3.1;
          stageBubbles[0].z = -15.2;
          stageBubbles[0].y = 3.7;
          stageBubbles[0].group.position.set(3.1, 3.7, -15.2);
        }
      }
    };
    spawnShowcaseForStage(1);

    const startLiveTutorialOnExisting = () => {
      const s = simRef.current;
      const activeTarget = stageTargets.find((t) => t.state === 'active' || t.state === 'rising');
      const activeBubble = stageBubbles.find((b) => !b.popped);
      const chosen = activeTarget ?? activeBubble;
      if (chosen) {
        if (chosen.kind === 'target') {
          chosen.hingeAngle = 0;
          chosen.parts.hingeGroup.rotation.x = 0;
          chosen.state = 'active';
          chosen.age = 0;
        } else {
          chosen.y = Math.max(3.1, Math.min(4.2, chosen.y));
          chosen.group.position.y = chosen.y;
        }
        s.tutorialEntityId = chosen.id;
        s.tutorialStep = 'hover';
        setTutorialStep('hover');
      } else {
        const spec = getStageSpec(s.stageNum);
        spawnForStage(spec, spec.mode === 'bubbles' ? 3.5 : undefined);
        const spawned = stageTargets[stageTargets.length - 1] ?? stageBubbles[stageBubbles.length - 1];
        if (spawned) {
          if (spawned.kind === 'target') {
            spawned.hingeAngle = 0;
            spawned.parts.hingeGroup.rotation.x = 0;
            spawned.state = 'active';
          }
          s.tutorialEntityId = spawned.id;
          s.tutorialStep = 'hover';
          setTutorialStep('hover');
        }
      }
    };

    simRef.current.startLiveTutorialFn = startLiveTutorialOnExisting;

    simRef.current.startStageFn = (stageNumber: number, withTutorial: boolean) => {
      syncViewportSize(true);
      const spec = getStageSpec(stageNumber);
      const s = simRef.current;
      s.stageNum = stageNumber;
      s.stageHits = 0;
      s.stageMisses = 0;
      s.stageScore = 0;
      s.totalScore = 0;
      s.combo = 0;
      s.timeLeft = spec.timeLimitSec;
      s.reactionSumMs = 0;
      s.reactionCount = 0;
      s.lastCountdownSec = -1;
      s.stageClearPending = false;
      s.stageClearHold = 0;
      s.drawProgress = 1;
      s.reloadTimer = 0;
      s.recoilZ = 0;
      s.recoilPitch = 0;
      s.spawnTimer = 0;
      s.tutorialStep = 'none';
      s.tutorialEntityId = -1;

      clearEntities();
      applySceneTheme(spec.sceneTheme);
      configureBarrierForMode(spec.mode);

      if (withTutorial) {
        if (spec.mode === 'bubbles') {
          spawnStageBubble(spec, 3.6);
          const b0 = stageBubbles[0];
          if (b0) {
            b0.baseX = 0;
            b0.z = -14.2;
            b0.y = 3.6;
            b0.group.position.set(0, 3.6, -14.2);
            s.tutorialEntityId = b0.id;
          }
        } else {
          spawnStageTarget(spec, true);
          const t0 = stageTargets[0];
          if (t0) {
            t0.baseX = 0;
            t0.z = -13.6;
            t0.parts.root.position.set(0, 0, -13.6);
            t0.parts.root.rotation.y = 0;
            t0.hingeAngle = 0;
            t0.parts.hingeGroup.rotation.x = 0;
            t0.state = 'active';
            s.tutorialEntityId = t0.id;
          }
        }
        s.tutorialStep = 'hover';
        setTutorialStep('hover');
        setTutorialSpot(null);
      } else {
        setTutorialStep('none');
        setTutorialSpot(null);
        const initialSpawn = Math.min(2, spec.maxSimultaneous, spec.goalHits);
        for (let i = 0; i < initialSpawn; i++) {
          const peekY =
            spec.mode === 'bubbles'
              ? balloonBarrier.topY + (i === 0 ? 0.35 : -0.75)
              : undefined;
          spawnForStage(spec, peekY);
        }
      }
      s.spawnTimer = spec.spawnInterval * 0.6;
      syncHudFromSim();
    };

    simRef.current.previewStageFn = (stageNumber: number) => {
      spawnShowcaseForStage(stageNumber);
    };

    // Complete Stage Helper (only invoked once ALL stage targets are cleared from the field!)
    const completeCurrentStage = () => {
      const s = simRef.current;
      s.stageClearPending = false;
      s.phase = 'stage_clear';
      const timeBonus = Math.round(Math.max(0, s.timeLeft) * 15);
      s.stageScore += timeBonus;
      s.totalScore = s.stageScore;

      const completedSet = new Set(s.progress.completedStages);
      completedSet.add(s.stageNum);
      const prevBest = s.progress.stageBestScores[s.stageNum] ?? 0;
      const nextBestMap = {
        ...s.progress.stageBestScores,
        [s.stageNum]: Math.max(prevBest, s.stageScore),
      };
      s.progress = {
        completedStages: Array.from(completedSet),
        stageBestScores: nextBestMap,
      };
      saveProgress(s.progress);
      setProgress({ ...s.progress });
      setSelectedStartStage(Math.min(CRAFTED_STAGES.length, s.stageNum + 1));

      crossbowAudio.playFinish();
      syncHudFromSim();
      setPhase('stage_clear');
      if (crosshairRef.current) crosshairRef.current.style.opacity = '0';
    };

    // -----------------------------------------------------------------------
    // POINTER AIM & CLICK-TO-SHOOT
    // -----------------------------------------------------------------------
    let lastHoverCheck = 0;

    const updateNdcFromPointer = (clientX: number, clientY: number) => {
      const rect = domEl.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      return rect;
    };

    const onPointerMove = (e: PointerEvent) => {
      const s = simRef.current;
      const rect = updateNdcFromPointer(e.clientX, e.clientY);

      if (crosshairRef.current) {
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        crosshairRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        crosshairRef.current.style.opacity = s.phase === 'playing' ? '1' : '0';
      }

      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_ndc, camera);

      const now = performance.now();
      if (s.phase === 'playing' && now - lastHoverCheck >= 24) {
        lastHoverCheck = now;
        const hits = _raycaster.intersectObjects(raycastMeshes, false);
        let hoveredEnt: StageTarget | StageBubble | null = null;
        for (let i = 0; i < hits.length; i++) {
          const ent = hits[i].object.userData.stageEntity as StageTarget | StageBubble | undefined;
          if (!ent) continue;
          if (ent.kind === 'target' && (ent.state === 'active' || ent.state === 'rising')) {
            hoveredEnt = ent;
            s.aimWorld.copy(hits[i].point);
            break;
          }
          if (ent.kind === 'bubble' && !ent.popped) {
            // Do not highlight balloons still concealed behind the solid wooden launch wall
            if (
              balloonBarrier.root.visible &&
              (hits[i].point.y < balloonBarrier.topY - 0.12 ||
                ent.y + ent.radius * 0.85 < balloonBarrier.topY)
            ) {
              continue;
            }
            hoveredEnt = ent;
            s.aimWorld.copy(hits[i].point);
            break;
          }
        }
        s.hoveringAny = hoveredEnt !== null;
        if (crosshairRef.current) {
          crosshairRef.current.dataset.hover = s.hoveringAny ? '1' : '0';
        }
        for (const t of stageTargets) t.hovered = t === hoveredEnt;
        for (const b of stageBubbles) b.hovered = b === hoveredEnt;

        if (s.tutorialStep !== 'none') {
          const isHoveringGoal = hoveredEnt !== null;
          if (s.tutorialStep === 'hover' && isHoveringGoal) {
            s.tutorialStep = 'click';
            setTutorialStep('click');
          } else if (s.tutorialStep === 'click' && !isHoveringGoal) {
            s.tutorialStep = 'hover';
            setTutorialStep('hover');
          }
        }
        if (hoveredEnt) return;
      }

      if (_raycaster.ray.intersectPlane(_aimPlane, _vecA)) {
        _vecA.y = THREE.MathUtils.clamp(_vecA.y, 0.3, 10.5);
        _vecA.x = THREE.MathUtils.clamp(_vecA.x, -14, 14);
        s.aimWorld.copy(_vecA);
      }
    };

    const onPointerLeave = () => {
      if (crosshairRef.current) crosshairRef.current.style.opacity = '0';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const s = simRef.current;
      if (s.phase !== 'playing' || s.stageClearPending) return;

      const spec = getStageSpec(s.stageNum);
      const rect = updateNdcFromPointer(e.clientX, e.clientY);
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      if (crosshairRef.current) {
        crosshairRef.current.style.transform = `translate3d(${clickX}px, ${clickY}px, 0)`;
        crosshairRef.current.style.opacity = '1';
      }

      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_ndc, camera);
      const intersects = _raycaster.intersectObjects(raycastMeshes, false);

      crossbowAudio.playShot();
      s.recoilZ = 0.145;
      s.recoilPitch = 0.115;
      s.fovKick = 1.6;
      s.drawProgress = 0;
      s.reloadTimer = 0.135;
      s.crosshairPulse = 1;

      crossbow.root.updateMatrixWorld(true);
      const startPos = new THREE.Vector3();
      crossbow.muzzlePoint.getWorldPosition(startPos);

      let hitEnt: StageTarget | StageBubble | null = null;
      let hitPoint: THREE.Vector3 | null = null;

      for (let i = 0; i < intersects.length; i++) {
        const ent = intersects[i].object.userData.stageEntity as
          | StageTarget
          | StageBubble
          | undefined;
        if (!ent) continue;
        if (ent.kind === 'target' && (ent.state === 'active' || ent.state === 'rising')) {
          hitEnt = ent;
          hitPoint = intersects[i].point.clone();
          break;
        }
        if (ent.kind === 'bubble' && !ent.popped) {
          // Block hits through the wooden festival barrier while a balloon is still hidden behind it
          if (
            balloonBarrier.root.visible &&
            (intersects[i].point.y < balloonBarrier.topY - 0.12 ||
              ent.y + ent.radius * 0.85 < balloonBarrier.topY)
          ) {
            continue;
          }
          hitEnt = ent;
          hitPoint = intersects[i].point.clone();
          break;
        }
      }

      let endPos: THREE.Vector3;
      let hitTargetPayload: FlyingBolt['hitTarget'] = null;
      let hitBubblePayload: FlyingBolt['hitBubble'] = null;

      if (hitEnt && hitPoint) {
        const reactionMs = Math.max(110, Math.min(5000, performance.now() - hitEnt.spawnedAt));
        s.reactionSumMs += reactionMs;
        s.reactionCount += 1;
        s.stageHits += 1;
        s.combo += 1;
        const comboMult = Math.min(2.5, 1 + Math.floor(s.combo / 4) * 0.25);

        if (hitEnt.kind === 'target') {
          endPos = hitPoint;
          s.aimWorld.copy(hitPoint);
          hitEnt.parts.hingeGroup.updateMatrixWorld(true);
          const localHit = hitEnt.parts.hingeGroup.worldToLocal(hitPoint.clone());
          const radial = Math.hypot(localHit.x, localHit.y - hitEnt.parts.faceCenterY);
          const normR = radial / hitEnt.radius;
          let tier: 'bullseye' | 'inner' | 'mid' | 'outer' = 'outer';
          let base = 25;
          if (normR <= 0.25) {
            tier = 'bullseye';
            base = 100;
          } else if (normR <= 0.48) {
            tier = 'inner';
            base = 60;
          } else if (normR <= 0.75) {
            tier = 'mid';
            base = 40;
          }
          const awarded = Math.round(base * comboMult);
          s.stageScore += awarded;
          s.totalScore += awarded;
          hitEnt.state = 'hit';
          hitEnt.hitTimer = 0;
          hitEnt.hovered = false;

          hitTargetPayload = {
            entity: hitEnt,
            localHitPos: localHit,
            tier,
            points: awarded,
            comboAtHit: s.combo,
            screenX: clickX,
            screenY: clickY,
          };
        } else {
          endPos = hitEnt.group.position.clone();
          s.aimWorld.copy(endPos);
          const offset = Math.hypot(
            hitPoint.x - hitEnt.group.position.x,
            hitPoint.y - hitEnt.group.position.y
          );
          const precisionCenter = offset <= hitEnt.radius * 0.45;
          const awarded = Math.round((precisionCenter ? 80 : 55) * comboMult);
          s.stageScore += awarded;
          s.totalScore += awarded;
          hitEnt.popped = true;
          hitEnt.hovered = false;

          hitBubblePayload = {
            entity: hitEnt,
            points: awarded,
            comboAtHit: s.combo,
            precisionCenter,
            screenX: clickX,
            screenY: clickY,
          };
        }

        syncHudFromSim();

        if (s.tutorialStep !== 'none') {
          seenTutorialsRef.current.add(s.stageNum);
          s.tutorialStep = 'none';
          s.tutorialEntityId = -1;
          setTutorialStep('none');
          setTutorialSpot(null);
          showTutorialToast('Chuẩn xác! Tiếp tục bắn các mục tiêu còn lại!');
        }

        // Mark stage clear pending once final target is hit — wait until the field is 100% cleared!
        if (s.stageHits >= spec.goalHits) {
          s.stageClearPending = true;
          s.stageClearHold = 0;
        }
      } else {
        // Missed shot: deduct points & reset combo
        const missPoint = new THREE.Vector3();
        let hitBarrierWall = false;
        if (balloonBarrier.root.visible) {
          const wallFrontZ = balloonBarrier.root.position.z + 0.2;
          if (_raycaster.ray.direction.z < -0.001) {
            const tWall = (wallFrontZ - _raycaster.ray.origin.z) / _raycaster.ray.direction.z;
            if (tWall > 0) {
              _vecA.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, tWall);
              if (_vecA.y >= 0.05 && _vecA.y <= balloonBarrier.topY && Math.abs(_vecA.x) <= 11.8) {
                missPoint.copy(_vecA);
                hitBarrierWall = true;
              }
            }
          }
        }
        if (!hitBarrierWall) {
          const hitBack = _raycaster.ray.intersectPlane(_backstopPlane, _vecB);
          const hitGround = _raycaster.ray.intersectPlane(_groundPlane, _vecC);
          if (hitGround && hitGround.z < 2 && hitGround.z > -28.5) {
            missPoint.copy(hitGround);
          } else if (hitBack) {
            missPoint.copy(hitBack);
            missPoint.y = Math.max(0.25, Math.min(8.5, missPoint.y));
          } else {
            missPoint.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, 26);
          }
        }
        endPos = missPoint;
        s.aimWorld.copy(missPoint);

        if (s.tutorialStep === 'none') {
          s.stageMisses += 1;
          s.combo = 0;
          s.stageScore = Math.max(0, s.stageScore - MISS_PENALTY);
          s.totalScore = Math.max(0, s.totalScore - MISS_PENALTY);
          pushCallout(clickX, clickY, `-${MISS_PENALTY}`, '#fb7185', false, 'TRƯỢT!');
          syncHudFromSim();
        }
      }

      // Spawn fast 3D flying bolt oriented forward along -Z
      const isHot = s.combo >= 5;
      const boltMesh = createArrowBoltMesh(isHot);
      boltMesh.position.copy(startPos);
      _lookMat.lookAt(startPos, endPos, _upVec);
      boltMesh.quaternion.setFromRotationMatrix(_lookMat);
      scene.add(boltMesh);

      const trailMat = new THREE.MeshBasicMaterial({
        color: isHot ? 0xfde047 : 0xf8fafc,
        transparent: true,
        opacity: isHot ? 0.65 : 0.42,
        depthWrite: false,
      });
      const trailMesh = new THREE.Mesh(trailGeo, trailMat);
      trailMesh.position.copy(startPos);
      trailMesh.quaternion.copy(boltMesh.quaternion);
      scene.add(trailMesh);

      const dist = startPos.distanceTo(endPos);
      const flightDuration = THREE.MathUtils.clamp(dist / 200, 0.068, 0.12);

      flyingBolts.push({
        mesh: boltMesh,
        trailMesh,
        startPos,
        endPos,
        arcHeight: Math.min(0.4, dist * 0.015),
        elapsed: 0,
        duration: flightDuration,
        hitTarget: hitTargetPayload,
        hitBubble: hitBubblePayload,
      });
    };

    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('pointerdown', onPointerDown);

    const onResize = () => syncViewportSize(true);
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(() => syncViewportSize(false));
    resizeObserver.observe(container);
    const initialSyncRaf = window.requestAnimationFrame(() => syncViewportSize(false));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -----------------------------------------------------------------------
    // CONTINUOUS 3D SIMULATION LOOP (Software WebGL Paced)
    // -----------------------------------------------------------------------
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let hudTickAccum = 0;
    let tutSyncAccum = 0;
    let lastSpotX = -999;
    let lastSpotY = -999;
    let lastSpotR = -999;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      syncViewportSize(false);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsedSec = now * 0.001;
      const s = simRef.current;

      // 1. Pennants
      for (const flag of pennants) {
        flag.rotation.y =
          (flag.userData.baseRotY as number) +
          Math.sin(elapsedSec * 2.8 + (flag.userData.phase as number)) * 0.16;
      }

      // 2. Smooth 3D Crossbow Aim, Recoil & Reload
      s.smoothAimWorld.x = THREE.MathUtils.damp(s.smoothAimWorld.x, s.aimWorld.x, 22, dt);
      s.smoothAimWorld.y = THREE.MathUtils.damp(s.smoothAimWorld.y, s.aimWorld.y, 22, dt);
      s.smoothAimWorld.z = THREE.MathUtils.damp(s.smoothAimWorld.z, s.aimWorld.z, 22, dt);
      s.recoilZ = THREE.MathUtils.damp(s.recoilZ, 0, 18, dt);
      s.recoilPitch = THREE.MathUtils.damp(s.recoilPitch, 0, 16, dt);
      s.fovKick = THREE.MathUtils.damp(s.fovKick, 0, 14, dt);
      s.crosshairPulse = THREE.MathUtils.damp(s.crosshairPulse, 0, 18, dt);

      if (Math.abs(camera.fov - (49 + s.fovKick)) > 0.02) {
        camera.fov = 49 + s.fovKick;
        camera.updateProjectionMatrix();
      }

      const swayX = Math.sin(elapsedSec * 1.5) * 0.011;
      const swayY = Math.cos(elapsedSec * 2.1) * 0.008;
      crossbowAnchor.position.set(swayX, 1.76 + swayY, 4.18 + s.recoilZ);
      _lookMat.lookAt(crossbowAnchor.position, s.smoothAimWorld, _upVec);
      _targetQuat.setFromRotationMatrix(_lookMat);
      crossbowAnchor.quaternion.slerp(_targetQuat, 1 - Math.exp(-26 * dt));
      crossbow.root.rotation.x = s.recoilPitch;

      if (s.reloadTimer > 0) {
        s.reloadTimer = Math.max(0, s.reloadTimer - dt);
        s.drawProgress = 1 - s.reloadTimer / 0.135;
        crossbow.setDrawState(s.drawProgress, s.drawProgress > 0.45);
      } else if (s.drawProgress < 1) {
        s.drawProgress = 1;
        crossbow.setDrawState(1, true);
      }

      crossbow.sightGlowMat.emissiveIntensity = s.hoveringAny ? 2.8 : 1.2;

      if (crosshairRef.current && s.phase === 'playing') {
        const inner = crosshairRef.current.firstElementChild as HTMLElement | null;
        if (inner) {
          const sc = 1 + s.crosshairPulse * 0.35 - (s.hoveringAny ? 0.1 : 0);
          inner.style.transform = `scale(${sc.toFixed(3)})`;
        }
      }

      // 3. Stage Countdown, Exact Finite Quota Spawning & Empty-Field Clear Check
      if (s.phase === 'playing') {
        const spec = getStageSpec(s.stageNum);

        if (s.stageClearPending) {
          // Wait until every single target/balloon & final bolt has cleared off the field!
          const fieldEmpty =
            flyingBolts.length === 0 &&
            stageTargets.length === 0 &&
            stageBubbles.length === 0;
          if (fieldEmpty) {
            s.stageClearHold += dt;
            if (s.stageClearHold >= 0.16) {
              completeCurrentStage();
            }
          }
        } else if (s.tutorialStep === 'none') {
          s.timeLeft -= dt;

          const ceilSec = Math.ceil(s.timeLeft);
          if (ceilSec <= 5 && ceilSec >= 1 && ceilSec !== s.lastCountdownSec) {
            s.lastCountdownSec = ceilSec;
            crossbowAudio.playCountdownTick(ceilSec === 1);
          }

          if (s.timeLeft <= 0) {
            s.timeLeft = 0;
            s.phase = 'stage_failed';
            syncHudFromSim();
            setPhase('stage_failed');
            if (crosshairRef.current) crosshairRef.current.style.opacity = '0';
          } else {
            const liveTargets = stageTargets.filter(
              (t) => t.state === 'rising' || t.state === 'active'
            ).length;
            const liveBubbles = stageBubbles.filter((b) => !b.popped).length;
            const totalLive = liveTargets + liveBubbles;

            // Strict finite stage quota: NEVER spawn more than (goalHits - stageHits) total active!
            const remainingToSpawn = Math.max(0, spec.goalHits - s.stageHits - totalLive);

            if (remainingToSpawn > 0 && totalLive < spec.maxSimultaneous) {
              s.spawnTimer -= dt;
              if (s.spawnTimer <= 0) {
                spawnForStage(spec);
                s.spawnTimer =
                  totalLive === 0
                    ? Math.min(0.2, spec.spawnInterval * 0.4)
                    : spec.spawnInterval;
              }
            }

            hudTickAccum += dt;
            if (hudTickAccum >= 0.08) {
              hudTickAccum = 0;
              syncHudFromSim();
            }
          }
        } else {
          // Live spotlight tutorial active: project the focused 3D target/balloon to screen coords
          tutSyncAccum += dt;
          if (tutSyncAccum >= 0.032 || lastSpotX < -500) {
            tutSyncAccum = 0;
            const tEnt =
              stageTargets.find(
                (t) => t.id === s.tutorialEntityId && (t.state === 'active' || t.state === 'rising')
              ) ?? stageTargets.find((t) => t.state === 'active' || t.state === 'rising');
            const bEnt =
              !tEnt
                ? stageBubbles.find((b) => b.id === s.tutorialEntityId && !b.popped) ??
                  stageBubbles.find((b) => !b.popped)
                : undefined;

            const focused = tEnt ?? bEnt;
            if (focused) {
              s.tutorialEntityId = focused.id;
              if (focused.kind === 'target') {
                focused.parts.hitDisc.getWorldPosition(_vecA);
              } else {
                _vecA.copy(focused.group.position);
              }
              _vecB.copy(_vecA);
              _vecB.x += focused.radius * 1.18;

              _vecA.project(camera);
              _vecB.project(camera);

              const cx = THREE.MathUtils.clamp(((_vecA.x + 1) * 0.5) * lastW, 60, lastW - 60);
              const cy = THREE.MathUtils.clamp(((1 - _vecA.y) * 0.5) * lastH, 86, lastH - 60);
              const edgeX = ((_vecB.x + 1) * 0.5) * lastW;
              const cr = THREE.MathUtils.clamp(Math.abs(edgeX - cx) + 22, 62, 138);

              if (
                Math.abs(cx - lastSpotX) > 1.5 ||
                Math.abs(cy - lastSpotY) > 1.5 ||
                Math.abs(cr - lastSpotR) > 2
              ) {
                lastSpotX = cx;
                lastSpotY = cy;
                lastSpotR = cr;
                setTutorialSpot({
                  x: cx,
                  y: cy,
                  r: cr,
                  vw: lastW,
                  vh: lastH,
                  isBalloon: focused.kind === 'bubble',
                });
              }
            }
          }
        }
      }

      // 4. Animate Targets, Bubbles, Bolts, Particles, Rings
      if (s.phase !== 'paused') {
        // Wooden pop-up targets
        for (let i = stageTargets.length - 1; i >= 0; i--) {
          const t = stageTargets[i];
          t.parts.rimMat.emissive.setHex(t.hovered ? 0xf59e0b : 0x000000);
          t.parts.rimMat.emissiveIntensity = THREE.MathUtils.damp(
            t.parts.rimMat.emissiveIntensity,
            t.hovered ? 0.5 : 0,
            16,
            dt
          );

          if (s.phase === 'playing') {
            if (t.state === 'rising' || t.state === 'active') {
              if (s.tutorialStep === 'none') {
                t.age += dt;
              }
              const springF = (0 - t.hingeAngle) * 190;
              t.hingeVel = (t.hingeVel + springF * dt) * Math.exp(-13 * dt);
              t.hingeAngle += t.hingeVel * dt;
              t.parts.hingeGroup.rotation.x = t.hingeAngle;
              if (t.state === 'rising' && Math.abs(t.hingeAngle) < 0.08) t.state = 'active';
              if (t.moveAmp > 0 && s.tutorialStep === 'none') {
                t.parts.root.position.x =
                  t.baseX + Math.sin(t.age * t.moveSpeed + t.movePhase) * t.moveAmp;
              }
              if (s.tutorialStep === 'none' && t.age >= t.maxAge) t.state = 'dropping';
            } else if (t.state === 'hit') {
              t.hitTimer += dt;
              const goalAngle = t.hitTimer < 0.14 ? 0.34 : 0.12;
              const springF = (goalAngle - t.hingeAngle) * 150;
              t.hingeVel = (t.hingeVel + springF * dt) * Math.exp(-11 * dt);
              t.hingeAngle += t.hingeVel * dt;
              t.parts.hingeGroup.rotation.x = t.hingeAngle;
              if (t.hitTimer >= (s.stageClearPending ? 0.2 : 0.28)) t.state = 'dropping';
            } else if (t.state === 'dropping') {
              const dropRate = s.stageClearPending ? 22 : 15;
              t.hingeAngle = THREE.MathUtils.damp(t.hingeAngle, -Math.PI * 0.54, dropRate, dt);
              t.parts.hingeGroup.rotation.x = t.hingeAngle;
              if (t.hingeAngle <= -Math.PI * 0.48) {
                removeTarget(t);
                stageTargets.splice(i, 1);
              }
            }
          }
        }

        // Rising 3D helium balloons (with natural breeze tilt & trailing ribbon flutter)
        for (let i = stageBubbles.length - 1; i >= 0; i--) {
          const b = stageBubbles[i];
          b.age += dt;
          if (s.phase === 'playing' && s.tutorialStep === 'none') {
            b.y += b.riseSpeed * dt;
          } else {
            b.y = 3.55 + Math.sin(elapsedSec * 1.4) * 0.28;
          }
          const swayAngle = b.age * b.swayFreq + b.swayPhase;
          const bx = b.baseX + Math.sin(swayAngle) * b.swayAmp;
          const swayVel = Math.cos(swayAngle) * b.swayAmp * b.swayFreq;
          b.group.position.set(bx, b.y, b.z);
          b.group.rotation.z = THREE.MathUtils.clamp(-swayVel * 0.1, -0.22, 0.22);
          b.group.rotation.y = Math.sin(b.age * 0.8 + b.wobblePhase) * 0.24;

          // Subtle elastic latex breathing + curling ribbon breeze sway
          const w = Math.sin(b.age * 3.8 + b.wobblePhase) * 0.025;
          b.group.scale.set(1 + w, 1 - w * 0.8, 1 + w);
          b.stringGroup.rotation.z =
            THREE.MathUtils.clamp(swayVel * 0.18, -0.35, 0.35) +
            Math.sin(b.age * 4.6 + b.wobblePhase) * 0.09;
          b.stringGroup.rotation.x = Math.cos(b.age * 3.4 + b.wobblePhase) * 0.08;

          b.shellMat.emissiveIntensity = THREE.MathUtils.damp(
            b.shellMat.emissiveIntensity,
            b.hovered ? 0.55 : 0.14,
            16,
            dt
          );

          if (s.phase === 'playing' && b.y > b.maxY && !b.popped) {
            removeBubble(b);
            stageBubbles.splice(i, 1);
          }
        }

        // Flying bolts
        for (let i = flyingBolts.length - 1; i >= 0; i--) {
          const fb = flyingBolts[i];
          fb.elapsed += dt;
          const progress = Math.min(1, fb.elapsed / fb.duration);

          if (fb.hitBubble) {
            fb.endPos.copy(fb.hitBubble.entity.group.position);
          }

          _vecA.lerpVectors(fb.startPos, fb.endPos, progress);
          _vecA.y += Math.sin(progress * Math.PI) * fb.arcHeight;
          const nextP = Math.min(1, progress + 0.05);
          _vecB.lerpVectors(fb.startPos, fb.endPos, nextP);
          _vecB.y += Math.sin(nextP * Math.PI) * fb.arcHeight;

          fb.mesh.position.copy(_vecA);
          if (progress < 0.99) {
            _lookMat.lookAt(_vecA, _vecB, _upVec);
            fb.mesh.quaternion.setFromRotationMatrix(_lookMat);
          }
          fb.trailMesh.position.copy(_vecA);
          fb.trailMesh.quaternion.copy(fb.mesh.quaternion);

          if (progress >= 1) {
            scene.remove(fb.trailMesh);
            (fb.trailMesh.material as THREE.Material).dispose();

            if (fb.hitTarget) {
              const { entity, localHitPos, tier, points, comboAtHit, screenX, screenY } =
                fb.hitTarget;
              crossbowAudio.playTargetHit(tier, comboAtHit, false);
              scene.remove(fb.mesh);
              entity.parts.hingeGroup.add(fb.mesh);
              fb.mesh.position.copy(localHitPos);
              fb.mesh.position.z += 0.16;
              fb.mesh.rotation.set(0.04, 0, 0);
              stuckBolts.push({
                mesh: fb.mesh,
                age: 0,
                maxAge: 0.45,
                baseRotX: 0.04,
                quiverAmp: 0.15,
                attached: true,
              });
              entity.hingeVel += 6.2;
              spawnBurst(fb.endPos, tier === 'bullseye' ? 0xfde047 : 0xfb7185, tier === 'bullseye' ? 20 : 12);
              pushCallout(
                screenX,
                screenY,
                `+${points}`,
                tier === 'bullseye' ? '#fde047' : '#38bdf8',
                tier === 'bullseye',
                tier === 'bullseye' ? 'HỒNG TÂM!' : undefined
              );
            } else if (fb.hitBubble) {
              const { entity, points, comboAtHit, precisionCenter, screenX, screenY } = fb.hitBubble;
              scene.remove(fb.mesh);
              crossbowAudio.playBubblePop(comboAtHit, false);
              spawnBurst(entity.group.position, entity.colorNum, 20);
              const idx = stageBubbles.indexOf(entity);
              if (idx !== -1) {
                removeBubble(entity);
                stageBubbles.splice(idx, 1);
              }
              pushCallout(
                screenX,
                screenY,
                `+${points}`,
                entity.colorHex,
                precisionCenter,
                precisionCenter ? 'CHUẨN TÂM!' : undefined
              );
            } else {
              crossbowAudio.playMiss();
              spawnBurst(fb.endPos, 0xd6c7a9, 8, true);
              stuckBolts.push({
                mesh: fb.mesh,
                age: 0,
                maxAge: 1.2,
                baseRotX: fb.mesh.rotation.x,
                quiverAmp: 0.1,
                attached: false,
              });
            }

            flyingBolts.splice(i, 1);
          }
        }

        // Stuck bolts quiver
        for (let i = stuckBolts.length - 1; i >= 0; i--) {
          const sb = stuckBolts[i];
          sb.age += dt;
          const wobble = Math.sin(sb.age * 52) * sb.quiverAmp * Math.exp(-sb.age * 11);
          sb.mesh.rotation.x = sb.baseRotX + wobble;
          if (!sb.attached && sb.age >= sb.maxAge) {
            if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
            stuckBolts.splice(i, 1);
          } else if (sb.attached && !sb.mesh.parent) {
            stuckBolts.splice(i, 1);
          }
        }

        // 3D particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += dt;
          p.vy -= p.gravity * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.scale.setScalar(Math.max(0.01, 1 - p.age / p.maxAge));
          if (p.age >= p.maxAge || p.mesh.position.y < -0.5) {
            scene.remove(p.mesh);
            if (p.disposeMat) (p.mesh.material as THREE.Material).dispose();
            particles.splice(i, 1);
          }
        }

        // 3D impact rings
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.age += dt;
          const t = Math.min(1, r.age / r.maxAge);
          r.mesh.scale.setScalar(0.35 + (1 - Math.pow(1 - t, 3)) * r.maxScale);
          r.mat.opacity = (1 - t) * 0.9;
          if (t >= 1) {
            scene.remove(r.mesh);
            r.mat.dispose();
            rings.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(initialSyncRaf);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      clearEntities();
      balloonShared.dispose();
      initialSkyTex?.dispose();
      Object.values(skyTextures).forEach((tex) => tex.dispose());
      woodTex.dispose();
      grassTex.dispose();
      strawTex.dispose();
      stdTargetTex.dispose();
      envRT.dispose();
      window.clearTimeout(toastTimeoutRef.current);
      renderer.dispose();
    };
  }, [pushCallout, syncHudFromSim, showTutorialToast]);

  const currentSpec = getStageSpec(hud.stage);
  const nextSpec = getStageSpec(hud.stage + 1);
  const isUrgentTime = phase === 'playing' && hud.timeLeft <= 5.5;
  const stagePct = Math.min(100, Math.round((hud.stageHits / Math.max(1, hud.stageGoal)) * 100));

  return (
    <GameCoach phase={phase} mouse="aim" step={tutorialStep}>
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
    >
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className={`absolute inset-0 w-full h-full ${phase === 'playing' ? 'cursor-none' : 'cursor-default'}`}
      />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-emerald-300 mb-2">Không thể khởi tạo đồ họa 3D</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            Trình duyệt hiện chưa hỗ trợ WebGL để hiển thị chế độ luyện chuột vượt màn 3D.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
          >
            Quay lại
          </button>
        </div>
      )}

      {/* ZERO-LATENCY PRECISION CROSSHAIR */}
      <div
        ref={crosshairRef}
        data-hover="0"
        style={{ opacity: 0, transform: 'translate3d(-100px, -100px, 0)' }}
        className="pointer-events-none absolute top-0 left-0 z-40 -ml-6 -mt-6 w-12 h-12 flex items-center justify-center group"
      >
        <div className="w-10 h-10 relative flex items-center justify-center transition-transform duration-75">
          <svg
            viewBox="0 0 48 48"
            className="w-10 h-10 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] group-data-[hover=1]:text-emerald-300 text-white transition-colors duration-75"
          >
            <circle
              cx="24"
              cy="24"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="12 10"
            />
            <line x1="24" y1="3" x2="24" y2="14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="24" y1="34" x2="24" y2="45" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="3" y1="24" x2="14" y2="24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="34" y1="24" x2="45" y2="24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="24" cy="24" r="2.6" fill="#34d399" />
          </svg>
        </div>
      </div>

      {/* FLOATING CALLOUTS */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {callouts.map((c) => (
          <div
            key={c.id}
            style={{ left: c.x, top: c.y, color: c.color }}
            className="absolute -translate-x-1/2 -translate-y-full animate-bounce text-center"
          >
            <div
              className={`font-black tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] tabular-nums ${
                c.highlight ? 'text-2xl' : 'text-lg'
              }`}
            >
              {c.text}
            </div>
            {c.subtext && (
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
                {c.subtext}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* TOP HUD BAR */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-40 flex items-center justify-between gap-4 px-4 py-3">
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            ← Thoát
          </button>
          <span className="hidden sm:inline-block font-bold text-sm tracking-wide text-emerald-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] whitespace-nowrap">
            Nỏ Xạ Thủ <span className="text-white/45 font-normal mx-1">·</span> Luyện Bấm Chuột
          </span>
        </div>

        {(phase === 'playing' || phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-4 sm:gap-5 px-4 py-2 rounded-xl bg-slate-950/85 border border-white/15 shadow-lg">
            <div className="text-center">
              <div className="text-[10px] font-medium text-emerald-300">Màn {hud.stage}</div>
              <div className="text-xs font-bold text-white whitespace-nowrap max-w-[110px] truncate">
                {hud.stageTitle}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="min-w-[88px]">
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 tabular-nums">
                <span>Còn {Math.max(0, hud.stageGoal - hud.stageHits)}</span>
                <strong className="text-emerald-300">
                  {hud.stageHits}/{hud.stageGoal}
                </strong>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${stagePct}%` }}
                />
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="text-center min-w-[52px]">
              <div className="text-[10px] font-medium text-slate-400">Giờ</div>
              <div
                className={`text-lg font-extrabold tabular-nums leading-tight ${
                  isUrgentTime ? 'text-rose-400' : 'text-white'
                }`}
              >
                {hud.timeLeft.toFixed(1)}s
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden sm:block" />

            <div className="text-center hidden sm:block">
              <div className="text-[10px] font-medium text-slate-400">Điểm</div>
              <div className="text-lg font-extrabold text-amber-300 tabular-nums leading-tight">
                {hud.stageScore.toLocaleString()}
              </div>
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase === 'playing' && tutorialStep === 'none' && (
            <button
              type="button"
              onClick={handleOpenTutorial}
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hướng dẫn
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {muted ? 'Âm: Tắt' : 'Âm: Bật'}
          </button>
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={handleTogglePause}
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-emerald-200 hover:text-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              {phase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          )}
        </div>
      </header>

      {/* DIRECT IN-GAME SPOTLIGHT TUTORIAL */}
      {phase === 'playing' && tutorialStep !== 'none' && tutorialSpot && (
        <InGameSpotlightTutorial
          spotlights={[{ x: tutorialSpot.x, y: tutorialSpot.y, r: tutorialSpot.r }]}
          avoidZones={[
            {
              x: tutorialSpot.vw * 0.5,
              y: tutorialSpot.vh * 0.9,
              r: Math.round(tutorialSpot.vh * 0.16),
            },
          ]}
          preferredDock="top"
          viewportWidth={tutorialSpot.vw}
          viewportHeight={tutorialSpot.vh}
          gesture={tutorialStep === 'hover' ? 'move' : 'left_click'}
          title={
            tutorialStep === 'hover'
              ? tutorialSpot.isBalloon
                ? 'Di chuyển chuột vào bóng bay'
                : 'Di chuyển chuột vào đây'
              : 'Nhấn chuột trái để bắn!'
          }
          subtitle={
            tutorialStep === 'hover'
              ? tutorialSpot.isBalloon
                ? 'Đưa tâm ngắm lên quả bóng đang phát sáng'
                : 'Đưa tâm ngắm vào giữa tấm bia trước mặt'
              : 'Giữ tâm trong mục tiêu và bấm nút chuột trái'
          }
          stepIndex={tutorialStep === 'hover' ? 1 : 2}
          totalSteps={2}
          accent="emerald"
          onSkip={handleSkipTutorial}
        />
      )}

      {phase === 'playing' && tutorialToast && (
        <TutorialCompleteToast message={tutorialToast} accent="emerald" />
      )}

      {/* INTRO OVERLAY (UNIFIED NỎ XẠ THỦ + 3-MODE SWITCHER) */}
      {phase === 'intro' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/92 border border-emerald-400/35 shadow-2xl p-6 text-center">
            <h1 className="text-3xl font-extrabold text-white tracking-tight mb-4">
              Nỏ Xạ Thủ
            </h1>

            {onChangeMode && (
              <CrossbowModeSwitcher activeMode={activeMode} onSelectMode={onChangeMode} />
            )}

            <div className="grid grid-cols-5 gap-2 mb-4">
              {CRAFTED_STAGES.map((st) => {
                const cleared = progress.completedStages.includes(st.stage);
                const active = selectedStartStage === st.stage;
                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => handleSelectIntroStage(st.stage)}
                    className={`rounded-xl border py-2 px-1 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/25 border-emerald-400 text-white'
                        : 'bg-slate-900/90 border-white/15 text-slate-300 hover:border-emerald-400/60 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-extrabold tabular-nums">
                      Màn {st.stage}
                      {cleared && <span className="text-emerald-400 ml-0.5">✓</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate px-0.5 mt-0.5">
                      {st.mode === 'bubbles' ? 'Bóng bay' : st.mode === 'mixed' ? 'Hỗn hợp' : 'Bia'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-300 mb-5 tabular-nums">
              <strong className="text-emerald-300">
                Màn {selectedStartStage}: {getStageSpec(selectedStartStage).title}
              </strong>
              {' · '}
              {getStageSpec(selectedStartStage).sceneLabel}
              {' · '}
              {getStageSpec(selectedStartStage).goalHits} mục tiêu
              {' · '}
              {getStageSpec(selectedStartStage).timeLimitSec}s
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleStartStage(selectedStartStage)}
                className="w-full sm:w-auto px-10 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-base shadow-lg transition-colors cursor-pointer"
              >
                Bắt Đầu
              </button>
              <ResetProgressButton
                onReset={handleResetProgress}
                disabled={
                  progress.completedStages.length === 0 &&
                  Object.keys(progress.stageBestScores).length === 0
                }
                label="Reset màn"
              />
            </div>
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl p-6 text-center">
            <h2 className="text-2xl font-extrabold text-white mb-1">Tạm Dừng</h2>
            <p className="text-xs text-slate-400 mb-5">
              Màn {hud.stage} · {hud.stageTitle}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Tiếp Tục
              </button>
              <button
                type="button"
                onClick={() => handleStartStage(hud.stage)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Chọn Màn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR OVERLAY */}
      {phase === 'stage_clear' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-emerald-400/45 shadow-2xl p-6 text-center">
            <p className="text-xs font-bold text-emerald-300 mb-1">
              Hoàn Thành Màn {hud.stage}
            </p>
            <h2 className="text-2xl font-extrabold text-white mb-4">{currentSpec.title}</h2>

            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Điểm</div>
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                  {hud.stageScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Chính xác</div>
                <div className="text-lg font-extrabold text-emerald-300 tabular-nums">
                  {hud.accuracy}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Phản xạ</div>
                <div className="text-lg font-extrabold text-sky-300 tabular-nums">
                  {hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleStartStage(hud.stage + 1)}
                className="px-6 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
              >
                Màn {nextSpec.stage} →
              </button>
              <button
                type="button"
                onClick={() => handleStartStage(hud.stage)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Chọn Màn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE FAILED (TIME UP) OVERLAY */}
      {phase === 'stage_failed' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-rose-500/40 shadow-2xl p-6 text-center">
            <p className="text-xs font-bold text-rose-400 mb-1">Hết Giờ · Màn {hud.stage}</p>
            <h2 className="text-2xl font-extrabold text-white mb-2 tabular-nums">
              {hud.stageHits}/{hud.stageGoal} mục tiêu
            </h2>
            <p className="text-xs text-slate-400 mb-5 tabular-nums">
              Chính xác {hud.accuracy}% · Điểm {hud.stageScore.toLocaleString()}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleStartStage(hud.stage)}
                className="px-6 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
              >
                Thử Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Chọn Màn
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </GameCoach>
  );
};

export default MouseStageTrainingGame;
