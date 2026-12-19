import {
  darken,
  decomposeColor,
  emphasize,
  getContrastRatio,
  hslToRgb,
  lighten,
  type Theme,
} from '@mui/material/styles';

import { ensureContrast } from '@jc/utils';

export const TEXT_CONTRAST = 4.5;
export const GRAPHIC_CONTRAST = 3;

export interface NotFoundTokens {
  surface: string;
  panel: string;
  /** Text, outlines, focus rings and the selected-swatch ring on panel/surface. */
  ink: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  accentHover: string;
  accentHoverInk: string;
  accentPressed: string;
  accentPressedInk: string;
  /** Raised controls (TV keys, mode toggles, pager) sitting on the panel or accent housing. */
  key: string;
  keyInk: string;
  keyHover: string;
  keyHoverInk: string;
  screen: string;
  screenInk: string;
}

export interface ContrastCheck {
  name: string;
  foreground: string;
  background: string;
  ratio: number;
  minimum: number;
}

/** Normalizes any CSS colour MUI understands to opaque #rrggbb, compositing alpha over `backdrop`. */
export const toOpaqueHex = (color: string, backdrop = '#ffffff'): string => {
  const { values } = decomposeColor(
    color.trim().startsWith('hsl') ? hslToRgb(color) : color
  );
  const [r, g, b] = values;
  const alpha = values[3] ?? 1;
  const base =
    alpha < 1 ? decomposeColor(toOpaqueHex(backdrop)).values : values;
  const channel = (value: number, index: number) =>
    Math.round(value * alpha + base[index] * (1 - alpha))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r, 0)}${channel(g, 1)}${channel(b, 2)}`;
};

const ratio = (a: string, b: string) => getContrastRatio(a, b);
const passesAll = (color: string, backgrounds: string[], minimum: number) =>
  backgrounds.every((bg) => ratio(color, bg) >= minimum);

/**
 * Returns `color` untouched when it already meets `minimum` against every background; otherwise
 * nudges it with ensureContrast, then the smallest lighten/darken step that satisfies all surfaces.
 */
export const ensureContrastAgainst = (
  color: string,
  backgrounds: string[],
  minimum: number
): string => {
  const start = toOpaqueHex(color);
  if (passesAll(start, backgrounds, minimum)) return start;

  let adjusted = start;
  for (const bg of backgrounds) {
    if (ratio(adjusted, bg) < minimum) {
      adjusted = toOpaqueHex(ensureContrast(adjusted, bg, minimum).color);
    }
  }
  if (passesAll(adjusted, backgrounds, minimum)) return adjusted;

  for (let step = 1; step <= 20; step++) {
    const amount = step * 0.05;
    for (const candidate of [darken(start, amount), lighten(start, amount)]) {
      const hex = toOpaqueHex(candidate);
      if (passesAll(hex, backgrounds, minimum)) return hex;
    }
  }

  const worst = (c: string) =>
    Math.min(...backgrounds.map((bg) => ratio(c, bg)));
  return worst('#000000') >= worst('#ffffff') ? '#000000' : '#ffffff';
};

const stateFill = (
  base: string,
  amount: number,
  backgrounds: string[]
): string =>
  ensureContrastAgainst(emphasize(base, amount), backgrounds, GRAPHIC_CONTRAST);

export const resolveNotFoundTokens = (theme: Theme): NotFoundTokens => {
  const { palette } = theme;
  const surface = toOpaqueHex(palette.background.default);
  const panel = toOpaqueHex(palette.background.paper, surface);
  const surfaces = [panel, surface];

  const ink = ensureContrastAgainst(
    palette.text.primary,
    surfaces,
    TEXT_CONTRAST
  );
  const inkMuted = ensureContrastAgainst(
    toOpaqueHex(palette.text.secondary, panel),
    surfaces,
    TEXT_CONTRAST
  );

  const accent = ensureContrastAgainst(
    palette.primary.main,
    surfaces,
    GRAPHIC_CONTRAST
  );
  const accentInk = ensureContrastAgainst(
    palette.primary.contrastText,
    [accent],
    TEXT_CONTRAST
  );
  const accentHover = stateFill(accent, 0.12, surfaces);
  const accentHoverInk = ensureContrastAgainst(
    accentInk,
    [accentHover],
    TEXT_CONTRAST
  );
  const accentPressed = stateFill(accent, 0.24, surfaces);
  const accentPressedInk = ensureContrastAgainst(
    accentInk,
    [accentPressed],
    TEXT_CONTRAST
  );

  // Keys must stand off both the panel they sit on and the accent TV housing.
  const key = ensureContrastAgainst(panel, [accent], GRAPHIC_CONTRAST);
  const keyInk = ensureContrastAgainst(ink, [key], TEXT_CONTRAST);
  const keyHover = ensureContrastAgainst(
    emphasize(key, 0.1),
    [accent],
    GRAPHIC_CONTRAST
  );
  const keyHoverInk = ensureContrastAgainst(keyInk, [keyHover], TEXT_CONTRAST);

  const screen = toOpaqueHex(darken(accent, 0.88));
  const screenInk = ensureContrastAgainst(
    lighten(accent, 0.85),
    [screen],
    TEXT_CONTRAST
  );

  return {
    surface,
    panel,
    ink,
    inkMuted,
    accent,
    accentInk,
    accentHover,
    accentHoverInk,
    accentPressed,
    accentPressedInk,
    key,
    keyInk,
    keyHover,
    keyHoverInk,
    screen,
    screenInk,
  };
};

const CHECKS: [
  name: string,
  fg: keyof NotFoundTokens,
  bg: keyof NotFoundTokens,
  min: number
][] = [
  ['text on panel (404, copy)', 'ink', 'panel', TEXT_CONTRAST],
  ['text on surface', 'ink', 'surface', TEXT_CONTRAST],
  ['muted text on panel', 'inkMuted', 'panel', TEXT_CONTRAST],
  ['muted text on surface', 'inkMuted', 'surface', TEXT_CONTRAST],
  [
    'accent vs panel (CTA, dots, swatch ring)',
    'accent',
    'panel',
    GRAPHIC_CONTRAST,
  ],
  ['accent vs surface (hazard bands)', 'accent', 'surface', GRAPHIC_CONTRAST],
  ['CTA label', 'accentInk', 'accent', TEXT_CONTRAST],
  ['CTA hover label', 'accentHoverInk', 'accentHover', TEXT_CONTRAST],
  ['CTA pressed label', 'accentPressedInk', 'accentPressed', TEXT_CONTRAST],
  ['CTA hover fill vs panel', 'accentHover', 'panel', GRAPHIC_CONTRAST],
  ['CTA pressed fill vs panel', 'accentPressed', 'panel', GRAPHIC_CONTRAST],
  ['focus ring on panel', 'ink', 'panel', GRAPHIC_CONTRAST],
  ['focus ring on accent', 'accentInk', 'accent', GRAPHIC_CONTRAST],
  ['key boundary vs housing', 'key', 'accent', GRAPHIC_CONTRAST],
  ['key glyph', 'keyInk', 'key', TEXT_CONTRAST],
  ['key hover glyph', 'keyHoverInk', 'keyHover', TEXT_CONTRAST],
  ['key hover vs housing', 'keyHover', 'accent', GRAPHIC_CONTRAST],
  ['selected key (ink fill) vs panel', 'ink', 'panel', GRAPHIC_CONTRAST],
  ['selected key glyph', 'panel', 'ink', TEXT_CONTRAST],
  ['TV vents on housing', 'accentInk', 'accent', GRAPHIC_CONTRAST],
  ['screen label', 'screenInk', 'screen', TEXT_CONTRAST],
];

export const checkNotFoundTokens = (tokens: NotFoundTokens): ContrastCheck[] =>
  CHECKS.map(([name, fg, bg, minimum]) => ({
    name,
    foreground: tokens[fg],
    background: tokens[bg],
    ratio: Number(ratio(tokens[fg], tokens[bg]).toFixed(2)),
    minimum,
  }));
