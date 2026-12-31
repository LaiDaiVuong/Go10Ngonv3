import React from 'react';
import { OCEAN_STAGES, OceanStageSpec, OceanZoneId } from '../utils/oceanDiverLevels';
import ResetProgressButton from './ResetProgressButton';

export interface OceanMapProgress {
  completedStages: number[];
  bestStars: Record<number, number>;
  bestScores: Record<number, number>;
}

interface OceanExplorationMapProps {
  selectedStageId: number;
  progress: OceanMapProgress;
  invertScroll: boolean;
  onToggleInvertScroll: () => void;
  onSelectStage: (stageId: number) => void;
  onStartStage: (stageId: number) => void;
  onResetProgress: () => void;
  onBackToMenu: () => void;
}

interface MapNodeCoord {
  id: number;
  x: number; // 0..1000 SVG space
  y: number; // 0..560 SVG space
  depthLabel: string;
}

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 560;

// Serpentine bathymetric dive path across all 4 ocean zones (0m -> 1200m)
const STAGE_COORDS: MapNodeCoord[] = [
  // Zone 1: Rạn San Hô Ánh Nắng (Top-Left, 0m - 140m)
  { id: 1, x: 102, y: 126, depthLabel: '20m' },
  { id: 2, x: 230, y: 184, depthLabel: '65m' },
  { id: 3, x: 368, y: 124, depthLabel: '120m' },
  // Zone 2: Hang Động Ngọc Lục Bảo (Top-Right, 180m - 360m)
  { id: 4, x: 534, y: 164, depthLabel: '210m' },
  { id: 5, x: 694, y: 120, depthLabel: '280m' },
  { id: 6, x: 862, y: 176, depthLabel: '360m' },
  // Zone 3: Rừng Sứa Phát Quang (Mid-Bottom Right -> Center, 480m - 720m)
  { id: 7, x: 826, y: 332, depthLabel: '490m' },
  { id: 8, x: 660, y: 392, depthLabel: '610m' },
  { id: 9, x: 500, y: 326, depthLabel: '720m' },
  // Zone 4: Hẻm Núi Dung Nham Sâu (Bottom-Left Trench, 860m - 1200m)
  { id: 10, x: 356, y: 408, depthLabel: '880m' },
  { id: 11, x: 222, y: 356, depthLabel: '1040m' },
  { id: 12, x: 110, y: 446, depthLabel: '1200m' },
];

const ZONE_STYLE: Record<
  OceanZoneId,
  {
    nodeBg: string;
    nodeBorder: string;
    selectedRing: string;
    textAccent: string;
    routeGlow: string;
  }
> = {
  reef: {
    nodeBg: 'bg-sky-950/95',
    nodeBorder: 'border-cyan-300/75',
    selectedRing: 'ring-cyan-300 border-cyan-200 bg-cyan-400 text-slate-950',
    textAccent: 'text-cyan-300',
    routeGlow: '#38bdf8',
  },
  emerald: {
    nodeBg: 'bg-emerald-950/95',
    nodeBorder: 'border-emerald-300/75',
    selectedRing: 'ring-emerald-300 border-emerald-200 bg-emerald-400 text-slate-950',
    textAccent: 'text-emerald-300',
    routeGlow: '#34d399',
  },
  abyss: {
    nodeBg: 'bg-indigo-950/95',
    nodeBorder: 'border-fuchsia-300/75',
    selectedRing: 'ring-fuchsia-300 border-fuchsia-200 bg-fuchsia-400 text-slate-950',
    textAccent: 'text-fuchsia-300',
    routeGlow: '#e879f9',
  },
  volcanic: {
    nodeBg: 'bg-rose-950/95',
    nodeBorder: 'border-amber-400/80',
    selectedRing: 'ring-amber-300 border-amber-200 bg-amber-400 text-slate-950',
    textAccent: 'text-amber-300',
    routeGlow: '#fb923c',
  },
};

function buildSegmentPath(a: MapNodeCoord, b: MapNodeCoord, idx: number): string {
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  // Special dramatic diving arc between Stage 6 (upper right) and Stage 7 (lower right)
  if (idx === 5) {
    return `M ${a.x} ${a.y} Q ${a.x + 56} ${my} ${b.x} ${b.y}`;
  }
  const bend = idx % 2 === 0 ? -24 : 24;
  return `M ${a.x} ${a.y} Q ${mx} ${my + bend} ${b.x} ${b.y}`;
}

const OceanExplorationMap: React.FC<OceanExplorationMapProps> = ({
  selectedStageId,
  progress,
  invertScroll,
  onToggleInvertScroll,
  onSelectStage,
  onStartStage,
  onResetProgress,
  onBackToMenu,
}) => {
  const selectedStage: OceanStageSpec =
    OCEAN_STAGES.find((st) => st.id === selectedStageId) ?? OCEAN_STAGES[0];
  const selectedCoord =
    STAGE_COORDS.find((c) => c.id === selectedStage.id) ?? STAGE_COORDS[0];
  const selectedZoneStyle = ZONE_STYLE[selectedStage.zone];

  const totalEarnedStars = (Object.values(progress.bestStars) as number[]).reduce(
    (sum, s) => sum + s,
    0
  );
  const maxStars = OCEAN_STAGES.length * 3;
  const selectedStars = progress.bestStars[selectedStage.id] ?? 0;
  const selectedBestScore = progress.bestScores[selectedStage.id] ?? 0;
  const nextRecommendedId =
    OCEAN_STAGES.find((st) => !progress.completedStages.includes(st.id))?.id ?? 1;
  const hasStageProgress =
    progress.completedStages.length > 0 ||
    Object.keys(progress.bestStars).length > 0 ||
    Object.keys(progress.bestScores).length > 0;

  // Position mini explorer submarine right above-left of selected node (stay inside frame)
  const subLeftPct = Math.min(93, Math.max(7, (selectedCoord.x / MAP_WIDTH) * 100));
  const subTopPct = Math.max(7, ((selectedCoord.y - 44) / MAP_HEIGHT) * 100);
  const subFacingLeft = selectedStage.id >= 7;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5">
      <div className="w-full max-w-5xl rounded-2xl bg-[#041322]/95 border border-cyan-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* TOP MAP HEADER */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-cyan-400/20 bg-[#051a2e]/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToMenu}
              aria-label="Quay lại menu"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-bold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ←
            </button>
            <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              Khám Phá Đại Dương
            </h2>
            <span className="hidden sm:inline text-xs font-bold text-slate-300 tabular-nums whitespace-nowrap">
              <strong className="text-cyan-300">
                {progress.completedStages.length}/{OCEAN_STAGES.length}
              </strong>{' '}
              ·{' '}
              <strong className="text-amber-300">
                {totalEarnedStars}/{maxStars} ★
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ResetProgressButton onReset={onResetProgress} disabled={!hasStageProgress} />
            <button
              type="button"
              onClick={onToggleInvertScroll}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cuộn: {invertScroll ? 'Đảo' : 'Tự nhiên'}
            </button>
          </div>
        </div>

        {/* INTERACTIVE BATHYMETRIC OCEAN EXPLORATION MAP CANVAS */}
        <div className="relative w-full aspect-[1000/560] max-h-[58vh] min-h-[300px] bg-[#04192d] overflow-hidden">
          {/* Custom Bathymetric Chart SVG Layer */}
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
            aria-hidden="true"
          >
            <defs>
              {/* Multi-biome depth strata backdrop */}
              <linearGradient id="oceanDepthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0a4c6e" />
                <stop offset="32%" stopColor="#073552" />
                <stop offset="66%" stopColor="#0a1f45" />
                <stop offset="100%" stopColor="#140c1f" />
              </linearGradient>

              {/* Zone radial atmosphere glows */}
              <radialGradient id="zoneReefGlow" cx="22%" cy="22%" r="36%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="zoneEmeraldGlow" cx="74%" cy="24%" r="36%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="zoneAbyssGlow" cx="68%" cy="68%" r="36%">
                <stop offset="0%" stopColor="#c026d3" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#c026d3" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="zoneVolcanicGlow" cx="22%" cy="78%" r="34%">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="sunRayGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Base ocean gradient */}
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#oceanDepthGrad)" />

            {/* 4 Biome atmospheric washes */}
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#zoneReefGlow)" />
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#zoneEmeraldGlow)" />
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#zoneAbyssGlow)" />
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#zoneVolcanicGlow)" />

            {/* Sunlit ocean surface wave crest along top edge */}
            <path
              d="M 0 26 Q 75 14 150 26 T 300 26 T 450 26 T 600 26 T 750 26 T 900 26 T 1000 26 L 1000 0 L 0 0 Z"
              fill="#38bdf8"
              fillOpacity="0.2"
            />
            <path
              d="M 0 26 Q 75 14 150 26 T 300 26 T 450 26 T 600 26 T 750 26 T 900 26 T 1000 26"
              fill="none"
              stroke="#7dd3fc"
              strokeOpacity="0.45"
              strokeWidth="2"
            />

            {/* Diagonal sunlight rays in Coral Reef zone */}
            <polygon points="65,24 140,24 225,245 130,245" fill="url(#sunRayGrad)" />
            <polygon points="210,24 275,24 360,235 280,235" fill="url(#sunRayGrad)" />

            {/* Subtle nautical latitude/longitude grid */}
            <g stroke="#7dd3fc" strokeOpacity="0.08" strokeWidth="1">
              <line x1="0" y1="140" x2="1000" y2="140" />
              <line x1="0" y1="280" x2="1000" y2="280" />
              <line x1="0" y1="420" x2="1000" y2="420" />
              <line x1="250" y1="26" x2="250" y2="560" />
              <line x1="500" y1="26" x2="500" y2="560" />
              <line x1="750" y1="26" x2="750" y2="560" />
            </g>

            {/* Bathymetric contour curves & underwater canyon ridges */}
            <g fill="none" stroke="#67e8f9" strokeOpacity="0.12" strokeWidth="1.2">
              <path d="M 0 238 C 190 218, 320 266, 480 248 C 660 228, 820 262, 1000 236" />
              <path d="M 0 258 C 210 242, 340 288, 500 268 C 680 248, 830 284, 1000 258" />
              <path d="M 455 280 C 442 360, 448 455, 430 560" strokeDasharray="5 6" />
            </g>

            {/* ZONE 1 LANDMARKS: Coral Reef & Tropical Fish (Top-Left) */}
            <g fill="#083651" fillOpacity="0.58">
              <path d="M 35 232 C 42 198, 55 186, 62 198 C 68 182, 82 184, 80 212 C 92 198, 104 205, 98 232 Z" />
              <path d="M 278 236 C 284 206, 298 198, 304 212 C 314 195, 326 205, 322 236 Z" />
            </g>
            <g fill="#7dd3fc" fillOpacity="0.34">
              {/* Tiny tropical fish school */}
              <path d="M 168 88 Q 178 82 188 88 Q 178 94 168 88 M 168 88 L 161 83 L 161 93 Z" />
              <path d="M 192 98 Q 200 93 208 98 Q 200 103 192 98 M 192 98 L 187 94 L 187 102 Z" />
              <path d="M 288 86 Q 297 80 306 86 Q 297 92 288 86 M 288 86 L 282 82 L 282 90 Z" />
            </g>

            {/* ZONE 2 LANDMARKS: Emerald Crystal Cavern & Kelp (Top-Right) */}
            <g fill="#064e3b" fillOpacity="0.45" stroke="#34d399" strokeOpacity="0.24" strokeWidth="1.2">
              <polygon points="594,232 612,174 628,232" />
              <polygon points="622,232 636,192 648,232" />
              <polygon points="908,242 932,162 954,242" />
              <polygon points="942,242 962,188 978,242" />
            </g>
            <g fill="none" stroke="#34d399" strokeOpacity="0.3" strokeWidth="2.5" strokeLinecap="round">
              <path d="M 570 238 Q 560 208 572 184" />
              <path d="M 784 242 Q 774 210 788 182" />
            </g>

            {/* ZONE 3 LANDMARKS: Glowing Jellyfish & Sunken Atlantis Pillars (Bottom-Right) */}
            <g fill="#3b0764" fillOpacity="0.48" stroke="#e879f9" strokeOpacity="0.28" strokeWidth="1.2">
              {/* Atlantis columns */}
              <rect x="556" y="422" width="14" height="72" rx="2" />
              <rect x="594" y="438" width="14" height="56" rx="2" />
              <rect x="548" y="416" width="68" height="8" rx="2" />
            </g>
            <g stroke="#f0abfc" strokeOpacity="0.38" fill="#d946ef" fillOpacity="0.18" strokeWidth="1.3">
              {/* Jellyfish silhouettes */}
              <path d="M 906 382 C 906 364, 938 364, 938 382 Z" />
              <path d="M 913 382 Q 910 398 916 410 M 922 382 Q 924 402 920 416 M 931 382 Q 934 398 929 410" fill="none" />
              <path d="M 728 310 C 728 296, 752 296, 752 310 Z" />
              <path d="M 734 310 Q 732 323 736 333 M 740 310 Q 742 325 739 336 M 746 310 Q 748 323 745 333" fill="none" />
            </g>

            {/* ZONE 4 LANDMARKS: Volcanic Trench & Sunken Vault (Bottom-Left) */}
            <path
              d="M 0 560 L 0 470 L 58 498 L 128 486 L 204 514 L 288 474 L 382 518 L 448 560 Z"
              fill="#270a14"
              fillOpacity="0.82"
              stroke="#fb923c"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
            {/* Glowing hydrothermal vents */}
            <g fill="#f97316" fillOpacity="0.36">
              <ellipse cx="288" cy="474" rx="14" ry="5" />
              <ellipse cx="176" cy="504" rx="11" ry="4" />
            </g>
            {/* Treasure chest emblem near Stage 12 */}
            <g transform="translate(48, 444)" opacity="0.55">
              <rect x="-12" y="-8" width="24" height="16" rx="3" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
              <line x1="-12" y1="-1" x2="12" y2="-1" stroke="#fde047" strokeWidth="1.5" />
              <rect x="-3" y="-3" width="6" height="5" rx="1" fill="#fde047" />
            </g>

            {/* Decorative Nautical Compass Rose (Upper-Right corner) */}
            <g transform="translate(948, 66)" opacity="0.36" stroke="#bae6fd" fill="none">
              <circle cx="0" cy="0" r="24" strokeWidth="1" />
              <circle cx="0" cy="0" r="18" strokeWidth="0.6" strokeDasharray="3 3" />
              <polygon points="0,-24 4,-4 0,-8 -4,-4" fill="#38bdf8" stroke="none" />
              <polygon points="0,24 4,4 0,8 -4,4" fill="#94a3b8" stroke="none" />
              <polygon points="-24,0 -4,-4 -8,0 -4,4" fill="#94a3b8" stroke="none" />
              <polygon points="24,0 4,-4 8,0 4,4" fill="#94a3b8" stroke="none" />
              <text x="0" y="-28" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700" stroke="none">
                N
              </text>
            </g>

            {/* Left Depth Scale Ruler */}
            <g fill="#94a3b8" fontSize="10" fontWeight="700" fontFamily="monospace" opacity="0.72">
              <text x="12" y="48">0m</text>
              <text x="12" y="186">200m</text>
              <text x="12" y="332">600m</text>
              <text x="12" y="486">1200m</text>
            </g>

            {/* 4 Concise Biome Labels */}
            <g fontWeight="800" letterSpacing="0.06em" fontSize="11">
              <text x="64" y="62" fill="#67e8f9" fillOpacity="0.82">
                I · SAN HÔ
              </text>
              <text x="518" y="62" fill="#6ee7b7" fillOpacity="0.82">
                II · HANG NGỌC
              </text>
              <text x="518" y="516" fill="#f0abfc" fillOpacity="0.82">
                III · RỪNG SỨA
              </text>
              <text x="64" y="534" fill="#fdba74" fillOpacity="0.84">
                IV · DUNG NHAM
              </text>
            </g>

            {/* WINDING EXPEDITION ROUTE CONNECTING ALL 12 STAGES */}
            {STAGE_COORDS.slice(0, -1).map((coord, idx) => {
              const nextCoord = STAGE_COORDS[idx + 1];
              const stageA = OCEAN_STAGES[idx];
              const completed = progress.completedStages.includes(coord.id);
              const d = buildSegmentPath(coord, nextCoord, idx);
              const glowColor = ZONE_STYLE[stageA.zone].routeGlow;
              return (
                <g key={`route-${coord.id}-${nextCoord.id}`}>
                  {/* Subtle dark backing path for legibility */}
                  <path
                    d={d}
                    fill="none"
                    stroke="#020617"
                    strokeOpacity="0.55"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Active or planned nautical route */}
                  <path
                    d={d}
                    fill="none"
                    stroke={completed ? glowColor : '#94a3b8'}
                    strokeOpacity={completed ? 0.92 : 0.48}
                    strokeWidth={completed ? 3.2 : 2.4}
                    strokeDasharray={completed ? undefined : '8 7'}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* MOVING MINI EXPLORER SUBMARINE INDICATOR ABOVE SELECTED STAGE */}
          <div
            aria-hidden="true"
            style={{ left: `${subLeftPct}%`, top: `${subTopPct}%` }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
          >
            <svg
              width="46"
              height="26"
              viewBox="0 0 46 26"
              className={`drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)] ${
                subFacingLeft ? '-scale-x-100' : ''
              }`}
            >
              {/* Periscope / conning tower */}
              <path d="M 19 8 L 19 3 L 24 3" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="14" y="6" width="11" height="6" rx="2.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1" />
              {/* Propeller */}
              <rect x="2" y="10" width="4" height="10" rx="1.5" fill="#38bdf8" />
              {/* Hull */}
              <rect x="6" y="9" width="32" height="13" rx="6.5" fill="#facc15" stroke="#fef9c3" strokeWidth="1.2" />
              {/* Glass viewport dome */}
              <circle cx="31" cy="15.5" r="4.5" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.3" />
              <circle cx="32.5" cy="14" r="1.4" fill="#ffffff" fillOpacity="0.85" />
              {/* Side porthole */}
              <circle cx="20" cy="15.5" r="2.2" fill="#0f172a" stroke="#bae6fd" strokeWidth="1" />
            </svg>
          </div>

          {/* 12 CLICKABLE STAGE WAYPOINT NODES ON THE MAP */}
          {STAGE_COORDS.map((coord) => {
            const stage = OCEAN_STAGES.find((st) => st.id === coord.id)!;
            const zoneCfg = ZONE_STYLE[stage.zone];
            const isSelected = selectedStage.id === stage.id;
            const isCompleted = progress.completedStages.includes(stage.id);
            const isNext = nextRecommendedId === stage.id;
            const stars = progress.bestStars[stage.id] ?? 0;

            return (
              <div
                key={stage.id}
                style={{
                  left: `${(coord.x / MAP_WIDTH) * 100}%`,
                  top: `${(coord.y / MAP_HEIGHT) * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center group"
              >
                <button
                  type="button"
                  onClick={() => onSelectStage(stage.id)}
                  onDoubleClick={() => onStartStage(stage.id)}
                  aria-label={`Ải ${stage.id}: ${stage.title} (${stage.zoneLabel})`}
                  aria-pressed={isSelected}
                  className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center font-extrabold text-sm tabular-nums shadow-[0_4px_14px_rgba(0,0,0,0.65)] transition-transform duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isSelected
                      ? `${zoneCfg.selectedRing} ring-4 scale-110`
                      : isCompleted
                        ? `${zoneCfg.nodeBg} ${zoneCfg.nodeBorder} text-white hover:scale-105`
                        : isNext
                          ? `${zoneCfg.nodeBg} border-amber-300 text-amber-200 ring-2 ring-amber-300/50 hover:scale-105`
                          : `${zoneCfg.nodeBg} border-slate-400/50 text-slate-200 hover:border-cyan-300 hover:text-white hover:scale-105`
                  }`}
                >
                  <span>{stage.id}</span>
                  {isCompleted && !isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center justify-center shadow"
                    >
                      ✓
                    </span>
                  )}
                </button>

                {/* Mini stars directly beneath pin */}
                <div
                  aria-hidden="true"
                  className="mt-0.5 text-[10px] leading-none tracking-tighter drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
                >
                  {stars > 0 ? (
                    <>
                      <span className="text-amber-300">{'★'.repeat(stars)}</span>
                      <span className="text-slate-600">{'★'.repeat(3 - stars)}</span>
                    </>
                  ) : (
                    <span className="text-slate-600/80">★★★</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* BOTTOM SELECTED STAGE BAR */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-cyan-400/20 bg-[#05182b]/95">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-400/35 text-sm font-extrabold tabular-nums shrink-0 ${selectedZoneStyle.textAccent}`}
            >
              Ải {selectedStage.id}
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
              {selectedStage.title}
            </h3>
            <span className="text-xs tracking-tight shrink-0">
              <span className="text-amber-300">{'★'.repeat(selectedStars)}</span>
              <span className="text-slate-700">{'★'.repeat(3 - selectedStars)}</span>
            </span>
            {selectedBestScore > 0 && (
              <span className="hidden sm:inline text-xs font-bold text-amber-300 tabular-nums shrink-0">
                {selectedBestScore}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onStartStage(selectedStage.id)}
            className="px-6 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-sm shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lặn →
          </button>
        </div>
      </div>
    </div>
  );
};

export default OceanExplorationMap;
