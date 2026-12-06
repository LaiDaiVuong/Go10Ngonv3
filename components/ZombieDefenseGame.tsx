
import React, { useEffect, useState, useRef } from 'react';
import { GAME_WORDS } from '../constants';

interface ZombieDefenseGameProps {
  onExit: () => void;
}

type BulletType = 'piercing' | 'explosive' | 'cluster' | 'laser' | 'lightning';
type GameState = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory';
type Difficulty = 'easy' | 'normal' | 'hard';

interface AmmoSlot {
  id: number;
  word: string;
  type: BulletType;
  status: 'ready' | 'reloading';
  reloadingUntil: number; // Timestamp
  typedIndex: number; // How much of the word is typed
}

interface Zombie {
  id: number;
  type: 'normal' | 'tank' | 'runner' | 'boss';
  x: number; // 100% (right) -> 15% (cannon)
  y: number; // 10% -> 90%
  hp: number;
  maxHp: number;
  speed: number;
  damageTint: number; // Visual feedback
  lastSummon?: number; // For Boss: timestamp of last minion summon
}

interface Projectile {
  id: number;
  type: BulletType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
}

interface Explosion {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  createdAt: number;
}

interface LightningChain {
  id: number;
  points: {x: number, y: number}[];
  createdAt: number;
}

// Config Constants
const RELOAD_TIME = 2000; 
const MAX_AMMO = 8; 
const CANNON_X = 18; 
const BOSS_WAVE_INTERVAL = 20; // Spawn boss after this many zombies

const DIFFICULTY_CONFIG = {
  easy: { label: 'Dễ', hpMult: 0.7, speedMult: 0.8, spawnRateMult: 1.2 }, // Slower spawn, less hp
  normal: { label: 'Thường', hpMult: 1.0, speedMult: 1.0, spawnRateMult: 1.0 },
  hard: { label: 'Khó', hpMult: 1.5, speedMult: 1.3, spawnRateMult: 0.8 }, // Faster spawn, more hp
};

const BULLET_CONFIG: Record<BulletType, { label: string, color: string }> = {
  piercing: { label: 'Xuyên Phá', color: 'bg-blue-500' },
  explosive: { label: 'Nổ', color: 'bg-red-500' },
  cluster: { label: 'Chùm', color: 'bg-yellow-400' },
  laser: { label: 'Laser', color: 'bg-fuchsia-500' },
  lightning: { label: 'Sét', color: 'bg-cyan-400' },
};

// --- SVG COMPONENTS ---

const WeaponIcon = ({ type }: { type: BulletType }) => {
  switch (type) {
    case 'piercing':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
           <path d="M21 21l-6-6m2-5c0 1.657-3.134 3-7 3s-7-1.343-7-3 3.134-3 7-3 7 1.343 7 3zm0 0V5M5 13l2-1m10 1l-2-1" strokeLinecap="round" strokeLinejoin="round" />
           <path d="M12 17v-4" strokeLinecap="round" />
        </svg>
      );
    case 'explosive':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
           <circle cx="12" cy="12" r="6" />
           <path d="M12 6V3m0 0l-2 2m2-2l2 2" strokeLinecap="round" strokeLinejoin="round" />
           <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" strokeOpacity="0.3" />
        </svg>
      );
    case 'cluster':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
           <circle cx="12" cy="8" r="3" />
           <circle cx="7" cy="16" r="3" />
           <circle cx="17" cy="16" r="3" />
        </svg>
      );
    case 'laser':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
           <path d="M13 7h8m-8 5h8m-8 5h8M3 7h2a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2H3v-4" strokeLinecap="round" />
           <path d="M7 12h3" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
           <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default: return null;
  }
};

const CannonSVG = ({ rotation, isShooting }: { rotation: number, isShooting?: boolean }) => (
  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_15px_rgba(0,0,0,0.8)]" style={{ transform: `rotate(${rotation}deg)`, transition: 'transform 0.05s linear' }}>
     {/* Shoulders / Body */}
     <circle cx="45" cy="50" r="22" fill="#0f172a" stroke="#1e293b" strokeWidth="3" />
     <path d="M45,28 Q60,28 65,40 L65,60 Q60,72 45,72" fill="#1e293b" />
     
     {/* Helmet / Head */}
     <circle cx="40" cy="50" r="14" fill="#334155" stroke="#0f172a" strokeWidth="2" />
     <path d="M40,36 A14,14 0 0,1 54,50 A14,14 0 0,1 40,64" fill="#1e293b" /> {/* Visor */}
     <path d="M44,40 L52,50 L44,60" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="opacity-80" /> {/* Visor Reflection */}

     {/* Arms */}
     <path d="M50,32 Q70,30 80,45" fill="none" stroke="#0f172a" strokeWidth="10" strokeLinecap="round" />
     <path d="M50,68 Q70,70 80,55" fill="none" stroke="#0f172a" strokeWidth="10" strokeLinecap="round" />
     
     {/* Minigun Base */}
     <rect x="55" y="40" width="30" height="20" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
     
     {/* Minigun Barrels */}
     <rect x="85" y="42" width="25" height="4" fill="#475569" />
     <rect x="85" y="48" width="25" height="4" fill="#334155" />
     <rect x="85" y="54" width="25" height="4" fill="#475569" />
     
     {/* Ammo Belt */}
     <path d="M45,70 Q60,85 70,55" fill="none" stroke="#ca8a04" strokeWidth="5" strokeDasharray="3 2" />

     {/* Muzzle Flash (conditionally rendered or animated) */}
     {isShooting && (
        <g transform="translate(110, 50) scale(1.5)">
            <path d="M0,0 L15,-10 L10,0 L15,10 Z" fill="#facc15" className="animate-pulse" />
            <path d="M0,0 L20,-5 L15,0 L20,5 Z" fill="#f97316" className="animate-pulse opacity-80" />
            <circle cx="5" cy="0" r="8" fill="#fff" className="animate-ping opacity-50" />
        </g>
     )}
  </svg>
);

const BossZombieSVG = () => (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible drop-shadow-[0_0_30px_rgba(20,83,45,0.8)] animate-[wobble_3s_infinite_linear]">
        <g>
            {/* Massive Back Arm */}
            <path d="M45,45 Q20,30 5,50" fill="none" stroke="#064e3b" strokeWidth="12" strokeLinecap="round" />
            
            {/* Massive Legs */}
            <path d="M50,70 L40,95" fill="none" stroke="#1e293b" strokeWidth="16" strokeLinecap="round" />
            <path d="M60,70 L75,95" fill="none" stroke="#1e293b" strokeWidth="16" strokeLinecap="round" />
            
            {/* Massive Body */}
            <path d="M35,30 Q75,20 70,75 L40,75 Z" fill="#334155" stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
            <path d="M35,30 Q75,20 70,75 L40,75 Z" fill="none" stroke="#334155" strokeWidth="8" strokeLinejoin="round" />
            
            {/* Spikes on Back */}
            <path d="M65,25 L75,10 L68,30" fill="#14532d" stroke="#064e3b" strokeWidth="2" />
            <path d="M72,35 L88,25 L73,45" fill="#14532d" stroke="#064e3b" strokeWidth="2" />
            <path d="M72,55 L90,55 L70,65" fill="#14532d" stroke="#064e3b" strokeWidth="2" />
            
            {/* Head */}
            <ellipse cx="40" cy="20" rx="16" ry="18" fill="#047857" stroke="#064e3b" strokeWidth="3" />
            
            {/* Mutated Eye */}
            <circle cx="32" cy="18" r="5" fill="#ef4444" className="animate-[ping_2s_infinite]" />
            <circle cx="32" cy="18" r="2" fill="#fff" />
            
            {/* Front Arm (Huge Mutation) */}
            <path d="M45,45 Q15,60 -5,40" fill="none" stroke="#047857" strokeWidth="15" strokeLinecap="round" />
            {/* Claw */}
            <path d="M-5,40 L-15,30 M-5,40 L-20,45 M-5,40 L-10,55" fill="none" stroke="#064e3b" strokeWidth="4" strokeLinecap="round" />
        </g>
    </svg>
);

const ZombieSVG = ({ type }: { type: 'normal' | 'tank' | 'runner' | 'boss' }) => {
    if (type === 'boss') return <BossZombieSVG />;
    let skinColor = "#10b981"; 
    let shirtColor = "#475569";
    let pantsColor = "#1e293b";
    let scale = 1;
    let eyes = "#ef4444";
    let speedClass = "animate-[wobble_1.5s_infinite_linear]";

    if (type === 'tank') { 
        skinColor = "#047857"; 
        shirtColor = "#334155";
        scale = 1.4; 
        speedClass = "animate-[wobble_2s_infinite_linear]";
    } 
    if (type === 'runner') { 
        skinColor = "#a3e635"; 
        shirtColor = "#7f1d1d";
        scale = 0.8; 
        eyes = "#facc15"; 
        speedClass = "animate-[wobble_0.8s_infinite_linear]";
    } 

    return (
        <svg viewBox="0 0 100 100" className={`w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(0,255,0,0.3)] ${speedClass}`} style={{ transform: `scale(${scale})` }}>
            {/* Draw facing Left */}
            <g>
                {/* Back Arm */}
                <path d="M45,45 Q20,40 10,50" fill="none" stroke={skinColor} strokeWidth="6" strokeLinecap="round" />
                
                {/* Back Leg */}
                <path d="M50,65 L45,90" fill="none" stroke={pantsColor} strokeWidth="8" strokeLinecap="round" />
                
                {/* Front Leg */}
                <path d="M55,65 L65,90" fill="none" stroke={pantsColor} strokeWidth="8" strokeLinecap="round" />
                
                {/* Body (Shirt) */}
                <path d="M40,35 Q60,35 60,65 L45,65 Z" fill={shirtColor} />
                <path d="M40,35 Q60,35 60,65 L45,65 Z" fill="none" stroke={shirtColor} strokeWidth="4" strokeLinejoin="round" />
                {/* Tattered Shirt Details */}
                <path d="M45,65 L48,55 L52,65 L55,58 L60,65" fill="none" stroke={shirtColor} strokeWidth="2" />
                
                {/* Head */}
                <ellipse cx="48" cy="22" rx="14" ry="16" fill={skinColor} stroke="#064e3b" strokeWidth="2" />
                {/* Jaw */}
                <path d="M40,32 Q48,42 54,34" fill="#064e3b" />
                {/* Hair */}
                <path d="M36,15 Q45,5 60,18" fill="none" stroke="#111827" strokeWidth="4" strokeLinecap="round" />
                <path d="M38,10 Q48,0 55,10" fill="none" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
                
                {/* Eye */}
                <circle cx="42" cy="20" r="3" fill={eyes} className="animate-pulse" />
                <circle cx="42" cy="20" r="1" fill="#fff" />
                
                {/* Front Arm */}
                <path d="M50,45 Q25,48 5,42" fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" />
                {/* Sleeve */}
                <path d="M50,45 L40,46" fill="none" stroke={shirtColor} strokeWidth="9" strokeLinecap="round" />
                
                {/* Blood splat on shirt */}
                <circle cx="55" cy="45" r="4" fill="#7f1d1d" opacity="0.6" />
                <path d="M55,45 L52,52" fill="none" stroke="#7f1d1d" strokeWidth="2" opacity="0.6" />
            </g>
        </svg>
    );
};

// --- MAIN GAME ---

const ZombieDefenseGame: React.FC<ZombieDefenseGameProps> = ({ onExit }) => {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [cannonAngle, setCannonAngle] = useState(0);
  const [bossActive, setBossActive] = useState<{hp: number, max: number} | null>(null);
  const [isShooting, setIsShooting] = useState(false);
    
  // -- REFS FOR GAME LOOP STATE (Single Source of Truth) --
  const zombiesRef = useRef<Zombie[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  const lightningsRef = useRef<LightningChain[]>([]);
  const ammoRef = useRef<AmmoSlot[]>([]);
  const zombieSpawnCountRef = useRef(0);
  const inputRef = useRef(""); // Ref for input to avoid stale closures in event listener
  
  // Triggers for React Render
  const [tick, setTick] = useState(0); 

  const getRandomBulletType = (): BulletType => {
      const r = Math.random();
      if (r < 0.35) return 'explosive';
      if (r < 0.6) return 'piercing';
      if (r < 0.8) return 'cluster';
      if (r < 0.9) return 'lightning';
      return 'laser';
  };

  const initGame = (selectedDifficulty: Difficulty) => {
    setDifficulty(selectedDifficulty);
    setScore(0);
    setWave(1);
    inputRef.current = "";
    setBossActive(null);
    zombieSpawnCountRef.current = 0;
    
    // Reset Refs
    zombiesRef.current = [];
    projectilesRef.current = [];
    explosionsRef.current = [];
    lightningsRef.current = [];
    
    // Fill Ammo
    ammoRef.current = Array.from({ length: MAX_AMMO }).map((_, i) => ({
        id: Date.now() + i,
        word: GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)],
        type: getRandomBulletType(),
        status: 'ready',
        reloadingUntil: 0,
        typedIndex: 0
    }));

    setGameState('playing');
  };

  const togglePause = () => {
    if (gameState === 'playing') setGameState('paused');
    else if (gameState === 'paused') setGameState('playing');
  };

  const getDamage = (type: BulletType): number => {
      switch(type) {
          case 'piercing': return 25;
          case 'explosive': return 40;
          case 'cluster': return 15;
          case 'laser': return 60;
          case 'lightning': return 20;
          default: return 10;
      }
  };

  const fireBullet = (slot: AmmoSlot) => {
      // Mark Reloading
      slot.status = 'reloading';
      slot.reloadingUntil = Date.now() + RELOAD_TIME;
      slot.typedIndex = 0;

      // Aim at nearest zombie
      let targetX = 100;
      let targetY = 50;
      
      const targets = zombiesRef.current;
      if (targets.length > 0) {
          // Find nearest zombie (closest to X=0)
          // Simple heuristic: min x
          let minX = 999;
          let nearest = null;
          for(const z of targets) {
             if (z.x < minX) {
                 minX = z.x;
                 nearest = z;
             }
          }
          if (nearest) {
              targetX = nearest.x;
              targetY = nearest.y;
          }
      }

      // Calc Angle
      const dx = targetX - CANNON_X;
      const dy = targetY - 50;
      const angle = Math.atan2(dy, dx);
      setCannonAngle(angle * (180/Math.PI));

      if (slot.type === 'laser') {
          // Correct coordinate mapping for Laser using angle
          // Start at Cannon Muzzle
          const barrelLen = 6;
          const startX = CANNON_X + Math.cos(angle) * barrelLen;
          const startY = 50 + Math.sin(angle) * barrelLen;

          // Calculate intersection with screen edges to draw full beam
          const endX = 100; // Shoot to right edge always
          const endY = startY + Math.tan(angle) * (endX - startX);

          lightningsRef.current.push({
              id: Date.now(),
              points: [
                  {x: startX, y: startY}, 
                  {x: endX, y: endY}
              ],
              createdAt: Date.now()
          });

          const dmg = getDamage('laser');
          const deg = angle * (180/Math.PI);
          
          zombiesRef.current.forEach(z => {
              // Basic Angle Check for Hit
              const zAngle = Math.atan2(z.y - 50, z.x - CANNON_X) * (180/Math.PI);
              // Hit box is roughly +/- 5 degrees
              if (Math.abs(zAngle - deg) < 5) { 
                    z.hp -= dmg;
                    z.damageTint = 1;
              }
          });
      } else {
          // Increased Bullet Speed
          const speed = 4.5;
          const barrelOffset = 6; 
          
          // Push to ref immediately
          setIsShooting(true);
                    setTimeout(() => setIsShooting(false), 100);
          projectilesRef.current.push({
              id: Date.now() + Math.random(),
              type: slot.type,
              x: CANNON_X + Math.cos(angle) * barrelOffset,
              y: 50 + Math.sin(angle) * barrelOffset,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              damage: getDamage(slot.type)
          });
      }
  };


  // --- PHYSICS ENGINE ---
  useEffect(() => {
    if (gameState !== 'playing') return;

    let lastTime = Date.now();
    let spawnAccumulator = 0;
    let animationFrameId: number;

    const diffConfig = DIFFICULTY_CONFIG[difficulty];

    const loop = () => {
        const now = Date.now();
        const dt = Math.min((now - lastTime) / 16, 4); // Normalize to ~60fps
        lastTime = now;

        // 1. RELOAD LOGIC
        // Only reload if done, otherwise keep current object logic
        ammoRef.current = ammoRef.current.map(slot => {
            if (slot.status === 'reloading' && now > slot.reloadingUntil) {
                return {
                    ...slot,
                    word: GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)],
                    type: getRandomBulletType(),
                    status: 'ready',
                    typedIndex: 0
                };
            }
            return slot;
        });

        // 2. SPAWN LOGIC
        spawnAccumulator += dt * 16; // ms
        
        // Don't spawn normal zombies if boss is alive (BOSS CONTROLS SPAWN)
        const activeBoss = zombiesRef.current.find(z => z.type === 'boss');
        const baseSpawnThreshold = Math.max(800, 3000 - (wave * 150));
        const spawnThreshold = baseSpawnThreshold * diffConfig.spawnRateMult; // Apply Difficulty
        
        if (!activeBoss && spawnAccumulator > spawnThreshold) {
            spawnAccumulator = 0;

            // CHECK BOSS SPAWN
            if (zombieSpawnCountRef.current > 0 && zombieSpawnCountRef.current % BOSS_WAVE_INTERVAL === 0) {
                 const bossHp = (800 + (wave * 300)) * diffConfig.hpMult;
                 zombiesRef.current.push({
                    id: Date.now(),
                    type: 'boss',
                    x: 100,
                    y: 50, // Boss centered
                    hp: bossHp, maxHp: bossHp, 
                    speed: 0.015 * diffConfig.speedMult,
                    damageTint: 0,
                    lastSummon: now
                 });
                 zombieSpawnCountRef.current++; // Increment so we don't spawn boss repeatedly
            } else {
                // NORMAL SPAWN
                const r = Math.random();
                let type: 'normal' | 'tank' | 'runner' = 'normal';
                let hp = (3 + wave) * diffConfig.hpMult;
                let speed = (0.035 + (wave * 0.002)) * diffConfig.speedMult;

                if (r > 0.85) { type = 'tank'; hp *= 3; speed *= 0.6; }
                else if (r > 0.65) { type = 'runner'; hp *= 0.6; speed *= 1.5; }

                zombiesRef.current.push({
                    id: Date.now() + Math.random(),
                    type,
                    x: 100, 
                    y: 10 + Math.random() * 80,
                    hp, maxHp: hp, speed,
                    damageTint: 0
                });
                zombieSpawnCountRef.current++;
            }
        }

        // 3. ZOMBIE LOGIC (MOVEMENT + BOSS SUMMON)
        let gameOver = false;
        let bossData = null;
        
        // Temporarily store new summons
        const newSummons: Zombie[] = [];

        zombiesRef.current.forEach(z => {
            z.x -= z.speed * dt;
            if (z.damageTint > 0) z.damageTint -= 0.1;
            
            if (z.type === 'boss') {
                bossData = { hp: z.hp, max: z.maxHp };
                
                // --- BOSS SUMMON MECHANIC REMOVED ---
            }
            if (z.x < CANNON_X + 2) gameOver = true;
        });

        // Add summoned zombies
        if (newSummons.length > 0) {
            zombiesRef.current.push(...newSummons);
        }

        setBossActive(bossData);

        if (gameOver) {
            setGameState('gameover');
            return;
        }

        // 4. PROJECTILE MOVEMENT & COLLISION
        // Use a unified pass to update position AND check collision to prevent race conditions
        const newExplosions: Explosion[] = [];
        const newProjectilesToAdd: Projectile[] = []; // For cluster bombs spawning
        
        projectilesRef.current = projectilesRef.current.map(p => {
             // Move
             p.x += p.vx * dt;
             p.y += p.vy * dt;
             return p;
        }).filter(p => {
             // 1. Boundary Check (Relaxed to prevent instant disappearing)
             if (p.x < -10 || p.x > 110 || p.y < -10 || p.y > 110) return false;

             // 2. Collision Check
             let hitZombie: Zombie | null = null;
             
             for (const z of zombiesRef.current) {
                const radius = z.type === 'boss' ? 10 : 4;
                const dx = (z.x - p.x) * 1.5; 
                const dy = z.y - p.y;
                if (Math.sqrt(dx*dx + dy*dy) < radius) { 
                    hitZombie = z;
                    break;
                }
            }

            if (hitZombie) {
                // Apply Damage
                const damage = p.damage;
                const doDamage = (z: Zombie, dmg: number) => {
                     z.hp -= dmg;
                     z.damageTint = 1;
                };

                if (p.type === 'explosive') {
                     newExplosions.push({ id: Math.random(), x: p.x, y: p.y, radius: 15, color: 'rgba(239, 68, 68, 0.8)', createdAt: now });
                     // AOE
                     zombiesRef.current.forEach(z => {
                         const dist = Math.sqrt(Math.pow((z.x - p.x)*1.5, 2) + Math.pow(z.y - p.y, 2));
                         if (dist < 12) doDamage(z, damage);
                     });
                     return false; // Destroy bullet
                } 
                else if (p.type === 'cluster') {
                     doDamage(hitZombie, damage);
                     // Spawn sub-bullets
                     for(let i=-1; i<=1; i++) {
                        newProjectilesToAdd.push({
                             id: Math.random(), type: 'piercing', 
                             x: p.x, y: p.y,
                             vx: 2, vy: i * 0.5, damage: damage * 0.5
                         });
                     }
                     return false; // Destroy parent bullet
                } 
                else if (p.type === 'lightning') {
                     doDamage(hitZombie, damage);
                     // Chain Logic
                     let chain = [{x: hitZombie.x, y: hitZombie.y}];
                     let curr = hitZombie;
                     for(let i=0; i<3; i++) {
                         let next = zombiesRef.current.find(z => z !== curr && z.hp > 0 && Math.abs(z.x - curr!.x) < 15 && Math.abs(z.y - curr!.y) < 20);
                         if(next) {
                             doDamage(next, damage * 0.7);
                             chain.push({x: next.x, y: next.y});
                             curr = next;
                         } else break;
                     }
                     lightningsRef.current.push({ id: Math.random(), points: chain, createdAt: now });
                     return false;
                } 
                else {
                     // Piercing or Normal
                     doDamage(hitZombie, damage);
                     newExplosions.push({ id: Math.random(), x: p.x, y: p.y, radius: 8, color: 'rgba(250, 204, 21, 0.6)', createdAt: now });
                     if (p.type === 'piercing') return true; // Keep going
                     return false; // Destroy normal
                }
            }

            return true; // Keep if no collision
        });

        // Merge any new projectiles spawned (cluster)
        if (newProjectilesToAdd.length > 0) {
            projectilesRef.current.push(...newProjectilesToAdd);
        }

        // 5. CLEANUP DEAD ZOMBIES & SCORE
        let scoreAdd = 0;
        let bossDiedThisFrame = false;
        
        const survivingZombies: Zombie[] = [];

        zombiesRef.current.forEach(z => {
            if (z.hp <= 0) {
                if (z.type === 'boss') {
                    scoreAdd += 1000;
                    setWave(w => w + 1); 
                    setBossActive(null);
                    bossDiedThisFrame = true;
                    newExplosions.push({ id: Math.random(), x: z.x, y: z.y, radius: 20, color: '#10b981', createdAt: now });
                } else {
                    scoreAdd += z.type === 'tank' ? 30 : 10;
                    newExplosions.push({ id: Math.random(), x: z.x, y: z.y, radius: 6, color: '#22c55e', createdAt: now });
                }
            } else {
                survivingZombies.push(z);
            }
        });

        // ** BOSS DEATH LOGIC **
        if (bossDiedThisFrame) {
            survivingZombies.forEach(z => {
                 scoreAdd += 5;
                 newExplosions.push({ id: Math.random(), x: z.x, y: z.y, radius: 8, color: '#fca5a5', createdAt: now });
            });
            zombiesRef.current = [];
        } else {
            zombiesRef.current = survivingZombies;
        }

        if (newExplosions.length > 0) explosionsRef.current.push(...newExplosions);
        explosionsRef.current = explosionsRef.current.filter(e => now - e.createdAt < 400);
        lightningsRef.current = lightningsRef.current.filter(l => now - l.createdAt < 150);

        if (scoreAdd > 0) setScore(s => s + scoreAdd);

        // TRIGGER RENDER (60fps)
        setTick(prev => prev + 1);
        animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, wave, difficulty]);


  // --- INPUT HANDLER ---
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (gameState !== 'playing') {
              if (e.key === 'Escape') togglePause();
              return;
          }
          
          if (e.key === 'Escape') {
              togglePause();
              return;
          }

          if (e.key === 'Backspace') {
              inputRef.current = "";
              // Visual Reset
              ammoRef.current.forEach(s => s.typedIndex = 0);
              return;
          }

          const char = e.key.toLowerCase();
          // Allow spaces if needed, but mostly [a-z]
          if (!/[a-z ]/.test(char) || char.length > 1) return;

          // Use ref for immediate state access without closure staleness
          const nextTyped = inputRef.current + char;
          
          // Find potential matches in READY ammo
          const possibleMatches = ammoRef.current.filter(slot => 
              slot.status === 'ready' && slot.word.startsWith(nextTyped)
          );

          if (possibleMatches.length > 0) {
              inputRef.current = nextTyped;
              
              // Update visual highlighting immediately
              ammoRef.current.forEach(slot => {
                  if (slot.status === 'ready' && slot.word.startsWith(nextTyped)) {
                      slot.typedIndex = nextTyped.length;
                  } else {
                      slot.typedIndex = 0;
                  }
              });

              // Check for full match
              const exactMatch = possibleMatches.find(slot => slot.word === nextTyped);
              if (exactMatch) {
                  fireBullet(exactMatch);
                  inputRef.current = "";
                  ammoRef.current.forEach(s => s.typedIndex = 0);
              }
          } else {
              // Typo or New Word Start - Reset and Try Again
              inputRef.current = "";
              ammoRef.current.forEach(s => s.typedIndex = 0);
              
              // Try starting new word immediately with this char
              const newStartMatches = ammoRef.current.filter(slot => 
                slot.status === 'ready' && slot.word.startsWith(char)
              );
              
              if (newStartMatches.length > 0) {
                  inputRef.current = char;
                  newStartMatches.forEach(s => s.typedIndex = 1);
              }
          }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]); 


  // --- RENDER ---

  if (gameState === 'menu') {
      return (
          <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white font-mono">
              <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-6 tracking-tighter drop-shadow-lg">
                  ZOMBIE DEFENSE
              </h1>
              
              <div className="grid grid-cols-3 gap-4 mb-10 w-full max-w-2xl">
                   {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map(d => (
                       <button 
                           key={d} 
                           onClick={() => initGame(d)}
                           className={`
                             py-6 rounded-xl text-xl font-bold border-b-4 transition-transform hover:-translate-y-1 hover:shadow-lg
                             ${d === 'easy' ? 'bg-green-600 border-green-800' : ''}
                             ${d === 'normal' ? 'bg-blue-600 border-blue-800' : ''}
                             ${d === 'hard' ? 'bg-red-600 border-red-800' : ''}
                           `}
                       >
                           {DIFFICULTY_CONFIG[d].label}
                       </button>
                   ))}
              </div>

              <div className="max-w-xl text-center text-slate-300 text-sm mb-12 leading-relaxed bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                  <p>Lũ Zombie đang tràn tới! Hãy gõ từ để nạp đạn và bắn.</p>
                  <p className="mt-1 text-yellow-400">🔥 Mẹo: Tiêu diệt Boss sẽ dọn sạch lũ đệ tử.</p>
              </div>

              <button onClick={onExit} className="px-12 py-3 bg-slate-700 hover:bg-slate-600 font-bold text-lg rounded-xl transition-transform hover:scale-105">
                   QUAY LẠI MENU
              </button>
          </div>
      );
  }

  if (gameState === 'paused') {
      return (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center animate-in fade-in backdrop-blur-sm">
             <h2 className="text-6xl font-black text-white mb-8 tracking-[0.2em]">PAUSED</h2>
             <div className="flex flex-col gap-4 w-64">
                 <button onClick={togglePause} className="py-4 bg-green-600 hover:bg-green-500 text-white font-bold text-xl rounded-xl shadow-lg transition-transform hover:scale-105">
                     TIẾP TỤC
                 </button>
                 <button onClick={() => setGameState('menu')} className="py-4 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xl rounded-xl transition-transform hover:scale-105">
                     MENU CHÍNH
                 </button>
             </div>
        </div>
      );
  }

  if (gameState === 'gameover') {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-black/95 text-red-500 font-mono z-50 animate-in fade-in duration-500">
            <h2 className="text-9xl font-black mb-4 tracking-widest drop-shadow-[0_0_30px_red]">DEFEAT</h2>
            <div className="text-3xl text-white mb-10 bg-white/10 px-8 py-4 rounded-xl border border-white/20">
                <span className="text-slate-400 mr-4">Điểm:</span> 
                <span className="font-bold text-yellow-400">{score}</span>
            </div>
            <div className="flex gap-6">
                <button onClick={() => initGame(difficulty)} className="px-10 py-4 bg-red-600 hover:bg-red-500 text-white font-bold text-xl rounded-xl shadow-lg transition-transform hover:scale-105">
                    THỬ LẠI
                </button>
                <button onClick={onExit} className="px-10 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xl rounded-xl">
                    MENU
                </button>
            </div>
        </div>
      );
  }

  // Active Game Render
  const currentAmmo = ammoRef.current;
  const currentZombies = zombiesRef.current;
  const currentProjectiles = projectilesRef.current;
  const currentExplosions = explosionsRef.current;
  const currentLightnings = lightningsRef.current;

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden cursor-crosshair select-none font-sans">
        <style>{`
          @keyframes wobble {
            0%, 100% { transform: rotate(-5deg); }
            50% { transform: rotate(5deg); }
          }
        `}</style>
        
        {/* PAUSE BUTTON */}
        <button onClick={togglePause} className="absolute top-4 right-4 z-50 bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-lg border border-slate-600">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
            </svg>
        </button>

        {/* BOSS HP BAR (Top Center) */}
        {bossActive && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 w-1/2 z-50 animate-in slide-in-from-top fade-in">
                <div className="flex justify-between text-white font-bold uppercase text-xs mb-1 px-1 tracking-widest">
                    <span>GIANT ZOMBIE</span>
                    <span>{Math.max(0, Math.floor(bossActive.hp))}/{bossActive.max}</span>
                </div>
                <div className="h-6 bg-slate-900 border-2 border-red-500 rounded-full overflow-hidden shadow-[0_0_20px_red]">
                    <div className="h-full bg-gradient-to-r from-red-600 to-orange-600 transition-all duration-200" style={{ width: `${(bossActive.hp / bossActive.max) * 100}%` }}></div>
                </div>
            </div>
        )}

        {/* FLOATING AMMO PANEL */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 w-56 max-h-[80%] bg-slate-900/90 backdrop-blur-md border border-slate-600/50 rounded-2xl shadow-2xl z-40 flex flex-col p-3">
            <h3 className="text-slate-400 font-bold uppercase text-xs tracking-[0.2em] mb-4 text-center border-b border-white/10 pb-2">
                KHO ĐẠN
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                {currentAmmo.map(slot => {
                    const cfg = BULLET_CONFIG[slot.type];
                    const isLoading = slot.status === 'reloading';
                    const isActive = slot.typedIndex > 0;
                    
                    return (
                        <div key={slot.id} className={`
                            relative flex items-center gap-3 p-2 rounded-xl border transition-all duration-200
                            ${isLoading ? 'bg-slate-800/30 border-transparent opacity-40' : 'bg-slate-800/60 border-slate-600/50 hover:bg-slate-700/60'}
                            ${isActive ? 'ring-2 ring-green-400 bg-slate-700/80 scale-105 shadow-[0_0_15px_rgba(74,222,128,0.2)]' : ''}
                        `}>
                            {/* Icon Box Stacked with Label */}
                            <div className="flex flex-col items-center justify-center w-12 shrink-0 gap-1">
                                <div className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-lg shadow-inner ${isLoading ? 'bg-slate-800 text-slate-600' : `${cfg.color} text-white`}`}>
                                    {isLoading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : <WeaponIcon type={slot.type} />}
                                </div>
                            </div>
                            
                            {/* Text Info (Right Side) */}
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                                {isLoading ? (
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider text-center">Đang nạp...</span>
                                ) : (
                                    <div className="font-mono font-black text-lg leading-none tracking-tight truncate pl-1">
                                        <span className="text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.6)]">{slot.word.slice(0, slot.typedIndex)}</span>
                                        <span className="text-slate-200">{slot.word.slice(slot.typedIndex)}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* GAME WORLD CONTAINER */}
        <div className="absolute inset-0 z-0">
             {/* Background Grid */}
             <div className="absolute inset-0 opacity-20 pointer-events-none" 
                 style={{ backgroundImage: 'linear-gradient(#1f2937 1px, transparent 1px), linear-gradient(90deg, #1f2937 1px, transparent 1px)', backgroundSize: '50px 50px' }}>
             </div>

             {/* HUD */}
             <div className="absolute top-6 right-20 text-right z-30 pointer-events-none flex flex-col items-end">
                 <div className="text-5xl font-black text-white drop-shadow-md">{score}</div>
                 <div className="flex gap-3">
                    <div className="text-xl font-bold text-green-400 tracking-widest uppercase">WAVE {wave}</div>
                    <div className="text-sm font-bold text-slate-500 uppercase self-center px-2 py-0.5 rounded border border-slate-700">{DIFFICULTY_CONFIG[difficulty].label}</div>
                 </div>
             </div>

             {/* CANNON */}
             <div className="absolute top-1/2 left-[18%] w-24 h-24 transform -translate-y-1/2 z-20">
                  <CannonSVG rotation={cannonAngle} isShooting={isShooting} />
             </div>
             
             {/* DANGER LINE */}
             <div className="absolute left-[20%] top-0 bottom-0 w-1 border-l border-red-500/30 border-dashed z-0"></div>

             {/* ZOMBIES */}
             {currentZombies.map(z => (
                <div key={z.id} className="absolute w-14 h-14 transform -translate-x-1/2 -translate-y-1/2 z-10 will-change-transform"
                     style={{ 
                         left: `${z.x}%`, 
                         top: `${z.y}%`, 
                         width: z.type === 'boss' ? '120px' : '56px',
                         height: z.type === 'boss' ? '120px' : '56px',
                         zIndex: z.type === 'boss' ? 15 : 10,
                         filter: z.damageTint > 0 ? 'brightness(200%) sepia(100%) saturate(500%) hue-rotate(-50deg)' : 'none' 
                     }}>
                     {/* HP Bar (Only for non-boss, boss has top bar) */}
                     {z.type !== 'boss' && (
                         <div className="absolute -top-3 left-1 w-[90%] h-1.5 bg-slate-800 rounded-full overflow-hidden border border-black/50">
                            <div className="h-full bg-red-500" style={{ width: `${(z.hp / z.maxHp) * 100}%` }}></div>
                         </div>
                     )}
                     <ZombieSVG type={z.type} />
                </div>
             ))}

             {/* PROJECTILES */}
             {currentProjectiles.map(p => {
                 const cfg = BULLET_CONFIG[p.type];
                 return (
                     <div key={p.id} className={`absolute rounded-full shadow-[0_0_15px_currentColor] z-20 ${cfg.color}`}
                          style={{ 
                              left: `${p.x}%`, top: `${p.y}%`, 
                              width: p.type === 'explosive' ? '20px' : '40px',
                              height: p.type === 'explosive' ? '20px' : '6px',
                              transform: `translate(-50%, -50%) rotate(${Math.atan2(p.vy, p.vx)}rad)`,
                              filter: 'drop-shadow(0 0 5px currentColor)'
                          }}>
                     </div>
                 );
             })}

             {/* EXPLOSIONS */}
             {currentExplosions.map(ex => (
                <div key={ex.id} 
                     className="absolute rounded-full animate-[ping_0.3s_ease-out_forwards] z-30 opacity-90"
                     style={{ 
                         left: `${ex.x}%`, top: `${ex.y}%`, 
                         width: `${ex.radius * 2}px`, height: `${ex.radius * 2}px`,
                         backgroundColor: ex.color,
                         transform: 'translate(-50%, -50%)'
                     }}>
                </div>
             ))}

             {/* LIGHTNINGS & LASERS */}
             <svg className="absolute inset-0 w-full h-full pointer-events-none z-20" viewBox="0 0 100 100" preserveAspectRatio="none">
                 {currentLightnings.map(l => (
                     <polyline key={l.id} 
                         points={l.points.map(p => `${p.x},${p.y}`).join(' ')}
                         fill="none" stroke="cyan" strokeWidth="0.8" className="animate-[pulse_0.1s_ease-out] drop-shadow-[0_0_8px_cyan]"
                         vectorEffect="non-scaling-stroke"
                     />
                 ))}
             </svg>
        </div>
    </div>
  );
};

export default ZombieDefenseGame;
