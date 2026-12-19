import { useCallback, useEffect, useRef } from 'react';

/** Fraction of energy kept per 60fps frame; ~0.93 leaves a trail of roughly half a second. */
const DECAY = 0.93;
const IDLE = 0.01;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Per-element "energy" that decays every frame and is written to each element's `--e`
 * custom property, so CSS can render glows and trails without React re-renders.
 */
export const useEnergyTrail = (count: number) => {
  const nodes = useRef<(Element | null)[]>([]);
  const energy = useRef(new Float32Array(count));
  const frame = useRef<number | null>(null);
  const lastTime = useRef(0);

  useEffect(() => {
    energy.current = new Float32Array(count);
  }, [count]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    []
  );

  const tick = useCallback((time: number) => {
    const elapsed = lastTime.current ? time - lastTime.current : 16.7;
    lastTime.current = time;
    const keep = DECAY ** (elapsed / 16.7);
    const values = energy.current;
    let active = false;
    for (let i = 0; i < values.length; i++) {
      values[i] *= keep;
      if (values[i] < IDLE) values[i] = 0;
      else active = true;
      (nodes.current[i] as HTMLElement | SVGElement | null)?.style.setProperty(
        '--e',
        values[i].toFixed(3)
      );
    }
    frame.current = active ? requestAnimationFrame(tick) : null;
    if (!active) lastTime.current = 0;
  }, []);

  /** Raise element `i` to at least `value` (0–1). Call `start` afterwards. */
  const bump = useCallback((i: number, value: number) => {
    const values = energy.current;
    if (i >= 0 && i < values.length) values[i] = Math.max(values[i], value);
  }, []);

  const start = useCallback(() => {
    if (frame.current === null) frame.current = requestAnimationFrame(tick);
  }, [tick]);

  const register = useCallback(
    (i: number) => (node: Element | null) => {
      nodes.current[i] = node;
    },
    []
  );

  return { register, bump, start };
};

/** Calls `visit` at evenly spaced points between two positions so fast moves leave no gaps. */
export const interpolate = <P extends Record<'x' | 'y', number>>(
  from: P,
  to: P,
  step: number,
  visit: (x: number, y: number) => void
) => {
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / step)
  );
  for (let s = 1; s <= steps; s++) {
    visit(
      from.x + ((to.x - from.x) * s) / steps,
      from.y + ((to.y - from.y) * s) / steps
    );
  }
};
