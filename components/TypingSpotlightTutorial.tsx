import React, { useEffect, useId } from 'react';

export type TypingGameTutorialKey =
  | 'hyperwarp'
  | 'earth_defense'
  | 'bubble'
  | 'mech'
  | 'expedition'
  | 'zombie';

const SUPPRESS_TYPING_TUTORIALS_KEY = 'go10ngon_suppress_typing_tutorials_v1';

const sessionSeenTutorials = new Set<TypingGameTutorialKey>();
const sessionSeenFeatures = new Set<string>();

export function isTypingTutorialsSuppressed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(SUPPRESS_TYPING_TUTORIALS_KEY) === '1';
  } catch {
    return false;
  }
}

export function suppressTypingTutorialsPermanently(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SUPPRESS_TYPING_TUTORIALS_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function hasSeenTypingTutorial(key: TypingGameTutorialKey): boolean {
  return isTypingTutorialsSuppressed() || sessionSeenTutorials.has(key);
}

export function markTypingTutorialSeen(key: TypingGameTutorialKey): void {
  sessionSeenTutorials.add(key);
}

export function hasSeenTypingFeature(
  gameKey: TypingGameTutorialKey,
  featureKey: string
): boolean {
  return isTypingTutorialsSuppressed() || sessionSeenFeatures.has(`${gameKey}_${featureKey}`);
}

export function markTypingFeatureSeen(
  gameKey: TypingGameTutorialKey,
  featureKey: string
): void {
  sessionSeenFeatures.add(`${gameKey}_${featureKey}`);
}

export function resetTypingTutorial(key: TypingGameTutorialKey): void {
  sessionSeenTutorials.delete(key);
  const prefix = `${key}_`;
  Array.from(sessionSeenFeatures).forEach((entry) => {
    if (entry.startsWith(prefix)) {
      sessionSeenFeatures.delete(entry);
    }
  });
}

/**
 * Returns true when difficulty is Medium/Normal or higher (tutorials skipped by default).
 * Tutorials auto-run only on easy tiers ('very_easy', 'super_easy', 'easy').
 */
export function shouldSkipTutorialForDifficulty(difficulty: string): boolean {
  return difficulty !== 'very_easy' && difficulty !== 'super_easy' && difficulty !== 'easy';
}

/**
 * Resets tutorial state for a new match and returns whether tutorials should auto-show.
 * Skips auto-tutorials when permanently suppressed or on normal/medium+ difficulty.
 */
export function initTypingTutorialForRun(
  key: TypingGameTutorialKey,
  difficulty: string,
  features: string[] = []
): boolean {
  resetTypingTutorial(key);
  if (isTypingTutorialsSuppressed() || shouldSkipTutorialForDifficulty(difficulty)) {
    sessionSeenTutorials.add(key);
    features.forEach((f) => sessionSeenFeatures.add(`${key}_${f}`));
    return false;
  }
  return true;
}

export type TypingTutorialAccent = 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';

export type KeyIconPreset =
  | 'letters'
  | 'arrows_lr'
  | 'digits'
  | 'symbol'
  | 'space_enter'
  | 'combo_words'
  | 'shield';

export interface TypingSpotlightShape {
  kind: 'circle' | 'rect';
  x: number;
  y: number;
  /** Radius for kind === 'circle' */
  r?: number;
  /** Width / Height / Corner radius for kind === 'rect' (x,y is top-left) */
  w?: number;
  h?: number;
  rx?: number;
  color?: string;
}

export interface AvoidBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TypingSpotlightTutorialProps {
  spotlights: TypingSpotlightShape[];
  avoidBoxes?: AvoidBox[];
  viewportWidth: number;
  viewportHeight: number;
  preferredDock?: 'top' | 'bottom' | 'center-top' | 'top-right' | 'top-left' | 'bottom-right';
  /** Keep the card strictly at preferredDock without jumping to another corner */
  lockDock?: boolean;
  keyIcon: KeyIconPreset;
  /** Optional short key text shown inside the animated keycap (e.g. "A", "Space", "1") */
  keyHintText?: string;
  title: string;
  subtitle: string;
  stepIndex: number;
  totalSteps: number;
  accent?: TypingTutorialAccent;
  /** Optional explicit next button for informational HUD steps (also triggered by Enter) */
  nextLabel?: string;
  onNext?: () => void;
  /** Optional custom badge label replacing "Bước X/N" (e.g. "Tính năng mới") */
  badgeLabel?: string;
  onSkip: () => void;
}

const ACCENT_STYLES: Record<
  TypingTutorialAccent,
  {
    ring: string;
    border: string;
    stepBadge: string;
    arrow: string;
    keyStroke: string;
    keyFill: string;
    nextBtn: string;
  }
> = {
  cyan: {
    ring: '#22d3ee',
    border: 'border-cyan-400',
    stepBadge: 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40',
    arrow: '#67e8f9',
    keyStroke: '#22d3ee',
    keyFill: '#0e7490',
    nextBtn: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
  },
  sky: {
    ring: '#38bdf8',
    border: 'border-sky-400',
    stepBadge: 'bg-sky-400/20 text-sky-200 border border-sky-400/40',
    arrow: '#7dd3fc',
    keyStroke: '#38bdf8',
    keyFill: '#0369a1',
    nextBtn: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
  },
  emerald: {
    ring: '#34d399',
    border: 'border-emerald-400',
    stepBadge: 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40',
    arrow: '#6ee7b7',
    keyStroke: '#34d399',
    keyFill: '#047857',
    nextBtn: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
  },
  amber: {
    ring: '#fbbf24',
    border: 'border-amber-400',
    stepBadge: 'bg-amber-400/20 text-amber-200 border border-amber-400/40',
    arrow: '#fcd34d',
    keyStroke: '#fbbf24',
    keyFill: '#b45309',
    nextBtn: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
  },
  rose: {
    ring: '#fb7185',
    border: 'border-rose-400',
    stepBadge: 'bg-rose-400/20 text-rose-200 border border-rose-400/40',
    arrow: '#fda4af',
    keyStroke: '#fb7185',
    keyFill: '#be123c',
    nextBtn: 'bg-rose-400 hover:bg-rose-300 text-slate-950',
  },
  violet: {
    ring: '#a78bfa',
    border: 'border-violet-400',
    stepBadge: 'bg-violet-400/20 text-violet-200 border border-violet-400/40',
    arrow: '#c4b5fd',
    keyStroke: '#a78bfa',
    keyFill: '#5b21b6',
    nextBtn: 'bg-violet-400 hover:bg-violet-300 text-slate-950',
  },
};

function shapeToBox(s: TypingSpotlightShape, pad = 0): AvoidBox {
  if (s.kind === 'circle') {
    const r = (s.r ?? 60) + pad;
    return { x: s.x - r, y: s.y - r, w: r * 2, h: r * 2 };
  }
  return {
    x: s.x - pad,
    y: s.y - pad,
    w: (s.w ?? 100) + pad * 2,
    h: (s.h ?? 60) + pad * 2,
  };
}

function shapeCenter(s: TypingSpotlightShape): { x: number; y: number } {
  if (s.kind === 'circle') return { x: s.x, y: s.y };
  return { x: s.x + (s.w ?? 0) * 0.5, y: s.y + (s.h ?? 0) * 0.5 };
}

function boxesOverlapArea(a: AvoidBox, b: AvoidBox): number {
  const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return ox * oy;
}

/**
 * Compact animated SVG keyboard keycap icon matching the exact physical key(s)
 * needed for each typing-game tutorial step.
 */
export const AnimatedKeycapIcon: React.FC<{
  preset: KeyIconPreset;
  hintText?: string;
  accentStroke: string;
  accentFill: string;
}> = ({ preset, hintText, accentStroke, accentFill }) => {
  const safeHint = (hintText ?? '').slice(0, 5);

  return (
    <div className="w-[58px] h-[54px] flex items-center justify-center shrink-0">
      <svg width="58" height="54" viewBox="0 0 68 60" fill="none" aria-hidden="true">
        {preset === 'letters' && (
          <g>
            {/* Background row keys for keyboard silhouette */}
            <rect x="4" y="14" width="18" height="22" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <rect x="46" y="14" width="18" height="22" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            {/* Center active pulsing keycap */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 4; 0 0"
                dur="0.85s"
                repeatCount="indefinite"
              />
              <rect
                x="18"
                y="18"
                width="32"
                height="30"
                rx="6"
                fill={accentFill}
                stroke={accentStroke}
                strokeWidth="2.2"
              />
              <rect x="21" y="21" width="26" height="22" rx="4" fill="#0f172a" opacity="0.55" />
              <text
                x="34"
                y="37"
                textAnchor="middle"
                fill="#ffffff"
                fontSize={safeHint.length > 1 ? '11' : '15'}
                fontWeight="800"
                fontFamily="Roboto Mono, monospace"
              >
                {safeHint || 'A'}
              </text>
            </g>
            {/* Tap pulse ring */}
            <rect
              x="14"
              y="14"
              width="40"
              height="38"
              rx="9"
              fill="none"
              stroke={accentStroke}
              strokeWidth="2"
              opacity="0"
            >
              <animate attributeName="opacity" values="0.85;0;0.85" dur="1.1s" repeatCount="indefinite" />
            </rect>
          </g>
        )}

        {preset === 'arrows_lr' && (
          <g>
            {/* Up muted key */}
            <rect x="24" y="6" width="20" height="18" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.4" opacity="0.6" />
            {/* Left pulsing key */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0; 0 3; 0 0" dur="1.1s" repeatCount="indefinite" />
              <rect x="6" y="28" width="24" height="24" rx="5" fill={accentFill} stroke={accentStroke} strokeWidth="2" />
              <path d="M21 35L14 40L21 45" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Right pulsing key */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0; 0 3; 0 0" dur="1.1s" begin="0.55s" repeatCount="indefinite" />
              <rect x="38" y="28" width="24" height="24" rx="5" fill={accentFill} stroke={accentStroke} strokeWidth="2" />
              <path d="M47 35L54 40L47 45" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}

        {preset === 'digits' && (
          <g>
            {['1', '2', '3'].map((d, idx) => (
              <g key={d} transform={`translate(${5 + idx * 20}, 16)`}>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={`${5 + idx * 20} 16; ${5 + idx * 20} 21; ${5 + idx * 20} 16`}
                  dur="1.2s"
                  begin={`${idx * 0.28}s`}
                  repeatCount="indefinite"
                />
                <rect width="18" height="28" rx="4" fill={idx === 1 ? accentFill : '#1e293b'} stroke={accentStroke} strokeWidth="1.9" />
                <text x="9" y="19" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800" fontFamily="Roboto Mono, monospace">
                  {d}
                </text>
              </g>
            ))}
          </g>
        )}

        {preset === 'symbol' && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 4; 0 0" dur="0.9s" repeatCount="indefinite" />
            <rect x="14" y="10" width="40" height="40" rx="8" fill={accentFill} stroke={accentStroke} strokeWidth="2.4" />
            <rect x="18" y="14" width="32" height="30" rx="5" fill="#0f172a" opacity="0.5" />
            <text x="34" y="36" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="900" fontFamily="Roboto Mono, monospace">
              {safeHint || '!'}
            </text>
          </g>
        )}

        {preset === 'space_enter' && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 4; 0 0" dur="0.95s" repeatCount="indefinite" />
            <rect x="4" y="18" width="60" height="26" rx="6" fill={accentFill} stroke={accentStroke} strokeWidth="2.2" />
            <rect x="8" y="22" width="52" height="17" rx="4" fill="#0f172a" opacity="0.45" />
            <text x="34" y="35" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800" fontFamily="Roboto Mono, monospace">
              {safeHint || 'SPACE'}
            </text>
          </g>
        )}

        {preset === 'combo_words' && (
          <g>
            <g>
              <animate attributeName="opacity" values="1;0.55;1" dur="1.1s" repeatCount="indefinite" />
              <rect x="5" y="18" width="25" height="24" rx="5" fill={accentFill} stroke={accentStroke} strokeWidth="2" />
              <text x="17.5" y="34" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800" fontFamily="Roboto Mono, monospace">
                AB
              </text>
            </g>
            <path d="M31 30H37" stroke={accentStroke} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 2" />
            <g>
              <animate attributeName="opacity" values="0.55;1;0.55" dur="1.1s" repeatCount="indefinite" />
              <rect x="38" y="18" width="25" height="24" rx="5" fill={accentFill} stroke={accentStroke} strokeWidth="2" />
              <text x="50.5" y="34" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800" fontFamily="Roboto Mono, monospace">
                CD
              </text>
            </g>
          </g>
        )}

        {preset === 'shield' && (
          <g>
            <path
              d="M34 7L54 15V31C54 43 45 50 34 55C23 50 14 43 14 31V15L34 7Z"
              fill={accentFill}
              fillOpacity="0.35"
              stroke={accentStroke}
              strokeWidth="2.5"
              strokeLinejoin="round"
            >
              <animate attributeName="fill-opacity" values="0.28;0.6;0.28" dur="1.4s" repeatCount="indefinite" />
            </path>
            <path d="M27 31L32 36L42 25" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * Reusable direct in-game spotlight tutorial overlay for all 6 typing games.
 * Uses an SVG <mask> for sharp circular or rounded-rectangle cutouts,
 * high-contrast opaque dark banner (#0b1120) with bright white text,
 * and automatic edge docking so it never blocks active gameplay or HUD panels.
 */
export const TypingSpotlightTutorial: React.FC<TypingSpotlightTutorialProps> = ({
  spotlights,
  avoidBoxes = [],
  viewportWidth,
  viewportHeight,
  preferredDock = 'bottom',
  lockDock = false,
  keyIcon,
  keyHintText,
  title,
  subtitle,
  stepIndex,
  totalSteps,
  accent = 'cyan',
  nextLabel,
  onNext,
  badgeLabel,
  onSkip,
}) => {
  useEffect(() => {
    if (!onNext) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.isComposing && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onNext]);
  const rawMaskId = useId();
  const maskId = `typing-tut-mask-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const arrowId = `typing-tut-arrow-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const palette = ACCENT_STYLES[accent];

  const vw = Math.max(320, Math.round(viewportWidth));
  const vh = Math.max(240, Math.round(viewportHeight));

  const cardW = Math.min(392, Math.max(272, vw - 32));
  const cardH = onNext ? 106 : 92;
  const padX = 16;
  const topSafe = 66;
  const bottomSafe = 18;

  const forbidden: AvoidBox[] = [
    ...spotlights.map((s) => shapeToBox(s, 14)),
    ...avoidBoxes,
  ];

  const centerX = Math.max(padX, Math.min(vw - cardW - padX, (vw - cardW) * 0.5));
  const bottomY = Math.max(topSafe, vh - cardH - bottomSafe);
  const rightX = Math.max(padX, vw - cardW - padX);
  const leftX = padX;

  const candidates: Array<{
    key: string;
    x: number;
    y: number;
    edge: 'top' | 'bottom';
    penalty: number;
  }> = [
    { key: 'bottom', x: centerX, y: bottomY, edge: 'bottom', penalty: preferredDock === 'bottom' ? 0 : 34 },
    { key: 'center-top', x: centerX, y: topSafe, edge: 'top', penalty: preferredDock === 'top' || preferredDock === 'center-top' ? 0 : 28 },
    { key: 'top-left', x: leftX, y: topSafe, edge: 'top', penalty: preferredDock === 'top-left' ? 0 : 40 },
    { key: 'top-right', x: rightX, y: topSafe, edge: 'top', penalty: preferredDock === 'top-right' ? 0 : 40 },
    { key: 'bottom-left', x: leftX, y: bottomY, edge: 'bottom', penalty: 44 },
    { key: 'bottom-right', x: rightX, y: bottomY, edge: 'bottom', penalty: preferredDock === 'bottom-right' ? 0 : 44 },
  ];

  let best = candidates.find((c) => c.key === preferredDock) ?? candidates[0];
  if (!lockDock) {
    let bestScore = Number.POSITIVE_INFINITY;
    for (const c of candidates) {
      const cBox: AvoidBox = { x: c.x, y: c.y, w: cardW, h: cardH };
      let score = c.penalty;
      for (const f of forbidden) {
        const area = boxesOverlapArea(cBox, f);
        if (area > 0) score += 1000 + area * 0.5;
      }
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
  }

  const primary = spotlights[0];
  let arrowGeom: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (primary) {
    const pc = shapeCenter(primary);
    // Start arrow on the edge of the card facing the spotlight target
    let px = Math.max(best.x + 28, Math.min(best.x + cardW - 28, pc.x));
    let py = best.edge === 'top' ? best.y + cardH : best.y;
    if (pc.x < best.x - 16) {
      px = best.x;
      py = Math.max(best.y + 24, Math.min(best.y + cardH - 18, pc.y));
    } else if (pc.x > best.x + cardW + 16) {
      px = best.x + cardW;
      py = Math.max(best.y + 24, Math.min(best.y + cardH - 18, pc.y));
    }

    const dx = pc.x - px;
    const dy = pc.y - py;
    const dist = Math.hypot(dx, dy);

    if (dist > 28) {
      // Intersect ray from card edge toward spotlight center with the spotlight boundary
      let endDist = dist - 12;
      if (primary.kind === 'circle') {
        endDist = dist - ((primary.r ?? 50) + 10);
      } else {
        const hw = (primary.w ?? 100) * 0.5 + 10;
        const hh = (primary.h ?? 48) * 0.5 + 10;
        const ux = Math.abs(dx / dist);
        const uy = Math.abs(dy / dist);
        const tx = ux > 0.001 ? hw / ux : Number.POSITIVE_INFINITY;
        const ty = uy > 0.001 ? hh / uy : Number.POSITIVE_INFINITY;
        const boxMargin = Math.min(tx, ty);
        endDist = dist - boxMargin;
      }
      if (endDist > 18) {
        const t = endDist / dist;
        arrowGeom = {
          x1: px,
          y1: py,
          x2: px + dx * t,
          y2: py + dy * t,
        };
      }
    }
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-[48] overflow-hidden select-none">
      {/* Crisp SVG dim overlay with exact circular/rect cutouts + glowing spotlight borders */}
      <svg
        width={vw}
        height={vh}
        viewBox={`0 0 ${vw} ${vh}`}
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={vw} height={vh} fill="white" />
            {spotlights.map((s, idx) =>
              s.kind === 'circle' ? (
                <circle key={idx} cx={s.x} cy={s.y} r={Math.max(16, s.r ?? 56)} fill="black" />
              ) : (
                <rect
                  key={idx}
                  x={s.x}
                  y={s.y}
                  width={Math.max(24, s.w ?? 100)}
                  height={Math.max(24, s.h ?? 48)}
                  rx={s.rx ?? 14}
                  fill="black"
                />
              )
            )}
          </mask>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M1 1.5L8.5 5L1 8.5Z" fill={palette.arrow} />
          </marker>
        </defs>

        {/* Dimmed outside layer leaving spotlight cutouts 100% razor sharp */}
        <rect
          x="0"
          y="0"
          width={vw}
          height={vh}
          fill="rgba(2, 6, 23, 0.72)"
          mask={`url(#${maskId})`}
        />

        {/* Spotlight rings + pulsing outer halos */}
        {spotlights.map((s, idx) => {
          const stroke = s.color ?? palette.ring;
          if (s.kind === 'circle') {
            const r = Math.max(16, s.r ?? 56);
            return (
              <g key={idx}>
                <circle cx={s.x} cy={s.y} r={r} fill="none" stroke={stroke} strokeWidth="3" opacity="0.7">
                  <animate attributeName="r" values={`${r - 1};${r + 14}`} dur="1.3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.85;0" dur="1.3s" repeatCount="indefinite" />
                </circle>
                <circle cx={s.x} cy={s.y} r={r} fill="none" stroke={stroke} strokeWidth="2.8" />
              </g>
            );
          }
          const w = Math.max(24, s.w ?? 100);
          const h = Math.max(24, s.h ?? 48);
          const rx = s.rx ?? 14;
          return (
            <g key={idx}>
              <rect
                x={s.x - 4}
                y={s.y - 4}
                width={w + 8}
                height={h + 8}
                rx={rx + 3}
                fill="none"
                stroke={stroke}
                strokeWidth="2.5"
                opacity="0.75"
              >
                <animate attributeName="opacity" values="0.9;0.25;0.9" dur="1.2s" repeatCount="indefinite" />
              </rect>
              <rect
                x={s.x}
                y={s.y}
                width={w}
                height={h}
                rx={rx}
                fill="none"
                stroke={stroke}
                strokeWidth="2.8"
              />
            </g>
          );
        })}

        {/* Dashed connector arrow from docked card to primary spotlight */}
        {arrowGeom && (
          <line
            x1={arrowGeom.x1}
            y1={arrowGeom.y1}
            x2={arrowGeom.x2}
            y2={arrowGeom.y2}
            stroke={palette.arrow}
            strokeWidth="2.4"
            strokeDasharray="6 5"
            strokeLinecap="round"
            opacity="0.88"
            markerEnd={`url(#${arrowId})`}
          />
        )}
      </svg>

      {/* Perimeter-docked dark high-contrast guidance banner */}
      <div
        style={{
          left: Math.round(best.x),
          top: Math.round(best.y),
          width: Math.round(cardW),
        }}
        className={`absolute rounded-2xl bg-[#0b1120] border-2 ${palette.border} shadow-[0_16px_42px_rgba(0,0,0,0.88)] ring-1 ring-white/15 px-3.5 py-2.5 transition-transform duration-200 ease-out`}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-slate-800/90 border border-white/15 p-0.5 shrink-0">
            <AnimatedKeycapIcon
              preset={keyIcon}
              hintText={keyHintText}
              accentStroke={palette.keyStroke}
              accentFill={palette.keyFill}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className={`text-[10px] font-extrabold tracking-wide uppercase px-1.5 py-0.5 rounded ${palette.stepBadge}`}
              >
                {badgeLabel ? badgeLabel : totalSteps > 1 ? `Bước ${stepIndex}/${totalSteps}` : 'Hướng dẫn'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    suppressTypingTutorialsPermanently();
                    onSkip();
                  }}
                  className="pointer-events-auto text-[10px] font-bold text-slate-300 hover:text-white transition-colors cursor-pointer px-1.5 py-0.5 rounded border border-white/15 bg-white/5 hover:bg-white/15 leading-none whitespace-nowrap"
                >
                  Không nhắc lại
                </button>
                <button
                  type="button"
                  onClick={onSkip}
                  className="pointer-events-auto text-[11px] font-bold text-slate-200 hover:text-white transition-colors cursor-pointer px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 leading-none whitespace-nowrap"
                >
                  Bỏ qua
                </button>
              </div>
            </div>
            <div className="text-[13px] sm:text-sm font-black text-white leading-tight truncate">
              {title}
            </div>
            <p className="text-[11px] font-medium text-slate-100 leading-snug mt-0.5 line-clamp-2">
              {subtitle}
            </p>
            {onNext && (
              <div className="mt-1.5 flex justify-end">
                <button
                  type="button"
                  onClick={onNext}
                  className={`pointer-events-auto px-3 py-1 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${palette.nextBtn}`}
                >
                  <span>{nextLabel || 'Tiếp tục →'}</span>
                  <kbd className="px-1 py-0.5 rounded bg-slate-950/20 text-[9px] font-mono font-bold leading-none">
                    Enter ↵
                  </kbd>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TypingTutorialToast: React.FC<{
  message: string;
  accent?: TypingTutorialAccent;
}> = ({ message, accent = 'cyan' }) => {
  const palette = ACCENT_STYLES[accent];
  return (
    <div className="pointer-events-none absolute top-[66px] left-1/2 -translate-x-1/2 z-[49]">
      <div
        className={`px-4 py-1.5 rounded-xl bg-[#0b1120] border-2 ${palette.border} ring-1 ring-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.8)] text-xs sm:text-sm font-black text-white whitespace-nowrap`}
      >
        {message}
      </div>
    </div>
  );
};

export const TypingTutorialReplayButton: React.FC<{
  onClick: () => void;
  title?: string;
}> = ({ onClick, title = 'Xem lại hướng dẫn' }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className="px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
  >
    <span aria-hidden="true">?</span>
    <span className="hidden sm:inline">Hướng dẫn</span>
  </button>
);
