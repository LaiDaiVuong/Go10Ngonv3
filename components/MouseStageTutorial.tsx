import React from 'react';

const SUPPRESS_MOUSE_TUTORIALS_KEY = 'go10ngon_suppress_mouse_tutorials_v1';

export function isMouseTutorialsSuppressed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(SUPPRESS_MOUSE_TUTORIALS_KEY) === '1';
  } catch {
    return false;
  }
}

export function suppressMouseTutorialsPermanently(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SUPPRESS_MOUSE_TUTORIALS_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export type SpotlightGesture =
  | 'move'
  | 'left_click'
  | 'right_click'
  | 'left_hold_drag'
  | 'left_release'
  | 'scroll_up'
  | 'scroll_down';

export type TutorialAccent = 'emerald' | 'amber' | 'cyan' | 'rose' | 'teal';

export interface SpotlightHole {
  x: number;
  y: number;
  r: number;
  color?: string;
}

export interface InGameSpotlightProps {
  /** Primary spotlight cutout (and optional second cutout, e.g. Knight + Goal) */
  spotlights: SpotlightHole[];
  /** Optional curved guide arrow between two screen points (e.g. drag start -> goal) */
  guideArrow?: { fromX: number; fromY: number; toX: number; toY: number };
  /** Extra screen-space circles (player character, map center, HUD widgets) that the card must never overlap */
  avoidZones?: Array<{ x: number; y: number; r: number }>;
  /** Preferred viewport edge for docking the compact instruction banner (defaults to 'top') */
  preferredDock?: 'top' | 'bottom';
  /** Viewport width & height of the game container in pixels */
  viewportWidth: number;
  viewportHeight: number;
  /** Which animated mouse gesture to show */
  gesture: SpotlightGesture;
  /** Main bold call-to-action headline (e.g. "Di chuyển chuột vào đây") */
  title: string;
  /** Short clarifying hint below headline */
  subtitle: string;
  /** Step counter */
  stepIndex: number;
  totalSteps: number;
  accent?: TutorialAccent;
  /** Whether to dim & blur the area outside the spotlight holes (true by default) */
  dimBackground?: boolean;
  onSkip: () => void;
}

const ACCENT_MAP: Record<
  TutorialAccent,
  {
    ring: string;
    ringGlow: string;
    border: string;
    stepBadge: string;
    arrow: string;
    mouseAccent: string;
  }
> = {
  emerald: {
    ring: '#34d399',
    ringGlow: 'rgba(52, 211, 153, 0.45)',
    border: 'border-emerald-400',
    stepBadge: 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40',
    arrow: '#6ee7b7',
    mouseAccent: '#34d399',
  },
  amber: {
    ring: '#fbbf24',
    ringGlow: 'rgba(251, 191, 36, 0.45)',
    border: 'border-amber-400',
    stepBadge: 'bg-amber-400/20 text-amber-200 border border-amber-400/40',
    arrow: '#fcd34d',
    mouseAccent: '#fbbf24',
  },
  cyan: {
    ring: '#22d3ee',
    ringGlow: 'rgba(34, 211, 238, 0.45)',
    border: 'border-cyan-400',
    stepBadge: 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40',
    arrow: '#67e8f9',
    mouseAccent: '#22d3ee',
  },
  rose: {
    ring: '#fb7185',
    ringGlow: 'rgba(251, 113, 133, 0.45)',
    border: 'border-rose-400',
    stepBadge: 'bg-rose-400/20 text-rose-200 border border-rose-400/40',
    arrow: '#fda4af',
    mouseAccent: '#f43f5e',
  },
  teal: {
    ring: '#2dd4bf',
    ringGlow: 'rgba(45, 212, 191, 0.45)',
    border: 'border-teal-400',
    stepBadge: 'bg-teal-400/20 text-teal-200 border border-teal-400/40',
    arrow: '#5eead4',
    mouseAccent: '#2dd4bf',
  },
};

/**
 * Animated SVG Mouse showing the exact physical action:
 * - move: gliding mouse + motion trails
 * - left_click: left button blinking rapidly with click ripples
 * - right_click: right button blinking rapidly with click ripples
 * - left_hold_drag: left button glowing + mouse dragging smoothly along arrow
 * - left_release: left button pulsing off with upward release arrows
 * - scroll_up / scroll_down: scroll wheel blinking + moving up/down arrows
 */
export const AnimatedMouseIcon: React.FC<{
  gesture: SpotlightGesture;
  accentColor: string;
}> = ({ gesture, accentColor }) => {
  const isLeftBlink = gesture === 'left_click';
  const isRightBlink = gesture === 'right_click';
  const isLeftHold = gesture === 'left_hold_drag';
  const isLeftRelease = gesture === 'left_release';
  const isMove = gesture === 'move';
  const isScrollUp = gesture === 'scroll_up';
  const isScrollDown = gesture === 'scroll_down';

  const leftColor = gesture === 'left_click' && accentColor === '#fb7185' ? '#f43f5e' : accentColor;
  const rightColor = '#38bdf8';

  return (
    <div className="w-[58px] h-[58px] flex items-center justify-center shrink-0">
      <svg width="58" height="58" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        {/* Scroll UP animated chevrons */}
        {isScrollUp && (
          <g>
            <path
              d="M34 14L40 8L46 14"
              stroke="#22d3ee"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 5; 0 -3; 0 5"
                dur="0.85s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0.35;1;0.35" dur="0.85s" repeatCount="indefinite" />
            </path>
            <path
              d="M36 20L40 16L44 20"
              stroke="#67e8f9"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 4; 0 -2; 0 4"
                dur="0.85s"
                begin="0.18s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0.3;0.95;0.3" dur="0.85s" begin="0.18s" repeatCount="indefinite" />
            </path>
          </g>
        )}

        {/* Scroll DOWN animated chevrons */}
        {isScrollDown && (
          <g>
            <path
              d="M34 66L40 72L46 66"
              stroke="#22d3ee"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 -5; 0 3; 0 -5"
                dur="0.85s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0.35;1;0.35" dur="0.85s" repeatCount="indefinite" />
            </path>
            <path
              d="M36 60L40 64L44 60"
              stroke="#67e8f9"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 -4; 0 2; 0 -4"
                dur="0.85s"
                begin="0.18s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0.3;0.95;0.3" dur="0.85s" begin="0.18s" repeatCount="indefinite" />
            </path>
          </g>
        )}

        {/* Dragging horizontal path arrow */}
        {isLeftHold && (
          <g>
            <line
              x1="56"
              y1="42"
              x2="74"
              y2="42"
              stroke="#fbbf24"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="3 3"
            />
            <path
              d="M69 37L75 42L69 47"
              stroke="#fbbf24"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="-3 0; 2 0; -3 0"
                dur="1s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        )}

        {/* Release upward lift arrows */}
        {isLeftRelease && (
          <g>
            <path
              d="M24 14L29 8L34 14"
              stroke="#34d399"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 4; 0 -3; 0 4"
                dur="0.9s"
                repeatCount="indefinite"
              />
            </path>
            <line x1="29" y1="9" x2="29" y2="20" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 4; 0 -3; 0 4"
                dur="0.9s"
                repeatCount="indefinite"
              />
            </line>
          </g>
        )}

        {/* Move guide arrows */}
        {isMove && (
          <g opacity="0.9">
            <path d="M9 42H17M12 38L8 42L12 46" stroke={accentColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M71 42H63M68 38L72 42L68 46" stroke={accentColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* Mouse body group (glides gently on move / drag) */}
        <g>
          {isMove && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-5 2; 5 -2; -5 2"
              dur="1.4s"
              repeatCount="indefinite"
            />
          )}
          {isLeftHold && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-7 0; 3 0; -7 0"
              dur="1.25s"
              repeatCount="indefinite"
            />
          )}

          {/* Left Click animated ripple waves */}
          {isLeftBlink && (
            <g>
              <path
                d="M19 25C15.5 21 15.5 16 19 12"
                stroke={leftColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0;1;0" dur="0.72s" repeatCount="indefinite" />
              </path>
              <path
                d="M13 28C8.5 22 8.5 15 13 9"
                stroke={leftColor}
                strokeWidth="2"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0;0.85;0" dur="0.72s" begin="0.14s" repeatCount="indefinite" />
              </path>
            </g>
          )}

          {/* Right Click animated ripple waves */}
          {isRightBlink && (
            <g>
              <path
                d="M61 25C64.5 21 64.5 16 61 12"
                stroke={rightColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0;1;0" dur="0.72s" repeatCount="indefinite" />
              </path>
              <path
                d="M67 28C71.5 22 71.5 15 67 9"
                stroke={rightColor}
                strokeWidth="2"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0;0.85;0" dur="0.72s" begin="0.14s" repeatCount="indefinite" />
              </path>
            </g>
          )}

          {/* Mouse outer shell */}
          <rect
            x="23"
            y="18"
            width="34"
            height="48"
            rx="17"
            fill="#0f172a"
            stroke="#cbd5e1"
            strokeWidth="2.2"
          />

          {/* LEFT MOUSE BUTTON */}
          <path
            d="M40 19V38H24V35A16 16 0 0 1 40 19Z"
            fill={isLeftBlink || isLeftHold || isLeftRelease ? leftColor : '#1e293b'}
            fillOpacity={isLeftBlink || isLeftHold ? 1 : isLeftRelease ? 0.65 : 0.75}
          >
            {isLeftBlink && (
              <animate
                attributeName="fill-opacity"
                values="0.22;1;0.22"
                dur="0.72s"
                repeatCount="indefinite"
              />
            )}
            {isLeftHold && (
              <animate
                attributeName="fill-opacity"
                values="0.72;1;0.72"
                dur="0.9s"
                repeatCount="indefinite"
              />
            )}
            {isLeftRelease && (
              <animate
                attributeName="fill-opacity"
                values="0.95;0.18;0.18"
                dur="0.9s"
                repeatCount="indefinite"
              />
            )}
          </path>

          {/* RIGHT MOUSE BUTTON */}
          <path
            d="M40 19V38H56V35A16 16 0 0 0 40 19Z"
            fill={isRightBlink ? rightColor : '#1e293b'}
            fillOpacity={isRightBlink ? 1 : 0.75}
          >
            {isRightBlink && (
              <animate
                attributeName="fill-opacity"
                values="0.22;1;0.22"
                dur="0.72s"
                repeatCount="indefinite"
              />
            )}
          </path>

          {/* Seam lines */}
          <line x1="23" y1="38" x2="57" y2="38" stroke="#64748b" strokeWidth="1.6" />
          <line x1="40" y1="18" x2="40" y2="38" stroke="#64748b" strokeWidth="1.6" />

          {/* SCROLL WHEEL */}
          <rect
            x="37"
            y="24"
            width="6"
            height="11"
            rx="3"
            fill={isScrollUp || isScrollDown ? '#22d3ee' : '#cbd5e1'}
            stroke="#0f172a"
            strokeWidth="1.2"
          >
            {(isScrollUp || isScrollDown) && (
              <animate
                attributeName="fill"
                values="#22d3ee;#ffffff;#22d3ee"
                dur="0.7s"
                repeatCount="indefinite"
              />
            )}
            {isScrollUp && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 1.5; 0 -2; 0 1.5"
                dur="0.7s"
                repeatCount="indefinite"
              />
            )}
            {isScrollDown && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 -1.5; 0 2; 0 -1.5"
                dur="0.7s"
                repeatCount="indefinite"
              />
            )}
          </rect>
        </g>
      </svg>
    </div>
  );
};

/**
 * Interactive Direct In-Game Spotlight Tutorial Overlay
 * - Dims & blurs everything OUTSIDE the spotlight cutouts (pointer-events-none so real gameplay works through the cutout!)
 * - Draws a crisp glowing pulse ring around the live 3D object
 * - Docks a slim instruction banner strictly along the safest screen perimeter (top/bottom edge)
 *   using exact circle-vs-rect collision scoring so it NEVER covers the map, targets, arrows, or player character
 */
export const InGameSpotlightTutorial: React.FC<InGameSpotlightProps> = ({
  spotlights,
  guideArrow,
  avoidZones = [],
  preferredDock = 'top',
  viewportWidth,
  viewportHeight,
  gesture,
  title,
  subtitle,
  stepIndex,
  totalSteps,
  accent = 'emerald',
  dimBackground = true,
  onSkip,
}) => {
  const palette = ACCENT_MAP[accent];
  const primary = spotlights[0] ?? {
    x: viewportWidth * 0.5,
    y: viewportHeight * 0.5,
    r: 84,
  };

  // Build radial spotlight mask(s) so the live 3D target stays crystal-clear while surrounding area is blurred & dimmed
  const maskStyle: React.CSSProperties = (() => {
    if (!dimBackground || spotlights.length === 0) return {};
    const gradients = spotlights.map(
      (s) =>
        `radial-gradient(circle ${Math.round(s.r)}px at ${Math.round(s.x)}px ${Math.round(
          s.y
        )}px, transparent 0%, transparent 78%, rgba(0,0,0,0.58) 91%, black 100%)`
    );
    const joined = gradients.join(', ');
    if (spotlights.length === 1) {
      return {
        maskImage: joined,
        WebkitMaskImage: joined,
      };
    }
    return {
      maskImage: joined,
      WebkitMaskImage: joined,
      maskComposite: 'intersect',
      WebkitMaskComposite: 'source-in',
    };
  })();

  // Slim perimeter-docked card dimensions so it NEVER encroaches on the central map or player character
  const cardW = Math.min(352, Math.max(256, viewportWidth - 32));
  const cardH = 88;
  const marginX = 16;
  const rightSafe = viewportWidth > 540 ? 48 : 16; // Extra room for right-edge gauges (e.g. Ocean depth meter)
  const topSafe = 62;
  const bottomSafe = 16;

  // Collect every forbidden circle: all spotlights + sampled guideArrow points + explicit avoidZones
  const forbidden: Array<{ x: number; y: number; r: number }> = [
    ...spotlights.map((s) => ({ x: s.x, y: s.y, r: s.r + 22 })),
    ...avoidZones,
  ];
  if (guideArrow) {
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      forbidden.push({
        x: guideArrow.fromX + (guideArrow.toX - guideArrow.fromX) * t,
        y: guideArrow.fromY + (guideArrow.toY - guideArrow.fromY) * t,
        r: 22,
      });
    }
  }

  // Strictly outer-edge dock candidates (never floating over the middle of the map/arena!)
  const candidates: Array<{
    x: number;
    y: number;
    edge: 'top' | 'bottom';
    basePenalty: number;
  }> = [
    {
      x: Math.max(marginX, Math.min(viewportWidth - cardW - rightSafe, (viewportWidth - cardW) * 0.5)),
      y: topSafe,
      edge: 'top',
      basePenalty: preferredDock === 'top' ? 0 : 28,
    },
    {
      x: marginX,
      y: topSafe,
      edge: 'top',
      basePenalty: preferredDock === 'top' ? 14 : 36,
    },
    {
      x: Math.max(marginX, viewportWidth - cardW - rightSafe),
      y: topSafe,
      edge: 'top',
      basePenalty: preferredDock === 'top' ? 14 : 36,
    },
    {
      x: marginX,
      y: Math.max(topSafe, viewportHeight - cardH - bottomSafe),
      edge: 'bottom',
      basePenalty: preferredDock === 'bottom' ? 8 : 30,
    },
    {
      x: Math.max(marginX, viewportWidth - cardW - rightSafe),
      y: Math.max(topSafe, viewportHeight - cardH - bottomSafe),
      edge: 'bottom',
      basePenalty: preferredDock === 'bottom' ? 8 : 30,
    },
    {
      x: Math.max(marginX, Math.min(viewportWidth - cardW - rightSafe, (viewportWidth - cardW) * 0.5)),
      y: Math.max(topSafe, viewportHeight - cardH - bottomSafe),
      edge: 'bottom',
      basePenalty: preferredDock === 'bottom' ? 0 : 44,
    },
  ];

  // Score each edge candidate against every forbidden circle (exact circle-to-rect distance)
  let best = candidates[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    let score = cand.basePenalty;
    const x1 = cand.x;
    const y1 = cand.y;
    const x2 = cand.x + cardW;
    const y2 = cand.y + cardH;

    for (const z of forbidden) {
      const nearestX = Math.max(x1, Math.min(z.x, x2));
      const nearestY = Math.max(y1, Math.min(z.y, y2));
      const d = Math.hypot(z.x - nearestX, z.y - nearestY);
      if (d < z.r) {
        score += 10000 + (z.r - d) * 60;
      } else if (d < z.r + 24) {
        score += (z.r + 24 - d) * 2;
      }
    }

    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  const cardX = best.x;
  const cardY = best.y;

  // Subtle connector arrow from the nearest point on the docked card's facing edge to the primary spotlight ring
  const anchorX = Math.max(cardX + 28, Math.min(cardX + cardW - 28, primary.x));
  const fromPt =
    best.edge === 'top'
      ? { x: anchorX, y: cardY + cardH }
      : { x: anchorX, y: cardY };

  const dx = primary.x - fromPt.x;
  const dy = primary.y - fromPt.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toX = primary.x - (dx / dist) * (primary.r + 8);
  const toY = primary.y - (dy / dist) * (primary.r + 8);
  const showConnector = dist > primary.r + 28;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden select-none">
      {/* Blurred + dimmed backdrop with crystal-clear circular cutout(s) */}
      {dimBackground && (
        <div
          className="absolute inset-0 bg-slate-950/70 backdrop-blur-[5px] transition-opacity duration-200"
          style={maskStyle}
        />
      )}

      {/* Glowing spotlight ring(s), guide path & subtle pointer arrow */}
      <svg
        width={viewportWidth}
        height={viewportHeight}
        viewBox={`0 0 ${Math.max(1, viewportWidth)} ${Math.max(1, viewportHeight)}`}
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <marker
            id={`tut-arrow-${accent}`}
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

        {/* Optional drag/swim guide arrow between 2 world points */}
        {guideArrow && (
          <g>
            <line
              x1={guideArrow.fromX}
              y1={guideArrow.fromY}
              x2={guideArrow.toX}
              y2={guideArrow.toY}
              stroke={palette.arrow}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="10 8"
              markerEnd={`url(#tut-arrow-${accent})`}
            >
              <animate
                attributeName="stroke-dashoffset"
                from="36"
                to="0"
                dur="1s"
                repeatCount="indefinite"
              />
            </line>
          </g>
        )}

        {/* Spotlight rings */}
        {spotlights.map((s, idx) => {
          const ringColor = s.color ?? palette.ring;
          return (
            <g key={idx}>
              {/* Outer pulsing halo */}
              <circle
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="none"
                stroke={ringColor}
                strokeWidth="3"
                opacity="0.7"
              >
                <animate
                  attributeName="r"
                  values={`${s.r - 2}; ${s.r + 14}`}
                  dur="1.35s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.8; 0"
                  dur="1.35s"
                  repeatCount="indefinite"
                />
              </circle>
              {/* Crisp solid inner ring */}
              <circle
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="none"
                stroke={ringColor}
                strokeWidth="2.8"
                strokeDasharray={idx === 0 ? 'none' : '8 6'}
              />
            </g>
          );
        })}

        {/* Subtle dashed pointer arrow from edge-docked card to primary target */}
        {showConnector && (
          <line
            x1={fromPt.x}
            y1={fromPt.y}
            x2={toX}
            y2={toY}
            stroke={palette.arrow}
            strokeWidth="2.2"
            strokeDasharray="6 5"
            strokeLinecap="round"
            opacity="0.82"
            markerEnd={`url(#tut-arrow-${accent})`}
          />
        )}
      </svg>

      {/* Compact perimeter-docked dark high-contrast instruction banner (never covers map or character) */}
      <div
        style={{
          left: Math.round(cardX),
          top: Math.round(cardY),
          width: Math.round(cardW),
        }}
        className={`absolute rounded-2xl bg-[#0b1120] border-2 ${palette.border} shadow-[0_14px_40px_rgba(0,0,0,0.85)] ring-1 ring-white/15 px-3 py-2 transition-[left,top] duration-200 ease-out`}
      >
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-slate-800/90 border border-white/15 shadow-inner p-0.5 shrink-0">
            <AnimatedMouseIcon gesture={gesture} accentColor={palette.mouseAccent} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className={`text-[10px] font-extrabold tracking-wide uppercase px-1.5 py-0.5 rounded ${palette.stepBadge}`}
              >
                Bước {stepIndex}/{totalSteps}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    suppressMouseTutorialsPermanently();
                    onSkip();
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto text-[10px] font-bold text-slate-300 hover:text-white transition-colors cursor-pointer px-1.5 py-0.5 rounded border border-white/15 bg-white/5 hover:bg-white/15 leading-none whitespace-nowrap"
                >
                  Không nhắc lại
                </button>
                <button
                  type="button"
                  onClick={onSkip}
                  onPointerDown={(e) => e.stopPropagation()}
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
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Brief celebratory non-blocking toast docked cleanly right beneath the top HUD bar.
 */
export const TutorialCompleteToast: React.FC<{
  message: string;
  accent?: TutorialAccent;
}> = ({ message, accent = 'emerald' }) => {
  const palette = ACCENT_MAP[accent];
  return (
    <div className="pointer-events-none absolute top-[62px] left-1/2 -translate-x-1/2 z-30">
      <div
        className={`px-4 py-1.5 rounded-xl bg-[#0b1120] border-2 ${palette.border} ring-1 ring-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.8)] text-xs sm:text-sm font-black text-white whitespace-nowrap`}
      >
        {message}
      </div>
    </div>
  );
};
