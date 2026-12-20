import { useEffect, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';

import { BootText, type BootMessage } from '@jc/boot-loader';

import { VOID } from '../palette';
import { CRAWL_MS, OPENER_MS, OpeningCrawl } from './opening-crawl';

export const BOOT_LINES: BootMessage[] = [
  'TERN // CARTOGRAPHER DRONE',
  'cold start ... ok',
  'hull integrity ... 98%',
  'signal array ... calibrated',
  'charting core ... ok',
];
export const SIGNAL_LINE = '[ faint signal detected ]';

/** Hold on the signal line before handing over to the warp-in. */
export const HOLD_MS = 900;
export const FADE_MS = 600;
/** Hand over even if the typing timeline stalls (e.g. a backgrounded tab pauses rAF). */
export const BOOT_MAX_MS = 12000;

const SCRAMBLE_CHARS = '!<>-_\\/[]{}=+*^?#░▒▓01';

type Phase = 'opener' | 'crawl' | 'boot';

interface BootOverlayProps {
  reducedMotion: boolean;
  /** Play the opening crawl before the boot readout (first visit only). */
  crawl: boolean;
  /** Called when the overlay starts fading, so the scene can warp in underneath it. */
  onDone: (crawlWatched: boolean) => void;
}

export const BootOverlay = ({
  reducedMotion,
  crawl,
  onDone,
}: BootOverlayProps) => {
  const playCrawl = crawl && !reducedMotion;
  const [phase, setPhase] = useState<Phase>(playCrawl ? 'opener' : 'boot');
  const [signal, setSignal] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(reducedMotion);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const finished = useRef(false);
  const crawlWatched = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setLeaving(true);
    doneRef.current(crawlWatched.current);
  };

  useEffect(() => {
    if (reducedMotion) {
      finish();
      return;
    }
    const bootAt = playCrawl ? OPENER_MS + CRAWL_MS : 0;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    if (playCrawl) {
      timers.push(setTimeout(() => setPhase('crawl'), OPENER_MS));
      timers.push(
        setTimeout(() => {
          crawlWatched.current = true;
          setPhase('boot');
        }, bootAt)
      );
    }
    timers.push(setTimeout(finish, bootAt + BOOT_MAX_MS));
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, [reducedMotion, playCrawl]);

  useEffect(() => {
    if (!signal) return;
    const timer = setTimeout(finish, HOLD_MS);
    return () => clearTimeout(timer);
  }, [signal]);

  useEffect(() => {
    if (!leaving || gone) return;
    const timer = setTimeout(() => setGone(true), FADE_MS);
    return () => clearTimeout(timer);
  }, [leaving, gone]);

  if (gone) return null;

  return (
    <Box
      data-testid="boot-overlay"
      data-phase={phase}
      aria-hidden="true"
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        display: 'grid',
        placeItems: 'center',
        background: '#000',
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-in`,
        '@keyframes bootFlicker': {
          '0%': { opacity: 0 },
          '30%': { opacity: 1 },
          '45%': { opacity: 0.4 },
          '100%': { opacity: 1 },
        },
        '@keyframes bootPulse': {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.35 },
        },
      }}
    >
      {phase === 'boot' ? (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            // Faint CRT scanlines.
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(127,227,255,0.035) 0 1px, transparent 1px 3px)',
          }}
        >
          <Box
            sx={{
              width: 'min(88vw, 480px)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <BootText
              bootMessages={BOOT_LINES}
              lineDelay={0.1875}
              cursorChar="█"
              scrambleChars={8}
              scrambleDuration={0.375}
              charDelay={0.0225}
              scrambleCharSet={SCRAMBLE_CHARS}
              textColor={VOID.ink}
              autoScroll={false}
              flex={0}
              onComplete={() => setSignal(true)}
            />
            <Typography
              component="p"
              sx={{
                m: 0,
                px: 3,
                minHeight: '1.6em',
                color: VOID.signal,
                letterSpacing: '0.08em',
                visibility: signal ? 'visible' : 'hidden',
                animation: signal
                  ? 'bootFlicker 220ms steps(4), bootPulse 1.2s 220ms ease-in-out infinite'
                  : 'none',
              }}
            >
              {SIGNAL_LINE}
            </Typography>
          </Box>
        </Box>
      ) : (
        <OpeningCrawl phase={phase} />
      )}
      <Typography
        variant="overline"
        sx={{
          position: 'absolute',
          top: 16,
          right: 20,
          color: VOID.dim,
          opacity: 0.6,
        }}
      >
        Press any key to skip
      </Typography>
    </Box>
  );
};
