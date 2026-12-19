import { type PointerEvent, type SVGProps, useRef } from 'react';
import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';

import { prefersReducedMotion, useEnergyTrail } from './use-energy-trail';

const decorative = {
  'aria-hidden': true,
  focusable: false,
} as const;

/** Hover effects only where hovering exists and motion is welcome. */
const HOVER =
  '@media (hover: hover) and (prefers-reduced-motion: no-preference)';
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
/** Fast in, slow out: the slow return is the residual "afterglow". */
const settle = (props: string) =>
  `${props
    .split(',')
    .map((p) => `${p.trim()} 900ms ${EASE_OUT}`)
    .join(', ')}`;

const svgSx = { display: 'block', flexShrink: 0, overflow: 'visible' } as const;
const part = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

type MarkProps = { size?: number | string; color: string; glow: string } & Omit<
  SVGProps<SVGSVGElement>,
  'color'
>;

const REG_CORNERS = [
  { d: 'M2 10V2h8', shift: 'translate(3px, 3px)' },
  { d: 'M30 2h8v8', shift: 'translate(-3px, 3px)' },
  { d: 'M38 22v8h-8', shift: 'translate(-3px, -3px)' },
  { d: 'M10 30H2v-8', shift: 'translate(3px, -3px)' },
];

export const RegistrationMark = ({
  size = 36,
  color,
  glow,
  ...props
}: MarkProps) => (
  <Box
    component="svg"
    viewBox="0 0 40 32"
    sx={{
      ...svgSx,
      width: size,
      height: 'auto',
      '& path': { ...part, transition: settle('transform, stroke') },
      [HOVER]: {
        '&:hover path': { stroke: glow, transitionDuration: '180ms' },
        ...Object.fromEntries(
          REG_CORNERS.map((corner, i) => [
            `&:hover .corner-${i}`,
            { transform: corner.shift },
          ])
        ),
        '&:hover .plus': { transform: 'rotate(90deg) scale(1.15)' },
      },
    }}
    {...decorative}
    {...(props as object)}
  >
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="square">
      {REG_CORNERS.map((corner, i) => (
        <path key={corner.d} className={`corner-${i}`} d={corner.d} />
      ))}
      <path className="plus" d="M20 10v12M14 16h12" />
    </g>
  </Box>
);

const ping = keyframes`
  from { transform: scale(0.8); opacity: 0.9; }
  to { transform: scale(1.9); opacity: 0; }
`;

const CROSS_TICKS = [
  { d: 'M16 1v8', shift: 'translateY(3px)' },
  { d: 'M31 16h-8', shift: 'translateX(-3px)' },
  { d: 'M16 31v-8', shift: 'translateY(-3px)' },
  { d: 'M1 16h8', shift: 'translateX(3px)' },
];

export const Crosshair = ({ size = 32, color, glow, ...props }: MarkProps) => (
  <Box
    component="svg"
    viewBox="0 0 32 32"
    sx={{
      ...svgSx,
      width: size,
      height: size,
      '& .ring, & .tick': { ...part, transition: settle('transform, stroke') },
      '& .echo': { ...part, opacity: 0 },
      [HOVER]: {
        '&:hover .ring, &:hover .tick': {
          stroke: glow,
          transitionDuration: '180ms',
        },
        '&:hover .ring': { transform: 'scale(0.78) rotate(45deg)' },
        ...Object.fromEntries(
          CROSS_TICKS.map((tick, i) => [
            `&:hover .tick-${i}`,
            { transform: tick.shift },
          ])
        ),
        '&:hover .echo': { animation: `${ping} 900ms ${EASE_OUT}` },
      },
    }}
    {...decorative}
    {...(props as object)}
  >
    <g fill="none" stroke={color} strokeWidth={2}>
      <circle
        className="echo"
        cx={16}
        cy={16}
        r={9}
        stroke={glow}
        strokeWidth={1}
      />
      <circle className="ring" cx={16} cy={16} r={9} strokeDasharray="12.1 2" />
      {CROSS_TICKS.map((tick, i) => (
        <path key={tick.d} className={`tick tick-${i}`} d={tick.d} />
      ))}
      <path d="M16 13v6M13 16h6" strokeWidth={1.5} />
    </g>
  </Box>
);

// Deterministic bar widths so server and client markup match.
const BAR_PATTERN = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1,
  2, 1, 1, 3, 1, 2,
];
const SCAN_MS = 650;

const barFlash = (color: string, glow: string) => keyframes`
  0% { fill: ${color}; transform: scaleY(1); }
  12% { fill: ${glow}; transform: scaleY(1.22); }
  100% { fill: ${color}; transform: scaleY(1); }
`;

const scan = keyframes`
  0% { transform: translateX(0); opacity: 0; }
  8% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateX(calc(var(--span) * 1px)); opacity: 0; }
`;

export const Barcode = ({
  width = 120,
  height = 30,
  color,
  glow,
  ...props
}: Omit<MarkProps, 'size'> & {
  width?: number | string;
  height?: number | string;
}) => {
  let x = 0;
  const bars = BAR_PATTERN.map((barWidth, i) => {
    const bar = i % 2 === 0 ? { x, width: barWidth } : null;
    x += barWidth + (i % 2 === 0 ? 0 : 1);
    return bar;
  }).filter((bar): bar is { x: number; width: number } => bar !== null);

  return (
    <Box
      component="svg"
      viewBox={`0 0 ${x} 20`}
      preserveAspectRatio="none"
      sx={{
        ...svgSx,
        width,
        height,
        '--span': x,
        '& rect.bar': part,
        '& .beam': { opacity: 0 },
        [HOVER]: {
          '&:hover rect.bar': {
            animation: `${barFlash(color, glow)} 700ms ${EASE_OUT} both`,
            animationDelay: 'calc(var(--at) * 1ms)',
          },
          '&:hover .beam': { animation: `${scan} ${SCAN_MS}ms linear` },
        },
      }}
      {...decorative}
      {...(props as object)}
    >
      {bars.map((bar) => (
        <rect
          key={bar.x}
          className="bar"
          x={bar.x}
          width={bar.width}
          height={20}
          fill={color}
          style={{ '--at': Math.round((bar.x / x) * SCAN_MS * 0.85) } as object}
        />
      ))}
      <rect
        className="beam"
        x={-1}
        y={-2}
        width={1.5}
        height={24}
        fill={glow}
      />
    </Box>
  );
};

const TICK_RADIUS = 2.5;

export const TickScale = ({
  color,
  glow,
  ticks = 41,
  lit = 0,
  onActivate,
}: {
  color: string;
  glow: string;
  ticks?: number;
  /** Number of major ticks (from the left) held in the glow colour. */
  lit?: number;
  onActivate?: () => void;
}) => {
  const span = 400;
  const step = span / (ticks - 1);
  const center = span / 2;
  const rootRef = useRef<SVGSVGElement>(null);
  const lastIndex = useRef<number | null>(null);
  const { register, bump, start } = useEnergyTrail(ticks);

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const svg = rootRef.current;
    if (!svg || prefersReducedMotion()) return;
    const rect = svg.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    );
    svg.style.setProperty('--px', ratio.toFixed(4));
    const index = ratio * (ticks - 1);
    const from = lastIndex.current ?? index;
    const [lo, hi] = from < index ? [from, index] : [index, from];
    for (
      let i = Math.floor(lo - TICK_RADIUS);
      i <= Math.ceil(hi + TICK_RADIUS);
      i++
    ) {
      const nearest = Math.min(Math.max(i, lo), hi);
      const distance = Math.abs(i - nearest);
      if (distance <= TICK_RADIUS) bump(i, 1 - distance / TICK_RADIUS);
    }
    lastIndex.current = index;
    start();
  };

  return (
    <Box
      component="svg"
      ref={rootRef}
      viewBox={`0 0 ${span} 24`}
      preserveAspectRatio="none"
      onPointerEnter={onActivate}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        lastIndex.current = null;
        rootRef.current?.style.setProperty('--px', '0.5');
      }}
      sx={{
        ...svgSx,
        '--px': 0.5,
        width: '100%',
        height: '100%',
        pointerEvents: 'auto',
        '& line': {
          '--e': 0,
          transformBox: 'fill-box',
          transformOrigin: 'bottom',
          transform: 'scaleY(calc(1 + var(--e) * 0.9))',
          stroke: `color-mix(in srgb, ${glow} calc(var(--e) * 100%), ${color})`,
        },
        '& line.lit': { stroke: glow },
        '& .chevron': {
          transform: `translateX(calc((var(--px) - 0.5) * ${span}px))`,
          transition: `transform 900ms ${EASE_OUT}, stroke 900ms ${EASE_OUT}`,
        },
        [HOVER]: {
          '&:hover .chevron': {
            stroke: glow,
            transitionDuration: '450ms, 180ms',
          },
        },
      }}
      {...decorative}
    >
      <g stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        {Array.from({ length: ticks }, (_, i) => {
          const tx = i * step;
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              ref={register(i)}
              className={major && i / 5 < lit ? 'lit' : undefined}
              x1={tx}
              x2={tx}
              y1={major ? 4 : 8}
              y2={major ? 16 : 13}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </g>
      <path
        className="chevron"
        d={`M${center - 6} 23L${center} 17L${center + 6} 23`}
        fill="none"
        stroke={color}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </Box>
  );
};
