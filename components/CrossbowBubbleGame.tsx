import GameCoach from './GameCoach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildBubbleLagoonEnvironment,
  createArrowBoltMesh,
  createCrossbowRig,
  createWoodTexture,
} from '../utils/crossbow3DModels';
import { crossbowAudio } from '../utils/crossbowAudio';
import { CrossbowMode, CrossbowModeSwitcher } from './CrossbowModeBar';

interface CrossbowBubbleGameProps {
  onExit: () => void;
  activeMode?: CrossbowMode;
  onChangeMode?: (mode: CrossbowMode) => void;
}

type DifficultyKey = 'easy' | 'normal' | 'hard';
type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

interface DifficultyConfig {
  key: DifficultyKey;
  label: string;
  subtitle: string;
  durationSec: number;
  maxBubbles: number;
  initialCount: number;
  spawnInterval: number;
  minRadius: number;
  maxRadius: number;
  minRiseSpeed: number;
  maxRiseSpeed: number;
  swayAmp: number;
  goldenChance: number;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  easy: {
    key: 'easy',
    label: 'Dễ',
    subtitle: '60 giây · Bóng lớn · Ít & chậm',
    durationSec: 60,
    maxBubbles: 2,
    initialCount: 1,
    spawnInterval: 1.15,
    minRadius: 1.15,
    maxRadius: 1.5,
    minRiseSpeed: 0.72,
    maxRiseSpeed: 1.15,
    swayAmp: 0.18,
    goldenChance: 0.14,
  },
  normal: {
    key: 'normal',
    label: 'Thường',
    subtitle: '45 giây · Đa kích cỡ · Nhịp vừa',
    durationSec: 45,
    maxBubbles: 4,
    initialCount: 2,
    spawnInterval: 0.62,
    minRadius: 0.86,
    maxRadius: 1.24,
    minRiseSpeed: 1.35,
    maxRiseSpeed: 2.15,
    swayAmp: 0.52,
    goldenChance: 0.16,
  },
  hard: {
    key: 'hard',
    label: 'Khó',
    subtitle: '45 giây · Bóng nhỏ · Bay nhanh',
    durationSec: 45,
    maxBubbles: 5,
    initialCount: 3,
    spawnInterval: 0.42,
    minRadius: 0.65,
    maxRadius: 1.0,
    minRiseSpeed: 2.05,
    maxRiseSpeed: 3.15,
    swayAmp: 0.92,
    goldenChance: 0.18,
  },
};

const STORAGE_BEST_KEY = 'mouse_crossbow_bubble_best_v1';
const MISS_PENALTY = 15;

const BUBBLE_PALETTE = [
  { color: 0x38bdf8, emissive: 0x0369a1, hex: '#38bdf8' }, // Sky cyan
  { color: 0x2dd4bf, emissive: 0x0f766e, hex: '#2dd4bf' }, // Aqua mint
  { color: 0xf472b6, emissive: 0x9d174d, hex: '#f472b6' }, // Coral rose
  { color: 0xa78bfa, emissive: 0x5b21b6, hex: '#a78bfa' }, // Soft violet
  { color: 0x34d399, emissive: 0x047857, hex: '#34d399' }, // Sea emerald
];

interface HudState {
  score: number;
  timeLeft: number;
  hits: number;
  misses: number;
  goldenPopped: number;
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
  highlight: boolean;
}

interface ActiveBubble {
  id: number;
  group: THREE.Group;
  shellMesh: THREE.Mesh;
  shellMat: THREE.MeshPhysicalMaterial;
  hitSphere: THREE.Mesh;
  radius: number;
  golden: boolean;
  colorHex: string;
  colorNum: number;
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
  hitInfo: {
    bubble: ActiveBubble;
    points: number;
    comboAtHit: number;
    golden: boolean;
    precisionCenter: boolean;
    screenX: number;
    screenY: number;
  } | null;
}

interface DropletParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  gravity: number;
}

interface PopRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
  horizontal: boolean;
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
const _waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.35);
const _farSkyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 24);
const _aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 15);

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

const CrossbowBubbleGame: React.FC<CrossbowBubbleGameProps> = ({
  onExit,
  activeMode = 'bubble_hunt',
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
    goldenPopped: 0,
    combo: 0,
    maxCombo: 0,
    avgReactionMs: 0,
    hitsPerSec: 0,
    accuracy: 100,
    isNewBest: false,
  });

  const simRef = useRef({
    phase: 'menu' as GamePhase,
    difficulty: 'normal' as DifficultyKey,
    score: 0,
    timeLeft: DIFFICULTIES.normal.durationSec,
    elapsedPlaying: 0,
    hits: 0,
    misses: 0,
    goldenPopped: 0,
    combo: 0,
    maxCombo: 0,
    reactionSumMs: 0,
    reactionCount: 0,
    lastCountdownSec: -1,
    nextId: 1,
    bestScores: loadBestScores(),
    aimWorld: new THREE.Vector3(0, 3.0, -15),
    smoothAimWorld: new THREE.Vector3(0, 3.0, -15),
    recoilZ: 0,
    recoilPitch: 0,
    fovKick: 0,
    drawProgress: 1,
    reloadTimer: 0,
    hoveringBubble: false,
    crosshairPulse: 0,
    spawnTimer: 0,
    startMatchFn: null as ((diff: DifficultyKey) => void) | null,
    resetToMenuFn: null as (() => void) | null,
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
      goldenPopped: s.goldenPopped,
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
  // THREE.JS 3D LAGOON & RISING BUBBLES SCENE LIFECYCLE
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

    // Scene with crisp coastal sky-blue horizon fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93d5f0);
    scene.fog = new THREE.FogExp2(0x9ed9f2, 0.0095);

    const camera = new THREE.PerspectiveCamera(50, lastW / Math.max(1, lastH), 0.1, 240);
    camera.position.set(0, 2.5, 5.3);
    camera.lookAt(0, 3.1, -15);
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

    // Studio PBR environment reflections so soap bubbles & brass crossbow gleam vividly
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3-Point Warm Sun + Cool Ocean Fill + Rim Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbf4ff, 0x0e7490, 0.95);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
    sunLight.position.set(-14, 26, 12);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(16, 10, -22);
    scene.add(rimLight);

    // Procedural Textures & Lagoon Arena
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodTexture('#6b4426', '#3d2412', maxAniso);
    const { waterTex, buoys } = buildBubbleLagoonEnvironment(scene, woodTex, maxAniso);

    // Hero 3D Crossbow mounted in foreground
    const crossbow = createCrossbowRig(woodTex);
    const crossbowAnchor = new THREE.Group();
    crossbowAnchor.position.set(0, 1.84, 4.2);
    crossbowAnchor.add(crossbow.root);
    scene.add(crossbowAnchor);

    // Shared geometries for bubbles, droplets, trails & shockwaves
    const bubbleGeo = new THREE.SphereGeometry(1, 28, 22);
    const specHighlightGeo = new THREE.SphereGeometry(0.24, 14, 10);
    const hitSphereGeo = new THREE.SphereGeometry(1.06, 16, 12);
    const hitSphereMat = new THREE.MeshBasicMaterial({ visible: false });
    const specMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const innerRimGeo = new THREE.RingGeometry(0.84, 0.99, 32);
    const dropletGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const popRingGeo = new THREE.RingGeometry(0.18, 0.3, 32);
    const trailGeo = new THREE.CylinderGeometry(0.008, 0.022, 1.25, 6);
    trailGeo.rotateX(Math.PI / 2);
    trailGeo.translate(0, 0, 0.72);

    const bubbles: ActiveBubble[] = [];
    const bubbleHitMeshes: THREE.Object3D[] = [];
    const flyingBolts: FlyingBolt[] = [];
    const droplets: DropletParticle[] = [];
    const popRings: PopRing[] = [];

    const removeBubble = (b: ActiveBubble) => {
      scene.remove(b.group);
      b.shellMat.dispose();
      const idx = bubbleHitMeshes.indexOf(b.hitSphere);
      if (idx !== -1) bubbleHitMeshes.splice(idx, 1);
    };

    const clearDynamicEntities = () => {
      for (const b of bubbles) removeBubble(b);
      bubbles.length = 0;

      for (const fb of flyingBolts) {
        scene.remove(fb.mesh);
        scene.remove(fb.trailMesh);
      }
      flyingBolts.length = 0;

      for (const d of droplets) {
        scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
      }
      droplets.length = 0;

      for (const r of popRings) {
        scene.remove(r.mesh);
        r.mat.dispose();
      }
      popRings.length = 0;
    };

    const spawnWaterRipple = (x: number, z: number, color = 0xbae6fd, maxScale = 4.2) => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(popRingGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, -0.32, z);
      scene.add(mesh);
      popRings.push({ mesh, mat, age: 0, maxAge: 0.52, maxScale, horizontal: true });
    };

    const spawnPopBurst = (pos: THREE.Vector3, colorNum: number, golden: boolean) => {
      const count = golden ? 28 : 18;
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: golden ? (i % 2 === 0 ? 0xfde047 : 0xffffff) : i % 3 === 0 ? 0xffffff : colorNum,
          transparent: true,
          opacity: 0.92,
        });
        const mesh = new THREE.Mesh(dropletGeo, mat);
        mesh.position.copy(pos);
        mesh.scale.setScalar(0.65 + Math.random() * 1.15);
        scene.add(mesh);

        const speed = 3.2 + Math.random() * 5.8;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        droplets.push({
          mesh,
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.cos(phi) * speed + 1.8,
          vz: Math.sin(phi) * Math.sin(theta) * speed * 0.7,
          age: 0,
          maxAge: 0.38 + Math.random() * 0.3,
          gravity: 11,
        });
      }

      // Shimmering soap-film shockwave ring facing camera
      const ringMat = new THREE.MeshBasicMaterial({
        color: golden ? 0xfde047 : colorNum,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(popRingGeo, ringMat);
      ringMesh.position.copy(pos);
      ringMesh.lookAt(camera.position);
      scene.add(ringMesh);
      popRings.push({
        mesh: ringMesh,
        mat: ringMat,
        age: 0,
        maxAge: golden ? 0.38 : 0.28,
        maxScale: golden ? 6.2 : 4.2,
        horizontal: false,
      });
    };

    // Spawn a rising 3D iridescent bubble from the shimmering lagoon surface below
    const spawnBubble = (cfg: DifficultyConfig, initialY?: number, isDemo = false) => {
      const lanes = [-10.5, -14.5, -18.5];
      const laneZ = lanes[Math.floor(Math.random() * lanes.length)];
      const distFromCam = Math.abs(camera.position.z - laneZ);
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
      const halfW = halfH * camera.aspect;
      const safeHalfW = Math.max(2.5, Math.min(9.5, halfW * 0.74 - cfg.maxRadius));

      let baseX = THREE.MathUtils.randFloat(-safeHalfW, safeHalfW);
      for (let attempt = 0; attempt < 12; attempt++) {
        const candX = THREE.MathUtils.randFloat(-safeHalfW, safeHalfW);
        const crowded = bubbles.some(
          (other) =>
            !other.popped &&
            Math.abs(other.baseX - candX) < cfg.maxRadius * 2.1 &&
            other.y < 2.2
        );
        if (!crowded || attempt === 11) {
          baseX = candX;
          break;
        }
      }

      const golden = !isDemo && Math.random() < cfg.goldenChance;
      const radius = golden
        ? THREE.MathUtils.lerp(cfg.minRadius, cfg.maxRadius, 0.28)
        : THREE.MathUtils.randFloat(cfg.minRadius, cfg.maxRadius);
      const pal = golden
        ? { color: 0xfacc15, emissive: 0xb45309, hex: '#fde047' }
        : BUBBLE_PALETTE[Math.floor(Math.random() * BUBBLE_PALETTE.length)];

      // Multi-part glossy 3D iridescent bubble group
      const group = new THREE.Group();
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: pal.color,
        emissive: pal.emissive,
        emissiveIntensity: golden ? 0.45 : 0.22,
        roughness: 0.06,
        metalness: golden ? 0.35 : 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        iridescence: 1.0,
        iridescenceIOR: 1.33,
        transparent: true,
        opacity: golden ? 0.72 : 0.58,
        depthWrite: false,
      });

      const shellMesh = new THREE.Mesh(bubbleGeo, shellMat);
      shellMesh.scale.setScalar(radius);
      group.add(shellMesh);

      // Crisp specular highlight droplet on upper-left of sphere
      const glint = new THREE.Mesh(specHighlightGeo, specMat);
      glint.position.set(-radius * 0.36, radius * 0.38, radius * 0.58);
      glint.scale.set(radius * 0.9, radius * 0.58, radius * 0.4);
      glint.rotation.z = 0.55;
      group.add(glint);

      // Subtle iridescent outer silhouette rim for razor-sharp contrast against bright sky
      const rimMat = new THREE.MeshBasicMaterial({
        color: golden ? 0xfef08a : 0xe0f2fe,
        transparent: true,
        opacity: golden ? 0.7 : 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rimRing = new THREE.Mesh(innerRimGeo, rimMat);
      rimRing.scale.setScalar(radius);
      rimRing.userData.isBillBoard = true;
      group.add(rimRing);

      // Dedicated invisible raycast sphere on Layer 1
      const hitSphere = new THREE.Mesh(hitSphereGeo, hitSphereMat);
      hitSphere.scale.setScalar(radius);
      hitSphere.layers.set(1);
      group.add(hitSphere);

      const startY = initialY ?? -0.25 - radius * 0.5;
      // Compute upper visible ceiling at this Z depth so bubbles float smoothly all the way across screen
      const lookCenterY = THREE.MathUtils.lerp(camera.position.y, 3.1, distFromCam / 20.3);
      const maxY = lookCenterY + halfH + radius * 1.4;

      // Smaller bubbles float slightly faster
      const sizeRatio =
        cfg.maxRadius > cfg.minRadius
          ? (radius - cfg.minRadius) / (cfg.maxRadius - cfg.minRadius)
          : 0.5;
      const riseSpeed =
        THREE.MathUtils.lerp(cfg.maxRiseSpeed, cfg.minRiseSpeed, sizeRatio) *
        (golden ? 1.18 : 1.0);

      group.position.set(baseX, startY, laneZ);
      scene.add(group);

      const entity: ActiveBubble = {
        id: simRef.current.nextId++,
        group,
        shellMesh,
        shellMat,
        hitSphere,
        radius,
        golden,
        colorHex: pal.hex,
        colorNum: pal.color,
        baseX,
        z: laneZ,
        y: startY,
        riseSpeed,
        swayAmp: cfg.swayAmp * (0.7 + Math.random() * 0.6),
        swayFreq: 1.4 + Math.random() * 1.1,
        swayPhase: Math.random() * Math.PI * 2,
        wobblePhase: Math.random() * Math.PI * 2,
        age: 0,
        spawnedAt: performance.now(),
        popped: false,
        hovered: false,
        maxY,
      };
      hitSphere.userData.bubbleEntity = entity;
      bubbles.push(entity);
      bubbleHitMeshes.push(hitSphere);

      if (initialY === undefined) {
        spawnWaterRipple(baseX, laneZ, golden ? 0xfde047 : 0xbae6fd, radius * 3.4);
      }
    };

    const spawnDemoBubbles = () => {
      clearDynamicEntities();
      const cfg = DIFFICULTIES.normal;
      for (let i = 0; i < 5; i++) {
        spawnBubble(cfg, 1.0 + i * 1.35, true);
      }
    };
    spawnDemoBubbles();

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
      s.goldenPopped = 0;
      s.combo = 0;
      s.maxCombo = 0;
      s.reactionSumMs = 0;
      s.reactionCount = 0;
      s.lastCountdownSec = -1;
      s.drawProgress = 1;
      s.reloadTimer = 0;
      s.recoilZ = 0;
      s.recoilPitch = 0;
      s.spawnTimer = 0;

      clearDynamicEntities();
      // Start with calm staggered rising bubbles based on difficulty
      for (let i = 0; i < cfg.initialCount; i++) {
        spawnBubble(cfg, 0.35 + i * 1.15, false);
      }
      s.spawnTimer = cfg.spawnInterval * 0.65;
      syncHudFromSim(false);
    };

    simRef.current.resetToMenuFn = () => {
      spawnDemoBubbles();
    };

    // -----------------------------------------------------------------------
    // POINTER AIM & CLICK-TO-SHOOT RISING BUBBLES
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
        const hits = _raycaster.intersectObjects(bubbleHitMeshes, false);
        let hovered: ActiveBubble | null = null;
        for (let i = 0; i < hits.length; i++) {
          const cand = hits[i].object.userData.bubbleEntity as ActiveBubble | undefined;
          if (cand && !cand.popped) {
            hovered = cand;
            s.aimWorld.copy(hits[i].point);
            break;
          }
        }
        s.hoveringBubble = hovered !== null;
        if (crosshairRef.current) {
          crosshairRef.current.dataset.hover = s.hoveringBubble ? '1' : '0';
        }
        for (let i = 0; i < bubbles.length; i++) {
          bubbles[i].hovered = bubbles[i] === hovered;
        }
        if (hovered) return;
      }

      if (_raycaster.ray.intersectPlane(_aimPlane, _vecA)) {
        _vecA.y = THREE.MathUtils.clamp(_vecA.y, 0.2, 11.5);
        _vecA.x = THREE.MathUtils.clamp(_vecA.x, -14, 14);
        s.aimWorld.copy(_vecA);
      }
    };

    const onPointerLeave = () => {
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

      if (crosshairRef.current) {
        crosshairRef.current.style.transform = `translate3d(${clickScreenX}px, ${clickScreenY}px, 0)`;
        crosshairRef.current.style.opacity = '1';
      }

      // Raycast strictly onto active rising 3D bubbles (Layer 1)
      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_ndc, camera);
      const intersects = _raycaster.intersectObjects(bubbleHitMeshes, false);

      // Instant tactile crossbow fire feedback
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

      let hitBubble: ActiveBubble | null = null;
      let hitPointWorld: THREE.Vector3 | null = null;

      for (let i = 0; i < intersects.length; i++) {
        const cand = intersects[i].object.userData.bubbleEntity as ActiveBubble | undefined;
        if (cand && !cand.popped) {
          hitBubble = cand;
          hitPointWorld = intersects[i].point.clone();
          break;
        }
      }

      let endPos: THREE.Vector3;
      let hitInfo: FlyingBolt['hitInfo'] = null;

      if (hitBubble && hitPointWorld) {
        endPos = hitBubble.group.position.clone();
        s.aimWorld.copy(endPos);

        // Compute precision closeness to bubble center & size bonus (smaller bubbles = higher reward!)
        const cfg = DIFFICULTIES[s.difficulty];
        const offsetFromCenter = Math.hypot(
          hitPointWorld.x - hitBubble.group.position.x,
          hitPointWorld.y - hitBubble.group.position.y
        );
        const precisionCenter = offsetFromCenter <= hitBubble.radius * 0.42;

        const sizeRatio =
          cfg.maxRadius > cfg.minRadius
            ? (hitBubble.radius - cfg.minRadius) / (cfg.maxRadius - cfg.minRadius)
            : 0.5;
        let basePts = Math.round(THREE.MathUtils.lerp(75, 40, sizeRatio));
        if (precisionCenter) basePts += 20;

        const reactionMs = Math.max(110, Math.min(5000, performance.now() - hitBubble.spawnedAt));
        s.reactionSumMs += reactionMs;
        s.reactionCount += 1;
        s.hits += 1;
        s.combo += 1;
        if (s.combo > s.maxCombo) s.maxCombo = s.combo;
        if (hitBubble.golden) {
          s.goldenPopped += 1;
          s.timeLeft = Math.min(cfg.durationSec + 10, s.timeLeft + 2);
        }

        const comboMult = Math.min(3.0, 1 + Math.floor(s.combo / 4) * 0.25);
        const goldenMult = hitBubble.golden ? 2 : 1;
        const awarded = Math.round(basePts * comboMult * goldenMult);
        s.score += awarded;

        // Lock bubble immediately so rapid clicks won't double-count
        hitBubble.popped = true;
        hitBubble.hovered = false;

        hitInfo = {
          bubble: hitBubble,
          points: awarded,
          comboAtHit: s.combo,
          golden: hitBubble.golden,
          precisionCenter,
          screenX: clickScreenX,
          screenY: clickScreenY,
        };
        syncHudFromSim(false);
      } else {
        // Missed shot -> Deduct points & fire arrow out into the lagoon/sky
        const missPoint = new THREE.Vector3();
        const hitWater = _raycaster.ray.intersectPlane(_waterPlane, _vecB);
        const hitSky = _raycaster.ray.intersectPlane(_farSkyPlane, _vecC);
        if (hitWater && hitWater.z < 1 && hitWater.z > -28) {
          missPoint.copy(hitWater);
        } else if (hitSky) {
          missPoint.copy(hitSky);
        } else {
          missPoint.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, 26);
        }
        endPos = missPoint;
        s.aimWorld.copy(missPoint);

        s.misses += 1;
        s.combo = 0;
        s.score = Math.max(0, s.score - MISS_PENALTY);
        pushCallout(clickScreenX, clickScreenY, `-${MISS_PENALTY}`, '#fb7185', false, 'TRƯỢT!');
        syncHudFromSim(false);
      }

      // Launch fast 3D bolt oriented forward along -Z
      const isHotStreak = s.combo >= 5 || Boolean(hitBubble?.golden);
      const boltMesh = createArrowBoltMesh(isHotStreak);
      boltMesh.position.copy(startPos);
      _lookMat.lookAt(startPos, endPos, _upVec);
      boltMesh.quaternion.setFromRotationMatrix(_lookMat);
      scene.add(boltMesh);

      const trailMat = new THREE.MeshBasicMaterial({
        color: isHotStreak ? 0xfde047 : 0xe0f2fe,
        transparent: true,
        opacity: isHotStreak ? 0.68 : 0.45,
        depthWrite: false,
      });
      const trailMesh = new THREE.Mesh(trailGeo, trailMat);
      trailMesh.position.copy(startPos);
      trailMesh.quaternion.copy(boltMesh.quaternion);
      scene.add(trailMesh);

      const dist = startPos.distanceTo(endPos);
      const flightDuration = THREE.MathUtils.clamp(dist / 210, 0.065, 0.115);

      flyingBolts.push({
        mesh: boltMesh,
        trailMesh,
        startPos,
        endPos,
        arcHeight: Math.min(0.35, dist * 0.012),
        elapsed: 0,
        duration: flightDuration,
        hitInfo,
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
    // CONTINUOUS 3D RENDER & SIMULATION LOOP (with Software WebGL Guard)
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

      // 1. Animate shimmering water ripples & bobbing buoys
      waterTex.offset.y = (elapsedSec * 0.03) % 1;
      waterTex.offset.x = Math.sin(elapsedSec * 0.25) * 0.04;
      for (let i = 0; i < buoys.length; i++) {
        const buoy = buoys[i];
        const ph = buoy.userData.phase as number;
        buoy.position.y = -0.22 + Math.sin(elapsedSec * 2.1 + ph) * 0.07;
        buoy.rotation.z = Math.sin(elapsedSec * 1.7 + ph) * 0.1;
      }

      // 2. Smooth 3D Crossbow Aiming, Recoil & Bowstring Reload
      s.smoothAimWorld.x = THREE.MathUtils.damp(s.smoothAimWorld.x, s.aimWorld.x, 22, dt);
      s.smoothAimWorld.y = THREE.MathUtils.damp(s.smoothAimWorld.y, s.aimWorld.y, 22, dt);
      s.smoothAimWorld.z = THREE.MathUtils.damp(s.smoothAimWorld.z, s.aimWorld.z, 22, dt);

      s.recoilZ = THREE.MathUtils.damp(s.recoilZ, 0, 18, dt);
      s.recoilPitch = THREE.MathUtils.damp(s.recoilPitch, 0, 16, dt);
      s.fovKick = THREE.MathUtils.damp(s.fovKick, 0, 14, dt);
      s.crosshairPulse = THREE.MathUtils.damp(s.crosshairPulse, 0, 18, dt);

      if (Math.abs(camera.fov - (50 + s.fovKick)) > 0.02) {
        camera.fov = 50 + s.fovKick;
        camera.updateProjectionMatrix();
      }

      const swayX = Math.sin(elapsedSec * 1.5) * 0.012;
      const swayY = Math.cos(elapsedSec * 2.1) * 0.008;
      crossbowAnchor.position.set(swayX, 1.84 + swayY, 4.2 + s.recoilZ);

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

      crossbow.sightGlowMat.emissiveIntensity = s.hoveringBubble ? 2.8 : 1.2;

      if (crosshairRef.current && s.phase === 'playing') {
        const inner = crosshairRef.current.firstElementChild as HTMLElement | null;
        if (inner) {
          const sc = 1 + s.crosshairPulse * 0.35 - (s.hoveringBubble ? 0.1 : 0);
          inner.style.transform = `scale(${sc.toFixed(3)})`;
        }
      }

      // 3. Match Countdown & Continuous Rising Bubble Spawning
      if (s.phase === 'playing') {
        const cfg = DIFFICULTIES[s.difficulty];
        s.timeLeft -= dt;
        s.elapsedPlaying += dt;

        const ceilSec = Math.ceil(s.timeLeft);
        if (ceilSec <= 5 && ceilSec >= 1 && ceilSec !== s.lastCountdownSec) {
          s.lastCountdownSec = ceilSec;
          crossbowAudio.playCountdownTick(ceilSec === 1);
        }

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
          const activeCount = bubbles.filter((b) => !b.popped).length;
          if (activeCount < cfg.maxBubbles) {
            s.spawnTimer -= dt;
            if (s.spawnTimer <= 0) {
              spawnBubble(cfg, undefined, false);
              s.spawnTimer = activeCount === 0 ? cfg.spawnInterval * 0.45 : cfg.spawnInterval;
            }
          }

          hudTickAccum += dt;
          if (hudTickAccum >= 0.08) {
            hudTickAccum = 0;
            syncHudFromSim(false);
          }
        }
      }

      // 4. Float Rising 3D Bubbles Smoothly Upward (works in menu backdrop & playing)
      if (s.phase !== 'paused') {
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.age += dt;
          b.y += b.riseSpeed * dt;
          const x = b.baseX + Math.sin(b.age * b.swayFreq + b.swayPhase) * b.swayAmp;
          b.group.position.set(x, b.y, b.z);

          // Organic soap-bubble squash & stretch breathing
          const w = Math.sin(b.age * 4.2 + b.wobblePhase) * 0.045;
          b.group.scale.set(1 + w, 1 - w, 1 + w);

          // Hover highlight glow so player feels crisp aim confirmation
          const targetEmissive = b.golden ? 0.55 : b.hovered ? 0.65 : 0.22;
          b.shellMat.emissiveIntensity = THREE.MathUtils.damp(
            b.shellMat.emissiveIntensity,
            targetEmissive,
            16,
            dt
          );

          // Keep subtle silhouette rim billboarded toward camera
          for (let c = 0; c < b.group.children.length; c++) {
            const child = b.group.children[c];
            if (child.userData.isBillBoard) {
              child.lookAt(camera.position);
            }
          }

          // Recycle demo bubbles smoothly on start screen; despawn escaped bubbles during play
          if (b.y > b.maxY) {
            if (s.phase === 'menu') {
              b.y = -0.4;
            } else if (!b.popped) {
              removeBubble(b);
              bubbles.splice(i, 1);
            }
          }
        }

        // 5. Advance Flying 3D Bolts & Pop Target Bubbles on Impact!
        for (let i = flyingBolts.length - 1; i >= 0; i--) {
          const fb = flyingBolts[i];
          fb.elapsed += dt;
          const progress = Math.min(1, fb.elapsed / fb.duration);

          // Dynamically track moving bubble center during bolt's 0.08s flight so moving hits feel razor-sharp
          if (fb.hitInfo) {
            fb.endPos.copy(fb.hitInfo.bubble.group.position);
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
          const trailMat = fb.trailMesh.material as THREE.MeshBasicMaterial;
          trailMat.opacity = (1 - progress * 0.65) * 0.55;

          if (progress >= 1) {
            scene.remove(fb.mesh);
            scene.remove(fb.trailMesh);
            trailMat.dispose();

            if (fb.hitInfo) {
              const { bubble, points, comboAtHit, golden, precisionCenter, screenX, screenY } =
                fb.hitInfo;
              crossbowAudio.playBubblePop(comboAtHit, golden);
              spawnPopBurst(bubble.group.position, bubble.colorNum, golden);

              const idx = bubbles.indexOf(bubble);
              if (idx !== -1) {
                removeBubble(bubble);
                bubbles.splice(idx, 1);
              }

              const subtext = golden
                ? 'BÓNG VÀNG +2s'
                : precisionCenter
                ? 'CHUẨN TÂM!'
                : comboAtHit >= 4
                ? `CHUỖI ×${comboAtHit}`
                : undefined;
              pushCallout(
                screenX,
                screenY,
                `+${points}`,
                golden ? '#fde047' : bubble.colorHex,
                golden || precisionCenter,
                subtext
              );
            } else {
              crossbowAudio.playMiss();
              if (fb.endPos.y <= 0.1) {
                spawnWaterRipple(fb.endPos.x, fb.endPos.z, 0xe0f2fe, 2.8);
              }
            }

            flyingBolts.splice(i, 1);
          }
        }

        // 6. Animate Water Droplets Burst
        for (let i = droplets.length - 1; i >= 0; i--) {
          const d = droplets[i];
          d.age += dt;
          d.vy -= d.gravity * dt;
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          const sc = Math.max(0.01, 1 - d.age / d.maxAge);
          d.mesh.scale.setScalar(sc);
          if (d.age >= d.maxAge || d.mesh.position.y < -0.5) {
            scene.remove(d.mesh);
            (d.mesh.material as THREE.Material).dispose();
            droplets.splice(i, 1);
          }
        }

        // 7. Animate Pop Shockwave & Water Ripples
        for (let i = popRings.length - 1; i >= 0; i--) {
          const r = popRings[i];
          r.age += dt;
          const t = Math.min(1, r.age / r.maxAge);
          const eased = 1 - Math.pow(1 - t, 3);
          r.mesh.scale.setScalar(0.35 + eased * r.maxScale);
          r.mat.opacity = (1 - t) * (r.horizontal ? 0.65 : 0.9);
          if (t >= 1) {
            scene.remove(r.mesh);
            r.mat.dispose();
            popRings.splice(i, 1);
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
      clearDynamicEntities();
      woodTex.dispose();
      waterTex.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [pushCallout, syncHudFromSim]);

  const getRankInfo = () => {
    const score = hud.score;
    if (score >= 2200) return { stars: 3, title: 'Bậc Thầy Bắn Bóng', accent: 'text-amber-300' };
    if (score >= 1200) return { stars: 2, title: 'Xạ Thủ Phản Xạ', accent: 'text-cyan-300' };
    return { stars: 1, title: 'Tân Binh Bắn Nỏ', accent: 'text-sky-300' };
  };

  const rank = getRankInfo();
  const isUrgentTime = phase === 'playing' && hud.timeLeft <= 5.5;

  return (
    <GameCoach phase={phase} mouse="aim">
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none text-slate-100"
    >
      {/* Isolated WebGL 3D Canvas Container */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        className={`absolute inset-0 w-full h-full ${phase === 'playing' ? 'cursor-none' : 'cursor-default'}`}
      />

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <h2 className="text-2xl font-bold text-cyan-300 mb-2">Không thể khởi tạo đồ họa 3D</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            Trình duyệt hiện chưa hỗ trợ WebGL để hiển thị trò chơi bắn bong bóng 3D.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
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
        className="pointer-events-none absolute top-0 left-0 z-30 -ml-6 -mt-6 w-12 h-12 flex items-center justify-center group"
      >
        <div className="w-10 h-10 relative flex items-center justify-center transition-transform duration-75">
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
            <circle cx="24" cy="24" r="2.6" fill="#38bdf8" />
          </svg>
        </div>
      </div>

      {/* FLOATING 2D SCORE CALLOUTS */}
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

      {/* TOP MINIMAL HUD BAR */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 py-3">
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            ← Thoát
          </button>
          <span className="hidden sm:inline-block font-bold text-sm tracking-wide text-cyan-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] whitespace-nowrap">
            Nỏ Xạ Thủ <span className="text-white/45 font-normal mx-1">·</span> Bắn Bong Bóng
          </span>
        </div>

        {(phase === 'playing' || phase === 'paused') && (
          <div className="pointer-events-auto flex items-center gap-4 sm:gap-6 px-4 py-2 rounded-xl bg-slate-950/85 border border-white/15 shadow-lg">
            <div className="text-center">
              <div className="text-[10px] font-medium text-slate-400">Điểm</div>
              <div className="text-lg font-extrabold text-cyan-300 tabular-nums leading-tight">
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
              <div className="text-lg font-extrabold text-amber-300 tabular-nums leading-tight">
                ×{hud.combo}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden sm:block" />

            <div className="text-center hidden md:block">
              <div className="text-[10px] font-medium text-slate-400">Chính xác</div>
              <div className="text-lg font-extrabold text-emerald-300 tabular-nums leading-tight">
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
              className="px-3 py-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-cyan-200 hover:text-cyan-100 transition-colors whitespace-nowrap shrink-0"
            >
              {phase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          )}
        </div>
      </header>

      {/* START / MODE & DIFFICULTY OVERLAY */}
      {phase === 'menu' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/92 border border-cyan-400/35 shadow-2xl p-6 text-center">
            <h1 className="text-3xl font-extrabold text-white tracking-tight mb-4">
              Nỏ Xạ Thủ
            </h1>

            {onChangeMode && (
              <CrossbowModeSwitcher activeMode={activeMode} onSelectMode={onChangeMode} />
            )}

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
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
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

            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mb-5 tabular-nums">
              <span>
                Kỷ lục:{' '}
                <strong className="text-cyan-300">
                  {bestScores[difficulty].toLocaleString()}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Bóng vàng ×2</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-300">Trượt -{MISS_PENALTY}</span>
            </div>

            <button
              type="button"
              onClick={() => handleStartGame(difficulty)}
              className="w-full sm:w-auto px-10 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-base shadow-lg transition-colors cursor-pointer"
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
              Nhấn Tiếp tục hoặc phím ESC để tiếp tục bắn bong bóng.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors"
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
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/95 border border-cyan-400/35 shadow-2xl p-6 sm:p-7 text-center">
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

            <div className="py-3 mb-5 border-y border-white/10">
              <div className="text-xs text-slate-400">Tổng điểm</div>
              <div className="text-4xl font-black text-white tabular-nums mt-0.5">
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-center">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Bóng nổ</div>
                <div className="text-lg font-extrabold text-cyan-300 tabular-nums">
                  {hud.hits}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400">Chính xác</div>
                <div className="text-lg font-extrabold text-emerald-300 tabular-nums">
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
              <span>Bóng vàng: <strong className="text-amber-300">{hud.goldenPopped}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Chuỗi cao nhất: <strong className="text-cyan-300">×{hud.maxCombo}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Bắn trượt: <strong className="text-rose-300">{hud.misses}</strong></span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleStartGame(difficulty)}
                className="px-6 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-sm transition-colors"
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

export default CrossbowBubbleGame;
