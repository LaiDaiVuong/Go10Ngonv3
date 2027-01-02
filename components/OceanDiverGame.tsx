import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  DIVE_MAX_Y,
  DIVE_MIN_Y,
  generateEndlessChunk,
  OCEAN_STAGES,
  OCEAN_ZONE_ORDER,
  OCEAN_ZONE_TABS,
  OceanStageSpec,
  OceanZoneId,
} from '../utils/oceanDiverLevels';
import {
  buildOceanStageWorld,
  createExplorerSubRig,
  createOceanBackdropTexture,
  OCEAN_ZONE_PALETTES,
  OceanWorldHandles,
} from '../utils/oceanDiver3DModels';
import { oceanDiverAudio } from '../utils/oceanDiverAudio';
import OceanExplorationMap from './OceanExplorationMap';
import {
  InGameSpotlightTutorial,
  TutorialCompleteToast,
  isMouseTutorialsSuppressed,
} from './MouseStageTutorial';

type OceanTutorialStep = 'none' | 'scroll_up' | 'scroll_down';

interface OceanDiverGameProps {
  onExit: () => void;
}

type GamePhase =
  | 'intro'
  | 'map'
  | 'playing'
  | 'paused'
  | 'exploding'
  | 'stage_clear'
  | 'hull_failed'
  | 'endless_summary';
type PlayMode = 'stages' | 'endless';

interface OceanProgress {
  completedStages: number[];
  bestStars: Record<number, number>;
  bestScores: Record<number, number>;
  bestEndlessDistance: number;
  bestEndlessScore: number;
  bestEndlessPearls: number;
}

const STORAGE_KEY = 'ocean_diver_hdr_progress_v1';

function loadOceanProgress(): OceanProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        completedStages: [],
        bestStars: {},
        bestScores: {},
        bestEndlessDistance: 0,
        bestEndlessScore: 0,
        bestEndlessPearls: 0,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestEndlessDistance: typeof parsed.bestEndlessDistance === 'number' ? parsed.bestEndlessDistance : 0,
      bestEndlessScore: typeof parsed.bestEndlessScore === 'number' ? parsed.bestEndlessScore : 0,
      bestEndlessPearls: typeof parsed.bestEndlessPearls === 'number' ? parsed.bestEndlessPearls : 0,
    };
  } catch {
    return {
      completedStages: [],
      bestStars: {},
      bestScores: {},
      bestEndlessDistance: 0,
      bestEndlessScore: 0,
      bestEndlessPearls: 0,
    };
  }
}

function saveOceanProgress(prog: OceanProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage quota errors
  }
}

// Pre-allocated math helpers outside the render loop (zero GC)
const _dummy = new THREE.Object3D();
const _projVec = new THREE.Vector3();

interface BurstParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  baseScale: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface DebrisPiece {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  gravity: number;
  drag: number;
  age: number;
  maxAge: number;
  baseScale: number;
}

interface ExplosionOrb {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
}

interface FloatingCallout {
  id: number;
  text: string;
  colorClass: string;
  topPct: number;
}

interface OceanHudState {
  playMode: PlayMode;
  stageId: number;
  stageTitle: string;
  zoneLabel: string;
  pearls: number;
  pearlsTotal: number;
  score: number;
  combo: number;
  shields: number;
  progressPct: number;
  distanceMeters: number;
  depthMeters: number;
  subNormY: number; // 0 = top (0m), 1 = bottom (100m)
  targetNormY: number;
  earnedStars: number;
  hitsTaken: number;
  noticeText: string;
  deathReason: string;
  killedByMine: boolean;
}

const MAX_SHIELDS = 1;

const OceanDiverGame: React.FC<OceanDiverGameProps> = ({ onExit }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [progress, setProgress] = useState<OceanProgress>(() => loadOceanProgress());
  const [selectedStageId, setSelectedStageId] = useState<number>(() => {
    const p = loadOceanProgress();
    for (const st of OCEAN_STAGES) {
      if (!p.completedStages.includes(st.id)) return st.id;
    }
    return 1;
  });
  const [selectedZone, setSelectedZone] = useState<OceanZoneId>(() => {
    const p = loadOceanProgress();
    for (const st of OCEAN_STAGES) {
      if (!p.completedStages.includes(st.id)) return st.zone;
    }
    return 'reef';
  });
  const [muted, setMuted] = useState(false);
  const [invertScroll, setInvertScroll] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [tutorialStep, setTutorialStep] = useState<OceanTutorialStep>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    x: number;
    y: number;
    r: number;
    vw: number;
    vh: number;
    toX: number;
    toY: number;
  } | null>(null);
  const [tutorialToast, setTutorialToast] = useState<string | null>(null);
  const seenTutorialsRef = useRef<Set<number>>(new Set());
  const toastTimeoutRef = useRef<number | null>(null);
  const calloutIdRef = useRef(0);

  const showTutorialToast = useCallback((msg: string) => {
    setTutorialToast(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => {
      setTutorialToast(null);
      toastTimeoutRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const pushCallout = useCallback((text: string, colorClass: string, subY: number) => {
    const id = ++calloutIdRef.current;
    const normY = THREE.MathUtils.clamp((DIVE_MAX_Y - subY) / (DIVE_MAX_Y - DIVE_MIN_Y), 0.14, 0.84);
    const topPct = Math.round(16 + normY * 64);
    setCallouts((prev) => [...prev.slice(-3), { id, text, colorClass, topPct }]);
    window.setTimeout(() => {
      setCallouts((prev) => prev.filter((c) => c.id !== id));
    }, 850);
  }, []);

  const initialSpec = OCEAN_STAGES[0];
  const [hud, setHud] = useState<OceanHudState>({
    playMode: 'stages',
    stageId: initialSpec.id,
    stageTitle: initialSpec.title,
    zoneLabel: initialSpec.zoneLabel,
    pearls: 0,
    pearlsTotal: initialSpec.pearls.length,
    score: 0,
    combo: 0,
    shields: MAX_SHIELDS,
    progressPct: 0,
    distanceMeters: 0,
    depthMeters: 50,
    subNormY: 0.5,
    targetNormY: 0.5,
    earnedStars: 3,
    hitsTaken: 0,
    noticeText: '',
    deathReason: '',
    killedByMine: false,
  });

  const simRef = useRef({
    phase: 'intro' as GamePhase,
    playMode: 'stages' as PlayMode,
    stageId: selectedStageId,
    endlessZone: 'reef' as OceanZoneId,
    endlessZoneStep: 0,
    endlessChunkIdx: 0,
    endlessSpawnX: 16,
    invertScroll: false,
    subX: 0,
    subY: 0,
    targetY: 0,
    subVy: 0,
    pearls: 0,
    score: 0,
    combo: 0,
    shields: MAX_SHIELDS,
    hitsTaken: 0,
    boostTimer: 0,
    invulnTimer: 0,
    explodeTimer: 0,
    cameraShake: 0,
    earnedStars: 3,
    noticeText: '',
    noticeTimer: 0,
    deathReason: '',
    killedByMine: false,
    keyUp: false,
    keyDown: false,
    tutorialStep: 'none' as OceanTutorialStep,
    tutorialStartY: 0,
    tutorialPeakY: 0,
    progress: loadOceanProgress(),
    loadStageFn: null as ((stageId: number, startPlaying: boolean) => void) | null,
    loadEndlessFn: null as ((startZone: OceanZoneId) => void) | null,
    spawnScrollBubblesFn: null as (() => void) | null,
  });

  useEffect(() => {
    simRef.current.invertScroll = invertScroll;
  }, [invertScroll]);

  const syncHudFromSim = useCallback(() => {
    const s = simRef.current;
    const spec = OCEAN_STAGES.find((st) => st.id === s.stageId) ?? OCEAN_STAGES[0];
    const subNorm = THREE.MathUtils.clamp(
      (DIVE_MAX_Y - s.subY) / (DIVE_MAX_Y - DIVE_MIN_Y),
      0,
      1
    );
    const targetNorm = THREE.MathUtils.clamp(
      (DIVE_MAX_Y - s.targetY) / (DIVE_MAX_Y - DIVE_MIN_Y),
      0,
      1
    );
    const endlessZoneTab =
      OCEAN_ZONE_TABS.find((t) => t.id === s.endlessZone) ?? OCEAN_ZONE_TABS[0];
    setHud({
      playMode: s.playMode,
      stageId: spec.id,
      stageTitle: s.playMode === 'endless' ? endlessZoneTab.shortLabel : spec.title,
      zoneLabel: s.playMode === 'endless' ? endlessZoneTab.fullLabel : spec.zoneLabel,
      pearls: s.pearls,
      pearlsTotal: spec.pearls.length,
      score: s.score,
      combo: s.combo,
      shields: s.shields,
      progressPct:
        s.playMode === 'endless'
          ? Math.round(((s.subX % 160) / 160) * 100)
          : Math.min(100, Math.max(0, Math.round((s.subX / spec.length) * 100))),
      distanceMeters: Math.max(0, Math.round(s.subX)),
      depthMeters: Math.round(5 + subNorm * 95),
      subNormY: subNorm,
      targetNormY: targetNorm,
      earnedStars: s.earnedStars,
      hitsTaken: s.hitsTaken,
      noticeText: s.noticeTimer > 0 ? s.noticeText : '',
      deathReason: s.deathReason,
      killedByMine: s.killedByMine,
    });
  }, []);

  const handleSelectIntroStage = useCallback((stageId: number) => {
    const spec = OCEAN_STAGES.find((st) => st.id === stageId);
    if (spec) setSelectedZone(spec.zone);
    setSelectedStageId(stageId);
    simRef.current.playMode = 'stages';
    simRef.current.stageId = stageId;
    simRef.current.loadStageFn?.(stageId, false);
  }, []);

  const handleOpenMap = useCallback(() => {
    const s = simRef.current;
    s.playMode = 'stages';
    s.phase = 'map';
    s.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialSpot(null);
    setPhase('map');
    s.loadStageFn?.(s.stageId, false);
  }, []);

  const handleStartStage = useCallback((stageId: number) => {
    const spec = OCEAN_STAGES.find((st) => st.id === stageId);
    if (spec) setSelectedZone(spec.zone);
    setSelectedStageId(stageId);
    const s = simRef.current;
    s.playMode = 'stages';
    s.stageId = stageId;
    s.phase = 'playing';
    setPhase('playing');
    s.loadStageFn?.(stageId, true);
    if (stageId <= 3 && !seenTutorialsRef.current.has(stageId) && !isMouseTutorialsSuppressed()) {
      s.tutorialStartY = 0;
      s.tutorialPeakY = 0;
      s.tutorialStep = 'scroll_up';
      setTutorialStep('scroll_up');
    } else {
      s.tutorialStep = 'none';
      setTutorialStep('none');
      setTutorialSpot(null);
    }
  }, []);

  const handleSkipTutorial = useCallback(() => {
    const s = simRef.current;
    seenTutorialsRef.current.add(s.playMode === 'endless' ? 0 : s.stageId);
    s.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleOpenTutorial = useCallback(() => {
    const s = simRef.current;
    if (s.phase === 'playing') {
      s.tutorialStartY = s.subY;
      s.tutorialPeakY = s.subY;
      s.tutorialStep = 'scroll_up';
      setTutorialStep('scroll_up');
    }
  }, []);

  const handleStartEndless = useCallback(
    (startZone?: OceanZoneId) => {
      const zone = startZone ?? selectedZone;
      const s = simRef.current;
      s.playMode = 'endless';
      s.phase = 'playing';
      setPhase('playing');
      s.loadEndlessFn?.(zone);
      if (!seenTutorialsRef.current.has(0) && !isMouseTutorialsSuppressed()) {
        s.tutorialStartY = 0;
        s.tutorialPeakY = 0;
        s.tutorialStep = 'scroll_up';
        setTutorialStep('scroll_up');
      } else {
        s.tutorialStep = 'none';
        setTutorialStep('none');
        setTutorialSpot(null);
      }
    },
    [selectedZone]
  );

  const handleFinishEndless = useCallback(() => {
    const s = simRef.current;
    s.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialSpot(null);
    const dist = Math.max(0, Math.round(s.subX));
    const nextProg: OceanProgress = {
      ...s.progress,
      bestEndlessDistance: Math.max(s.progress.bestEndlessDistance, dist),
      bestEndlessScore: Math.max(s.progress.bestEndlessScore, s.score),
      bestEndlessPearls: Math.max(s.progress.bestEndlessPearls, s.pearls),
    };
    s.progress = nextProg;
    saveOceanProgress(nextProg);
    setProgress({ ...nextProg });
    s.phase = 'endless_summary';
    oceanDiverAudio.playStageClear();
    syncHudFromSim();
    setPhase('endless_summary');
  }, [syncHudFromSim]);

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
    const s = simRef.current;
    s.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialSpot(null);
    s.playMode = 'stages';
    s.phase = 'intro';
    setPhase('intro');
    s.loadStageFn?.(s.stageId, false);
  }, []);

  const handleResetProgress = useCallback(() => {
    seenTutorialsRef.current.clear();
    const s = simRef.current;
    const nextProg: OceanProgress = {
      ...s.progress,
      completedStages: [],
      bestStars: {},
      bestScores: {},
    };
    s.progress = nextProg;
    saveOceanProgress(nextProg);
    setProgress(nextProg);
    setSelectedStageId(1);
    setSelectedZone('reef');
    s.playMode = 'stages';
    s.stageId = 1;
    s.loadStageFn?.(1, false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      oceanDiverAudio.setMuted(next);
      return next;
    });
  }, []);

  // Scroll wheel + optional keyboard accessibility listeners
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;
      e.preventDefault();

      // Normalize across standard notched wheels, high-DPI mice, and trackpads
      const raw =
        e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 240 : e.deltaY;
      if (Math.abs(raw) < 0.5) return;

      const step = Math.sign(raw) * Math.min(1.55, Math.max(0.28, Math.abs(raw) / 112));
      const dirSign = s.invertScroll ? 1 : -1; // Default: scroll up (raw < 0) -> climb (+Y)
      const deltaYWorld = step * dirSign * 0.92;

      s.targetY = THREE.MathUtils.clamp(s.targetY + deltaYWorld, DIVE_MIN_Y, DIVE_MAX_Y);
      oceanDiverAudio.playScrollBubble(deltaYWorld > 0);
      s.spawnScrollBubblesFn?.();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (e.key === 'Escape') {
        if (s.phase === 'playing' || s.phase === 'paused') {
          handleTogglePause();
        } else if (s.phase === 'map') {
          handleBackToIntro();
        }
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        s.keyUp = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        s.keyDown = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        s.keyUp = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        s.keyDown = false;
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleTogglePause, handleBackToIntro]);

  // -------------------------------------------------------------------------
  // THREE.JS ULTRA-HDR 3D SCENE LIFECYCLE
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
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
    renderer.toneMappingExposure = 0.76;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const domEl = renderer.domElement;
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    domEl.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 165);

    // Restrained Studio PMREM Reflections (low environmentIntensity so underwater stays deep & glare-free)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.22;
    }
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Sharp 4x MSAA Post-Processing Composer + Very Tight Bloom (only fiery explosions gently bloom, zero glare)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let composerTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      composerTarget = new THREE.WebGLRenderTarget(1280, 720, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      composer = new EffectComposer(renderer, composerTarget);
      composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.09, 0.16, 1.38);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Underwater Vertical Gradient Backdrops per Zone
    const backdropTextures: Record<OceanZoneId, THREE.CanvasTexture> = {
      reef: createOceanBackdropTexture('reef', maxAnisotropy),
      emerald: createOceanBackdropTexture('emerald', maxAnisotropy),
      abyss: createOceanBackdropTexture('abyss', maxAnisotropy),
      volcanic: createOceanBackdropTexture('volcanic', maxAnisotropy),
    };

    // Low-Glare Balanced Three-Point Underwater Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x3b8ab8, 0x061826, 0.42);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xe6d8be, 1.02);
    sunLight.position.set(10, 22, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x2a94c4, 0.46);
    rimLight.position.set(-14, -6, -12);
    scene.add(rimLight);

    // High-Detail Composite Explorer Submarine Hero
    const sub = createExplorerSubRig(maxAnisotropy);
    scene.add(sub.root);

    // Subtle Underwater Hydro-Current Speed Streaks (InstancedMesh flowing past camera)
    const streakGeo = new THREE.BoxGeometry(1.15, 0.022, 0.022);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0x5bb2db,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streakCount = 46;
    const streakInstanced = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    streakInstanced.frustumCulled = false;
    const streakSeeds = Array.from({ length: streakCount }, (_, i) => ({
      offsetX: ((i * 19.7) % 34) - 10,
      y: DIVE_MIN_Y - 0.6 + (((i * 59) % 100) / 100) * (DIVE_MAX_Y - DIVE_MIN_Y + 1.2),
      z: -3.2 + ((i * 23) % 10) * 0.68,
      speed: 5.5 + (i % 5) * 1.4,
      len: 0.65 + (i % 4) * 0.35,
    }));
    scene.add(streakInstanced);

    // Dynamic Particle Bursts, Expanding Shockwave Rings, 3D Shatter Debris & Fireballs
    const bubblePartGeo = new THREE.SphereGeometry(0.1, 10, 8);
    const sparkPartGeo = new THREE.OctahedronGeometry(0.12, 0);
    const waveRingGeo = new THREE.RingGeometry(0.42, 0.56, 32);
    const hullPlateGeo = new THREE.BoxGeometry(0.46, 0.22, 0.09);
    const hullChunkGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const finShardGeo = new THREE.BoxGeometry(0.42, 0.06, 0.28);
    const ringShardGeo = new THREE.TorusGeometry(0.28, 0.045, 8, 16);
    const spikeShardGeo = new THREE.ConeGeometry(0.08, 0.34, 6);
    const fireballGeo = new THREE.SphereGeometry(0.55, 16, 12);
    const bursts: BurstParticle[] = [];
    const ringWaves: RingWave[] = [];
    const debrisPieces: DebrisPiece[] = [];
    const explosionOrbs: ExplosionOrb[] = [];

    const spawnBurst = (
      x: number,
      y: number,
      z: number,
      colorHex: number,
      count: number,
      speedSpread: number,
      upBias = 0.6,
      useSphere = false,
      baseScale = 1.0
    ) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(useSphere ? bubblePartGeo : sparkPartGeo, mat);
        mesh.position.set(x, y, z);
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.32 + Math.random() * 0.85) * speedSpread;
        scene.add(mesh);
        bursts.push({
          mesh,
          mat,
          vx: Math.cos(ang) * spd - 1.2,
          vy: Math.sin(ang) * spd + upBias,
          vz: (Math.random() - 0.5) * speedSpread * 0.65,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.42,
          baseScale: baseScale * (0.65 + Math.random() * 0.6),
        });
      }
    };

    const spawnRingWave = (
      x: number,
      y: number,
      colorHex: number,
      maxScale = 2.6,
      maxAge = 0.48
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waveRingGeo, mat);
      mesh.position.set(x, y, 0.2);
      mesh.scale.setScalar(0.35);
      scene.add(mesh);
      ringWaves.push({ mesh, mat, age: 0, maxAge, maxScale });
    };

    const clearExplosionFx = () => {
      for (let i = debrisPieces.length - 1; i >= 0; i--) {
        scene.remove(debrisPieces[i].mesh);
        debrisPieces[i].mat.dispose();
      }
      debrisPieces.length = 0;
      for (let i = explosionOrbs.length - 1; i >= 0; i--) {
        scene.remove(explosionOrbs[i].mesh);
        explosionOrbs[i].mat.dispose();
      }
      explosionOrbs.length = 0;
      sub.root.visible = true;
    };

    const spawnExplosionOrb = (
      x: number,
      y: number,
      z: number,
      colorHex: number,
      startScale: number,
      endScale: number,
      maxAge: number,
      startOpacity: number,
      additive: boolean,
      vx = 0,
      vy = 0.5,
      vz = 0
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: startOpacity,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(fireballGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(startScale);
      scene.add(mesh);
      explosionOrbs.push({
        mesh,
        mat,
        vx,
        vy,
        vz,
        age: 0,
        maxAge,
        startScale,
        endScale,
        startOpacity,
      });
    };

    const spawnDebrisPiece = (
      geo: THREE.BufferGeometry,
      x: number,
      y: number,
      z: number,
      colorHex: number,
      emissiveHex: number,
      speed: number,
      scale = 1.0
    ) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: emissiveHex ? 0.55 : 0,
        roughness: 0.38,
        metalness: 0.58,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.7,
        y + (Math.random() - 0.5) * 0.5,
        z + (Math.random() - 0.5) * 0.5
      );
      mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );
      mesh.scale.setScalar(scale);
      scene.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.95);
      debrisPieces.push({
        mesh,
        mat,
        vx: Math.cos(theta) * Math.cos(phi) * spd,
        vy: Math.sin(theta) * Math.cos(phi) * spd + 1.4,
        vz: Math.sin(phi) * spd * 0.75,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        gravity: 3.4 + Math.random() * 1.8,
        drag: 1.45 + Math.random() * 0.65,
        age: 0,
        maxAge: 1.65 + Math.random() * 0.65,
        baseScale: scale,
      });
    };

    const spawnSubmarineShatter = (x: number, y: number, intensity = 1.0) => {
      sub.root.visible = false;

      // Yellow pressure hull plates, navy steel ribs, brass fins/rings & shattered glass flying apart
      const subParts: Array<{
        geo: THREE.BufferGeometry;
        color: number;
        emissive: number;
        scale: number;
      }> = [
        { geo: hullPlateGeo, color: 0xe5920c, emissive: 0x7c2d12, scale: 1.25 },
        { geo: hullPlateGeo, color: 0xf5a613, emissive: 0x7c2d12, scale: 1.1 },
        { geo: hullPlateGeo, color: 0xe5920c, emissive: 0x000000, scale: 0.95 },
        { geo: hullPlateGeo, color: 0xd47c0a, emissive: 0x000000, scale: 1.05 },
        { geo: hullChunkGeo, color: 0xf5a613, emissive: 0x9a3412, scale: 1.15 },
        { geo: hullChunkGeo, color: 0x162235, emissive: 0x000000, scale: 1.0 },
        { geo: hullPlateGeo, color: 0x162235, emissive: 0x000000, scale: 1.1 },
        { geo: hullPlateGeo, color: 0x334155, emissive: 0x000000, scale: 0.9 },
        { geo: finShardGeo, color: 0xe6b43a, emissive: 0x000000, scale: 1.15 },
        { geo: finShardGeo, color: 0xe6b43a, emissive: 0x000000, scale: 1.15 },
        { geo: ringShardGeo, color: 0xe6b43a, emissive: 0x000000, scale: 1.15 },
        { geo: ringShardGeo, color: 0x162235, emissive: 0x000000, scale: 1.05 },
        { geo: hullChunkGeo, color: 0x7dd3fc, emissive: 0x0ea5e9, scale: 0.72 },
        { geo: hullChunkGeo, color: 0x7dd3fc, emissive: 0x0ea5e9, scale: 0.65 },
        { geo: hullChunkGeo, color: 0x334155, emissive: 0x000000, scale: 0.85 },
        { geo: hullPlateGeo, color: 0xf5a613, emissive: 0x000000, scale: 0.85 },
        { geo: finShardGeo, color: 0x162235, emissive: 0x000000, scale: 0.95 },
        { geo: hullChunkGeo, color: 0xe6b43a, emissive: 0x7c2d12, scale: 0.78 },
        { geo: hullPlateGeo, color: 0xe5920c, emissive: 0x000000, scale: 0.8 },
        { geo: hullChunkGeo, color: 0x162235, emissive: 0x000000, scale: 0.82 },
      ];
      subParts.forEach((p) => {
        spawnDebrisPiece(p.geo, x, y, 0, p.color, p.emissive, 8.2 * intensity, p.scale);
      });

      // Expanding fiery blast core + billowing dark underwater smoke puffs
      spawnExplosionOrb(x, y, 0.1, 0xfef08a, 0.45, 2.6 * intensity, 0.34, 0.92, true, 0, 0.2, 0);
      spawnExplosionOrb(x, y, 0.05, 0xf97316, 0.55, 3.8 * intensity, 0.62, 0.82, true, 0, 0.4, 0);
      spawnExplosionOrb(x - 0.35, y + 0.15, -0.1, 0xef4444, 0.4, 3.1 * intensity, 0.7, 0.68, true, -0.5, 0.6, 0);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        spawnExplosionOrb(
          x + Math.cos(ang) * 0.45,
          y + Math.sin(ang) * 0.4,
          (Math.random() - 0.5) * 0.6,
          0x1e293b,
          0.45,
          2.7 * intensity,
          1.25 + Math.random() * 0.35,
          0.62,
          false,
          Math.cos(ang) * 1.4,
          1.3 + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.6
        );
      }

      // Fiery sparks, embers, cavitation bubbles & underwater blast ring
      spawnBurst(x, y, 0, 0xf97316, 26, 7.5 * intensity, 0.8, false, 1.25);
      spawnBurst(x, y, 0, 0xfde047, 18, 6.2 * intensity, 1.0, false, 0.95);
      spawnBurst(x, y, 0, 0xdbeafe, 24, 5.2 * intensity, 2.8, true, 1.05);
      spawnRingWave(x, y, 0xf97316, 5.6 * intensity, 0.58);
      spawnRingWave(x, y, 0xfde047, 3.6 * intensity, 0.42);
    };

    const spawnMineDetonation = (mx: number, my: number) => {
      // Dark-iron naval mine casing fragments & sharp detonator spikes bursting outward
      for (let i = 0; i < 10; i++) {
        spawnDebrisPiece(hullChunkGeo, mx, my, 0, 0x1e293b, 0xb91c1c, 10.5, 0.95 + (i % 3) * 0.18);
      }
      for (let i = 0; i < 8; i++) {
        spawnDebrisPiece(spikeShardGeo, mx, my, 0, 0x334155, 0xef4444, 12.0, 1.15);
      }
      spawnDebrisPiece(ringShardGeo, mx, my, 0, 0xef4444, 0xdc2626, 9.0, 1.3);

      // Massive red-orange mine blast fireball + thick black-slate smoke plume
      spawnExplosionOrb(mx, my, 0.15, 0xffffff, 0.5, 3.4, 0.26, 0.95, true, 0, 0.1, 0);
      spawnExplosionOrb(mx, my, 0.1, 0xff4500, 0.7, 5.2, 0.68, 0.88, true, 0, 0.35, 0);
      spawnExplosionOrb(mx, my, 0.05, 0xf59e0b, 0.6, 4.4, 0.58, 0.82, true, 0, 0.5, 0);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        spawnExplosionOrb(
          mx + Math.cos(ang) * 0.6,
          my + Math.sin(ang) * 0.55,
          (Math.random() - 0.5) * 0.8,
          0x0f172a,
          0.6,
          3.6,
          1.4 + Math.random() * 0.4,
          0.72,
          false,
          Math.cos(ang) * 1.9,
          1.6 + Math.random() * 1.0,
          (Math.random() - 0.5) * 0.8
        );
      }

      spawnBurst(mx, my, 0, 0xef4444, 34, 9.8, 0.7, false, 1.45);
      spawnBurst(mx, my, 0, 0xfbbf24, 24, 8.2, 1.1, false, 1.15);
      spawnBurst(mx, my, 0, 0xe0f2fe, 32, 6.8, 3.4, true, 1.25);
      spawnRingWave(mx, my, 0xef4444, 7.6, 0.66);
      spawnRingWave(mx, my, 0xfbbf24, 5.2, 0.48);
    };

    simRef.current.spawnScrollBubblesFn = () => {
      const s = simRef.current;
      // Stern propeller burst + twin hydrofoil wingtip bubble puffs
      spawnBurst(s.subX - 1.35, s.subY, 0, 0xbae6fd, 3, 1.3, 1.35, true, 0.68);
      spawnBurst(s.subX - 0.1, s.subY - 0.08, 0.72, 0x93c5fd, 1, 0.8, 1.2, true, 0.48);
      spawnBurst(s.subX - 0.1, s.subY - 0.08, -0.72, 0x93c5fd, 1, 0.8, 1.2, true, 0.48);
    };

    // Dynamic Stage Loading & Zone Switching
    let currentWorld: OceanWorldHandles | null = null;
    let activeSpec: OceanStageSpec =
      OCEAN_STAGES.find((st) => st.id === simRef.current.stageId) ?? OCEAN_STAGES[0];

    const applyZoneAtmosphere = (zone: OceanZoneId) => {
      const pal = OCEAN_ZONE_PALETTES[zone];
      scene.background = backdropTextures[zone];
      scene.fog = new THREE.FogExp2(pal.fogColor, pal.fogDensity);
      renderer.toneMappingExposure = pal.exposure;

      hemiLight.color.setHex(pal.hemiSky);
      hemiLight.groundColor.setHex(pal.hemiGround);
      hemiLight.intensity = pal.hemiIntensity;

      sunLight.color.setHex(pal.sunColor);
      sunLight.intensity = pal.sunIntensity;

      rimLight.color.setHex(pal.rimColor);
      rimLight.intensity = pal.rimIntensity;

      streakMat.color.setHex(pal.planktonColor);

      if (bloomPass) {
        bloomPass.strength = pal.bloomStrength;
      }
    };

    // Responsive Viewport Sync
    let lastW = 0;
    let lastH = 0;
    let camZDist = 15.8;

    const syncViewportSize = (force = false) => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight));
      if (!force && w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      const aspect = w / h;
      camera.aspect = aspect;
      camZDist = 15.4 * Math.max(1.0, 1.45 / Math.max(0.75, aspect));
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };

    syncViewportSize(true);
    const initialSyncRaf = window.requestAnimationFrame(() => syncViewportSize(true));
    const resizeObserver = new ResizeObserver(() => syncViewportSize(false));
    resizeObserver.observe(container);
    const onResize = () => syncViewportSize(false);
    window.addEventListener('resize', onResize);

    const loadStage = (stageId: number, _startPlaying: boolean) => {
      syncViewportSize(true);
      clearExplosionFx();
      const spec = OCEAN_STAGES.find((st) => st.id === stageId) ?? OCEAN_STAGES[0];
      activeSpec = spec;

      if (currentWorld) {
        scene.remove(currentWorld.root);
        currentWorld.dispose();
        currentWorld = null;
      }

      applyZoneAtmosphere(spec.zone);
      currentWorld = buildOceanStageWorld(spec, maxAnisotropy, false);
      scene.add(currentWorld.root);

      const s = simRef.current;
      s.playMode = 'stages';
      s.stageId = spec.id;
      s.subX = 0;
      s.subY = 0;
      s.targetY = 0;
      s.subVy = 0;
      s.pearls = 0;
      s.score = 0;
      s.combo = 0;
      s.shields = MAX_SHIELDS;
      s.hitsTaken = 0;
      s.boostTimer = 0;
      s.invulnTimer = 0;
      s.explodeTimer = 0;
      s.cameraShake = 0;
      s.noticeText = '';
      s.noticeTimer = 0;
      s.deathReason = '';
      s.killedByMine = false;

      sub.root.visible = true;
      sub.root.position.set(0, 0, 0);
      syncHudFromSim();
    };

    const loadEndless = (startZone: OceanZoneId) => {
      syncViewportSize(true);
      clearExplosionFx();
      const startZoneTab =
        OCEAN_ZONE_TABS.find((t) => t.id === startZone) ?? OCEAN_ZONE_TABS[0];
      const baseEndlessSpec: OceanStageSpec = {
        id: 0,
        title: startZoneTab.shortLabel,
        zone: startZone,
        zoneLabel: startZoneTab.fullLabel,
        swimSpeed: 4.8,
        length: 999999,
        obstacles: [],
        pearls: [],
        targetPearls: 0,
      };
      activeSpec = baseEndlessSpec;

      if (currentWorld) {
        scene.remove(currentWorld.root);
        currentWorld.dispose();
        currentWorld = null;
      }

      applyZoneAtmosphere(startZone);
      currentWorld = buildOceanStageWorld(baseEndlessSpec, maxAnisotropy, true);
      scene.add(currentWorld.root);

      const s = simRef.current;
      s.playMode = 'endless';
      s.endlessZone = startZone;
      s.endlessZoneStep = 0;
      s.endlessChunkIdx = 0;
      s.endlessSpawnX = 16;
      s.subX = 0;
      s.subY = 0;
      s.targetY = 0;
      s.subVy = 0;
      s.pearls = 0;
      s.score = 0;
      s.combo = 0;
      s.shields = MAX_SHIELDS;
      s.hitsTaken = 0;
      s.boostTimer = 0;
      s.invulnTimer = 0;
      s.explodeTimer = 0;
      s.cameraShake = 0;
      s.deathReason = '';
      s.killedByMine = false;
      s.noticeText = 'Vô Tận Sinh Tồn — Chỉ 1 mạng duy nhất, cẩn thận chướng ngại vật!';
      s.noticeTimer = 2.6;

      // Pre-stream initial 3 chunks ahead so the ocean immediately looks alive & inviting
      for (let i = 0; i < 3; i++) {
        const chunk = generateEndlessChunk(s.endlessChunkIdx++, s.endlessSpawnX, 26);
        currentWorld.appendChunk(chunk.obstacles, chunk.pearls);
        s.endlessSpawnX += 26;
      }

      sub.root.visible = true;
      sub.root.position.set(0, 0, 0);
      syncHudFromSim();
    };

    simRef.current.loadStageFn = loadStage;
    simRef.current.loadEndlessFn = loadEndless;
    loadStage(simRef.current.stageId, false);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const triggerStageClear = () => {
      const s = simRef.current;
      s.phase = 'stage_clear';

      const pearlRatio = s.pearls / Math.max(1, activeSpec.pearls.length);
      let stars = 1;
      if (s.hitsTaken === 0 && pearlRatio >= 0.65) {
        stars = 3;
      } else if (s.hitsTaken <= 2 && pearlRatio >= 0.4) {
        stars = 2;
      }
      s.earnedStars = stars;
      s.score += s.shields * 120;

      const completedSet = new Set(s.progress.completedStages);
      completedSet.add(activeSpec.id);
      const prevStars = s.progress.bestStars[activeSpec.id] ?? 0;
      const prevScore = s.progress.bestScores[activeSpec.id] ?? 0;

      s.progress = {
        ...s.progress,
        completedStages: Array.from(completedSet),
        bestStars: { ...s.progress.bestStars, [activeSpec.id]: Math.max(prevStars, stars) },
        bestScores: { ...s.progress.bestScores, [activeSpec.id]: Math.max(prevScore, s.score) },
      };
      saveOceanProgress(s.progress);
      setProgress({ ...s.progress });

      const nextStageId = Math.min(OCEAN_STAGES.length, activeSpec.id + 1);
      const nextSpec = OCEAN_STAGES.find((st) => st.id === nextStageId);
      setSelectedStageId(nextStageId);
      if (nextSpec) setSelectedZone(nextSpec.zone);

      oceanDiverAudio.playStageClear();
      spawnBurst(s.subX, s.subY, 0, 0xfde047, 26, 5.8, 1.2, false, 1.1);
      spawnBurst(s.subX, s.subY, 0, 0x38bdf8, 22, 5.0, 1.5, true, 0.95);
      spawnRingWave(s.subX, s.subY, 0xfde047, 5.4, 0.7);
      pushCallout('HOÀN THÀNH!', 'text-amber-300', s.subY);

      syncHudFromSim();
      setPhase('stage_clear');
    };

    const triggerSubmarineDestruction = (
      reason: string,
      hitObstacle: { spec: { kind: string; x: number }; currentY: number; group: THREE.Group; detonated?: boolean }
    ) => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;

      const isMine = hitObstacle.spec.kind === 'mine';
      s.shields = 0;
      s.hitsTaken += 1;
      s.combo = 0;
      s.deathReason = isMine ? 'Va chạm Thủy Lôi — Nổ mìn nổ tàu!' : reason;
      s.killedByMine = isMine;
      s.noticeText = s.deathReason;
      s.noticeTimer = 1.6;
      s.phase = 'exploding';
      s.explodeTimer = 1.25;

      // Save Vô Tận Sinh Tồn record automatically before Game Over
      if (s.playMode === 'endless') {
        const dist = Math.max(0, Math.round(s.subX));
        const nextProg: OceanProgress = {
          ...s.progress,
          bestEndlessDistance: Math.max(s.progress.bestEndlessDistance, dist),
          bestEndlessScore: Math.max(s.progress.bestEndlessScore, s.score),
          bestEndlessPearls: Math.max(s.progress.bestEndlessPearls, s.pearls),
        };
        s.progress = nextProg;
        saveOceanProgress(nextProg);
        setProgress({ ...nextProg });
      }

      if (isMine) {
        // Mine detonates violently AND blows the submarine to pieces!
        hitObstacle.detonated = true;
        hitObstacle.group.visible = false;
        s.cameraShake = 1.35;
        oceanDiverAudio.playMineExplosion();
        spawnMineDetonation(hitObstacle.spec.x, hitObstacle.currentY);
        spawnSubmarineShatter(s.subX, s.subY, 1.25);
      } else {
        // Single-life hull impact shatters the submarine immediately!
        s.cameraShake = 0.95;
        oceanDiverAudio.playSubExplosion();
        spawnSubmarineShatter(s.subX, s.subY, 1.0);
      }

      syncHudFromSim();
      setPhase('exploding');
    };

    // -----------------------------------------------------------------------
    // CONTINUOUS 3D SIMULATION LOOP
    // -----------------------------------------------------------------------
    let disposed = false;
    let frameId = 0;
    let prevTime = performance.now();
    let elapsedSec = 0;
    let hudAccum = 0;
    let bubbleEmitAccum = 0;
    let lastSpotEmit = 0;
    let lastSpotSig = '';

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      syncViewportSize(false);

      const s = simRef.current;
      const dt = s.phase === 'paused' ? 0 : rawDt;
      elapsedSec += dt;

      // 1. Animate Underwater World (Caustics, God-Rays, Marine Schools, Jellyfish, Pearls)
      if (currentWorld && dt > 0) {
        if (currentWorld.isEndless) {
          currentWorld.recycleEnvironment(s.subX, elapsedSec);
        } else {
          currentWorld.seabedTex.offset.x = (elapsedSec * 0.04) % 1;
          currentWorld.seabedBumpTex.offset.x = (elapsedSec * 0.04) % 1;
          currentWorld.surfaceTex.offset.x = (elapsedSec * 0.06) % 1;
        }
        currentWorld.surfaceTex.offset.y = (elapsedSec * 0.025) % 1;

        for (let i = 0; i < currentWorld.sunRays.length; i++) {
          const r = currentWorld.sunRays[i];
          const ph = (r.userData.phase as number) || 0;
          r.rotation.z = -0.22 + Math.sin(elapsedSec * 0.7 + ph) * 0.055;
        }

        // Swaying seabed kelp forest
        for (let i = 0; i < currentWorld.kelpFronds.length; i++) {
          const k = currentWorld.kelpFronds[i];
          const ph = (k.userData.phase as number) || 0;
          k.rotation.z = Math.sin(elapsedSec * 1.55 + ph) * 0.14;
          k.rotation.x = Math.cos(elapsedSec * 1.15 + ph) * 0.07;
        }

        // Graceful flapping Manta Rays gliding through the deep mid-ground
        const worldSpan = currentWorld.worldLen;
        const wrapBaseX = currentWorld.isEndless ? s.subX - 24 : -18;
        for (let i = 0; i < currentWorld.mantaRays.length; i++) {
          const m = currentWorld.mantaRays[i];
          const rel = (((m.baseX - elapsedSec * m.speed - wrapBaseX) % worldSpan) + worldSpan) % worldSpan;
          const mx = wrapBaseX + rel;
          const my = m.baseY + Math.sin(elapsedSec * 0.9 + m.phase) * 0.65;
          m.group.position.set(mx, my, m.z);
          const flap = Math.sin(elapsedSec * 2.3 + m.phase) * 0.34;
          m.leftWing.rotation.z = flap;
          m.rightWing.rotation.z = -flap;
          m.group.rotation.x = Math.cos(elapsedSec * 0.9 + m.phase) * 0.08;
        }

        // Dual counter-rotating Atlantis finish portal rings
        if (currentWorld.goalPortal.visible) {
          currentWorld.goalRing.rotation.x = elapsedSec * 1.1;
          currentWorld.goalInnerRing.rotation.x = -elapsedSec * 1.85;
        }

        // Animate jellyfish (bell pulse + 8 undulating tentacles) & mines
        for (let i = 0; i < currentWorld.obstacles.length; i++) {
          const ob = currentWorld.obstacles[i];
          if (ob.detonated) continue;
          if (ob.hitCooldown > 0) ob.hitCooldown = Math.max(0, ob.hitCooldown - dt);
          if (ob.spec.kind === 'jellyfish' || ob.spec.kind === 'mine') {
            const amp = ob.spec.bobAmp ?? 0.35;
            const spd = ob.spec.bobSpeed ?? 1.2;
            const ph = ob.spec.phase ?? 0;
            ob.currentY = THREE.MathUtils.clamp(
              ob.spec.y + Math.sin(elapsedSec * spd + ph) * amp,
              DIVE_MIN_Y + 0.5,
              DIVE_MAX_Y - 0.5
            );
            ob.group.position.y = ob.currentY;
            if (ob.spec.kind === 'jellyfish') {
              const pulse = 1 + Math.sin(elapsedSec * spd * 1.8 + ph) * 0.1;
              ob.group.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
              for (let t = 0; t < ob.tentacles.length; t++) {
                const tent = ob.tentacles[t];
                const tph = (tent.userData.phase as number) || 0;
                tent.rotation.z = Math.sin(elapsedSec * 3.4 + ph + tph) * 0.22;
              }
            } else {
              ob.group.rotation.y = elapsedSec * 0.85 + ph;
              ob.group.rotation.z = Math.sin(elapsedSec * 1.4 + ph) * 0.12;
            }
          }
        }

        // Spin pearls, tilted gyro halos & hydro-boost rings
        for (let i = 0; i < currentWorld.pearls.length; i++) {
          const p = currentWorld.pearls[i];
          if (p.collected) continue;
          if (p.spec.kind === 'boost_ring') {
            p.group.rotation.x = elapsedSec * 1.6 + p.phase;
            if (p.orbitRing) p.orbitRing.rotation.x = -elapsedSec * 2.8;
          } else {
            p.group.rotation.y = elapsedSec * 2.1 + p.phase;
            p.group.position.y = p.spec.y + Math.sin(elapsedSec * 3.0 + p.phase) * 0.12;
            if (p.orbitRing) {
              p.orbitRing.rotation.x = elapsedSec * 2.4 + p.phase;
              p.orbitRing.rotation.z = Math.sin(elapsedSec * 1.8 + p.phase) * 0.6;
            }
          }
        }

        // Parallax schools of sculpted tropical fish
        for (let i = 0; i < currentWorld.fishSeeds.length; i++) {
          const f = currentWorld.fishSeeds[i];
          const rel = (((f.x - elapsedSec * f.speed - wrapBaseX) % worldSpan) + worldSpan) % worldSpan;
          const fx = wrapBaseX + rel;
          const fy = f.y + Math.sin(elapsedSec * 2.2 + f.phase) * 0.34;
          _dummy.position.set(fx, fy, f.z);
          _dummy.rotation.set(
            0,
            Math.sin(elapsedSec * 9.5 + f.phase) * 0.2,
            Math.cos(elapsedSec * 2.2 + f.phase) * 0.08
          );
          _dummy.scale.setScalar(f.scale);
          _dummy.updateMatrix();
          currentWorld.fishInstanced.setMatrixAt(i, _dummy.matrix);
        }
        currentWorld.fishInstanced.instanceMatrix.needsUpdate = true;

        // Rising ambient underwater bubbles
        const colH = DIVE_MAX_Y - DIVE_MIN_Y + 3.2;
        for (let i = 0; i < currentWorld.bubbleSeeds.length; i++) {
          const b = currentWorld.bubbleSeeds[i];
          const by =
            DIVE_MIN_Y - 1.5 + (((b.y - DIVE_MIN_Y + elapsedSec * b.speed) % colH) + colH) % colH;
          const bx = b.x + Math.sin(elapsedSec * 1.6 + b.phase) * 0.25;
          _dummy.position.set(bx, by, b.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(b.scale);
          _dummy.updateMatrix();
          currentWorld.bubbleInstanced.setMatrixAt(i, _dummy.matrix);
        }
        currentWorld.bubbleInstanced.instanceMatrix.needsUpdate = true;

        // Bioluminescent drifting plankton motes
        for (let i = 0; i < currentWorld.planktonSeeds.length; i++) {
          const m = currentWorld.planktonSeeds[i];
          const my = m.y + Math.sin(elapsedSec * m.speed + m.phase) * 0.55;
          const mx = m.x + Math.cos(elapsedSec * 0.6 + m.phase) * 0.5;
          _dummy.position.set(mx, my, m.z);
          _dummy.rotation.set(elapsedSec + m.phase, elapsedSec * 1.3, 0);
          const sc = 0.65 + 0.45 * Math.sin(elapsedSec * 2.8 + m.phase);
          _dummy.scale.setScalar(sc);
          _dummy.updateMatrix();
          currentWorld.planktonInstanced.setMatrixAt(i, _dummy.matrix);
        }
        currentWorld.planktonInstanced.instanceMatrix.needsUpdate = true;
      }

      // 2. Submarine Scroll-Wheel Depth Physics & Collision Detection
      if (s.phase === 'playing' && dt > 0) {
        if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
        if (s.noticeTimer > 0) s.noticeTimer = Math.max(0, s.noticeTimer - dt);

        // Accessibility keyboard gentle assist
        if (s.keyUp) {
          s.targetY = THREE.MathUtils.clamp(s.targetY + 5.2 * dt, DIVE_MIN_Y, DIVE_MAX_Y);
        }
        if (s.keyDown) {
          s.targetY = THREE.MathUtils.clamp(s.targetY - 5.2 * dt, DIVE_MIN_Y, DIVE_MAX_Y);
        }

        // Calm, comfortable submarine speed (pause horizontal cruise while live scroll tutorial is active)
        const isGuided = s.tutorialStep !== 'none';
        if (!isGuided) {
          const baseSpeed =
            s.playMode === 'endless'
              ? 4.8 + Math.min(2.4, s.subX * 0.0025)
              : activeSpec.swimSpeed;
          const speedMult = s.boostTimer > 0 ? 1.24 : 1.0;
          s.subX += baseSpeed * speedMult * dt;
        }

        const prevY = s.subY;
        s.subY = THREE.MathUtils.damp(s.subY, s.targetY, 10.0, dt);
        s.subVy = (s.subY - prevY) / Math.max(0.004, dt);

        // Live scroll tutorial progression (Step 1: Scroll UP -> Step 2: Scroll DOWN -> Done!)
        if (s.tutorialStep === 'scroll_up') {
          if (s.subY > s.tutorialPeakY) s.tutorialPeakY = s.subY;
          const climbTarget = Math.min(DIVE_MAX_Y - 0.35, s.tutorialStartY + 1.05);
          if (s.subY >= climbTarget) {
            s.tutorialPeakY = s.subY;
            s.tutorialStep = 'scroll_down';
            setTutorialStep('scroll_down');
          }
        } else if (s.tutorialStep === 'scroll_down') {
          const diveTarget = Math.max(DIVE_MIN_Y + 0.35, s.tutorialPeakY - 1.55);
          if (s.subY <= diveTarget) {
            seenTutorialsRef.current.add(s.playMode === 'endless' ? 0 : s.stageId);
            s.tutorialStep = 'none';
            setTutorialStep('none');
            setTutorialSpot(null);
            lastSpotSig = '';
            showTutorialToast('Tuyệt vời! Bám theo ngọc trai và né san hô nhé!');
          }
        }

        // Endless Mode: stream upcoming chunks ahead, prune behind, and cycle ocean biomes every 160m!
        if (s.playMode === 'endless' && currentWorld) {
          while (s.endlessSpawnX < s.subX + 68) {
            const chunk = generateEndlessChunk(s.endlessChunkIdx++, s.endlessSpawnX, 26);
            currentWorld.appendChunk(chunk.obstacles, chunk.pearls);
            s.endlessSpawnX += 26;
          }
          currentWorld.pruneBehind(s.subX - 24);

          const zoneStep = Math.floor(s.subX / 160);
          if (zoneStep > s.endlessZoneStep) {
            s.endlessZoneStep = zoneStep;
            const curIdx = OCEAN_ZONE_ORDER.indexOf(s.endlessZone);
            const nextZone = OCEAN_ZONE_ORDER[(curIdx + 1) % OCEAN_ZONE_ORDER.length];
            s.endlessZone = nextZone;
            const nextTab = OCEAN_ZONE_TABS.find((t) => t.id === nextZone) ?? OCEAN_ZONE_TABS[0];
            applyZoneAtmosphere(nextZone);
            currentWorld.applyZoneColors(nextZone);
            s.noticeText = `Tiến vào ${nextTab.fullLabel}!`;
            s.noticeTimer = 2.6;
            pushCallout(nextTab.shortLabel.toUpperCase(), 'text-cyan-300', s.subY);
            syncHudFromSim();
          }
        }

        // Trailing submarine propeller bubbles
        bubbleEmitAccum += dt;
        if (bubbleEmitAccum >= (s.boostTimer > 0 ? 0.05 : 0.1)) {
          bubbleEmitAccum = 0;
          spawnBurst(s.subX - 1.35, s.subY, 0, 0xe0f2fe, 1, 0.7, 1.1, true, 0.6);
        }

        // Check collectibles (pearls, golden pearls, boost rings — generous magnet radius)
        if (currentWorld) {
          for (let i = 0; i < currentWorld.pearls.length; i++) {
            const p = currentWorld.pearls[i];
            if (p.collected) continue;
            const dx = s.subX - p.spec.x;
            if (Math.abs(dx) > 2.0) continue;
            const dy = s.subY - p.spec.y;
            const pickupRadius = p.spec.kind === 'boost_ring' ? 1.75 : 1.45;
            if (dx * dx + dy * dy <= pickupRadius * pickupRadius) {
              p.collected = true;
              p.group.visible = false;
              s.pearls += 1;
              s.combo += 1;

              if (p.spec.kind === 'boost_ring') {
                s.boostTimer = 2.0;
                const pts = 150 + s.combo * 15;
                s.score += pts;
                oceanDiverAudio.playRingBoost();
                spawnBurst(p.spec.x, p.spec.y, 0, 0x67e8f9, 18, 5.2, 0.4, false, 1.05);
                spawnRingWave(p.spec.x, p.spec.y, 0x38bdf8, 4.4, 0.55);
                pushCallout(`+${pts}`, 'text-cyan-300', p.spec.y);
              } else if (p.spec.kind === 'golden_pearl') {
                const pts = 100 + s.combo * 10;
                s.score += pts;
                oceanDiverAudio.playPearlCollect(s.combo, true);
                spawnBurst(p.spec.x, p.spec.y, 0, 0xfde047, 14, 4.4, 0.6, false, 0.95);
                spawnRingWave(p.spec.x, p.spec.y, 0xfde047, 2.8, 0.44);
                pushCallout(
                  s.combo >= 3 ? `+${pts} ★ x${s.combo}` : `+${pts} ★`,
                  'text-amber-300',
                  p.spec.y
                );
              } else {
                const pts = 50 + s.combo * 5;
                s.score += pts;
                oceanDiverAudio.playPearlCollect(s.combo, false);
                spawnBurst(p.spec.x, p.spec.y, 0, 0x7dd3fc, 10, 3.6, 0.5, false, 0.78);
                spawnRingWave(p.spec.x, p.spec.y, 0x7dd3fc, 2.1, 0.38);
                pushCallout(
                  s.combo >= 4 ? `+${pts} x${s.combo}` : `+${pts}`,
                  'text-sky-200',
                  p.spec.y
                );
              }
              syncHudFromSim();
            }
          }

          // Submarine hull hitbox — 1 life only: any collision shatters the submarine! (Safe during guided tutorial)
          if (s.tutorialStep === 'none') {
          const subRx = 0.72;
          const subRy = 0.46;
          for (let i = 0; i < currentWorld.obstacles.length; i++) {
            const ob = currentWorld.obstacles[i];
            if (ob.detonated || ob.hitCooldown > 0) continue;
            const dx = Math.abs(s.subX - ob.spec.x);
            if (dx > 1.65) continue;

            let hit = false;
            let hitMsg = 'Va phải rạn san hô!';
            if (ob.spec.kind === 'coral_bottom') {
              if (dx < subRx + 0.42 && s.subY - subRy < ob.spec.y - 0.16) {
                hit = true;
              }
            } else if (ob.spec.kind === 'coral_top') {
              if (dx < subRx + 0.42 && s.subY + subRy > ob.spec.y + 0.16) {
                hit = true;
                hitMsg = 'Chạm nhũ đá trần hang!';
              }
            } else if (ob.spec.kind === 'coral_gate') {
              if (dx < subRx + 0.42) {
                const topSafe = ob.spec.y + ob.spec.size - 0.08;
                const botSafe = ob.spec.y - ob.spec.size + 0.08;
                if (s.subY + subRy > topSafe || s.subY - subRy < botSafe) {
                  hit = true;
                  hitMsg = 'Chạm vách san hô!';
                }
              }
            } else if (ob.spec.kind === 'jellyfish' || ob.spec.kind === 'mine') {
              const dist = Math.hypot(s.subX - ob.spec.x, s.subY - ob.currentY);
              if (dist < ob.spec.size + 0.44) {
                hit = true;
                hitMsg =
                  ob.spec.kind === 'jellyfish' ? 'Chạm Sứa Phát Quang!' : 'Va phải Thủy Lôi!';
              }
            }

            if (hit) {
              ob.hitCooldown = 1.65;
              triggerSubmarineDestruction(hitMsg, ob);
              break;
            }
          }
          }
        }

        // Check Stage Finish Archway (Stage Mode only)
        if (s.phase === 'playing' && s.playMode === 'stages' && s.subX >= activeSpec.length) {
          triggerStageClear();
        }

        hudAccum += dt;
        if (hudAccum >= 0.08) {
          hudAccum = 0;
          syncHudFromSim();
        }
      } else if (s.phase === 'exploding' && dt > 0) {
        // Hold camera on the shattering submarine / mine detonation before Game Over overlay
        s.explodeTimer = Math.max(0, s.explodeTimer - dt);
        if (s.explodeTimer <= 0) {
          s.phase = 'hull_failed';
          syncHudFromSim();
          setPhase('hull_failed');
        }
      } else if ((s.phase === 'intro' || s.phase === 'map') && dt > 0) {
        // Gentle idle showcase cruise bobbing on menu & map preview
        s.subY = Math.sin(elapsedSec * 1.4) * 0.45;
        s.subVy = Math.cos(elapsedSec * 1.4) * 0.6;
      }

      // 3. Update Submarine Rig & Smooth Follow Camera
      sub.root.position.set(s.subX, s.subY, 0);
      if (sub.root.visible) {
        sub.update(elapsedSec, dt || 0.016, s.subVy, s.boostTimer, s.invulnTimer);
      }

      s.cameraShake = Math.max(0, s.cameraShake - dt * 1.45);
      const shakeX = s.cameraShake > 0.005 ? (Math.random() - 0.5) * s.cameraShake * 0.85 : 0;
      const shakeY = s.cameraShake > 0.005 ? (Math.random() - 0.5) * s.cameraShake * 0.85 : 0;

      // Dynamic forward lookahead + silky FOV boost surge
      const targetFov = s.boostTimer > 0 ? 48.2 : 44.0;
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, dt || 0.016);
        camera.updateProjectionMatrix();
      }
      const lookAheadX =
        s.phase === 'intro' || s.phase === 'map'
          ? 4.2
          : s.phase === 'exploding' || s.phase === 'hull_failed'
            ? 2.2
            : s.boostTimer > 0
              ? 6.1
              : 5.6;
      camera.position.set(
        s.subX + lookAheadX + shakeX,
        s.subY * 0.28 + 0.35 + shakeY,
        camZDist
      );
      camera.lookAt(s.subX + lookAheadX + 1.2, s.subY * 0.16, 0);
      camera.updateMatrixWorld();

      // Project submarine 3D position to screen coords for the live spotlight tutorial
      if (s.phase === 'playing' && s.tutorialStep !== 'none' && lastW > 0 && lastH > 0) {
        if (now - lastSpotEmit >= 32) {
          lastSpotEmit = now;
          _projVec.set(s.subX, s.subY, 0).project(camera);
          const sx = Math.round(
            THREE.MathUtils.clamp((( _projVec.x + 1) * 0.5) * lastW, 88, lastW - 88)
          );
          const sy = Math.round(
            THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 108, lastH - 96)
          );
          const r = Math.round(THREE.MathUtils.clamp(lastH * 0.145, 72, 108));
          const toX = sx;
          const toY =
            s.tutorialStep === 'scroll_up'
              ? Math.max(82, sy - r - 64)
              : Math.min(lastH - 36, sy + r + 64);
          const sig = `${sx},${sy},${r},${toY},${lastW},${lastH},${s.tutorialStep}`;
          if (sig !== lastSpotSig) {
            lastSpotSig = sig;
            setTutorialSpot({ x: sx, y: sy, r, vw: lastW, vh: lastH, toX, toY });
          }
        }
      } else if (lastSpotSig !== '') {
        lastSpotSig = '';
        setTutorialSpot(null);
      }

      // Animate subtle flowing hydro-current speed streaks around the submarine
      const streakBoost = s.boostTimer > 0 ? 2.15 : 1.0;
      streakMat.opacity = s.boostTimer > 0 ? 0.24 : 0.11;
      for (let i = 0; i < streakSeeds.length; i++) {
        const st = streakSeeds[i];
        const span = 34;
        const relX =
          ((((st.offsetX - elapsedSec * st.speed * streakBoost) % span) + span) % span) - 10;
        _dummy.position.set(s.subX + relX + 4, st.y, st.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(st.len * (s.boostTimer > 0 ? 1.85 : 1.0), 1, 1);
        _dummy.updateMatrix();
        streakInstanced.setMatrixAt(i, _dummy.matrix);
      }
      streakInstanced.instanceMatrix.needsUpdate = true;

      // Keep directional sun tracking the submarine along the canyon
      sunLight.position.set(s.subX + 10, 22, 14);
      sunLight.target.position.set(s.subX + 4, 0, 0);
      sunLight.target.updateMatrixWorld();

      // 4. Update Particle Bursts & Expanding 3D Shockwave Ripples
      const effDt = dt || 0.016;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += effDt;
        b.mesh.position.x += b.vx * effDt;
        b.mesh.position.y += b.vy * effDt;
        b.mesh.position.z += b.vz * effDt;
        b.mesh.rotation.x += 4.5 * effDt;
        b.mesh.rotation.y += 3.5 * effDt;
        const t = Math.min(1, b.age / b.maxAge);
        b.mesh.scale.setScalar(Math.max(0.01, (1 - t) * b.baseScale));
        b.mat.opacity = (1 - t) * 0.88;
        if (t >= 1) {
          scene.remove(b.mesh);
          b.mat.dispose();
          bursts.splice(i, 1);
        }
      }

      for (let i = ringWaves.length - 1; i >= 0; i--) {
        const w = ringWaves[i];
        w.age += effDt;
        const t = Math.min(1, w.age / w.maxAge);
        const eased = 1 - Math.pow(1 - t, 3);
        w.mesh.scale.setScalar(0.35 + eased * w.maxScale);
        w.mat.opacity = (1 - t) * 0.72;
        if (t >= 1) {
          scene.remove(w.mesh);
          w.mat.dispose();
          ringWaves.splice(i, 1);
        }
      }

      // 5. Update 3D Tumbling Wreckage Debris (Submarine Hull & Mine Shrapnel)
      for (let i = debrisPieces.length - 1; i >= 0; i--) {
        const d = debrisPieces[i];
        d.age += effDt;
        const dragFactor = Math.exp(-d.drag * effDt);
        d.vx *= dragFactor;
        d.vz *= dragFactor;
        d.vy = d.vy * dragFactor - d.gravity * effDt;
        d.mesh.position.x += d.vx * effDt;
        d.mesh.position.y += d.vy * effDt;
        d.mesh.position.z += d.vz * effDt;
        d.mesh.rotation.x += d.rx * effDt;
        d.mesh.rotation.y += d.ry * effDt;
        d.mesh.rotation.z += d.rz * effDt;

        const t = Math.min(1, d.age / d.maxAge);
        if (t > 0.65) {
          const fade = 1 - (t - 0.65) / 0.35;
          d.mat.opacity = Math.max(0, fade);
          d.mesh.scale.setScalar(Math.max(0.05, d.baseScale * (0.45 + 0.55 * fade)));
        }
        if (t >= 1) {
          scene.remove(d.mesh);
          d.mat.dispose();
          debrisPieces.splice(i, 1);
        }
      }

      // 6. Update Expanding Underwater Fireballs & Rising Smoke Clouds
      for (let i = explosionOrbs.length - 1; i >= 0; i--) {
        const o = explosionOrbs[i];
        o.age += effDt;
        o.mesh.position.x += o.vx * effDt;
        o.mesh.position.y += o.vy * effDt;
        o.mesh.position.z += o.vz * effDt;
        const t = Math.min(1, o.age / o.maxAge);
        const eased = 1 - Math.pow(1 - t, 2.5);
        o.mesh.scale.setScalar(o.startScale + (o.endScale - o.startScale) * eased);
        o.mat.opacity = o.startOpacity * (1 - t);
        if (t >= 1) {
          scene.remove(o.mesh);
          o.mat.dispose();
          explosionOrbs.splice(i, 1);
        }
      }

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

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
      domEl.removeEventListener('webglcontextlost', onContextLost);

      bursts.forEach((b) => {
        scene.remove(b.mesh);
        b.mat.dispose();
      });
      ringWaves.forEach((w) => {
        scene.remove(w.mesh);
        w.mat.dispose();
      });
      clearExplosionFx();
      bubblePartGeo.dispose();
      sparkPartGeo.dispose();
      waveRingGeo.dispose();
      hullPlateGeo.dispose();
      hullChunkGeo.dispose();
      finShardGeo.dispose();
      ringShardGeo.dispose();
      spikeShardGeo.dispose();
      fireballGeo.dispose();
      streakGeo.dispose();
      streakMat.dispose();
      streakInstanced.dispose();
      sub.dispose();

      if (currentWorld) {
        scene.remove(currentWorld.root);
        currentWorld.dispose();
      }
      Object.values(backdropTextures).forEach((tex) => tex.dispose());
      if (composer) composer.dispose();
      if (composerTarget) composerTarget.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [syncHudFromSim, pushCallout, showTutorialToast]);

  const totalEarnedStars = (Object.values(progress.bestStars) as number[]).reduce(
    (acc, n) => acc + n,
    0
  );
  const maxPossibleStars = OCEAN_STAGES.length * 3;
  const hasNextStage = hud.stageId < OCEAN_STAGES.length;

  // The stage tracks the submarine's destination. Inversion changes the physical gesture.
  const tutorialWheelUp = (tutorialStep === 'scroll_up') !== invertScroll;
  return (
    <GameCoach phase={phase} mouse="scroll" step={tutorialStep} invert={invertScroll}>
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
    >
      {/* Isolated Full-Viewport Ultra-HDR WebGL Canvas */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className="absolute inset-0 w-full h-full"
      />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-cyan-300 mb-2">Không thể khởi tạo đồ họa 3D</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            Trình duyệt hiện chưa hỗ trợ WebGL để hiển thị đại dương 3D Ultra HDR.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold cursor-pointer"
          >
            Quay lại
          </button>
        </div>
      )}

      {/* MINIMAL ICONIC TOP HUD BAR */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-40 flex items-center justify-between gap-3 px-4 py-3">
        <div className="pointer-events-auto flex items-center shrink-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Thoát"
            className="w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white text-sm font-bold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            ←
          </button>
        </div>

        {(phase === 'playing' || phase === 'paused' || phase === 'exploding') && (
          <div className="pointer-events-auto flex items-center gap-3.5 sm:gap-5 px-4 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-400/20 shadow-lg text-sm font-extrabold tabular-nums">
            <span className="text-cyan-300 whitespace-nowrap">
              {hud.playMode === 'endless' ? '∞' : `Ải ${hud.stageId}`}
            </span>

            <span className="h-4 w-px bg-white/10" />

            <span className="flex items-center gap-1 text-cyan-200" aria-label="Ngọc trai">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-300 inline-block" />
              {hud.playMode === 'endless' ? hud.pearls : `${hud.pearls}/${hud.pearlsTotal}`}
            </span>

            <span className="h-4 w-px bg-white/10" />

            <span className="text-white">
              {hud.playMode === 'endless' ? `${hud.distanceMeters}m` : `${hud.progressPct}%`}
            </span>

            <span className="h-4 w-px bg-white/10" />

            <span className={hud.shields > 0 ? 'text-rose-400' : 'text-slate-600'} aria-label="Mạng">
              ♥
            </span>

            <span className="h-4 w-px bg-white/10 hidden sm:inline-block" />

            <span className="hidden sm:inline text-amber-300" aria-label="Điểm">
              {hud.score}
            </span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase === 'playing' && tutorialStep === 'none' && (
            <button
              type="button"
              onClick={handleOpenTutorial}
              className="px-3 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hướng dẫn
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>
          {(phase === 'playing' || phase === 'paused') && hud.playMode === 'endless' && (
            <button
              type="button"
              onClick={handleFinishEndless}
              aria-label="Kết thúc"
              className="px-3 h-9 rounded-lg bg-amber-400/90 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dừng
            </button>
          )}
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={phase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
              className="w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-cyan-200 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {phase === 'paused' ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              )}
            </button>
          )}
        </div>
      </header>

      {/* DIRECT IN-GAME SPOTLIGHT TUTORIAL (Blur surroundings, spotlight submarine + blinking scroll wheel) */}
      {phase === 'playing' && tutorialStep !== 'none' && tutorialSpot && (
        <InGameSpotlightTutorial
          spotlights={[{ x: tutorialSpot.x, y: tutorialSpot.y, r: tutorialSpot.r }]}
          guideArrow={
            tutorialStep === 'scroll_up'
              ? {
                  fromX: tutorialSpot.x,
                  fromY: tutorialSpot.y - tutorialSpot.r - 6,
                  toX: tutorialSpot.toX,
                  toY: tutorialSpot.toY,
                }
              : {
                  fromX: tutorialSpot.x,
                  fromY: tutorialSpot.y + tutorialSpot.r + 6,
                  toX: tutorialSpot.toX,
                  toY: tutorialSpot.toY,
                }
          }
          avoidZones={[
            {
              x: tutorialSpot.vw * 0.52,
              y: tutorialSpot.vh * 0.52,
              r: Math.round(tutorialSpot.vh * 0.2),
            },
          ]}
          preferredDock="top"
          viewportWidth={tutorialSpot.vw}
          viewportHeight={tutorialSpot.vh}
          gesture={tutorialWheelUp ? 'scroll_up' : 'scroll_down'}
          title={tutorialWheelUp ? 'Cuộn con lăn chuột LÊN' : 'Cuộn con lăn chuột XUỐNG'}
          subtitle={tutorialStep === 'scroll_up' ? 'Đưa tàu ngầm nổi lên theo mũi tên' : 'Đưa tàu ngầm lặn xuống theo mũi tên'}
          stepIndex={tutorialStep === 'scroll_up' ? 1 : 2}
          totalSteps={2}
          accent="cyan"
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TutorialCompleteToast message={tutorialToast} accent="cyan" />}

      {/* MINIMAL VERTICAL DEPTH GAUGE (RIGHT EDGE) */}
      {(phase === 'playing' || phase === 'paused') && (
        <aside
          aria-label="Độ sâu"
          className="pointer-events-none absolute right-4 top-24 bottom-20 z-20 flex flex-col items-center justify-between"
        >
          <span className="text-[10px] font-bold text-cyan-200/80 tabular-nums">0m</span>
          <div className="relative flex-1 w-2.5 my-2 rounded-full bg-slate-950/80 border border-cyan-400/25 overflow-visible">
            <div
              className="absolute left-1/2 -translate-x-1/2 w-4 h-1 rounded-full bg-cyan-300"
              style={{ top: `calc(${hud.targetNormY * 100}% - 2px)` }}
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-950"
              style={{ top: `calc(${hud.subNormY * 100}% - 7px)` }}
            />
          </div>
          <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
            {hud.depthMeters}m
          </span>
        </aside>
      )}

      {/* CRISP FLOATING PICKUP NUMBERS */}
      {phase === 'playing' && callouts.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {callouts.map((c) => (
            <div
              key={c.id}
              style={{ top: `${c.topPct}%`, left: '30%' }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 font-extrabold text-sm sm:text-base drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] animate-bounce ${c.colorClass}`}
            >
              {c.text}
            </div>
          ))}
        </div>
      )}

      {/* SLIM STAGE PROGRESS RAIL (NO TEXT BANNER) */}
      {phase === 'playing' && hud.playMode === 'stages' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <div className="w-56 sm:w-72 h-1.5 rounded-full bg-slate-950/85 border border-white/15 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-[width] duration-150"
              style={{ width: `${hud.progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* INTRO 2-CHOICE LANDING MENU (CLEAN & MINIMAL) */}
      {phase === 'intro' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#041322]/94 border border-cyan-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-6">
              Thợ Lặn Đại Dương
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {/* MODE 1: VÔ TẬN SINH TỒN */}
              <button
                type="button"
                onClick={() => handleStartEndless('reef')}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#1a1626]/95 hover:bg-[#241d36] border border-amber-400/45 hover:border-amber-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-amber-300">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-white group-hover:text-amber-200 transition-colors">
                  Vô Tận Sinh Tồn
                </h2>
                <span className="text-xs font-bold text-amber-300 tabular-nums">
                  {progress.bestEndlessDistance > 0
                    ? `${progress.bestEndlessDistance}m · ${progress.bestEndlessScore}`
                    : '∞'}
                </span>
              </button>

              {/* MODE 2: KHÁM PHÁ ĐẠI DƯƠNG */}
              <button
                type="button"
                onClick={handleOpenMap}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#072038]/95 hover:bg-[#0a2a47] border border-cyan-400/45 hover:border-cyan-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <div className="w-12 h-12 rounded-xl bg-cyan-400/15 border border-cyan-300/35 flex items-center justify-center text-cyan-300">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                    <line x1="9" y1="3" x2="9" y2="18" />
                    <line x1="15" y1="6" x2="15" y2="21" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-white group-hover:text-cyan-200 transition-colors">
                  Khám Phá Đại Dương
                </h2>
                <span className="text-xs font-bold text-slate-300 tabular-nums">
                  <strong className="text-cyan-300">
                    {progress.completedStages.length}/{OCEAN_STAGES.length}
                  </strong>{' '}
                  ·{' '}
                  <strong className="text-amber-300">
                    {totalEarnedStars}/{maxPossibleStars} ★
                  </strong>
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setInvertScroll((v) => !v)}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cuộn: {invertScroll ? 'Đảo' : 'Tự nhiên'}
            </button>
          </div>
        </div>
      )}

      {/* INTERACTIVE OCEAN EXPLORATION MAP OVERLAY */}
      {phase === 'map' && (
        <OceanExplorationMap
          selectedStageId={selectedStageId}
          progress={progress}
          invertScroll={invertScroll}
          onToggleInvertScroll={() => setInvertScroll((v) => !v)}
          onSelectStage={handleSelectIntroStage}
          onStartStage={handleStartStage}
          onResetProgress={handleResetProgress}
          onBackToMenu={handleBackToIntro}
        />
      )}

      {/* PAUSED OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-[260px] rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl p-5 text-center">
            <h2 className="text-xl font-extrabold text-white mb-4">Tạm Dừng</h2>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Tiếp Tục
              </button>
              <button
                type="button"
                onClick={() => setInvertScroll((v) => !v)}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-cyan-200 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cuộn: {invertScroll ? 'Đảo' : 'Tự nhiên'}
              </button>
              {hud.playMode === 'endless' ? (
                <button
                  type="button"
                  onClick={handleFinishEndless}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  Dừng
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleStartStage(hud.stageId)}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Chơi Lại
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenMap}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/25 text-cyan-200 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Bản Đồ
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleBackToIntro}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENDLESS SUMMARY OVERLAY */}
      {phase === 'endless_summary' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-slate-950/95 border border-amber-400/45 shadow-2xl p-6 text-center">
            <h2 className="text-xl font-extrabold text-amber-300 mb-4">Vô Tận Sinh Tồn</h2>

            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-white tabular-nums">
                  {hud.distanceMeters}m
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-cyan-300 tabular-nums">
                  {hud.pearls}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleStartEndless('reef')}
                className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR OVERLAY */}
      {phase === 'stage_clear' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-slate-950/95 border border-cyan-400/45 shadow-2xl p-6 text-center">
            <div className="text-amber-400 text-2xl tracking-widest mb-1">
              {'★'.repeat(hud.earnedStars)}
              <span className="text-slate-700">{'★'.repeat(3 - hud.earnedStars)}</span>
            </div>
            <h2 className="text-xl font-extrabold text-white mb-4">Ải {hud.stageId}</h2>

            <div className="grid grid-cols-2 gap-2 mb-5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-cyan-300 tabular-nums">
                  {hud.pearls}/{hud.pearlsTotal}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasNextStage ? (
                <button
                  type="button"
                  onClick={() => handleStartStage(hud.stageId + 1)}
                  className="px-6 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Ải {hud.stageId + 1} →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartStage(1)}
                  className="px-6 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Chơi Lại
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenMap}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/25 text-cyan-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Bản Đồ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {phase === 'hull_failed' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#12070c]/95 border border-rose-500/55 shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6 text-center">
            <h2 className="text-2xl font-black uppercase tracking-wider text-rose-400 mb-4">
              GAME OVER
            </h2>

            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-white tabular-nums">
                  {hud.playMode === 'endless' ? `${hud.distanceMeters}m` : `${hud.progressPct}%`}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-cyan-300 tabular-nums">
                  {hud.pearls}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-amber-300 tabular-nums">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  hud.playMode === 'endless'
                    ? handleStartEndless('reef')
                    : handleStartStage(hud.stageId)
                }
                className="px-6 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              {hud.playMode === 'stages' ? (
                <button
                  type="button"
                  onClick={handleOpenMap}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/25 text-cyan-200 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Bản Đồ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBackToIntro}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </GameCoach>
  );
};

export default OceanDiverGame;
