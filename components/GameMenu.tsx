
import React from 'react';

interface GameMenuProps {
  onSelectGame: (game: 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie') => void;
  onBack: () => void;
}

const BubbleIconSVG = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-md">
     <circle cx="35" cy="60" r="25" fill="#22d3ee" fillOpacity="0.6" />
     <circle cx="75" cy="40" r="20" fill="#f472b6" fillOpacity="0.6" />
     <circle cx="50" cy="20" r="12" fill="#a78bfa" fillOpacity="0.6" />
     {/* Highlights */}
     <path d="M28,53 A 12 12 0 0 1 42,53" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
     <path d="M70,35 A 8 8 0 0 1 80,35" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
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
            <h3 className="text-xl font-bold text-cyan-300 group-hover:text-amber-300 mb-1">Chiến Cơ Không Gian 3D</h3>
            <p className="text-slate-300 text-xs">Khóa mục tiêu 3D, bắn hạ kẻ địch từ mọi hướng, đấu Boss &amp; Overdrive.</p>
          </div>
          <span className="w-full py-2 bg-cyan-500 group-hover:bg-amber-400 text-slate-950 rounded-xl text-sm font-bold transition-colors">Khởi Hành 3D ➡</span>
        </button>

        {/* Game 2: Space Shooter */}
        <button 
          onClick={() => onSelectGame('shooter')}
          className="group relative bg-slate-900 hover:bg-slate-800 border-4 border-slate-700 hover:border-purple-400 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between"
        >
          <div className="mt-2 text-6xl group-hover:scale-110 transition-transform">🚀</div>
          <div>
             <h3 className="text-xl font-bold text-white group-hover:text-purple-400 mb-1">Bảo Vệ Trái Đất</h3>
             <p className="text-slate-400 text-xs">Bắn phá các phi thuyền từ ngữ xâm lăng.</p>
          </div>
          <span className="w-full py-2 bg-purple-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-purple-500/50">Chiến Đấu ➡</span>
        </button>

        {/* Game 3: Bubble Words */}
        <button 
          onClick={() => onSelectGame('bubble')}
          className="group relative bg-gradient-to-b from-cyan-50 to-pink-50 hover:from-cyan-100 hover:to-pink-100 border-4 border-white hover:border-pink-300 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between"
        >
          <div className="mt-2 group-hover:scale-110 transition-transform drop-shadow-md">
            <BubbleIconSVG />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 group-hover:text-pink-500 mb-1">Bong Bóng</h3>
            <p className="text-slate-500 text-xs">Gõ từ để làm vỡ bóng trước khi bay mất!</p>
          </div>
          <span className="w-full py-2 bg-pink-400 text-white rounded-xl text-sm font-bold shadow-lg shadow-pink-400/30">Bắt Đầu ➡</span>
        </button>

        {/* Game 4: Robot Mech (Formerly Dragon) */}
        <button 
          onClick={() => onSelectGame('dino')}
          className="group relative bg-slate-800 hover:bg-slate-700 border-4 border-slate-600 hover:border-cyan-400 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between"
        >
          <div className="mt-2 text-6xl group-hover:scale-110 transition-transform filter drop-shadow-[0_0_10px_cyan]">🤖</div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 mb-1">Chiến Binh Mech</h3>
            <p className="text-slate-400 text-xs">Bắn tia Plasma tiêu diệt Drone và bẫy điện tử.</p>
          </div>
          <span className="w-full py-2 bg-cyan-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-cyan-500/50">Kích Hoạt ➡</span>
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

         {/* Game 6: Zombie Defense */}
         <button 
          onClick={() => onSelectGame('zombie')}
          className="group relative bg-slate-900 hover:bg-slate-800 border-4 border-green-800 hover:border-green-500 rounded-3xl p-5 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-64 justify-between"
        >
          <div className="mt-2 text-6xl group-hover:scale-110 transition-transform filter drop-shadow-[0_0_10px_rgba(34,197,94,0.8)]">🧟</div>
          <div>
            <h3 className="text-xl font-bold text-green-500 group-hover:text-green-400 mb-1">Pháo Thủ Diệt Zombie</h3>
            <p className="text-slate-400 text-xs">Gõ đạn đặc biệt để chặn đứng làn sóng xác sống!</p>
          </div>
          <span className="w-full py-2 bg-green-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-green-500/50">Tử Thủ ➡</span>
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
