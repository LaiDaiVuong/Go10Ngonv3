import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  DUAL_BIOME_ORDER,
  DUAL_BIOME_THEMES,
  DUAL_STAGES,
  DualBladeProgress,
  DualBiomeId,
  DualStageSpec,
  EnemyLane,
  EnemyTier,
  getStageById,
  loadDualBladeProgress,
  saveDualBladeProgress,
} from '../utils/dualBladeLevels';
import {
  CuteMonsterInstance,
  createArenaWorld,
  createContactShadowTexture,
  createDetailedStoneTextures,
  createDualSwordGuardianRig,
  createCuteMonsterSharedAssets,
  createSkyBackdropTexture,
  spawnCuteMonsterModel,
} from '../utils/dualBlade3DModels';
import { dualBladeAudio } from '../utils/dualBladeAudio';
import DualBladeMap from './DualBladeMap';
import {
  InGameSpotlightTutorial,
  TutorialCompleteToast,
  isMouseTutorialsSuppressed,
} from './MouseStageTutorial';

type DualTutorialStep = 'none' | 'approach_left' | 'slash_left' | 'approach_right' | 'slash_right';

interface DualBladeGameProps {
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
  wave: number;
  kills: number;
  targetsTotal: number;
  hp: number;
  maxHp: number;
  combo: number;
  score: number;
  earnedStars: number;
  accuracyPct: number;
}

interface FloatingMark {
  id: number;
  text: string;
  colorClass: string;
  leftPct: number;
  topPct: number;
}

const MAX_HP = 3;
const SPAWN_Z = -48;
const MIN_SPAWN_SPACING_Z = 18.5; // Guaranteed physical spacing between monsters!
const MELEE_CUE_Z = -7.8; // Floor ring lights up right as monster enters blade-timing window
const IMPACT_Z = 2.6;

// Reusable module-scope math objects (zero per-frame GC)
const _tmpVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _bladeBase = new THREE.Vector3();
const _bladeTip = new THREE.Vector3();
const _monsterCenter = new THREE.Vector3();

/** Exact squared distance from 3D point p to line segment [a, b] (zero allocation). */
function distSqPointToSegment(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const apz = p.z - a.z;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  let t = abLenSq > 1e-6 ? (apx * abx + apy * aby + apz * abz) / abLenSq : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = apx - abx * t;
  const dy = apy - aby * t;
  const dz = apz - abz * t;
  return dx * dx + dy * dy + dz * dz;
}

const DualBladeGame: React.FC<DualBladeGameProps> = ({ onExit }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const [progress, setProgress] = useState<DualBladeProgress>(() => loadDualBladeProgress());
  const progressRef = useRef<DualBladeProgress>(progress);
  progressRef.current = progress;

  const [selectedStageId, setSelectedStageId] = useState<number>(() =>
    Math.min(DUAL_STAGES.length, loadDualBladeProgress().highestUnlocked)
  );

  const [phase, setPhase] = useState<GamePhase>('intro');
  const [muted, setMuted] = useState(false);
  const [marks, setMarks] = useState<FloatingMark[]>([]);
  const [tutorialStep, setTutorialStep] = useState<DualTutorialStep>('none');
  const [tutorialSpot, setTutorialSpot] = useState<{
    x: number;
    y: number;
    r: number;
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
    wave: 1,
    kills: 0,
    targetsTotal: DUAL_STAGES[0].totalTargets,
    hp: MAX_HP,
    maxHp: MAX_HP,
    combo: 0,
    score: 0,
    earnedStars: 0,
    accuracyPct: 100,
  });

  const simRef = useRef({
    phase: 'intro' as GamePhase,
    playMode: 'endless' as PlayMode,
    stageSpec: DUAL_STAGES[0] as DualStageSpec,
    biomeId: 'citadel' as DualBiomeId,
    wave: 1,
    kills: 0,
    spawnedCount: 0,
    hp: MAX_HP,
    combo: 0,
    score: 0,
    hits: 0,
    attempts: 0,
    earnedStars: 0,
    spawnTimer: 0.6,
    cameraShake: 0,
    shatterTimer: 0,
    nextEnemyId: 1,
    lastSpawnLane: 'right' as EnemyLane,
    sameLaneStreak: 0,
    leftCd: 0,
    rightCd: 0,
    leftChopHit: false,
    rightChopHit: false,
    tutorialStep: 'none' as DualTutorialStep,
    tutorialEnemyId: -1,
    tutorialDelay: 0,
  });

  const engineHooksRef = useRef<{
    startRun: (mode: PlayMode, stageId: number, guided?: boolean) => void;
    startGuidedTutorial: () => void;
    applyBiome: (biome: DualBiomeId) => void;
    clearArenaEntities: () => void;
    handleActionClick: (isRight: boolean) => void;
  }>({
    startRun: () => {},
    startGuidedTutorial: () => {},
    applyBiome: () => {},
    clearArenaEntities: () => {},
    handleActionClick: () => {},
  });

  const pushMark = useCallback(
    (text: string, colorClass: string, leftPct: number, topPct: number) => {
      const id = ++markIdRef.current;
      const clampedX = Math.max(12, Math.min(88, leftPct));
      const clampedY = Math.max(16, Math.min(78, topPct));
      setMarks((prev) => [
        ...prev.slice(-4),
        { id, text, colorClass, leftPct: clampedX, topPct: clampedY },
      ]);
      window.setTimeout(() => {
        setMarks((prev) => prev.filter((m) => m.id !== id));
      }, 650);
    },
    []
  );

  const syncHud = useCallback(() => {
    const s = simRef.current;
    const acc = s.attempts > 0 ? Math.min(100, Math.round((s.hits / s.attempts) * 100)) : 100;
    setHud({
      playMode: s.playMode,
      stageId: s.stageSpec.id,
      wave: s.wave,
      kills: s.kills,
      targetsTotal: s.stageSpec.totalTargets,
      hp: s.hp,
      maxHp: MAX_HP,
      combo: s.combo,
      score: s.score,
      earnedStars: s.earnedStars,
      accuracyPct: acc,
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      dualBladeAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleStartEndless = useCallback(() => {
    const shouldGuide = !seenTutorialsRef.current.has(0) && !isMouseTutorialsSuppressed();
    engineHooksRef.current.startRun('endless', 1, shouldGuide);
  }, []);

  const handleOpenMap = useCallback(() => {
    simRef.current.tutorialStep = 'none';
    simRef.current.tutorialEnemyId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    simRef.current.phase = 'map';
    engineHooksRef.current.clearArenaEntities();
    setPhase('map');
  }, []);

  const handleSelectStageOnMap = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    const spec = getStageById(stageId);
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
    s.tutorialEnemyId = -1;
    s.tutorialDelay = 0;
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
    simRef.current.tutorialEnemyId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    simRef.current.phase = 'intro';
    engineHooksRef.current.clearArenaEntities();
    engineHooksRef.current.applyBiome('citadel');
    setPhase('intro');
  }, []);

  const handleResetProgress = useCallback(() => {
    seenTutorialsRef.current.clear();
    const cur = progressRef.current;
    const updated: DualBladeProgress = {
      ...cur,
      highestUnlocked: 1,
      completedStages: [],
      bestStars: {},
      bestScores: {},
    };
    progressRef.current = updated;
    setProgress(updated);
    saveDualBladeProgress(updated);
    setSelectedStageId(1);
    const firstSpec = getStageById(1);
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
    s.tutorialEnemyId = -1;
    setTutorialStep('none');
    setTutorialSpot(null);
    s.phase = 'endless_summary';
    engineHooksRef.current.clearArenaEntities();
    const cur = progressRef.current;
    const updated: DualBladeProgress = {
      ...cur,
      bestEndlessScore: Math.max(cur.bestEndlessScore, s.score),
      bestEndlessKills: Math.max(cur.bestEndlessKills, s.kills),
      bestEndlessWave: Math.max(cur.bestEndlessWave, s.wave),
    };
    setProgress(updated);
    saveDualBladeProgress(updated);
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
    renderer.toneMappingExposure = 0.74; // Calm, low-glare cinematic exposure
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
      DUAL_BIOME_THEMES.citadel.fogHex,
      DUAL_BIOME_THEMES.citadel.fogDensity
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.03);
    scene.environment = envRT.texture;
    (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.24;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(49, initW / initH, 0.2, 230);
    const baseCamPos = new THREE.Vector3(0, 7.6, 14.4);
    const baseLookAt = new THREE.Vector3(0, 2.7, -14);
    camera.position.copy(baseCamPos);
    camera.lookAt(baseLookAt);

    // Ultra-subtle low-glare Bloom on GPU (zero haze/washout)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let composerTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      composerTarget = new THREE.WebGLRenderTarget(initW, initH, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      composer = new EffectComposer(renderer, composerTarget);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.06, 0.14, 1.55);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Balanced, low-glare 3-Point Directional Rig + 2048px Shadows on GPU
    const hemiLight = new THREE.HemisphereLight(
      DUAL_BIOME_THEMES.citadel.hemiSkyHex,
      DUAL_BIOME_THEMES.citadel.hemiGroundHex,
      0.52
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(DUAL_BIOME_THEMES.citadel.keyLightHex, 1.18);
    keyLight.position.set(14, 26, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 96;
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(DUAL_BIOME_THEMES.citadel.rimLightHex, 0.46);
    rimLight.position.set(-14, 12, -30);
    scene.add(rimLight);

    // Pre-generate 1024px bump-mapped stone textures & biome sky backdrops
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const stoneTextures = createDetailedStoneTextures(0x525f73, maxAniso);
    const contactShadowTex = createContactShadowTexture();
    const skyTextures: Record<DualBiomeId, THREE.CanvasTexture> = {
      citadel: createSkyBackdropTexture(DUAL_BIOME_THEMES.citadel),
      mistwood: createSkyBackdropTexture(DUAL_BIOME_THEMES.mistwood),
      stormpeak: createSkyBackdropTexture(DUAL_BIOME_THEMES.stormpeak),
      volcano: createSkyBackdropTexture(DUAL_BIOME_THEMES.volcano),
    };
    scene.background = skyTextures.citadel;

    // Unified Ancient Stone Causeway & Twin Legendary Swords Bastion
    const arena = createArenaWorld(stoneTextures);
    scene.add(arena.root);

    const guardian = createDualSwordGuardianRig(stoneTextures, contactShadowTex, maxAniso);
    guardian.root.position.set(0, 0, 4.3);
    scene.add(guardian.root);

    const monsterAssets = createCuteMonsterSharedAssets(contactShadowTex);
    const activeEnemies: CuteMonsterInstance[] = [];

    // 3D Shatter Debris & Shockwave Ring VFX Pools
    const shardGeo = new THREE.OctahedronGeometry(0.21, 0);
    const plateShardGeo = new THREE.BoxGeometry(0.3, 0.13, 0.22);
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 18);

    interface Debris {
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      age: number;
      maxAge: number;
      baseScale: number;
    }
    interface ShockRing {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      maxAge: number;
      maxScale: number;
    }

    const debrisList: Debris[] = [];
    const ringList: ShockRing[] = [];

    const spawnShatterBurst = (
      pos: THREE.Vector3,
      colorHex: number,
      emissiveHex: number,
      count: number,
      speedMult = 1.0
    ) => {
      for (let i = 0; i < count; i++) {
        const isPlate = i % 3 === 0;
        const mat = new THREE.MeshStandardMaterial({
          color: isPlate ? 0x334155 : colorHex,
          emissive: isPlate ? 0x000000 : emissiveHex,
          emissiveIntensity: isPlate ? 0 : 0.45,
          roughness: 0.28,
          metalness: isPlate ? 0.86 : 0.5,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(isPlate ? plateShardGeo : shardGeo, mat);
        mesh.position.copy(pos);
        const theta = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.15) * Math.PI * 0.75;
        const spd = (4.6 + Math.random() * 6.8) * speedMult;
        const baseScale = 0.55 + Math.random() * 1.0;
        mesh.scale.setScalar(baseScale);
        scene.add(mesh);
        debrisList.push({
          mesh,
          mat,
          vx: Math.cos(theta) * Math.cos(elev) * spd,
          vy: Math.sin(elev) * spd + 3.2,
          vz: Math.sin(theta) * Math.cos(elev) * spd,
          rx: (Math.random() - 0.5) * 15,
          ry: (Math.random() - 0.5) * 15,
          age: 0,
          maxAge: 0.55 + Math.random() * 0.35,
          baseScale,
        });
      }
    };

    const spawnShockRing = (pos: THREE.Vector3, colorHex: number, maxScale = 3.0) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(0.35);
      scene.add(mesh);
      ringList.push({
        mesh,
        mat,
        age: 0,
        maxAge: 0.32,
        maxScale,
      });
    };

    const worldToScreenPct = (pos: THREE.Vector3): { leftPct: number; topPct: number } => {
      _projVec.copy(pos).project(camera);
      return {
        leftPct: ((_projVec.x + 1) * 0.5) * 100,
        topPct: ((1 - _projVec.y) * 0.5) * 100,
      };
    };

    const applyBiome = (biomeId: DualBiomeId) => {
      const theme = DUAL_BIOME_THEMES[biomeId];
      simRef.current.biomeId = biomeId;
      scene.background = skyTextures[biomeId];
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(theme.fogHex);
        scene.fog.density = theme.fogDensity;
      }
      keyLight.color.setHex(theme.keyLightHex);
      hemiLight.color.setHex(theme.hemiSkyHex);
      hemiLight.groundColor.setHex(theme.hemiGroundHex);
      rimLight.color.setHex(theme.rimLightHex);
      arena.applyTheme(theme);
    };

    const removeEnemyAt = (idx: number) => {
      const e = activeEnemies[idx];
      e.alive = false;
      scene.remove(e.group);
      e.dispose();
      activeEnemies.splice(idx, 1);
    };

    const clearArenaEntities = () => {
      while (activeEnemies.length > 0) {
        removeEnemyAt(activeEnemies.length - 1);
      }
    };

    const spawnOneEnemy = () => {
      const s = simRef.current;

      let lane: EnemyLane;
      if (s.sameLaneStreak >= 2) {
        lane = s.lastSpawnLane === 'left' ? 'right' : 'left';
      } else {
        lane =
          Math.random() < (s.playMode === 'stages' ? s.stageSpec.leftRatio : 0.5)
            ? 'left'
            : 'right';
      }
      if (lane === s.lastSpawnLane) s.sameLaneStreak += 1;
      else {
        s.lastSpawnLane = lane;
        s.sameLaneStreak = 1;
      }

      let tier: EnemyTier = 'raider';
      let speed = s.stageSpec.travelSpeed;
      let swayAmp = s.stageSpec.curveStrength;

      if (s.playMode === 'endless') {
        const w = s.wave;
        const eliteChance = w >= 4 ? Math.min(0.24, (w - 3) * 0.04) : 0;
        tier = Math.random() < eliteChance ? 'elite' : 'raider';
        speed = Math.min(11.4, 8.4 + (w - 1) * 0.28);
        swayAmp = Math.min(0.18, 0.08 + (w - 1) * 0.015);
      } else {
        tier = Math.random() < s.stageSpec.eliteRatio ? 'elite' : 'raider';
      }

      // Align monster cleanly along Left (-2.65) or Right (+2.65) greatsword blade plane so physical blade contact matches visuals!
      const offset = 2.65 + (Math.random() - 0.5) * 0.55;
      const baseX = lane === 'left' ? -offset : offset;
      const id = s.nextEnemyId++;

      const inst = spawnCuteMonsterModel(
        id,
        lane,
        tier,
        monsterAssets,
        baseX,
        SPAWN_Z,
        speed,
        swayAmp
      );
      scene.add(inst.group);
      activeEnemies.push(inst);
      s.spawnedCount += 1;
    };

    const spawnTutorialEnemy = (lane: EnemyLane, countTowardStage: boolean) => {
      const s = simRef.current;
      const baseX = lane === 'left' ? -2.65 : 2.65;
      const id = s.nextEnemyId++;
      const inst = spawnCuteMonsterModel(
        id,
        lane,
        'raider',
        monsterAssets,
        baseX,
        -22,
        13.5,
        0
      );
      scene.add(inst.group);
      activeEnemies.push(inst);
      if (countTowardStage) {
        s.spawnedCount += 1;
      }
      s.tutorialEnemyId = id;
      return inst;
    };

    const triggerStageClear = () => {
      const s = simRef.current;
      s.phase = 'stage_clear';
      clearArenaEntities();

      const stars = s.hp >= MAX_HP ? 3 : s.hp === 2 ? 2 : 1;
      s.earnedStars = stars;
      dualBladeAudio.playVictory();

      const cur = progressRef.current;
      const completed = cur.completedStages.includes(s.stageSpec.id)
        ? cur.completedStages
        : [...cur.completedStages, s.stageSpec.id];
      const nextUnlock = Math.min(
        DUAL_STAGES.length,
        Math.max(cur.highestUnlocked, s.stageSpec.id + 1)
      );
      const updated: DualBladeProgress = {
        ...cur,
        highestUnlocked: nextUnlock,
        completedStages: completed,
        bestStars: {
          ...cur.bestStars,
          [s.stageSpec.id]: Math.max(cur.bestStars[s.stageSpec.id] ?? 0, stars),
        },
        bestScores: {
          ...cur.bestScores,
          [s.stageSpec.id]: Math.max(cur.bestScores[s.stageSpec.id] ?? 0, s.score),
        },
      };
      setProgress(updated);
      saveDualBladeProgress(updated);
      syncHud();
      setPhase('stage_clear');
    };

    const triggerCitadelDamage = (impactPos: THREE.Vector3) => {
      const s = simRef.current;
      s.hp = Math.max(0, s.hp - 1);
      s.combo = 0;
      s.cameraShake = 1.0;
      guardian.triggerCoreDamage();
      spawnShatterBurst(impactPos, 0xef4444, 0x991b1b, 16, 1.15);
      spawnShockRing(impactPos, 0xe11d48, 4.0);

      if (s.hp <= 0) {
        dualBladeAudio.playCitadelHit(true);
        s.phase = 'shattering';
        s.shatterTimer = 1.05;
        guardian.coreCrystal.visible = false;
        spawnShatterBurst(_tmpVec.set(0, 2.38, 4.3), 0xeab308, 0xa16207, 26, 1.4);
        spawnShockRing(_tmpVec.set(0, 2.38, 4.3), 0xe11d48, 5.2);

        if (s.playMode === 'endless') {
          const cur = progressRef.current;
          const updated: DualBladeProgress = {
            ...cur,
            bestEndlessScore: Math.max(cur.bestEndlessScore, s.score),
            bestEndlessKills: Math.max(cur.bestEndlessKills, s.kills),
            bestEndlessWave: Math.max(cur.bestEndlessWave, s.wave),
          };
          setProgress(updated);
          saveDualBladeProgress(updated);
        }
        syncHud();
        setPhase('shattering');
      } else {
        dualBladeAudio.playCitadelHit(false);
        syncHud();
      }
    };

    const applyMeleeChopOnEnemy = (enemyIdx: number, isRight: boolean) => {
      const s = simRef.current;
      const target = activeEnemies[enemyIdx];
      if (!target || !target.alive) return;

      const strikePos = _tmpVec.set(target.group.position.x, 1.35, target.group.position.z);
      const screen = worldToScreenPct(strikePos);

      s.hits += 1;
      s.combo += 1;
      s.cameraShake = Math.max(s.cameraShake, 0.34);

      // Elite Monster 1st chop knocks off golden crown & bounces it back!
      if (target.hp > 1) {
        target.hp -= 1;
        if (target.crownGroup) target.crownGroup.visible = false;
        target.z = Math.max(SPAWN_Z + 6, target.z - 8.5);
        target.group.position.z = target.z;
        const pts = 75 + s.combo * 10;
        s.score += pts;
        dualBladeAudio.playArmorCrack();
        spawnShatterBurst(strikePos, 0xfacc15, 0xa16207, 14, 1.05);
        spawnShockRing(strikePos, 0xfacc15, 2.8);
        pushMark(`+${pts}`, 'text-amber-300', screen.leftPct, screen.topPct);
        syncHud();
        return;
      }

      // Cute Monster smashed by overhead greatsword cleave!
      const pts = (target.tier === 'elite' ? 160 : 100) + s.combo * 15;
      s.score += pts;
      s.kills += 1;

      if (isRight) {
        dualBladeAudio.playRightSwordSlash(s.combo);
        spawnShatterBurst(strikePos, 0x38bdf8, 0x0284c7, 18, 1.15);
        spawnShockRing(strikePos, 0x38bdf8, 3.2);
        pushMark(
          s.combo >= 3 ? `+${pts} x${s.combo}` : `+${pts}`,
          'text-sky-300',
          screen.leftPct,
          screen.topPct
        );
      } else {
        dualBladeAudio.playLeftSwordSlash(s.combo);
        spawnShatterBurst(strikePos, 0xfb7185, 0xbe123c, 18, 1.15);
        spawnShockRing(strikePos, 0xfb7185, 3.2);
        pushMark(
          s.combo >= 3 ? `+${pts} x${s.combo}` : `+${pts}`,
          'text-rose-300',
          screen.leftPct,
          screen.topPct
        );
      }

      const killedId = target.id;
      removeEnemyAt(enemyIdx);

      // Advance live interactive tutorial steps when the spotlighted monster is slain!
      if (killedId === s.tutorialEnemyId) {
        if (s.tutorialStep === 'slash_left' || s.tutorialStep === 'approach_left') {
          s.tutorialEnemyId = -1;
          s.tutorialDelay = 0.4;
          s.tutorialStep = 'approach_right';
          setTutorialStep('approach_right');
          setTutorialSpot(null);
        } else if (s.tutorialStep === 'slash_right' || s.tutorialStep === 'approach_right') {
          seenTutorialsRef.current.add(s.playMode === 'endless' ? 0 : s.stageSpec.id);
          s.tutorialEnemyId = -1;
          s.tutorialDelay = 0;
          s.tutorialStep = 'none';
          s.spawnTimer = 0.65;
          setTutorialStep('none');
          setTutorialSpot(null);
          showTutorialToast('Chém cực chuẩn! Bảo vệ cổng thành nhé!');
        }
      }

      if (s.playMode === 'endless') {
        const nextWave = Math.floor(s.kills / 10) + 1;
        if (nextWave > s.wave) {
          s.wave = nextWave;
          const nextBiome = DUAL_BIOME_ORDER[(nextWave - 1) % DUAL_BIOME_ORDER.length];
          applyBiome(nextBiome);
        }
      } else if (s.kills >= s.stageSpec.totalTargets && activeEnemies.length === 0) {
        triggerStageClear();
        return;
      }
      syncHud();
    };

    const startRun = (mode: PlayMode, stageId: number, guided = false) => {
      const s = simRef.current;
      clearArenaEntities();
      s.playMode = mode;
      s.stageSpec = getStageById(stageId);
      s.wave = 1;
      s.kills = 0;
      s.spawnedCount = 0;
      s.hp = MAX_HP;
      s.combo = 0;
      s.score = 0;
      s.hits = 0;
      s.attempts = 0;
      s.earnedStars = 0;
      s.spawnTimer = 0.35;
      s.cameraShake = 0;
      s.shatterTimer = 0;
      s.sameLaneStreak = 0;
      s.leftCd = 0;
      s.rightCd = 0;
      s.leftChopHit = false;
      s.rightChopHit = false;
      s.tutorialStep = 'none';
      s.tutorialEnemyId = -1;
      s.tutorialDelay = 0;
      s.phase = 'playing';

      guardian.coreCrystal.visible = true;
      applyBiome(mode === 'endless' ? 'citadel' : s.stageSpec.biome);

      if (guided) {
        s.tutorialStep = 'approach_left';
        spawnTutorialEnemy('left', mode === 'stages');
        setTutorialStep('approach_left');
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
      s.tutorialDelay = 0;
      s.tutorialStep = 'approach_left';
      // Pick an existing alive left enemy in front or spawn a guided practice one
      const existingLeft = activeEnemies.find((e) => e.alive && e.lane === 'left' && e.z < -2.4);
      if (existingLeft) {
        s.tutorialEnemyId = existingLeft.id;
      } else {
        const countToward =
          s.playMode === 'stages' && s.spawnedCount < s.stageSpec.totalTargets;
        spawnTutorialEnemy('left', countToward);
      }
      setTutorialStep('approach_left');
      setTutorialSpot(null);
    };

    /**
     * Initiates the Overhead Greatsword Ground-Slam animation.
     * Actual monster hit detection runs frame-by-frame against the real 3D animated blade!
     */
    const handleActionClick = (isRight: boolean) => {
      const s = simRef.current;
      if (s.phase !== 'playing') return;

      if (isRight && s.rightCd > 0) return;
      if (!isRight && s.leftCd > 0) return;

      s.attempts += 1;

      if (isRight) {
        s.rightCd = 0.56;
        s.rightChopHit = false;
        guardian.triggerRightChop();
        dualBladeAudio.playWhiff(true);
      } else {
        s.leftCd = 0.56;
        s.leftChopHit = false;
        guardian.triggerLeftChop();
        dualBladeAudio.playWhiff(false);
      }
      syncHud();
    };

    engineHooksRef.current = {
      startRun,
      startGuidedTutorial,
      applyBiome,
      clearArenaEntities,
      handleActionClick,
    };

    const onPointerDown = (e: PointerEvent) => {
      if (simRef.current.phase !== 'playing') return;
      if (e.button === 0 || e.button === 2) {
        e.preventDefault();
        handleActionClick(e.button === 2);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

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
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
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
      s.leftCd = Math.max(0, s.leftCd - dt);
      s.rightCd = Math.max(0, s.rightCd - dt);

      // Advance guardian swords FIRST so physical blade collision uses this frame's exact animated pose!
      const slamEvents = guardian.update(elapsed, dt, s.hp / MAX_HP);

      if (s.phase === 'playing') {
        const maxSim =
          s.playMode === 'endless'
            ? Math.min(3, 2 + Math.floor(s.wave / 4))
            : s.stageSpec.maxSimultaneous;
        const spawnInterval =
          s.playMode === 'endless'
            ? Math.max(1.55, 2.4 - (s.wave - 1) * 0.08)
            : s.stageSpec.spawnInterval;
        const canSpawnMore =
          s.playMode === 'endless' || s.spawnedCount < s.stageSpec.totalTargets;

        const isGuided = s.tutorialStep !== 'none';
        if (s.tutorialStep === 'approach_right' && s.tutorialEnemyId === -1) {
          s.tutorialDelay -= dt;
          if (s.tutorialDelay <= 0) {
            const countToward =
              s.playMode === 'stages' && s.spawnedCount < s.stageSpec.totalTargets;
            spawnTutorialEnemy('right', countToward);
          }
        }

        if (!isGuided && canSpawnMore && activeEnemies.length < maxSim) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            // Enforce guaranteed physical distance spacing so monsters stay well-separated!
            let spawnClear = true;
            for (let i = 0; i < activeEnemies.length; i++) {
              if (activeEnemies[i].z < SPAWN_Z + MIN_SPAWN_SPACING_Z) {
                spawnClear = false;
                break;
              }
            }
            if (spawnClear) {
              spawnOneEnemy();
              s.spawnTimer = spawnInterval * (0.9 + Math.random() * 0.25);
            }
          }
        }

        // 1. Advance & Animate Cute 3D Monsters
        for (let i = activeEnemies.length - 1; i >= 0; i--) {
          const e = activeEnemies[i];
          const isTutTarget = e.id === s.tutorialEnemyId;
          if (!isGuided) {
            e.z += e.speed * dt;
          } else if (isTutTarget && (s.tutorialStep === 'approach_left' || s.tutorialStep === 'approach_right')) {
            e.z += e.speed * dt;
            if (e.z >= -3.4) {
              e.z = -3.4;
              if (s.tutorialStep === 'approach_left') {
                s.leftCd = 0;
                s.tutorialStep = 'slash_left';
                setTutorialStep('slash_left');
              } else {
                s.rightCd = 0;
                s.tutorialStep = 'slash_right';
                setTutorialStep('slash_right');
              }
            }
          }
          const sway = Math.sin(elapsed * e.swayFreq + e.swayPhase) * e.swayAmp;
          const curX =
            e.lane === 'left'
              ? THREE.MathUtils.clamp(e.baseX + sway, -3.15, -2.15)
              : THREE.MathUtils.clamp(e.baseX + sway, 2.15, 3.15);

          e.group.position.set(curX, 0, e.z);

          const unitScale = e.tier === 'elite' ? 1.24 : 1.05;
          const hop = elapsed * (e.speed * 1.1) + e.hopPhase;
          const hopArc = Math.abs(Math.sin(hop));
          e.bodyGroup.position.y = hopArc * 0.42;
          const stretch = (hopArc - 0.35) * 0.14;
          e.bodyGroup.scale.set(
            unitScale * (1 - stretch * 0.65),
            unitScale * (1 + stretch),
            unitScale * (1 - stretch * 0.65)
          );
          e.bodyGroup.rotation.z = Math.sin(hop) * 0.085;

          e.leftFoot.rotation.x = Math.sin(hop) * 0.65;
          e.rightFoot.rotation.x = -Math.sin(hop) * 0.65;
          e.leftArm.rotation.x = Math.sin(hop * 1.2) * 0.55;
          e.rightArm.rotation.x = -Math.sin(hop * 1.2) * 0.55;

          if (e.lane === 'left') {
            e.leftEarOrWing.rotation.z = 1.05 + Math.sin(hop * 2.0) * 0.18;
            e.rightEarOrWing.rotation.z = -1.05 - Math.sin(hop * 2.0) * 0.18;
          } else {
            e.leftEarOrWing.rotation.y = 0.35 + Math.sin(hop * 2.2) * 0.45;
            e.rightEarOrWing.rotation.y = -0.35 - Math.sin(hop * 2.2) * 0.45;
          }

          e.tailGroup.rotation.y = Math.sin(hop * 1.8) * 0.42;

          if (e.crownGroup && e.crownGroup.visible) {
            e.crownGroup.rotation.y = Math.sin(elapsed * 3.0 + e.hopPhase) * 0.18;
          }

          // Floor ring gently lights up when the monster reaches blade-timing range
          const inCueRange = e.z >= MELEE_CUE_Z;
          e.readyRingMat.opacity = THREE.MathUtils.damp(
            e.readyRingMat.opacity,
            inCueRange ? 0.8 : 0,
            14,
            dt
          );
          if (inCueRange) {
            e.readyRing.scale.setScalar(unitScale * (1.0 + Math.sin(elapsed * 12) * 0.08));
          }

          if (e.wrongFlashTimer > 0) {
            e.wrongFlashTimer = Math.max(0, e.wrongFlashTimer - dt);
            e.group.position.x += Math.sin(elapsed * 55) * 0.16;
          }

          if (e.z >= IMPACT_Z) {
            const impactPos = new THREE.Vector3(curX, 1.35, e.z);
            removeEnemyAt(i);
            triggerCitadelDamage(impactPos);
            if (s.phase !== 'playing') break;
          }
        }

        // 2. Exact 3D Physical Blade-to-Monster Collision (synced 1:1 with the animated sword!)
        if (s.phase === 'playing') {
          const sides: EnemyLane[] = ['left', 'right'];
          for (let si = 0; si < sides.length; si++) {
            const side = sides[si];
            const isRight = side === 'right';
            const bladeState = guardian.getBladeState(side, _bladeBase, _bladeTip);

            if (bladeState.cleaving) {
              for (let i = activeEnemies.length - 1; i >= 0; i--) {
                const e = activeEnemies[i];
                if (!e.alive || e.lane !== side || e.lastHitChopId === bladeState.chopId) continue;

                const unitScale = e.tier === 'elite' ? 1.24 : 1.05;
                _monsterCenter.set(
                  e.group.position.x,
                  e.bodyGroup.position.y + 0.92 * unitScale,
                  e.group.position.z
                );
                const hitRadius = 0.94 * unitScale;
                const dSq = distSqPointToSegment(_monsterCenter, _bladeBase, _bladeTip);

                if (dSq <= hitRadius * hitRadius) {
                  e.lastHitChopId = bladeState.chopId;
                  if (isRight) s.rightChopHit = true;
                  else s.leftChopHit = true;
                  applyMeleeChopOnEnemy(i, isRight);
                  if (s.phase !== 'playing') break;
                }
              }
            }

            // 3. Exact Ground-Slam Touchdown VFX & Sound at the moment the blade hits the bridge!
            const justLanded = isRight ? slamEvents.rightJustLanded : slamEvents.leftJustLanded;
            if (justLanded && s.phase === 'playing') {
              s.cameraShake = Math.max(s.cameraShake, 0.22);
              const slamX = isRight ? 2.65 : -2.65;
              spawnShatterBurst(
                _tmpVec.set(slamX, 0.22, -3.2),
                isRight ? 0x7dd3fc : 0xfda4af,
                isRight ? 0x0369a1 : 0x9f1239,
                7,
                0.68
              );

              const didHit = isRight ? s.rightChopHit : s.leftChopHit;
              if (!didHit) {
                // Check if an opposite-side monster was right in front (wrong mouse button)
                let wrongTarget: CuteMonsterInstance | null = null;
                for (let j = 0; j < activeEnemies.length; j++) {
                  const e = activeEnemies[j];
                  if (e.alive && e.lane !== side && e.z >= MELEE_CUE_Z && e.z <= IMPACT_Z) {
                    if (!wrongTarget || e.z > wrongTarget.z) wrongTarget = e;
                  }
                }
                if (wrongTarget) {
                  s.combo = 0;
                  wrongTarget.wrongFlashTimer = 0.28;
                  dualBladeAudio.playWrongButton();
                  const pos = _tmpVec.set(
                    wrongTarget.group.position.x,
                    1.45,
                    wrongTarget.group.position.z
                  );
                  const screen = worldToScreenPct(pos);
                  spawnShockRing(pos, 0xfbbf24, 1.8);
                  pushMark('✕', 'text-amber-300', screen.leftPct, screen.topPct);
                  syncHud();
                } else {
                  dualBladeAudio.playGroundSlam(isRight);
                }
              }
            }

            if (s.phase !== 'playing') break;
          }
        }

        if (
          s.phase === 'playing' &&
          s.playMode === 'stages' &&
          s.spawnedCount >= s.stageSpec.totalTargets &&
          activeEnemies.length === 0
        ) {
          triggerStageClear();
        }
      } else if (s.phase === 'shattering') {
        s.shatterTimer = Math.max(0, s.shatterTimer - dt);
        if (s.shatterTimer <= 0) {
          clearArenaEntities();
          s.phase = 'game_over';
          setPhase('game_over');
        }
      }

      // Update shatter debris
      for (let i = debrisList.length - 1; i >= 0; i--) {
        const d = debrisList[i];
        d.age += dt;
        d.vy -= 13.5 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y = Math.max(0.08, d.mesh.position.y + d.vy * dt);
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        const p = Math.min(1, d.age / d.maxAge);
        d.mat.opacity = 1 - p;
        d.mesh.scale.setScalar(Math.max(0.01, d.baseScale * (1 - p * 0.65)));
        if (p >= 1) {
          scene.remove(d.mesh);
          d.mat.dispose();
          debrisList.splice(i, 1);
        }
      }

      // Update shockwave rings
      for (let i = ringList.length - 1; i >= 0; i--) {
        const r = ringList[i];
        r.age += dt;
        const p = Math.min(1, r.age / r.maxAge);
        const eased = 1 - Math.pow(1 - p, 3);
        r.mesh.scale.setScalar(0.35 + eased * r.maxScale);
        r.mesh.lookAt(camera.position);
        r.mat.opacity = (1 - p) * 0.72;
        if (p >= 1) {
          scene.remove(r.mesh);
          r.mat.dispose();
          ringList.splice(i, 1);
        }
      }

      s.cameraShake = Math.max(0, s.cameraShake - dt * 2.8);
      const sx = s.cameraShake > 0.01 ? (Math.random() - 0.5) * s.cameraShake * 0.45 : 0;
      const sy = s.cameraShake > 0.01 ? (Math.random() - 0.5) * s.cameraShake * 0.45 : 0;
      const idleX = s.phase === 'intro' ? Math.sin(elapsed * 0.45) * 0.85 : 0;
      camera.position.set(baseCamPos.x + idleX + sx, baseCamPos.y + sy, baseCamPos.z);
      camera.lookAt(baseLookAt);
      camera.updateMatrixWorld();

      // Project frozen tutorial monster to screen coordinates for live spotlight coaching
      if (
        s.phase === 'playing' &&
        (s.tutorialStep === 'slash_left' || s.tutorialStep === 'slash_right') &&
        lastW > 0 &&
        lastH > 0
      ) {
        const tutEnemy = activeEnemies.find((en) => en.alive && en.id === s.tutorialEnemyId);
        if (tutEnemy) {
          if (now - lastSpotEmit >= 32) {
            lastSpotEmit = now;
            _projVec
              .set(tutEnemy.group.position.x, 1.25, tutEnemy.group.position.z)
              .project(camera);
            const px = Math.round(
              THREE.MathUtils.clamp(((_projVec.x + 1) * 0.5) * lastW, 88, lastW - 88)
            );
            const py = Math.round(
              THREE.MathUtils.clamp(((1 - _projVec.y) * 0.5) * lastH, 108, lastH - 96)
            );
            const r = Math.round(THREE.MathUtils.clamp(lastH * 0.16, 76, 114));
            const sig = `${px},${py},${r},${lastW},${lastH},${s.tutorialStep}`;
            if (sig !== lastSpotSig) {
              lastSpotSig = sig;
              setTutorialSpot({ x: px, y: py, r, vw: lastW, vh: lastH });
            }
          }
        }
      } else if (lastSpotSig !== '') {
        lastSpotSig = '';
        setTutorialSpot(null);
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
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('contextmenu', onContextMenu);

      clearArenaEntities();
      debrisList.forEach((d) => {
        scene.remove(d.mesh);
        d.mat.dispose();
      });
      ringList.forEach((r) => {
        scene.remove(r.mesh);
        r.mat.dispose();
      });
      shardGeo.dispose();
      plateShardGeo.dispose();
      ringGeo.dispose();
      monsterAssets.dispose();
      guardian.dispose();
      arena.dispose();
      stoneTextures.dispose();
      contactShadowTex.dispose();
      Object.values(skyTextures).forEach((t) => t.dispose());
      if (composer) composer.dispose();
      if (composerTarget) composerTarget.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [syncHud, pushMark, showTutorialToast]);

  const totalEarnedStars = (Object.values(progress.bestStars) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const maxPossibleStars = DUAL_STAGES.length * 3;
  const hasNextStage = hud.stageId < DUAL_STAGES.length;
  const stagePct =
    hud.targetsTotal > 0 ? Math.min(100, Math.round((hud.kills / hud.targetsTotal) * 100)) : 0;

  return (
    <GameCoach phase={phase} mouse="blade" step={tutorialStep}>
    <div
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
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

        {(phase === 'playing' || phase === 'paused' || phase === 'shattering') && (
          <div className="pointer-events-auto flex items-center gap-3.5 sm:gap-5 px-4 py-1.5 rounded-xl bg-slate-950/85 border border-white/15 shadow-lg text-sm font-extrabold tabular-nums">
            <span className="text-amber-300 whitespace-nowrap">
              {hud.playMode === 'endless' ? `∞ W${hud.wave}` : `Ải ${hud.stageId}`}
            </span>

            <span className="h-4 w-px bg-white/10" />

            <span className="text-white whitespace-nowrap">
              {hud.playMode === 'endless'
                ? `${hud.kills}`
                : `${hud.kills}/${hud.targetsTotal}`}
            </span>

            <span className="h-4 w-px bg-white/10" />

            <span className="flex items-center gap-0.5 text-base leading-none" aria-label="Mạng">
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <span key={idx} className={idx < hud.hp ? 'text-rose-400' : 'text-slate-700'}>
                  ♥
                </span>
              ))}
            </span>

            {hud.combo >= 2 && (
              <>
                <span className="h-4 w-px bg-white/10 hidden sm:inline-block" />
                <span className="hidden sm:inline text-sky-300">x{hud.combo}</span>
              </>
            )}

            <span className="h-4 w-px bg-white/10 hidden sm:inline-block" />

            <span className="hidden sm:inline text-amber-300">{hud.score}</span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase === 'playing' && tutorialStep === 'none' && (
            <button
              type="button"
              onClick={handleOpenTutorial}
              className="px-3 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-amber-400/35 text-xs font-semibold text-amber-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-amber-200 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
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

      {/* DIRECT IN-GAME SPOTLIGHT TUTORIAL (Blur surroundings, spotlight Left/Right monster + blinking mouse button) */}
      {phase === 'playing' &&
        (tutorialStep === 'slash_left' || tutorialStep === 'slash_right') &&
        tutorialSpot && (
          <InGameSpotlightTutorial
            spotlights={[{ x: tutorialSpot.x, y: tutorialSpot.y, r: tutorialSpot.r }]}
            avoidZones={[
              {
                x: tutorialSpot.vw * 0.5,
                y: tutorialSpot.vh * 0.78,
                r: Math.round(tutorialSpot.vh * 0.22),
              },
            ]}
            preferredDock="top"
            viewportWidth={tutorialSpot.vw}
            viewportHeight={tutorialSpot.vh}
            gesture={tutorialStep === 'slash_left' ? 'left_click' : 'right_click'}
            title={
              tutorialStep === 'slash_left'
                ? 'Quái bên TRÁI — Nhấn chuột trái!'
                : 'Quái bên PHẢI — Nhấn chuột phải!'
            }
            subtitle={
              tutorialStep === 'slash_left'
                ? 'Bấm nút chuột trái nhấp nháy để vung kiếm trái chém quái'
                : 'Bấm nút chuột phải nhấp nháy để vung kiếm phải chém quái'
            }
            stepIndex={tutorialStep === 'slash_left' ? 1 : 2}
            totalSteps={2}
            accent={tutorialStep === 'slash_left' ? 'rose' : 'cyan'}
            onSkip={handleSkipTutorial}
          />
        )}

      {tutorialToast && <TutorialCompleteToast message={tutorialToast} accent="rose" />}

      {/* FLOATING SCORE / HIT MARKS */}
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

      {/* MINIMAL LEFT-SWORD / RIGHT-SWORD ICON BAR */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
          {hud.playMode === 'stages' && (
            <div className="w-52 sm:w-64 h-1.5 rounded-full bg-slate-950/85 border border-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-400 via-amber-300 to-sky-400 transition-[width] duration-150"
                style={{ width: `${stagePct}%` }}
              />
            </div>
          )}

          <div className="flex items-center gap-4 px-3.5 py-1.5 rounded-xl bg-slate-950/85 border border-white/12 text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-rose-400">
              <svg width="16" height="20" viewBox="0 0 18 22" fill="none">
                <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
                <path d="M9 1.5 V9.5 H1.5 V9 A7.5 7.5 0 0 1 9 1.5 Z" fill="#f43f5e" />
                <line x1="9" y1="1.5" x2="9" y2="9.5" stroke="#94a3b8" strokeWidth="1.3" />
                <line x1="1.5" y1="9.5" x2="16.5" y2="9.5" stroke="#94a3b8" strokeWidth="1.3" />
              </svg>
              ⚔
            </span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="flex items-center gap-1.5 text-sky-300">
              ⚔
              <svg width="16" height="20" viewBox="0 0 18 22" fill="none">
                <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
                <path d="M9 1.5 V9.5 H16.5 V9 A7.5 7.5 0 0 0 9 1.5 Z" fill="#38bdf8" />
                <line x1="9" y1="1.5" x2="9" y2="9.5" stroke="#94a3b8" strokeWidth="1.3" />
                <line x1="1.5" y1="9.5" x2="16.5" y2="9.5" stroke="#94a3b8" strokeWidth="1.3" />
              </svg>
            </span>
          </div>
        </div>
      )}

      {/* INTRO 2-CHOICE MENU (SURVIVAL FIRST!) */}
      {phase === 'intro' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#0a1220]/94 border border-amber-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-5">
              Song Kiếm Hộ Thành
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {/* MODE 1: VÔ TẬN SINH TỒN (FIRST) */}
              <button
                type="button"
                onClick={handleStartEndless}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#20141c]/95 hover:bg-[#2c1a24] border border-rose-400/45 hover:border-amber-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-amber-300">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-white group-hover:text-amber-200 transition-colors">
                  Vô Tận Sinh Tồn
                </h2>
                <span className="text-xs font-bold text-amber-300 tabular-nums">
                  {progress.bestEndlessScore > 0
                    ? `W${progress.bestEndlessWave} · ${progress.bestEndlessScore}`
                    : '∞'}
                </span>
              </button>

              {/* MODE 2: CHINH PHỤC BẢN ĐỒ */}
              <button
                type="button"
                onClick={handleOpenMap}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#0b1f36]/95 hover:bg-[#102b4a] border border-sky-400/45 hover:border-sky-300 px-5 py-6 shadow-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                <div className="w-12 h-12 rounded-xl bg-sky-400/15 border border-sky-300/35 flex items-center justify-center text-sky-300">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                    <line x1="9" y1="3" x2="9" y2="18" />
                    <line x1="15" y1="6" x2="15" y2="21" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-white group-hover:text-sky-200 transition-colors">
                  Chinh Phục Bản Đồ
                </h2>
                <span className="text-xs font-bold text-slate-300 tabular-nums">
                  <strong className="text-sky-300">
                    {progress.completedStages.length}/{DUAL_STAGES.length}
                  </strong>{' '}
                  ·{' '}
                  <strong className="text-amber-300">
                    {totalEarnedStars}/{maxPossibleStars} ★
                  </strong>
                </span>
              </button>
            </div>

            <div className="inline-flex items-center gap-4 px-4 py-1.5 rounded-xl bg-slate-900/90 border border-white/10 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-rose-400">
                <svg width="15" height="19" viewBox="0 0 18 22" fill="none">
                  <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
                  <path d="M9 1.5 V9.5 H1.5 V9 A7.5 7.5 0 0 1 9 1.5 Z" fill="#f43f5e" />
                </svg>
                Bên Trái
              </span>
              <span className="h-3.5 w-px bg-white/15" />
              <span className="flex items-center gap-1.5 text-sky-300">
                Bên Phải
                <svg width="15" height="19" viewBox="0 0 18 22" fill="none">
                  <rect x="1.5" y="1.5" width="15" height="19" rx="7.5" stroke="#94a3b8" strokeWidth="1.5" />
                  <path d="M9 1.5 V9.5 H16.5 V9 A7.5 7.5 0 0 0 9 1.5 Z" fill="#38bdf8" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE CAMPAIGN MAP OVERLAY */}
      {phase === 'map' && (
        <DualBladeMap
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
          <div className="w-full max-w-[260px] rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl p-5 text-center">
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
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/25 text-sky-200 font-semibold text-sm transition-colors cursor-pointer"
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
                <div className="text-base font-extrabold text-white tabular-nums">W{hud.wave}</div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-sky-300 tabular-nums">
                  {hud.accuracyPct}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-amber-300 tabular-nums">
                  {hud.score}
                </div>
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
          <div className="w-full max-w-xs rounded-2xl bg-slate-950/95 border border-sky-400/45 shadow-2xl p-6 text-center">
            <div className="text-amber-400 text-2xl tracking-widest mb-1">
              {'★'.repeat(hud.earnedStars)}
              <span className="text-slate-700">{'★'.repeat(3 - hud.earnedStars)}</span>
            </div>
            <h2 className="text-xl font-extrabold text-white mb-4">Ải {hud.stageId}</h2>
            <div className="grid grid-cols-2 gap-2 mb-5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-lg font-extrabold text-sky-300 tabular-nums">
                  {hud.accuracyPct}%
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
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/25 text-sky-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Bản Đồ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {phase === 'game_over' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#12070c]/95 border border-rose-500/55 shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6 text-center">
            <h2 className="text-2xl font-black uppercase tracking-wider text-rose-400 mb-4">
              GAME OVER
            </h2>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-white tabular-nums">
                  {hud.playMode === 'endless' ? `W${hud.wave}` : `${stagePct}%`}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5">
                <div className="text-base font-extrabold text-sky-300 tabular-nums">
                  {hud.accuracyPct}%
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
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/25 text-sky-200 font-semibold text-sm transition-colors cursor-pointer"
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

export default DualBladeGame;
