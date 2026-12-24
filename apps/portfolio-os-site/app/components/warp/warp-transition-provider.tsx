import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { useNavigate } from 'react-router';

import type { BootEnterTransitionContext } from '@jc/boot-loader';

import {
  BootWarpController,
  resolveWarpMode,
  type WarpPhase,
} from './boot-warp-controller';
import { pickQuality, WarpStarfieldScene } from './warp-starfield';

export interface BootWarpLocationState {
  bootWarp?: boolean;
}

interface WarpTransitionContextValue {
  phase: WarpPhase;
  startBootWarp: (context: BootEnterTransitionContext) => void;
  /** Resolves once the HUD under `container` has been revealed. */
  arriveHud: (container: HTMLElement) => Promise<void>;
}

const WarpTransitionContext = createContext<WarpTransitionContextValue>({
  phase: 'idle',
  startBootWarp: () => undefined,
  arriveHud: () => Promise.resolve(),
});

export const useWarpTransition = () => useContext(WarpTransitionContext);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const SKIPPABLE: readonly WarpPhase[] = [
  'fill',
  'tunnel',
  'lock',
  'jump',
  'hud',
];

export const WarpTransitionProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const [phase, setPhase] = useState<WarpPhase>('idle');
  const [countdown, setCountdown] = useState<number | null>(null);
  const controllerRef = useRef<BootWarpController | null>(null);
  const torusHostRef = useRef<HTMLDivElement>(null);
  const starfieldLayerRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);

  const startBootWarp = useCallback(
    ({ torus, bootRoot, layout }: BootEnterTransitionContext) => {
      const torusHost = torusHostRef.current;
      const starfieldLayer = starfieldLayerRef.current;
      const flash = flashRef.current;
      if (!torusHost || !starfieldLayer || !flash) {
        navigate('/home');
        return;
      }
      const current = controllerRef.current;
      if (current && current.phase !== 'done') return;
      current?.dispose();

      const controller = new BootWarpController({
        mode: resolveWarpMode(layout, prefersReducedMotion()),
        torus,
        bootRoot,
        torusHost,
        starfieldLayer,
        flash,
        createStarfield: (canvas, background) =>
          WarpStarfieldScene.create(canvas, {
            quality: pickQuality(),
            background,
          }),
        backdropColor: theme.palette.background.default,
        navigateHome: () =>
          navigate('/home', {
            state: { bootWarp: true } satisfies BootWarpLocationState,
          }),
        onPhase: setPhase,
        onCountdown: setCountdown,
      });
      controllerRef.current = controller;
      controller.start();
    },
    [navigate, theme]
  );

  const arriveHud = useCallback(
    (container: HTMLElement) =>
      controllerRef.current?.arrive(container) ?? Promise.resolve(),
    []
  );

  const isSkippable = SKIPPABLE.includes(phase);

  useEffect(() => {
    if (!isSkippable) return;
    const skip = () => controllerRef.current?.skip();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') skip();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', skip);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', skip);
    };
  }, [isSkippable]);

  useEffect(() => () => controllerRef.current?.dispose(), []);

  const value = useMemo(
    () => ({ phase, startBootWarp, arriveHud }),
    [phase, startBootWarp, arriveHud]
  );

  const coversPage = phase !== 'idle' && phase !== 'hud' && phase !== 'done';

  return (
    <WarpTransitionContext.Provider value={value}>
      {/* Sits right behind the torus while the overlay covers the page, then
          drops under the page so the /home HUD assembles on top of the warp. */}
      <Box
        ref={starfieldLayerRef}
        className="WarpTransition--starfield"
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: coversPage ? 1999 : 0,
          visibility: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
          bgcolor: '#03040a',
        }}
      />

      {children}

      <Box
        className="WarpTransition--overlay"
        aria-hidden={!coversPage}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 2000,
          pointerEvents: coversPage ? 'auto' : 'none',
          cursor: coversPage ? 'pointer' : undefined,
        }}
      >
        <Box
          ref={torusHostRef}
          className="WarpTransition--torus"
          sx={{
            position: 'fixed',
            visibility: 'hidden',
            opacity: 0,
            overflow: 'hidden',
            '& canvas': { display: 'block' },
          }}
        />

        {countdown !== null && (
          <Typography
            key={countdown}
            variant="display"
            color="primary"
            role="status"
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              fontSize: { xs: '4rem', md: '7rem' },
              letterSpacing: countdown === 0 ? '0.5em' : undefined,
              textShadow: (theme) => `0 0 24px ${theme.palette.primary.main}`,
              animation: 'warpCountdown 0.45s ease-out both',
              '@keyframes warpCountdown': {
                from: {
                  opacity: 0,
                  transform: 'translate(-50%, -50%) scale(1.8)',
                },
                to: { opacity: 0.85, transform: 'translate(-50%, -50%)' },
              },
            }}
          >
            {countdown === 0 ? 'LOCK' : countdown}
          </Typography>
        )}

        <Box
          ref={flashRef}
          className="WarpTransition--flash"
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            pointerEvents: 'none',
            background: (theme) =>
              `radial-gradient(circle at 50% 50%, #fff 0%, ${theme.palette.primary.light} 35%, transparent 75%)`,
          }}
        />

        {coversPage && (
          <Typography
            variant="caption"
            color="primary"
            sx={{ position: 'absolute', right: 16, bottom: 12, opacity: 0.7 }}
          >
            Click or press Esc to skip
          </Typography>
        )}
      </Box>
    </WarpTransitionContext.Provider>
  );
};
