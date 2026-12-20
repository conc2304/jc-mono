import type { Band, SignalDef } from './types';

export const TUNE_MIN = 1;
export const TUNE_MAX = 9;
export const TUNE_STEP = 0.1;
export const LOCK_CLARITY = 0.9;
/** Frequency error (in tuning units) at which clarity falls to 1/e. */
const CLARITY_WIDTH = 0.15;
const INTERFERENCE_PENALTY = 0.6;

export const BANDS: Record<Band, readonly [number, number]> = {
  low: [0, 3],
  mid: [3, 6.5],
  high: [6.5, Infinity],
};

export const bandOf = (freq: number): Band =>
  (Object.keys(BANDS) as Band[]).find(
    (band) => freq >= BANDS[band][0] && freq < BANDS[band][1]
  ) ?? 'high';

export const roundTuning = (value: number) =>
  Math.min(TUNE_MAX, Math.max(TUNE_MIN, Math.round(value * 10) / 10));

export const clarity = (
  tuning: number,
  signal: SignalDef,
  filters: readonly Band[]
) => {
  if (filters.includes(bandOf(signal.target))) return 0;
  const error = (tuning - signal.target) / CLARITY_WIDTH;
  let value = Math.exp(-error * error);
  if (
    signal.interference &&
    !filters.includes(bandOf(signal.interference.freq))
  ) {
    value *= INTERFERENCE_PENALTY;
  }
  return value;
};

export const clarityLabel = (value: number) =>
  value >= LOCK_CLARITY
    ? 'ready to lock'
    : value >= 0.5
    ? 'close'
    : value >= 0.1
    ? 'faint'
    : 'no signal';

/** Deterministic noise in [-1, 1] for a sample index and frame. */
export const noiseAt = (index: number, frame = 0) => {
  const x = Math.sin(index * 127.1 + frame * 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

const SCOPE_CYCLES = 1.6;

const harmonicWave = (
  freq: number,
  harmonics: readonly number[],
  x: number,
  time: number
) =>
  harmonics.reduce(
    (sum, amp, k) =>
      sum +
      amp *
        Math.sin(
          2 * Math.PI * freq * (k + 1) * x * SCOPE_CYCLES + time * (k + 1)
        ),
    0
  ) / harmonics.reduce((sum, amp) => sum + amp, 0);

/** The received signal at `x` in [0, 1] across the scope window, normalised to roughly [-1, 1]. */
export const sampleSignal = (
  signal: SignalDef,
  filters: readonly Band[],
  x: number,
  time: number,
  index: number,
  frame: number
) => {
  let value = filters.includes(bandOf(signal.target))
    ? 0
    : harmonicWave(signal.target, signal.harmonics, x, time);
  if (
    signal.interference &&
    !filters.includes(bandOf(signal.interference.freq))
  ) {
    value +=
      signal.interference.amp *
      Math.sin(
        2 * Math.PI * signal.interference.freq * x * SCOPE_CYCLES + time * 1.7
      );
  }
  return (
    (value + signal.noise * noiseAt(index, frame)) /
    (1 + (signal.interference?.amp ?? 0) * 0.5)
  );
};

/** The reference wave the player's tuning produces. */
export const sampleTuning = (
  tuning: number,
  harmonics: readonly number[],
  x: number,
  time: number
) => harmonicWave(tuning, harmonics, x, time);

export const PULSAR_PERIOD_MS = 3000;
const QUIET_START = 0.55;
const QUIET_END = 0.95;

export const pulsarPhase = (now: number, epoch: number) =>
  ((((now - epoch) % PULSAR_PERIOD_MS) + PULSAR_PERIOD_MS) % PULSAR_PERIOD_MS) /
  PULSAR_PERIOD_MS;

export const isQuiet = (now: number, epoch: number) => {
  const phase = pulsarPhase(now, epoch);
  return phase >= QUIET_START && phase < QUIET_END;
};

export const QUIET_WINDOW = [QUIET_START, QUIET_END] as const;

export const CHORD_RATIOS = [4, 5, 6] as const;
export const MINOR_RATIOS = [10, 12, 15] as const;
export const CHORD_TOLERANCE = 0.02;

/** Largest relative error of the sorted notes against a triad (major 4:5:6 by default) on the lowest note. */
export const chordError = (
  notes: readonly number[],
  ratios: readonly number[] = CHORD_RATIOS
) => {
  const [root, third, fifth] = [...notes].sort((a, b) => a - b);
  const want = (ratio: number) => (root * ratio) / ratios[0];
  return Math.max(
    Math.abs(third / want(ratios[1]) - 1),
    Math.abs(fifth / want(ratios[2]) - 1)
  );
};

export const isHarmonic = (
  notes: readonly number[],
  ratios: readonly number[] = CHORD_RATIOS
) => chordError(notes, ratios) <= CHORD_TOLERANCE;
