import React from 'react';
import {
  FISH_STAGES,
  FishFrenzyProgress,
  REEF_BIOME_THEMES,
  ReefBiomeId,
} from '../utils/fishFrenzyLevels';
import ResetProgressButton from './ResetProgressButton';

interface FishFrenzyMapProps {
  selectedStageId: number;
  progress: FishFrenzyProgress;
  onSelectStage: (stageId: number) => void;
  onStartStage: (stageId: number) => void;
  onResetProgress: () => void;
  onBackToMenu: () => void;
}

const BIOME_ACCENT: Record<ReefBiomeId, string> = {
  sunlit_reef: '#38bdf8',
  emerald_lagoon: '#34d399',
  coral_canyon: '#fb7185',
  abyssal_glow: '#a78bfa',
};

const FishFrenzyMap: React.FC<FishFrenzyMapProps> = ({
  selectedStageId,
  progress,
  onSelectStage,
  onStartStage,
  onResetProgress,
  onBackToMenu,
}) => {
  const selectedStage = FISH_STAGES.find((s) => s.id === selectedStageId) ?? FISH_STAGES[0];
  const isSelectedUnlocked = selectedStage.id <= progress.highestUnlocked;
  const bestScore = progress.bestScores[selectedStage.id] ?? 0;
  const hasStageProgress =
    progress.highestUnlocked > 1 ||
    progress.completedStages.length > 0 ||
    Object.keys(progress.bestScores).length > 0;

  const routePoints = FISH_STAGES.map((s) => `${s.mapX * 10},${s.mapY * 5.2}`).join(' ');
  const unlockedPoints = FISH_STAGES.filter((s) => s.id <= progress.highestUnlocked)
    .map((s) => `${s.mapX * 10},${s.mapY * 5.2}`)
    .join(' ');

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#041422]/85 p-3 sm:p-5">
      <div className="w-full max-w-5xl rounded-2xl bg-[#071b2d] border border-cyan-400/35 shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#09243b] border-b border-cyan-300/20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToMenu}
              className="px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ← Menu
            </button>
            <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
              Bản Đồ Đại Dương
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
            <span className="hidden sm:inline text-cyan-300">
              {progress.completedStages.length}/{FISH_STAGES.length}
            </span>
            <ResetProgressButton onReset={onResetProgress} disabled={!hasStageProgress} />
          </div>
        </div>

        {/* Interactive Underwater Reef Chart */}
        <div className="relative flex-1 min-h-[290px] sm:min-h-[360px] w-full overflow-hidden bg-gradient-to-r from-[#072e45] via-[#072b36] via-60% to-[#0b1330]">
          <svg
            viewBox="0 0 1000 520"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {/* Subtle bathymetric contour arcs */}
            <g stroke="#38bdf8" strokeOpacity="0.09" fill="none" strokeWidth="1.2">
              <path d="M 0 130 Q 250 85 500 135 T 1000 115" />
              <path d="M 0 265 Q 280 220 520 275 T 1000 250" />
              <path d="M 0 395 Q 260 350 510 405 T 1000 380" />
            </g>

            {/* Zone vertical dividers */}
            <g stroke="#e2e8f0" strokeOpacity="0.08" strokeDasharray="6 6" strokeWidth="1.2">
              <line x1="305" y1="0" x2="305" y2="520" />
              <line x1="550" y1="0" x2="550" y2="520" />
              <line x1="785" y1="0" x2="785" y2="520" />
            </g>

            {/* Reef silhouette ridges */}
            <g fill="#0e4a66" opacity="0.28">
              <path d="M 0 520 L 0 435 Q 110 385 215 445 Q 320 395 435 450 L 435 520 Z" />
              <path d="M 415 520 Q 540 405 680 445 Q 815 385 1000 440 L 1000 520 Z" />
            </g>

            {/* Full Dashed Ocean Current Route */}
            <polyline
              points={routePoints}
              fill="none"
              stroke="#64748b"
              strokeOpacity="0.45"
              strokeWidth="3.2"
              strokeDasharray="8 8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Unlocked Glowing Current Trail */}
            {unlockedPoints && (
              <polyline
                points={unlockedPoints}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.88"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* 4 Biome Zone Labels */}
          <div className="pointer-events-none absolute top-2.5 inset-x-3 grid grid-cols-4 gap-2 text-[10px] sm:text-xs font-extrabold tracking-wider">
            <span className="text-sky-300/85 truncate">{REEF_BIOME_THEMES.sunlit_reef.shortName}</span>
            <span className="text-emerald-300/85 truncate">
              {REEF_BIOME_THEMES.emerald_lagoon.shortName}
            </span>
            <span className="text-rose-300/85 truncate">
              {REEF_BIOME_THEMES.coral_canyon.shortName}
            </span>
            <span className="text-violet-300/85 truncate text-right">
              {REEF_BIOME_THEMES.abyssal_glow.shortName}
            </span>
          </div>

          {/* 16 Clickable Reef Stage Nodes */}
          {FISH_STAGES.map((stage) => {
            const unlocked = stage.id <= progress.highestUnlocked;
            const completed = progress.completedStages.includes(stage.id);
            const selected = stage.id === selectedStageId;
            const accent = BIOME_ACCENT[stage.biome];

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectStage(stage.id)}
                onDoubleClick={() => unlocked && onStartStage(stage.id)}
                style={{
                  left: `${stage.mapX}%`,
                  top: `${stage.mapY}%`,
                  borderColor: selected ? '#facc15' : unlocked ? accent : '#334155',
                }}
                aria-label={`Ải ${stage.id}: ${stage.title}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-transform duration-150 focus:outline-none ${
                  unlocked ? 'cursor-pointer hover:scale-110' : 'cursor-not-allowed opacity-55'
                } ${selected ? 'scale-115 z-20' : 'z-10'}`}
              >
                <span
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center font-extrabold text-xs sm:text-sm shadow-lg ${
                    selected
                      ? 'bg-amber-400 text-slate-950 shadow-amber-400/45'
                      : completed
                        ? 'bg-[#0c354c] text-white'
                        : unlocked
                          ? 'bg-[#0a2438] text-cyan-100'
                          : 'bg-slate-900/90 text-slate-500'
                  }`}
                >
                  {unlocked ? stage.id : '🔒'}
                </span>

                {completed && (
                  <span className="mt-0.5 text-[10px] font-black text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Stage Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#09243b] border-t border-cyan-300/20">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 font-extrabold text-sm flex items-center justify-center shrink-0">
              {selectedStage.id}
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-white truncate">
                {selectedStage.title}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300 tabular-nums">
                <span className="text-amber-300 font-bold">Lv.{selectedStage.targetTier}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedStage.targetEaten} cá</span>
                {bestScore > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-cyan-300 font-bold">{bestScore}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!isSelectedUnlocked}
            onClick={() => onStartStage(selectedStage.id)}
            className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bắt Đầu Ải {selectedStage.id}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FishFrenzyMap;
