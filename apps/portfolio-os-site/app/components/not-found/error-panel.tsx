import { Box, type Theme, useMediaQuery } from '@mui/material';

import { GlitchText } from '@jc/ui-components';

import { PANEL_OPACITY, inlayVars } from './bevel';
import { Barcode, Crosshair, RegistrationMark } from './decorations';
import { DotMatrix } from './dot-matrix';
import { type EggTarget, useEasterEgg } from './easter-egg/easter-egg';
import { SIGNAL_THEME } from './easter-egg/signal-theme';
import { HomeButton, SECRET_PATH } from './home-button';
import { track } from '../../analytics/events';

import type { NotFoundTokens } from './not-found-tokens';

export const SAIBA = 'SAIBA-45';

// SAIBA-45 digits: 0.71em advance, 0.61em of ink, 0.70em cap height, no descender.
const DIGIT_SIZE = 'clamp(4.5rem, min(38cqi, 40dvh), 26rem)';
const SUBTITLE_SIZE = 'clamp(1.35rem, min(7cqi, 6.6dvh), 4.4rem)';

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

export const ErrorPanel = ({ tokens }: { tokens: NotFoundTokens }) => {
  const { report, unlocked, justUnlocked } = useEasterEgg();
  const smUp = useMediaQuery((theme: Theme) => theme.breakpoints.up('sm'));
  const code = unlocked ? '200' : '404';
  const found = (target: EggTarget) => () => report(target);

  return (
    <Box
      component="section"
      aria-labelledby="not-found-title"
      data-augmented-ui="both tl-clip tr-clip-x br-clip bl-clip"
      sx={{
        ...inlayVars(tokens.panel, PANEL_OPACITY),
        backdropFilter: 'blur(2px)',
        gridArea: 'error',
        minWidth: 0,
        minHeight: 0,
        containerType: 'inline-size',
        display: 'grid',
        gridTemplateRows: 'auto minmax(0, 1fr) auto',
        gap: 'clamp(10px, 2vh, 24px)',
        p: 'clamp(14px, 3cqi, 40px)',
        color: tokens.ink,
        '--aug-border-all': '2px',
        '--aug-border-bg': tokens.ink,
        '--aug-tl': 'calc(var(--bevel) * 2)',
        '--aug-tr1': 'calc(var(--bevel) * 1.2)',
        '--aug-tr2': 'calc(var(--bevel) * 4)',
        '--aug-br': 'calc(var(--bevel) * 1.4)',
        '--aug-bl': 'calc(var(--bevel) * 2)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(10px, 3cqi, 32px)',
          minWidth: 0,
          px: 'clamp(0px, 3cqi, 40px)',
        }}
      >
        <RegistrationMark
          color={tokens.ink}
          glow={tokens.accent}
          size="clamp(24px, 5cqi, 44px)"
          onPointerEnter={found('registration')}
        />
        <Crosshair
          color={tokens.ink}
          glow={tokens.accent}
          size="clamp(22px, 4.4cqi, 38px)"
          onPointerEnter={found('crosshair')}
        />
        <Barcode
          color={tokens.ink}
          glow={tokens.accent}
          width="clamp(64px, 19cqi, 170px)"
          height="clamp(18px, 4.4cqi, 36px)"
          style={{ marginInline: 'auto' }}
          onPointerEnter={found('barcode')}
        />
        {/* Every egg target must stay reachable at every breakpoint, so this shrinks rather than hides. */}
        <DotMatrix
          columns={smUp ? 10 : 6}
          rows={3}
          gap={14}
          dot={2.6}
          color={tokens.accent}
          glow={tokens.ink}
          onPointerEnter={found('dots')}
        />
      </Box>

      <Box
        component="h1"
        id="not-found-title"
        sx={{
          m: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'clamp(6px, 2.6vh, 30px)',
          fontWeight: 'inherit',
        }}
      >
        <Box component="span" sx={visuallyHidden}>
          {code}:{' '}
        </Box>
        <Box
          component="span"
          aria-hidden="true"
          onPointerEnter={found('digits')}
          sx={{
            display: 'flex',
            justifyContent: 'center',
            fontSize: DIGIT_SIZE,
            lineHeight: 1,
            maxWidth: '100%',
          }}
        >
          {code.split('').map((digit, i) => (
            <Box
              // GlitchText snapshots its text and layers on mount; remount every digit (even an
              // unchanged one mid-glitch) when the code changes.
              key={`${code}-${i}`}
              component="span"
              sx={{
                // Fixed cells: scramble glyphs and fallback fonts must not resize the panel.
                width: '0.74em',
                height: '0.78em',
                contain: 'inline-size',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <GlitchText
                intensity="high"
                sx={{
                  fontFamily: `'${SAIBA}', 'Arial Black', Impact, sans-serif`,
                  fontSize: '1em',
                  lineHeight: 1,
                  color: tokens.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                {digit}
              </GlitchText>
            </Box>
          ))}
        </Box>
        <Box
          component="span"
          sx={{
            width: '100%',
            height: '1.2em',
            fontSize: SUBTITLE_SIZE,
            contain: 'inline-size',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <GlitchText
            key={code}
            intensity="low"
            variant="h2"
            sx={{
              fontSize: '1em',
              lineHeight: 1.1,
              color: tokens.ink,
              whiteSpace: 'nowrap',
            }}
          >
            {unlocked ? 'Page found' : 'Page not found'}
          </GlitchText>
        </Box>
      </Box>

      <Box component="p" role="status" sx={visuallyHidden}>
        {justUnlocked
          ? `Signal found. ${SIGNAL_THEME.name} theme unlocked and applied.`
          : ''}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 3.4fr) minmax(0, 1fr)',
          alignItems: 'center',
          gap: 'clamp(8px, 2cqi, 24px)',
        }}
      >
        <DotMatrix
          columns={3}
          rows={3}
          gap={12}
          dot={2.2}
          color={tokens.ink}
          glow={tokens.accent}
          sx={{ justifySelf: 'start' }}
          onPointerEnter={found('cta-dots')}
        />
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'clamp(8px, 2cqi, 20px)',
            minWidth: 0,
          }}
        >
          <HomeButton
            tokens={tokens}
            sx={{ flex: '2 1 12em' }}
            onActivate={() => track('not_found_cta', { target: 'home' })}
          />
          {unlocked && (
            <HomeButton
              tokens={tokens}
              to={SECRET_PATH}
              onActivate={() =>
                track('not_found_cta', { target: 'secret_lab' })
              }
              label="Secret lab"
              icon="→"
              iconPosition="end"
              variant="outlined"
              sx={{ flex: '1 1 8em' }}
            />
          )}
        </Box>
        <Crosshair
          color={tokens.ink}
          glow={tokens.accent}
          size="clamp(22px, 4.4cqi, 38px)"
          style={{ justifySelf: 'end' }}
          onPointerEnter={found('cta-crosshair')}
        />
      </Box>
    </Box>
  );
};
