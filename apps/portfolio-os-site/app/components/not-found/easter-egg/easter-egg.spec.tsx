import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  EnhancedThemeProvider,
  enhancedThemes,
  useEnhancedTheme,
} from '@jc/themes';

import {
  EGG_TARGETS,
  EGG_WINDOW_MS,
  EasterEggProvider,
  type EggTarget,
  useEasterEgg,
} from './easter-egg';
import { SIGNAL_THEME } from './signal-theme';

const THEME_KEY = 'clyzby-app-theme';
const CUSTOM_THEMES_KEY = 'app-custom-themes';

function Probe() {
  const { found, unlocked, justUnlocked, report } = useEasterEgg();
  const { currentThemeId } = useEnhancedTheme();
  return (
    <>
      <output data-testid="found">{found.size}</output>
      <output data-testid="unlocked">{String(unlocked)}</output>
      <output data-testid="just">{String(justUnlocked)}</output>
      <output data-testid="theme">{currentThemeId}</output>
      {EGG_TARGETS.map((target) => (
        <button key={target} onClick={() => report(target)}>
          {target}
        </button>
      ))}
    </>
  );
}

const renderEgg = async () => {
  render(
    <EnhancedThemeProvider
      themes={enhancedThemes}
      defaultThemeId="developer-terminal"
      themeStorageKey={THEME_KEY}
    >
      <EasterEggProvider>
        <Probe />
      </EasterEggProvider>
    </EnhancedThemeProvider>
  );
  await act(async () => undefined);
};

const hit = (targets: readonly EggTarget[]) =>
  targets.forEach((target) =>
    fireEvent.click(screen.getByRole('button', { name: target }))
  );
const text = (id: string) => screen.getByTestId(id).textContent;

describe('404 easter egg', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('unlocks, applies and persists the hidden theme once every target is found', async () => {
    await renderEgg();
    hit(EGG_TARGETS.slice(0, -1));
    expect(text('found')).toBe('7');
    expect(text('unlocked')).toBe('false');

    hit(EGG_TARGETS.slice(-1));
    await act(async () => undefined);

    expect(text('unlocked')).toBe('true');
    expect(text('just')).toBe('true');
    expect(text('theme')).toBe(SIGNAL_THEME.id);
    expect(localStorage.getItem(THEME_KEY)).toBe(SIGNAL_THEME.id);
    expect(JSON.parse(localStorage.getItem(CUSTOM_THEMES_KEY) ?? '[]')).toEqual(
      [expect.objectContaining({ id: SIGNAL_THEME.id })]
    );
  });

  it('counts each target once', async () => {
    await renderEgg();
    hit(['barcode', 'barcode', 'digits', 'barcode']);
    expect(text('found')).toBe('2');
  });

  it('resets progress when the window expires and starts a fresh one', async () => {
    await renderEgg();
    hit(['registration', 'crosshair', 'barcode']);
    act(() => vi.advanceTimersByTime(EGG_WINDOW_MS - 1));
    expect(text('found')).toBe('3');

    act(() => vi.advanceTimersByTime(1));
    expect(text('found')).toBe('0');

    hit(['dots']);
    act(() => vi.advanceTimersByTime(EGG_WINDOW_MS - 1));
    expect(text('found')).toBe('1');
  });

  it('remembers an earlier unlock without re-announcing or changing the theme', async () => {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify([SIGNAL_THEME]));
    await renderEgg();

    expect(text('unlocked')).toBe('true');
    expect(text('just')).toBe('false');
    expect(text('theme')).toBe('developer-terminal');

    hit(['barcode']);
    expect(text('found')).toBe('0');
  });
});
