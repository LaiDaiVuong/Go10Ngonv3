import React from 'react';
import {
  DUAL_BIOME_THEMES,
  DUAL_STAGES,
  DualBladeProgress,
  DualBiomeId,
  DualStageSpec,
} from '../utils/dualBladeLevels';
import ResetProgressButton from './ResetProgressButton';

interface DualBladeMapProps {
  selectedStageId: number;
  progress: DualBladeProgress;
  onSelectStage: (stageId: number) => void;
  onStartStage: (stageId: number) => void;
  onResetProgress: () => void;
  onBackToMenu: () => void;
}

const BIOME_COLOR: Record<DualBiomeId, { ring: string; fill: string; text: string }> = {
  citadel: {
    ring: 'border-sky-400',
    fill: 'bg-sky-500/20',
    text: 'text-sky-300',
  },
  mistwood: {
    ring: 'border-emerald-400',
    fill: 'bg-emerald-500/20',
    text: 'text-emerald-300',
  },
  stormpeak: {
    ring: 'border-indigo-400',
    fill: 'bg-indigo-500/20',
    text: 'text-indigo-300',
  },
  volcano: {
    ring: 'border-amber-400',
    fill: 'bg-amber-500/20',
    text: 'text-amber-300',
  },
};

function buildCampaignPathD(stages: DualStageSpec[]): string {
  if (stages.length === 0) return '';
  let d = `M ${stages[0].mapX} ${stages[0].mapY}`;
  for (let i = 1; i < stages.length; i++) {
    const prev = stages[i - 1];
    const curr = stages[i];
    const midX = (prev.mapX + curr.mapX) / 2;
    d += ` C ${midX} ${prev.mapY}, ${midX} ${curr.mapY}, ${curr.mapX} ${curr.mapY}`;
  }
  return d;
}

const DualBladeMap: React.FC<DualBladeMapProps> = ({
  selectedStageId,
  progress,
  onSelectStage,
  onStartStage,
  onResetProgress,
  onBackToMenu,
}) => {
  const activeStage = DUAL_STAGES.find((s) => s.id === selectedStageId) ?? DUAL_STAGES[0];
  const activeTheme = DUAL_BIOME_THEMES[activeStage.biome];
  const activeStyle = BIOME_COLOR[activeStage.biome];

  const totalStars = (Object.values(progress.bestStars) as number[]).reduce((a, b) => a + b, 0);
  const maxStars = DUAL_STAGES.length * 3;
  const fullPathD = buildCampaignPathD(DUAL_STAGES);

  const unlockedStages = DUAL_STAGES.filter((s) => s.id <= progress.highestUnlocked);
  const unlockedPathD = buildCampaignPathD(unlockedStages);

  const selectedBestScore = progress.bestScores[activeStage.id] ?? 0;
  const selectedStars = progress.bestStars[activeStage.id] ?? 0;
  const hasStageProgress =
    progress.highestUnlocked > 1 ||
    progress.completedStages.length > 0 ||
    Object.keys(progress.bestStars).length > 0 ||
    Object.keys(progress.bestScores).length > 0;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="absolute inset-0 z-30 flex flex-col bg-[#080d18]/94 text-slate-100 select-none"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#070b14]/95 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Quay lại"
            className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white text-sm font-bold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            ←
          </button>
          <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight truncate">
            Chinh Phục Bản Đồ
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block text-xs font-bold text-slate-300 tabular-nums whitespace-nowrap">
            <span className="text-sky-300">
              {progress.completedStages.length}/{DUAL_STAGES.length}
            </span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span className="text-amber-300">
              {totalStars}/{maxStars} ★
            </span>
          </div>
          <ResetProgressButton onReset={onResetProgress} disabled={!hasStageProgress} />
        </div>
      </header>

      {/* Interactive Tactical Citadel Map */}
      <div className="relative flex-1 min-h-0 overflow-hidden p-3 sm:p-5 flex items-center justify-center">
        <div className="relative w-full h-full max-w-6xl max-h-[620px] rounded-2xl overflow-hidden border border-slate-600/35 bg-[#0c1424] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
          {/* Procedural Tactical Map SVG */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="dbMapBg" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0f1e36" />
                <stop offset="32%" stopColor="#0e2930" />
                <stop offset="66%" stopColor="#1b1f40" />
                <stop offset="100%" stopColor="#301518" />
              </linearGradient>
              <pattern id="dbGrid" width="8" height="8" patternUnits="userSpaceOnUse">
                <path
                  d="M 8 0 L 0 0 0 8"
                  fill="none"
                  stroke="rgba(148,163,184,0.08)"
                  strokeWidth="0.16"
                />
              </pattern>
            </defs>

            <rect width="100" height="100" fill="url(#dbMapBg)" />
            <rect width="100" height="100" fill="url(#dbGrid)" />

            {/* Subtle Biome Dividers */}
            <line x1="32" y1="6" x2="32" y2="94" stroke="rgba(148,163,184,0.14)" strokeWidth="0.22" strokeDasharray="1.2 1.2" />
            <line x1="58" y1="6" x2="58" y2="94" stroke="rgba(148,163,184,0.14)" strokeWidth="0.22" strokeDasharray="1.2 1.2" />
            <line x1="80" y1="6" x2="80" y2="94" stroke="rgba(148,163,184,0.14)" strokeWidth="0.22" strokeDasharray="1.2 1.2" />

            {/* Stylized Mountain Ridges & Contours */}
            <path
              d="M 0 88 Q 14 78 24 85 T 48 82 T 74 86 T 100 78 L 100 100 L 0 100 Z"
              fill="rgba(2, 6, 16, 0.36)"
            />
            <path
              d="M 0 18 Q 18 10 34 17 T 66 14 T 100 20 L 100 0 L 0 0 Z"
              fill="rgba(2, 6, 16, 0.32)"
            />
            <path
              d="M 6 62 Q 16 44 26 60 M 34 38 Q 44 22 55 40 M 61 46 Q 70 24 78 44 M 82 54 Q 90 22 98 46"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="0.45"
            />

            {/* Full Campaign Trail (Locked Dotted) */}
            <path
              d={fullPathD}
              fill="none"
              stroke="rgba(148,163,184,0.28)"
              strokeWidth="0.7"
              strokeDasharray="1.4 1.3"
              strokeLinecap="round"
            />

            {/* Unlocked Trail (Glowing Amber-Sky Route) */}
            {unlockedStages.length > 1 && (
              <path
                d={unlockedPathD}
                fill="none"
                stroke="#f59e0b"
                strokeOpacity="0.82"
                strokeWidth="0.75"
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* Subtle Embossed Region Headers */}
          <div className="pointer-events-none absolute top-3 left-0 right-0 grid grid-cols-4 px-4 text-[10px] sm:text-xs font-extrabold tracking-widest opacity-65">
            <span className="text-sky-300 text-left">I · CỔNG THÀNH</span>
            <span className="text-emerald-300 text-center">II · RỪNG SƯƠNG</span>
            <span className="text-indigo-300 text-center">III · ĐỈNH BÃO</span>
            <span className="text-amber-300 text-right">IV · PHÁO ĐÀI LỬA</span>
          </div>

          {/* 12 Interactive Stage Fortress Nodes */}
          {DUAL_STAGES.map((stage) => {
            const unlocked = stage.id <= progress.highestUnlocked;
            const completed = progress.completedStages.includes(stage.id);
            const stars = progress.bestStars[stage.id] ?? 0;
            const isSelected = stage.id === activeStage.id;
            const stStyle = BIOME_COLOR[stage.biome];

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectStage(stage.id)}
                onDoubleClick={() => {
                  if (unlocked) onStartStage(stage.id);
                }}
                style={{ left: `${stage.mapX}%`, top: `${stage.mapY}%` }}
                aria-label={`Ải ${stage.id}: ${stage.title}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-transform duration-150 focus:outline-none ${
                  unlocked ? 'cursor-pointer hover:scale-110' : 'cursor-not-allowed opacity-45'
                } ${isSelected ? 'z-20 scale-115' : 'z-10'}`}
              >
                <div
                  className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 flex items-center justify-center font-extrabold text-sm sm:text-base tabular-nums shadow-lg transition-colors ${
                    isSelected
                      ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.55)]'
                      : completed
                        ? `${stStyle.fill} ${stStyle.ring} text-white bg-slate-900/90`
                        : unlocked
                          ? 'bg-slate-900/95 border-slate-400/75 text-white'
                          : 'bg-slate-950/90 border-slate-700 text-slate-500'
                  }`}
                >
                  {unlocked ? stage.id : '🔒'}
                </div>

                {unlocked && (
                  <div className="mt-1 text-[10px] leading-none tracking-tight text-amber-400 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    {'★'.repeat(stars)}
                    <span className="text-slate-600">{'★'.repeat(3 - stars)}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Selected Stage Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-t border-white/10 bg-[#070b14]/96 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl border ${activeStyle.ring} ${activeStyle.fill} flex items-center justify-center font-extrabold text-lg text-white tabular-nums shrink-0`}
          >
            {activeStage.id}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
              <span className={activeStyle.text}>{activeTheme.shortName}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 tracking-tight">
                {'★'.repeat(selectedStars)}
                <span className="text-slate-700">{'★'.repeat(3 - selectedStars)}</span>
              </span>
              {selectedBestScore > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 tabular-nums">{selectedBestScore}</span>
                </>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
              {activeStage.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStartStage(activeStage.id)}
          className="px-7 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Chiến Đấu →
        </button>
      </footer>
    </div>
  );
};

export default DualBladeMap;
