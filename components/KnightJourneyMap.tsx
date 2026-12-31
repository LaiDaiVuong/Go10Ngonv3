import React from 'react';
import { BiomeId, DRAG_STAGES, DragStageSpec } from '../utils/dragDropLevels';
import ResetProgressButton from './ResetProgressButton';

export interface KnightMapProgress {
  completedStages: number[];
  bestStars: Record<number, number>;
  bestTimes: Record<number, number>;
}

interface KnightJourneyMapProps {
  selectedStageId: number;
  progress: KnightMapProgress;
  muted: boolean;
  onToggleMute: () => void;
  onSelectStage: (stageId: number) => void;
  onStartStage: (stageId: number) => void;
  onResetProgress: () => void;
  onExit: () => void;
}

interface MapNodeCoord {
  id: number;
  x: number; // 0..1000 SVG space
  y: number; // 0..540 SVG space
}

const MAP_W = 1000;
const MAP_H = 540;

// Winding 24-stage archipelago route:
// Top row L->R: Valley (1-6) -> Crystal (7-12)
// Right turn down -> Bottom row R->L: Sunset (13-18) -> Astral Finale (19-24)
const KNIGHT_MAP_COORDS: MapNodeCoord[] = [
  // I · Thung Lũng Ngọc Bích (1–6)
  { id: 1, x: 70, y: 184 },
  { id: 2, x: 146, y: 126 },
  { id: 3, x: 224, y: 188 },
  { id: 4, x: 302, y: 126 },
  { id: 5, x: 380, y: 190 },
  { id: 6, x: 456, y: 132 },
  // II · Quần Đảo Pha Lê (7–12)
  { id: 7, x: 546, y: 182 },
  { id: 8, x: 624, y: 124 },
  { id: 9, x: 702, y: 188 },
  { id: 10, x: 780, y: 128 },
  { id: 11, x: 858, y: 184 },
  { id: 12, x: 932, y: 144 },
  // III · Hẻm Núi Hoàng Hôn (13–18)
  { id: 13, x: 932, y: 344 },
  { id: 14, x: 856, y: 424 },
  { id: 15, x: 778, y: 348 },
  { id: 16, x: 700, y: 428 },
  { id: 17, x: 622, y: 350 },
  { id: 18, x: 546, y: 424 },
  // IV · Thánh Địa Tinh Tú (19–24)
  { id: 19, x: 456, y: 352 },
  { id: 20, x: 378, y: 426 },
  { id: 21, x: 300, y: 348 },
  { id: 22, x: 222, y: 428 },
  { id: 23, x: 146, y: 350 },
  { id: 24, x: 70, y: 416 },
];

const BIOME_NODE_STYLES: Record<
  BiomeId,
  {
    border: string;
    bg: string;
    clearedBg: string;
    textAccent: string;
    glowHex: string;
  }
> = {
  valley: {
    border: 'border-emerald-300/85',
    bg: 'bg-emerald-950/90 text-emerald-100',
    clearedBg: 'bg-emerald-700/95 text-white',
    textAccent: 'text-emerald-300',
    glowHex: '#34d399',
  },
  crystal: {
    border: 'border-cyan-300/85',
    bg: 'bg-sky-950/90 text-cyan-100',
    clearedBg: 'bg-sky-700/95 text-white',
    textAccent: 'text-cyan-300',
    glowHex: '#38bdf8',
  },
  sunset: {
    border: 'border-orange-300/85',
    bg: 'bg-orange-950/90 text-orange-100',
    clearedBg: 'bg-orange-700/95 text-white',
    textAccent: 'text-orange-300',
    glowHex: '#fb923c',
  },
  astral: {
    border: 'border-violet-300/85',
    bg: 'bg-indigo-950/90 text-violet-100',
    clearedBg: 'bg-violet-700/95 text-white',
    textAccent: 'text-violet-300',
    glowHex: '#a78bfa',
  },
};

function buildPathSegment(a: MapNodeCoord, b: MapNodeCoord, index: number): string {
  // Smooth outer turn connecting Stage 12 (top right) -> Stage 13 (bottom right)
  if (index === 11) {
    return `M ${a.x} ${a.y} C ${a.x + 54} ${a.y + 42}, ${b.x + 54} ${b.y - 42}, ${b.x} ${b.y}`;
  }
  const mx = (a.x + b.x) * 0.5;
  return `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
}

function summarizeObstacles(stage: DragStageSpec): string {
  const parts: string[] = [];
  if (stage.pillars.length > 0) parts.push(`${stage.pillars.length} trụ đá`);
  if (stage.gates.length > 0) parts.push(`${stage.gates.length} cổng trượt`);
  if (stage.spinners.length > 0) parts.push(`${stage.spinners.length} cối xoay`);
  if (parts.length === 0) return 'Đường cầu thoáng';
  return parts.join(' · ');
}

const KnightJourneyMap: React.FC<KnightJourneyMapProps> = ({
  selectedStageId,
  progress,
  muted,
  onToggleMute,
  onSelectStage,
  onStartStage,
  onResetProgress,
  onExit,
}) => {
  const selectedStage =
    DRAG_STAGES.find((st) => st.id === selectedStageId) ?? DRAG_STAGES[0];
  const selectedCoord =
    KNIGHT_MAP_COORDS.find((c) => c.id === selectedStage.id) ?? KNIGHT_MAP_COORDS[0];
  const selectedStyle = BIOME_NODE_STYLES[selectedStage.biome];
  const selectedStars = progress.bestStars[selectedStage.id] ?? 0;
  const selectedBestTime = progress.bestTimes[selectedStage.id];

  const totalEarnedStars = (Object.values(progress.bestStars) as number[]).reduce(
    (sum, n) => sum + n,
    0
  );
  const maxPossibleStars = DRAG_STAGES.length * 3;
  const hasStageProgress =
    progress.completedStages.length > 0 ||
    Object.keys(progress.bestStars).length > 0 ||
    Object.keys(progress.bestTimes).length > 0;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-slate-950/90 text-slate-100 select-none">
      {/* Compact Map Top Bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 bg-[#091526]/95 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ← Thoát
          </button>
          <h1 className="text-base sm:text-xl font-extrabold text-white tracking-tight truncate">
            Bản Đồ Hành Trình Hiệp Sĩ
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-300 tabular-nums whitespace-nowrap">
            <span className="text-emerald-300">
              {progress.completedStages.length}/{DRAG_STAGES.length} màn
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-amber-300">
              {totalEarnedStars}/{maxPossibleStars} ★
            </span>
          </div>

          <ResetProgressButton onReset={onResetProgress} disabled={!hasStageProgress} />

          <button
            type="button"
            onClick={onToggleMute}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? 'Âm: Tắt' : 'Âm: Bật'}
          </button>
        </div>
      </header>

      {/* Interactive 4-Biome Archipelago World Map */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-3 sm:p-5 overflow-hidden">
        <div className="relative w-full h-full max-w-6xl max-h-[600px] rounded-2xl overflow-hidden border border-sky-300/25 bg-[#0b2740] shadow-[0_24px_75px_rgba(0,0,0,0.75)]">
          {/* Illustrated Archipelago Sea, Islands & Route SVG */}
          <svg
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              {/* 4-Quadrant Ocean & Sky-Tinted Sea Backdrop */}
              <linearGradient id="kmSeaTop" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0b4f6c" />
                <stop offset="48%" stopColor="#0d6678" />
                <stop offset="52%" stopColor="#0a5a85" />
                <stop offset="100%" stopColor="#0b4778" />
              </linearGradient>
              <linearGradient id="kmSeaBottom" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#17163b" />
                <stop offset="48%" stopColor="#211d4f" />
                <stop offset="52%" stopColor="#4c2329" />
                <stop offset="100%" stopColor="#5e2a1f" />
              </linearGradient>
              <linearGradient id="kmVerticalBlend" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0d5e7a" stopOpacity="0" />
                <stop offset="47%" stopColor="#0b2942" stopOpacity="0.18" />
                <stop offset="53%" stopColor="#1c1b3b" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0.15" />
              </linearGradient>
              <radialGradient id="kmFinaleGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.48" />
                <stop offset="55%" stopColor="#a78bfa" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Top Ocean (Valley & Crystal) + Bottom Ocean (Astral & Sunset) */}
            <rect x="0" y="0" width={MAP_W} height={272} fill="url(#kmSeaTop)" />
            <rect x="0" y="268" width={MAP_W} height={272} fill="url(#kmSeaBottom)" />
            <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#kmVerticalBlend)" />

            {/* Subtle Ocean Wave Ripples */}
            <g stroke="#bae6fd" strokeOpacity="0.1" fill="none" strokeWidth="1.5">
              <path d="M 20 82 Q 110 66 200 82 T 380 82 T 560 82 T 740 82 T 960 82" />
              <path d="M 40 245 Q 150 228 260 245 T 480 245 T 700 245 T 920 245" />
              <path d="M 10 302 Q 130 286 250 302 T 490 302 T 730 302 T 980 302" />
              <path d="M 30 492 Q 150 476 270 492 T 510 492 T 750 492 T 960 492" />
            </g>

            {/* Subtle Quadrant Compass Dividers */}
            <g stroke="#e2e8f0" strokeOpacity="0.1" strokeDasharray="6 7" strokeWidth="1.3">
              <line x1="500" y1="22" x2="500" y2="518" />
              <line x1="24" y1="270" x2="976" y2="270" />
            </g>

            {/* REGION I ISLANDS: Emerald Valley (Top-Left) */}
            <g>
              <ellipse cx="145" cy="162" rx="108" ry="66" fill="#0f5132" opacity="0.58" />
              <ellipse cx="142" cy="158" rx="92" ry="54" fill="#2d7a47" opacity="0.72" />
              <ellipse cx="350" cy="164" rx="126" ry="68" fill="#0f5132" opacity="0.55" />
              <ellipse cx="346" cy="160" rx="108" ry="54" fill="#358f50" opacity="0.7" />
              {/* Stylized Pine Tree Clusters */}
              <polygon points="104,132 114,108 124,132" fill="#15803d" opacity="0.85" />
              <polygon points="262,150 272,126 282,150" fill="#166534" opacity="0.85" />
              <polygon points="418,158 428,136 438,158" fill="#15803d" opacity="0.8" />
            </g>

            {/* REGION II ISLANDS: Crystal Archipelago (Top-Right) */}
            <g>
              <ellipse cx="645" cy="158" rx="116" ry="64" fill="#155e75" opacity="0.6" />
              <ellipse cx="642" cy="154" rx="98" ry="50" fill="#0e7490" opacity="0.72" />
              <ellipse cx="848" cy="162" rx="112" ry="62" fill="#164e63" opacity="0.6" />
              <ellipse cx="846" cy="158" rx="95" ry="48" fill="#0891b2" opacity="0.65" />
              {/* Faceted Crystal Spires */}
              <polygon points="586,142 595,112 604,142" fill="#67e8f9" opacity="0.6" />
              <polygon points="738,148 746,120 755,148" fill="#a5f3fc" opacity="0.55" />
              <polygon points="894,134 902,108 910,134" fill="#67e8f9" opacity="0.6" />
            </g>

            {/* REGION III ISLANDS: Sunset Canyon (Bottom-Right) */}
            <g>
              <ellipse cx="846" cy="388" rx="116" ry="68" fill="#7c2d12" opacity="0.58" />
              <ellipse cx="842" cy="384" rx="98" ry="54" fill="#b45309" opacity="0.62" />
              <ellipse cx="642" cy="390" rx="120" ry="68" fill="#7c2d12" opacity="0.56" />
              <ellipse cx="638" cy="386" rx="102" ry="54" fill="#c2410c" opacity="0.58" />
              {/* Canyon Mesa Ridges */}
              <polygon points="734,376 752,346 770,376" fill="#9a3412" opacity="0.75" />
              <polygon points="892,396 908,368 924,396" fill="#9a3412" opacity="0.72" />
            </g>

            {/* REGION IV ISLANDS: Astral Sanctuary (Bottom-Left) */}
            <g>
              <ellipse cx="350" cy="390" rx="120" ry="66" fill="#312e81" opacity="0.62" />
              <ellipse cx="346" cy="386" rx="100" ry="52" fill="#4338ca" opacity="0.55" />
              <ellipse cx="145" cy="388" rx="110" ry="68" fill="#2e1065" opacity="0.68" />
              <ellipse cx="142" cy="384" rx="92" ry="54" fill="#4c1d95" opacity="0.58" />
              {/* Starlight Sparkles in Astral Zone */}
              <g fill="#fde68a" opacity="0.65">
                <circle cx="48" cy="316" r="1.8" />
                <circle cx="118" cy="482" r="2.1" />
                <circle cx="256" cy="312" r="1.7" />
                <circle cx="412" cy="486" r="2.0" />
                <circle cx="468" cy="306" r="1.5" />
              </g>
              {/* Grand Sanctuary Halo behind Stage 24 */}
              <circle cx="70" cy="416" r="54" fill="url(#kmFinaleGlow)" />
            </g>

            {/* Connecting Stone/Gold Journey Path Segments */}
            {KNIGHT_MAP_COORDS.slice(0, -1).map((from, idx) => {
              const to = KNIGHT_MAP_COORDS[idx + 1];
              const d = buildPathSegment(from, to, idx);
              const clearedSegment = progress.completedStages.includes(from.id);
              return (
                <g key={`path-${from.id}-${to.id}`}>
                  {/* Subtle dark path bed */}
                  <path
                    d={d}
                    fill="none"
                    stroke="#020617"
                    strokeOpacity="0.45"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  {/* Stone bridge dashed trail */}
                  <path
                    d={d}
                    fill="none"
                    stroke={clearedSegment ? '#fbbf24' : '#e2d7be'}
                    strokeOpacity={clearedSegment ? '0.95' : '0.58'}
                    strokeWidth={clearedSegment ? '4.5' : '3.6'}
                    strokeDasharray={clearedSegment ? undefined : '7 7'}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* 4 Biome Region Titles */}
          <div className="pointer-events-none absolute top-2.5 inset-x-4 flex items-center justify-between text-[11px] sm:text-xs font-extrabold tracking-wide">
            <span className="text-emerald-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              I · Thung Lũng Ngọc Bích (1–6)
            </span>
            <span className="text-cyan-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] text-right">
              II · Quần Đảo Pha Lê (7–12)
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-2.5 inset-x-4 flex items-center justify-between text-[11px] sm:text-xs font-extrabold tracking-wide">
            <span className="text-violet-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              IV · Thánh Địa Tinh Tú (19–24)
            </span>
            <span className="text-orange-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] text-right">
              III · Hẻm Núi Hoàng Hôn (13–18)
            </span>
          </div>

          {/* Active Knight Crest Marker Floating Above Selected Node */}
          <div
            style={{
              left: `${(selectedCoord.x / MAP_W) * 100}%`,
              top: `${(selectedCoord.y / MAP_H) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-[165%] z-30 transition-all duration-300"
          >
            <div className="flex flex-col items-center animate-bounce">
              <div className="w-7 h-7 rounded-full bg-blue-600 border-2 border-amber-300 shadow-[0_4px_14px_rgba(0,0,0,0.7)] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="currentColor">
                  <path d="M12 2L5 5v6c0 5.25 3.1 9.85 7 11 3.9-1.15 7-5.75 7-11V5l-7-3zm0 3.2l4.5 1.9V11c0 3.45-1.95 6.85-4.5 8.1-2.55-1.25-4.5-4.65-4.5-8.1V7.1L12 5.2z" />
                  <rect x="8.5" y="9.2" width="7" height="2" rx="1" fill="#67e8f9" />
                </svg>
              </div>
              <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-amber-300 -mt-0.5" />
            </div>
          </div>

          {/* 24 Interactive Stage Nodes */}
          {DRAG_STAGES.map((stage, idx) => {
            const coord = KNIGHT_MAP_COORDS[idx];
            const completed = progress.completedStages.includes(stage.id);
            const stars = progress.bestStars[stage.id] ?? 0;
            const isSelected = stage.id === selectedStage.id;
            const isFinale = stage.id === DRAG_STAGES.length;
            const bStyle = BIOME_NODE_STYLES[stage.biome];

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectStage(stage.id)}
                onDoubleClick={() => onStartStage(stage.id)}
                title={`Màn ${stage.id}: ${stage.title}`}
                aria-label={`Màn ${stage.id}: ${stage.title}`}
                style={{
                  left: `${(coord.x / MAP_W) * 100}%`,
                  top: `${(coord.y / MAP_H) * 100}%`,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-150 focus:outline-none ${
                  isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-110'
                }`}
              >
                <span
                  className={`flex items-center justify-center rounded-full border-2 font-extrabold shadow-lg tabular-nums transition-colors ${
                    isFinale ? 'w-9 h-9 sm:w-10 sm:h-10 text-sm' : 'w-8 h-8 sm:w-9 sm:h-9 text-xs sm:text-sm'
                  } ${
                    isSelected
                      ? 'bg-amber-400 border-white text-slate-950 ring-4 ring-amber-300/45 shadow-amber-400/40'
                      : completed
                        ? `${bStyle.clearedBg} ${bStyle.border}`
                        : `${bStyle.bg} ${bStyle.border} group-hover:border-amber-300`
                  }`}
                >
                  {stage.id}
                </span>

                {/* Compact 3-Star Rating Under Each Node */}
                <span className="mt-0.5 text-[9px] sm:text-[10px] leading-none tracking-tighter drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                  {stars > 0 ? (
                    <>
                      <span className="text-amber-300">{'★'.repeat(stars)}</span>
                      <span className="text-slate-600">{'★'.repeat(3 - stars)}</span>
                    </>
                  ) : (
                    <span className="text-slate-600/80">•••</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#091526]/95 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/40 text-amber-300 font-extrabold text-base flex items-center justify-center shrink-0 tabular-nums">
            {selectedStage.id}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                {selectedStage.title}
              </h2>
              {selectedStars > 0 && (
                <span className="text-xs text-amber-300 tracking-tight shrink-0">
                  {'★'.repeat(selectedStars)}
                  <span className="text-slate-600">{'★'.repeat(3 - selectedStars)}</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-300 tabular-nums">
              <span className={`font-bold ${selectedStyle.textAccent}`}>
                {selectedStage.biomeLabel}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>{selectedStage.stars.length} sao</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>{summarizeObstacles(selectedStage)}</span>
              {selectedBestTime !== undefined && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-emerald-300 font-semibold">
                    Kỷ lục {selectedBestTime.toFixed(1)}s
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStartStage(selectedStage.id)}
          className="px-7 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Bắt Đầu Màn {selectedStage.id}
        </button>
      </div>
    </div>
  );
};

export default KnightJourneyMap;
