
import React, { useEffect, useState, useRef } from 'react';
import { GAME_WORDS } from '../constants';

interface DinoGameProps {
  onExit: () => void;
}

type Difficulty = 'super_easy' | 'easy' | 'normal' | 'hard' | 'super_hard';
type GameState = 'menu' | 'playing' | 'gameover';

interface Obstacle {
  id: number;
  type: 'mine' | 'drone' | 'scrap'; 
  word: string;
  x: number; // Percentage 100 -> 0
  y: number; // For birds vs ground enemies
  typedIndex: number;
  isDead: boolean; // Marked for death (targeted)
  rotation: number; // Facing the hero
}

interface Projectile {
  id: number;
  x: number;
  y: number;
  targetId: number;
  angle: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

const HERO_HEAD_X = 14; 
const HERO_HEAD_Y = 70; // Adjusted for Mech height

const LEVEL_CONFIG: Record<Difficulty, { label: string, baseSpeed: number, spawnRate: number, color: string, gridColor: string }> = {
  super_easy: {
    label: 'Siêu Dễ',
    baseSpeed: 0.04,
    spawnRate: 5000,
    color: 'bg-teal-500',
    gridColor: '#14b8a6'
  },
  easy: { 
    label: 'Dễ', 
    baseSpeed: 0.07,
    spawnRate: 2800,
    color: 'bg-emerald-500',
    gridColor: '#10b981'
  },
  normal: { 
    label: 'Thường', 
    baseSpeed: 0.12,
    spawnRate: 2000, 
    color: 'bg-cyan-500',
    gridColor: '#06b6d4'
  },
  hard: { 
    label: 'Khó', 
    baseSpeed: 0.18,
    spawnRate: 1500, 
    color: 'bg-orange-500',
    gridColor: '#f97316'
  },
  super_hard: {
    label: 'Siêu Khó',
    baseSpeed: 0.25,
    spawnRate: 1000,
    color: 'bg-rose-500',
    gridColor: '#f43f5e'
  }
};

// --- ASSETS (Sci-Fi SVGs) ---

const MechHero = ({ isAttacking }: { isAttacking: boolean }) => (
  <svg viewBox="0 0 100 120" className="w-full h-full drop-shadow-[0_0_15px_rgba(6,182,212,0.8)] overflow-visible">
    <defs>
      <linearGradient id="mechMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f1f5f9" />
        <stop offset="50%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="mechGlass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#06b6d4" />
      </linearGradient>
    </defs>
    
    {/* Shadow */}
    <ellipse cx="50" cy="115" rx="20" ry="4" fill="rgba(34, 211, 238, 0.3)" className="animate-[pulse_1s_infinite]" />

    {/* Body Group with Bobbing */}
    <g transform="translate(0, 5)" className="animate-[mechBob_1s_ease-in-out_infinite]">
        
        {/* Back Leg */}
        <g transform="translate(60, 80)"> 
            <g className="animate-[mechWalkReverse_0.6s_linear_infinite] origin-top">
                 <path d="M0,0 L10,15 L-5,35" stroke="#475569" strokeWidth="8" strokeLinecap="round" fill="none" />
                 <path d="M-5,35 L5,35" stroke="#334155" strokeWidth="4" />
            </g>
        </g>

        {/* Torso */}
        <path d="M35,50 L65,50 L70,80 L30,80 Z" fill="url(#mechMetal)" stroke="#475569" strokeWidth="2" />
        <rect x="40" y="55" width="20" height="15" fill="#334155" opacity="0.3" />
        
        {/* Front Leg */}
        <g transform="translate(40, 80)">
            <g className="animate-[mechWalk_0.6s_linear_infinite] origin-top">
                <path d="M0,0 L-10,15 L5,35" stroke="#94a3b8" strokeWidth="8" strokeLinecap="round" fill="none" />
                 <path d="M5,35 L15,35" stroke="#64748b" strokeWidth="4" />
            </g>
        </g>

        {/* Weapon Arm */}
        <g transform={`translate(50, 60) rotate(${isAttacking ? -15 : 0})`} className="transition-transform duration-75">
             <rect x="0" y="-5" width="45" height="12" rx="2" fill="#475569" stroke="#94a3b8" />
             <rect x="10" y="-8" width="20" height="18" fill="#64748b" />
             {/* Barrel Glow */}
             <rect x="40" y="-3" width="5" height="8" fill={isAttacking ? "#22d3ee" : "#0f172a"} className={isAttacking ? "animate-pulse" : ""} />
             
             {/* Muzzle Flash */}
             {isAttacking && (
                <path d="M48,1 L65,-5 L55,1 L65,7 Z" fill="#22d3ee" className="animate-ping" />
             )}
        </g>

        {/* Head */}
        <g transform="translate(40, 30)">
            <path d="M0,20 L5,5 L35,5 L40,20 L30,25 L10,25 Z" fill="url(#mechMetal)" stroke="#475569" strokeWidth="2" />
            {/* Antenna */}
            <path d="M5,5 L0,-10" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="0" cy="-10" r="2" fill="#ef4444" className="animate-pulse" />
            
            {/* Visor Eye */}
            <path d="M10,10 L30,10 L28,18 L12,18 Z" fill="url(#mechGlass)" filter="drop-shadow(0 0 2px cyan)"/>
            <rect x="15" y="12" width="10" height="4" fill="#ecfeff" opacity="0.8" />
        </g>
    </g>
  </svg>
);

const SpikeMine = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_10px_rgba(239,68,68,0.6)] overflow-visible">
    <defs>
        <radialGradient id="mineGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
        </radialGradient>
    </defs>
    
    {/* Spikes - Brighter Colors - Removed Animation Class */}
    <g>
        <path d="M50,5 L60,30 L40,30 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M50,95 L60,70 L40,70 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M5,50 L30,60 L30,40 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M95,50 L70,60 L70,40 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        
        <path d="M18,18 L35,35 L30,40 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M82,82 L65,65 L70,60 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M18,82 L35,65 L40,70 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        <path d="M82,18 L65,35 L60,30 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
        
        {/* Body - Lighter Grey */}
        <circle cx="50" cy="50" r="25" fill="#4b5563" stroke="#9ca3af" strokeWidth="2" />
        
        {/* Core Light */}
        <circle cx="50" cy="50" r="12" fill="url(#mineGrad)" className="animate-pulse" />
        <circle cx="50" cy="50" r="5" fill="#fee2e2" />
    </g>
  </svg>
);

const ToxicBarrel = () => (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_8px_rgba(132,204,22,0.8)] overflow-visible">
        <defs>
            <linearGradient id="barrelGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#65a30d" />
                <stop offset="50%" stopColor="#a3e635" />
                <stop offset="100%" stopColor="#65a30d" />
            </linearGradient>
            <linearGradient id="gooGrad" x1="0" y1="0" x2="0" y2="1">
                 <stop offset="0%" stopColor="#bef264" />
                 <stop offset="100%" stopColor="#84cc16" />
            </linearGradient>
        </defs>
        
        {/* Barrel Body */}
        <rect x="25" y="20" width="50" height="70" rx="2" fill="url(#barrelGrad)" stroke="#3f6212" strokeWidth="2" />
        
        {/* Ribs */}
        <rect x="23" y="30" width="54" height="6" rx="2" fill="#365314" />
        <rect x="23" y="70" width="54" height="6" rx="2" fill="#365314" />
        
        {/* Hazard Symbol */}
        <g transform="translate(50, 55) scale(0.6)">
             <path d="M0,-20 L-18,12 L18,12 Z" fill="#1a2e05" />
             <circle cx="0" cy="-2" r="5" fill="#bef264" className="animate-pulse" />
        </g>
        
        {/* Leaking Goo */}
        <path d="M70,80 Q80,85 75,95 Q70,90 65,95 Q60,85 70,80" fill="#bef264" className="animate-pulse" />
        <circle cx="80" cy="92" r="3" fill="#bef264" opacity="0.8" />
    </svg>
);

const CyberDrone = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] overflow-visible">
    <g transform="scale(-1, 1) translate(-100, 0)">
       {/* Energy Rotor Discs (Representing high speed blur) - Clean, no spinning noise */}
       <ellipse cx="20" cy="25" rx="28" ry="5" fill="#e0f2fe" opacity="0.3" />
       <ellipse cx="20" cy="25" rx="28" ry="5" stroke="#38bdf8" strokeWidth="1" fill="none" opacity="0.8" />

       <ellipse cx="80" cy="25" rx="28" ry="5" fill="#e0f2fe" opacity="0.3" />
       <ellipse cx="80" cy="25" rx="28" ry="5" stroke="#38bdf8" strokeWidth="1" fill="none" opacity="0.8" />
       
       {/* Arms connecting rotors to body */}
       <path d="M20,25 L50,50 L80,25" stroke="#64748b" strokeWidth="4" fill="none" strokeLinecap="round"/>
       
       {/* Main Hull - Sleeker */}
       <path d="M35,40 L65,40 L60,65 L40,65 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
       
       {/* Eye Scanner */}
       <circle cx="45" cy="52" r="6" fill="#0ea5e9" className="animate-pulse" />
       <circle cx="45" cy="52" r="2" fill="#ffffff" />
    </g>
  </svg>
);

const PlasmaBolt = () => (
  <svg viewBox="0 0 50 50" className="w-full h-full filter drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]">
    <circle cx="25" cy="25" r="8" fill="#cffafe" />
    <circle cx="25" cy="25" r="12" fill="none" stroke="#22d3ee" strokeWidth="2" className="animate-ping" />
    {/* Trail */}
    <path d="M10,25 L25,25" stroke="#06b6d4" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

// --- MAIN COMPONENT ---

const DinoGame: React.FC<DinoGameProps> = ({ onExit }) => {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [score, setScore] = useState(0);
  
  // Game Objects
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  
  // Refs
  const obstaclesRef = useRef<Obstacle[]>([]);
  
  // Hero State
  const [isAttacking, setIsAttacking] = useState(false);
  const attackTimer = useRef<number | null>(null);

  // Loop Refs
  const gameLoopRef = useRef<number>(0);
  const spawnRef = useRef<number>(0);
  const bgOffsetRef = useRef(0); // For parallax
  const speedRef = useRef(0.15);

  const startGame = (level: Difficulty) => {
    setDifficulty(level);
    setScore(0);
    setObstacles([]);
    obstaclesRef.current = [];
    setProjectiles([]);
    setParticles([]);
    setIsAttacking(false);
    
    // Set initial speed based on difficulty
    speedRef.current = LEVEL_CONFIG[level].baseSpeed;
    
    setGameState('playing');
  };

  const spawnObstacle = () => {
    const typeRand = Math.random();
    // 40% Mine, 40% Drone, 20% Scrap
    const type = typeRand < 0.4 ? 'mine' : (typeRand < 0.8 ? 'drone' : 'scrap');
    const word = GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)];

    const newObs: Obstacle = {
      id: Date.now(),
      type: type as any, 
      word,
      x: 110, // Start offscreen right
      y: type === 'drone' ? 25 : 78, // Drones higher
      typedIndex: 0,
      isDead: false,
      rotation: 0
    };
    
    setObstacles(prev => {
        const next = [...prev, newObs];
        obstaclesRef.current = next;
        return next;
    });
  };

  const createExplosion = (x: number, y: number, color: string) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + Math.random() * 1.5;
        newParticles.push({
            id: Date.now() + i + Math.random(),
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            life: 1.0
        });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  // Game Loop
  useEffect(() => {
    if (gameState !== 'playing') return;

    const config = LEVEL_CONFIG[difficulty];
    spawnRef.current = window.setInterval(spawnObstacle, config.spawnRate);

    const loop = () => {
      // 1. Update Background Parallax
      bgOffsetRef.current += speedRef.current;

      // 2. Update Obstacles
      setObstacles(prev => {
        const nextObs: Obstacle[] = [];
        let gameOver = false;

        for (const obs of prev) {
            const newX = obs.x - speedRef.current;
            let newY = obs.y;

            // DRONE HOVER/DIVE LOGIC
            if (obs.type === 'drone' && !obs.isDead) {
                 // Slight hover sine wave
                 newY += Math.sin(Date.now() / 200) * 0.2;
                 
                 // Dive if close
                 if (newX > 15 && newX < 40) {
                     const dy = HERO_HEAD_Y - obs.y;
                     newY += dy * (speedRef.current * 0.15); 
                 }
            }

            // COLLISION
            const dx = HERO_HEAD_X - newX;
            const dy = HERO_HEAD_Y - obs.y;
            const distToHead = Math.sqrt(dx*dx + dy*dy);

            if (!obs.isDead) {
                if (obs.type === 'drone') {
                    if (distToHead < 6) gameOver = true;
                } else {
                    // Ground collision (Mine/Scrap)
                    if (newX < 18 && newX > 10) gameOver = true;
                }
            }

            if (newX > -10) {
                nextObs.push({ ...obs, x: newX, y: newY });
            }
        }

        if (gameOver) setGameState('gameover');
        obstaclesRef.current = nextObs;
        return nextObs;
      });

      // 3. Update Projectiles (Plasma Bolts)
      setProjectiles(prevProjs => {
          const nextProjs: Projectile[] = [];
          const hitObstacleIds: number[] = [];
          
          for (const p of prevProjs) {
             const target = obstaclesRef.current.find(o => o.id === p.targetId);
             
             if (target) {
                 const dx = target.x - p.x;
                 const dy = target.y - p.y;
                 const dist = Math.sqrt(dx*dx + dy*dy);
                 
                 // COLLISION
                 if (dist < 3) { 
                     // Explosion color based on enemy type
                     const expColor = target.type === 'drone' ? '#38bdf8' : (target.type === 'mine' ? '#ef4444' : '#bef264');
                     createExplosion(target.x, target.y, expColor);
                     setScore(s => s + 10);
                     hitObstacleIds.push(target.id);
                     continue; 
                 }
                 
                 // Homing speed
                 const speed = 2.0; 
                 const vx = (dx / dist) * speed;
                 const vy = (dy / dist) * speed;
                 const angle = Math.atan2(dy, dx) * (180 / Math.PI);

                 nextProjs.push({ ...p, x: p.x + vx, y: p.y + vy, angle });
             } else {
                 nextProjs.push({ ...p, x: p.x + 2.0 }); // Fly off
             }
          }

          if (hitObstacleIds.length > 0) {
              setObstacles(prev => {
                 const remaining = prev.filter(o => !hitObstacleIds.includes(o.id));
                 obstaclesRef.current = remaining;
                 return remaining;
              });
          }

          return nextProjs;
      });

      // 4. Update Particles
      setParticles(prev => prev.map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          life: p.life - 0.05
      })).filter(p => p.life > 0));

      // 5. Attack Animation Reset
      if (attackTimer.current && Date.now() > attackTimer.current) {
          setIsAttacking(false);
          attackTimer.current = null;
      }

      // 6. Difficulty Scaling (Removed as per request)
      // Speed remains constant at config.baseSpeed

      gameLoopRef.current = requestAnimationFrame(loop);
    };

    gameLoopRef.current = requestAnimationFrame(loop);

    return () => {
      clearInterval(spawnRef.current);
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameState, difficulty]);

  // Handle Typing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'playing') return;
      
      const char = e.key.toLowerCase();
      if (!/[a-z]/.test(char)) return;

      setObstacles(prev => {
        const targetIndex = prev.findIndex(o => !o.isDead && o.x < 95); 
        if (targetIndex === -1) return prev;

        const obs = prev[targetIndex];
        const expectedChar = obs.word[obs.typedIndex];

        if (char === expectedChar) {
          const newTypedIndex = obs.typedIndex + 1;
          
          if (newTypedIndex === obs.word.length) {
             // Word Complete -> Shoot
             setIsAttacking(true);
             attackTimer.current = Date.now() + 300;

             setProjectiles(p => [...p, {
                 id: Date.now(),
                 x: HERO_HEAD_X + 5, 
                 y: HERO_HEAD_Y - 5, // Arm position
                 targetId: obs.id,
                 angle: 0
             }]);

             const newObsList = [...prev];
             newObsList[targetIndex] = { ...obs, typedIndex: newTypedIndex, isDead: true };
             obstaclesRef.current = newObsList;
             return newObsList;
          }

          const newObsList = [...prev];
          newObsList[targetIndex] = { ...obs, typedIndex: newTypedIndex };
          return newObsList;
        }
        return prev;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);


  // --- STYLES & RENDER ---

  const customStyles = `
    @keyframes mechBob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2px); }
    }
    @keyframes mechWalk {
      0% { transform: rotate(15deg); }
      50% { transform: rotate(-15deg); }
      100% { transform: rotate(15deg); }
    }
    @keyframes mechWalkReverse {
      0% { transform: rotate(-15deg); }
      50% { transform: rotate(15deg); }
      100% { transform: rotate(-15deg); }
    }
    @keyframes neonPulse {
      0%, 100% { opacity: 0.5; }
      50% { opacity: 1; }
    }
  `;

  if (gameState === 'menu') {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white relative overflow-hidden font-mono">
        {/* Cyber Grid Background */}
        <div className="absolute inset-0" style={{
            backgroundImage: `linear-gradient(rgba(6,182,212,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.1) 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
            transform: 'perspective(500px) rotateX(60deg) translateY(-100px) scale(2)',
            opacity: 0.3
        }}></div>

        <div className="z-10 text-center mb-12">
            <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 mb-6 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">
                CHIẾN BINH MECH 🤖
            </h2>
            <p className="text-xl text-slate-300 font-bold tracking-widest uppercase">
                Gõ phím để kích hoạt vũ khí Plasma!
            </p>
        </div>

        {/* Difficulty Selection */}
        <div className="flex flex-wrap justify-center gap-4 z-10 max-w-4xl mx-auto">
          {(Object.keys(LEVEL_CONFIG) as Difficulty[]).map((lvl) => (
            <button
              key={lvl}
              onClick={() => startGame(lvl)}
              className={`
                group relative w-32 h-32 md:w-40 md:h-40 rounded-xl border-2 transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center justify-center gap-2 bg-slate-800/80 backdrop-blur-sm
                ${lvl === 'super_easy' ? 'border-teal-500 hover:shadow-[0_0_20px_#14b8a6]' : ''}
                ${lvl === 'easy' ? 'border-emerald-500 hover:shadow-[0_0_20px_#10b981]' : ''}
                ${lvl === 'normal' ? 'border-cyan-500 hover:shadow-[0_0_20px_#06b6d4]' : ''}
                ${lvl === 'hard' ? 'border-orange-500 hover:shadow-[0_0_20px_#f97316]' : ''}
                ${lvl === 'super_hard' ? 'border-rose-500 hover:shadow-[0_0_20px_#f43f5e]' : ''}
              `}
            >
              <div className={`text-3xl md:text-4xl group-hover:scale-110 transition-transform 
                ${lvl==='super_easy'?'text-teal-400':lvl==='easy'?'text-emerald-400':lvl==='normal'?'text-cyan-400':lvl==='hard'?'text-orange-400':'text-rose-400'}
              `}>
                {lvl === 'super_easy' ? '🐢' : lvl === 'easy' ? '🟢' : lvl === 'normal' ? '🔵' : lvl === 'hard' ? '🔥' : '💀'}
              </div>
              <span className="text-lg md:text-xl font-black uppercase tracking-wider text-white">{LEVEL_CONFIG[lvl].label}</span>
            </button>
          ))}
        </div>

        <button onClick={onExit} className="mt-12 text-slate-500 hover:text-cyan-400 font-bold z-10 underline uppercase tracking-widest">Quay lại Menu</button>
      </div>
    );
  }

  if (gameState === 'gameover') {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black/90 text-white z-50 animate-in fade-in font-mono">
        <h2 className="text-7xl font-black text-red-500 mb-6 tracking-widest glitch-effect">SYSTEM FAILURE</h2>
        <div className="bg-slate-800/50 p-10 rounded-xl border border-red-500/30 text-center mb-10 backdrop-blur-md">
             <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-sm mb-2">SCORE DATA</p>
             <p className="text-8xl font-black text-cyan-400 drop-shadow-[0_0_10px_cyan]">{score}</p>
        </div>
        <div className="flex gap-6">
            <button onClick={() => setGameState('menu')} className="bg-slate-700 hover:bg-slate-600 px-8 py-4 rounded font-bold uppercase tracking-wider">Menu</button>
            <button onClick={() => startGame(difficulty)} className="bg-cyan-600 hover:bg-cyan-500 text-black px-8 py-4 rounded font-bold uppercase tracking-wider shadow-[0_0_20px_cyan]">Reboot System</button>
        </div>
      </div>
    );
  }

  const gridColor = LEVEL_CONFIG[difficulty].gridColor;

  return (
    <div className="relative w-full h-full overflow-hidden select-none font-sans bg-slate-900">
       <style>{customStyles}</style>

       {/* --- CYBERPUNK BACKGROUND --- */}
       
       {/* Sky Gradient */}
       <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-950"></div>
       
       {/* Distant City Skyline (Slow Parallax) */}
       <div 
         className="absolute bottom-[20%] w-[200%] h-full opacity-60 z-0"
         style={{ 
             backgroundImage: 'linear-gradient(to top, #0f172a 0%, transparent 40%), repeating-linear-gradient(90deg, #1e293b 0px, #1e293b 40px, transparent 40px, transparent 100px)',
             transform: `translateX(-${bgOffsetRef.current * 10}px)` 
         }}
       ></div>
       
       {/* Neon Grid Floor (Fast Parallax) */}
       <div className="absolute bottom-0 w-full h-[25%] bg-[#0f172a] border-t-2 border-cyan-500/50 z-10 overflow-hidden perspective-grid">
           <div 
            className="w-[200%] h-full opacity-40"
            style={{
                backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
                backgroundSize: '60px 40px',
                backgroundPosition: `-${bgOffsetRef.current * 80}px 0`,
                transform: 'perspective(500px) rotateX(45deg) scale(1.5)'
            }}
           ></div>
       </div>

       {/* --- GAME WORLD --- */}

       {/* HUD */}
       <div className="absolute top-4 left-4 right-4 flex justify-between z-30 font-mono">
          <div className={`px-4 py-2 rounded-lg font-bold text-black uppercase shadow-[0_0_10px_currentColor] ${LEVEL_CONFIG[difficulty].color}`}>
              MODE: {LEVEL_CONFIG[difficulty].label}
          </div>
          <div className="text-cyan-400 font-bold text-3xl drop-shadow-[0_0_10px_cyan]">
             SCORE: <span className="text-white">{score}</span>
          </div>
          <button onClick={() => setGameState('gameover')} className="border border-red-500/50 text-red-400 hover:bg-red-500/20 px-4 py-2 rounded font-bold uppercase text-xs tracking-widest">Abort</button>
       </div>

       {/* MECH HERO */}
       <div className="absolute bottom-[20%] left-[10%] w-32 h-32 z-20">
          <MechHero isAttacking={isAttacking} />
       </div>

       {/* PROJECTILES (PLASMA) */}
       {projectiles.map(p => (
        <div 
            key={p.id}
            className="absolute w-12 h-12 z-25 transition-transform linear"
            style={{ 
                left: `${p.x}%`, 
                top: `${p.y}%`, 
                transform: `translate(-50%, -50%) rotate(${p.angle}deg)`
            }}
        >
            <PlasmaBolt />
        </div>
       ))}

       {/* OBSTACLES (ENEMIES) */}
       {obstacles.map(obs => (
         <div 
           key={obs.id}
           className="absolute z-20 flex flex-col items-center justify-end transition-transform linear"
           style={{ 
             left: `${obs.x}%`, 
             top: `${obs.y}%`,
             width: '80px',
             height: '80px',
             transform: `translate(-50%, -50%)`
           }}
         >
            {/* Word Bar */}
            <div 
                className={`
                    absolute -top-14 px-4 py-2 rounded-xl border-2 whitespace-nowrap shadow-lg font-mono font-bold text-xl md:text-2xl
                    ${obs.typedIndex > 0 ? 'bg-cyan-900 border-cyan-400 text-cyan-100 scale-110' : 'bg-slate-900 border-slate-600 text-slate-300'}
                    ${obs.isDead ? 'opacity-50' : ''}
                    transition-all
                `}
            >
                <span className="text-cyan-400">{obs.word.slice(0, obs.typedIndex)}</span>
                <span className="">{obs.word.slice(obs.typedIndex)}</span>
            </div>

            {/* Graphic */}
            <div className={`w-full h-full ${obs.isDead ? 'brightness-200 contrast-50' : ''}`}>
                {obs.type === 'drone' ? <CyberDrone /> : (obs.type === 'mine' ? <SpikeMine /> : <ToxicBarrel />)}
            </div>
         </div>
       ))}

       {/* PARTICLES (Explosions) */}
       {particles.map(p => (
           <div 
             key={p.id}
             className="absolute w-3 h-3 rounded-full"
             style={{
                 backgroundColor: p.color,
                 boxShadow: `0 0 10px ${p.color}`,
                 left: `${p.x}%`,
                 top: `${p.y}%`,
                 opacity: p.life,
                 transform: `scale(${p.life}) translate(-50%, -50%)`
             }}
           ></div>
       ))}

    </div>
  );
};

export default DinoGame;
