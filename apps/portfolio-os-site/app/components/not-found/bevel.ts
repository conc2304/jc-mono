export type Corner = 'tl' | 'tr' | 'br' | 'bl';

const ALL_CORNERS: readonly Corner[] = ['tl', 'tr', 'br', 'bl'];

/** Inlay opacities for translucent containers over the themed background texture. */
export const FRAME_OPACITY = 0.3;
export const PANEL_OPACITY = 0.3;

/**
 * augmented-ui attribute for a shape clipped at the given corners.
 * `both` adds an inlay, which carries the container's translucent fill.
 */
export const bevelAttr = (
  corners: readonly Corner[] = ALL_CORNERS,
  mode: 'border' | 'both' = 'border'
) => [mode, ...corners.map((c) => `${c}-clip`)].join(' ');

/** augmented-ui variables matching `bevelAttr`; replaces CSS `border` and `border-radius`. */
export const bevelVars = (
  size: string,
  borderColor?: string,
  borderWidth = '2px',
  corners: readonly Corner[] = ALL_CORNERS
) => ({
  ...(borderColor && {
    '--aug-border-all': borderWidth,
    '--aug-border-bg': borderColor,
  }),
  ...Object.fromEntries(corners.map((c) => [`--aug-${c}`, size])),
});

/** Translucent fill drawn by the augmented-ui inlay (use with `bevelAttr(…, 'both')`). */
export const inlayVars = (color: string, opacity: number) => ({
  '--aug-inlay-all': '0px',
  '--aug-inlay-bg': color,
  '--aug-inlay-opacity': opacity,
});

/** augmented-ui clips outside outlines, so focus rings are drawn inside the shape. */
export const insetFocusRing = (offset = -6, width = 2) => ({
  '&.Mui-focusVisible, &:focus-visible': {
    outline: `${width}px solid currentColor`,
    outlineOffset: offset,
  },
});
