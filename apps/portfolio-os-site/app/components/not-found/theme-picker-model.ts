import { createTheme } from '@mui/material/styles';

import type { EnhancedThemeOption } from '@jc/themes';

import { toOpaqueHex } from './not-found-tokens';

export const SWATCHES_PER_PAGE = 6;

export const getPageCount = (count: number) =>
  Math.max(1, Math.ceil(count / SWATCHES_PER_PAGE));

export const clampPage = (page: number, count: number) =>
  Math.min(Math.max(page, 0), getPageCount(count) - 1);

export const getPageForTheme = (
  themes: Pick<EnhancedThemeOption, 'id'>[],
  themeId: string
) => {
  const position = themes.findIndex((theme) => theme.id === themeId);
  return position < 0 ? 0 : Math.floor(position / SWATCHES_PER_PAGE);
};

/** Always six slots so a short last page keeps the 3×2 grid aligned; empty slots are `null`. */
export const getPageSlots = <T>(items: T[], page: number): (T | null)[] =>
  Array.from(
    { length: SWATCHES_PER_PAGE },
    (_, i) => items[page * SWATCHES_PER_PAGE + i] ?? null
  );

export interface SwatchSample {
  primary: string;
  background: string;
}

/** Real palette samples (MUI-resolved primary.main and background.default) for one mode. */
export const getSwatchSample = (
  option: EnhancedThemeOption,
  mode: 'light' | 'dark'
): SwatchSample => {
  const palette = createTheme({
    palette: {
      mode,
      ...(mode === 'dark' ? option.darkPalette : option.lightPalette),
    },
  }).palette;
  return {
    primary: toOpaqueHex(palette.primary.main),
    background: toOpaqueHex(palette.background.default),
  };
};
