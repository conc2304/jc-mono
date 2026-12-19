import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  DarkMode,
  LightMode,
  SettingsBrightness,
} from '@mui/icons-material';

import { getModeCompatibleThemes } from '@jc/theme-components';
import { type ColorMode, useColorMode, useEnhancedTheme } from '@jc/themes';

import { type Corner, bevelAttr, bevelVars, insetFocusRing } from './bevel';
import {
  clampPage,
  getPageCount,
  getPageForTheme,
  getPageSlots,
  getSwatchSample,
} from './theme-picker-model';

import type { NotFoundTokens } from './not-found-tokens';

const MODES: { mode: ColorMode; label: string; icon: ReactNode }[] = [
  { mode: 'light', label: 'Light mode', icon: <LightMode /> },
  { mode: 'system', label: 'System mode', icon: <SettingsBrightness /> },
  { mode: 'dark', label: 'Dark mode', icon: <DarkMode /> },
];

const KEY_CORNERS: readonly Corner[] = ['tl', 'br'];
const BACK_KEY_CORNERS: readonly Corner[] = ['tr', 'bl'];

const keySx = (
  tokens: NotFoundTokens,
  selected = false,
  corners: readonly Corner[] = KEY_CORNERS
) => ({
  minWidth: 34,
  minHeight: 34,
  px: 0.5,
  backgroundColor: selected ? tokens.ink : tokens.key,
  color: selected ? tokens.panel : tokens.keyInk,
  ...bevelVars('7px', tokens.ink, '2px', corners),
  '& svg': { fontSize: 18 },
  '&:hover': selected
    ? {}
    : { backgroundColor: tokens.keyHover, color: tokens.keyHoverInk },
  ...insetFocusRing(-5),
});

export const ThemeSwatchPicker = ({ tokens }: { tokens: NotFoundTokens }) => {
  const { themes, currentThemeId, changeTheme } = useEnhancedTheme();
  const { mode, setMode, resolvedMode } = useColorMode();

  const available = useMemo(
    () => getModeCompatibleThemes(themes, resolvedMode),
    [themes, resolvedMode]
  );
  const samples = useMemo(
    () =>
      new Map(available.map((t) => [t.id, getSwatchSample(t, resolvedMode)])),
    [available, resolvedMode]
  );

  const [page, setPage] = useState(() =>
    getPageForTheme(available, currentThemeId)
  );
  const availableRef = useRef(available);
  availableRef.current = available;

  // Follow the selected theme (including after the provider hydrates from storage), but not mode
  // switches, so browsing position survives a light/dark change.
  useEffect(() => {
    setPage(getPageForTheme(availableRef.current, currentThemeId));
  }, [currentThemeId]);

  const pageCount = getPageCount(available.length);
  const currentPage = clampPage(page, available.length);
  const slots = getPageSlots(available, currentPage);

  return (
    <Box
      component="section"
      aria-labelledby="not-found-theme-heading"
      sx={{
        height: '100%',
        display: 'grid',
        gridTemplateRows: 'auto minmax(0, 1fr) auto',
        gap: 'clamp(6px, 1.4vh, 12px)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography
          id="not-found-theme-heading"
          component="h2"
          variant="h3"
          sx={{
            fontSize: 'clamp(1.1rem, 1.6vw, 1.6rem)',
            lineHeight: 1.1,
            color: tokens.ink,
          }}
        >
          Theme
        </Typography>
        <Box
          role="group"
          aria-label="Color mode"
          sx={{ display: 'flex', gap: 0.5 }}
        >
          {MODES.map((option) => (
            <ButtonBase
              key={option.mode}
              aria-label={option.label}
              aria-pressed={mode === option.mode}
              title={option.label}
              onClick={() => setMode(option.mode)}
              disableRipple
              data-augmented-ui={bevelAttr(KEY_CORNERS)}
              sx={keySx(tokens, mode === option.mode)}
            >
              {option.icon}
            </ButtonBase>
          ))}
        </Box>
      </Box>

      <Box
        role="list"
        aria-label={`Themes, page ${currentPage + 1} of ${pageCount}`}
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gridTemplateRows: {
            xs: 'repeat(2, clamp(52px, 14vw, 88px))',
            md: 'repeat(2, minmax(36px, 1fr))',
          },
          gap: 'clamp(6px, 1.2vw, 14px)',
          minHeight: 0,
        }}
      >
        {slots.map((option, slot) => {
          if (!option) {
            return <Box key={`empty-${slot}`} role="presentation" />;
          }
          const sample = samples.get(option.id);
          const selected = option.id === currentThemeId;
          const name = option.name.trim();
          return (
            // The ring lives on the list item: the swatch's own clip-path would cut an outside ring.
            <Box
              role="listitem"
              key={option.id}
              data-augmented-ui={bevelAttr()}
              sx={{
                minWidth: 0,
                minHeight: 0,
                p: '4px',
                ...bevelVars('10px', selected ? tokens.ink : 'transparent'),
                '&:has(.Mui-focusVisible, :focus-visible)': {
                  '--aug-border-all': '4px',
                  '--aug-border-bg': tokens.ink,
                },
              }}
            >
              <ButtonBase
                aria-label={`${name} theme`}
                aria-pressed={selected}
                title={name}
                onClick={() => changeTheme(option.id)}
                disableRipple
                data-augmented-ui={bevelAttr()}
                sx={{
                  width: '100%',
                  height: '100%',
                  background: `linear-gradient(to bottom right, ${sample?.primary} 50%, ${sample?.background} 50%)`,
                  ...bevelVars('7px', tokens.ink),
                  '& .swatch-name': { opacity: 0 },
                  '&:hover .swatch-name, &.Mui-focusVisible .swatch-name, &:focus-visible .swatch-name':
                    { opacity: 1 },
                  '&:focus-visible': { outline: 'none' },
                }}
              >
                {selected && (
                  <Box
                    aria-hidden="true"
                    data-augmented-ui="tl-clip br-clip"
                    sx={{
                      position: 'absolute',
                      top: 4,
                      left: 4,
                      width: 22,
                      height: 22,
                      display: 'grid',
                      placeItems: 'center',
                      ...bevelVars('5px', undefined, undefined, ['tl', 'br']),
                      backgroundColor: tokens.ink,
                      color: tokens.panel,
                      '& svg': { fontSize: 16 },
                    }}
                  >
                    <Check />
                  </Box>
                )}
                <Typography
                  component="span"
                  variant="overline"
                  className="swatch-name"
                  aria-hidden="true"
                  data-augmented-ui="tl-clip br-clip"
                  sx={{
                    position: 'absolute',
                    left: 4,
                    right: 4,
                    bottom: 4,
                    px: 0.5,
                    ...bevelVars('4px', undefined, undefined, ['tl', 'br']),
                    backgroundColor: tokens.ink,
                    color: tokens.panel,
                    fontSize: 11,
                    lineHeight: 1.6,
                    textAlign: 'center',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    transition: 'opacity 120ms linear',
                    pointerEvents: 'none',
                  }}
                >
                  {name}
                </Typography>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <ButtonBase
          aria-label="Previous themes"
          onClick={() => setPage((currentPage - 1 + pageCount) % pageCount)}
          disableRipple
          data-augmented-ui={bevelAttr(BACK_KEY_CORNERS)}
          sx={keySx(tokens, false, BACK_KEY_CORNERS)}
        >
          <ChevronLeft />
        </ButtonBase>
        <Typography
          aria-live="polite"
          variant="overline"
          sx={{ fontSize: 13, lineHeight: 1.4, color: tokens.inkMuted }}
        >
          {currentPage + 1} / {pageCount}
        </Typography>
        <ButtonBase
          aria-label="Next themes"
          onClick={() => setPage((currentPage + 1) % pageCount)}
          disableRipple
          data-augmented-ui={bevelAttr(KEY_CORNERS)}
          sx={keySx(tokens)}
        >
          <ChevronRight />
        </ButtonBase>
      </Box>
    </Box>
  );
};
