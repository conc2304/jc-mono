import { PaletteOptions, Theme } from '@mui/material';

import { createThemeFromOptions, EnhancedThemeOption } from '@jc/themes';

export type ResolvedColorMode = 'light' | 'dark';

/**
 * Pick the candidate palette for the selector's effective mode,
 * honoring supportsLight / supportsDark fallbacks.
 */
export function resolveCandidatePalette(
  themeOption: EnhancedThemeOption,
  mode: ResolvedColorMode
): PaletteOptions {
  if (mode === 'dark') {
    if (themeOption.supportsDark === false) {
      return themeOption.lightPalette;
    }
    return themeOption.darkPalette;
  }

  if (themeOption.supportsLight === false) {
    return themeOption.darkPalette;
  }
  return themeOption.lightPalette;
}

function paletteCacheKey(palette: PaletteOptions): string {
  try {
    return JSON.stringify(palette);
  } catch {
    return String(Date.now());
  }
}

const candidateThemeCache = new Map<string, Theme>();

/**
 * Build (or reuse) a full MUI theme for a candidate preview tile.
 * Cache key includes palette contents so custom theme edits invalidate.
 */
export function resolveCandidateTheme(
  themeOption: EnhancedThemeOption,
  mode: ResolvedColorMode
): Theme {
  const palette = resolveCandidatePalette(themeOption, mode);
  const key = `${themeOption.id}::${mode}::${paletteCacheKey(palette)}`;

  const cached = candidateThemeCache.get(key);
  if (cached) {
    return cached;
  }

  const theme = createThemeFromOptions({ palette });
  candidateThemeCache.set(key, theme);
  return theme;
}

/** Test helper — clears memoized preview themes. */
export function clearCandidateThemeCache(): void {
  candidateThemeCache.clear();
}
