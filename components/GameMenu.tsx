
import React from 'react';

interface GameMenuProps {
  onSelectGame: (game: 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie') => void;
  onBack: () => void;
}

const BubbleIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[0_4px_12px_rgba(14,165,233,0.45)]">
    <defs>
      <radialGradient id="bubMainGrad" cx="32%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
        <stop offset="38%" stopColor="#7dd3fc" stopOpacity="0.45" />
        <stop offset="78%" stopColor="#0284c7" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#f472b6" stopOpacity="0.85" />
      </radialGradient>
      <radialGradient id="bubGoldGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="45%" stopColor="#fde047" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.88" />
      </radialGradient>
      <radialGradient id="bubSmallGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
        <stop offset="50%" stopColor="#a7f3d0" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.82" />
      </radialGradient>
    </defs>
    {/* Large iridescent main bubble */}
    <circle cx="40" cy="60" r="27" fill="url(#bubMainGrad)" stroke="#bae6fd" strokeWidth="2.2" />
    <ellipse cx="30" cy="48" rx="9" ry="4" transform="rotate(-35 30 48)" fill="#ffffff" opacity="0.88" />
    <circle cx="24" cy="56" r="2.2" fill="#ffffff" opacity="0.9" />
    <path d="M29,76 A18,18 0 0 0 56,70" stroke="#e0f2fe" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7" />
    {/* Golden bonus bubble */}
    <circle cx="75" cy="38" r="17" fill="url(#bubGoldGrad)" stroke="#fef08a" strokeWidth="2" />
    <ellipse cx="69" cy="31" rx="5.5" ry="2.5" transform="rotate(-35 69 31)" fill="#ffffff" opacity="0.9" />
    {/* Small rising mint-aqua bubble */}
    <circle cx="48" cy="22" r="10.5" fill="url(#bubSmallGrad)" stroke="#a7f3d0" strokeWidth="1.6" />
    <circle cx="44" cy="18" r="2.4" fill="#ffffff" opacity="0.88" />
  </svg>
);

const StarfighterIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[0_0_12px_rgba(34,211,238,0.65)]">
    <polygon points="50,10 62,48 92,70 86,80 58,68 54,84 46,84 42,68 14,80 8,70 38,48" fill="#e2e8f0" />
    <polygon points="50,10 56,48 44,48" fill="#ffffff" />
    <polygon points="38,48 14,80 28,74 42,58" fill="#334155" />
    <polygon points="62,48 86,80 72,74 58,58" fill="#334155" />
    <ellipse cx="50" cy="44" rx="5.5" ry="11" fill="#06b6d4" />
    <line x1="16" y1="62" x2="16" y2="75" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
    <line x1="84" y1="62" x2="84" y2="75" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
    <polygon points="44,84 50,96 56,84" fill="#f59e0b" />
  </svg>
);

const EarthDefenseIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]">
    <defs>
      <radialGradient id="earthOrbGrad" cx="50%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="55%" stopColor="#1d4ed8" />
        <stop offset="100%" stopColor="#0c1e4a" />
      </radialGradient>
      <clipPath id="earthOrbClip">
        <circle cx="50" cy="86" r="34" />
      </clipPath>
    </defs>
    {/* Subtle stars */}
    <circle cx="18" cy="20" r="1.4" fill="#e0f2fe" opacity="0.85" />
    <circle cx="82" cy="18" r="1.2" fill="#bae6fd" opacity="0.75" />
    <circle cx="76" cy="36" r="1.1" fill="#fef3c7" opacity="0.8" />
    {/* Atmospheric Shield Dome Arc */}
    <path
      d="M 10 74 A 46 46 0 0 1 90 74"
      fill="none"
      stroke="#38bdf8"
      strokeWidth="3.2"
      strokeLinecap="round"
      opacity="0.9"
    />
    <path
      d="M 16 74 A 40 40 0 0 1 84 74"
      fill="none"
      stroke="#bae6fd"
      strokeWidth="1.2"
      strokeDasharray="4 4"
      opacity="0.65"
    />
    {/* Curved Earth Horizon */}
    <circle cx="50" cy="86" r="34" fill="url(#earthOrbGrad)" />
    <g clipPath="url(#earthOrbClip)">
      <path d="M22,68 Q34,60 44,68 T62,74 L56,88 L20,86 Z" fill="#10b981" opacity="0.78" />
      <path d="M58,64 Q72,62 80,72 L76,84 L58,78 Z" fill="#059669" opacity="0.72" />
      <path d="M26,59 Q50,53 74,59" stroke="#e0f2fe" strokeWidth="2.5" fill="none" opacity="0.6" strokeLinecap="round" />
    </g>
    <path
      d="M 18 76 A 34 34 0 0 1 82 76"
      fill="none"
      stroke="#7dd3fc"
      strokeWidth="2"
      opacity="0.9"
    />
    {/* Orbital Defense Interceptor */}
    <polygon points="50,15 58,36 72,46 68,51 55,44 50,49 45,44 32,51 28,46 42,36" fill="#e2e8f0" />
    <polygon points="50,15 54,36 46,36" fill="#ffffff" />
    <ellipse cx="50" cy="34" rx="3.2" ry="6" fill="#0ea5e9" />
    <line x1="36" y1="36" x2="36" y2="45" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="64" y1="36" x2="64" y2="45" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
    <polygon points="46,48 50,56 54,48" fill="#fbbf24" />
  </svg>
);

const MechIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[0_0_12px_rgba(34,211,238,0.55)]">
    <defs>
      <linearGradient id="mechIconMetal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="50%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="mechIconVisor" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#0284c7" />
        <stop offset="50%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#0ea5e9" />
      </linearGradient>
    </defs>
    {/* Comms Antenna */}
    <line x1="26" y1="24" x2="20" y2="10" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
    <circle cx="20" cy="10" r="3" fill="#38bdf8" />
    {/* Armored Shoulders & Dorsal Thruster */}
    <polygon points="10,74 22,52 38,56 34,82 14,82" fill="#475569" stroke="#94a3b8" strokeWidth="1.8" />
    <polygon points="90,74 78,52 62,56 66,82 86,82" fill="#475569" stroke="#94a3b8" strokeWidth="1.8" />
    {/* Shoulder Railgun Tip */}
    <rect x="74" y="42" width="18" height="8" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
    <rect x="82" y="44.5" width="12" height="3" fill="#38bdf8" />
    {/* Chest Core Chassis */}
    <polygon points="30,54 70,54 66,86 34,86" fill="url(#mechIconMetal)" stroke="#64748b" strokeWidth="2" />
    <rect x="42" y="64" width="16" height="6" rx="2" fill="#0ea5e9" />
    <rect x="45" y="65.5" width="10" height="3" rx="1" fill="#e0f2fe" />
    {/* Armored Helmet */}
    <polygon points="28,48 33,22 67,22 72,48 60,55 40,55" fill="url(#mechIconMetal)" stroke="#64748b" strokeWidth="2" />
    {/* Scanning Cyan Optic Visor */}
    <polygon points="34,33 66,33 63,44 37,44" fill="url(#mechIconVisor)" />
    <rect x="42" y="36" width="16" height="3.5" rx="1.5" fill="#ffffff" opacity="0.85" />
  </svg>
);

const ZombieTurretIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[0_0_12px_rgba(16,185,129,0.55)]">
    {/* Tactical Radar Crosshair Ring */}
    <circle cx="48" cy="50" r="38" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="8 6" opacity="0.55" />
    <circle cx="48" cy="50" r="28" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
    {/* Ammo Belt */}
    <path d="M36,70 Q50,82 62,58" fill="none" stroke="#eab308" strokeWidth="4.5" strokeDasharray="3.5 2.5" />
    {/* Armored Turret Base */}
    <rect x="28" y="34" width="28" height="32" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
    {/* Triple Heavy Rotary Barrels */}
    <rect x="52" y="40" width="32" height="5" rx="1.5" fill="#94a3b8" />
    <rect x="52" y="47.5" width="34" height="5" rx="1.5" fill="#e2e8f0" />
    <rect x="52" y="55" width="32" height="5" rx="1.5" fill="#94a3b8" />
    <rect x="70" y="39" width="5" height="22" rx="1" fill="#334155" />
    {/* Muzzle Flare */}
    <polygon points="85,50 96,42 91,50 96,58" fill="#f97316" />
    <circle cx="88" cy="50" r="4" fill="#fef08a" />
    {/* Gunner Helmet & Visor */}
    <circle cx="42" cy="50" r="11" fill="#475569" stroke="#94a3b8" strokeWidth="1.8" />
    <path d="M44,42 A9,9 0 0 1 44,58" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const GameMenu: React.FC<GameMenuProps> = ({ onSelectGame, onBack }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-slate-50 p-6 overflow-y-auto">
      <div className="text-center mb-8 shrink-0">
        <h2 className="text-4xl font-extrabold text-slate-800 mb-4">Chọn Trò Chơi Luyện Gõ</h2>
        <p className="text-slate-500 text-lg">Vừa chơi vừa học, nâng cao tốc độ!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 max-w-[90rem] w-full px-4">
        {/* Game 1: HyperWarp 3D Starfighter (Replaces Word Rain) */}
        <button 
          onClick={() => onSelectGame('rain')}
          className="group relative bg-[#0b1120] hover:bg-[#111c33] border-4 border-cyan-500/70 hover:border-amber-400 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between overflow-hidden"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform">
            <StarfighterIconSVG />
          </div>
          <div>
            <h3 className="text-xl font-bold text-cyan-300 group-hover:text-amber-300 mb-1">Chiến Cơ Không Gian</h3>
            <p className="text-slate-300 text-xs">Bắn hạ thiên thạch, đấu Boss &amp; kích hoạt chiêu cuối.</p>
          </div>
          <span className="w-full py-2 bg-cyan-500 group-hover:bg-amber-400 text-slate-950 rounded-xl text-sm font-bold transition-colors">Khởi Hành ➡</span>
        </button>

        {/* Game 2: Orbital Earth Defense */}
        <button 
          onClick={() => onSelectGame('shooter')}
          className="group relative bg-[#071124] hover:bg-[#0d1c38] border-4 border-sky-500/60 hover:border-sky-300 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between overflow-hidden"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform">
            <EarthDefenseIconSVG />
          </div>
          <div>
             <h3 className="text-xl font-bold text-sky-300 group-hover:text-white mb-1">Bảo Vệ Trái Đất</h3>
             <p className="text-slate-300 text-xs">Phòng thủ quỹ đạo 2.5D, giữ vững Khiên Khí Quyển &amp; hạ Boss.</p>
          </div>
          <span className="w-full py-2 bg-sky-500 group-hover:bg-sky-400 text-slate-950 rounded-xl text-sm font-bold shadow-lg shadow-sky-500/30 transition-colors">Chiến Đấu ➡</span>
        </button>

        {/* Game 3: Sunlit Lagoon Bubble Words */}
        <button 
          onClick={() => onSelectGame('bubble')}
          className="group relative bg-gradient-to-b from-[#0369a1] to-[#082f49] hover:from-[#0284c7] hover:to-[#0c4a6e] border-4 border-cyan-300/60 hover:border-amber-300 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between overflow-hidden"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform">
            <BubbleIconSVG />
          </div>
          <div>
            <h3 className="text-xl font-bold text-cyan-200 group-hover:text-white mb-1">Bong Bóng</h3>
            <p className="text-sky-100/80 text-xs">Làm vỡ bong bóng ánh sắc &amp; săn bong bóng Vàng ×2 điểm!</p>
          </div>
          <span className="w-full py-2 bg-cyan-400 group-hover:bg-amber-300 text-slate-950 rounded-xl text-sm font-bold shadow-lg shadow-cyan-500/30 transition-colors">Bắt Đầu ➡</span>
        </button>

        {/* Game 4: Assault Mech Highway Patrol */}
        <button 
          onClick={() => onSelectGame('dino')}
          className="group relative bg-[#08101f] hover:bg-[#0f1c33] border-4 border-cyan-500/60 hover:border-cyan-300 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between overflow-hidden"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform">
            <MechIconSVG />
          </div>
          <div>
            <h3 className="text-xl font-bold text-cyan-300 group-hover:text-white mb-1">Chiến Binh Mech</h3>
            <p className="text-slate-300 text-xs">Tuần tra đại lộ 2.5D, bắn pháo Plasma hạ Drone &amp; Robot Nhện.</p>
          </div>
          <span className="w-full py-2 bg-cyan-500 group-hover:bg-cyan-400 text-slate-950 rounded-xl text-sm font-bold shadow-lg shadow-cyan-500/30 transition-colors">Kích Hoạt ➡</span>
        </button>

         {/* Game 5: Space Expedition */}
         <button 
          onClick={() => onSelectGame('expedition')}
          className="group relative bg-indigo-950 hover:bg-indigo-900 border-4 border-indigo-800 hover:border-cyan-400 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between"
        >
          <div className="mt-2 text-6xl group-hover:scale-110 transition-transform filter drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">🛸</div>
          <div>
            <h3 className="text-xl font-bold text-cyan-400 group-hover:text-cyan-300 mb-1">Thám Hiểm</h3>
            <p className="text-indigo-300 text-xs">Bắn tự động, gõ để nhặt đồ & phóng tên lửa!</p>
          </div>
          <span className="w-full py-2 bg-cyan-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-cyan-500/50">Khám Phá ➡</span>
        </button>

         {/* Game 6: Tactical Night-Outpost Zombie Defense */}
         <button 
          onClick={() => onSelectGame('zombie')}
          className="group relative bg-[#0a1218] hover:bg-[#111e27] border-4 border-emerald-500/60 hover:border-emerald-300 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between overflow-hidden"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform">
            <ZombieTurretIconSVG />
          </div>
          <div>
            <h3 className="text-xl font-bold text-emerald-400 group-hover:text-white mb-1">Pháo Thủ Diệt Zombie</h3>
            <p className="text-slate-300 text-xs">Tiền đồn 2.5D, nạp 5 loại đạn đặc biệt chặn làn sóng xác sống!</p>
          </div>
          <span className="w-full py-2 bg-emerald-500 group-hover:bg-emerald-400 text-slate-950 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/30 transition-colors">Tử Thủ ➡</span>
        </button>
      </div>

      <button 
        onClick={onBack}
        className="mt-12 text-slate-400 hover:text-slate-600 font-bold flex items-center px-6 py-3 rounded-full hover:bg-slate-100 transition-colors shrink-0"
      >
        ⬅ Quay lại Menu chính
      </button>
    </div>
  );
};

export default GameMenu;
