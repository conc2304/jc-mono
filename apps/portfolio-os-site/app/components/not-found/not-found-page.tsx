import type { ReactNode } from 'react';
import { Box, GlobalStyles } from '@mui/material';

import { HazardBand } from '@jc/ui-components';

import { FRAME_OPACITY, PANEL_OPACITY, inlayVars } from './bevel';
import { TickScale } from './decorations';
import { EasterEggProvider, useEasterEgg } from './easter-egg/easter-egg';
import { ErrorPanel, SAIBA } from './error-panel';
import { StoryTelevision } from './story-television';
import { ThemeSwatchPicker } from './theme-swatch-picker';
import { useNotFoundTokens } from './use-not-found-tokens';

import type { NotFoundTokens } from './not-found-tokens';

const saibaFontFace = {
  '@font-face': {
    fontFamily: SAIBA,
    src: [
      "url('/fonts/saiba/SAIBA-45.woff') format('woff')",
      "url('/fonts/saiba/SAIBA-45.ttf') format('truetype')",
    ].join(', '),
    fontDisplay: 'swap',
  },
};

const PAGE_PADDING = 'clamp(6px, 1vw, 14px)';

const RailPanel = ({
  area,
  tokens,
  children,
  sx,
}: {
  area: string;
  tokens: NotFoundTokens;
  children: ReactNode;
  sx?: object;
}) => (
  <Box
    data-augmented-ui="both tl-clip tr-clip br-clip bl-clip"
    sx={{
      gridArea: area,
      minWidth: 0,
      minHeight: 0,
      p: 'clamp(10px, 1.4vw, 20px)',
      ...inlayVars(tokens.panel, PANEL_OPACITY),
      backdropFilter: 'blur(2px)',
      '--aug-border-all': '2px',
      '--aug-border-bg': tokens.ink,
      '--aug-tl': 'calc(var(--bevel) * 1.4)',
      '--aug-tr': 'calc(var(--bevel) * 1.4)',
      '--aug-br': 'calc(var(--bevel) * 1.4)',
      '--aug-bl': 'calc(var(--bevel) * 1.4)',
      ...sx,
    }}
  >
    {children}
  </Box>
);

const stripes = (tokens: NotFoundTokens) => ({
  fill: 'transparent',
  stripe: tokens.accent,
  lineThickness: 10,
  spacing: 22,
});

const MAJOR_TICKS = 9;

/** Major ticks light up one per egg target found, and all of them once unlocked. */
const SignalTicks = ({ tokens }: { tokens: NotFoundTokens }) => {
  const { found, unlocked, report } = useEasterEgg();
  return (
    <TickScale
      color={tokens.ink}
      glow={tokens.accent}
      lit={unlocked ? MAJOR_TICKS : found.size}
      onActivate={() => report('ticks')}
    />
  );
};

export const NotFoundPage = () => (
  <EasterEggProvider>
    <NotFoundLayout />
  </EasterEggProvider>
);

const NotFoundLayout = () => {
  const tokens = useNotFoundTokens();

  return (
    <Box
      component="main"
      sx={{
        // Above root's themed texture layer (which stays visible through the translucent containers).
        position: 'relative',
        zIndex: 1,
        // The global baseline locks body scrolling, so the route scrolls itself when content is taller.
        height: '100dvh',
        overflowX: 'hidden',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        p: PAGE_PADDING,
        boxSizing: 'border-box',
        color: tokens.ink,
      }}
    >
      <GlobalStyles styles={saibaFontFace} />
      <Box
        data-augmented-ui="both tl-clip tr-clip br-clip bl-clip"
        sx={(theme) => ({
          '--bevel': 'clamp(10px, 1.5vw, 24px)',
          ...inlayVars(tokens.surface, FRAME_OPACITY),
          flex: '1 0 auto',
          minWidth: 0,
          display: 'grid',
          gap: 'clamp(8px, 1.3vw, 18px)',
          p: 'clamp(8px, 1.3vw, 18px)',
          pt: 0,
          gridTemplateColumns: 'minmax(0, 1fr)',
          gridTemplateRows: 'auto minmax(min-content, 1fr) auto auto auto',
          gridTemplateAreas: '"header" "error" "tv" "theme" "footer"',
          '--aug-border-all': '2px',
          '--aug-border-bg': tokens.ink,
          '--aug-tl': 'var(--bevel)',
          '--aug-tr': 'var(--bevel)',
          '--aug-br': 'var(--bevel)',
          '--aug-bl': 'var(--bevel)',
          [theme.breakpoints.up('sm')]: {
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gridTemplateRows: 'auto minmax(min-content, 1fr) auto auto',
            gridTemplateAreas:
              '"header header" "error error" "tv theme" "footer footer"',
          },
          [theme.breakpoints.up('md')]: {
            // Definite height so the fr rows divide the viewport instead of growing with content.
            height: `calc(100dvh - 2 * ${PAGE_PADDING})`,
            minHeight: 600,
            flex: '0 0 auto',
            gridTemplateColumns: 'minmax(0, 65fr) minmax(0, 35fr)',
            gridTemplateRows: 'auto minmax(0, 3fr) minmax(0, 2fr) auto',
            gridTemplateAreas:
              '"header header" "error tv" "error theme" "footer theme"',
          },
        })}
      >
        <Box
          aria-hidden="true"
          sx={{
            gridArea: 'header',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 'clamp(8px, 2vw, 32px)',
            height: 'clamp(22px, 3.6vh, 36px)',
            pointerEvents: 'none',
          }}
        >
          <HazardBand
            clip="br-clip"
            height="72%"
            {...stripes(tokens)}
            sx={{
              flex: '0 0 34%',
              mt: 'clamp(6px, 1vh, 10px)',
              '--aug-br': 'clamp(14px, 2.4vh, 24px)',
            }}
          />
          <Box
            data-augmented-ui="both bl-clip br-clip"
            sx={{
              flex: '1 1 auto',
              maxWidth: 520,
              mx: 'auto',
              height: '100%',
              px: 'clamp(10px, 2vw, 28px)',
              py: '4px',
              ...inlayVars(tokens.panel, PANEL_OPACITY),
              '--aug-border-top': '0px',
              '--aug-border-left': '2px',
              '--aug-border-right': '2px',
              '--aug-border-bottom': '2px',
              '--aug-border-bg': tokens.ink,
              '--aug-bl': 'clamp(10px, 1.8vh, 18px)',
              '--aug-br': 'clamp(10px, 1.8vh, 18px)',
            }}
          >
            <SignalTicks tokens={tokens} />
          </Box>
          <HazardBand
            clip="bl-clip"
            height="52%"
            {...stripes(tokens)}
            sx={{
              flex: '0 0 9%',
              mt: 'clamp(6px, 1vh, 10px)',
              '--aug-bl': 'clamp(8px, 1.6vh, 14px)',
            }}
          />
        </Box>

        <ErrorPanel tokens={tokens} />

        <RailPanel
          area="tv"
          tokens={tokens}
          sx={{ aspectRatio: { xs: '1.3', sm: '1.05', md: 'auto' } }}
        >
          <StoryTelevision tokens={tokens} />
        </RailPanel>

        <RailPanel area="theme" tokens={tokens}>
          <ThemeSwatchPicker tokens={tokens} />
        </RailPanel>

        <Box
          aria-hidden="true"
          sx={{
            gridArea: 'footer',
            display: 'flex',
            alignItems: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          <HazardBand
            clip="tr-clip"
            height="clamp(14px, 2.4vh, 24px)"
            {...stripes(tokens)}
            sx={{
              width: { xs: '70%', md: '62%' },
              ml: 'clamp(12px, 3vw, 48px)',
              '--aug-tr': 'clamp(14px, 2.4vh, 24px)',
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};
