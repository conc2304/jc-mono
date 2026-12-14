import { alpha, darken, getContrastRatio, Theme } from '@mui/material';

import { ensureContrast } from '@jc/utils';

const CONTROL_CONTRAST_MIN = 3;
const TITLE_CONTRAST_MIN = 4.5;

export type WindowActionAppearance = {
  background: string;
  foreground: string;
  titleForeground: string;
  titleBorderColor: string;
  actionsBorderColor: string;
  hoverBackground: string;
  hoverForeground: string;
  pressedBackground: string;
  pressedForeground: string;
  closeHoverBackground: string;
  closeHoverForeground: string;
  closePressedBackground: string;
  closePressedForeground: string;
  focusRing: string;
};

function readableOn(
  preferred: string,
  background: string,
  theme: Theme,
  threshold: number
): string {
  if (getContrastRatio(preferred, background) >= threshold) {
    return preferred;
  }

  const contrastText = theme.palette.getContrastText(background);
  if (getContrastRatio(contrastText, background) >= threshold) {
    return contrastText;
  }

  return ensureContrast(preferred, background, threshold).color;
}

/** Glass fill, aug borders, and contrast-safe ink for title-bar islands. */
export function resolveWindowActionAppearance(
  theme: Theme,
  isActive: boolean
): WindowActionAppearance {
  const invertedPrimary = theme.palette.getInvertedMode('primary');
  const primary = theme.palette.primary.main;
  const primaryLight = theme.palette.primary.light || primary;
  const errorMain = theme.palette.error.main;
  const errorDark =
    typeof theme.palette.error.dark === 'string'
      ? theme.palette.error.dark
      : darken(errorMain, 0.2);

  const background = isActive
    ? alpha(invertedPrimary, 0.5)
    : alpha(theme.palette.background.paper, 0.3);

  const foreground = readableOn(
    theme.palette.text.primary,
    background,
    theme,
    CONTROL_CONTRAST_MIN
  );
  const titleForeground = readableOn(
    theme.palette.text.primary,
    background,
    theme,
    TITLE_CONTRAST_MIN
  );

  return {
    background,
    foreground,
    titleForeground,
    titleBorderColor: isActive ? invertedPrimary : darken(invertedPrimary, 0.5),
    actionsBorderColor: isActive ? primaryLight : darken(primaryLight, 0.5),
    hoverBackground: alpha(primary, isActive ? 0.22 : 0.14),
    hoverForeground: foreground,
    pressedBackground: alpha(primary, isActive ? 0.34 : 0.22),
    pressedForeground: foreground,
    closeHoverBackground: errorMain,
    closeHoverForeground: readableOn(
      theme.palette.common?.white ?? '#ffffff',
      errorMain,
      theme,
      CONTROL_CONTRAST_MIN
    ),
    closePressedBackground: errorDark,
    closePressedForeground: readableOn(
      theme.palette.common?.white ?? '#ffffff',
      errorDark,
      theme,
      CONTROL_CONTRAST_MIN
    ),
    focusRing: readableOn(primary, background, theme, CONTROL_CONTRAST_MIN),
  };
}
