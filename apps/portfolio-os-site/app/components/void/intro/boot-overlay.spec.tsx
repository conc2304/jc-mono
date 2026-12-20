import { useEffect } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BOOT_LINES,
  BOOT_MAX_MS,
  BootOverlay,
  FADE_MS,
  HOLD_MS,
  SIGNAL_LINE,
} from './boot-overlay';
import { CRAWL_MS, CRAWL_TITLE, OPENER_MS, OPENER_TEXT } from './opening-crawl';

const TYPE_MS = 1500;

vi.mock('@jc/boot-loader', () => ({
  BootText: ({
    bootMessages,
    onComplete,
  }: {
    bootMessages: string[];
    onComplete?: () => void;
  }) => {
    useEffect(() => {
      const timer = setTimeout(() => onComplete?.(), TYPE_MS);
      return () => clearTimeout(timer);
    }, []);
    return <div data-testid="boot-text">{bootMessages.join('\n')}</div>;
  },
}));

const overlay = () => screen.queryByTestId('boot-overlay');
const signalVisible = () =>
  getComputedStyle(screen.getByText(SIGNAL_LINE)).visibility === 'visible';

describe('BootOverlay', () => {
  beforeEach(() =>
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  );
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('types the boot lines, shows the signal, hands over, then removes itself after the fade', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion={false} crawl={false} onDone={onDone} />);
    expect(screen.getByTestId('boot-text').textContent).toContain(
      BOOT_LINES[0]
    );
    expect(signalVisible()).toBe(false);

    act(() => vi.advanceTimersByTime(TYPE_MS));
    expect(signalVisible()).toBe(true);

    act(() => vi.advanceTimersByTime(HOLD_MS - 1));
    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onDone).toHaveBeenCalledWith(false);
    expect(overlay()).toBeTruthy();

    act(() => vi.advanceTimersByTime(FADE_MS));
    expect(overlay()).toBeNull();
  });

  it('hands over anyway if the typing never completes', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion={false} crawl={false} onDone={onDone} />);
    act(() => vi.advanceTimersByTime(BOOT_MAX_MS));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('skips straight to the hand-over on any key or pointer press, once', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion={false} crawl={false} onDone={onDone} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.pointerDown(window);
    expect(onDone).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(TYPE_MS + HOLD_MS + FADE_MS));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(overlay()).toBeNull();
  });

  it('plays the opener and thank-you crawl before the boot readout', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion={false} crawl onDone={onDone} />);
    expect(overlay()?.getAttribute('data-phase')).toBe('opener');
    expect(screen.getByText(OPENER_TEXT)).toBeTruthy();

    act(() => vi.advanceTimersByTime(OPENER_MS));
    expect(overlay()?.getAttribute('data-phase')).toBe('crawl');
    expect(screen.getByText(CRAWL_TITLE)).toBeTruthy();
    expect(screen.getByText(/thank you for your curiosity/i)).toBeTruthy();

    act(() => vi.advanceTimersByTime(CRAWL_MS));
    expect(overlay()?.getAttribute('data-phase')).toBe('boot');
    expect(onDone).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(TYPE_MS));
    act(() => vi.advanceTimersByTime(HOLD_MS));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('skips the whole crawl with one key press without marking it watched', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion={false} crawl onDone={onDone} />);
    act(() => vi.advanceTimersByTime(OPENER_MS + 1000));
    fireEvent.keyDown(window, { key: ' ' });
    expect(onDone).toHaveBeenCalledWith(false);
    act(() => vi.advanceTimersByTime(FADE_MS));
    expect(overlay()).toBeNull();
  });

  it('renders nothing and finishes immediately under reduced motion', () => {
    const onDone = vi.fn();
    render(<BootOverlay reducedMotion crawl onDone={onDone} />);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(overlay()).toBeNull();
  });
});
