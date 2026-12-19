import { createTheme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';

import { createThemeFromOptions, enhancedThemes } from '@jc/themes';

import {
  checkNotFoundTokens,
  ensureContrastAgainst,
  resolveNotFoundTokens,
  toOpaqueHex,
} from './not-found-tokens';

const combinations = enhancedThemes.flatMap((option) =>
  (['light', 'dark'] as const).map((mode) => ({
    id: `${option.id} ${mode}`,
    theme: createThemeFromOptions({
      palette: mode === 'dark' ? option.darkPalette : option.lightPalette,
    }),
  }))
);

describe('resolveNotFoundTokens', () => {
  it('covers all 14 themes in both modes', () => {
    expect(combinations).toHaveLength(28);
  });

  it.each(combinations)('meets every contrast minimum for $id', ({ theme }) => {
    const failures = checkNotFoundTokens(resolveNotFoundTokens(theme)).filter(
      (check) => check.ratio < check.minimum
    );
    expect(failures).toEqual([]);
  });

  it('keeps palette colours that are already readable', () => {
    const libertyLight = enhancedThemes.find((t) => t.id === 'liberty-city');
    const theme = createThemeFromOptions({
      palette: libertyLight?.lightPalette,
    });
    const tokens = resolveNotFoundTokens(theme);

    expect(tokens.surface).toBe(toOpaqueHex(theme.palette.background.default));
    expect(tokens.ink).toBe(toOpaqueHex(theme.palette.text.primary));
    expect(tokens.accent).toBe(toOpaqueHex(theme.palette.primary.main));
  });

  it('never takes its identity from error.main', () => {
    const theme = createTheme({
      palette: { primary: { main: '#1565c0' }, error: { main: '#ff0000' } },
    });
    expect(resolveNotFoundTokens(theme).accent).toBe('#1565c0');
  });

  it('adjusts an unreadable accent against both page surfaces', () => {
    const theme = createTheme({
      palette: {
        primary: { main: '#ff5722' },
        background: { default: '#00acc1', paper: '#26c6da' },
      },
    });
    const { accent } = resolveNotFoundTokens(theme);
    expect(accent).not.toBe('#ff5722');
    const checks = checkNotFoundTokens(resolveNotFoundTokens(theme));
    expect(checks.every((c) => c.ratio >= c.minimum)).toBe(true);
  });
});

describe('colour helpers', () => {
  it('composites alpha over the backdrop before measuring', () => {
    expect(toOpaqueHex('rgba(0, 0, 0, 0.5)', '#ffffff')).toBe('#808080');
    expect(toOpaqueHex('#FFF')).toBe('#ffffff');
    expect(toOpaqueHex('hsl(0, 100%, 50%)')).toBe('#ff0000');
  });

  it('returns the original colour when it already passes', () => {
    expect(ensureContrastAgainst('#000000', ['#ffffff'], 4.5)).toBe('#000000');
  });
});
