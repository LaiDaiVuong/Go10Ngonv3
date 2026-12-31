import React from 'react';
import starfighterCover from '../src/assets/images/typing_starfighter_ingame_1798703714487.jpg';
import earthDefenseCover from '../src/assets/images/typing_earth_defense_ingame_1798703713671.jpg';
import bubbleLagoonCover from '../src/assets/images/typing_bubble_lagoon_ingame_1798703714795.jpg';
import mechPatrolCover from '../src/assets/images/typing_mech_patrol_ingame_1798703717408.jpg';
import spaceExpeditionCover from '../src/assets/images/typing_space_expedition_ingame_1798703717731.jpg';
import zombieDefenseCover from '../src/assets/images/typing_zombie_defense_ingame_1798703720152.jpg';

type TypingGameId = 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie';

interface GameMenuProps {
  onSelectGame: (game: TypingGameId) => void;
  onBack: () => void;
}

interface TypingGameCard {
  id: TypingGameId;
  title: string;
  cover: string;
  fallbackBg: string;
  borderClass: string;
  btnClass: string;
}

const TYPING_GAME_CARDS: TypingGameCard[] = [
  {
    id: 'rain',
    title: 'Chiến Cơ Không Gian',
    cover: starfighterCover,
    fallbackBg: 'bg-gradient-to-b from-slate-900 to-cyan-950',
    borderClass: 'border-white/15 hover:border-cyan-300/80 hover:shadow-cyan-500/20',
    btnClass: 'bg-cyan-400 group-hover:bg-amber-300 text-slate-950',
  },
  {
    id: 'shooter',
    title: 'Bảo Vệ Trái Đất',
    cover: earthDefenseCover,
    fallbackBg: 'bg-gradient-to-b from-slate-900 to-sky-950',
    borderClass: 'border-white/15 hover:border-sky-300/80 hover:shadow-sky-500/20',
    btnClass: 'bg-sky-400 group-hover:bg-sky-300 text-slate-950',
  },
  {
    id: 'bubble',
    title: 'Bong Bóng',
    cover: bubbleLagoonCover,
    fallbackBg: 'bg-gradient-to-b from-sky-500 to-cyan-900',
    borderClass: 'border-white/15 hover:border-teal-300/80 hover:shadow-teal-500/20',
    btnClass: 'bg-teal-300 group-hover:bg-amber-300 text-slate-950',
  },
  {
    id: 'dino',
    title: 'Chiến Binh Mech',
    cover: mechPatrolCover,
    fallbackBg: 'bg-gradient-to-b from-slate-800 to-blue-950',
    borderClass: 'border-white/15 hover:border-blue-300/80 hover:shadow-blue-500/20',
    btnClass: 'bg-blue-400 group-hover:bg-cyan-300 text-slate-950',
  },
  {
    id: 'expedition',
    title: 'Thám Hiểm',
    cover: spaceExpeditionCover,
    fallbackBg: 'bg-gradient-to-b from-indigo-900 to-slate-950',
    borderClass: 'border-white/15 hover:border-violet-300/80 hover:shadow-violet-500/20',
    btnClass: 'bg-violet-300 group-hover:bg-cyan-300 text-slate-950',
  },
  {
    id: 'zombie',
    title: 'Pháo Thủ Diệt Zombie',
    cover: zombieDefenseCover,
    fallbackBg: 'bg-gradient-to-b from-emerald-950 to-slate-950',
    borderClass: 'border-white/15 hover:border-emerald-300/80 hover:shadow-emerald-500/20',
    btnClass: 'bg-emerald-400 group-hover:bg-emerald-300 text-slate-950',
  },
];

const GameMenu: React.FC<GameMenuProps> = ({ onSelectGame, onBack }) => {
  return (
    <div className="relative flex flex-col items-center h-full w-full bg-gradient-to-br from-[#0b1326] via-[#111e38] to-[#0d172a] px-4 py-6 overflow-y-auto">
      {/* Subtle Ambient Atmospheric Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(99,102,241,0.14),transparent_55%)]"
      />

      <div className="relative z-10 my-auto w-full flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-6 shrink-0 tracking-tight drop-shadow-sm">
          Trò Chơi Luyện Gõ Phím
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-[1140px] w-full px-2">
          {TYPING_GAME_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectGame(card.id)}
              className={`group relative flex flex-col justify-end w-full h-[230px] sm:h-[260px] rounded-3xl overflow-hidden border-2 shadow-[0_14px_34px_rgba(2,6,23,0.55)] transition-all duration-300 hover:-translate-y-1.5 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-300 ${card.fallbackBg} ${card.borderClass}`}
            >
              {/* Full-Bleed Game Cover Artwork */}
              <img
                src={card.cover}
                alt={card.title}
                loading="eager"
                referrerPolicy="no-referrer"
                className="absolute inset-0 z-0 block w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
              />

              {/* Bottom-Only Gradient Scrim */}
              <div className="absolute inset-x-0 bottom-0 h-2/5 z-10 pointer-events-none bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />

              {/* Minimal Bottom Bar: Title & Play Action */}
              <div className="relative z-20 w-full flex items-end justify-between gap-3 p-4">
                <h3 className="text-lg sm:text-xl font-extrabold text-white text-left leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {card.title}
                </h3>

                <span
                  className={`px-5 py-2 rounded-xl text-sm font-extrabold shadow-lg transition-colors shrink-0 whitespace-nowrap ${card.btnClass}`}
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

export default GameMenu;
