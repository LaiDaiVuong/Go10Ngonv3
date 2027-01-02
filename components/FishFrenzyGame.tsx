import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FISH_SPECIES,
  FISH_STAGES,
  FishFrenzyProgress,
  FishStageSpec,
  FishTier,
  MAX_FISH_TIER,
  PLAYER_TIER_SCALES,
  REEF_BIOME_ORDER,
  REEF_BIOME_THEMES,
  ReefBiomeId,
  TIER_GROWTH_THRESHOLDS,
  getFishStageById,
  loadFishFrenzyProgress,
  saveFishFrenzyProgress,
} from '../utils/fishFrenzyLevels';
import {
  ArticulatedFishRig,
  buildArticulatedFish,
  createCoralReefWorld,
  createFishSharedAssets,
  createReefSandTextures,
  createUnderwaterBackdropTexture,
} from '../utils/fishFrenzy3DModels';
import { fishFrenzyAudio } from '../utils/fishFrenzyAudio';
import FishFrenzyMap from './FishFrenzyMap';
import {
  InGameSpotlightTutorial,
  TutorialCompleteToast,
  isMouseTutorialsSuppressed,
} from './MouseStageTutorial';

type FishTutorialStep = 'none' | 'move_eat' | 'dash_left' | 'dodge_right';

interface FishFrenzyGameProps {
  onExit: () => void;
}

type GamePhase =
  | 'intro'
  | 'map'
  | 'playing'
  | 'paused'
  | 'shattering'
  | 'stage_clear'
  | 'game_over'
  | 'endless_summary';

type PlayMode = 'endless' | 'stages';

interface HudSnapshot {
  playMode: PlayMode;
  stageId: number;
  tier: FishTier;
  growthPct: number;
  eaten: number;
  targetEaten: number;
  targetTier: FishTier;
  combo: number;
  score: number;
  dashReady: boolean;
  dodgeReady: boolean;
}

interface FloatingMark {
  id: number;
  text: string;
  colorClass: string;
  leftPct: number;
  topPct: number;
}

interface EdgeWarning {
  id: number;
  side: 'left' | 'right';
  topPct: number;
}

interface ActiveNpcFish {
  id: number;
  tier: FishTier;
  rig: ArticulatedFishRig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1; // 1 = swimming right (+X), -1 = swimming left (-X)
  baseSpeed: number;
  baseScale: number;
  wavePhase: number;
  waveAmp: number;
  waveFreq: number;
  facingYaw: number;
  mouthOpen: number;
  chompTimer: number;
  gulpTimer: number;
  // Swallow-whole suction animation into Hero's open mouth!
  beingSwallowed: boolean;
  swallowProgress: number;
  swallowStartX: number;
  swallowStartY: number;
  alive: boolean;
}

// Reusable module-scope math objects (zero per-frame GC)
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _waterPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _planeHit = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _mouthWorldPos = new THREE.Vector3();

const FishFrenzyGame: React.FC<FishFrenzyGameProps> = ({ onExit }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const [progress, setProgress] = useState<FishFrenzyProgress>(() => loadFishFrenzyProgress());
  const progressRef = useRef<FishFrenzyProgress>(progress);
  progressRef.current = progress;

  const [selectedStageId, setSelectedStageId] = useState<number>(() =>
    Math.min(FISH_STAGES.length, loadFishFrenzyProgress().highestUnlocked)
  );

  const [phase, setPhase] = useState<GamePhase>('intro');
  const [muted, setMuted] = useState(false);
  const [marks, setMarks] = useState<FloatingMark[]>([]);
  const [warnings, setWarnings] = useState<EdgeWarning[]>([]);
  const [tutorialStep, setTutorialStep] = useState<FishTutorialStep>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    heroX: number;
    heroY: number;
    heroR: number;
    preyX: number;
    preyY: number;
    preyR: number;
    hasPrey: boolean;
    vw: number;
    vh: number;
  } | null>(null);
  const [tutorialToast, setTutorialToast] = useState<string | null>(null);
  const seenTutorialsRef = useRef<Set<number>>(new Set());
  const toastTimeoutRef = useRef<number | null>(null);
  const markIdRef = useRef(0);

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

  const [hud, setHud] = useState<HudSnapshot>({
    playMode: 'endless',
    stageId: 1,
    tier: 1,
    growthPct: 0,
    eaten: 0,
    targetEaten: FISH_STAGES[0].targetEaten,
    targetTier: FISH_STAGES[0].targetTier,
    combo: 0,
    score: 0,
    dashReady: true,
    dodgeReady: true,
  });

  const simRef = useRef({
    phase: 'intro' as GamePhase,
    playMode: 'endless' as PlayMode,
    stageSpec: FISH_STAGES[0] as FishStageSpec,
    biomeIdx: 0,
    tier: 1 as FishTier,
    growth: 0,
    eaten: 0,
    combo: 0,
    comboTimer: 0,
    score: 0,
    heroX: 0,
    heroY: 0,
    heroVx: 0,
    heroVy: 0,
    targetX: 0,
    targetY: 0,
    heroFacingYaw: 0, // 0 = right (+X), PI = left (-X)
    heroScale: PLAYER_TIER_SCALES[1],
    heroMouthOpen: 0,
    heroJawTimer: 0,
    heroGulpTimer: 0,
    dashTimer: 0,
    dashCd: 0,
    dodgeTimer: 0,
    dodgeCd: 0,
    dodgeSpin: 0,
    levelUpFlash: 0,
    spawnTimer: 0.35,
    cameraShake: 0,
    shatterTimer: 0,
    killerPredatorId: -1,
    heroSwallowProgress: 0,
    heroSwallowStartX: 0,
    heroSwallowStartY: 0,
    nextFishId: 1,
    playHalfW: 12.2,
    playHalfH: 6.6,
    lastWarningSync: 0,
    tutorialStep: 'none' as FishTutorialStep,
    tutorialFishId: -1,
  });

  const engineHooksRef = useRef<{
    startRun: (mode: PlayMode, stageId: number, guided?: boolean) => void;
    startGuidedTutorial: () => void;
    applyBiome: (biome: ReefBiomeId) => void;
    clearNpcFish: () => void;
  }>({
    startRun: () => {},
    startGuidedTutorial: () => {},
    applyBiome: () => {},
    clearNpcFish: () => {},
  });

  const pushMark = useCallback(
    (text: string, colorClass: string, leftPct: number, topPct: number) => {
      const id = ++markIdRef.current;
      const clampedX = Math.max(10, Math.min(90, leftPct));
      const clampedY = Math.max(14, Math.min(82, topPct));
      setMarks((prev) => [
        ...prev.slice(-5),
        { id, text, colorClass, leftPct: clampedX, topPct: clampedY },
      ]);
      window.setTimeout(() => {
        setMarks((prev) => prev.filter((m) => m.id !== id));
      }, 680);
    },
    []
  );

  const syncHud = useCallback(() => {
    const s = simRef.current;
    const curThresh = TIER_GROWTH_THRESHOLDS[s.tier];
    const nextTier = (s.tier < MAX_FISH_TIER ? s.tier + 1 : MAX_FISH_TIER) as FishTier;
    const nextThresh = TIER_GROWTH_THRESHOLDS[nextTier];
    const growthPct =
      s.tier >= MAX_FISH_TIER
        ? 100
        : Math.max(
            0,
            Math.min(100, Math.round(((s.growth - curThresh) / Math.max(1, nextThresh - curThresh)) * 100))
          );

    setHud({
      playMode: s.playMode,
      stageId: s.stageSpec.id,
      tier: s.tier,
      growthPct,
      eaten: s.eaten,
      targetEaten: s.stageSpec.targetEaten,
      targetTier: s.stageSpec.targetTier,
      combo: s.combo,
      score: s.score,
      dashReady: s.dashCd <= 0.01,
      dodgeReady: s.dodgeCd <= 0.01,
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      fishFrenzyAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleStartEndless = useCallback(() => {
    const shouldGuide = !seenTutorialsRef.current.has(0) && !isMouseTutorialsSuppressed();
    engineHooksRef.current.startRun('endless', 1, shouldGuide);
  }, []);

  const handleOpenMap = useCallback(() => {
    simRef.current.tutorialStep = 'none';
    simRef.current.tutorialFishId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    simRef.current.phase = 'map';
    engineHooksRef.current.clearNpcFish();
    setWarnings([]);
    setPhase('map');
  }, []);

  const handleSelectStageOnMap = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    const spec = getFishStageById(stageId);
    engineHooksRef.current.applyBiome(spec.biome);
  }, []);

  const handleStartStage = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    const shouldGuide = stageId <= 3 && !seenTutorialsRef.current.has(stageId) && !isMouseTutorialsSuppressed();
    engineHooksRef.current.startRun('stages', stageId, shouldGuide);
  }, []);

  const handleSkipTutorial = useCallback(() => {
    const s = simRef.current;
    seenTutorialsRef.current.add(s.playMode === 'endless' ? 0 : s.stageSpec.id);
    s.tutorialStep = 'none';
    s.tutorialFishId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
  }, []);

  const handleOpenTutorial = useCallback(() => {
    if (simRef.current.phase === 'playing') {
      engineHooksRef.current.startGuidedTutorial();
    }
  }, []);

  const handleBackToIntro = useCallback(() => {
    simRef.current.tutorialStep = 'none';
    simRef.current.tutorialFishId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    simRef.current.phase = 'intro';
    engineHooksRef.current.clearNpcFish();
    engineHooksRef.current.applyBiome('sunlit_reef');
    setWarnings([]);
    setPhase('intro');
  }, []);

  const handleResetProgress = useCallback(() => {
    seenTutorialsRef.current.clear();
    const cur = progressRef.current;
    const updated: FishFrenzyProgress = {
      ...cur,
      highestUnlocked: 1,
      completedStages: [],
      bestScores: {},
    };
    progressRef.current = updated;
    setProgress(updated);
    saveFishFrenzyProgress(updated);
    setSelectedStageId(1);
    const firstSpec = getFishStageById(1);
    engineHooksRef.current.applyBiome(firstSpec.biome);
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

  const handleFinishEndless = useCallback(() => {
    const s = simRef.current;
    if (s.playMode !== 'endless') return;
    s.tutorialStep = 'none';
    s.tutorialFishId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    s.phase = 'endless_summary';
    engineHooksRef.current.clearNpcFish();
    setWarnings([]);
    const cur = progressRef.current;
    const updated: FishFrenzyProgress = {
      ...cur,
      bestEndlessScore: Math.max(cur.bestEndlessScore, s.score),
      bestEndlessEaten: Math.max(cur.bestEndlessEaten, s.eaten),
      bestEndlessTier: Math.max(cur.bestEndlessTier, s.tier),
    };
    setProgress(updated);
    saveFishFrenzyProgress(updated);
    syncHud();
    setPhase('endless_summary');
  }, [syncHud]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (simRef.current.phase === 'playing' || simRef.current.phase === 'paused') {
          e.preventDefault();
          handleTogglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePause]);

  // Main Three.js WebGL Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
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
    renderer.toneMappingExposure = 0.86; // Vibrant yet calm low-glare underwater exposure
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 240);
    renderer.setSize(initW, initH);

    const domEl = renderer.domElement;
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    domEl.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(
      REEF_BIOME_THEMES.sunlit_reef.fogHex,
      REEF_BIOME_THEMES.sunlit_reef.fogDensity
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.03);
    scene.environment = envRT.texture;
    (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.34;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.2, 160);
    camera.position.set(0, 0.4, 19.5);
    camera.lookAt(0, 0, 0);

    const updatePlayBounds = (camZ: number) => {
      const vHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camZ;
      const hHalf = vHalf * camera.aspect;
      simRef.current.playHalfH = Math.max(4.6, vHalf - 1.15);
      simRef.current.playHalfW = Math.max(7.2, hHalf - 1.25);
    };
    updatePlayBounds(19.5);

    // Balanced 3-Point Underwater Lighting Rig (warm surface sun + turquoise hemi + ocean rim)
    const hemiLight = new THREE.HemisphereLight(
      REEF_BIOME_THEMES.sunlit_reef.hemiSkyHex,
      REEF_BIOME_THEMES.sunlit_reef.hemiGroundHex,
      0.82
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(REEF_BIOME_THEMES.sunlit_reef.sunLightHex, 1.32);
    sunLight.position.set(8, 22, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 64;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(REEF_BIOME_THEMES.sunlit_reef.rimLightHex, 0.58);
    rimLight.position.set(-12, 8, -16);
    scene.add(rimLight);

    // Procedural Textures & Coral Reef World
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sandTex = createReefSandTextures(maxAniso);
    const backdropTextures: Record<ReefBiomeId, THREE.CanvasTexture> = {
      sunlit_reef: createUnderwaterBackdropTexture(REEF_BIOME_THEMES.sunlit_reef),
      emerald_lagoon: createUnderwaterBackdropTexture(REEF_BIOME_THEMES.emerald_lagoon),
      coral_canyon: createUnderwaterBackdropTexture(REEF_BIOME_THEMES.coral_canyon),
      abyssal_glow: createUnderwaterBackdropTexture(REEF_BIOME_THEMES.abyssal_glow),
    };
    scene.background = backdropTextures.sunlit_reef;

    const reefWorld = createCoralReefWorld(sandTex, maxAniso);
    reefWorld.applyTheme(REEF_BIOME_THEMES.sunlit_reef);
    scene.add(reefWorld.root);

    const fishAssets = createFishSharedAssets(maxAniso);

    // Player Hero Articulated 3D Fish
    const heroFish = buildArticulatedFish(fishAssets, { isHero: true, tier: 2 });
    heroFish.root.scale.setScalar(PLAYER_TIER_SCALES[1]);
    scene.add(heroFish.root);

    const npcFishList: ActiveNpcFish[] = [];

    // 3D Bubble Burst, Water Ring & Epic Dual-Jaw Chomp-Arc VFX Pools
    const burstBubbleGeo = new THREE.SphereGeometry(0.14, 10, 8);
    const scaleSparkGeo = new THREE.OctahedronGeometry(0.15, 0);
    const waterRingGeo = new THREE.RingGeometry(0.42, 0.64, 28);
    const chompArcGeo = new THREE.RingGeometry(0.55, 0.92, 18, 1, 0.22, Math.PI - 0.44);

    interface Particle {
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      vx: number;
      vy: number;
      vz: number;
      age: number;
      maxAge: number;
      baseScale: number;
      buoyancy: number;
    }
    interface WaterRing {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      maxAge: number;
      startScale: number;
      endScale: number;
    }
    interface ChompArc {
      group: THREE.Group;
      topMesh: THREE.Mesh;
      botMesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      maxAge: number;
      baseScale: number;
    }

    const particles: Particle[] = [];
    const rings: WaterRing[] = [];
    const chompArcs: ChompArc[] = [];

    const spawnBurst = (
      x: number,
      y: number,
      colorHex: number,
      count: number,
      speedMult = 1.0,
      isBubbles = false
    ) => {
      for (let i = 0; i < count; i++) {
        const bubble = isBubbles || i % 2 === 0;
        const mat = new THREE.MeshStandardMaterial({
          color: bubble ? 0xdcf8ff : colorHex,
          emissive: bubble ? 0x0ea5e9 : colorHex,
          emissiveIntensity: bubble ? 0.18 : 0.28,
          roughness: bubble ? 0.12 : 0.26,
          metalness: bubble ? 0.1 : 0.35,
          transparent: true,
          opacity: bubble ? 0.74 : 0.95,
        });
        const mesh = new THREE.Mesh(bubble ? burstBubbleGeo : scaleSparkGeo, mat);
        mesh.position.set(x, y, (Math.random() - 0.5) * 0.6);
        const angle = Math.random() * Math.PI * 2;
        const spd = (2.4 + Math.random() * 4.5) * speedMult;
        const baseScale = 0.55 + Math.random() * 0.85;
        mesh.scale.setScalar(baseScale);
        scene.add(mesh);
        particles.push({
          mesh,
          mat,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          vz: (Math.random() - 0.5) * 2.5,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.35,
          baseScale,
          buoyancy: bubble ? 3.8 : -1.2,
        });
      }
    };

    const spawnWaterRing = (
      x: number,
      y: number,
      colorHex: number,
      endScale = 2.6,
      startScale = 0.3,
      maxAge = 0.42
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waterRingGeo, mat);
      mesh.position.set(x, y, 0.25);
      mesh.scale.setScalar(startScale);
      scene.add(mesh);
      rings.push({
        mesh,
        mat,
        age: 0,
        maxAge,
        startScale,
        endScale,
      });
    };

    /** Dramatic 3D dual-jaw snap-bite crescent flash right at the mouth! */
    const spawnChompFlash = (x: number, y: number, colorHex: number, scale = 1.0) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const group = new THREE.Group();
      group.position.set(x, y, 0.45);
      const topMesh = new THREE.Mesh(chompArcGeo, mat);
      const botMesh = new THREE.Mesh(chompArcGeo, mat);
      botMesh.rotation.z = Math.PI;
      topMesh.position.y = 0.52 * scale;
      botMesh.position.y = -0.52 * scale;
      group.add(topMesh, botMesh);
      group.scale.setScalar(scale);
      scene.add(group);
      chompArcs.push({
        group,
        topMesh,
        botMesh,
        mat,
        age: 0,
        maxAge: 0.21,
        baseScale: scale,
      });
    };

    const worldToScreenPct = (x: number, y: number): { leftPct: number; topPct: number } => {
      _projVec.set(x, y, 0).project(camera);
      return {
        leftPct: ((_projVec.x + 1) * 0.5) * 100,
        topPct: ((1 - _projVec.y) * 0.5) * 100,
      };
    };

    const applyBiome = (biomeId: ReefBiomeId) => {
      const theme = REEF_BIOME_THEMES[biomeId];
      scene.background = backdropTextures[biomeId];
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(theme.fogHex);
        scene.fog.density = theme.fogDensity;
      }
      sunLight.color.setHex(theme.sunLightHex);
      hemiLight.color.setHex(theme.hemiSkyHex);
      hemiLight.groundColor.setHex(theme.hemiGroundHex);
      rimLight.color.setHex(theme.rimLightHex);
      reefWorld.applyTheme(theme);
    };

    const removeNpcAt = (idx: number) => {
      const f = npcFishList[idx];
      f.alive = false;
      scene.remove(f.rig.root);
      f.rig.dispose();
      npcFishList.splice(idx, 1);
    };

    const clearNpcFish = () => {
      while (npcFishList.length > 0) {
        removeNpcAt(npcFishList.length - 1);
      }
    };

    const pickSpawnTier = (): FishTier => {
      const s = simRef.current;
      const pTier = s.tier;
      const predBias =
        s.playMode === 'endless'
          ? Math.min(0.42, 0.18 + (pTier - 1) * 0.028)
          : s.stageSpec.predatorBias;

      // Guarantee edible prey stays plentiful if screen currently lacks food
      let edibleCount = 0;
      for (let i = 0; i < npcFishList.length; i++) {
        if (npcFishList[i].tier <= pTier) edibleCount += 1;
      }
      const forceEdible = edibleCount < 5;

      if (!forceEdible && pTier < MAX_FISH_TIER && Math.random() < predBias) {
        // Spawn predator 1 tier (or rarely 2 tiers) larger than player
        const maxPred = Math.min(MAX_FISH_TIER, pTier + 2) as FishTier;
        const nextPred = Math.min(MAX_FISH_TIER, pTier + 1) as FishTier;
        return Math.random() < 0.76 ? nextPred : maxPred;
      }

      // Edible fish: rich variety of current tier & 1-3 tiers below!
      if (pTier === 1) return 1;
      const roll = Math.random();
      if (roll < 0.5) return pTier;
      if (roll < 0.8) return (pTier - 1) as FishTier;
      if (roll < 0.94) return Math.max(1, pTier - 2) as FishTier;
      return Math.max(1, pTier - 3) as FishTier;
    };

    const spawnFishGroup = (forcedTier?: FishTier) => {
      const s = simRef.current;
      const tier = forcedTier ?? pickSpawnTier();
      const spec = FISH_SPECIES[tier];
      const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      const isPredator = tier > s.tier;
      const spawnMargin = isPredator ? 4.4 : 2.6;
      const baseX = dir === 1 ? -(s.playHalfW + spawnMargin) : s.playHalfW + spawnMargin;

      // Avoid spawning predator directly on hero's Y row right beside hero
      let baseY = (Math.random() * 2 - 1) * (s.playHalfH - 0.85);
      if (isPredator && Math.abs(baseY - s.heroY) < 2.2) {
        baseY = THREE.MathUtils.clamp(
          baseY + (baseY >= s.heroY ? 2.6 : -2.6),
          -(s.playHalfH - 0.9),
          s.playHalfH - 0.9
        );
      }

      const speedScale =
        s.playMode === 'endless'
          ? Math.min(1.24, 0.9 + s.eaten * 0.0028)
          : s.stageSpec.speedScale;

      // Tiny Neon Tetras often swim in cheerful schools of 2-3!
      const count = tier === 1 && Math.random() < 0.55 ? 2 + (Math.random() < 0.45 ? 1 : 0) : 1;

      for (let k = 0; k < count; k++) {
        const rig = buildArticulatedFish(fishAssets, { isHero: false, tier });
        rig.root.scale.setScalar(spec.bodyScale);
        const fx = baseX - dir * k * 1.15;
        const fy = THREE.MathUtils.clamp(
          baseY + (k === 0 ? 0 : (k % 2 === 0 ? 0.65 : -0.65)),
          -(s.playHalfH - 0.6),
          s.playHalfH - 0.6
        );
        const facingYaw = dir === 1 ? 0 : Math.PI;
        rig.root.position.set(fx, fy, 0);
        rig.modelGroup.rotation.y = facingYaw;
        scene.add(rig.root);

        const spd = spec.baseSpeed * speedScale * (0.86 + Math.random() * 0.28);
        npcFishList.push({
          id: s.nextFishId++,
          tier,
          rig,
          x: fx,
          y: fy,
          vx: dir * spd,
          vy: 0,
          dir,
          baseSpeed: spd,
          baseScale: spec.bodyScale,
          wavePhase: Math.random() * Math.PI * 2,
          waveAmp: 0.4 + Math.random() * 0.7,
          waveFreq: 1.2 + Math.random() * 0.9,
          facingYaw,
          mouthOpen: 0,
          chompTimer: 0,
          gulpTimer: 0,
          beingSwallowed: false,
          swallowProgress: 0,
          swallowStartX: fx,
          swallowStartY: fy,
          alive: true,
        });
      }
    };

    const spawnTutorialPrey = () => {
      const s = simRef.current;
      const spec = FISH_SPECIES[1];
      const rig = buildArticulatedFish(fishAssets, { isHero: false, tier: 1 });
      rig.root.scale.setScalar(spec.bodyScale * 1.15);
      const fx =
        s.heroX >= 0
          ? Math.max(-(s.playHalfW - 3.2), s.heroX - 4.4)
          : Math.min(s.playHalfW - 3.2, s.heroX + 4.4);
      const fy = THREE.MathUtils.clamp(s.heroY + 0.45, -2.4, 2.4);
      const dir: 1 | -1 = fx >= s.heroX ? -1 : 1;
      const facingYaw = dir === 1 ? 0 : Math.PI;
      rig.root.position.set(fx, fy, 0);
      rig.modelGroup.rotation.y = facingYaw;
      scene.add(rig.root);

      const id = s.nextFishId++;
      npcFishList.push({
        id,
        tier: 1,
        rig,
        x: fx,
        y: fy,
        vx: 0,
        vy: 0,
        dir,
        baseSpeed: 0,
        baseScale: spec.bodyScale * 1.15,
        wavePhase: 0,
        waveAmp: 0.28,
        waveFreq: 1.8,
        facingYaw,
        mouthOpen: 0,
        chompTimer: 0,
        gulpTimer: 0,
        beingSwallowed: false,
        swallowProgress: 0,
        swallowStartX: fx,
        swallowStartY: fy,
        alive: true,
      });
      s.tutorialFishId = id;
    };

    // Populate ambient reef fish for lively intro backdrop (showcasing diverse species!)
    const seedBackdropFish = () => {
      clearNpcFish();
      const s = simRef.current;
      const showcaseTiers: FishTier[] = [1, 2, 3, 4, 5, 6, 2, 3];
      for (let i = 0; i < showcaseTiers.length; i++) {
        spawnFishGroup(showcaseTiers[i]);
        const last = npcFishList[npcFishList.length - 1];
        if (last) {
          last.x = (Math.random() * 2 - 1) * (s.playHalfW - 1.5);
          last.rig.root.position.x = last.x;
        }
      }
    };
    seedBackdropFish();

    const triggerStageClear = () => {
      const s = simRef.current;
      s.phase = 'stage_clear';
      setWarnings([]);
      fishFrenzyAudio.playVictory();
      spawnWaterRing(s.heroX, s.heroY, 0xfacc15, 4.8);
      spawnBurst(s.heroX, s.heroY, 0xfacc15, 22, 1.35);

      const cur = progressRef.current;
      const completed = cur.completedStages.includes(s.stageSpec.id)
        ? cur.completedStages
        : [...cur.completedStages, s.stageSpec.id];
      const nextUnlock = Math.min(
        FISH_STAGES.length,
        Math.max(cur.highestUnlocked, s.stageSpec.id + 1)
      );
      const updated: FishFrenzyProgress = {
        ...cur,
        highestUnlocked: nextUnlock,
        completedStages: completed,
        bestScores: {
          ...cur.bestScores,
          [s.stageSpec.id]: Math.max(cur.bestScores[s.stageSpec.id] ?? 0, s.score),
        },
      };
      setProgress(updated);
      saveFishFrenzyProgress(updated);
      syncHud();
      setPhase('stage_clear');
    };

    const triggerPredatorGameOver = (predator: ActiveNpcFish) => {
      const s = simRef.current;
      s.phase = 'shattering';
      s.shatterTimer = 1.08;
      s.cameraShake = 1.0;
      s.killerPredatorId = predator.id;
      s.heroSwallowProgress = 0;
      s.heroSwallowStartX = s.heroX;
      s.heroSwallowStartY = s.heroY;
      predator.chompTimer = 0.48;
      predator.mouthOpen = 1.3;
      setWarnings([]);

      fishFrenzyAudio.playPredatorBite();
      spawnBurst(s.heroX, s.heroY, 0xf43f5e, 18, 1.25);
      spawnBurst(s.heroX, s.heroY, 0x38bdf8, 14, 1.1, true);
      spawnWaterRing(s.heroX, s.heroY, 0xf43f5e, 4.2);

      if (s.playMode === 'endless') {
        const cur = progressRef.current;
        const updated: FishFrenzyProgress = {
          ...cur,
          bestEndlessScore: Math.max(cur.bestEndlessScore, s.score),
          bestEndlessEaten: Math.max(cur.bestEndlessEaten, s.eaten),
          bestEndlessTier: Math.max(cur.bestEndlessTier, s.tier),
        };
        setProgress(updated);
        saveFishFrenzyProgress(updated);
      }
      syncHud();
      setPhase('shattering');
    };

    const startRun = (mode: PlayMode, stageId: number, guided = false) => {
      const s = simRef.current;
      clearNpcFish();
      setWarnings([]);
      s.playMode = mode;
      s.stageSpec = getFishStageById(stageId);
      s.biomeIdx = 0;
      s.tier = 1;
      s.growth = 0;
      s.eaten = 0;
      s.combo = 0;
      s.comboTimer = 0;
      s.score = 0;
      s.heroX = 0;
      s.heroY = 0;
      s.heroVx = 0;
      s.heroVy = 0;
      s.targetX = 0;
      s.targetY = 0;
      s.heroFacingYaw = 0;
      s.heroScale = PLAYER_TIER_SCALES[1];
      s.heroMouthOpen = 0;
      s.heroJawTimer = 0;
      s.heroGulpTimer = 0;
      s.dashTimer = 0;
      s.dashCd = 0;
      s.dodgeTimer = 0;
      s.dodgeCd = 0;
      s.dodgeSpin = 0;
      s.levelUpFlash = 0;
      s.spawnTimer = 0.25;
      s.cameraShake = 0;
      s.shatterTimer = 0;
      s.killerPredatorId = -1;
      s.heroSwallowProgress = 0;
      s.tutorialStep = 'none';
      s.tutorialFishId = -1;
      s.phase = 'playing';

      heroFish.root.visible = true;
      heroFish.root.position.set(0, 0, 0);
      heroFish.root.scale.setScalar(PLAYER_TIER_SCALES[1]);
      heroFish.bodyMesh.scale.copy(heroFish.baseBodyScale);
      heroFish.setMouthOpen(0);
      if (heroFish.crownGroup) heroFish.crownGroup.visible = false;
      if (heroFish.royalGem) heroFish.royalGem.visible = false;

      applyBiome(mode === 'endless' ? 'sunlit_reef' : s.stageSpec.biome);

      // Seed starter edible fish around the reef edges (never right on top of hero)
      for (let i = 0; i < 6; i++) {
        spawnFishGroup(1);
        const f = npcFishList[npcFishList.length - 1];
        if (f) {
          f.x = (i % 2 === 0 ? -1 : 1) * (4.5 + Math.random() * (s.playHalfW - 4.8));
          f.rig.root.position.x = f.x;
        }
      }

      if (guided) {
        spawnTutorialPrey();
        s.tutorialStep = 'move_eat';
        setTutorialStep('move_eat');
        setTutorialSpot(null);
      } else {
        setTutorialStep('none');
        setTutorialSpot(null);
      }

      syncHud();
      setPhase('playing');
    };

    const startGuidedTutorial = () => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;
      s.dashCd = 0;
      s.dodgeCd = 0;
      spawnTutorialPrey();
      s.tutorialStep = 'move_eat';
      setTutorialStep('move_eat');
      setTutorialSpot(null);
    };

    engineHooksRef.current = {
      startRun,
      startGuidedTutorial,
      applyBiome,
      clearNpcFish,
    };

    const updateTargetFromClient = (clientX: number, clientY: number) => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      if (_raycaster.ray.intersectPlane(_waterPlane, _planeHit)) {
        const s = simRef.current;
        s.targetX = THREE.MathUtils.clamp(_planeHit.x, -s.playHalfW, s.playHalfW);
        s.targetY = THREE.MathUtils.clamp(_planeHit.y, -s.playHalfH, s.playHalfH);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (simRef.current.phase !== 'playing') return;
      updateTargetFromClient(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;
      updateTargetFromClient(e.clientX, e.clientY);

      if (e.button === 0) {
        // Left-Click: Dash Bite forward toward cursor
        e.preventDefault();
        if (s.dashCd <= 0) {
          s.dashTimer = 0.24;
          s.dashCd = 0.55;
          s.heroJawTimer = 0.34;
          s.heroMouthOpen = Math.max(s.heroMouthOpen, 0.95);
          const dx = s.targetX - s.heroX;
          const dy = s.targetY - s.heroY;
          const len = Math.hypot(dx, dy);
          const dirX = len > 0.15 ? dx / len : Math.cos(s.heroFacingYaw);
          const dirY = len > 0.15 ? dy / len : 0;
          s.heroVx = dirX * 19.5;
          s.heroVy = dirY * 19.5;
          fishFrenzyAudio.playDash();
          spawnBurst(s.heroX - dirX * 0.6, s.heroY - dirY * 0.4, 0x7dd3fc, 8, 0.8, true);
          if (s.tutorialStep === 'dash_left') {
            s.dodgeCd = 0;
            s.tutorialStep = 'dodge_right';
            setTutorialStep('dodge_right');
          }
          syncHud();
        }
      } else if (e.button === 2) {
        // Right-Click: Evasive Spin Dodge burst away from nearest threat (or toward cursor)
        e.preventDefault();
        if (s.dodgeCd <= 0) {
          s.dodgeTimer = 0.32;
          s.dodgeCd = 1.8;
          s.dodgeSpin = Math.PI * 2;

          let awayX = s.targetX - s.heroX;
          let awayY = s.targetY - s.heroY;
          // If a predator is nearby, bias dodge smoothly away from it!
          let nearestPred: ActiveNpcFish | null = null;
          let bestDistSq = 36;
          for (let i = 0; i < npcFishList.length; i++) {
            const f = npcFishList[i];
            if (!f.alive || f.tier <= s.tier) continue;
            const dSq = (f.x - s.heroX) ** 2 + (f.y - s.heroY) ** 2;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              nearestPred = f;
            }
          }
          if (nearestPred) {
            awayX = s.heroX - nearestPred.x;
            awayY = s.heroY - nearestPred.y;
          }
          const len = Math.hypot(awayX, awayY) || 1;
          s.heroVx = (awayX / len) * 20;
          s.heroVy = (awayY / len) * 20;
          fishFrenzyAudio.playDodge();
          spawnWaterRing(s.heroX, s.heroY, 0x38bdf8, 2.3);
          spawnBurst(s.heroX, s.heroY, 0xbae6fd, 10, 0.95, true);
          if (s.tutorialStep === 'dodge_right') {
            seenTutorialsRef.current.add(s.playMode === 'endless' ? 0 : s.stageSpec.id);
            s.tutorialStep = 'none';
            s.tutorialFishId = -1;
            setTutorialStep('none');
            setTutorialSpot(null);
            showTutorialToast('Tuyệt vời! Ăn cá nhỏ và tránh cá lớn nhé!');
          }
          syncHud();
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('contextmenu', onContextMenu);

    let lastW = Math.max(container.clientWidth, 320);
    let lastH = Math.max(container.clientHeight, 240);

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updatePlayBounds(camera.position.z);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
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

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const s = simRef.current;

      // Living underwater environment always animates smoothly
      reefWorld.update(elapsed, dt);

      // Dynamic camera zoom smoothly opens up as hero evolves Lv.1 -> Lv.10!
      const desiredCamZ =
        s.phase === 'playing' || s.phase === 'shattering' ? 19.0 + (s.tier - 1) * 1.15 : 19.5;
      const nextCamZ = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 3.2, dt);
      updatePlayBounds(nextCamZ);

      if (s.phase === 'intro' || s.phase === 'map') {
        // Gentle scenic idle swim & gill breathing for hero & backdrop reef fish
        const ix = Math.sin(elapsed * 0.65) * 4.5;
        const iy = Math.cos(elapsed * 0.95) * 1.8;
        const dx = Math.cos(elapsed * 0.65) * 4.5 * 0.65;
        heroFish.root.visible = true;
        heroFish.root.position.set(ix, iy, 0);
        s.heroFacingYaw = THREE.MathUtils.damp(s.heroFacingYaw, dx >= 0 ? 0 : Math.PI, 8, dt);
        heroFish.modelGroup.rotation.set(0, s.heroFacingYaw, Math.sin(elapsed * 0.95) * 0.14);
        heroFish.tailGroup.rotation.y = Math.sin(elapsed * 9) * 0.34;
        heroFish.leftFin.rotation.z = -0.15 + Math.sin(elapsed * 6) * 0.25;
        heroFish.rightFin.rotation.z = -0.15 - Math.sin(elapsed * 6) * 0.25;
        heroFish.setMouthOpen(0.06 + Math.max(0, Math.sin(elapsed * 2.4)) * 0.08);

        for (let i = 0; i < npcFishList.length; i++) {
          const f = npcFishList[i];
          f.x += f.vx * dt * 0.65;
          if (f.dir === 1 && f.x > s.playHalfW + 4) f.x = -(s.playHalfW + 4);
          if (f.dir === -1 && f.x < -(s.playHalfW + 4)) f.x = s.playHalfW + 4;
          const fy = f.y + Math.sin(elapsed * f.waveFreq + f.wavePhase) * f.waveAmp;
          f.rig.root.position.set(f.x, fy, -1.8);
          f.rig.tailGroup.rotation.y = Math.sin(elapsed * 8.5 + f.wavePhase) * 0.34;
        }
      } else if (s.phase === 'playing') {
        const prevDashReady = s.dashCd <= 0.01;
        const prevDodgeReady = s.dodgeCd <= 0.01;
        s.dashTimer = Math.max(0, s.dashTimer - dt);
        s.dashCd = Math.max(0, s.dashCd - dt);
        s.dodgeTimer = Math.max(0, s.dodgeTimer - dt);
        s.dodgeCd = Math.max(0, s.dodgeCd - dt);
        s.heroJawTimer = Math.max(0, s.heroJawTimer - dt);
        s.heroGulpTimer = Math.max(0, s.heroGulpTimer - dt);
        s.levelUpFlash = Math.max(0, s.levelUpFlash - dt * 2.5);

        if ((prevDashReady !== (s.dashCd <= 0.01)) || (prevDodgeReady !== (s.dodgeCd <= 0.01))) {
          syncHud();
        }

        if (s.comboTimer > 0) {
          s.comboTimer = Math.max(0, s.comboTimer - dt);
          if (s.comboTimer === 0 && s.combo > 0) {
            s.combo = 0;
            syncHud();
          }
        }

        // 1. Hero Fish Smooth Fluid Mouse Tracking + Dash / Dodge Momentum
        const dx = s.targetX - s.heroX;
        const dy = s.targetY - s.heroY;
        const dist = Math.hypot(dx, dy);
        const maxCruise = 11.2 + (s.tier - 1) * 0.45;
        const desiredSpeed = Math.min(maxCruise, dist * 5.2);
        const desVx = dist > 0.06 ? (dx / dist) * desiredSpeed : 0;
        const desVy = dist > 0.06 ? (dy / dist) * desiredSpeed : 0;

        const dampLambda = s.dashTimer > 0 || s.dodgeTimer > 0 ? 3.8 : 9.5;
        s.heroVx = THREE.MathUtils.damp(s.heroVx, desVx, dampLambda, dt);
        s.heroVy = THREE.MathUtils.damp(s.heroVy, desVy, dampLambda, dt);

        s.heroX = THREE.MathUtils.clamp(s.heroX + s.heroVx * dt, -s.playHalfW, s.playHalfW);
        s.heroY = THREE.MathUtils.clamp(s.heroY + s.heroVy * dt, -s.playHalfH, s.playHalfH);

        // Smooth scale evolution + brief joyful pop pulse on level up
        const targetHeroScale = PLAYER_TIER_SCALES[s.tier];
        s.heroScale = THREE.MathUtils.damp(s.heroScale, targetHeroScale, 7, dt);
        const pulse = 1 + Math.sin(s.levelUpFlash * Math.PI) * 0.18;
        heroFish.root.scale.setScalar(s.heroScale * pulse);
        heroFish.root.position.set(s.heroX, s.heroY, 0);

        if (Math.abs(s.heroVx) > 0.35) {
          const desiredYaw = s.heroVx >= 0 ? 0 : Math.PI;
          s.heroFacingYaw = THREE.MathUtils.damp(s.heroFacingYaw, desiredYaw, 14, dt);
        }
        const swimSpeed = Math.hypot(s.heroVx, s.heroVy);
        const facingSign = Math.cos(s.heroFacingYaw) >= 0 ? 1 : -1;
        const pitchTilt = THREE.MathUtils.clamp((s.heroVy / 14) * 0.42 * facingSign, -0.45, 0.45);

        s.dodgeSpin = THREE.MathUtils.damp(s.dodgeSpin, 0, 11, dt);
        heroFish.modelGroup.rotation.set(s.dodgeSpin, s.heroFacingYaw, pitchTilt);

        // Dynamic tail whip, pectoral flutter, dorsal wave & breathing gill flare
        const whipFreq = 8 + swimSpeed * 1.15;
        const whipAmp = 0.24 + Math.min(0.32, swimSpeed * 0.022);
        heroFish.tailGroup.rotation.y = Math.sin(elapsed * whipFreq) * whipAmp;
        heroFish.dorsalFin.rotation.y = Math.sin(elapsed * whipFreq - 0.8) * 0.1;
        heroFish.leftFin.rotation.z = -0.15 + Math.sin(elapsed * (whipFreq * 0.65)) * 0.28;
        heroFish.rightFin.rotation.z = -0.15 - Math.sin(elapsed * (whipFreq * 0.65)) * 0.28;

        // Juicy Belly Gulp Squash-and-Stretch + Gill Flare right after swallowing prey whole!
        const gulpPhase = s.heroGulpTimer > 0 ? Math.sin((s.heroGulpTimer / 0.34) * Math.PI) : 0;
        const breath = Math.sin(elapsed * 3.8) * 0.04;
        heroFish.bodyMesh.scale.set(
          heroFish.baseBodyScale.x * (1 - gulpPhase * 0.11),
          heroFish.baseBodyScale.y * (1 + gulpPhase * 0.31),
          heroFish.baseBodyScale.z * (1 + gulpPhase * 0.36)
        );
        heroFish.leftGill.rotation.y = Math.PI * 0.5 - (0.04 + breath + gulpPhase * 0.34);
        heroFish.rightGill.rotation.y = -Math.PI * 0.5 + (0.04 + breath + gulpPhase * 0.34);

        // Update hero world matrix so mouthPoint world position is exact for swallowing prey!
        heroFish.root.updateMatrixWorld(true);
        heroFish.mouthPoint.getWorldPosition(_mouthWorldPos);

        // Check proximity to edible fish in front of Hero for anticipatory wide-open mouth!
        let desiredMouthOpen = 0.04 + Math.max(0, Math.sin(elapsed * 3.2)) * 0.05;
        let activelySwallowing = false;
        const senseDist = 3.6 * s.heroScale + 1.2;

        for (let i = 0; i < npcFishList.length; i++) {
          const f = npcFishList[i];
          if (f.beingSwallowed) {
            activelySwallowing = true;
            if (f.swallowProgress < 0.72) {
              desiredMouthOpen = Math.max(desiredMouthOpen, 1.28);
            }
            continue;
          }
          if (!f.alive || f.tier > s.tier) continue;
          const relX = f.x - s.heroX;
          const relY = f.y - s.heroY;
          const d = Math.hypot(relX, relY);
          // Open mouth wide in anticipation as an edible fish gets right in front of the snout!
          if (d < senseDist && relX * facingSign > -0.35 * s.heroScale) {
            const closeness = 1 - d / senseDist;
            desiredMouthOpen = Math.max(desiredMouthOpen, 0.38 + closeness * 0.85);
          }
        }
        if (s.heroJawTimer > 0 && !activelySwallowing) {
          const chompCurve = Math.sin((s.heroJawTimer / 0.34) * Math.PI);
          desiredMouthOpen = Math.max(desiredMouthOpen, chompCurve * 1.15);
        }
        const jawSpeed = desiredMouthOpen > s.heroMouthOpen ? 24 : 18;
        s.heroMouthOpen = THREE.MathUtils.damp(s.heroMouthOpen, desiredMouthOpen, jawSpeed, dt);
        heroFish.setMouthOpen(s.heroMouthOpen);

        // 2. Spawn Ocean Ecosystem Fish (pause predator spawning while live tutorial is active)
        const maxFish =
          s.playMode === 'endless'
            ? Math.min(20, 13 + s.tier)
            : s.stageSpec.maxFishOnScreen;
        const spawnInterval =
          s.playMode === 'endless'
            ? Math.max(0.62, 0.92 - (s.tier - 1) * 0.05)
            : s.stageSpec.spawnInterval;

        if (s.tutorialStep === 'none' && npcFishList.length < maxFish) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            spawnFishGroup();
            s.spawnTimer = spawnInterval * (0.75 + Math.random() * 0.5);
          }
        }

        // 3. Advance NPC Fish, Swallow-Whole Suction Animation, AI & 1-Life Collision
        const heroRadius = 0.65 * s.heroScale;
        const nextWarnings: EdgeWarning[] = [];

        for (let i = npcFishList.length - 1; i >= 0; i--) {
          const f = npcFishList[i];
          const spec = FISH_SPECIES[f.tier];

          // Animate caught prey being sucked straight into Hero's wide-open mouth!
          if (f.beingSwallowed) {
            f.swallowProgress += dt / 0.21;
            const p = Math.min(1, f.swallowProgress);
            const easeIn = p * p * (2.2 - 1.2 * p);

            // Pull straight toward exact world-space throat inside Hero's open jaws!
            const sx = THREE.MathUtils.lerp(f.swallowStartX, _mouthWorldPos.x, easeIn);
            const sy = THREE.MathUtils.lerp(f.swallowStartY, _mouthWorldPos.y, easeIn);
            const sz = THREE.MathUtils.lerp(0, _mouthWorldPos.z, easeIn);
            f.rig.root.position.set(sx, sy, sz);

            // Shrink smoothly into throat as jaws snap shut!
            const shrink = Math.max(0.05, 1 - Math.pow(p, 1.55) * 0.95);
            f.rig.root.scale.setScalar(f.baseScale * shrink);

            // Frantic tail wriggle & angle head-first toward Hero's throat
            const toMouthAngle = Math.atan2(_mouthWorldPos.y - sy, _mouthWorldPos.x - sx);
            f.rig.modelGroup.rotation.set(p * 1.8, 0, toMouthAngle);
            f.rig.tailGroup.rotation.y = Math.sin(elapsed * 46) * 0.62;
            if (f.rig.dangerRingMat) f.rig.dangerRingMat.opacity = 0;

            if (p >= 1) {
              // EPIC JAW SNAP SHUT + BIG GULP BELLY SWELL + GILL BUBBLE BURST + SHOCKWAVE!
              const tierBoost = 1 + (f.tier - 1) * 0.14;
              s.heroGulpTimer = 0.34;
              s.heroMouthOpen = 0.04;
              s.cameraShake = Math.max(s.cameraShake, Math.min(0.28, 0.06 + f.tier * 0.022));
              spawnChompFlash(
                _mouthWorldPos.x,
                _mouthWorldPos.y,
                s.combo >= 4 ? 0xfacc15 : 0x7dd3fc,
                0.78 * s.heroScale
              );
              spawnWaterRing(
                _mouthWorldPos.x,
                _mouthWorldPos.y,
                s.combo >= 4 ? 0xfde047 : 0x38bdf8,
                (1.9 + f.tier * 0.25) * Math.min(1.6, s.heroScale * 0.85),
                0.22,
                0.38
              );
              spawnBurst(_mouthWorldPos.x, _mouthWorldPos.y, spec.primaryHex, Math.round(9 * tierBoost), 0.92);
              spawnBurst(_mouthWorldPos.x, _mouthWorldPos.y, 0xbae6fd, Math.round(8 * tierBoost), 0.86, true);
              removeNpcAt(i);
            }
            continue;
          }

          const isPredator = f.tier > s.tier;
          const dxToHero = s.heroX - f.x;
          const dyToHero = s.heroY - f.y;
          const distToHero = Math.hypot(dxToHero, dyToHero) || 0.001;

          // Subtle organic AI: tiny fish flinch slightly when hero dashes close; predators gently curve if right ahead
          let targetVx = f.dir * f.baseSpeed;
          let targetVy = Math.cos(elapsed * f.waveFreq + f.wavePhase) * f.waveAmp;

          if (!isPredator && distToHero < 3.6 && s.dashTimer > 0) {
            targetVx -= (dxToHero / distToHero) * 2.2;
            targetVy -= (dyToHero / distToHero) * 2.2;
          } else if (isPredator && f.tier >= 3 && distToHero < 7.2 && dxToHero * f.dir > 0) {
            targetVy += THREE.MathUtils.clamp(dyToHero * 0.55, -2.4, 2.4);
          }

          f.vx = THREE.MathUtils.damp(f.vx, targetVx, 3.2, dt);
          f.vy = THREE.MathUtils.damp(f.vy, targetVy, 3.4, dt);
          f.x += f.vx * dt;
          f.y = THREE.MathUtils.clamp(f.y + f.vy * dt, -(s.playHalfH - 0.5), s.playHalfH - 0.5);

          f.rig.root.position.set(f.x, f.y, 0);
          const npcPitch = THREE.MathUtils.clamp((f.vy / 8) * 0.28 * f.dir, -0.32, 0.32);
          f.rig.modelGroup.rotation.set(0, f.facingYaw, npcPitch);

          const fSpd = Math.hypot(f.vx, f.vy);
          const fWhip = 7 + fSpd * 0.9;
          f.rig.tailGroup.rotation.y = Math.sin(elapsed * fWhip + f.wavePhase) * 0.34;
          f.rig.dorsalFin.rotation.y = Math.sin(elapsed * fWhip - 0.7 + f.wavePhase) * 0.08;
          if (spec.stripeStyle === 'manta') {
            const flap = Math.sin(elapsed * 4.5 + f.wavePhase) * 0.38;
            f.rig.leftFin.rotation.x = Math.PI / 2 - 0.12 + flap;
            f.rig.rightFin.rotation.x = -Math.PI / 2 + 0.12 - flap;
          } else {
            f.rig.leftFin.rotation.z = -0.15 + Math.sin(elapsed * 6 + f.wavePhase) * 0.25;
            f.rig.rightFin.rotation.z = -0.15 - Math.sin(elapsed * 6 + f.wavePhase) * 0.25;
          }

          // Predator menacingly opens jaws wide when closing in on the Hero!
          let npcTargetMouth = 0.03 + Math.max(0, Math.sin(elapsed * 2.8 + f.wavePhase)) * 0.04;
          if (isPredator && distToHero < 5.2 && dxToHero * f.dir > -0.4) {
            npcTargetMouth = Math.max(npcTargetMouth, 0.45 + (1 - distToHero / 5.2) * 0.85);
          }
          if (f.chompTimer > 0) {
            f.chompTimer = Math.max(0, f.chompTimer - dt);
            npcTargetMouth = Math.max(npcTargetMouth, Math.sin((f.chompTimer / 0.45) * Math.PI) * 1.25);
          }
          f.mouthOpen = THREE.MathUtils.damp(f.mouthOpen, npcTargetMouth, 16, dt);
          f.rig.setMouthOpen(f.mouthOpen);

          // Subtle crimson ring ONLY on fish currently larger than player so danger is unmistakable at a glance!
          if (f.rig.dangerRing && f.rig.dangerRingMat) {
            f.rig.dangerRingMat.opacity = THREE.MathUtils.damp(
              f.rig.dangerRingMat.opacity,
              isPredator ? 0.38 : 0,
              10,
              dt
            );
          }

          // Collect off-screen edge warning for incoming predators!
          if (isPredator) {
            const enteringLeft = f.dir === 1 && f.x < -(s.playHalfW + 0.4) && f.x > -(s.playHalfW + 5.2);
            const enteringRight = f.dir === -1 && f.x > s.playHalfW + 0.4 && f.x < s.playHalfW + 5.2;
            if (enteringLeft || enteringRight) {
              const scr = worldToScreenPct(0, f.y);
              nextWarnings.push({
                id: f.id,
                side: enteringLeft ? 'left' : 'right',
                topPct: Math.max(14, Math.min(86, scr.topPct)),
              });
            }
          }

          // Despawn cleanly once far past opposite edge
          if ((f.dir === 1 && f.x > s.playHalfW + 6.5) || (f.dir === -1 && f.x < -(s.playHalfW + 6.5))) {
            removeNpcAt(i);
            continue;
          }

          // Collision Check against Hero Fish
          const fishRadius = spec.collisionRadius * 0.78;
          if (!isPredator) {
            const eatRange = heroRadius + fishRadius * (s.dashTimer > 0 ? 1.18 : 0.96);
            if (distToHero < eatRange) {
              // HÁ MIỆNG NUỐT CHỬNG! Start swallow-whole suction into Hero's mouth!
              f.beingSwallowed = true;
              f.swallowProgress = 0;
              f.swallowStartX = f.x;
              f.swallowStartY = f.y;
              f.alive = false;

              s.eaten += 1;
              s.combo += 1;
              s.comboTimer = 2.4;
              s.heroJawTimer = 0.28;
              s.heroMouthOpen = 1.28;
              const pts = spec.points + Math.min(150, (s.combo - 1) * 15);
              s.score += pts;
              s.growth += spec.growthValue;

              fishFrenzyAudio.playChomp(s.combo, f.tier);
              // Inward suction vortex ring pulling water straight into the Hero's wide-open throat!
              spawnWaterRing(
                _mouthWorldPos.x,
                _mouthWorldPos.y,
                0xbae6fd,
                0.15,
                1.35 * Math.min(1.6, s.heroScale * 0.85),
                0.22
              );
              const scr = worldToScreenPct(f.x, f.y);
              pushMark(
                s.combo >= 3 ? `+${pts} x${s.combo}` : `+${pts}`,
                'text-amber-300',
                scr.leftPct,
                scr.topPct
              );

              // Check Evolution to next Fish Tier (1 -> 10)
              if (s.tier < MAX_FISH_TIER) {
                const nextT = (s.tier + 1) as FishTier;
                if (s.growth >= TIER_GROWTH_THRESHOLDS[nextT]) {
                  s.tier = nextT;
                  s.levelUpFlash = 1.0;
                  s.cameraShake = Math.max(s.cameraShake, 0.28);
                  if (heroFish.crownGroup && s.tier >= 4) {
                    heroFish.crownGroup.visible = true;
                  }
                  if (heroFish.royalGem && s.tier >= 7) {
                    heroFish.royalGem.visible = true;
                  }
                  fishFrenzyAudio.playLevelUp();
                  spawnWaterRing(s.heroX, s.heroY, 0xfacc15, 4.2);
                  spawnBurst(s.heroX, s.heroY, 0xfacc15, 18, 1.25);
                  const hScr = worldToScreenPct(s.heroX, s.heroY + 0.9);
                  pushMark(`Lv.${s.tier} ★`, 'text-cyan-200', hScr.leftPct, hScr.topPct);
                }
              }

              // Endless Mode Biome Cycling every 22 fish eaten
              if (s.playMode === 'endless') {
                const nextBiomeIdx = Math.floor(s.eaten / 22) % REEF_BIOME_ORDER.length;
                if (nextBiomeIdx !== s.biomeIdx) {
                  s.biomeIdx = nextBiomeIdx;
                  applyBiome(REEF_BIOME_ORDER[nextBiomeIdx]);
                }
              } else if (
                s.tier >= s.stageSpec.targetTier &&
                s.eaten >= s.stageSpec.targetEaten
              ) {
                triggerStageClear();
                break;
              }

              // Live tutorial Step 1 -> Step 2 once player swims to eat any small fish!
              if (s.tutorialStep === 'move_eat') {
                s.tutorialFishId = -1;
                s.dashCd = 0;
                s.tutorialStep = 'dash_left';
                setTutorialStep('dash_left');
              }

              syncHud();
              continue;
            }
          } else if (s.dodgeTimer <= 0 && s.tutorialStep === 'none') {
            // 1-Life Predator Danger Check! (Safe while live guided tutorial is active)
            const dangerRange = (heroRadius + fishRadius) * 0.68;
            if (distToHero < dangerRange) {
              triggerPredatorGameOver(f);
              break;
            }
          }
        }

        // Throttle edge-warning React overlay updates to ~15Hz
        if (elapsed - s.lastWarningSync > 0.065) {
          s.lastWarningSync = elapsed;
          setWarnings((prev) => {
            if (prev.length === 0 && nextWarnings.length === 0) return prev;
            return nextWarnings.slice(0, 4);
          });
        }
      } else if (s.phase === 'shattering') {
        s.shatterTimer = Math.max(0, s.shatterTimer - dt);
        let killerPred: ActiveNpcFish | null = null;
        for (let i = 0; i < npcFishList.length; i++) {
          const f = npcFishList[i];
          if (f.id === s.killerPredatorId) killerPred = f;
          f.x += f.vx * dt * (f.id === s.killerPredatorId ? 0.55 : 0.85);
          f.rig.root.position.set(f.x, f.y, 0);
          f.rig.tailGroup.rotation.y = Math.sin(elapsed * 11 + f.wavePhase) * 0.38;
          if (f.chompTimer > 0) {
            f.chompTimer = Math.max(0, f.chompTimer - dt);
            const jawAmt = Math.sin((f.chompTimer / 0.48) * Math.PI) * 1.32;
            f.rig.setMouthOpen(jawAmt);
          } else {
            f.rig.setMouthOpen(0);
          }
          if (f.gulpTimer > 0) {
            f.gulpTimer = Math.max(0, f.gulpTimer - dt);
            const gPhase = Math.sin((f.gulpTimer / 0.35) * Math.PI);
            f.rig.bodyMesh.scale.set(
              f.rig.baseBodyScale.x * (1 - gPhase * 0.08),
              f.rig.baseBodyScale.y * (1 + gPhase * 0.25),
              f.rig.baseBodyScale.z * (1 + gPhase * 0.3)
            );
          }
        }

        // Pull Hero fish directly into the killer predator's wide-open jaws over 0.3s!
        if (killerPred && s.heroSwallowProgress < 1) {
          s.heroSwallowProgress = Math.min(1, s.heroSwallowProgress + dt / 0.28);
          killerPred.rig.root.updateMatrixWorld(true);
          killerPred.rig.mouthPoint.getWorldPosition(_mouthWorldPos);
          const p = s.heroSwallowProgress;
          const easeIn = p * p;
          heroFish.root.visible = true;
          heroFish.root.position.set(
            THREE.MathUtils.lerp(s.heroSwallowStartX, _mouthWorldPos.x, easeIn),
            THREE.MathUtils.lerp(s.heroSwallowStartY, _mouthWorldPos.y, easeIn),
            THREE.MathUtils.lerp(0, _mouthWorldPos.z, easeIn)
          );
          heroFish.root.scale.setScalar(Math.max(0.04, s.heroScale * (1 - p * 0.94)));
          heroFish.tailGroup.rotation.y = Math.sin(elapsed * 44) * 0.65;
          if (p >= 1) {
            heroFish.root.visible = false;
            killerPred.gulpTimer = 0.38;
            spawnChompFlash(_mouthWorldPos.x, _mouthWorldPos.y, 0xf43f5e, killerPred.baseScale * 0.95);
            spawnWaterRing(_mouthWorldPos.x, _mouthWorldPos.y, 0xf43f5e, 4.4);
            spawnBurst(_mouthWorldPos.x, _mouthWorldPos.y, 0xf43f5e, 18, 1.15);
          }
        } else {
          heroFish.root.visible = false;
        }

        if (s.shatterTimer <= 0) {
          clearNpcFish();
          s.phase = 'game_over';
          setPhase('game_over');
        }
      }

      // Update burst bubbles & shimmering scale particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        p.vx *= Math.max(0, 1 - dt * 2.2);
        p.vy = p.vy * Math.max(0, 1 - dt * 2.2) + p.buoyancy * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.y += dt * 5;
        const frac = Math.min(1, p.age / p.maxAge);
        p.mat.opacity = (1 - frac) * 0.85;
        p.mesh.scale.setScalar(Math.max(0.01, p.baseScale * (1 - frac * 0.45)));
        if (frac >= 1) {
          scene.remove(p.mesh);
          p.mat.dispose();
          particles.splice(i, 1);
        }
      }

      // Update water shockwave & inward suction rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        const frac = Math.min(1, r.age / r.maxAge);
        const eased = 1 - Math.pow(1 - frac, 3);
        r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startScale, r.endScale, eased));
        r.mat.opacity = (1 - frac) * 0.78;
        if (frac >= 1) {
          scene.remove(r.mesh);
          r.mat.dispose();
          rings.splice(i, 1);
        }
      }

      // Update dramatic 3D Dual-Jaw Chomp-Arc snap flashes!
      for (let i = chompArcs.length - 1; i >= 0; i--) {
        const c = chompArcs[i];
        c.age += dt;
        const frac = Math.min(1, c.age / c.maxAge);
        // Upper & lower crescents slam shut toward center then dissolve in an expanding burst!
        const slam = Math.max(0, 1 - frac * 1.85);
        c.topMesh.position.y = slam * 0.56;
        c.botMesh.position.y = -slam * 0.56;
        c.group.scale.setScalar(c.baseScale * (0.85 + frac * 0.75));
        c.mat.opacity = (1 - frac) * 0.92;
        if (frac >= 1) {
          scene.remove(c.group);
          c.mat.dispose();
          chompArcs.splice(i, 1);
        }
      }

      // Subtle cinematic camera follow + impact shake
      s.cameraShake = Math.max(0, s.cameraShake - dt * 2.8);
      const sx = s.cameraShake > 0.01 ? (Math.random() - 0.5) * s.cameraShake * 0.5 : 0;
      const sy = s.cameraShake > 0.01 ? (Math.random() - 0.5) * s.cameraShake * 0.5 : 0;
      const camFollowX = s.phase === 'playing' ? s.heroX * 0.14 : Math.sin(elapsed * 0.35) * 0.6;
      const camFollowY = s.phase === 'playing' ? 0.35 + s.heroY * 0.12 : 0.4;
      camera.position.set(
        THREE.MathUtils.damp(camera.position.x, camFollowX, 5, dt) + sx,
        THREE.MathUtils.damp(camera.position.y, camFollowY, 5, dt) + sy,
        nextCamZ
      );
      _tmpVec.set(camFollowX * 0.55, camFollowY * 0.5, 0);
      camera.lookAt(_tmpVec);
      camera.updateMatrixWorld();

      // Project Hero Fish & Tutorial Prey Fish to screen coords for live spotlight coaching
      if (s.phase === 'playing' && s.tutorialStep !== 'none' && lastW > 0 && lastH > 0) {
        if (now - lastSpotEmit >= 32) {
          lastSpotEmit = now;
          _projVec.set(s.heroX, s.heroY, 0).project(camera);
          const hx = Math.round(
            THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * lastW, 74, lastW - 74)
          );
          const hy = Math.round(
            THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 100, lastH - 84)
          );
          const hr = Math.round(THREE.MathUtils.clamp(lastH * 0.135, 66, 100));

          let px = hx;
          let py = hy;
          let pr = 64;
          let hasPrey = false;

          if (s.tutorialStep === 'move_eat') {
            let prey = npcFishList.find((fn) => fn.alive && fn.id === s.tutorialFishId);
            if (!prey) {
              prey = npcFishList.find((fn) => fn.alive && fn.tier <= s.tier);
              if (prey) s.tutorialFishId = prey.id;
            }
            if (!prey) {
              spawnTutorialPrey();
              prey = npcFishList.find((fn) => fn.alive && fn.id === s.tutorialFishId);
            }
            if (prey) {
              _projVec.set(prey.x, prey.y, 0).project(camera);
              px = Math.round(
                THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * lastW, 74, lastW - 74)
              );
              py = Math.round(
                THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 100, lastH - 84)
              );
              pr = Math.round(THREE.MathUtils.clamp(lastH * 0.12, 58, 86));
              hasPrey = true;
            }
          }

          const sig = `${hx},${hy},${hr},${px},${py},${pr},${hasPrey},${lastW},${lastH},${s.tutorialStep}`;
          if (sig !== lastSpotSig) {
            lastSpotSig = sig;
            setTutorialSpot({
              heroX: hx,
              heroY: hy,
              heroR: hr,
              preyX: px,
              preyY: py,
              preyR: pr,
              hasPrey,
              vw: lastW,
              vh: lastH,
            });
          }
        }
      } else if (lastSpotSig !== '') {
        lastSpotSig = '';
        setTutorialSpot(null);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('contextmenu', onContextMenu);

      clearNpcFish();
      particles.forEach((p) => {
        scene.remove(p.mesh);
        p.mat.dispose();
      });
      rings.forEach((r) => {
        scene.remove(r.mesh);
        r.mat.dispose();
      });
      chompArcs.forEach((c) => {
        scene.remove(c.group);
        c.mat.dispose();
      });
      burstBubbleGeo.dispose();
      scaleSparkGeo.dispose();
      waterRingGeo.dispose();
      chompArcGeo.dispose();
      heroFish.dispose();
      fishAssets.dispose();
      reefWorld.dispose();
      sandTex.dispose();
      Object.values(backdropTextures).forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
    };
  }, [syncHud, pushMark, showTutorialToast]);

  const hasNextStage = hud.stageId < FISH_STAGES.length;

  return (
    <GameCoach phase={phase} mouse="fish" step={tutorialStep}>
    <div
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-[#052238] select-none text-slate-100"
    >
      {/* Isolated Full-Viewport WebGL Container */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className="absolute inset-0 w-full h-full"
      />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-amber-300 mb-3">Không thể khởi tạo 3D</h2>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer"
          >
            Quay lại
          </button>
        </div>
      )}

      {/* INCOMING PREDATOR EDGE WARNING INDICATORS */}
      {phase === 'playing' && warnings.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {warnings.map((w) => (
            <div
              key={w.id}
              style={{
                top: `${w.topPct}%`,
                left: w.side === 'left' ? '12px' : undefined,
                right: w.side === 'right' ? '12px' : undefined,
              }}
              className="absolute -translate-y-1/2 w-8 h-8 rounded-lg bg-rose-600/90 border border-rose-200/80 text-white font-black text-sm flex items-center justify-center shadow-lg"
            >
              !
            </div>
          ))}
        </div>
      )}

      {/* MINIMAL ICONIC TOP HUD BAR */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-40 flex items-center justify-between gap-3 px-4 py-3">
        <div className="pointer-events-auto flex items-center shrink-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Thoát"
            className="w-9 h-9 rounded-lg bg-[#041829]/88 hover:bg-[#07263f] border border-cyan-300/20 text-slate-200 hover:text-white text-sm font-bold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            ←
          </button>
        </div>

        {(phase === 'playing' || phase === 'paused' || phase === 'shattering') && (
          <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 px-4 py-1.5 rounded-xl bg-[#041829]/88 border border-cyan-300/20 shadow-lg text-sm font-extrabold tabular-nums">
            <span className="text-amber-300 whitespace-nowrap">
              {hud.playMode === 'endless' ? '∞' : `Ải ${hud.stageId}`}
            </span>

            <span className="h-4 w-px bg-white/15" />

            {/* Growth Level & Compact Bar */}
            <div className="flex items-center gap-2">
              <span className="text-cyan-300 whitespace-nowrap">Lv.{hud.tier}</span>
              <div className="w-16 sm:w-24 h-2 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-teal-300 to-amber-300 transition-[width] duration-150"
                  style={{ width: `${hud.growthPct}%` }}
                />
              </div>
            </div>

            <span className="h-4 w-px bg-white/15" />

            <span className="text-white whitespace-nowrap">
              {hud.playMode === 'endless'
                ? `${hud.eaten}`
                : `${hud.eaten}/${hud.targetEaten}`}
            </span>

            {hud.combo >= 2 && (
              <>
                <span className="h-4 w-px bg-white/15 hidden sm:inline-block" />
                <span className="hidden sm:inline text-emerald-300">x{hud.combo}</span>
              </>
            )}

            <span className="h-4 w-px bg-white/15 hidden sm:inline-block" />

            <span className="hidden sm:inline text-amber-300">{hud.score}</span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase === 'playing' && tutorialStep === 'none' && (
            <button
              type="button"
              onClick={handleOpenTutorial}
              className="px-3 h-9 rounded-lg bg-[#041829]/88 hover:bg-[#07263f] border border-teal-400/35 text-xs font-semibold text-teal-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hướng dẫn
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="w-9 h-9 rounded-lg bg-[#041829]/88 hover:bg-[#07263f] border border-cyan-300/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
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
              className="w-9 h-9 rounded-lg bg-[#041829]/88 hover:bg-[#07263f] border border-cyan-300/20 text-amber-200 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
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

      {/* DIRECT IN-GAME SPOTLIGHT TUTORIAL (Move to eat prey -> Left-Click Dash -> Right-Click Dodge) */}
      {phase === 'playing' && tutorialStep !== 'none' && tutorialSpot && (
        <InGameSpotlightTutorial
          spotlights={
            tutorialStep === 'move_eat' && tutorialSpot.hasPrey
              ? [
                  { x: tutorialSpot.preyX, y: tutorialSpot.preyY, r: tutorialSpot.preyR },
                  {
                    x: tutorialSpot.heroX,
                    y: tutorialSpot.heroY,
                    r: tutorialSpot.heroR,
                    color: '#38bdf8',
                  },
                ]
              : [{ x: tutorialSpot.heroX, y: tutorialSpot.heroY, r: tutorialSpot.heroR }]
          }
          guideArrow={
            tutorialStep === 'move_eat' && tutorialSpot.hasPrey
              ? {
                  fromX: tutorialSpot.heroX,
                  fromY: tutorialSpot.heroY,
                  toX: tutorialSpot.preyX,
                  toY: tutorialSpot.preyY,
                }
              : undefined
          }
          avoidZones={[
            {
              x: tutorialSpot.vw * 0.5,
              y: tutorialSpot.vh * 0.93,
              r: 68,
            },
          ]}
          preferredDock="top"
          viewportWidth={tutorialSpot.vw}
          viewportHeight={tutorialSpot.vh}
          gesture={
            tutorialStep === 'move_eat'
              ? 'move'
              : tutorialStep === 'dash_left'
              ? 'left_click'
              : 'right_click'
          }
          title={
            tutorialStep === 'move_eat'
              ? 'Di chuyển chuột tới cá nhỏ'
              : tutorialStep === 'dash_left'
              ? 'Nhấn chuột trái để Lao Đớp!'
              : 'Nhấn chuột phải để Lướt Né!'
          }
          subtitle={
            tutorialStep === 'move_eat'
              ? 'Dẫn chú cá của bạn bơi tới ăn con cá nhỏ trong vòng sáng'
              : tutorialStep === 'dash_left'
              ? 'Bấm nút chuột trái nhấp nháy để tăng tốc lao về phía con trỏ'
              : 'Bấm nút chuột phải nhấp nháy để xoay mình lướt né cá lớn'
          }
          stepIndex={
            tutorialStep === 'move_eat' ? 1 : tutorialStep === 'dash_left' ? 2 : 3
          }
          totalSteps={3}
          accent={tutorialStep === 'dodge_right' ? 'cyan' : 'teal'}
          onSkip={handleSkipTutorial}
        />
      )}

      {tutorialToast && <TutorialCompleteToast message={tutorialToast} accent="teal" />}

      {/* FLOATING SCORE / LEVEL-UP MARKS */}
      {phase === 'playing' && marks.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {marks.map((m) => (
            <div
              key={m.id}
              style={{ left: `${m.leftPct}%`, top: `${m.topPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 font-extrabold text-sm sm:text-base drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] animate-bounce ${m.colorClass}`}
            >
              {m.text}
            </div>
          ))}
        </div>
      )}

      {/* MINIMAL BOTTOM SKILL READINESS BAR (Left Dash · Right Dodge) */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-4 px-3.5 py-1.5 rounded-xl bg-[#041829]/85 border border-cyan-300/18 text-xs font-extrabold">
          <span
            className={`flex items-center gap-1.5 transition-opacity ${
              hud.dashReady ? 'text-amber-300 opacity-100' : 'text-slate-500 opacity-50'
            }`}
          >
            <svg width="15" height="19" viewBox="0 0 18 22" fill="none">
              <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
              <path d="M9 1.5 V9.5 H1.5 V9 A7.5 7.5 0 0 1 9 1.5 Z" fill="#fbbf24" />
            </svg>
            ⚡
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span
            className={`flex items-center gap-1.5 transition-opacity ${
              hud.dodgeReady ? 'text-cyan-300 opacity-100' : 'text-slate-500 opacity-50'
            }`}
          >
            🌀
            <svg width="15" height="19" viewBox="0 0 18 22" fill="none">
              <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
              <path d="M9 1.5 V9.5 H16.5 V9 A7.5 7.5 0 0 0 9 1.5 Z" fill="#38bdf8" />
            </svg>
          </span>
        </div>
      )}

      {/* INTRO 2-CHOICE MENU (VÔ TẬN SINH TỒN FIRST!) */}
      {phase === 'intro' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#031322]/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#061c30]/94 border border-cyan-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-5">
              Cá Lớn Nuốt Cá Bé
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {/* MODE 1: VÔ TẬN SINH TỒN (FIRST) */}
              <button
                type="button"
                onClick={handleStartEndless}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#0d2b44]/95 hover:bg-[#123959] border border-amber-400/50 hover:border-amber-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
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
                  {progress.bestEndlessScore > 0
                    ? `Lv.${progress.bestEndlessTier} · ${progress.bestEndlessScore}`
                    : '∞'}
                </span>
              </button>

              {/* MODE 2: BẢN ĐỒ ĐẠI DƯƠNG */}
              <button
                type="button"
                onClick={handleOpenMap}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#09283c]/95 hover:bg-[#0e364f] border border-cyan-400/45 hover:border-cyan-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <div className="w-12 h-12 rounded-xl bg-cyan-400/15 border border-cyan-300/35 flex items-center justify-center text-cyan-300">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                    <line x1="9" y1="3" x2="9" y2="18" />
                    <line x1="15" y1="6" x2="15" y2="21" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-white group-hover:text-cyan-200 transition-colors">
                  Bản Đồ Đại Dương
                </h2>
                <span className="text-xs font-bold text-cyan-300 tabular-nums">
                  {progress.completedStages.length}/{FISH_STAGES.length}
                </span>
              </button>
            </div>

            <div className="inline-flex items-center gap-4 px-4 py-1.5 rounded-xl bg-slate-950/75 border border-white/10 text-xs font-bold text-slate-300">
              <span className="text-amber-300">Trái: Lao Đớp</span>
              <span className="h-3.5 w-px bg-white/15" />
              <span className="text-cyan-300">Phải: Lướt Né</span>
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE OCEAN MAP OVERLAY */}
      {phase === 'map' && (
        <FishFrenzyMap
          selectedStageId={selectedStageId}
          progress={progress}
          onSelectStage={handleSelectStageOnMap}
          onStartStage={handleStartStage}
          onResetProgress={handleResetProgress}
          onBackToMenu={handleBackToIntro}
        />
      )}

      {/* PAUSED OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-[260px] rounded-2xl bg-[#061c30]/95 border border-cyan-300/25 shadow-2xl p-5 text-center">
            <h2 className="text-xl font-extrabold text-white mb-4">Tạm Dừng</h2>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Tiếp Tục
              </button>
              {hud.playMode === 'endless' ? (
                <button
                  type="button"
                  onClick={handleFinishEndless}
                  className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm transition-colors cursor-pointer"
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
          <div className="w-full max-w-xs rounded-2xl bg-[#061c30]/95 border border-amber-400/45 shadow-2xl p-6 text-center">
            <h2 className="text-xl font-extrabold text-amber-300 mb-4">Vô Tận Sinh Tồn</h2>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-cyan-300 tabular-nums">Lv.{hud.tier}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-white tabular-nums">{hud.eaten}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-amber-300 tabular-nums">{hud.score}</div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleStartEndless}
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
          <div className="w-full max-w-xs rounded-2xl bg-[#061c30]/95 border border-cyan-400/45 shadow-2xl p-6 text-center">
            <h2 className="text-xl font-extrabold text-amber-300 mb-4">Ải {hud.stageId} ★</h2>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-cyan-300 tabular-nums">Lv.{hud.tier}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-white tabular-nums">{hud.eaten}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-amber-300 tabular-nums">{hud.score}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasNextStage ? (
                <button
                  type="button"
                  onClick={() => handleStartStage(hud.stageId + 1)}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Ải {hud.stageId + 1} →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartStage(1)}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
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

      {/* 1-LIFE GAME OVER OVERLAY */}
      {phase === 'game_over' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#160a14]/95 border border-rose-500/55 shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6 text-center">
            <h2 className="text-2xl font-black uppercase tracking-wider text-rose-400 mb-4">
              GAME OVER
            </h2>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-cyan-300 tabular-nums">Lv.{hud.tier}</div>
              </div>
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-white tabular-nums">{hud.eaten}</div>
              </div>
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-amber-300 tabular-nums">{hud.score}</div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  hud.playMode === 'endless'
                    ? handleStartEndless()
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

export default FishFrenzyGame;
