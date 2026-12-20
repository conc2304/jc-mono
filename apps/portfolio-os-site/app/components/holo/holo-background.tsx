import { Box, useMediaQuery } from '@mui/material';

import { GradientShader } from '@jc/ui-components';

import { HOLO_BASE, HOLO_STOPS, holoConic } from './holo-palette';

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.35"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>'
)}")`;

const layer = { position: 'absolute', pointerEvents: 'none' } as const;

/** Holographic-foil backdrop for the Signal 404 theme: WebGL gradient shader (cursor-reactive), grain and one ring. */
export const HoloBackground = ({ mode }: { mode: 'light' | 'dark' }) => {
  const dark = mode === 'dark';
  const base = HOLO_BASE[mode];
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  return (
    <Box
      aria-hidden="true"
      className="HoloBackground--root"
      sx={{ ...layer, inset: 0, overflow: 'hidden', bgcolor: base }}
    >
      <GradientShader
        className="HoloBackground--shader"
        colors={[...HOLO_STOPS]}
        angle={135}
        scale={0.9}
        scrollSpeed={reducedMotion ? 0 : 0.03}
        brightness={dark ? 0.85 : 1}
        resolution={0.35}
        isBackground
        autoResize
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          imageRendering: 'auto',
          filter: 'saturate(1.25)',
        }}
      />
      <Box
        sx={{
          ...layer,
          right: '-6vmin',
          bottom: '-6vmin',
          width: '42vmin',
          height: '42vmin',
          borderRadius: '50%',
          background: holoConic(200),
          mask: 'radial-gradient(farthest-side, transparent calc(100% - 14px), #000 calc(100% - 13px))',
          opacity: 0.85,
        }}
      />
      <Box
        sx={{
          ...layer,
          inset: 0,
          backgroundImage: GRAIN,
          mixBlendMode: 'overlay',
          opacity: dark ? 0.22 : 0.3,
        }}
      />
      {dark && (
        <Box
          sx={{
            ...layer,
            inset: 0,
            background: `radial-gradient(ellipse at 50% 45%, transparent 50%, ${base}99 100%)`,
          }}
        />
      )}
    </Box>
  );
};
