import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';

import { track } from '../../analytics/events';
import { HOME_PATH } from '../not-found/home-button';
import { Terminal } from './console/terminal';
import { SYSTEMS } from './engine/content';
import { completions, suggest } from './engine/parser';
import { CurioHold } from './instruments/curio-hold';
import { SignalScope } from './instruments/signal-scope';
import { StarChart } from './instruments/star-chart';
import { BootOverlay } from './intro/boot-overlay';
import { createLabAnalytics } from './lab-analytics';
import { VOID, panelSx } from './palette';
import { SceneView } from './scene/scene-view';
import { useVoidGame } from './use-void-game';

import type { InstrumentTab } from './engine/types';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' && window.matchMedia(REDUCED_QUERY).matches
  );
  useEffect(() => {
    const query = window.matchMedia(REDUCED_QUERY);
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

const TABS: Array<{ id: InstrumentTab; label: string }> = [
  { id: 'scope', label: 'Signal scope' },
  { id: 'chart', label: 'Star chart' },
  { id: 'hold', label: 'Hold' },
];

/** Panels drift in after the warp-in starts; delays are relative to the boot overlay finishing. */
const arrive = (entered: boolean, delayMs: number, from: string) => ({
  opacity: entered ? 1 : 0,
  transform: entered ? 'none' : from,
  transition: `opacity 700ms ease-out ${delayMs}ms, transform 1000ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
});

const PROMPT_FOCUS_DELAY_MS = 1600;
const EXIT_DELAY_MS = 1200;
export const CRAWL_SEEN_KEY = 'void-lab-crawl-seen';

/** `/lab?intro` always replays the crawl. */
const readCrawlSeen = () => {
  try {
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).has('intro')) return false;
    return localStorage.getItem(CRAWL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

export const VoidLabPage = () => {
  const { state, submit, setTab, subscribe } = useVoidGame();
  const reducedMotion = usePrefersReducedMotion();
  const chips = useMemo(() => suggest(state), [state]);
  const [entered, setEntered] = useState(false);
  const [showCrawl] = useState(() => !readCrawlSeen());
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [analytics] = useState(createLabAnalytics);

  const handleSubmit = (text: string) => {
    analytics.command(text);
    submit(text);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribe((event, next) => {
      analytics.event(event, next);
      if (event.type !== 'exit') return;
      // Leave time to read the exit line before the route changes.
      timer = setTimeout(() => navigate(HOME_PATH), EXIT_DELAY_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [subscribe, navigate, analytics]);

  const handleBootDone = (crawlWatched: boolean) => {
    setEntered(true);
    track('lab_intro_complete', {
      crawl_shown: showCrawl && !reducedMotion,
      crawl_watched: crawlWatched,
    });
    if (!crawlWatched) return;
    try {
      localStorage.setItem(CRAWL_SEEN_KEY, '1');
    } catch {
      // Private mode: the crawl just plays again next visit.
    }
  };

  useEffect(() => {
    if (!entered) return;
    // Touch devices would pop the keyboard over the scene, so only focus with a fine pointer.
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const timer = setTimeout(
      () => inputRef.current?.focus({ preventScroll: true }),
      reducedMotion ? 0 : PROMPT_FOCUS_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [entered, reducedMotion]);

  return (
    <Box
      component="main"
      sx={{
        position: 'relative',
        zIndex: 1,
        height: '100dvh',
        overflow: 'hidden',
        color: VOID.ink,
        background: '#03040a',
      }}
    >
      <SceneView
        system={state.system}
        pulsarEpoch={state.pulsarEpoch}
        reducedMotion={reducedMotion}
        entered={entered}
        subscribe={subscribe}
      />
      <BootOverlay
        reducedMotion={reducedMotion}
        crawl={showCrawl}
        onDone={handleBootDone}
      />

      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gap: 'clamp(8px, 1.2vw, 16px)',
          p: 'clamp(8px, 1.2vw, 16px)',
          pointerEvents: 'none',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gridTemplateRows: 'auto minmax(0, 1fr) auto minmax(220px, 42dvh)',
          gridTemplateAreas: '"title" "." "panel" "console"',
          '& > *': { pointerEvents: 'auto' },
          '@media (min-width: 900px)': {
            gridTemplateColumns: 'minmax(0, 1fr) minmax(300px, 360px)',
            gridTemplateRows: 'auto minmax(0, 1fr) minmax(240px, 36dvh)',
            gridTemplateAreas: '"title panel" ". panel" "console panel"',
          },
        }}
      >
        <Box
          sx={{
            gridArea: 'title',
            pointerEvents: 'none !important',
            alignSelf: 'start',
            ...arrive(entered, 500, 'translateY(-12px)'),
          }}
        >
          <ButtonBase
            component={Link}
            to={HOME_PATH}
            onClick={() => analytics.exit('button', state)}
            sx={{
              mb: 1,
              px: 1.25,
              py: 0.5,
              pointerEvents: 'auto',
              fontSize: '0.7rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: VOID.dim,
              border: `1px solid ${VOID.edge}`,
              background: VOID.glass,
              backdropFilter: 'blur(6px)',
              transition: 'color 160ms, border-color 160ms',
              '&:hover': { color: VOID.ink, borderColor: VOID.accent },
              '&.Mui-focusVisible': { outline: `2px solid ${VOID.accent}` },
            }}
          >
            ← Exit to portfolio
          </ButtonBase>
          <Typography
            component="h1"
            variant="overline"
            sx={{ color: VOID.dim, letterSpacing: '0.3em', lineHeight: 1.4 }}
          >
            Cartographer of the Void
          </Typography>
          <Typography
            variant="h3"
            component="p"
            sx={{ color: VOID.ink, textShadow: '0 0 18px rgba(0,0,0,0.8)' }}
          >
            {SYSTEMS[state.system].name}
          </Typography>
        </Box>

        <Box
          component="section"
          aria-label="Instruments"
          data-augmented-ui="tl-clip br-clip both"
          sx={{
            ...panelSx(),
            gridArea: 'panel',
            alignSelf: 'start',
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            minHeight: 0,
            ...arrive(entered, 1000, 'translateX(32px)'),
          }}
        >
          <Box
            role="tablist"
            aria-label="Instrument"
            sx={{ display: 'flex', gap: 1 }}
          >
            {TABS.map((tab) => {
              const selected = state.tab === tab.id;
              return (
                <ButtonBase
                  key={tab.id}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(tab.id)}
                  sx={{
                    px: 1.25,
                    py: 0.5,
                    fontSize: '0.75rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: selected ? VOID.ink : VOID.dim,
                    borderBottom: `2px solid ${
                      selected ? VOID.accent : 'transparent'
                    }`,
                    '&.Mui-focusVisible': {
                      outline: `2px solid ${VOID.accent}`,
                    },
                  }}
                >
                  {tab.label}
                </ButtonBase>
              );
            })}
          </Box>
          <Box
            role="tabpanel"
            aria-label={TABS.find((tab) => tab.id === state.tab)?.label}
          >
            {state.tab === 'scope' && (
              <SignalScope state={state} reducedMotion={reducedMotion} />
            )}
            {state.tab === 'chart' && (
              <StarChart state={state} reducedMotion={reducedMotion} />
            )}
            {state.tab === 'hold' && (
              <CurioHold state={state} reducedMotion={reducedMotion} />
            )}
          </Box>
        </Box>

        <Box
          component="section"
          aria-label="Console"
          data-augmented-ui="tl-clip br-clip both"
          sx={{
            ...panelSx(18),
            gridArea: 'console',
            p: 2,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            ...arrive(entered, 1300, 'translateY(32px)'),
          }}
        >
          <Terminal
            log={state.log}
            chips={chips}
            complete={(partial) => completions(state, partial)}
            onSubmit={handleSubmit}
            inputRef={inputRef}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default VoidLabPage;
