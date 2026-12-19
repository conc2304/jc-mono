import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DotMatrix } from './dot-matrix';

const energies = (root: HTMLElement) =>
  [...root.querySelectorAll('span')].map((dot) =>
    Number(dot.style.getPropertyValue('--e') || 0)
  );

const renderGrid = () => {
  const { container } = render(
    <DotMatrix columns={4} rows={2} gap={10} color="#000" glow="#f00" />
  );
  const root = container.firstElementChild as HTMLElement;
  root.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      width: 40,
      height: 20,
      right: 40,
      bottom: 20,
      x: 0,
      y: 0,
    } as DOMRect);
  return root;
};

const mockReducedMotion = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches }))
  );

describe('DotMatrix', () => {
  beforeEach(() => {
    // jsdom has no PointerEvent, so fireEvent.pointerMove would drop clientX/clientY.
    vi.stubGlobal('PointerEvent', class extends MouseEvent {});
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('energises dots near the pointer, then leaves a decaying trail', () => {
    mockReducedMotion(false);
    const root = renderGrid();
    fireEvent.pointerMove(root, { clientX: 5, clientY: 5 });
    act(() => vi.advanceTimersByTime(17));
    const lit = energies(root);
    expect(lit[0]).toBeGreaterThan(0.8);
    expect(lit[3]).toBe(0);

    act(() => vi.advanceTimersByTime(200));
    const fading = energies(root)[0];
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(lit[0]);

    act(() => vi.advanceTimersByTime(3000));
    expect(energies(root).every((e) => e === 0)).toBe(true);
  });

  it('fills the path between fast pointer moves', () => {
    mockReducedMotion(false);
    const root = renderGrid();
    fireEvent.pointerMove(root, { clientX: 5, clientY: 5 });
    fireEvent.pointerMove(root, { clientX: 35, clientY: 5 });
    act(() => vi.advanceTimersByTime(17));
    expect(
      energies(root)
        .slice(0, 4)
        .every((e) => e > 0.5)
    ).toBe(true);
  });

  it('stays still under reduced motion', () => {
    mockReducedMotion(true);
    const root = renderGrid();
    fireEvent.pointerMove(root, { clientX: 5, clientY: 5 });
    act(() => vi.advanceTimersByTime(100));
    expect(energies(root).every((e) => e === 0)).toBe(true);
  });
});
