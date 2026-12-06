
import React, { useEffect, useState, useRef } from 'react';
import { GAME_WORDS } from '../constants';

interface SpaceExpeditionGameProps {
  onExit: () => void;
}

type GameState = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory';
type WeaponType = 'machine' | 'laser' | 'electric' | 'rocket' | 'minigun' | 'bow';
type GameMode = 'campaign' | 'survival';
type Difficulty = 'easy' | 'normal' | 'hard';

interface Enemy {
  id: number;
  type: 'ship' | 'asteroid' | 'boss';
  x: number; // 0-100%
  y: number; // 0-100%
  hp: number;
  speed: number;
  maxHp: number;
  isFinalBoss?: boolean; // New property for visual distinction
  targetX?: number; // For Boss random movement
  targetY?: number; // For Boss random movement
}

interface Projectile {
  id: number;
  type: 'bullet' | 'rocket' | 'arrow'; // Distinguish types
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  isHoming: boolean;
  damage: number; // Damage carried by projectile
  blastRadius: number; // For rockets
  scale: number; // Visual scale
  color?: string; // Optional custom color override
  rotation?: number; // For arrows (radians)
  pierceLeft?: number; // How many targets it can pierce
  ignoredIds?: number[]; // List of enemies already hit (Standard pierce)
  hitCooldowns?: Record<number, number>; // For Ultimate Arrow: EnemyID -> Time of last hit
  isUltimate?: boolean; // For Lv70+ arrow behavior
}

interface BossProjectile {
  id: number;
  type: 'orb' | 'missile' | 'bomb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  curve?: number; // For missiles
  isFinal?: boolean;
}

interface VisualLaser {
  id: number;
  x: number;
  width: number;
  opacity: number;
  color: string;
}

interface VisualLightning {
  id: number;
  points: string; // SVG polyline points string
  opacity: number;
  color: string;
  width: number;
}

interface Item {
  id: number;
  word: string;
  type: 'upgrade' | 'health' | 'missile';
  x: number;
  y: number;
  typedIndex: number;
}

interface Explosion {
  id: number;
  x: number;
  y: number;
  scale: number;
  color: string;
  createdAt: number;
  blastRadius?: number; // Visual radius for AOE
}

interface NukeState {
    active: boolean;
    phase: 'flight' | 'explosion'; // flight: moving to center, explosion: expanding ring
    x: number;
    y: number;
    shockwaveRadius: number; // 0 to 100+
    flashOpacity: number; // 1 to 0
}

const PLAYER_Y = 90;

const WEAPONS: Record<WeaponType, { label: string, color: string, icon: string }> = {
    machine: { label: 'Machine Gun', color: 'text-cyan-400', icon: '🔫' },
    minigun: { label: 'Gatling', color: 'text-yellow-400', icon: '🌪️' },
    laser: { label: 'Laser', color: 'text-red-500', icon: '🔦' },
    electric: { label: 'Súng Điện', color: 'text-purple-400', icon: '⚡' },
    rocket: { label: 'Tên Lửa', color: 'text-orange-500', icon: '🚀' },
    bow: { label: 'Thần Cung', color: 'text-emerald-400', icon: '🏹' }
};

const DIFFICULTY_CONFIG = {
    easy: { label: 'Dễ', spawnRateMult: 1.2, enemyHpMult: 0.8, lives: 5 },
    normal: { label: 'Thường', spawnRateMult: 1.0, enemyHpMult: 1.0, lives: 3 },
    hard: { label: 'Khó', spawnRateMult: 0.7, enemyHpMult: 1.5, lives: 1 }
};

// --- HELPERS ---

// Helper to generate random phrase
const generateRandomWord = () => GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)];

const SPECIAL_CHARS = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];

const generateMissileCode = () => {
    let code = "";
    for(let i = 0; i < 1; i++) {
        code += SPECIAL_CHARS[Math.floor(Math.random() * SPECIAL_CHARS.length)];
    }
    return code;
};

const generateWeaponCode = (prefix: number) => {
    let code = prefix.toString();
    for(let i = 0; i < 2; i++) {
        code += Math.floor(Math.random() * 10).toString();
    }
    return code;
};

const WEAPON_PREFIX_MAP: Record<WeaponType, number> = {
    machine: 1,
    minigun: 2,
    laser: 3,
    electric: 4,
    rocket: 5,
    bow: 6
};

// Helper to generate jagged lightning points
const generateLightningPoints = (x1: number, y1: number, x2: number, y2: number) => {
    const segments = 8; // Number of jagged segments
    let points = `${x1},${y1}`;
    
    // Percentage step
    const dx = (x2 - x1) / segments;
    const dy = (y2 - y1) / segments;

    for (let i = 1; i < segments; i++) {
        // Base point on the line
        let px = x1 + dx * i;
        let py = y1 + dy * i;
        
        // Add perpendicular randomness (jaggedness)
        // Simple jitter: random offset in x and y
        const jitter = 2; // % screen width jitter
        px += (Math.random() - 0.5) * jitter;
        py += (Math.random() - 0.5) * jitter;
        
        points += ` ${px},${py}`;
    }
    
    points += ` ${x2},${y2}`;
    return points;
};

// --- VISUALS ---

const PlayerShipSVG = () => (
  <svg viewBox="0 0 100 100" className="w-24 h-24 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">
    <path d="M50,10 L80,80 L50,70 L20,80 Z" fill="#0891b2" stroke="#22d3ee" strokeWidth="2" />
    <path d="M50,10 L50,70" stroke="#67e8f9" strokeWidth="1" opacity="0.5" />
    <circle cx="50" cy="50" r="5" fill="#cffafe" className="animate-pulse" />
    <path d="M20,80 L15,90 M80,80 L85,90" stroke="#f472b6" strokeWidth="2" />
  </svg>
);

const BowSVG = () => (
    <svg viewBox="0 0 100 100" className="w-24 h-24 overflow-visible drop-shadow-[0_0_15px_rgba(16,185,129,0.8)]">
        <defs>
            <filter id="bowGlow">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        </defs>
        <g transform="translate(10, 10) scale(0.8)">
            {/* Bow Wood - Curve D shape, bulging Right (Target direction) */}
            <path d="M30,0 Q90,50 30,100" fill="none" stroke="#10b981" strokeWidth="6" strokeLinecap="round" style={{filter: 'url(#bowGlow)'}} />
            <path d="M30,0 Q90,50 30,100" fill="none" stroke="#064e3b" strokeWidth="2" strokeLinecap="round" />
            
            {/* String - Vertical on Left */}
            <path d="M30,0 L30,100" fill="none" stroke="#ecfdf5" strokeWidth="1" opacity="0.8" />
            
            {/* Handle */}
            <rect x="26" y="40" width="8" height="20" fill="#065f46" rx="2" />
            
            {/* Arrow Loaded (Visual only) - Points Right */}
            <path d="M30,50 L90,50" stroke="#fbbf24" strokeWidth="2" opacity="0.5" />
            <path d="M85,45 L90,50 L85,55" stroke="#fbbf24" strokeWidth="2" fill="none" opacity="0.5" />
        </g>
    </svg>
);

const ArrowSVG = ({ color }: { color?: string }) => (
    <svg viewBox="0 0 60 20" className="w-full h-full overflow-visible">
        {/* Shaft */}
        <rect x="5" y="9" width="40" height="2" fill={color || "#fbbf24"} />
        
        {/* Head (Right) */}
        <path d="M45,6 L55,10 L45,14 L48,10 Z" fill={color || "#f59e0b"} />
        
        {/* Fletching (Tail) */}
         <path d="M0,10 L5,6 L8,10 L5,14 Z" fill={color || "#fff"} opacity="0.9" />
    </svg>
);

const BigMissileSVG = () => (
    <svg viewBox="0 0 60 120" className="w-16 h-32 drop-shadow-[0_0_20px_rgba(249,115,22,0.8)] overflow-visible">
        {/* Flame */}
        <path d="M30,110 Q40,140 30,160 Q20,140 30,110" fill="#f97316" className="animate-pulse" />
        <path d="M30,110 Q35,130 30,140 Q25,130 30,110" fill="#fef3c7" />
        
        {/* Fins */}
        <path d="M15,90 L0,110 L30,100 Z" fill="#475569" stroke="#94a3b8" />
        <path d="M45,90 L60,110 L30,100 Z" fill="#475569" stroke="#94a3b8" />
        
        {/* Body */}
        <rect x="20" y="20" width="20" height="90" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
        
        {/* Warhead */}
        <path d="M20,20 L30,0 L40,20 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
        
        {/* Symbol */}
        <circle cx="30" cy="50" r="6" fill="#fbbf24" />
        <path d="M30,44 L30,56 M24,50 L36,50" stroke="#000" strokeWidth="2" />
    </svg>
);

const ProjectileRocketSVG = () => (
    <svg viewBox="0 0 40 80" className="w-full h-full overflow-visible">
        {/* Thrust Flame */}
        <path d="M20,65 Q25,80 20,95 Q15,80 20,65" fill="#f59e0b" className="animate-pulse" opacity="0.8" />
        <path d="M20,65 Q22,75 20,80 Q18,75 20,65" fill="#fef3c7" />

        {/* Fins */}
        <path d="M10,55 L5,70 L20,60 Z" fill="#334155" />
        <path d="M30,55 L35,70 L20,60 Z" fill="#334155" />

        {/* Body */}
        <rect x="15" y="15" width="10" height="50" rx="2" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
        
        {/* Warhead */}
        <path d="M15,15 L20,0 L25,15 Z" fill="currentColor" stroke="currentColor" strokeWidth="1" />
        
        {/* Detail */}
        <rect x="15" y="25" width="10" height="1" fill="#475569" opacity="0.5" />
        <rect x="15" y="35" width="10" height="1" fill="#475569" opacity="0.5" />
    </svg>
);

const EnemyShipSVG = () => (
    <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-md">
        <path d="M20,20 L50,80 L80,20 L50,30 Z" fill="#be185d" stroke="#f472b6" strokeWidth="2" transform="rotate(180, 50, 50)" />
        <circle cx="50" cy="50" r="8" fill="#500724" />
    </svg>
);

const BossSVG = ({ isFinal }: { isFinal?: boolean }) => (
    <svg viewBox="0 0 200 200" className={`w-48 h-48 drop-shadow-[0_0_20px_rgba(168,85,247,0.8)] ${isFinal ? 'scale-125' : ''}`}>
        <defs>
            <linearGradient id={isFinal ? "finalBossGrad" : "bossGrad"} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={isFinal ? "#7f1d1d" : "#4c1d95"} />
                <stop offset="100%" stopColor={isFinal ? "#ef4444" : "#a855f7"} />
            </linearGradient>
        </defs>
        {/* Main Hull */}
        <path d="M100,180 L180,50 L100,20 L20,50 Z" fill={isFinal ? "url(#finalBossGrad)" : "url(#bossGrad)"} stroke={isFinal ? "#fecaca" : "#d8b4fe"} strokeWidth="4" />
        {/* Core */}
        <circle cx="100" cy="80" r={isFinal ? 30 : 20} fill="#000" stroke={isFinal ? "#ef4444" : "#f472b6"} strokeWidth="3" className="animate-pulse" />
        <circle cx="100" cy="80" r={isFinal ? 15 : 10} fill={isFinal ? "#ef4444" : "#f472b6"} />
        {/* Spikes */}
        <path d="M20,50 L10,20 L30,40" fill={isFinal ? "#991b1b" : "#6b21a8"} />
        <path d="M180,50 L190,20 L170,40" fill={isFinal ? "#991b1b" : "#6b21a8"} />
        {/* Guns */}
        <rect x="60" y="140" width="10" height="30" fill={isFinal ? "#fca5a5" : "#d8b4fe"} />
        <rect x="130" y="140" width="10" height="30" fill={isFinal ? "#fca5a5" : "#d8b4fe"} />
    </svg>
);

const AsteroidSVG = () => (
    <svg viewBox="0 0 100 100" className="w-20 h-20 drop-shadow-md animate-[spin_10s_linear_infinite]">
        <path d="M20,30 L40,10 L70,15 L90,40 L80,80 L40,90 L10,60 Z" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="30" cy="40" r="5" fill="#334155" />
        <circle cx="60" cy="70" r="8" fill="#334155" />
    </svg>
);

const ItemOrbSVG = ({ type, word, typedIndex }: { type: string, word: string, typedIndex: number }) => {
    let colorClass = "";
    let icon = "";
    
    if (type === 'upgrade') {
        colorClass = "text-yellow-400 bg-yellow-900/50 border-yellow-400 shadow-yellow-400/50";
        icon = "⬆️";
    } else if (type === 'health') {
        colorClass = "text-green-400 bg-green-900/50 border-green-400 shadow-green-400/50";
        icon = "❤️";
    } else {
        colorClass = "text-red-400 bg-red-900/50 border-red-400 shadow-red-400/50";
        icon = "🚀";
    }

    return (
        <div className="relative flex flex-col items-center justify-center">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 animate-bounce shadow-[0_0_15px_currentColor] ${colorClass}`}>
                <span className="text-xl">{icon}</span>
            </div>
            <div className="absolute top-full mt-1 bg-black/80 px-2 py-0.5 rounded border border-white/20 whitespace-nowrap z-50 text-xs">
                <span className="text-green-400 font-bold">{word.slice(0, typedIndex)}</span>
                <span className="text-white font-bold">{word.slice(typedIndex)}</span>
            </div>
        </div>
    );
};

// --- MAIN GAME ---

const SpaceExpeditionGame: React.FC<SpaceExpeditionGameProps> = ({ onExit }) => {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [gameMode, setGameMode] = useState<GameMode>('campaign');
  
  const [score, setScore] = useState(0);
  const [weaponLevel, setWeaponLevel] = useState(1);
  const [missileCount, setMissileCount] = useState(0); 
  const [currentWeapon, setCurrentWeapon] = useState<WeaponType>('machine');
  const [playerX, setPlayerX] = useState(50);
  const [currentWave, setCurrentWave] = useState(1);
  const [lives, setLives] = useState(3);
  
  // Player State for death/respawn
  const [isPlayerDead, setIsPlayerDead] = useState(false);
  const [isPlayerInvincible, setIsPlayerInvincible] = useState(false);
  
  // Weapon Switching Words
  const [weaponWords, setWeaponWords] = useState<Record<string, string>>({
      machine: generateWeaponCode(WEAPON_PREFIX_MAP.machine),
      minigun: generateWeaponCode(WEAPON_PREFIX_MAP.minigun),
      laser: generateWeaponCode(WEAPON_PREFIX_MAP.laser),
      electric: generateWeaponCode(WEAPON_PREFIX_MAP.electric),
      rocket: generateWeaponCode(WEAPON_PREFIX_MAP.rocket),
      bow: generateWeaponCode(WEAPON_PREFIX_MAP.bow)
  });

  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [bossProjectiles, setBossProjectiles] = useState<BossProjectile[]>([]);
  
  const [visualLasers, setVisualLasers] = useState<VisualLaser[]>([]);
  const [visualLightnings, setVisualLightnings] = useState<VisualLightning[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);

  // Typing State
  const [missileSentence, setMissileSentence] = useState(generateMissileCode());
  const [missileTypedIndex, setMissileTypedIndex] = useState(0);
  const [activeTargetId, setActiveTargetId] = useState<number | 'missile' | WeaponType | null>(null);
  
  // Nuke State
  const [nukeState, setNukeState] = useState<NukeState>({ active: false, phase: 'flight', x: 50, y: 100, shockwaveRadius: 0, flashOpacity: 0 });

  // Mouse Position for Bow Aiming
  const mousePosRef = useRef<{x: number, y: number}>({ x: 50, y: 50 });

  // Refs
  const gameLoopRef = useRef<number>(0);
  const lastShotTimeRef = useRef<number>(0);
  const lastSpawnTimeRef = useRef<number>(0);
  const lastBossFireTimeRef = useRef<number>(0);
  const bossSpawnedRef = useRef<boolean>(false);
  const enemiesSpawnedCountRef = useRef<number>(0); 
  const rocketAlternatorRef = useRef<number>(0); // 0 or 1 for alternating fire
  const lastBossDeathTimeRef = useRef<number>(0); // Track when last boss died
  
  const enemiesRef = useRef<Enemy[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const bossProjectilesRef = useRef<BossProjectile[]>([]); 
  const weaponLevelRef = useRef(1);
  const currentWeaponRef = useRef<WeaponType>('machine');
  const missileCountRef = useRef(0);
  const currentWaveRef = useRef(1);
  const nukeStateRef = useRef<NukeState>({ active: false, phase: 'flight', x: 50, y: 100, shockwaveRadius: 0, flashOpacity: 0 });
  
  // Movement Refs
  const playerXRef = useRef(50);
  const movementRef = useRef({ left: false, right: false });

  // Death/Respawn/Lives Refs
  const livesRef = useRef(3);
  const isPlayerDeadRef = useRef(false);
  const invincibleUntilRef = useRef(0);

  // Sync refs
  useEffect(() => { enemiesRef.current = enemies; }, [enemies]);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { projectilesRef.current = projectiles; }, [projectiles]);
  useEffect(() => { bossProjectilesRef.current = bossProjectiles; }, [bossProjectiles]);
  useEffect(() => { weaponLevelRef.current = weaponLevel; }, [weaponLevel]);
  useEffect(() => { currentWeaponRef.current = currentWeapon; }, [currentWeapon]);
  useEffect(() => { missileCountRef.current = missileCount; }, [missileCount]);
  useEffect(() => { currentWaveRef.current = currentWave; }, [currentWave]);
  useEffect(() => { livesRef.current = lives; }, [lives]);
  // We do NOT sync nukeStateRef from state to avoid loop. We sync Ref -> State for render.

  const startGame = () => {
      const startingLives = DIFFICULTY_CONFIG[difficulty].lives;
      setScore(0);
      setWeaponLevel(1);
      setMissileCount(1);
      setCurrentWeapon('machine');
      setWeaponWords({
          machine: generateWeaponCode(WEAPON_PREFIX_MAP.machine),
          minigun: generateWeaponCode(WEAPON_PREFIX_MAP.minigun),
          laser: generateWeaponCode(WEAPON_PREFIX_MAP.laser),
          electric: generateWeaponCode(WEAPON_PREFIX_MAP.electric),
          rocket: generateWeaponCode(WEAPON_PREFIX_MAP.rocket),
          bow: generateWeaponCode(WEAPON_PREFIX_MAP.bow)
      });
      setMissileSentence(generateMissileCode());
      setPlayerX(50);
      setCurrentWave(1);
      setLives(startingLives);
      setEnemies([]);
      setItems([]);
      setProjectiles([]);
      setBossProjectiles([]);
      setExplosions([]);
      playerXRef.current = 50;
      bossSpawnedRef.current = false;
      enemiesSpawnedCountRef.current = 0; 
      bossProjectilesRef.current = []; 
      rocketAlternatorRef.current = 0;
      lastBossDeathTimeRef.current = 0;
      nukeStateRef.current = { active: false, phase: 'flight', x: 50, y: 100, shockwaveRadius: 0, flashOpacity: 0 };
      
      // Reset Death state
      setIsPlayerDead(false);
      setIsPlayerInvincible(false);
      isPlayerDeadRef.current = false;
      invincibleUntilRef.current = 0;
      livesRef.current = startingLives;

      setGameState('playing');
  };

  const killPlayer = () => {
      if (isPlayerDeadRef.current) return;
      
      const now = Date.now();
      
      // Decrement Lives
      const remainingLives = livesRef.current - 1;
      setLives(remainingLives);
      livesRef.current = remainingLives;

      isPlayerDeadRef.current = true;
      setIsPlayerDead(true);
      
      // Create Player Explosion
      setExplosions(prev => [...prev, { id: now, x: playerXRef.current, y: PLAYER_Y, scale: 3, color: 'cyan', createdAt: now }]);

      // Check Game Over
      if (remainingLives < 0) {
          setTimeout(() => {
              setGameState('gameover');
          }, 1000); // Wait 1s to see explosion
          return;
      }

      // Weapon Penalty Logic (Only if continuing)
      setWeaponLevel(prev => {
          if (prev >= 10) return prev - 5;
          if (prev >= 5) return prev - 2;
          return Math.max(1, prev - 1);
      });

      // Respawn Timeout (2 seconds)
      setTimeout(() => {
          // If game over happened during timeout, don't respawn
          if (livesRef.current < 0) return;

          isPlayerDeadRef.current = false;
          setIsPlayerDead(false);
          
          // Invincibility (3 seconds)
          const invUntil = Date.now() + 3000;
          invincibleUntilRef.current = invUntil;
          setIsPlayerInvincible(true);

          setTimeout(() => {
             setIsPlayerInvincible(false);
          }, 3000);

      }, 2000);
  };

  const togglePause = () => {
      if (gameState === 'playing') setGameState('paused');
      else if (gameState === 'paused') setGameState('playing');
  };

  // Mouse Move Handler for Bow Aiming
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (gameState !== 'playing') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      mousePosRef.current = { x, y };
  };

  // --- GAME LOOP ---
  useEffect(() => {
    if (gameState !== 'playing') return;

    const gameTick = () => {
         const now = Date.now();
         const BOSS_SPAWN_THRESHOLD = 50; 

         // Update invincibility state for render if needed (handled by timeout mostly, but double check)
         if (now > invincibleUntilRef.current && isPlayerInvincible) {
             // setIsPlayerInvincible(false); // Done in timeout
         }

         let currentEnemies = [...enemiesRef.current];
         let currentProjs = [...projectilesRef.current];
         let newBossProjectiles = [...bossProjectilesRef.current]; 
         let scoreAdd = 0;

         // HELPER: Spawn Loot
         const checkAndSpawnLoot = (x: number, y: number, enemyType: string) => {
             if (enemyType !== 'ship' && enemyType !== 'boss') return;
             
             let itemType: 'health' | 'upgrade' | 'missile' | null = null;
             
             // Normal Logic
             const rand = Math.random();
             if (enemyType === 'boss') {
                 itemType = Math.random() > 0.5 ? 'upgrade' : 'missile';
             } else {
                 if (rand < 0.05) itemType = 'missile';
                 else if (rand < 0.06) itemType = 'health'; // ~1%
                 else if (rand < 0.35) itemType = 'upgrade';
             }

             if (itemType) {
                 setItems(prev => [...prev, {
                     id: Math.random(), word: generateRandomWord(), type: itemType, x: x, y: y, typedIndex: 0
                 }]);
             }
         };
         
         // 0. MOVEMENT PHYSICS
         if (movementRef.current.left) playerXRef.current = Math.max(3, playerXRef.current - 0.5);
         if (movementRef.current.right) playerXRef.current = Math.min(97, playerXRef.current + 0.5);
         setPlayerX(playerXRef.current);
         const currentPlayerX = playerXRef.current; 

         // --- NUKE LOGIC ---
         const nuke = nukeStateRef.current;
         if (nuke.active) {
             if (nuke.phase === 'flight') {
                 // Fly upwards
                 nuke.y -= 0.8; // Speed of missile
                 if (nuke.y <= 50) {
                     // DETONATE!
                     nuke.phase = 'explosion';
                     nuke.shockwaveRadius = 0;
                     nuke.flashOpacity = 1;
                     
                     // Damage logic trigger
                     setExplosions(prev => [...prev, { id: now, x: 50, y: 50, scale: 50, color: '#fff', createdAt: now }]);
                     bossProjectilesRef.current = [];
                     newBossProjectiles = [];
                     setBossProjectiles([]);
                     
                     currentEnemies = currentEnemies.map(e => {
                         if (e.type === 'boss') {
                             e.hp -= 200; 
                             if (e.hp <= 0) {
                                 scoreAdd += e.isFinalBoss ? 5000 : 500;
                                 setExplosions(prev => [...prev, { id: Math.random(), x: e.x, y: e.y, scale: 4, color: 'orange', createdAt: now }]);
                                 checkAndSpawnLoot(e.x, e.y, e.type);
                                 lastBossDeathTimeRef.current = now; // Mark boss death time
                                 return null; 
                             }
                             return e; 
                         }
                         setExplosions(prev => [...prev, { id: Math.random(), x: e.x, y: e.y, scale: 1.2, color: 'cyan', createdAt: now }]);
                         checkAndSpawnLoot(e.x, e.y, e.type); // Spawn loot for normal enemies
                         return null;
                     }).filter(Boolean) as Enemy[];
                 }
             } else {
                 // Explosion Phase
                 nuke.shockwaveRadius += 4; // Expand ring speed
                 if (nuke.flashOpacity > 0) nuke.flashOpacity -= 0.03; // Fade out flash
                 
                 if (nuke.shockwaveRadius > 150) { // Off screen
                     nuke.active = false;
                 }
             }
             setNukeState({...nuke}); // Update render
         }
         // -------------------

         const isNukeActive = nuke.active; 
         const isNukeExploding = nuke.active && nuke.phase === 'explosion';

         // 1. WAVE & BOSS LOGIC
         const bossActive = currentEnemies.some(e => e.type === 'boss');
         const spawnedCount = enemiesSpawnedCountRef.current;
         
         // Boss Spawn Logic
         let shouldSpawnBoss = false;
         
         if (!bossSpawnedRef.current && !bossActive) {
             // Normal Mode: Spawn based on kill count
             if (spawnedCount >= BOSS_SPAWN_THRESHOLD) {
                 shouldSpawnBoss = true;
             }
         }

         if (shouldSpawnBoss) {
             const wave = currentWaveRef.current;
             const isFinalBoss = (gameMode === 'campaign' && wave === 20); // UPDATED: Wave 20 is final
             
             // Reduced Boss HP by 50%
             let bossHp = Math.floor(300 * Math.pow(1.10, wave - 1)); // Was 600
             let bossSpeed = 0.05;
             
             if (isFinalBoss) {
                 bossHp = 10000; // Was 20000
                 bossSpeed = 0.08;
             } else if (gameMode === 'survival') {
                 bossHp = Math.floor(300 * Math.pow(1.15, wave - 1)); // Was 600
             }

             currentEnemies.push({
                 id: now,
                 type: 'boss',
                 x: 50,
                 y: -20, 
                 hp: bossHp,
                 maxHp: bossHp,
                 speed: bossSpeed,
                 isFinalBoss: isFinalBoss,
                 targetX: 50,
                 targetY: 20
             });
             bossSpawnedRef.current = true;
         }

         // Check if Boss died to advance wave
         if (bossSpawnedRef.current && !bossActive) {
             if (gameMode === 'campaign' && currentWaveRef.current === 20) { // UPDATED: Victory at 20
                 setGameState('victory');
                 return;
             } else {
                 setCurrentWave(w => w + 1);
                 bossSpawnedRef.current = false;
                 enemiesSpawnedCountRef.current = 0; // Reset spawn count for new wave
                 // Removed HP heal logic as HP bar is gone
             }
         }

         // 2. NORMAL ENEMY SPAWN 
         
         if (!isNukeActive && !bossActive && spawnedCount < BOSS_SPAWN_THRESHOLD) {
            const diffConfig = DIFFICULTY_CONFIG[difficulty];
            const baseInterval = Math.max(500, 2000 - (currentWaveRef.current * 100));
            const spawnInterval = baseInterval * diffConfig.spawnRateMult;

            if (now - lastSpawnTimeRef.current > spawnInterval) {
                const isAsteroid = Math.random() > 0.7;
                const hpMult = diffConfig.enemyHpMult + (currentWaveRef.current * 0.1);
                const baseHp = isAsteroid ? 15 : 10;
                
                currentEnemies.push({
                    id: Date.now(),
                    type: isAsteroid ? 'asteroid' : 'ship',
                    x: Math.random() * 90 + 5,
                    y: -10,
                    hp: baseHp * hpMult,
                    maxHp: baseHp * hpMult,
                    speed: isAsteroid ? 0.05 : 0.1
                });
                enemiesSpawnedCountRef.current++; 
                lastSpawnTimeRef.current = now;
            }
         }

         // 3. FIRE LOGIC (Only if Player is Alive)
         const weapon = currentWeaponRef.current;
         const level = weaponLevelRef.current;
         
         // Can only shoot if player is alive
         const canShoot = !isPlayerDeadRef.current;

         let fireRate = 500;
         if (weapon === 'machine') fireRate = Math.max(150, 400 - (level * 20));
         if (weapon === 'minigun') {
             // BASE 10 rounds/sec + 1 per level
             const roundsPerSec = 10 + level;
             fireRate = 1000 / roundsPerSec;
         }
         if (weapon === 'laser') fireRate = 2200; // Increased laser cooldown
         if (weapon === 'rocket') {
             // If Level 20+, we use rapid fire alternating logic
             fireRate = level >= 20 ? 350 : 2000; // SLOWER RATE
         }
         if (weapon === 'bow') {
             // Heavily slowed fire rate. Lvl 70 is exception.
             if (level >= 70) {
                 fireRate = 300; // Very fast for ultimate
             } else {
                 // Start ~1.5s, drop to ~0.6s
                 fireRate = Math.max(600, 1500 - (level * 15));
             }
         }
         if (weapon === 'electric') fireRate = 0; 

         // Determine Visual Properties based on Level
         let projColor = ''; // Default uses weapon logic default
         let projScaleMult = 1;
         
         if (level >= 70) {
             const hue = (now / 5) % 360;
             projColor = `hsl(${hue}, 100%, 60%)`; // Rainbow Cycling
             projScaleMult = 3.0; // Massive
         } else if (level >= 60) {
             projColor = '#000000'; // Black (needs glow handled in render)
             projScaleMult = 2.5;
         } else if (level >= 50) {
             projColor = '#5d4037'; // Brown
             projScaleMult = 2.0;
         } else if (level >= 40) {
             projColor = '#ef4444'; // Red
             projScaleMult = 1.5;
         }

         // -- ELECTRIC CONTINUOUS LOGIC --
         if (canShoot && !isNukeActive && weapon === 'electric') {
             let electricColor = '#ffffff'; 
             let electricWidth = 0.8;
             if (level < 10) {
                 electricWidth = 0.8 + (level * 0.4); 
             } else {
                 electricWidth = 4.4 + ((level - 10) * 0.1);
             }

             let chainCount = 2;
             if (level >= 10) { electricColor = '#22d3ee'; chainCount = 4; }
             if (level >= 20) { electricColor = '#a855f7'; chainCount = 8; }
             if (level >= 30) { chainCount = 10; }
             if (level >= 40) { electricColor = '#ef4444'; chainCount = 12; electricWidth *= 1.5; }
             if (level >= 50) { electricColor = '#5d4037'; chainCount = 16; electricWidth *= 2.0; }
             if (level >= 60) { electricColor = '#000000'; chainCount = 20; electricWidth *= 2.5; }
             if (level >= 70) { 
                 const hue = (now / 5) % 360; 
                 electricColor = `hsl(${hue}, 100%, 60%)`; 
                 chainCount = 30; 
                 electricWidth *= 3.0; 
             }

             let dmgPerFrame = 0.03 + (level * 0.01); 
             
             let targets: Enemy[] = [];
             let remainingEnemies = [...currentEnemies];
             let currentSource = { x: currentPlayerX, y: PLAYER_Y };

             for (let i = 0; i < chainCount; i++) {
                 let closest: Enemy | null = null;
                 let minDist = Infinity;
                 let closestIdx = -1;

                 remainingEnemies.forEach((e, idx) => {
                     if (e.y < 0 || e.y > 105) return;
                     const d = Math.pow(e.x - currentSource.x, 2) + Math.pow(e.y - currentSource.y, 2);
                     if (d < minDist) {
                         minDist = d;
                         closest = e;
                         closestIdx = idx;
                     }
                 });

                 if (closest) { 
                     targets.push(closest);
                     remainingEnemies.splice(closestIdx, 1);
                     currentSource = closest;
                 } else {
                     break;
                 }
             }

             const newLightnings: VisualLightning[] = [];
             let prevPoint = { x: currentPlayerX, y: PLAYER_Y };
             
             targets.forEach(t => {
                 t.hp -= dmgPerFrame;
                 newLightnings.push({ 
                     id: Math.random(), 
                     points: generateLightningPoints(prevPoint.x, prevPoint.y, t.x, t.y),
                     opacity: 1.0, 
                     color: electricColor,
                     width: electricWidth
                 });
                 prevPoint = { x: t.x, y: t.y };
                 
                 if (Math.random() > 0.8) {
                    setExplosions(prev => [...prev, { id: Math.random(), x: t.x, y: t.y, scale: 0.4, color: electricColor, createdAt: now }]);
                 }
             });
             setVisualLightnings(newLightnings);
         } else {
             setVisualLightnings([]); 
         }

         // -- DISCRETE WEAPON LOGIC --
         if (canShoot && !isNukeActive && weapon !== 'electric' && now - lastShotTimeRef.current > fireRate) {
             let dmgBase = 0;

             if (weapon === 'minigun') {
                 // MINIGUN UPGRADES
                 const damage = 0.5 + (level * 0.05); // Low damage scaling
                 const speed = 4.5; 
                 
                 // Spread calculation
                 let maxSpread = Math.max(5, 50 - (level * 2));
                 if (level >= 50) maxSpread = 2; // Super focused
                 
                 // Number of bullet streams
                 let bulletCount = 1;
                 if (level >= 10) bulletCount = 2;
                 if (level >= 20) bulletCount = 3;
                 if (level >= 30) bulletCount = 4;
                 if (level >= 40) bulletCount = 5;
                 if (level >= 50) bulletCount = 6;
                 if (level >= 60) bulletCount = 8;
                 if (level >= 70) bulletCount = 12;

                 for(let i=0; i<bulletCount; i++) {
                     // Random angle within spread range
                     const angleDeg = (Math.random() - 0.5) * 2 * maxSpread;
                     const angleRad = angleDeg * (Math.PI / 180);
                     
                     const vx = Math.sin(angleRad) * speed * 0.5; // X axis scalar
                     const vy = -Math.cos(angleRad) * speed;

                     currentProjs.push({
                         id: now + i * 0.1, type: 'bullet', x: currentPlayerX, y: PLAYER_Y - 5,
                         vx, vy, speed,
                         isHoming: false, damage, blastRadius: 0, 
                         scale: 0.35 * projScaleMult, // Scale applied
                         color: projColor || '#facc15'
                     });
                 }
             } else if (weapon === 'machine') {
                 // MACHINE GUN UPGRADES
                 const bulletSpeed = 1.8;
                 let offsets = [0]; 
                 
                 if (level >= 5 && level < 10) offsets = [-2, 0, 2]; 
                 else if (level >= 10 && level < 40) offsets = [-3, -1, 1, 3]; 
                 else if (level >= 40 && level < 50) offsets = [-4, -2, 0, 2, 4];
                 else if (level >= 50 && level < 60) offsets = [-6, -4, -2, 0, 2, 4, 6];
                 else if (level >= 60 && level < 70) offsets = [-8, -6, -4, -2, 0, 2, 4, 6, 8];
                 else if (level >= 70) offsets = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10];
                 
                 const isHoming = level >= 20;
                 const dmg = 1 + (level * 0.1);

                 offsets.forEach((off, idx) => {
                     currentProjs.push({ 
                        id: now + idx * 0.1, type: 'bullet', x: currentPlayerX + off, y: PLAYER_Y - 5, 
                        vx: off * 0.15, vy: -bulletSpeed, speed: bulletSpeed,
                        isHoming: isHoming, damage: dmg, blastRadius: 0, 
                        scale: 1 * projScaleMult,
                        color: projColor || undefined
                     });
                 });
             } else if (weapon === 'laser') {
                 // LASER UPGRADES - NARROWER BEAM
                 let laserWidth = 0.3 + level * 0.05; 
                 let laserColor = '#ef4444'; 
                 let damage = 10 + level * 5;

                 if (level >= 20) {
                     laserWidth = 1.2; 
                     laserColor = '#a855f7'; 
                     damage = 100; 
                 }
                 if (level >= 30) { damage = 150; }
                 if (level >= 40) { laserWidth = 2.0; laserColor = '#ef4444'; damage = 200; }
                 if (level >= 50) { laserWidth = 3.0; laserColor = '#5d4037'; damage = 300; }
                 if (level >= 60) { laserWidth = 4.0; laserColor = '#000000'; damage = 500; }
                 if (level >= 70) { 
                     laserWidth = 6.0; 
                     const hue = (now / 5) % 360;
                     laserColor = `hsl(${hue}, 100%, 60%)`; 
                     damage = 1000; 
                 }
                 
                 setVisualLasers(prev => [...prev, { id: now, x: currentPlayerX, width: laserWidth, opacity: 1.0, color: laserColor }]);

                 currentEnemies.forEach(e => {
                     const hitWidth = level >= 20 ? 8 : 4; 
                     if (Math.abs(e.x - currentPlayerX) < hitWidth) {
                         e.hp -= damage;
                         setExplosions(prev => [...prev, { id: Math.random(), x: e.x, y: e.y, scale: 0.8, color: laserColor, createdAt: now }]);
                     }
                 });
             } else if (weapon === 'rocket') {
                 // ROCKET UPGRADES
                 const rocketSpeed = 0.6; 
                 let rocketDamage = 5 + (level * 0.5);
                 
                 // Scale & Blast Radius
                 let baseScale = 1.2 * projScaleMult;
                 let baseRadius = 35 * projScaleMult; 
                 if (level >= 20) baseRadius = 60 * projScaleMult;
                 if (level >= 30) baseRadius = 80 * projScaleMult;
                 if (level >= 60) baseRadius = 120 * projScaleMult;
                 
                 const configs: {off: number, scale: number, dmg: number, rad: number, vx: number}[] = [];

                 if (level >= 70) {
                     // LEVEL 70: 5-Rocket Fan Barrage
                     configs.push({ off: -8, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.2 });
                     configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.1 });
                     configs.push({ off: 0, scale: 1.5 * projScaleMult, dmg: rocketDamage * 1.5, rad: baseRadius * 1.5, vx: 0 }); // Center Big
                     configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.1 });
                     configs.push({ off: 8, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.2 });
                 } else if (level >= 20) {
                     // RAPID FIRE MODE (Alternating)
                     const cycle = rocketAlternatorRef.current;
                     if (level >= 30) {
                         // Alternate: Left (-4), Right (4), Center Big (0)
                         const mode = cycle % 3;
                         if (mode === 0) configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.15 }); 
                         else if (mode === 1) configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.15 }); 
                         else configs.push({ off: 0, scale: 1.6 * projScaleMult, dmg: rocketDamage * 1.5, rad: baseRadius * 1.5, vx: 0 }); 
                     } else {
                         // Alternate: Left (-3), Right (3)
                         const mode = cycle % 2;
                         configs.push({ off: mode === 0 ? -3 : 3, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0 });
                     }
                     rocketAlternatorRef.current++;
                 } else {
                     // STANDARD VOLLEY MODE
                     let rocketCount = 1;
                     if (level >= 10) rocketCount = 2;

                     if (rocketCount === 1) {
                         configs.push({ off: 0, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0 });
                     } else if (rocketCount === 2) {
                         // V-Shape shots (15 degrees)
                         configs.push({ off: -4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: -0.15 });
                         configs.push({ off: 4, scale: baseScale, dmg: rocketDamage, rad: baseRadius, vx: 0.15 });
                     }
                 }

                 configs.forEach((cfg, idx) => {
                     currentProjs.push({
                         id: now + idx * 0.1, type: 'rocket', x: currentPlayerX + cfg.off, y: PLAYER_Y - 5,
                         vx: cfg.vx, vy: -rocketSpeed, speed: rocketSpeed,
                         isHoming: true, damage: cfg.dmg, blastRadius: cfg.rad, scale: cfg.scale,
                         color: projColor || undefined
                     });
                 });
             } else if (weapon === 'bow') {
                 // BOW LOGIC UPDATED
                 // Color & Size Logic based on Level
                 let arrowColor = '#fbbf24'; // Gold
                 let arrowScale = 0.5 * projScaleMult; // Starts smaller

                 if (level >= 30) { arrowColor = '#a855f7'; arrowScale = 0.7 * projScaleMult; } // Purple
                 if (level >= 40) { arrowColor = '#000000'; arrowScale = 0.9 * projScaleMult; } // Black
                 
                 // ULTIMATE LEVEL 70+
                 const isUltimate = level >= 70;
                 if (isUltimate) {
                     // Ultimate Settings
                     const speed = 0.8; // Very Fast
                     const angle = -Math.PI / 2; // Straight up initially
                     const vx = Math.cos(angle) * speed;
                     const vy = Math.sin(angle) * speed;
                     const arrowDamage = 20 + (level * 2);

                     currentProjs.push({
                         id: now,
                         type: 'arrow',
                         x: currentPlayerX,
                         y: PLAYER_Y - 2,
                         vx, vy,
                         speed,
                         isHoming: true, // Aggressive Homing
                         damage: arrowDamage,
                         blastRadius: 0,
                         scale: 1.2 * projScaleMult, // Big
                         rotation: angle,
                         pierceLeft: 9999, // Infinite
                         ignoredIds: [],
                         hitCooldowns: {}, // Initialize for re-hit logic
                         color: '#000000',
                         isUltimate: true
                     });

                 } else {
                     // STANDARD LEVEL PROGRESSION (1-69)
                     let arrowCount = 1;
                     if (level >= 5) arrowCount = 2;
                     if (level >= 10) arrowCount = 3;
                     if (level >= 20) arrowCount = 5;

                     const speed = 0.35; 
                     const arrowDamage = 3 + (level * 1.0); 
                     const basePierce = 1 + Math.floor(level / 5);

                     const spreadAngle = 0.1; // Radians (~6 degrees)
                     
                     // Calculate start angle (centered)
                     const totalSpread = (arrowCount - 1) * spreadAngle;
                     const startAngle = -Math.PI / 2 - (totalSpread / 2);

                     for(let i = 0; i < arrowCount; i++) {
                         const angle = startAngle + (i * spreadAngle);
                         
                         // Center Arrow Scaling (Index logic)
                         let thisScale = arrowScale;
                         const isCenter = (arrowCount % 2 !== 0) && (i === Math.floor(arrowCount / 2));
                         
                         if (level >= 10 && isCenter) {
                             thisScale *= 1.5; // Center bigger
                         }

                         const vx = Math.cos(angle) * speed;
                         const vy = Math.sin(angle) * speed;

                         currentProjs.push({
                             id: now + i * 0.1,
                             type: 'arrow',
                             x: currentPlayerX,
                             y: PLAYER_Y - 2,
                             vx, vy,
                             speed,
                             isHoming: true,
                             damage: arrowDamage,
                             blastRadius: 0,
                             scale: thisScale,
                             rotation: angle,
                             pierceLeft: basePierce,
                             ignoredIds: [],
                             color: arrowColor
                         });
                     }
                 }
             }
             lastShotTimeRef.current = now;
         }

         // 4. PROJECTILE PHYSICS
         currentProjs = currentProjs.map(p => {
             // HOMING LOGIC 
             if (p.isHoming) {
                 let closestEnemy: Enemy | null = null;
                 let minDist = Infinity;
                 
                 // Special targeting for Ultimate Arrow to allow re-targeting bosses
                 const isUlt = p.isUltimate;

                 for (const e of currentEnemies) {
                     if (!isUlt && p.ignoredIds?.includes(e.id)) continue; // Standard ignore

                     // For Ultimate: Don't ignore boss even if hit, but we rely on cooldown logic in collision
                     // However, we want to steer towards them.
                     
                     const dSq = Math.pow(e.x - p.x, 2) + Math.pow(e.y - p.y, 2);
                     
                     // If Ultimate arrow has recently hit this enemy (is in cooldown), skip targeting it for steering
                     // so it flies away/through before turning back
                     if (isUlt && p.hitCooldowns && p.hitCooldowns[e.id] && now - p.hitCooldowns[e.id] < 500) {
                         continue; 
                     }

                     if (dSq < minDist && e.y > 0 && e.y < 90) { minDist = dSq; closestEnemy = e; }
                 }

                 if (closestEnemy && minDist < 3000) { 
                     const dx = closestEnemy.x - p.x;
                     const dy = closestEnemy.y - p.y;
                     const dist = Math.sqrt(minDist);
                     
                     let steer = 0.2;
                     if (p.type === 'arrow') steer = 0.05;
                     if (p.type === 'rocket') steer = 0.08;
                     if (isUlt) steer = 0.4; // Very aggressive turning for Ultimate

                     p.vx = p.vx * (1-steer) + (dx / dist * p.speed) * steer;
                     p.vy = p.vy * (1-steer) + (dy / dist * p.speed) * steer;
                     
                     // Update rotation for arrows
                     if (p.type === 'arrow') {
                         p.rotation = Math.atan2(p.vy, p.vx);
                     }
                 }
             }
             return { ...p, x: p.x + p.vx, y: p.y + p.vy };
         }).filter(p => p.y > -10 && p.y < 105 && p.x > 0 && p.x < 100);

         // 5. BOSS LOGIC & ENEMY PHYSICS
         currentEnemies = currentEnemies.map(e => {
             if (e.type === 'boss') {
                 // Random Waypoint Movement Logic
                 let tx = e.targetX ?? 50;
                 let ty = e.targetY ?? 20;

                 const dx = tx - e.x;
                 const dy = ty - e.y;
                 const dist = Math.sqrt(dx*dx + dy*dy);
                 
                 let newX = e.x;
                 let newY = e.y;

                 if (dist < 2) {
                     tx = 10 + Math.random() * 80; 
                     ty = 5 + Math.random() * 35; 
                 } else {
                     const moveSpeed = e.speed * 4; 
                     newX += (dx / dist) * moveSpeed;
                     newY += (dy / dist) * moveSpeed;
                 }

                 // --- BOSS FIRING LOGIC ---
                 let fireInterval = 2000;
                 if (e.isFinalBoss) fireInterval = 1200;

                 if (!isNukeActive && now - lastBossFireTimeRef.current > fireInterval) { 
                     const distToPlayerX = currentPlayerX - newX;
                     const distToPlayerY = PLAYER_Y - newY;
                     const distToPlayer = Math.sqrt(distToPlayerX*distToPlayerX + distToPlayerY*distToPlayerY);
                     
                     const attackType = Math.random();
                     const isFinal = e.isFinalBoss;
                     
                     if (attackType < 0.3) {
                         // PATTERN 1: ORBS
                         const orbSpeed = isFinal ? 1.0 : 0.8;
                         newBossProjectiles.push({
                             id: now, type: 'orb', x: newX, y: newY + 10,
                             vx: (distToPlayerX/distToPlayer) * orbSpeed, vy: (distToPlayerY/distToPlayer) * orbSpeed,
                             isFinal
                         });
                         if (isFinal) {
                             newBossProjectiles.push({
                                 id: now+1, type: 'orb', x: newX, y: newY + 10,
                                 vx: ((distToPlayerX/distToPlayer) - 0.2) * orbSpeed, vy: ((distToPlayerY/distToPlayer)) * orbSpeed, isFinal
                             });
                             newBossProjectiles.push({
                                 id: now+2, type: 'orb', x: newX, y: newY + 10,
                                 vx: ((distToPlayerX/distToPlayer) + 0.2) * orbSpeed, vy: ((distToPlayerY/distToPlayer)) * orbSpeed, isFinal
                             });
                         }
                         
                     } else if (attackType < 0.6) {
                         // PATTERN 2: MISSILES
                         const count = isFinal ? 4 : 2;
                         for(let i=0; i<count; i++) {
                             const side = i % 2 === 0 ? 1 : -1;
                             const curve = (Math.random() * 0.1 + 0.05) * side;
                             newBossProjectiles.push({
                                 id: now+i, type: 'missile', x: newX + (side*10), y: newY + 5,
                                 vx: (Math.random() - 0.5) * 0.5, vy: 0.6,
                                 curve: curve,
                                 isFinal
                             });
                         }
                         
                     } else {
                         // PATTERN 3: BOMBS
                         const count = isFinal ? 3 : 1;
                         for(let i=0; i<count; i++) {
                             const dropX = isFinal ? (newX + (i-1)*15) : newX;
                             newBossProjectiles.push({
                                 id: now+i, type: 'bomb', x: dropX, y: newY + 10,
                                 vx: 0, vy: 0.3, 
                                 isFinal
                             });
                         }
                     }

                     lastBossFireTimeRef.current = now;
                 }
                 return { ...e, x: newX, y: newY, targetX: tx, targetY: ty };
             }

             // Normal enemy movement
             const newY = e.y + e.speed;
             
             // Check Player Collision
             if (!isPlayerDeadRef.current && !invincibleUntilRef.current) {
                 if (Math.sqrt(Math.pow(e.x - currentPlayerX, 2) + Math.pow(newY - PLAYER_Y, 2)) < 6) {
                     // PLAYER DEATH BY COLLISION
                     killPlayer();
                     // Destroy enemy too
                     setExplosions(prev => [...prev, { id: Math.random(), x: e.x, y: newY, scale: 1.5, color: 'red', createdAt: now }]);
                     return null;
                 }
             } else if (now > invincibleUntilRef.current) {
                 // Check collision if vulnerability is back
                 if (Math.sqrt(Math.pow(e.x - currentPlayerX, 2) + Math.pow(newY - PLAYER_Y, 2)) < 6) {
                     killPlayer();
                     return null;
                 }
             }

             return { ...e, y: newY };
         }).filter(Boolean) as Enemy[];

         // --- UPDATE BOSS PROJECTILE PHYSICS ---
         newBossProjectiles = newBossProjectiles.map(b => {
             let newVx = b.vx;
             let newVy = b.vy;

             // Missile Logic: Curve path
             if (b.type === 'missile' && b.curve) {
                 newVx += Math.sin(now / 200) * b.curve; // Wiggle
             }

             return { ...b, x: b.x + newVx, y: b.y + newVy };
         }).filter(b => b.y < 105 && b.x > 0 && b.x < 100);

         // Boss Projectile Collisions
         newBossProjectiles = newBossProjectiles.filter(b => {
             const hitRadius = b.type === 'bomb' ? 8 : 5;
             const isInvincible = now < invincibleUntilRef.current;
             
             if (!isPlayerDeadRef.current && !isInvincible) {
                 if (Math.sqrt(Math.pow(b.x - currentPlayerX, 2) + Math.pow(b.y - PLAYER_Y, 2)) < hitRadius) {
                     killPlayer();
                     return false; // Bullet destroyed
                 }
             }
             return true;
         });
         
         bossProjectilesRef.current = newBossProjectiles;
         setBossProjectiles(newBossProjectiles);


         // 6. COLLISIONS
         // Only run standard collisions if not in nuke explosion phase
         if (!isNukeExploding) {
             setVisualLasers(prev => prev.map(l => ({...l, opacity: l.opacity - 0.04})).filter(l => l.opacity > 0)); // Slower fade

             currentEnemies = currentEnemies.map(e => {
                 let hits = 0;
                 currentProjs = currentProjs.filter(p => {
                     const hitbox = e.type === 'boss' ? 20 : (e.type === 'asteroid' ? 6 : 5);
                     const dist = Math.sqrt(Math.pow(p.x - e.x, 2) + Math.pow(p.y - e.y, 2));
                     
                     if (dist < hitbox) {
                         if (p.type === 'arrow') {
                             // --- ULTIMATE ARROW LOGIC ---
                             if (p.isUltimate) {
                                 // Check Cooldown
                                 if (!p.hitCooldowns) p.hitCooldowns = {};
                                 if (p.hitCooldowns[e.id] && now - p.hitCooldowns[e.id] < 500) {
                                     // Too soon to hit again, pass through
                                     return true;
                                 }
                                 
                                 // Valid Hit
                                 p.hitCooldowns[e.id] = now;
                                 e.hp -= p.damage;
                                 
                                 // Visual Effect for Black Arrow hit
                                 setExplosions(prev => [...prev, { id: Math.random(), x: p.x, y: p.y, scale: 0.8, color: 'black', createdAt: now }]);
                                 
                                 return true; // Keep flying (infinite pierce)
                             }

                             // --- STANDARD ARROW LOGIC ---
                             if (p.ignoredIds && p.ignoredIds.includes(e.id)) return true; // Already hit, ignore collision (passing through)
                             
                             e.hp -= p.damage;
                             setExplosions(prev => [...prev, { id: Math.random(), x: p.x, y: p.y, scale: 0.5, color: p.color || 'yellow', createdAt: now }]);
                             
                             // Level 50+ Visual Effect (Black Impact)
                             if (weaponLevelRef.current >= 50) {
                                 setExplosions(prev => [...prev, { id: Math.random(), x: p.x, y: p.y, scale: 0.6, color: 'black', createdAt: now }]);
                             }

                             if (p.pierceLeft && p.pierceLeft > 0) {
                                 p.pierceLeft--;
                                 if (!p.ignoredIds) p.ignoredIds = [];
                                 p.ignoredIds.push(e.id);
                                 return true; // Keep projectile
                             }
                             return false; // Destroy
                         }
                         
                         if (p.type === 'bullet') {
                            hits += p.damage; // Machine gun/Minigun damage
                         } else {
                            // ROCKET EXPLOSION (AOE)
                            hits += p.damage; // Main Target Damage
                            
                            // VISUALS: EPIC CLUSTER EXPLOSION FOR ROCKETS
                            setExplosions(prev => {
                                const newExps = [...prev];
                                // Main boom with BLAST RADIUS VISUAL
                                newExps.push({ 
                                    id: Math.random(), 
                                    x: p.x, 
                                    y: p.y, 
                                    scale: p.scale + 1.5, 
                                    color: 'orange', 
                                    createdAt: now,
                                    blastRadius: p.blastRadius // PASS BLAST RADIUS TO VISUAL
                                });
                                // Cluster pieces
                                for (let i = 0; i < 4; i++) {
                                    newExps.push({
                                        id: Math.random(),
                                        x: p.x + (Math.random() - 0.5) * 8,
                                        y: p.y + (Math.random() - 0.5) * 8,
                                        scale: p.scale * 0.6,
                                        color: i % 2 === 0 ? 'red' : 'yellow',
                                        createdAt: now
                                    });
                                }
                                return newExps;
                            });

                            // Check for Splash Damage
                            currentEnemies.forEach(splashEnemy => {
                                if (splashEnemy.id === e.id) return; // Don't hit self again
                                const splashDist = Math.sqrt(Math.pow(splashEnemy.x - p.x, 2) + Math.pow(splashEnemy.y - p.y, 2));
                                if (splashDist < p.blastRadius) {
                                    splashEnemy.hp -= (p.damage * 0.5); // 50% splash damage
                                    setExplosions(prev => [...prev, { id: Math.random(), x: splashEnemy.x, y: splashEnemy.y, scale: 0.8, color: 'orange', createdAt: now }]);
                                }
                            });
                         }
                         
                         if (p.type === 'bullet') {
                            setExplosions(prev => [...prev, { id: Math.random(), x: p.x, y: p.y, scale: 0.5, color: p.color || 'cyan', createdAt: now }]);
                         }
                         
                         return false; // Remove projectile
                     }
                     return true;
                 });
                 
                 e.hp -= hits;

                 if (e.hp <= 0) {
                     scoreAdd += e.type === 'boss' ? (e.isFinalBoss ? 5000 : 500) : 10;
                     setExplosions(prev => [...prev, { id: Math.random(), x: e.x, y: e.y, scale: e.type === 'boss' ? 4 : 1.2, color: 'orange', createdAt: now }]);
                     checkAndSpawnLoot(e.x, e.y, e.type);
                     if (e.type === 'boss') lastBossDeathTimeRef.current = now; // Mark death
                     return null;
                 }
                 return e;
             }).filter(Boolean) as Enemy[];
             
             currentEnemies = currentEnemies.filter(e => e.hp > 0);
         }

         setItems(prev => prev.map(i => ({ ...i, y: i.y + 0.05 })).filter(i => i.y < 105));
         setExplosions(prev => prev.filter(e => now - e.createdAt < 500));
         setProjectiles(currentProjs);
         setEnemies(currentEnemies);
         if (scoreAdd > 0) setScore(s => s + scoreAdd);
    };

    gameLoopRef.current = requestAnimationFrame(function loop() {
        gameTick();
        gameLoopRef.current = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(gameLoopRef.current);
  }, [gameState, difficulty, gameMode]); 


  // Helper to trigger missile launch
  const launchMissile = () => {
      if (missileCountRef.current <= 0 || nukeStateRef.current.active) return;
      nukeStateRef.current = { 
          active: true, 
          phase: 'flight', 
          x: playerXRef.current, 
          y: PLAYER_Y, 
          shockwaveRadius: 0,
          flashOpacity: 0
      };
      setMissileCount(c => Math.max(0, c - 1));
      setActiveTargetId(null);
      setMissileTypedIndex(0);
      setMissileSentence(generateMissileCode());
  };

  // Helper to collect item (exactly +1 item benefit, no duplicate triggers)
  const collectItem = (item: Item) => {
      setScore(s => s + 50);
      if (item.type === 'upgrade') {
          setWeaponLevel(l => Math.min(l + 1, 70));
      } else if (item.type === 'missile') {
          setMissileCount(c => c + 1);
      } else if (item.type === 'health') {
          setLives(l => l + 1);
      }
      setActiveTargetId(null);
      setItems(prev => prev.filter(i => i.id !== item.id));
  };

  // --- INPUT HANDLER ---
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (gameState !== 'playing' || nukeStateRef.current.active) return;
          if (isPlayerDeadRef.current) return; // Cannot type while dead

          if (e.key === 'ArrowLeft') { movementRef.current.left = true; e.preventDefault(); return; }
          if (e.key === 'ArrowRight') { movementRef.current.right = true; e.preventDefault(); return; }

          // Check if key is a single character (including digits and symbols)
          if (e.key.length !== 1) return;

          const char = e.key;
          const charLower = char.toLowerCase(); // For item matching (usually lowercase)

          if (activeTargetId !== null) {
              if (activeTargetId === 'missile') {
                  const expected = missileSentence[missileTypedIndex];
                  // Strict match for special chars
                  if (char === expected) {
                      const nextIdx = missileTypedIndex + 1;
                      if (nextIdx >= missileSentence.length) {
                          launchMissile();
                      } else {
                          setMissileTypedIndex(nextIdx);
                      }
                  } else {
                      // Reset missile targeting if wrong key typed
                      setActiveTargetId(null);
                      setMissileTypedIndex(0);
                  }
              } else if (typeof activeTargetId === 'string' && ['machine', 'minigun', 'laser', 'electric', 'rocket', 'bow'].includes(activeTargetId)) {
                  const wType = activeTargetId as WeaponType;
                  const word = weaponWords[wType];
                  const idx = missileTypedIndex;
                  if (char === word[idx]) {
                      const nextIdx = idx + 1;
                      if (nextIdx >= word.length) {
                          setCurrentWeapon(wType);
                          setWeaponWords(prev => ({ ...prev, [wType]: generateWeaponCode(WEAPON_PREFIX_MAP[wType]) }));
                          setActiveTargetId(null);
                          setMissileTypedIndex(0);
                      } else {
                          setMissileTypedIndex(nextIdx);
                      }
                  } else {
                      setActiveTargetId(null);
                      setMissileTypedIndex(0);
                  }
              } else {
                  // Loot Items (Words) - use charLower
                  const targetItem = itemsRef.current.find(i => i.id === activeTargetId);
                  if (targetItem) {
                      const expected = targetItem.word[targetItem.typedIndex];
                      if (charLower === expected) {
                          const nextIdx = targetItem.typedIndex + 1;
                          if (nextIdx >= targetItem.word.length) {
                              collectItem(targetItem);
                          } else {
                              setItems(prev => prev.map(i => i.id === targetItem.id ? { ...i, typedIndex: nextIdx } : i));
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

          // START NEW TARGET
          
          // 1. Missile (Symbols) - Checked first for quick emergency response
          if (missileCountRef.current > 0 && missileSentence.startsWith(char)) {
              if (missileSentence.length === 1) {
                  launchMissile();
              } else {
                  setActiveTargetId('missile');
                  setMissileTypedIndex(1);
              }
              return;
          }

          // 2. Loot Items (Words)
          const matchingItem = itemsRef.current.find(i => i.word.startsWith(charLower));
          if (matchingItem) {
              if (matchingItem.word.length === 1) {
                  collectItem(matchingItem);
              } else {
                  setActiveTargetId(matchingItem.id);
                  setItems(prev => prev.map(i => i.id === matchingItem.id ? { ...i, typedIndex: 1 } : i));
              }
              return;
          }

          // 3. Weapons (Digits)
          const targetWeapon = (Object.keys(weaponWords) as WeaponType[]).find(w => 
             w !== currentWeapon && weaponWords[w].startsWith(char)
          );
          if (targetWeapon) {
              if (weaponWords[targetWeapon].length === 1) {
                  setCurrentWeapon(targetWeapon);
                  setWeaponWords(prev => ({ ...prev, [targetWeapon]: generateWeaponCode(WEAPON_PREFIX_MAP[targetWeapon]) }));
                  setActiveTargetId(null);
                  setMissileTypedIndex(0);
              } else {
                  setActiveTargetId(targetWeapon);
                  setMissileTypedIndex(1);
              }
              return;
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
  }, [gameState, activeTargetId, missileTypedIndex, currentWeapon, missileSentence, weaponWords]);

  // Player HP check is removed. Game Over is now theoretically unreachable unless we add Lives system.


  // --- RENDER SECTIONS ---

  if (gameState === 'menu') {
      return (
          <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white font-mono select-none">
              <div className="text-6xl mb-8 animate-pulse">🛸</div>
              <h1 className="text-4xl font-black text-cyan-400 mb-8 border-b-4 border-purple-500 pb-2">SPACE EXPEDITION</h1>
              
              <div className="grid grid-cols-2 gap-8 mb-8 w-full max-w-2xl">
                  {/* Mode Select */}
                  <div className="bg-slate-800 p-6 rounded-xl border border-slate-600">
                      <h3 className="text-xl font-bold text-yellow-400 mb-4 uppercase">Chế Độ Chơi</h3>
                      <div className="flex flex-col gap-2">
                          <button onClick={() => setGameMode('campaign')} className={`p-3 rounded font-bold border-2 transition-all ${gameMode === 'campaign' ? 'bg-purple-600 border-purple-400' : 'bg-slate-700 border-transparent hover:bg-slate-600'}`}>
                              CHIẾN DỊCH (20 WAVE)
                          </button>
                          <button onClick={() => setGameMode('survival')} className={`p-3 rounded font-bold border-2 transition-all ${gameMode === 'survival' ? 'bg-purple-600 border-purple-400' : 'bg-slate-700 border-transparent hover:bg-slate-600'}`}>
                              SINH TỒN (VÔ TẬN)
                          </button>
                      </div>
                  </div>

                  {/* Difficulty Select */}
                  <div className="bg-slate-800 p-6 rounded-xl border border-slate-600">
                      <h3 className="text-xl font-bold text-green-400 mb-4 uppercase">Độ Khó</h3>
                      <div className="flex flex-col gap-2">
                          {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map(d => (
                              <button key={d} onClick={() => setDifficulty(d)} className={`p-3 rounded font-bold border-2 transition-all ${difficulty === d ? 'bg-blue-600 border-blue-400' : 'bg-slate-700 border-transparent hover:bg-slate-600'}`}>
                                  {DIFFICULTY_CONFIG[d].label}
                              </button>
                          ))}
                      </div>
                  </div>
              </div>

              <div className="flex gap-4">
                  <button onClick={startGame} className="px-12 py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-2xl rounded shadow-[0_0_20px_cyan] transition-transform hover:scale-105">
                      BẮT ĐẦU
                  </button>
                  <button onClick={onExit} className="px-12 py-4 bg-slate-700 hover:bg-slate-600 text-white font-bold text-2xl rounded">
                      THOÁT
                  </button>
              </div>
          </div>
      );
  }

  if (gameState === 'paused') {
      return (
        <div className="absolute inset-0 bg-slate-900/90 z-50 flex flex-col items-center justify-center animate-in fade-in">
             <h2 className="text-6xl font-black text-white mb-8 tracking-[0.2em] drop-shadow-[0_0_15px_white]">PAUSED</h2>
             <div className="flex flex-col gap-4">
                 <button onClick={togglePause} className="px-12 py-4 bg-green-600 hover:bg-green-500 text-white font-bold text-2xl rounded shadow-lg transition-transform hover:scale-105">
                     TIẾP TỤC
                 </button>
                 <button onClick={() => setGameState('menu')} className="px-12 py-4 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xl rounded transition-transform hover:scale-105">
                     MENU CHÍNH
                 </button>
             </div>
        </div>
      );
  }

  if (gameState === 'victory') {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white animate-in zoom-in duration-500 z-50">
            <h2 className="text-7xl font-black text-yellow-400 mb-4 drop-shadow-[0_0_20px_yellow]">VICTORY!</h2>
            <p className="text-2xl text-cyan-200 mb-8">Bạn đã bảo vệ thành công vũ trụ!</p>
            <div className="text-4xl font-mono mb-8 bg-slate-800 px-8 py-4 rounded border border-white/20">Điểm: {score}</div>
            <button onClick={() => setGameState('menu')} className="px-8 py-3 bg-green-600 hover:bg-green-500 font-bold rounded text-xl">
                QUAY LẠI MENU
            </button>
        </div>
      );
  }

  if (gameState === 'gameover') {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black text-cyan-400 animate-in fade-in z-50">
        <h2 className="text-6xl font-black mb-4 uppercase tracking-[0.2em] text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">Game Over</h2>
        <div className="text-4xl font-mono mb-8">Score: {score}</div>
        <div className="flex gap-4">
            <button onClick={startGame} className="px-8 py-3 border border-cyan-500 bg-cyan-900/30 hover:bg-cyan-500/50 text-white font-bold rounded">Thử Lại</button>
            <button onClick={() => setGameState('menu')} className="px-8 py-3 border border-slate-600 text-slate-400 hover:bg-slate-800 font-bold rounded">Menu</button>
        </div>
      </div>
    );
  }

  return (
    <div 
        className="relative w-full h-full overflow-hidden bg-black font-mono select-none cursor-crosshair"
        onMouseMove={handleMouseMove}
    >
        
        {/* Background */}
        <div className="absolute inset-0 z-0 opacity-80">
            <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '50px 50px', opacity: 0.2 }}></div>
        </div>

        {/* HUD Top */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex gap-4 bg-slate-900/80 px-6 py-2 rounded-full border border-slate-700 whitespace-nowrap">
             {/* Lives Indicator */}
             <div className="text-red-500 font-bold text-xl flex items-center gap-1">
                 <span>❤️</span>
                 <span>{lives >= 0 ? lives : 0}</span>
             </div>
             <div className="text-white font-bold self-center">PTS:{score}</div>
             <div className="text-yellow-400 font-bold self-center">LVL:{weaponLevel}</div>
             <div className="text-purple-400 font-bold self-center">WAVE:{currentWave}{gameMode === 'campaign' ? '/20' : ''}</div>
             <div className="text-green-400 font-bold text-xs self-center">BOSS:{enemiesSpawnedCountRef.current}/50</div>
             
             {/* Status Indicators */}
             {isPlayerDead && <div className="text-red-500 font-black animate-pulse self-center">RESPAWNING...</div>}
        </div>
        
        {/* --- LEFT PANEL: MISSILE --- */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 w-48 flex flex-col gap-4 z-40">
            <div 
                onClick={() => { if (missileCount > 0 && !nukeState.active) launchMissile(); }}
                className={`p-4 rounded-xl border-2 transition-all select-none ${missileCount > 0 ? 'cursor-pointer hover:scale-105 active:scale-95' : ''} ${activeTargetId === 'missile' ? 'bg-red-900/50 border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.6)] ring-2 ring-red-400' : 'bg-slate-900/60 border-slate-700'}`}
                title={missileCount > 0 ? "Bấm phím hiển thị hoặc nhấp chuột để phóng tên lửa!" : "Hết đạn tên lửa"}
            >
                <div className="text-xs font-bold text-slate-400 mb-2 tracking-widest uppercase flex items-center justify-between">
                    <span>Tên Lửa</span>
                    <span className="text-[10px] text-red-400 font-mono font-bold">NUKE</span>
                </div>
                <div className="flex items-center justify-between mb-3">
                    <span className={`text-4xl transition-transform ${missileCount > 0 ? 'animate-bounce' : 'opacity-40'}`}>🚀</span>
                    <span className={`text-2xl font-black ${missileCount > 0 ? 'text-red-400' : 'text-slate-600'}`}>x{missileCount}</span>
                </div>
                
                {missileCount > 0 ? (
                    <div className="text-center">
                        <div className="text-[10px] text-red-300 font-bold uppercase mb-1.5 animate-pulse">Gõ phím để bắn</div>
                        <div className="bg-black/80 rounded-lg p-2.5 break-words font-mono font-extrabold text-xl border border-red-500/60 shadow-inner flex items-center justify-center gap-1">
                             {missileSentence.split('').map((char, i) => (
                                <span 
                                    key={i} 
                                    className={`px-2 py-0.5 rounded ${i < missileTypedIndex ? 'bg-red-600 text-white' : 'bg-red-950/60 text-yellow-300 border border-yellow-500/40 shadow-[0_0_10px_rgba(234,179,8,0.4)]'}`}
                                >
                                    {char}
                                </span>
                             ))}
                        </div>
                        <div className="text-[9px] text-slate-400 mt-1.5">(hoặc bấm chuột vào đây)</div>
                    </div>
                ) : (
                    <div className="text-center py-2 text-[11px] text-slate-500 font-bold bg-black/40 rounded border border-slate-800">
                        HẾT ĐẠN
                    </div>
                )}
            </div>
        </div>

        {/* --- RIGHT PANEL: WEAPONS --- */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 w-48 flex flex-col gap-3 z-40">
             {(Object.keys(WEAPONS) as WeaponType[]).map(type => {
                 const isActive = currentWeapon === type;
                 const isTarget = activeTargetId === type;
                 const w = WEAPONS[type];
                 return (
                     <div key={type} className={`relative p-3 rounded-xl border-2 transition-all ${isActive ? `bg-slate-800 ${w.color} border-current shadow-lg` : 'bg-slate-900/50 border-slate-800 text-slate-600'} ${isTarget ? 'border-white ring-2 ring-white' : ''}`}>
                         <div className="flex items-center gap-3 mb-1">
                             <span className="text-2xl">{w.icon}</span>
                             <span className="font-bold text-xs uppercase">{w.label}</span>
                         </div>
                         {!isActive && (
                             <div className="bg-black/60 rounded px-2 py-1 text-xs font-mono font-bold text-center tracking-widest">
                                 {weaponWords[type].split('').map((char, i) => (
                                     <span key={i} className={isTarget && i < missileTypedIndex ? 'text-white' : 'text-slate-500'}>{char}</span>
                                 ))}
                             </div>
                         )}
                         {isActive && <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-current animate-pulse"></div>}
                     </div>
                 );
             })}
        </div>

        <button onClick={togglePause} className="absolute top-4 right-4 z-50 text-slate-500 hover:text-white border border-slate-700 px-3 py-1 rounded text-xs">
            PAUSE
        </button>

        {/* Game World */}
        <div className="absolute inset-0 z-10">
            {/* Player */}
            {!isPlayerDead && (
                <div 
                    className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ${isPlayerInvincible ? 'animate-pulse opacity-60' : ''}`} 
                    style={{ left: `${playerX}%`, top: `${PLAYER_Y}%` }}
                >
                    <PlayerShipSVG />
                </div>
            )}

            {/* Enemies & Boss */}
            {enemies.map(e => (
                <div key={e.id} className="absolute transform -translate-x-1/2 -translate-y-1/2" style={{ left: `${e.x}%`, top: `${e.y}%` }}>
                    {e.type === 'boss' ? (
                        <>
                           <BossSVG isFinal={e.isFinalBoss} />
                           <div className="absolute -top-6 left-0 w-full h-2 bg-slate-800 rounded border border-white/20">
                               <div className="h-full bg-purple-500 transition-all" style={{ width: `${(e.hp / e.maxHp) * 100}%` }}></div>
                           </div>
                        </>
                    ) : (
                       e.type === 'ship' ? <EnemyShipSVG /> : <AsteroidSVG />
                    )}
                    {e.type !== 'boss' && (
                        <div className="absolute -top-4 left-0 w-full h-1 bg-slate-800 rounded overflow-hidden">
                            <div className="h-full bg-red-500" style={{ width: `${(e.hp / e.maxHp) * 100}%` }}></div>
                        </div>
                    )}
                </div>
            ))}

            {/* Boss Projectiles */}
            {bossProjectiles.map(b => {
                 let style = "";
                 let sizeClass = "";
                 if (b.type === 'bomb') {
                     style = "bg-slate-800 border-2 border-red-500 animate-pulse";
                     sizeClass = b.isFinal ? "w-10 h-10" : "w-8 h-8";
                 } else if (b.type === 'missile') {
                     style = "bg-purple-500 shadow-[0_0_10px_purple] z-30";
                     sizeClass = "w-6 h-3 rounded-full";
                 } else { // Orb
                     style = "bg-red-500 shadow-[0_0_15px_red] rounded-full z-30";
                     sizeClass = b.isFinal ? "w-8 h-8" : "w-6 h-6";
                 }

                 return (
                     <div key={b.id} className={`absolute flex items-center justify-center rounded-full ${style} ${sizeClass}`} 
                          style={{ left: `${b.x}%`, top: `${b.y}%`, transform: 'translate(-50%, -50%)' }}>
                          {b.type === 'bomb' && <span className="text-[10px] text-white font-bold">💣</span>}
                     </div>
                 );
            })}

            {/* Items */}
            {items.map(i => (
                <div key={i.id} className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-transform ${activeTargetId === i.id ? 'scale-125 z-50' : 'z-20'}`} style={{ left: `${i.x}%`, top: `${i.y}%` }}>
                    <ItemOrbSVG type={i.type} word={i.word} typedIndex={i.typedIndex} />
                    {activeTargetId === i.id && <div className="absolute -inset-4 border-2 border-green-400 rounded-full animate-ping opacity-50"></div>}
                </div>
            ))}

            {/* Projectiles */}
            {projectiles.map(p => (
                <div key={p.id} 
                     className={`absolute rounded-full ${(p.type === 'rocket' || p.type === 'arrow') ? '' : 'shadow-[0_0_10px_currentColor]'} flex items-center justify-center`}
                     style={{ 
                         left: `${p.x}%`, top: `${p.y}%`, 
                         transform: `translate(-50%, -50%) rotate(${p.type === 'arrow' ? (p.rotation! * (180/Math.PI)) : (Math.atan2(p.vy, p.vx) * (180/Math.PI) + 90)}deg)`,
                         backgroundColor: (p.type === 'rocket' || p.type === 'arrow') ? 'transparent' : (p.color || '#67e8f9'),
                         color: p.type === 'rocket' ? '#f97316' : (p.color || '#67e8f9'),
                         // Apply scale to bullet dimensions as well
                         width: p.type === 'rocket' ? `${20 * p.scale}px` : (p.type === 'arrow' ? `${25 * p.scale}px` : `${8 * p.scale}px`),
                         height: p.type === 'rocket' ? `${40 * p.scale}px` : (p.type === 'arrow' ? `${8 * p.scale}px` : `${24 * p.scale}px`),
                         boxShadow: p.color === '#000000' ? '0 0 5px 1px rgba(255,255,255,0.8)' : undefined // Add glow for black bullets
                     }}>
                        {p.type === 'rocket' && <ProjectileRocketSVG />}
                        {p.type === 'arrow' && <ArrowSVG color={p.color} />}
                     </div>
            ))}
            
            {/* Visual Lasers */}
            {visualLasers.map(l => (
                <div key={l.id} className="absolute bottom-0 shadow-[0_0_20px_currentColor] origin-bottom transition-all duration-75" 
                     style={{ 
                         left: `${l.x}%`, 
                         top: '0%', 
                         height: `${PLAYER_Y}%`, 
                         width: `${l.width}vw`, 
                         transform: 'translateX(-50%)', 
                         opacity: l.opacity,
                         backgroundColor: l.color,
                         color: l.color
                     }}></div>
            ))}

            {/* Visual Lightnings */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                {visualLightnings.map(l => (
                     <polyline 
                        key={l.id} 
                        points={l.points}
                        fill="none"
                        stroke={l.color} 
                        strokeWidth={l.width} 
                        strokeOpacity={l.opacity} 
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        className={`drop-shadow-[0_0_${l.width > 3 ? 15 : 8}px_${l.color === '#000000' ? '#ffffff' : l.color}]`} 
                     />
                ))}
            </svg>

            {/* Explosions */}
            {explosions.map(ex => (
                <div key={ex.id} 
                     className="absolute pointer-events-none flex items-center justify-center"
                     style={{ 
                         left: `${ex.x}%`, top: `${ex.y}%`, 
                         transform: 'translate(-50%, -50%)',
                         zIndex: 45
                     }}
                >
                    {/* Render Blast Wave if present */}
                    {ex.blastRadius ? (
                         <>
                             {/* Outer Shockwave - Significantly toned down */}
                             <div className="absolute rounded-full border-[1px] border-orange-200/20 bg-orange-500/5 animate-[ping_0.8s_ease-out_forwards]"
                                  style={{ 
                                      width: `${ex.blastRadius * 2}vw`, 
                                      height: `${ex.blastRadius * 2}vw`,
                                  }}
                             ></div>
                             {/* Inner Core Flash - Softer, less white */}
                             <div className="absolute rounded-full bg-yellow-100/20 animate-[ping_0.4s_ease-out_forwards]"
                                  style={{ 
                                      width: `${ex.blastRadius * 0.5}vw`, 
                                      height: `${ex.blastRadius * 0.5}vw`,
                                  }}
                             ></div>
                         </>
                    ) : (
                         // Standard Explosion
                         <div className="rounded-full animate-[ping_0.5s_ease-out_forwards]" 
                              style={{
                                width: `${20 * ex.scale}px`, height: `${20 * ex.scale}px`, 
                                backgroundColor: ex.color,
                                boxShadow: `0 0 20px ${ex.color}`
                              }}
                         ></div>
                    )}
                </div>
            ))}

            {/* NUKE MISSILE VISUALS */}
            {nukeState.active && (
                <div className="absolute inset-0 z-[60] pointer-events-none">
                    
                    {/* The Flying Missile */}
                    {nukeState.phase === 'flight' && (
                        <div 
                            className="absolute transform -translate-x-1/2 -translate-y-1/2"
                            style={{ left: `${nukeState.x}%`, top: `${nukeState.y}%` }}
                        >
                            <BigMissileSVG />
                        </div>
                    )}
                    
                    {/* The Explosion & Shockwave */}
                    {nukeState.phase === 'explosion' && (
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
                            {/* Expanding Ring */}
                            <div 
                                className="rounded-full border-[20px] border-white shadow-[0_0_50px_white]"
                                style={{ 
                                    width: `${nukeState.shockwaveRadius}vw`, 
                                    height: `${nukeState.shockwaveRadius}vw`,
                                    opacity: Math.max(0, nukeState.flashOpacity)
                                }}
                            ></div>
                        </div>
                    )}
                    
                    {/* Fullscreen Flash Overlay */}
                    <div 
                        className="fixed inset-0 bg-white mix-blend-screen pointer-events-none"
                        style={{ opacity: nukeState.flashOpacity }}
                    ></div>
                </div>
            )}
        </div>
    </div>
  );
};

export default SpaceExpeditionGame;
