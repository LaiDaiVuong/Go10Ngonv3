import React from 'react';
import crossbowCover from '../src/assets/images/mouse_crossbow_ingame_1798703157125.jpg';
import knightCover from '../src/assets/images/mouse_knight_ingame_1798703158825.jpg';
import oceanDiverCover from '../src/assets/images/mouse_ocean_diver_ingame_1798703160794.jpg';
import dualBladeCover from '../src/assets/images/mouse_dual_blade_ingame_1798703159471.jpg';
import fishFrenzyCover from '../src/assets/images/mouse_fish_frenzy_single_1798703185164.jpg';

export type MouseGameType =
  | 'crossbow_master'
  | 'phoenix_drag_drop'
  | 'ocean_diver'
  | 'dual_blade'
  | 'fish_frenzy';

interface MouseGameMenuProps {
  onSelectGame: (game: MouseGameType) => void;
  onBack: () => void;
}

interface GameCardItem {
  id: MouseGameType;
  title: string;
  cover: string;
  fallbackBg: string;
  borderClass: string;
  btnClass: string;
}

const GAME_CARDS: GameCardItem[] = [
  {
    id: 'crossbow_master',
    title: 'Nỏ Xạ Thủ',
    cover: crossbowCover,
    fallbackBg: 'bg-gradient-to-b from-sky-500 to-emerald-800',
    borderClass: 'border-white/15 hover:border-amber-300/80 hover:shadow-amber-500/20',
    btnClass: 'bg-amber-400 group-hover:bg-amber-300 text-slate-950',
  },
  {
    id: 'phoenix_drag_drop',
    title: 'Hành Trình Hiệp Sĩ',
    cover: knightCover,
    fallbackBg: 'bg-gradient-to-b from-sky-400 to-blue-900',
    borderClass: 'border-white/15 hover:border-sky-300/80 hover:shadow-sky-500/20',
    btnClass: 'bg-sky-400 group-hover:bg-sky-300 text-slate-950',
  },
  {
    id: 'ocean_diver',
    title: 'Thợ Lặn Đại Dương',
    cover: oceanDiverCover,
    fallbackBg: 'bg-gradient-to-b from-cyan-800 to-slate-950',
    borderClass: 'border-white/15 hover:border-cyan-300/80 hover:shadow-cyan-500/20',
    btnClass: 'bg-cyan-400 group-hover:bg-cyan-300 text-slate-950',
  },
  {
    id: 'dual_blade',
    title: 'Song Kiếm Hộ Thành',
    cover: dualBladeCover,
    fallbackBg: 'bg-gradient-to-b from-indigo-800 to-slate-950',
    borderClass: 'border-white/15 hover:border-rose-300/80 hover:shadow-rose-500/20',
    btnClass: 'bg-rose-400 group-hover:bg-rose-300 text-slate-950',
  },
  {
    id: 'fish_frenzy',
    title: 'Cá Lớn Nuốt Cá Bé',
    cover: fishFrenzyCover,
    fallbackBg: 'bg-gradient-to-b from-teal-500 to-cyan-950',
    borderClass: 'border-white/15 hover:border-teal-300/80 hover:shadow-teal-500/20',
    btnClass: 'bg-teal-400 group-hover:bg-teal-300 text-slate-950',
  },
];

const MouseGameMenu: React.FC<MouseGameMenuProps> = ({ onSelectGame, onBack }) => {
  return (
    <div className="relative flex flex-col items-center h-full w-full bg-gradient-to-br from-[#081a28] via-[#0e2638] to-[#0c182c] px-4 py-6 overflow-y-auto">
      {/* Subtle Ambient Atmospheric Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(45,212,191,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(251,191,36,0.09),transparent_55%)]"
      />

      <div className="relative z-10 my-auto w-full flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-6 shrink-0 tracking-tight drop-shadow-sm">
          Trò Chơi Luyện Chuột
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 max-w-[1440px] w-full px-2">
          {GAME_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectGame(card.id)}
              className={`group relative flex flex-col justify-end w-full h-[360px] sm:h-[390px] xl:h-[420px] rounded-3xl overflow-hidden border-2 shadow-[0_16px_38px_rgba(2,10,20,0.6)] transition-all duration-300 hover:-translate-y-2 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${card.fallbackBg} ${card.borderClass}`}
            >
              {/* Full-Bleed In-Game Cover Artwork */}
              <img
                src={card.cover}
                alt={card.title}
                loading="eager"
                referrerPolicy="no-referrer"
                className="absolute inset-0 z-0 block w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
              />

              {/* Bottom-Only Gradient Scrim (leaves upper artwork unobstructed) */}
              <div className="absolute inset-x-0 bottom-0 h-2/5 z-10 pointer-events-none bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />

              {/* Minimal Bottom Title & Play Action */}
              <div className="relative z-20 w-full flex flex-col items-center text-center p-4 gap-2.5">
                <h3 className="text-xl font-extrabold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {card.title}
                </h3>

                <span
                  className={`w-full py-2.5 rounded-xl text-sm font-extrabold shadow-lg transition-colors whitespace-nowrap ${card.btnClass}`}
                >
                  Chơi
                </span>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-7 text-slate-200 hover:text-white font-bold flex items-center px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition-colors shrink-0 cursor-pointer text-sm whitespace-nowrap"
        >
          ← Quay lại
        </button>
      </div>
    </div>
  );
};

export default MouseGameMenu;
