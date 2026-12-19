import { type PointerEvent, useRef } from 'react';
import { Box, type BoxProps } from '@mui/material';

import {
  interpolate,
  prefersReducedMotion,
  useEnergyTrail,
} from './use-energy-trail';

/** Pointer influence radius, in grid cells. */
const RADIUS = 1.6;

type DotMatrixProps = Omit<BoxProps, 'color'> & {
  columns: number;
  rows: number;
  gap?: number;
  dot?: number;
  color: string;
  /** Colour dots glow towards while energised. */
  glow: string;
};

/**
 * Decorative dot grid. Hovering energises dots near the pointer (and along its path),
 * and the energy decays each frame, leaving a fading trail behind the cursor.
 */
export const DotMatrix = ({
  columns,
  rows,
  gap = 14,
  dot = 3,
  color,
  glow,
  sx,
  ...props
}: DotMatrixProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const { register, bump, start } = useEnergyTrail(columns * rows);

  const energise = (cx: number, cy: number) => {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const distance = Math.hypot(col + 0.5 - cx, row + 0.5 - cy);
        if (distance <= RADIUS)
          bump(row * columns + col, 1 - distance / RADIUS);
      }
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const point = {
      x: ((event.clientX - rect.left) / rect.width) * columns,
      y: ((event.clientY - rect.top) / rect.height) * rows,
    };
    interpolate(lastPoint.current ?? point, point, 0.35, energise);
    lastPoint.current = point;
    start();
  };

  return (
    <Box
      ref={rootRef}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        lastPoint.current = null;
      }}
      sx={[
        {
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, ${gap}px)`,
          gridAutoRows: `${gap}px`,
          flexShrink: 0,
          placeItems: 'center',
          touchAction: 'pan-y',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...props}
    >
      {Array.from({ length: columns * rows }, (_, i) => (
        <Box
          key={i}
          component="span"
          ref={register(i)}
          sx={{
            '--e': 0,
            width: dot * 2,
            height: dot * 2,
            borderRadius: '50%',
            backgroundColor: `color-mix(in srgb, ${glow} calc(var(--e) * 100%), ${color})`,
            transform: 'scale(calc(1 + var(--e) * 1.3))',
            boxShadow: `0 0 calc(var(--e) * ${dot * 3}px) calc(var(--e) * ${
              dot * 0.6
            }px) color-mix(in srgb, ${glow} calc(var(--e) * 70%), transparent)`,
            willChange: 'transform',
          }}
        />
      ))}
    </Box>
  );
};
