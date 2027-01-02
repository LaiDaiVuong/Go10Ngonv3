import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildArcheryRangeEnvironment,
  createArcheryTargetRig,
  createArrowBoltMesh,
  createCrossbowRig,
  createFieldGrassTexture,
  createStrawTexture,
  createTargetFaceTexture,
  createWoodTexture,
  TargetVisualParts,
} from '../utils/crossbow3DModels';
import { crossbowAudio } from '../utils/crossbowAudio';
import { CrossbowMode, CrossbowModeSwitcher } from './CrossbowModeBar';

interface CrossbowClickSpeedGameProps {
  onExit: () => void;
  activeMode?: CrossbowMode;
  onChangeMode?: (mode: CrossbowMode) => void;
}

type DifficultyKey = 'easy' | 'normal' | 'hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';
type HitTier = 'bullseye' | 'inner' | 'mid' | 'outer';

interface DifficultyConfig {
  key: DifficultyKey;
  label: string;
  subtitle: string;
  durationSec: number;
  maxTargets: number;
  targetRadius: number;
  targetLifetimeSec: number;
  movingChance: number;
  moveSpeed: number;
  goldenChance: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  easy: {
    key: 'easy',
    label: 'Dễ',
    subtitle: '60 giây · Bia lớn · Đứng yên',
    durationSec: 60,
    maxTargets: 2,
    targetRadius: 1.24,
    targetLifetimeSec: 6.5,
    movingChance: 0,
    moveSpeed: 0,
    goldenChance: 0.14,
  },
  normal: {
    key: 'normal',
    label: 'Thường',
    subtitle: '45 giây · Chuẩn Click Speed',
    durationSec: 45,
    maxTargets: 3,
    targetRadius: 0.96,
    targetLifetimeSec: 4.6,
    movingChance: 0.18,
    moveSpeed: 1.8,
    goldenChance: 0.15,
  },
  hard: {
    key: 'hard',
    label: 'Khó',
    subtitle: '45 giây · Bia nhỏ & di chuyển',
    durationSec: 45,
    maxTargets: 3,
    targetRadius: 0.78,
    targetLifetimeSec: 3.5,
    movingChance: 0.48,
    moveSpeed: 3.0,
    goldenChance: 0.18,
  },
};

const STORAGE_BEST_KEY = 'mouse_crossbow_clickspeed_best_v1';

interface HudState {
  score: number;
  timeLeft: number;
  hits: number;
  misses: number;
  bullseyes: number;
  combo: number;
  maxCombo: number;
  avgReactionMs: number;
  hitsPerSec: number;
  accuracy: number;
  isNewBest: boolean;
}

interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  isBullseye: boolean;
}

// Active 3D target entity in the range
interface ActiveTarget {
  id: number;
  parts: TargetVisualParts;
  radius: number;
  golden: boolean;
  baseX: number;
  z: number;
  spawnedAt: number;
  age: number;
  maxAge: number;
  state: 'rising' | 'active' | 'hit' | 'dropping';
  hingeAngle: number; // Math.PI/2 = flat on ground, 0 = upright
  hingeVel: number;
  hitTimer: number;
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
  hovered: boolean;
}

// Flying 3D crossbow bolt
interface FlyingBolt {
  mesh: THREE.Group;
  trailMesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  arcHeight: number;
  elapsed: number;
  duration: number;
  hitInfo: {
    target: ActiveTarget;
    localHitPos: THREE.Vector3;
    tier: HitTier;
    points: number;
    comboAtHit: number;
    golden: boolean;
    screenX: number;
    screenY: number;
  } | null;
}

// Embedded stuck arrow quivering on target or ground/backstop
interface StuckBolt {
  mesh: THREE.Group;
  age: number;
  maxAge: number;
  baseRotX: number;
  baseRotY: number;
  quiverAmp: number;
  attachedToTarget: boolean;
}

// 3D particle burst (wood splinters, gold bullseye sparks, dust)
interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVy: number;
  age: number;
  maxAge: number;
  gravity: number;
}

// 3D expanding shockwave impact ring
interface ImpactRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

// Reusable module-scope math objects (Zero GC inside render loop)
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
const _unitZ = new THREE.Vector3(0, 0, 1);

function loadBestScores(): Record<DifficultyKey, number> {
  try {
    const raw = localStorage.getItem(STORAGE_BEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        easy: Number(parsed.easy) || 0,
        normal: Number(parsed.normal) || 0,
        hard: Number(parsed.hard) || 0,
      };
    }
  } catch {
    // ignore storage failures
  }
  return { easy: 0, normal: 0, hard: 0 };
}

function saveBestScores(scores: Record<DifficultyKey, number>) {
  try {
    localStorage.setItem(STORAGE_BEST_KEY, JSON.stringify(scores));
  } catch {
    // ignore storage failures
  }
}

const CrossbowClickSpeedGame: React.FC<CrossbowClickSpeedGameProps> = ({
  onExit,
  activeMode = 'click_speed',
  onChangeMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const crosshairRef = useRef<HTMLDivElement | null>(null);

  const [difficulty, setDifficulty] = useState<DifficultyKey>('normal');
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [muted, setMuted] = useState(false);
  const [bestScores, setBestScores] = useState<Record<DifficultyKey, number>>(loadBestScores);
  const [webglError, setWebglError] = useState(false);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [hud, setHud] = useState<HudState>({
    score: 0,
    timeLeft: DIFFICULTIES.normal.durationSec,
    hits: 0,
    misses: 0,
    bullseyes: 0,
    combo: 0,
    maxCombo: 0,
    avgReactionMs: 0,
    hitsPerSec: 0,
    accuracy: 100,
    isNewBest: false,
  });

  // Mutable simulation ref shared between React handlers and the Three.js loop
  const simRef = useRef({
    phase: 'menu' as GamePhase,
    difficulty: 'normal' as DifficultyKey,
    score: 0,
    timeLeft: DIFFICULTIES.normal.durationSec,
    elapsedPlaying: 0,
    hits: 0,
    misses: 0,
    bullseyes: 0,
    combo: 0,
    maxCombo: 0,
    reactionSumMs: 0,
    reactionCount: 0,
    lastCountdownSec: -1,
    nextId: 1,
    bestScores: loadBestScores(),
    // Crossbow animation state
    aimWorld: new THREE.Vector3(0, 1.8, -15),
    smoothAimWorld: new THREE.Vector3(0, 1.8, -15),
    recoilZ: 0,
    recoilPitch: 0,
    fovKick: 0,
    drawProgress: 1,
    reloadTimer: 0,
    pointerInside: false,
    hoveringTarget: false,
    crosshairPulse: 0,
    spawnDelay: 0,
    // Callbacks bound once Three scene initializes
    startMatchFn: null as ((diff: DifficultyKey) => void) | null,
    resetToMenuFn: null as (() => void) | null,
  });

  const pushCallout = useCallback(
    (x: number, y: number, text: string, color: string, isBullseye: boolean, subtext?: string) => {
      const id = Date.now() + Math.random();
      setCallouts((prev) => [...prev.slice(-7), { id, x, y, text, subtext, color, isBullseye }]);
      window.setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 780);
    },
    []
  );

  const syncHudFromSim = useCallback((isNewBest = false) => {
    const s = simRef.current;
    const totalShots = s.hits + s.misses;
    const accuracy = totalShots > 0 ? Math.round((s.hits / totalShots) * 100) : 100;
    const avgReactionMs = s.reactionCount > 0 ? Math.round(s.reactionSumMs / s.reactionCount) : 0;
    const hitsPerSec =
      s.elapsedPlaying > 0.25 ? Number((s.hits / s.elapsedPlaying).toFixed(2)) : 0;

    setHud({
      score: s.score,
      timeLeft: Math.max(0, s.timeLeft),
      hits: s.hits,
      misses: s.misses,
      bullseyes: s.bullseyes,
      combo: s.combo,
      maxCombo: s.maxCombo,
      avgReactionMs,
      hitsPerSec,
      accuracy,
      isNewBest,
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      crossbowAudio.muted = next;
      return next;
    });
  }, []);

  const handleStartGame = useCallback(
    (diffOverride?: DifficultyKey) => {
      const chosen = diffOverride ?? difficulty;
      setDifficulty(chosen);
      simRef.current.difficulty = chosen;
      simRef.current.phase = 'playing';
      setPhase('playing');
      simRef.current.startMatchFn?.(chosen);
    },
    [difficulty]
  );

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

  const handleBackToDifficultyMenu = useCallback(() => {
    simRef.current.phase = 'menu';
    setPhase('menu');
    simRef.current.resetToMenuFn?.();
  }, []);

  // ESC shortcut to pause / resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleTogglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePause]);

  // -------------------------------------------------------------------------
  // THREE.JS 3D SCENE LIFECYCLE (Mounted once inside dedicated ref container)
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) for rendering cost only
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

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    domEl.addEventListener('webglcontextlost', onContextLost, false);

    // Scene & Horizon-matched Warm Atmospheric Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc89a74);
    scene.fog = new THREE.FogExp2(0xd5a982, 0.0115);

    // Camera (First-person shooter stance overlooking sunlit archery range)
    const camera = new THREE.PerspectiveCamera(48, lastW / Math.max(1, lastH), 0.1, 220);
    camera.position.set(0, 2.38, 5.25);
    camera.lookAt(0, 1.62, -15);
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

    // Mandatory Studio PBR Environment Map (RoomEnvironment + PMREM) so brass & steel gleam
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x5c4732, 0.85);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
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

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    rimLight.position.set(-14, 10, -24);
    scene.add(rimLight);

    // Procedural Textures (Anisotropic + sRGB)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodTexture('#5a3820', '#361e0f', maxAniso);
    const grassTex = createFieldGrassTexture(maxAniso);
    const strawTex = createStrawTexture(maxAniso);
    const stdTargetTex = createTargetFaceTexture(false, maxAniso);
    const goldTargetTex = createTargetFaceTexture(true, maxAniso);

    // Outdoor Archery Range Scenery
    const { pennants } = buildArcheryRangeEnvironment(scene, grassTex, woodTex, strawTex);

    // Hero 3D Crossbow mounted gracefully in foreground
    const crossbow = createCrossbowRig(woodTex);
    const crossbowAnchor = new THREE.Group();
    crossbowAnchor.position.set(0, 1.72, 4.18);
    crossbowAnchor.add(crossbow.root);
    scene.add(crossbowAnchor);

    // Shared small geometries/materials for particles & shockwaves
    const splinterGeo = new THREE.BoxGeometry(0.065, 0.032, 0.16);
    const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
    const ringGeo = new THREE.RingGeometry(0.14, 0.24, 32);
    const trailGeo = new THREE.CylinderGeometry(0.008, 0.022, 1.25, 6);
    trailGeo.rotateX(Math.PI / 2);
    trailGeo.translate(0, 0, 0.72);

    const splinterMatWood = new THREE.MeshStandardMaterial({ color: 0xb48a4e, roughness: 0.8 });
    const sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const sparkMatRed = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const sparkMatDust = new THREE.MeshBasicMaterial({ color: 0xd6c7a9 });

    // Dynamic entity collections
    const targets: ActiveTarget[] = [];
    const flyingBolts: FlyingBolt[] = [];
    const stuckBolts: StuckBolt[] = [];
    const particles: SparkParticle[] = [];
    const impactRings: ImpactRing[] = [];
    const hitDiscs: THREE.Object3D[] = [];

    // Helper: Dispose a target rig cleanly
    const removeTargetFromScene = (t: ActiveTarget) => {
      scene.remove(t.parts.root);
      const discIdx = hitDiscs.indexOf(t.parts.hitDisc);
      if (discIdx !== -1) hitDiscs.splice(discIdx, 1);
    };

    const clearDynamicEntities = () => {
      for (const t of targets) removeTargetFromScene(t);
      targets.length = 0;

      for (const b of flyingBolts) {
        scene.remove(b.mesh);
        scene.remove(b.trailMesh);
      }
      flyingBolts.length = 0;

      for (const sb of stuckBolts) {
        if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
      }
      stuckBolts.length = 0;

      for (const p of particles) scene.remove(p.mesh);
      particles.length = 0;

      for (const r of impactRings) {
        scene.remove(r.mesh);
        r.mat.dispose();
      }
      impactRings.length = 0;
    };

    // Helper: Spawn a 3D target safely within the current camera frustum
    const spawnTarget = (cfg: DifficultyConfig, isDemo = false) => {
      const lanes = [-10.5, -15.5, -20.5];
      let chosenX = 0;
      let chosenZ = lanes[1];

      for (let attempt = 0; attempt < 24; attempt++) {
        const laneZ = lanes[Math.floor(Math.random() * lanes.length)];
        const distFromCam = Math.abs(camera.position.z - laneZ);
        const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
        const halfW = halfH * camera.aspect;
        const safeHalfW = Math.max(2.2, Math.min(9.4, halfW * 0.72 - cfg.targetRadius));
        const candidateX = THREE.MathUtils.randFloat(-safeHalfW, safeHalfW);

        // Keep comfortable horizontal spacing from active targets so they never overlap
        let overlaps = false;
        for (let i = 0; i < targets.length; i++) {
          const other = targets[i];
          if (other.state === 'dropping') continue;
          const dx = Math.abs(other.baseX - candidateX);
          const dz = Math.abs(other.z - laneZ);
          if (dx < cfg.targetRadius + other.radius + 1.35 && dz < 6.5) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps || attempt === 23) {
          chosenX = candidateX;
          chosenZ = laneZ;
          break;
        }
      }

      const isGolden = !isDemo && Math.random() < cfg.goldenChance;
      const radius = isGolden ? cfg.targetRadius * 0.88 : cfg.targetRadius;
      const parts = createArcheryTargetRig(
        radius,
        isGolden ? goldTargetTex : stdTargetTex,
        strawTex,
        woodTex,
        isGolden
      );
      parts.root.position.set(chosenX, 0, chosenZ);
      // Slight gentle yaw toward the archer at z = 5.25 for crisp face readability
      parts.root.rotation.y = Math.atan2(-chosenX, camera.position.z - chosenZ) * 0.52;
      // Start laid flat so it springs up crisply!
      parts.hingeGroup.rotation.x = -Math.PI * 0.48;

      const isMoving = !isDemo && Math.random() < cfg.movingChance;
      const moveAmp = isMoving ? THREE.MathUtils.randFloat(1.3, 2.3) : 0;

      const targetEntity: ActiveTarget = {
        id: simRef.current.nextId++,
        parts,
        radius,
        golden: isGolden,
        baseX: chosenX,
        z: chosenZ,
        spawnedAt: performance.now(),
        age: 0,
        maxAge: isGolden ? Math.max(2.6, cfg.targetLifetimeSec * 0.74) : cfg.targetLifetimeSec,
        state: 'rising',
        hingeAngle: -Math.PI * 0.48,
        hingeVel: 0,
        hitTimer: 0,
        moveAmp,
        moveSpeed: isMoving ? cfg.moveSpeed * (0.85 + Math.random() * 0.35) : 0,
        movePhase: Math.random() * Math.PI * 2,
        hovered: false,
      };

      parts.hitDisc.userData.targetEntity = targetEntity;
      scene.add(parts.root);
      targets.push(targetEntity);
      hitDiscs.push(parts.hitDisc);

      if (!isDemo) {
        crossbowAudio.playTargetPop();
      }
    };

    // Spawn 2 inviting decorative targets for the live 3D start screen backdrop
    const spawnShowcaseTargets = () => {
      clearDynamicEntities();
      const demoCfg = DIFFICULTIES.normal;
      spawnTarget(demoCfg, true);
      spawnTarget(demoCfg, true);
      if (targets[0]) {
        targets[0].baseX = -3.4;
        targets[0].z = -13.5;
        targets[0].parts.root.position.set(-3.4, 0, -13.5);
        targets[0].hingeAngle = 0;
        targets[0].parts.hingeGroup.rotation.x = 0;
        targets[0].state = 'active';
      }
      if (targets[1]) {
        targets[1].baseX = 3.6;
        targets[1].z = -17.5;
        targets[1].parts.root.position.set(3.6, 0, -17.5);
        targets[1].hingeAngle = 0;
        targets[1].parts.hingeGroup.rotation.x = 0;
        targets[1].state = 'active';
      }
    };
    spawnShowcaseTargets();

    // Helper: Spawn 3D particle burst & shockwave ring on arrow impact
    const spawnImpactVFX = (
      pos: THREE.Vector3,
      kind: 'bullseye' | 'hit' | 'golden' | 'miss'
    ) => {
      const count = kind === 'bullseye' || kind === 'golden' ? 24 : kind === 'hit' ? 14 : 9;
      for (let i = 0; i < count; i++) {
        const isGold =
          kind === 'golden' || (kind === 'bullseye' && i % 2 === 0);
        const mat =
          kind === 'miss'
            ? sparkMatDust
            : isGold
            ? sparkMatGold
            : kind === 'hit' && i % 3 === 0
            ? sparkMatRed
            : splinterMatWood;
        const geo = isGold || kind === 'miss' ? sparkGeo : splinterGeo;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pos);
        const scale = isGold ? 0.7 + Math.random() * 0.9 : 0.6 + Math.random() * 0.7;
        mesh.scale.setScalar(scale);
        scene.add(mesh);

        const speed = (kind === 'miss' ? 2.2 : 4.2) + Math.random() * 5.5;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.65;
        particles.push({
          mesh,
          vx: Math.cos(theta) * Math.sin(phi) * speed,
          vy: 1.8 + Math.cos(phi) * speed * 0.85,
          vz: 1.2 + Math.random() * 3.8,
          rotVx: (Math.random() - 0.5) * 14,
          rotVy: (Math.random() - 0.5) * 14,
          age: 0,
          maxAge: 0.42 + Math.random() * 0.36,
          gravity: kind === 'miss' ? 8 : 13,
        });
      }

      if (kind !== 'miss') {
        const ringMat = new THREE.MeshBasicMaterial({
          color: kind === 'bullseye' || kind === 'golden' ? 0xfde047 : 0xfb7185,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(pos);
        ringMesh.position.z += 0.08;
        ringMesh.lookAt(camera.position);
        scene.add(ringMesh);
        impactRings.push({
          mesh: ringMesh,
          mat: ringMat,
          age: 0,
          maxAge: kind === 'bullseye' || kind === 'golden' ? 0.36 : 0.26,
          maxScale: kind === 'bullseye' || kind === 'golden' ? 4.8 : 3.0,
        });
      }
    };

    // Bind match start / reset functions
    simRef.current.startMatchFn = (diffKey: DifficultyKey) => {
      syncViewportSize(true);
      const cfg = DIFFICULTIES[diffKey];
      const s = simRef.current;
      s.difficulty = diffKey;
      s.score = 0;
      s.timeLeft = cfg.durationSec;
      s.elapsedPlaying = 0;
      s.hits = 0;
      s.misses = 0;
      s.bullseyes = 0;
      s.combo = 0;
      s.maxCombo = 0;
      s.reactionSumMs = 0;
      s.reactionCount = 0;
      s.lastCountdownSec = -1;
      s.drawProgress = 1;
      s.reloadTimer = 0;
      s.recoilZ = 0;
      s.recoilPitch = 0;
      s.spawnDelay = 0;

      clearDynamicEntities();
      for (let i = 0; i < cfg.maxTargets; i++) {
        spawnTarget(cfg, false);
      }
      syncHudFromSim(false);
    };

    simRef.current.resetToMenuFn = () => {
      spawnShowcaseTargets();
    };

    // -----------------------------------------------------------------------
    // POINTER AIM & CLICK-TO-SHOOT INTERACTION (Ultra-Responsive Zero-Lag)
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
      s.pointerInside = true;

      // Move zero-latency DOM crosshair directly via GPU transform
      if (crosshairRef.current) {
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        crosshairRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        crosshairRef.current.style.opacity = s.phase === 'playing' ? '1' : '0';
      }

      // Update 3D crossbow aim target smoothly along ray
      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_ndc, camera);

      const now = performance.now();
      if (s.phase === 'playing' && now - lastHoverCheck >= 28) {
        lastHoverCheck = now;
        const hits = _raycaster.intersectObjects(hitDiscs, false);
        let hoveredEntity: ActiveTarget | null = null;
        if (hits.length > 0) {
          const cand = hits[0].object.userData.targetEntity as ActiveTarget | undefined;
          if (cand && (cand.state === 'active' || cand.state === 'rising')) {
            hoveredEntity = cand;
            s.aimWorld.copy(hits[0].point);
          }
        }
        s.hoveringTarget = hoveredEntity !== null;
        if (crosshairRef.current) {
          crosshairRef.current.dataset.hover = s.hoveringTarget ? '1' : '0';
        }
        for (let i = 0; i < targets.length; i++) {
          targets[i].hovered = targets[i] === hoveredEntity;
        }
        if (hoveredEntity) return;
      }

      // Otherwise intersect an aim plane at mid-range depth (z = -15)
      if (_raycaster.ray.intersectPlane(_aimPlane, _vecA)) {
        _vecA.y = THREE.MathUtils.clamp(_vecA.y, 0.3, 8.5);
        _vecA.x = THREE.MathUtils.clamp(_vecA.x, -14, 14);
        s.aimWorld.copy(_vecA);
      }
    };

    const onPointerLeave = () => {
      simRef.current.pointerInside = false;
      if (crosshairRef.current) {
        crosshairRef.current.style.opacity = '0';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const s = simRef.current;
      if (s.phase !== 'playing') return;

      const rect = updateNdcFromPointer(e.clientX, e.clientY);
      const clickScreenX = e.clientX - rect.left;
      const clickScreenY = e.clientY - rect.top;

      // Move crosshair immediately on touch/click
      if (crosshairRef.current) {
        crosshairRef.current.style.transform = `translate3d(${clickScreenX}px, ${clickScreenY}px, 0)`;
        crosshairRef.current.style.opacity = '1';
      }

      // Raycast against active target collision discs (Layer 1)
      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_ndc, camera);
      const intersects = _raycaster.intersectObjects(hitDiscs, false);

      // Trigger instant tactile crossbow firing & recoil feedback
      crossbowAudio.playShot();
      s.recoilZ = 0.145;
      s.recoilPitch = 0.115;
      s.fovKick = 1.65;
      s.drawProgress = 0;
      s.reloadTimer = 0.135;
      s.crosshairPulse = 1;

      // Find muzzle world position for launching the 3D bolt
      crossbow.root.updateMatrixWorld(true);
      const startPos = new THREE.Vector3();
      crossbow.muzzlePoint.getWorldPosition(startPos);

      let hitTarget: ActiveTarget | null = null;
      let hitPointWorld: THREE.Vector3 | null = null;

      for (let i = 0; i < intersects.length; i++) {
        const cand = intersects[i].object.userData.targetEntity as ActiveTarget | undefined;
        if (cand && (cand.state === 'active' || cand.state === 'rising')) {
          hitTarget = cand;
          hitPointWorld = intersects[i].point.clone();
          break;
        }
      }

      let endPos: THREE.Vector3;
      let hitInfo: FlyingBolt['hitInfo'] = null;

      if (hitTarget && hitPointWorld) {
        endPos = hitPointWorld;
        s.aimWorld.copy(hitPointWorld);

        // Compute exact radial precision on the 3D target face
        hitTarget.parts.hingeGroup.updateMatrixWorld(true);
        const localHit = hitTarget.parts.hingeGroup.worldToLocal(hitPointWorld.clone());
        const radialDist = Math.hypot(localHit.x, localHit.y - hitTarget.parts.faceCenterY);
        const normR = radialDist / hitTarget.radius;

        let tier: HitTier = 'outer';
        let basePoints = 20;
        if (normR <= 0.25) {
          tier = 'bullseye';
          basePoints = 100;
        } else if (normR <= 0.48) {
          tier = 'inner';
          basePoints = 60;
        } else if (normR <= 0.75) {
          tier = 'mid';
          basePoints = 35;
        }

        // Update combo, reaction speed, score immediately so HUD feels instantaneous
        const reactionMs = Math.max(110, Math.min(5000, performance.now() - hitTarget.spawnedAt));
        s.reactionSumMs += reactionMs;
        s.reactionCount += 1;
        s.hits += 1;
        s.combo += 1;
        if (s.combo > s.maxCombo) s.maxCombo = s.combo;
        if (tier === 'bullseye') s.bullseyes += 1;

        const comboMult = Math.min(3.0, 1 + Math.floor(s.combo / 4) * 0.25);
        const goldenMult = hitTarget.golden ? 2 : 1;
        const awarded = Math.round(basePoints * comboMult * goldenMult);
        s.score += awarded;
        if (hitTarget.golden) {
          s.timeLeft = Math.min(DIFFICULTIES[s.difficulty].durationSec + 10, s.timeLeft + 2);
        }

        // Mark target hit so player immediately chains to the next target
        hitTarget.state = 'hit';
        hitTarget.hitTimer = 0;
        hitTarget.hovered = false;
        s.spawnDelay = 0.05;

        hitInfo = {
          target: hitTarget,
          localHitPos: localHit,
          tier,
          points: awarded,
          comboAtHit: s.combo,
          golden: hitTarget.golden,
          screenX: clickScreenX,
          screenY: clickScreenY,
        };

        syncHudFromSim(false);
      } else {
        // Missed shot: bolt flies smoothly to ground or hay-bale backstop along click ray
        const missPoint = new THREE.Vector3();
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
        endPos = missPoint;
        s.aimWorld.copy(missPoint);

        s.misses += 1;
        s.combo = 0;
        s.score = Math.max(0, s.score - 15);
        pushCallout(clickScreenX, clickScreenY, '-15', '#fb7185', false, 'TRƯỢT!');
        syncHudFromSim(false);
      }

      // Spawn glowing 3D flying bolt + slipstream trail (orient -Z broadhead forward via _lookMat)
      const isHotStreak = s.combo >= 5 || Boolean(hitTarget?.golden);
      const boltMesh = createArrowBoltMesh(isHotStreak);
      boltMesh.position.copy(startPos);
      _lookMat.lookAt(startPos, endPos, _upVec);
      boltMesh.quaternion.setFromRotationMatrix(_lookMat);
      scene.add(boltMesh);

      const trailMat = new THREE.MeshBasicMaterial({
        color: isHotStreak ? 0xfde047 : 0xf8fafc,
        transparent: true,
        opacity: isHotStreak ? 0.65 : 0.42,
        depthWrite: false,
      });
      const trailMesh = new THREE.Mesh(trailGeo, trailMat);
      trailMesh.position.copy(startPos);
      trailMesh.quaternion.copy(boltMesh.quaternion);
      scene.add(trailMesh);

      const dist = startPos.distanceTo(endPos);
      const flightDuration = THREE.MathUtils.clamp(dist / 195, 0.072, 0.13);

      flyingBolts.push({
        mesh: boltMesh,
        trailMesh,
        startPos,
        endPos,
        arcHeight: Math.min(0.45, dist * 0.016),
        elapsed: 0,
        duration: flightDuration,
        hitInfo,
      });
    };

    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('pointerdown', onPointerDown);

    // Responsive Resize Handler + ResizeObserver (catches async layout / CSS settling on mount)
    const onResize = () => syncViewportSize(true);
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(() => syncViewportSize(false));
    resizeObserver.observe(container);
    const initialSyncRaf = window.requestAnimationFrame(() => syncViewportSize(false));

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -----------------------------------------------------------------------
    // CONTINUOUS 3D GAME LOOP (Paced with afterDraw when isSoftwareGl)
    // -----------------------------------------------------------------------
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let hudTickAccum = 0;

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

      // 1. Animate fluttering tournament pennants in the golden breeze
      for (let i = 0; i < pennants.length; i++) {
        const flag = pennants[i];
        flag.rotation.y =
          (flag.userData.baseRotY as number) +
          Math.sin(elapsedSec * 2.8 + (flag.userData.phase as number)) * 0.16;
      }

      // 2. Crossbow Smooth Aim Tracking, Recoil Recovery & Auto-Cock Animation
      s.smoothAimWorld.x = THREE.MathUtils.damp(s.smoothAimWorld.x, s.aimWorld.x, 22, dt);
      s.smoothAimWorld.y = THREE.MathUtils.damp(s.smoothAimWorld.y, s.aimWorld.y, 22, dt);
      s.smoothAimWorld.z = THREE.MathUtils.damp(s.smoothAimWorld.z, s.aimWorld.z, 22, dt);

      s.recoilZ = THREE.MathUtils.damp(s.recoilZ, 0, 18, dt);
      s.recoilPitch = THREE.MathUtils.damp(s.recoilPitch, 0, 16, dt);
      s.fovKick = THREE.MathUtils.damp(s.fovKick, 0, 14, dt);
      s.crosshairPulse = THREE.MathUtils.damp(s.crosshairPulse, 0, 18, dt);

      if (Math.abs(camera.fov - (48 + s.fovKick)) > 0.02) {
        camera.fov = 48 + s.fovKick;
        camera.updateProjectionMatrix();
      }

      // Subtle breathing sway when idle or aiming
      const swayX = Math.sin(elapsedSec * 1.6) * 0.012;
      const swayY = Math.cos(elapsedSec * 2.2) * 0.008;
      crossbowAnchor.position.set(swayX, 1.72 + swayY, 4.18 + s.recoilZ);

      // Compute smooth orientation pointing crossbow along -Z toward smoothAimWorld
      _lookMat.lookAt(crossbowAnchor.position, s.smoothAimWorld, _upVec);
      _targetQuat.setFromRotationMatrix(_lookMat);
      crossbowAnchor.quaternion.slerp(_targetQuat, 1 - Math.exp(-26 * dt));
      crossbow.root.rotation.x = s.recoilPitch;

      // Smooth bowstring auto-cock & bolt reload animation
      if (s.reloadTimer > 0) {
        s.reloadTimer = Math.max(0, s.reloadTimer - dt);
        s.drawProgress = 1 - s.reloadTimer / 0.135;
        crossbow.setDrawState(s.drawProgress, s.drawProgress > 0.45);
      } else if (s.drawProgress < 1) {
        s.drawProgress = 1;
        crossbow.setDrawState(1, true);
      }

      // Sight bead glows gold brighter when locked onto a target
      crossbow.sightGlowMat.emissiveIntensity = s.hoveringTarget ? 2.8 : 1.2;

      // Crosshair scale pulse on shot
      if (crosshairRef.current && s.phase === 'playing') {
        const inner = crosshairRef.current.firstElementChild as HTMLElement | null;
        if (inner) {
          const sc = 1 + s.crosshairPulse * 0.35 - (s.hoveringTarget ? 0.1 : 0);
          inner.style.transform = `scale(${sc.toFixed(3)})`;
        }
      }

      // 3. Active Match Simulation (Only advances during 'playing')
      if (s.phase === 'playing') {
        const cfg = DIFFICULTIES[s.difficulty];
        s.timeLeft -= dt;
        s.elapsedPlaying += dt;

        // Countdown audio tick during final 5 seconds
        const ceilSec = Math.ceil(s.timeLeft);
        if (ceilSec <= 5 && ceilSec >= 1 && ceilSec !== s.lastCountdownSec) {
          s.lastCountdownSec = ceilSec;
          crossbowAudio.playCountdownTick(ceilSec === 1);
        }

        // Check match end
        if (s.timeLeft <= 0) {
          s.timeLeft = 0;
          s.phase = 'gameover';
          let isNewBest = false;
          if (s.score > s.bestScores[s.difficulty]) {
            s.bestScores = { ...s.bestScores, [s.difficulty]: s.score };
            saveBestScores(s.bestScores);
            setBestScores({ ...s.bestScores });
            isNewBest = true;
          }
          crossbowAudio.playFinish();
          syncHudFromSim(isNewBest);
          setPhase('gameover');
          if (crosshairRef.current) crosshairRef.current.style.opacity = '0';
        } else {
          // Maintain active targets on the range (instant ClickSpeed flow!)
          const liveCount = targets.filter(
            (t) => t.state === 'rising' || t.state === 'active'
          ).length;
          if (liveCount < cfg.maxTargets) {
            s.spawnDelay -= dt;
            if (s.spawnDelay <= 0) {
              spawnTarget(cfg, false);
              s.spawnDelay = 0.08;
            }
          }

          hudTickAccum += dt;
          if (hudTickAccum >= 0.08) {
            hudTickAccum = 0;
            syncHudFromSim(false);
          }
        }
      }

      // 4. Animate Targets (Spring pop-up, rail gliding, hit recoil, drop-out)
      if (s.phase !== 'paused') {
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];

          // Subtle hover highlight on metal rim
          const targetEmissive = t.golden ? 0.65 : t.hovered ? 0.45 : 0;
          t.parts.rimMat.emissiveIntensity = THREE.MathUtils.damp(
            t.parts.rimMat.emissiveIntensity,
            targetEmissive,
            16,
            dt
          );
          if (!t.golden) {
            t.parts.rimMat.emissive.setHex(t.hovered ? 0xf59e0b : 0x000000);
          }

          if (s.phase === 'playing') {
            if (t.state === 'rising' || t.state === 'active') {
              t.age += dt;
              // Spring pop-up from -PI/2 -> 0
              const springForce = (0 - t.hingeAngle) * 190;
              t.hingeVel = (t.hingeVel + springForce * dt) * Math.exp(-13 * dt);
              t.hingeAngle += t.hingeVel * dt;
              t.parts.hingeGroup.rotation.x = t.hingeAngle;

              if (t.state === 'rising' && Math.abs(t.hingeAngle) < 0.08) {
                t.state = 'active';
              }

              // Horizontal rail gliding for moving targets
              if (t.moveAmp > 0) {
                t.parts.root.position.x =
                  t.baseX + Math.sin(t.age * t.moveSpeed + t.movePhase) * t.moveAmp;
              }

              // Lifetime expired -> drop smoothly
              if (t.age >= t.maxAge) {
                t.state = 'dropping';
              }
            } else if (t.state === 'hit') {
              t.hitTimer += dt;
              // Springy backward recoil punch then settle briefly so arrow stays visible
              const targetAngle = t.hitTimer < 0.16 ? 0.34 : 0.12;
              const springForce = (targetAngle - t.hingeAngle) * 140;
              t.hingeVel = (t.hingeVel + springForce * dt) * Math.exp(-11 * dt);
              t.hingeAngle += t.hingeVel * dt;
              t.parts.hingeGroup.rotation.x = t.hingeAngle;

              if (t.hitTimer >= 0.32) {
                t.state = 'dropping';
              }
            } else if (t.state === 'dropping') {
              t.hingeAngle = THREE.MathUtils.damp(t.hingeAngle, -Math.PI * 0.54, 14, dt);
              t.parts.hingeGroup.rotation.x = t.hingeAngle;
              if (t.hingeAngle <= -Math.PI * 0.48) {
                removeTargetFromScene(t);
                targets.splice(i, 1);
              }
            }
          }
        }

        // 5. Advance Flying 3D Crossbow Bolts & Resolve Arrival Impacts
        for (let i = flyingBolts.length - 1; i >= 0; i--) {
          const b = flyingBolts[i];
          b.elapsed += dt;
          const progress = Math.min(1, b.elapsed / b.duration);

          // Parabolic trajectory interpolation
          _vecA.lerpVectors(b.startPos, b.endPos, progress);
          _vecA.y += Math.sin(progress * Math.PI) * b.arcHeight;

          // Tangent lookahead for realistic bolt pitch along curve
          const nextP = Math.min(1, progress + 0.05);
          _vecB.lerpVectors(b.startPos, b.endPos, nextP);
          _vecB.y += Math.sin(nextP * Math.PI) * b.arcHeight;

          b.mesh.position.copy(_vecA);
          if (progress < 0.99) {
            _lookMat.lookAt(_vecA, _vecB, _upVec);
            b.mesh.quaternion.setFromRotationMatrix(_lookMat);
          }

          b.trailMesh.position.copy(_vecA);
          b.trailMesh.quaternion.copy(b.mesh.quaternion);
          const trailMat = b.trailMesh.material as THREE.MeshBasicMaterial;
          trailMat.opacity = (1 - progress * 0.6) * 0.55;

          if (progress >= 1) {
            // Bolt has arrived!
            scene.remove(b.trailMesh);
            trailMat.dispose();

            if (b.hitInfo) {
              const { target, localHitPos, tier, points, comboAtHit, golden, screenX, screenY } =
                b.hitInfo;
              crossbowAudio.playTargetHit(tier, comboAtHit, golden);

              // Attach embedded bolt physically into the target face with realistic quiver!
              scene.remove(b.mesh);
              target.parts.hingeGroup.add(b.mesh);
              b.mesh.position.copy(localHitPos);
              b.mesh.position.z += 0.16; // Embed tip deep inside straw boss, tail sticks out
              b.mesh.rotation.set(0.04, 0, 0);

              stuckBolts.push({
                mesh: b.mesh,
                age: 0,
                maxAge: 0.45,
                baseRotX: 0.04,
                baseRotY: 0,
                quiverAmp: 0.16,
                attachedToTarget: true,
              });

              // Kick the target hinge backward physically!
              target.hingeVel += 6.5;

              // Impact 3D burst + shockwave ring
              spawnImpactVFX(
                b.endPos,
                golden ? 'golden' : tier === 'bullseye' ? 'bullseye' : 'hit'
              );

              // Floating 2D precision callout at impact screen coordinates
              const label =
                tier === 'bullseye'
                  ? `+${points}`
                  : `+${points}`;
              const subtext = golden
                ? 'BIA VÀNG +2s'
                : tier === 'bullseye'
                ? 'HỒNG TÂM!'
                : comboAtHit >= 4
                ? `CHUỖI ×${comboAtHit}`
                : undefined;
              const color = golden
                ? '#fde047'
                : tier === 'bullseye'
                ? '#facc15'
                : tier === 'inner'
                ? '#fb7185'
                : tier === 'mid'
                ? '#38bdf8'
                : '#e2e8f0';
              pushCallout(screenX, screenY, label, color, tier === 'bullseye' || golden, subtext);
            } else {
              // Missed bolt sticks briefly into grass/hay backstop
              crossbowAudio.playMiss();
              spawnImpactVFX(b.endPos, 'miss');
              stuckBolts.push({
                mesh: b.mesh,
                age: 0,
                maxAge: 1.4,
                baseRotX: b.mesh.rotation.x,
                baseRotY: b.mesh.rotation.y,
                quiverAmp: 0.1,
                attachedToTarget: false,
              });
            }

            flyingBolts.splice(i, 1);
          }
        }

        // 6. Animate Stuck Quivering Bolts
        for (let i = stuckBolts.length - 1; i >= 0; i--) {
          const sb = stuckBolts[i];
          sb.age += dt;
          const decay = Math.exp(-sb.age * 11);
          const wobble = Math.sin(sb.age * 52) * sb.quiverAmp * decay;
          sb.mesh.rotation.x = sb.baseRotX + wobble;
          sb.mesh.rotation.y = sb.baseRotY + wobble * 0.6;
          if (!sb.attachedToTarget && sb.age >= sb.maxAge) {
            if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
            stuckBolts.splice(i, 1);
          } else if (sb.attachedToTarget && !sb.mesh.parent) {
            stuckBolts.splice(i, 1);
          }
        }

        // 7. Animate 3D Impact Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += dt;
          p.vy -= p.gravity * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += p.rotVx * dt;
          p.mesh.rotation.y += p.rotVy * dt;
          const sFactor = Math.max(0.01, 1 - p.age / p.maxAge);
          p.mesh.scale.setScalar(sFactor);
          if (p.age >= p.maxAge || p.mesh.position.y < -0.5) {
            scene.remove(p.mesh);
            particles.splice(i, 1);
          }
        }

        // 8. Animate 3D Shockwave Rings
        for (let i = impactRings.length - 1; i >= 0; i--) {
          const r = impactRings[i];
          r.age += dt;
          const t = Math.min(1, r.age / r.maxAge);
          const eased = 1 - Math.pow(1 - t, 3);
          r.mesh.scale.setScalar(0.4 + eased * r.maxScale);
          r.mat.opacity = (1 - t) * 0.92;
          if (t >= 1) {
            scene.remove(r.mesh);
            r.mat.dispose();
            impactRings.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    tick();

    // Clean disposal on unmount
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
      clearDynamicEntities();
      woodTex.dispose();
      grassTex.dispose();
      strawTex.dispose();
      stdTargetTex.dispose();
      goldTargetTex.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [pushCallout, syncHudFromSim]);

  // Helper: Star rating & rank title for Game Over summary
  const getRankInfo = () => {
    const score = hud.score;
    if (score >= 2200) return { stars: 3, title: 'Thần Tiễn Bách Phát', accent: 'text-amber-300' };
    if (score >= 1200) return { stars: 2, title: 'Xạ Thủ Tinh Anh', accent: 'text-emerald-300' };
    return { stars: 1, title: 'Cung Thủ Tập Sự', accent: 'text-sky-300' };
  };

  const rank = getRankInfo();
  const isUrgentTime = phase === 'playing' && hud.timeLeft <= 5.5;

  return (
    <GameCoach phase={phase} mouse="aim">
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
    >
      {/* Dedicated Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className={`absolute inset-0 w-full h-full ${phase === 'playing' ? 'cursor-none' : 'cursor-default'}`}
      />

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-amber-300 mb-2">Không thể khởi tạo đồ họa 3D</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            Trình duyệt hiện chưa hỗ trợ WebGL để hiển thị trường bắn nỏ 3D.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
          >
            Quay lại
          </button>
        </div>
      )}

      {/* ZERO-LATENCY PRECISION CROSSBOW CROSSHAIR (GPU Transform Updated) */}
      <div
        ref={crosshairRef}
        data-hover="0"
        style={{ opacity: 0, transform: 'translate3d(-100px, -100px, 0)' }}
        className="pointer-events-none absolute top-0 left-0 z-30 -ml-6 -mt-6 w-12 h-12 flex items-center justify-center group"
      >
        <div className="w-10 h-10 relative flex items-center justify-center transition-transform duration-75">
          {/* Outer precision ring */}
          <svg
            viewBox="0 0 48 48"
            className="w-10 h-10 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] group-data-[hover=1]:text-amber-300 text-white transition-colors duration-75"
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
            <circle cx="24" cy="24" r="2.6" fill="#facc15" />
          </svg>
        </div>
      </div>

      {/* FLOATING 2D SCORE CALLOUTS PROJECTED FROM 3D IMPACT */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {callouts.map((c) => (
          <div
            key={c.id}
            style={{ left: c.x, top: c.y, color: c.color }}
            className="absolute -translate-x-1/2 -translate-y-full animate-bounce text-center"
          >
            <div
              className={`font-black tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] tabular-nums ${
                c.isBullseye ? 'text-2xl' : 'text-lg'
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

      {/* TOP MINIMAL HUD BAR (No backdrop-blur over WebGL; unobstructed center viewport) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 py-3">
        {/* Left: Exit & Title */}
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            ← Thoát
          </button>
          <span className="hidden sm:inline-block font-bold text-sm tracking-wide text-amber-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] whitespace-nowrap">
            Nỏ Xạ Thủ <span className="text-white/45 font-normal mx-1">·</span> Bắn Bia Tốc Độ
          </span>
        </div>

        {/* Center: Live Telemetry Strip when Playing or Paused */}
        {(phase === 'playing' || phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-4 sm:gap-6 px-4 py-2 rounded-xl bg-slate-950/85 border border-white/15 shadow-lg">
            <div className="text-center">
              <div className="text-[10px] font-medium text-slate-400">Điểm</div>
              <div className="text-lg font-extrabold text-amber-300 tabular-nums leading-tight">
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="text-center min-w-[54px]">
              <div className="text-[10px] font-medium text-slate-400">Thời gian</div>
              <div
                className={`text-lg font-extrabold tabular-nums leading-tight ${
                  isUrgentTime ? 'text-rose-400' : 'text-white'
                }`}
              >
                {hud.timeLeft.toFixed(1)}s
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="text-center hidden sm:block">
              <div className="text-[10px] font-medium text-slate-400">Chuỗi</div>
              <div className="text-lg font-extrabold text-emerald-300 tabular-nums leading-tight">
                ×{hud.combo}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden sm:block" />

            <div className="text-center hidden md:block">
              <div className="text-[10px] font-medium text-slate-400">Chính xác</div>
              <div className="text-lg font-extrabold text-sky-300 tabular-nums leading-tight">
                {hud.accuracy}%
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden lg:block" />

            <div className="text-center hidden lg:block">
              <div className="text-[10px] font-medium text-slate-400">Tốc độ</div>
              <div className="text-lg font-extrabold text-slate-200 tabular-nums leading-tight">
                {hud.hitsPerSec.toFixed(1)}/s
              </div>
            </div>
          </div>
        )}

        {/* Right: Audio & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {muted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật'}
          </button>
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={handleTogglePause}
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-amber-200 hover:text-amber-100 transition-colors whitespace-nowrap shrink-0"
            >
              {phase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          )}
        </div>
      </header>

      {/* START / MODE & DIFFICULTY OVERLAY */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/92 border border-amber-400/35 shadow-2xl p-6 text-center">
            <h1 className="text-3xl font-extrabold text-white tracking-tight mb-4">
              Nỏ Xạ Thủ
            </h1>

            {onChangeMode && (
              <CrossbowModeSwitcher activeMode={activeMode} onSelectMode={onChangeMode} />
            )}

            {/* Difficulty Selector */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {(['easy', 'normal', 'hard'] as DifficultyKey[]).map((key) => {
                const cfg = DIFFICULTIES[key];
                const active = difficulty === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDifficulty(key)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-900/90 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-sm">{cfg.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {cfg.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Best score & scoring info */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mb-5 tabular-nums">
              <span>
                Kỷ lục:{' '}
                <strong className="text-amber-300">
                  {bestScores[difficulty].toLocaleString()}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Hồng tâm +100</span>
              <span aria-hidden="true">·</span>
              <span>Bia vàng ×2</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-300">Trượt -15</span>
            </div>

            <button
              type="button"
              onClick={() => handleStartGame(difficulty)}
              className="w-full sm:w-auto px-10 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base shadow-lg transition-colors cursor-pointer"
            >
              Bắt Đầu
            </button>
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl p-6 text-center">
            <h2 className="text-2xl font-extrabold text-white mb-2">Đang Tạm Dừng</h2>
            <p className="text-sm text-slate-400 mb-6">
              Nhấn Tiếp tục hoặc phím ESC để quay lại trường bắn.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors"
              >
                Tiếp tục
              </button>
              <button
                type="button"
                onClick={() => handleStartGame(difficulty)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors"
              >
                Bắn lại từ đầu
              </button>
              <button
                type="button"
                onClick={handleBackToDifficultyMenu}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                Đổi Chế Độ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER SUMMARY OVERLAY */}
      {phase === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/95 border border-amber-400/35 shadow-2xl p-6 sm:p-7 text-center">
            <div className="text-amber-400 text-2xl tracking-widest mb-1">
              {'★'.repeat(rank.stars)}
              <span className="text-slate-700">{'★'.repeat(3 - rank.stars)}</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold mb-1 ${rank.accent}`}>
              {rank.title}
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Hoàn thành chế độ {DIFFICULTIES[difficulty].label}
              {hud.isNewBest && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-amber-300 font-bold">Kỷ lục mới!</span>
                </>
              )}
            </p>

            {/* Primary Score Display */}
            <div className="py-3 mb-5 border-y border-white/10">
              <div className="text-xs text-slate-400">Tổng điểm</div>
              <div className="text-4xl font-black text-white tabular-nums mt-0.5">
                {hud.score.toLocaleString()}
              </div>
            </div>

            {/* ClickSpeed Performance Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-center">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Trúng đích</div>
                <div className="text-lg font-extrabold text-emerald-300 tabular-nums">
                  {hud.hits}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Chính xác</div>
                <div className="text-lg font-extrabold text-sky-300 tabular-nums">
                  {hud.accuracy}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Tốc độ</div>
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                  {hud.hitsPerSec.toFixed(2)}/s
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Phản xạ TB</div>
                <div className="text-lg font-extrabold text-white tabular-nums">
                  {hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-xs text-slate-400 mb-6 tabular-nums">
              <span>Hồng tâm: <strong className="text-amber-300">{hud.bullseyes}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Chuỗi cao nhất: <strong className="text-emerald-300">×{hud.maxCombo}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Bắn hụt: <strong className="text-rose-300">{hud.misses}</strong></span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleStartGame(difficulty)}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition-colors"
              >
                Chơi Lại
              </button>
              <button
                type="button"
                onClick={handleBackToDifficultyMenu}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Đổi Chế Độ
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-semibold text-sm transition-colors"
              >
                Về Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </GameCoach>
  );
};

export default CrossbowClickSpeedGame;
