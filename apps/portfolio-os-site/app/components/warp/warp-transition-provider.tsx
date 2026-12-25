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
import { Box, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useBlocker, useNavigate } from 'react-router';

import type { BootEnterTransitionContext } from '@jc/boot-loader';
import { useEnhancedTheme } from '@jc/themes';

import {
  BootWarpController,
  resolveWarpMode,
  type WarpMode,
  type WarpPhase,
} from './boot-warp-controller';
import {
  RebootController,
  type RebootLocationState,
  type RebootPhase,
  shouldInterceptReboot,
} from './reboot-controller';
import { RebootOverlay } from './reboot-overlay';
import { pickQuality, WarpStarfieldScene } from './warp-starfield';
import { getRebootScript } from '../../data/themed-data/themed-reboot-script';
import { getScrambleCharacters } from '../../data/themed-data/themed-scramble-characters';

export interface BootWarpLocationState {
  bootWarp?: boolean;
}

interface WarpTransitionContextValue {
  phase: WarpPhase;
  rebootPhase: RebootPhase;
  startBootWarp: (context: BootEnterTransitionContext) => void;
  /** Resolves once the HUD under `container` has been revealed. */
  arriveHud: (container: HTMLElement) => Promise<void>;
  startReboot: () => void;
  /** Resolves once the boot screen under `bootRoot` has powered on. */
  arriveBoot: (bootRoot: HTMLElement) => Promise<void>;
}

const WarpTransitionContext = createContext<WarpTransitionContextValue>({
  phase: 'idle',
  rebootPhase: 'idle',
  startBootWarp: () => undefined,
  arriveHud: () => Promise.resolve(),
  startReboot: () => undefined,
  arriveBoot: () => Promise.resolve(),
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

const REBOOT_SKIPPABLE: readonly RebootPhase[] = [
  'shutdown',
  'off',
  'bios',
  'poweron',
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
  const { currentThemeId } = useEnhancedTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const [rebootPhase, setRebootPhase] = useState<RebootPhase>('idle');
  const [rebootMode, setRebootMode] = useState<WarpMode>('full');
  const rebootRef = useRef<RebootController | null>(null);
  const rebootBackdropRef = useRef<HTMLDivElement>(null);
  const blackoutRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const rebootScript = useMemo(
    () => getRebootScript(currentThemeId),
    [currentThemeId]
  );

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
      if (rebootRef.current?.running) return;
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

  const startReboot = useCallback(() => {
    const backdrop = rebootBackdropRef.current;
    const blackout = blackoutRef.current;
    const dot = dotRef.current;
    const navigateBoot = () =>
      navigate('/', {
        state: { reboot: true } satisfies RebootLocationState,
      });
    if (!backdrop || !blackout || !dot) {
      navigateBoot();
      return;
    }
    if (rebootRef.current?.running) return;
    const warp = controllerRef.current;
    if (warp && warp.phase !== 'idle' && warp.phase !== 'done') return;
    rebootRef.current?.dispose();

    const mode = resolveWarpMode(
      isDesktop ? 'desktop' : 'tablet',
      prefersReducedMotion()
    );
    setRebootMode(mode);
    const controller = new RebootController({
      mode,
      screen: document.querySelector<HTMLElement>('[data-reboot-screen]'),
      backdrop,
      blackout,
      dot,
      navigateBoot,
      onPhase: setRebootPhase,
    });
    rebootRef.current = controller;
    controller.start();
  }, [navigate, isDesktop]);

  const arriveBoot = useCallback(
    (bootRoot: HTMLElement) =>
      rebootRef.current?.arriveBoot(bootRoot) ?? Promise.resolve(),
    []
  );

  // BootText calls back inside its gsap context; timelines created there are
  // reverted when the log unmounts, so step outside it first.
  const completeShutdown = useCallback(
    () => queueMicrotask(() => rebootRef.current?.completeShutdown()),
    []
  );

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    shouldInterceptReboot(
      currentLocation,
      nextLocation,
      Boolean(rebootRef.current?.running)
    )
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    blocker.reset();
    startReboot();
  }, [blocker, startReboot]);

  const isSkippable =
    SKIPPABLE.includes(phase) || REBOOT_SKIPPABLE.includes(rebootPhase);

  useEffect(() => {
    if (!isSkippable) return;
    const skip = () => {
      controllerRef.current?.skip();
      rebootRef.current?.skip();
    };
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

  useEffect(
    () => () => {
      controllerRef.current?.dispose();
      rebootRef.current?.dispose();
    },
    []
  );

  const value = useMemo(
    () => ({
      phase,
      rebootPhase,
      startBootWarp,
      arriveHud,
      startReboot,
      arriveBoot,
    }),
    [phase, rebootPhase, startBootWarp, arriveHud, startReboot, arriveBoot]
  );

  const rebooting = rebootPhase !== 'idle' && rebootPhase !== 'done';
  const coversPage =
    (phase !== 'idle' && phase !== 'hud' && phase !== 'done') || rebooting;
  const warpCoversPage = coversPage && !rebooting;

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
          zIndex: warpCoversPage ? 1999 : 0,
          visibility: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
          bgcolor: '#03040a',
        }}
      />

      <Box
        ref={rebootBackdropRef}
        className="RebootTransition--backdrop"
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          visibility: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
          bgcolor: '#000',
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

        <RebootOverlay
          phase={rebootPhase}
          mode={rebootMode}
          script={rebootScript}
          scrambleCharSet={getScrambleCharacters(currentThemeId)}
          blackoutRef={blackoutRef}
          dotRef={dotRef}
          onShutdownLogged={completeShutdown}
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
