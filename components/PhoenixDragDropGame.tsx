import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BiomeId,
  checkObstacleHitDetailed,
  DRAG_STAGES,
  DragStageSpec,
  evalGatePosition,
  isPointOnSafePath,
} from '../utils/dragDropLevels';
import {
  BIOME_PALETTES,
  buildStageWorld,
  createBiomeSkyTexture,
  createKnightHeroRig,
  DynamicStageHandles,
  KnightAnimMode,
  WATER_SURFACE_Y,
} from '../utils/dragDrop3DModels';
import { dragDropAudio } from '../utils/dragDropAudio';
import KnightJourneyMap from './KnightJourneyMap';
import { InGameSpotlightTutorial, SpotlightHole, isMouseTutorialsSuppressed } from './MouseStageTutorial';

type KnightTutorialStep = 'none' | 'hover' | 'grab' | 'drag' | 'release';

interface PhoenixDragDropGameProps {
  onExit: () => void;
}

type GamePhase = 'intro' | 'playing' | 'paused' | 'stage_clear';
type HeroMotionState = 'grounded' | 'tumbling' | 'dazed' | 'falling' | 'submerged' | 'returning';

interface StageProgress {
  completedStages: number[];
  bestStars: Record<number, number>;
  bestTimes: Record<number, number>;
}

const STORAGE_KEY = 'knight_drag_drop_progress_v1';

function loadProgress(): StageProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedStages: [], bestStars: {}, bestTimes: {} };
    const parsed = JSON.parse(raw);
    return {
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
    };
  } catch {
    return { completedStages: [], bestStars: {}, bestTimes: {} };
  }
}

function saveProgress(prog: StageProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage quota errors
  }
}

// Pre-allocated math helpers outside the render loop (zero GC)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.45);
const _planeHit = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _moteDummy = new THREE.Object3D();

interface SparkParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  age: number;
  maxAge: number;
  baseScale: number;
}

interface WaterRipple {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface HudState {
  stageId: number;
  stageTitle: string;
  biomeLabel: string;
  starsCollected: number;
  starsTotal: number;
  mistakes: number;
  elapsedSec: number;
  isGrabbed: boolean;
  overGoal: boolean;
  earnedStars: number;
  noticeText: string;
}

const PhoenixDragDropGame: React.FC<PhoenixDragDropGameProps> = ({ onExit }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [progress, setProgress] = useState<StageProgress>(() => loadProgress());
  const [selectedStageId, setSelectedStageId] = useState<number>(() => {
    const p = loadProgress();
    for (const st of DRAG_STAGES) {
      if (!p.completedStages.includes(st.id)) return st.id;
    }
    return 1;
  });
  const [muted, setMuted] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [cursorMode, setCursorMode] = useState<'default' | 'grab' | 'grabbing'>('default');
  const [tutorialStep, setTutorialStep] = useState<KnightTutorialStep>('none');
  const [tutorialLayout, setTutorialLayout] = useState<{
    spotlights: SpotlightHole[];
    guideArrow?: { fromX: number; fromY: number; toX: number; toY: number };
    vw: number;
    vh: number;
  } | null>(null);
  const seenTutorialsRef = useRef<Set<number>>(new Set());

  const initialSpec = DRAG_STAGES[0];
  const [hud, setHud] = useState<HudState>({
    stageId: initialSpec.id,
    stageTitle: initialSpec.title,
    biomeLabel: initialSpec.biomeLabel,
    starsCollected: 0,
    starsTotal: initialSpec.stars.length,
    mistakes: 0,
    elapsedSec: 0,
    isGrabbed: false,
    overGoal: false,
    earnedStars: 3,
    noticeText: '',
  });

  const simRef = useRef({
    phase: 'intro' as GamePhase,
    heroState: 'grounded' as HeroMotionState,
    stageId: selectedStageId,
    heroX: initialSpec.start.x,
    heroY: 0,
    heroZ: initialSpec.start.z,
    rollVx: 0,
    rollVy: 0,
    rollVz: 0,
    dazedTimer: 0,
    fallVx: 0,
    fallVy: 0,
    fallVz: 0,
    submergeTimer: 0,
    dragTargetX: initialSpec.start.x,
    dragTargetZ: initialSpec.start.z,
    vx: 0,
    vz: 0,
    isGrabbed: false,
    overGoal: false,
    hasMovedThisRun: false,
    runElapsedSec: 0,
    mistakes: 0,
    starsCollected: 0,
    earnedStars: 3,
    errorFlash: 0,
    cameraShake: 0,
    noticeText: '',
    noticeTimer: 0,
    stepAlt: false,
    activePointerId: null as number | null,
    tutorialStep: 'none' as KnightTutorialStep,
    progress: loadProgress(),
    loadStageFn: null as ((stageId: number, startPlaying: boolean) => void) | null,
  });

  const syncHudFromSim = useCallback(() => {
    const s = simRef.current;
    const spec = DRAG_STAGES.find((st) => st.id === s.stageId) ?? DRAG_STAGES[0];
    setHud({
      stageId: spec.id,
      stageTitle: spec.title,
      biomeLabel: spec.biomeLabel,
      starsCollected: s.starsCollected,
      starsTotal: spec.stars.length,
      mistakes: s.mistakes,
      elapsedSec: s.runElapsedSec,
      isGrabbed: s.isGrabbed,
      overGoal: s.overGoal,
      earnedStars: s.earnedStars,
      noticeText: s.noticeTimer > 0 ? s.noticeText : '',
    });
  }, []);

  const handleSelectIntroStage = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    simRef.current.stageId = stageId;
    simRef.current.loadStageFn?.(stageId, false);
  }, []);

  const handleStartStage = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    simRef.current.stageId = stageId;
    simRef.current.phase = 'playing';
    setPhase('playing');
    simRef.current.loadStageFn?.(stageId, true);
    if (stageId <= 3 && !seenTutorialsRef.current.has(stageId) && !isMouseTutorialsSuppressed()) {
      simRef.current.tutorialStep = 'hover';
      setTutorialStep('hover');
      setTutorialLayout(null);
    } else {
      simRef.current.tutorialStep = 'none';
      setTutorialStep('none');
      setTutorialLayout(null);
    }
  }, []);

  const handleSkipTutorial = useCallback(() => {
    seenTutorialsRef.current.add(simRef.current.stageId);
    simRef.current.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialLayout(null);
  }, []);

  const handleOpenTutorial = useCallback(() => {
    if (simRef.current.phase === 'playing') {
      const nextStep: KnightTutorialStep = simRef.current.isGrabbed
        ? simRef.current.overGoal
          ? 'release'
          : 'drag'
        : 'hover';
      simRef.current.tutorialStep = nextStep;
      setTutorialStep(nextStep);
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    const s = simRef.current;
    if (s.phase === 'playing') {
      s.phase = 'paused';
      s.isGrabbed = false;
      setCursorMode('default');
      setPhase('paused');
    } else if (s.phase === 'paused') {
      s.phase = 'playing';
      setPhase('playing');
    }
  }, []);

  const handleBackToIntro = useCallback(() => {
    simRef.current.tutorialStep = 'none';
    setTutorialStep('none');
    setTutorialLayout(null);
    const s = simRef.current;
    s.phase = 'intro';
    s.isGrabbed = false;
    setCursorMode('default');
    setPhase('intro');
    s.loadStageFn?.(s.stageId, false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      dragDropAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh: StageProgress = { completedStages: [], bestStars: {}, bestTimes: {} };
    seenTutorialsRef.current.clear();
    simRef.current.progress = fresh;
    saveProgress(fresh);
    setProgress(fresh);
    setSelectedStageId(1);
    simRef.current.stageId = 1;
    simRef.current.loadStageFn?.(1, false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (simRef.current.phase === 'playing' || simRef.current.phase === 'paused') {
          handleTogglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePause]);

  // -------------------------------------------------------------------------
  // THREE.JS 3D SCENE LIFECYCLE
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
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const domEl = renderer.domElement;
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    domEl.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.2, 230);

    // Studio PMREM Reflection Environment (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Sky Dome & 4 Biome Sky Textures
    const skyTextures: Record<BiomeId, THREE.CanvasTexture> = {
      valley: createBiomeSkyTexture('valley', maxAnisotropy),
      crystal: createBiomeSkyTexture('crystal', maxAnisotropy),
      sunset: createBiomeSkyTexture('sunset', maxAnisotropy),
      astral: createBiomeSkyTexture('astral', maxAnisotropy),
    };
    const skyGeo = new THREE.SphereGeometry(98, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTextures.valley,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Three-Point Warm/Cool Outdoor Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x3f6e44, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff2d2, 2.55);
    sunLight.position.set(14, 24, 12);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 66;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.9);
    rimLight.position.set(-16, 12, -14);
    scene.add(rimLight);

    // Composite Grounded 3D Royal Knight Hero (NO WINGS!)
    const knight = createKnightHeroRig();
    scene.add(knight.root);

    // Particle Pools (Sparks, Dust Puffs, Water Droplets & Expanding Splash Ripples)
    const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    const dropletGeo = new THREE.SphereGeometry(0.13, 8, 6);
    const rippleGeo = new THREE.RingGeometry(0.32, 0.52, 32);
    const sparks: SparkParticle[] = [];
    const ripples: WaterRipple[] = [];

    const spawnParticles = (
      x: number,
      y: number,
      z: number,
      colorHex: number,
      count: number,
      speedSpread = 4.0,
      upBoost = 3.2,
      useDroplet = false,
      gravity = 8.5,
      baseScale = 1.0
    ) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(useDroplet ? dropletGeo : sparkGeo, mat);
        mesh.position.set(x, y, z);
        const angle = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.85) * speedSpread;
        scene.add(mesh);
        sparks.push({
          mesh,
          mat,
          vx: Math.cos(angle) * spd,
          vy: upBoost * (0.45 + Math.random() * 0.85),
          vz: Math.sin(angle) * spd,
          gravity,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.35,
          baseScale: baseScale * (0.7 + Math.random() * 0.6),
        });
      }
    };

    const spawnWaterSplash = (x: number, z: number, biome: BiomeId) => {
      const pal = BIOME_PALETTES[biome];
      // 30-droplet crown splash fountain bursting upward from the water surface
      spawnParticles(x, WATER_SURFACE_Y + 0.15, z, pal.splashColor, 22, 4.6, 7.6, true, 17.5, 1.15);
      spawnParticles(x, WATER_SURFACE_Y + 0.15, z, 0xffffff, 12, 3.2, 9.2, true, 18.5, 0.85);

      // 2 concentric expanding water ripple rings
      [1.0, 0.6].forEach((scaleMult, idx) => {
        const mat = new THREE.MeshBasicMaterial({
          color: pal.foamColor,
          transparent: true,
          opacity: idx === 0 ? 0.92 : 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(rippleGeo, mat);
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(x, WATER_SURFACE_Y + 0.08 + idx * 0.01, z);
        scene.add(ring);
        ripples.push({
          mesh: ring,
          mat,
          age: 0,
          maxAge: idx === 0 ? 0.85 : 0.65,
          maxScale: 5.2 * scaleMult,
        });
      });
    };

    // Dynamic Stage World Loading & Biome Switching
    let currentWorld: DynamicStageHandles | null = null;
    let activeSpec: DragStageSpec =
      DRAG_STAGES.find((st) => st.id === simRef.current.stageId) ?? DRAG_STAGES[0];

    const applyBiomeAtmosphere = (biome: BiomeId) => {
      const pal = BIOME_PALETTES[biome];
      skyMat.map = skyTextures[biome];
      skyMat.needsUpdate = true;
      scene.fog = new THREE.FogExp2(pal.fogColor, pal.fogDensity);
      scene.background = new THREE.Color(pal.fogColor);

      hemiLight.color.setHex(pal.hemiSky);
      hemiLight.groundColor.setHex(pal.hemiGround);
      hemiLight.intensity = pal.hemiIntensity;

      sunLight.color.setHex(pal.sunColor);
      sunLight.intensity = pal.sunIntensity;

      rimLight.color.setHex(pal.rimColor);
      rimLight.intensity = pal.rimIntensity;
    };

    // Responsive Viewport Sync (Zero Distortion Guarantee)
    let lastW = 0;
    let lastH = 0;
    const baseCamPos = new THREE.Vector3(0, 20.5, 13.8);

    const syncViewportSize = (force = false) => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight));
      if (!force && w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      const aspect = w / h;
      camera.aspect = aspect;
      const frameScale = Math.max(1.0, 1.56 / Math.max(0.72, aspect));
      baseCamPos.set(0, 20.2 * frameScale, 13.5 * frameScale);
      camera.position.copy(baseCamPos);
      camera.lookAt(0, -0.35, 0.35);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    syncViewportSize(true);
    const initialSyncRaf = window.requestAnimationFrame(() => syncViewportSize(true));
    const resizeObserver = new ResizeObserver(() => syncViewportSize(false));
    resizeObserver.observe(container);
    const onResize = () => syncViewportSize(false);
    window.addEventListener('resize', onResize);

    const respawnKnightAtStart = (withSparks = true) => {
      const s = simRef.current;
      s.heroState = 'grounded';
      s.heroX = activeSpec.start.x;
      s.heroY = 0;
      s.heroZ = activeSpec.start.z;
      s.dragTargetX = activeSpec.start.x;
      s.dragTargetZ = activeSpec.start.z;
      s.rollVx = 0;
      s.rollVy = 0;
      s.rollVz = 0;
      s.dazedTimer = 0;
      s.fallVx = 0;
      s.fallVy = 0;
      s.fallVz = 0;
      s.vx = 0;
      s.vz = 0;
      s.isGrabbed = false;
      s.overGoal = false;
      knight.root.visible = true;
      knight.root.position.set(s.heroX, 0, s.heroZ);
      setCursorMode('default');
      if (withSparks) {
        spawnParticles(s.heroX, 0.65, s.heroZ, 0xfde047, 14, 3.2, 2.8);
      }
      syncHudFromSim();
    };

    const loadStage = (stageId: number, startPlaying: boolean) => {
      syncViewportSize(true);
      const spec = DRAG_STAGES.find((st) => st.id === stageId) ?? DRAG_STAGES[0];
      activeSpec = spec;

      if (currentWorld) {
        scene.remove(currentWorld.root);
        currentWorld.dispose();
        currentWorld = null;
      }

      applyBiomeAtmosphere(spec.biome);
      currentWorld = buildStageWorld(spec, maxAnisotropy);
      scene.add(currentWorld.root);

      const s = simRef.current;
      s.stageId = spec.id;
      s.hasMovedThisRun = false;
      s.runElapsedSec = 0;
      s.mistakes = 0;
      s.starsCollected = 0;
      s.errorFlash = 0;
      s.cameraShake = 0;
      s.noticeText = '';
      s.noticeTimer = 0;

      respawnKnightAtStart(startPlaying);
    };

    simRef.current.loadStageFn = loadStage;
    loadStage(simRef.current.stageId, false);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -----------------------------------------------------------------------
    // POINTER DRAG-AND-DROP INTERACTION
    // -----------------------------------------------------------------------
    const getGroundDragPoint = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const rect = domEl.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hit = _raycaster.ray.intersectPlane(_groundDragPlane, _planeHit);
      return hit ? _planeHit : null;
    };

    const releasePointer = () => {
      const s = simRef.current;
      if (s.activePointerId !== null) {
        try {
          domEl.releasePointerCapture(s.activePointerId);
        } catch {
          // Ignore
        }
        s.activePointerId = null;
      }
    };

    /** Trigger realistic gravity fall off the stone edge into the shimmering water! */
    const triggerFallIntoWater = (
      reason: string,
      pushDirX: number,
      pushDirZ: number,
      options?: { alreadyCountedMistake?: boolean; inheritSpeed?: boolean; initVy?: number }
    ) => {
      const s = simRef.current;
      if (s.heroState === 'falling' || s.heroState === 'submerged') return;

      s.isGrabbed = false;
      s.overGoal = false;
      s.heroState = 'falling';
      if (!options?.alreadyCountedMistake) {
        s.mistakes += 1;
      }
      s.errorFlash = 0.5;
      s.cameraShake = 0.28;
      s.noticeText = reason;
      s.noticeTimer = 1.9;
      releasePointer();
      setCursorMode('default');

      // Normalize outward edge push so Knight cleanly clears the stone slab without clipping its side
      const len = Math.hypot(pushDirX, pushDirZ);
      const nx = len > 0.01 ? pushDirX / len : 0;
      const nz = len > 0.01 ? pushDirZ / len : 1;

      if (options?.inheritSpeed) {
        const clampedSpeed = Math.min(6.8, Math.max(3.4, len * 0.85));
        s.fallVx = nx * clampedSpeed;
        s.fallVz = nz * clampedSpeed;
        s.fallVy = options.initVy !== undefined ? options.initVy : 1.2;
      } else {
        s.fallVx = nx * 4.4;
        s.fallVz = nz * 4.4;
        s.fallVy = 2.6;
      }

      // Nudge clear of slab border so the falling trajectory never clips the vertical stone edge
      s.heroX += nx * 0.22;
      s.heroZ += nz * 0.22;

      dragDropAudio.playFallWhistle();
      spawnParticles(s.heroX, Math.max(0.25, s.heroY + 0.3), s.heroZ, 0x38bdf8, 10, 3.0, 2.4);
      syncHudFromSim();
    };

    /** Knockback & roll across the solid stone floor when colliding with an obstacle (NEVER falls through stone!) */
    const triggerKnockbackTumble = (reason: string, normalX: number, normalZ: number) => {
      const s = simRef.current;
      if (s.heroState !== 'grounded') return;

      s.isGrabbed = false;
      s.overGoal = false;
      s.heroState = 'tumbling';
      s.mistakes += 1;
      s.errorFlash = 0.55;
      s.cameraShake = 0.32;
      s.noticeText = reason;
      s.noticeTimer = 2.1;
      releasePointer();
      setCursorMode('default');

      const len = Math.hypot(normalX, normalZ);
      const ux = len > 0.01 ? normalX / len : 0;
      const uz = len > 0.01 ? normalZ / len : 1;

      // Push slightly clear of the obstacle face so the Knight starts rolling cleanly on top of the stone
      s.heroX += ux * 0.2;
      s.heroZ += uz * 0.2;
      s.heroY = 0.08;
      s.rollVx = ux * 8.6;
      s.rollVz = uz * 8.6;
      s.rollVy = 3.85;

      dragDropAudio.playObstacleHit();
      spawnParticles(s.heroX, 0.72, s.heroZ, 0xfbbf24, 10, 4.2, 3.0);
      spawnParticles(s.heroX, 0.65, s.heroZ, 0xf43f5e, 8, 3.4, 2.4);
      syncHudFromSim();
    };

    /** Soft return to start pad if player releases mouse early while safely on stone */
    const triggerEarlyDropReturn = (reason: string) => {
      const s = simRef.current;
      s.isGrabbed = false;
      s.overGoal = false;
      s.heroState = 'returning';
      s.mistakes += 1;
      s.errorFlash = 0.4;
      s.noticeText = reason;
      s.noticeTimer = 1.65;
      releasePointer();
      setCursorMode('default');
      dragDropAudio.playReset();
      spawnParticles(s.heroX, 0.55, s.heroZ, 0xfb7185, 12, 3.0, 2.4);
      syncHudFromSim();
    };

    const triggerStageClear = () => {
      const s = simRef.current;
      s.isGrabbed = false;
      s.heroState = 'grounded';
      s.phase = 'stage_clear';
      s.heroX = activeSpec.goal.x;
      s.heroY = 0;
      s.heroZ = activeSpec.goal.z;
      knight.root.position.set(s.heroX, 0, s.heroZ);
      releasePointer();

      const allStars = s.starsCollected >= activeSpec.stars.length;
      let earned = 1;
      if (s.mistakes === 0 && (allStars || s.runElapsedSec <= activeSpec.parTimeSec * 1.4)) {
        earned = 3;
      } else if (s.mistakes <= 1) {
        earned = 2;
      }
      s.earnedStars = earned;

      const completedSet = new Set(s.progress.completedStages);
      completedSet.add(activeSpec.id);
      const prevStars = s.progress.bestStars[activeSpec.id] ?? 0;
      const prevTime = s.progress.bestTimes[activeSpec.id];
      const roundedTime = Math.round(s.runElapsedSec * 10) / 10;

      s.progress = {
        completedStages: Array.from(completedSet),
        bestStars: {
          ...s.progress.bestStars,
          [activeSpec.id]: Math.max(prevStars, earned),
        },
        bestTimes: {
          ...s.progress.bestTimes,
          [activeSpec.id]: prevTime !== undefined ? Math.min(prevTime, roundedTime) : roundedTime,
        },
      };
      saveProgress(s.progress);
      setProgress({ ...s.progress });
      const nextStageId = Math.min(DRAG_STAGES.length, activeSpec.id + 1);
      setSelectedStageId(nextStageId);

      setCursorMode('default');
      dragDropAudio.playStageClear();
      spawnParticles(activeSpec.goal.x, 1.35, activeSpec.goal.z, 0xfde047, 32, 6.2, 5.4);
      spawnParticles(activeSpec.goal.x, 1.55, activeSpec.goal.z, 0x34d399, 22, 5.0, 4.5);

      if (s.tutorialStep !== 'none') {
        seenTutorialsRef.current.add(activeSpec.id);
        s.tutorialStep = 'none';
        setTutorialStep('none');
        setTutorialLayout(null);
      }

      syncHudFromSim();
      setPhase('stage_clear');
    };

    let lastHoverCheck = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const s = simRef.current;
      if (s.phase !== 'playing' || s.heroState !== 'grounded') return;

      const pt = getGroundDragPoint(e.clientX, e.clientY);
      _raycaster.layers.set(1);
      const proxyHits = _raycaster.intersectObject(knight.grabProxy, false);
      const closeEnough = pt !== null && Math.hypot(pt.x - s.heroX, pt.z - s.heroZ) <= 1.85;

      if (proxyHits.length > 0 || closeEnough) {
        s.isGrabbed = true;
        s.hasMovedThisRun = true;
        s.activePointerId = e.pointerId;
        try {
          domEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        if (pt) {
          s.dragTargetX = THREE.MathUtils.clamp(pt.x, -13, 13);
          s.dragTargetZ = THREE.MathUtils.clamp(pt.z, -9, 9);
        }
        setCursorMode('grabbing');
        dragDropAudio.playGrab();
        spawnParticles(s.heroX, 0.5, s.heroZ, 0xfde047, 10, 2.8, 2.2);
        if (s.tutorialStep === 'hover' || s.tutorialStep === 'grab') {
          s.tutorialStep = 'drag';
          setTutorialStep('drag');
        }
        syncHudFromSim();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;

      const pt = getGroundDragPoint(e.clientX, e.clientY);
      if (s.isGrabbed && pt) {
        s.dragTargetX = THREE.MathUtils.clamp(pt.x, -13, 13);
        s.dragTargetZ = THREE.MathUtils.clamp(pt.z, -9, 9);
        return;
      }

      const now = performance.now();
      if (s.heroState === 'grounded' && now - lastHoverCheck >= 32) {
        lastHoverCheck = now;
        const close = pt !== null && Math.hypot(pt.x - s.heroX, pt.z - s.heroZ) <= 1.85;
        setCursorMode(close ? 'grab' : 'default');
        if (s.tutorialStep === 'hover' && close) {
          s.tutorialStep = 'grab';
          setTutorialStep('grab');
        } else if (s.tutorialStep === 'grab' && !close) {
          s.tutorialStep = 'hover';
          setTutorialStep('hover');
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s.isGrabbed) return;
      if (s.activePointerId !== null && e.pointerId !== s.activePointerId) return;

      const distToGoal = Math.hypot(s.heroX - activeSpec.goal.x, s.heroZ - activeSpec.goal.z);
      if (distToGoal <= activeSpec.goal.radius + 0.28) {
        triggerStageClear();
      } else {
        triggerEarlyDropReturn('Giữ chuột kéo Hiệp Sĩ tới Đích!');
      }
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);

    // -----------------------------------------------------------------------
    // MAIN CONTINUOUS 3D SIMULATION LOOP
    // -----------------------------------------------------------------------
    let disposed = false;
    let frameId = 0;
    let prevTime = performance.now();
    let elapsedSec = 0;
    let hudAccum = 0;
    let tutSyncAccum = 0;
    let lastSig = '';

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

      // 1. Animate Shimmering Sea, Waterfalls, Shoreline Foam, Floating Motes & Obstacles
      if (currentWorld && dt > 0) {
        currentWorld.seaTex.offset.x = (elapsedSec * 0.026) % 1;
        currentWorld.seaTex.offset.y = (elapsedSec * 0.014) % 1;
        currentWorld.seaBumpTex.offset.x = -(elapsedSec * 0.018) % 1;
        currentWorld.seaBumpTex.offset.y = (elapsedSec * 0.022) % 1;
        currentWorld.waterfallTex.offset.y = (elapsedSec * 0.72) % 1;

        for (let i = 0; i < currentWorld.foamRings.length; i++) {
          const fr = currentWorld.foamRings[i];
          const baseSc = (fr.userData.baseScale as number) || 1;
          const ph = (fr.userData.phase as number) || 0;
          fr.scale.setScalar(baseSc * (1 + Math.sin(elapsedSec * 2.2 + ph) * 0.06));
        }

        // Floating luminous atmospheric motes
        for (let i = 0; i < currentWorld.moteSeeds.length; i++) {
          const m = currentWorld.moteSeeds[i];
          const my = ((m.y + elapsedSec * m.spd + 1.5) % 7.0) - 1.5;
          const mx = m.x + Math.sin(elapsedSec * 0.8 + m.phase) * 0.6;
          const mz = m.z + Math.cos(elapsedSec * 0.7 + m.phase) * 0.6;
          _moteDummy.position.set(mx, my, mz);
          _moteDummy.rotation.set(elapsedSec + m.phase, elapsedSec * 1.4, 0);
          const pulse = 0.65 + 0.45 * Math.sin(elapsedSec * 2.5 + m.phase);
          _moteDummy.scale.setScalar(pulse);
          _moteDummy.updateMatrix();
          currentWorld.motes.setMatrixAt(i, _moteDummy.matrix);
        }
        currentWorld.motes.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < currentWorld.clouds.length; i++) {
          const cl = currentWorld.clouds[i];
          cl.position.x += dt * (0.38 + (i % 3) * 0.12);
          if (cl.position.x > 32) cl.position.x = -32;
        }

        // Goal sanctuary crystal, beacon & warm PointLight
        const altar = currentWorld.goalAltar;
        altar.crystal.rotation.y = elapsedSec * 1.85;
        altar.crystal.position.y = 1.6 + Math.sin(elapsedSec * 2.8) * 0.16;
        if (s.overGoal) {
          altar.ringMat.color.setHex(0x34d399);
          altar.beaconMat.color.setHex(0x34d399);
          altar.beaconMat.opacity = 0.36;
          altar.pointLight.color.setHex(0x34d399);
          altar.pointLight.intensity = 6.5;
          altar.ringMesh.scale.setScalar(1.08 + Math.sin(elapsedSec * 11) * 0.08);
        } else {
          altar.ringMat.color.setHex(0xfde047);
          altar.beaconMat.color.setHex(0xfde047);
          altar.beaconMat.opacity = 0.17 + Math.sin(elapsedSec * 3.2) * 0.04;
          altar.pointLight.color.setHex(0xfde047);
          altar.pointLight.intensity = 4.4;
          altar.ringMesh.scale.setScalar(1.0 + Math.sin(elapsedSec * 3.2) * 0.04);
        }

        // Update sliding guardian gates
        for (let i = 0; i < currentWorld.slidingGateMeshes.length; i++) {
          const gm = currentWorld.slidingGateMeshes[i];
          const pos = evalGatePosition(gm.spec, elapsedSec);
          gm.group.position.x = pos.x;
          gm.group.position.z = pos.z;
        }

        // Update rotating rune-blade spinners
        for (let i = 0; i < currentWorld.spinnerMeshes.length; i++) {
          const sm = currentWorld.spinnerMeshes[i];
          sm.rotor.rotation.y = -(elapsedSec * sm.spec.speed + sm.spec.phase);
        }

        // Bob & spin uncollected golden star shards
        for (let i = 0; i < currentWorld.starMeshes.length; i++) {
          const st = currentWorld.starMeshes[i];
          if (st.collected) continue;
          st.group.rotation.y = elapsedSec * 2.2 + st.phase;
          st.group.position.y = st.baseY + Math.sin(elapsedSec * 3.4 + st.phase) * 0.14;
        }
      }

      // 2. Knight Grounded Movement, Gravity Fall-Into-Water Physics & Splash
      if (s.phase === 'playing' && dt > 0) {
        if (s.hasMovedThisRun) {
          s.runElapsedSec += dt;
        }
        if (s.noticeTimer > 0) {
          s.noticeTimer = Math.max(0, s.noticeTimer - dt);
        }

        const prevX = s.heroX;
        const prevZ = s.heroZ;

        if (s.heroState === 'tumbling') {
          // Grounded knockback bounce & roll across solid stone flagstones (NEVER falls through stone!)
          s.rollVy -= 24.0 * dt;
          s.heroX += s.rollVx * dt;
          s.heroZ += s.rollVz * dt;
          s.heroY += s.rollVy * dt;

          const stillOnStone = isPointOnSafePath(s.heroX, s.heroZ, activeSpec, 0.04);
          if (stillOnStone) {
            if (s.heroY <= 0) {
              s.heroY = 0;
              if (s.rollVy < -1.35) {
                s.rollVy = -s.rollVy * 0.42;
                dragDropAudio.playStoneRollThud();
                spawnParticles(s.heroX, 0.14, s.heroZ, 0xe2e8f0, 5, 2.2, 1.6, true, 7.5, 0.52);
              } else {
                s.rollVy = 0;
              }
              const friction = Math.exp(-2.65 * dt);
              s.rollVx *= friction;
              s.rollVz *= friction;
              if (Math.hypot(s.rollVx, s.rollVz) > 2.2 && Math.random() < dt * 11) {
                spawnParticles(s.heroX, 0.1, s.heroZ, 0xe2e8f0, 1, 1.2, 0.9, true, 5.5, 0.42);
              }
            }

            // Deflect cleanly off any second obstacle while tumbling on stone
            const bounceHit = checkObstacleHitDetailed(s.heroX, s.heroZ, 0.42, activeSpec, elapsedSec);
            if (bounceHit.hit) {
              s.heroX += bounceHit.nx * 0.12;
              s.heroZ += bounceHit.nz * 0.12;
              const dot = s.rollVx * bounceHit.nx + s.rollVz * bounceHit.nz;
              if (dot < 0) {
                s.rollVx -= 1.55 * dot * bounceHit.nx;
                s.rollVz -= 1.55 * dot * bounceHit.nz;
                dragDropAudio.playStoneRollThud();
              }
            }

            // If rolling comes to a halt safely on stone -> pause dazed briefly then respawn at start
            const rollSpeed = Math.hypot(s.rollVx, s.rollVz);
            if (rollSpeed < 0.38 && s.heroY <= 0.02 && Math.abs(s.rollVy) < 0.25) {
              s.heroY = 0;
              s.rollVx = 0;
              s.rollVy = 0;
              s.rollVz = 0;
              s.heroState = 'dazed';
              s.dazedTimer = 0.48;
            }
          } else {
            // Rolled past the stone edge -> tip over the ledge and plunge cleanly into the water!
            triggerFallIntoWater('Lăn ra rìa rơi xuống nước!', s.rollVx, s.rollVz, {
              alreadyCountedMistake: true,
              inheritSpeed: true,
              initVy: Math.min(1.5, s.rollVy),
            });
          }
        } else if (s.heroState === 'dazed') {
          s.heroY = 0;
          s.dazedTimer -= dt;
          if (s.dazedTimer <= 0) {
            respawnKnightAtStart(true);
          }
        } else if (s.heroState === 'falling') {
          // True 3D gravity acceleration down into the water below (never clips side of stone slab)
          s.fallVy -= 26.5 * dt;
          s.heroX += s.fallVx * dt;
          s.heroZ += s.fallVz * dt;
          s.heroY += s.fallVy * dt;

          // Anti-slab-clipping outward clearance while passing the stone edge depth
          if (s.heroY > -1.05 && isPointOnSafePath(s.heroX, s.heroZ, activeSpec, 0.14)) {
            const flen = Math.hypot(s.fallVx, s.fallVz);
            const fx = flen > 0.01 ? s.fallVx / flen : 0;
            const fz = flen > 0.01 ? s.fallVz / flen : 1;
            s.heroX += fx * 4.2 * dt;
            s.heroZ += fz * 4.2 * dt;
          }

          // Water impact splash check
          if (s.heroY <= WATER_SURFACE_Y) {
            s.heroY = WATER_SURFACE_Y - 0.3;
            s.heroState = 'submerged';
            s.submergeTimer = 0.52;
            s.cameraShake = 0.42;
            knight.root.visible = false;
            dragDropAudio.playWaterSplash();
            spawnWaterSplash(s.heroX, s.heroZ, activeSpec.biome);
          }
        } else if (s.heroState === 'submerged') {
          s.submergeTimer -= dt;
          if (s.submergeTimer <= 0) {
            respawnKnightAtStart(true);
          }
        } else if (s.heroState === 'returning') {
          s.heroX = THREE.MathUtils.damp(s.heroX, activeSpec.start.x, 12, dt);
          s.heroZ = THREE.MathUtils.damp(s.heroZ, activeSpec.start.z, 12, dt);
          s.heroY = 0;
          if (Math.hypot(s.heroX - activeSpec.start.x, s.heroZ - activeSpec.start.z) < 0.08) {
            s.heroX = activeSpec.start.x;
            s.heroZ = activeSpec.start.z;
            s.heroState = 'grounded';
          }
        } else if (s.isGrabbed) {
          // Anti-tunneling swept sub-stepped running along the stone path
          const dx = s.dragTargetX - s.heroX;
          const dz = s.dragTargetZ - s.heroZ;
          const dist = Math.hypot(dx, dz);
          const steps = Math.min(28, Math.max(1, Math.ceil(dist / 0.15)));

          let interrupted = false;
          for (let step = 1; step <= steps; step++) {
            const nx = prevX + (dx * step) / steps;
            const nz = prevZ + (dz * step) / steps;

            // Stepping off the stone ledge -> tumble & plunge into the water!
            if (!isPointOnSafePath(nx, nz, activeSpec, 0.16)) {
              s.heroX = nx;
              s.heroZ = nz;
              triggerFallIntoWater('Trượt viền rơi xuống nước!', dx, dz);
              interrupted = true;
              break;
            }

            // Colliding with an obstacle -> knocked backward & rolling on the stone floor!
            const hitInfo = checkObstacleHitDetailed(nx, nz, 0.44, activeSpec, elapsedSec);
            if (hitInfo.hit) {
              s.heroX = nx;
              s.heroZ = nz;
              triggerKnockbackTumble('Va vào vật cản — ngã lăn ra đất!', hitInfo.nx, hitInfo.nz);
              interrupted = true;
              break;
            }

            s.heroX = nx;
            s.heroZ = nz;
            s.heroY = 0;

            // Collect golden stars along the road
            if (currentWorld) {
              for (let k = 0; k < currentWorld.starMeshes.length; k++) {
                const st = currentWorld.starMeshes[k];
                if (!st.collected && Math.hypot(nx - st.x, nz - st.z) <= 0.96) {
                  st.collected = true;
                  st.group.visible = false;
                  s.starsCollected += 1;
                  dragDropAudio.playStarCollect(s.starsCollected - 1);
                  spawnParticles(st.x, 1.05, st.z, 0xfde047, 16, 4.0, 3.2);
                  syncHudFromSim();
                }
              }
            }
          }

          // Check standing obstacle sweep (moving gate or rotating blade hitting stationary Knight)
          if (!interrupted) {
            const standHit = checkObstacleHitDetailed(s.heroX, s.heroZ, 0.44, activeSpec, elapsedSec);
            if (standHit.hit) {
              triggerKnockbackTumble('Bị vật cản hất ngã lăn!', standHit.nx, standHit.nz);
              interrupted = true;
            }
          }

          if (!interrupted) {
            const nowOverGoal =
              Math.hypot(s.heroX - activeSpec.goal.x, s.heroZ - activeSpec.goal.z) <=
              activeSpec.goal.radius + 0.16;
            if (nowOverGoal && !s.overGoal) {
              dragDropAudio.playGoalHover();
            }
            if (nowOverGoal !== s.overGoal) {
              s.overGoal = nowOverGoal;
              syncHudFromSim();
            }
          }
        }

        s.vx = (s.heroX - prevX) / Math.max(0.004, dt);
        s.vz = (s.heroZ - prevZ) / Math.max(0.004, dt);
        knight.root.position.set(s.heroX, s.heroY, s.heroZ);

        // Sync live tutorial steps & 3D->2D spotlight projection
        if (s.tutorialStep !== 'none') {
          if (!s.isGrabbed && (s.tutorialStep === 'drag' || s.tutorialStep === 'release')) {
            s.tutorialStep = 'hover';
            setTutorialStep('hover');
          } else if (s.isGrabbed) {
            const desired: KnightTutorialStep = s.overGoal ? 'release' : 'drag';
            if (s.tutorialStep !== desired) {
              s.tutorialStep = desired;
              setTutorialStep(desired);
            }
          }

          tutSyncAccum += dt;
          if (tutSyncAccum >= 0.035 || !lastSig) {
            tutSyncAccum = 0;
            _projVec.set(s.heroX, Math.max(0, s.heroY) + 0.9, s.heroZ).project(camera);
            const kx = THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * lastW, 56, lastW - 56);
            const ky = THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 80, lastH - 56);

            _projVec.set(activeSpec.goal.x, 0.7, activeSpec.goal.z).project(camera);
            const gx = THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * lastW, 56, lastW - 56);
            const gy = THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 80, lastH - 56);

            const rKnight = Math.round(Math.max(58, Math.min(82, lastH * 0.11)));
            const rGoal = Math.round(Math.max(62, Math.min(88, lastH * 0.12)));

            const sig = `${s.tutorialStep}:${Math.round(kx / 2)}:${Math.round(ky / 2)}:${Math.round(
              gx / 2
            )}:${Math.round(gy / 2)}:${lastW}`;
            if (sig !== lastSig) {
              lastSig = sig;
              if (s.tutorialStep === 'hover' || s.tutorialStep === 'grab') {
                setTutorialLayout({
                  spotlights: [{ x: kx, y: ky, r: rKnight }],
                  vw: lastW,
                  vh: lastH,
                });
              } else if (s.tutorialStep === 'drag') {
                const dxG = gx - kx;
                const dyG = gy - ky;
                const dG = Math.hypot(dxG, dyG) || 1;
                setTutorialLayout({
                  spotlights: [
                    { x: gx, y: gy, r: rGoal, color: '#34d399' },
                    { x: kx, y: ky, r: rKnight - 10, color: '#fbbf24' },
                  ],
                  guideArrow:
                    dG > rKnight + rGoal + 16
                      ? {
                          fromX: kx + (dxG / dG) * (rKnight - 6),
                          fromY: ky + (dyG / dG) * (rKnight - 6),
                          toX: gx - (dxG / dG) * (rGoal + 6),
                          toY: gy - (dyG / dG) * (rGoal + 6),
                        }
                      : undefined,
                  vw: lastW,
                  vh: lastH,
                });
              } else {
                setTutorialLayout({
                  spotlights: [{ x: gx, y: gy, r: rGoal, color: '#34d399' }],
                  vw: lastW,
                  vh: lastH,
                });
              }
            }
          }
        } else {
          lastSig = '';
        }

        hudAccum += dt;
        if (hudAccum >= 0.12) {
          hudAccum = 0;
          syncHudFromSim();
        }
      }

      // 3. Knight Stride / Ground Roll / Dazed / Water-Fall Animation + Footstep Dust Puffs
      s.errorFlash = Math.max(0, s.errorFlash - dt * 1.4);
      s.cameraShake = Math.max(0, s.cameraShake - dt * 1.8);

      const animMode: KnightAnimMode =
        s.heroState === 'tumbling'
          ? 'tumbling'
          : s.heroState === 'dazed'
          ? 'dazed'
          : s.heroState === 'falling'
          ? 'falling'
          : 'grounded';

      const stepped = knight.updateAnimation(
        elapsedSec,
        dt || 0.016,
        s.isGrabbed,
        animMode,
        s.vx,
        s.vz,
        s.overGoal,
        s.errorFlash,
        s.heroY
      );

      if (stepped && s.phase === 'playing' && s.heroState === 'grounded' && s.isGrabbed) {
        s.stepAlt = !s.stepAlt;
        dragDropAudio.playFootstep(s.stepAlt);
        spawnParticles(s.heroX, 0.08, s.heroZ, 0xe2e8f0, 2, 1.0, 0.9, true, 4.5, 0.48);
      }

      if (s.cameraShake > 0.005) {
        camera.position.set(
          baseCamPos.x + (Math.random() - 0.5) * s.cameraShake * 0.72,
          baseCamPos.y + (Math.random() - 0.5) * s.cameraShake * 0.5,
          baseCamPos.z
        );
      } else {
        camera.position.copy(baseCamPos);
      }

      // 4. Update Particles & Water Splash Ripples
      const effDt = dt || 0.016;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.age += effDt;
        sp.vy -= sp.gravity * effDt;
        sp.mesh.position.x += sp.vx * effDt;
        sp.mesh.position.y += sp.vy * effDt;
        sp.mesh.position.z += sp.vz * effDt;
        sp.mesh.rotation.x += 5 * effDt;
        sp.mesh.rotation.y += 4 * effDt;
        const t = Math.min(1, sp.age / sp.maxAge);
        sp.mesh.scale.setScalar(Math.max(0.01, (1 - t) * sp.baseScale));
        sp.mat.opacity = 1 - t;
        if (t >= 1) {
          scene.remove(sp.mesh);
          sp.mat.dispose();
          sparks.splice(i, 1);
        }
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.age += effDt;
        const t = Math.min(1, rp.age / rp.maxAge);
        const eased = 1 - Math.pow(1 - t, 2.6);
        rp.mesh.scale.setScalar(0.5 + eased * rp.maxScale);
        rp.mat.opacity = (1 - t) * 0.9;
        if (t >= 1) {
          scene.remove(rp.mesh);
          rp.mat.dispose();
          ripples.splice(i, 1);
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
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      domEl.removeEventListener('webglcontextlost', onContextLost);

      sparks.forEach((sp) => {
        scene.remove(sp.mesh);
        sp.mat.dispose();
      });
      ripples.forEach((rp) => {
        scene.remove(rp.mesh);
        rp.mat.dispose();
      });
      sparkGeo.dispose();
      dropletGeo.dispose();
      rippleGeo.dispose();

      if (currentWorld) {
        scene.remove(currentWorld.root);
        currentWorld.dispose();
      }
      skyGeo.dispose();
      skyMat.dispose();
      Object.values(skyTextures).forEach((tex) => tex.dispose());
      envRT.dispose();
      renderer.dispose();
    };
  }, [syncHudFromSim]);

  const hasNextStage = hud.stageId < DRAG_STAGES.length;

  return (
    <GameCoach phase={phase} mouse="drag" step={tutorialStep}>
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
    >
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className={`absolute inset-0 w-full h-full ${
          cursorMode === 'grabbing'
            ? 'cursor-grabbing'
            : cursorMode === 'grab'
            ? 'cursor-grab'
            : 'cursor-default'
        }`}
      />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-amber-300 mb-2">Không thể khởi tạo đồ họa 3D</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            Trình duyệt hiện chưa hỗ trợ WebGL để hiển thị bản đồ 3D.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold"
          >
            Quay lại
          </button>
        </div>
      )}

      {/* TOP HUD BAR (hidden while full-screen World Map is active) */}
      {phase !== 'intro' && (
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-40 flex items-center justify-between gap-4 px-4 py-3">
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ← Thoát
          </button>
          <span className="hidden sm:inline-block font-bold text-sm tracking-wide text-amber-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] whitespace-nowrap">
            Hành Trình Hiệp Sĩ
          </span>
        </div>

        {(phase === 'playing' || phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-4 sm:gap-5 px-4 py-2 rounded-xl bg-slate-950/85 border border-white/15 shadow-lg">
            <div className="text-center">
              <div className="text-[10px] font-medium text-amber-300">Màn {hud.stageId}</div>
              <div className="text-xs font-bold text-white whitespace-nowrap max-w-[120px] truncate">
                {hud.stageTitle}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="text-center">
              <div className="text-[10px] font-medium text-slate-400">Ngôi sao</div>
              <div className="text-base font-extrabold text-amber-300 tabular-nums leading-tight">
                {hud.starsCollected}/{hud.starsTotal}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="text-center">
              <div className="text-[10px] font-medium text-slate-400">Thời gian</div>
              <div className="text-base font-extrabold text-white tabular-nums leading-tight">
                {hud.elapsedSec.toFixed(1)}s
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden sm:block" />

            <div className="text-center hidden sm:block">
              <div className="text-[10px] font-medium text-slate-400">Chạm lỗi</div>
              <div
                className={`text-base font-extrabold tabular-nums leading-tight ${
                  hud.mistakes === 0 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {hud.mistakes}
              </div>
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase === 'playing' && tutorialStep === 'none' && (
            <button
              type="button"
              onClick={handleOpenTutorial}
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-amber-400/35 text-xs font-semibold text-amber-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hướng dẫn
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? 'Âm: Tắt' : 'Âm: Bật'}
          </button>
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={handleTogglePause}
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-amber-200 hover:text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {phase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          )}
        </div>
      </header>
      )}

      {/* DIRECT IN-GAME SPOTLIGHT TUTORIAL */}
      {phase === 'playing' && tutorialStep !== 'none' && tutorialLayout && (
        <InGameSpotlightTutorial
          spotlights={tutorialLayout.spotlights}
          guideArrow={tutorialLayout.guideArrow}
          avoidZones={[
            {
              x: tutorialLayout.vw * 0.5,
              y: tutorialLayout.vh * 0.56,
              r: Math.round(tutorialLayout.vh * 0.22),
            },
          ]}
          preferredDock="top"
          viewportWidth={tutorialLayout.vw}
          viewportHeight={tutorialLayout.vh}
          gesture={
            tutorialStep === 'hover'
              ? 'move'
              : tutorialStep === 'release'
              ? 'left_release'
              : 'left_hold_drag'
          }
          title={
            tutorialStep === 'hover'
              ? 'Di chuyển chuột vào Hiệp Sĩ'
              : tutorialStep === 'grab'
              ? 'Nhấn GIỮ chuột trái vào đây!'
              : tutorialStep === 'drag'
              ? 'Giữ chuột kéo dọc cầu đá tới Đích'
              : 'Tới Đích rồi — Thả chuột trái!'
          }
          subtitle={
            tutorialStep === 'hover'
              ? 'Đưa con trỏ lên nhân vật Hiệp Sĩ trong vòng sáng'
              : tutorialStep === 'grab'
              ? 'Đè giữ nút chuột trái, đừng vội thả tay'
              : tutorialStep === 'drag'
              ? 'Đi giữa mặt cầu đá và ăn các ngôi sao vàng'
              : 'Nhả nút chuột trái ra để hoàn thành màn chơi'
          }
          stepIndex={
            tutorialStep === 'hover'
              ? 1
              : tutorialStep === 'grab'
              ? 2
              : tutorialStep === 'drag'
              ? 3
              : 4
          }
          totalSteps={4}
          accent={tutorialStep === 'release' ? 'emerald' : 'amber'}
          dimBackground={tutorialStep === 'hover' || tutorialStep === 'grab'}
          onSkip={handleSkipTutorial}
        />
      )}

      {/* HIGH-CONTRAST DARK BOTTOM GUIDANCE / NOTICE BAR DURING PLAY */}
      {phase === 'playing' && tutorialStep === 'none' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[92vw]">
          <div
            className={`px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold text-center whitespace-nowrap transition-colors shadow-[0_10px_28px_rgba(0,0,0,0.75)] ring-1 ring-white/15 ${
              hud.noticeText
                ? 'bg-rose-700 border-rose-300 text-white'
                : hud.overGoal
                ? 'bg-emerald-700 border-emerald-300 text-white'
                : 'bg-[#0b1120] border-amber-400 text-white'
            }`}
          >
            {hud.noticeText
              ? hud.noticeText
              : hud.overGoal
              ? 'Đã tới Đích — Thả chuột trái để hoàn thành!'
              : hud.isGrabbed
              ? 'Giữ chuột kéo Hiệp Sĩ trên đường đá — cẩn thận rơi xuống nước!'
              : 'Nhấn giữ chuột trái vào Hiệp Sĩ và kéo dọc đường đá tới Đích'}
          </div>
        </div>
      )}

      {/* INTERACTIVE 24-STAGE KNIGHT WORLD MAP */}
      {phase === 'intro' && (
        <KnightJourneyMap
          selectedStageId={selectedStageId}
          progress={progress}
          muted={muted}
          onToggleMute={handleToggleMute}
          onSelectStage={handleSelectIntroStage}
          onStartStage={handleStartStage}
          onResetProgress={handleResetProgress}
          onExit={onExit}
        />
      )}

      {/* PAUSED OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl p-6 text-center">
            <h2 className="text-2xl font-extrabold text-white mb-1">Tạm Dừng</h2>
            <p className="text-xs text-slate-400 mb-5">
              Màn {hud.stageId} · {hud.stageTitle}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Tiếp Tục
              </button>
              <button
                type="button"
                onClick={() => handleStartStage(hud.stageId)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Bản Đồ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR OVERLAY */}
      {phase === 'stage_clear' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-emerald-400/45 shadow-2xl p-6 text-center">
            <div className="text-amber-400 text-2xl tracking-widest mb-1">
              {'★'.repeat(hud.earnedStars)}
              <span className="text-slate-700">{'★'.repeat(3 - hud.earnedStars)}</span>
            </div>
            <p className="text-xs font-bold text-emerald-300 mb-0.5">
              Hoàn Thành Màn {hud.stageId}
            </p>
            <h2 className="text-2xl font-extrabold text-white mb-4">{hud.stageTitle}</h2>

            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Thời gian</div>
                <div className="text-lg font-extrabold text-white tabular-nums">
                  {hud.elapsedSec.toFixed(1)}s
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Sao</div>
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                  {hud.starsCollected}/{hud.starsTotal}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Chạm lỗi</div>
                <div
                  className={`text-lg font-extrabold tabular-nums ${
                    hud.mistakes === 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {hud.mistakes}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasNextStage ? (
                <button
                  type="button"
                  onClick={() => handleStartStage(hud.stageId + 1)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Màn {hud.stageId + 1} →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartStage(1)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Chơi Từ Đầu
                </button>
              )}
              <button
                type="button"
                onClick={() => handleStartStage(hud.stageId)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToIntro}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Bản Đồ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </GameCoach>
  );
};

export default PhoenixDragDropGame;
