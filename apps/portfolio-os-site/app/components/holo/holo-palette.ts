/** Pastel foil stops sampled from the holographic reference: pink, lilac, ice, mint, butter, peach. */
export const HOLO_STOPS = [
  '#F7A8D8',
  '#C9B6F2',
  '#9EE7F5',
  '#B8F5D0',
  '#F4F1A8',
  '#F9C9B0',
] as const;

const stops = HOLO_STOPS.join(', ');

export const holoLinear = (angle = 120) =>
  `linear-gradient(${angle}deg, ${stops}, ${HOLO_STOPS[0]})`;

export const holoConic = (from = 0) =>
  `conic-gradient(from ${from}deg, ${stops}, ${HOLO_STOPS[0]})`;

export const HOLO_BASE = { dark: '#0E0E13', light: '#F7F6FB' } as const;

/** Dark ink for text sitting on the pastel foil; every stop clears 4.5:1 against it. */
export const HOLO_INK = '#14121F';
