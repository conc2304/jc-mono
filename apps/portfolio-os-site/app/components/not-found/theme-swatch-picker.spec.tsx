import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EnhancedThemeProvider, enhancedThemes } from '@jc/themes';

import {
  getPageCount,
  getPageForTheme,
  getPageSlots,
  getSwatchSample,
} from './theme-picker-model';
import { ThemeSwatchPicker } from './theme-swatch-picker';
import { useNotFoundTokens } from './use-not-found-tokens';

const THEME_KEY = 'clyzby-app-theme';
const MODE_KEY = 'clyzby-app-color-mode';

function Picker() {
  return <ThemeSwatchPicker tokens={useNotFoundTokens()} />;
}

const renderPicker = async () => {
  render(
    <EnhancedThemeProvider
      themes={enhancedThemes}
      defaultThemeId="developer-terminal"
      defaultColorMode="system"
      themeStorageKey={THEME_KEY}
      colorModeStorageKey={MODE_KEY}
    >
      <Picker />
    </EnhancedThemeProvider>
  );
  await act(async () => undefined);
};

const swatches = () =>
  within(screen.getByRole('list')).queryAllByRole('button');
const pressed = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-pressed');

describe('theme picker model', () => {
  it('pages all 14 themes six at a time in registry order', () => {
    expect(getPageCount(enhancedThemes.length)).toBe(3);
    const pages = [0, 1, 2].map((p) => getPageSlots(enhancedThemes, p));
    expect(
      pages
        .flat()
        .filter(Boolean)
        .map((t) => t?.id)
    ).toEqual(enhancedThemes.map((t) => t.id));
    expect(pages[2]).toHaveLength(6);
    expect(pages[2].filter((slot) => slot === null)).toHaveLength(4);
  });

  it('finds the page holding a theme', () => {
    expect(getPageForTheme(enhancedThemes, 'developer-terminal')).toBe(0);
    expect(getPageForTheme(enhancedThemes, 'liberty-city')).toBe(2);
    expect(getPageForTheme(enhancedThemes, 'missing')).toBe(0);
  });

  it('samples real primary and background colours for the requested mode', () => {
    const liberty = enhancedThemes.find((t) => t.id === 'liberty-city');
    if (!liberty) throw new Error('liberty-city theme missing');
    expect(getSwatchSample(liberty, 'light')).toEqual({
      primary: '#e64a19',
      background: '#f5f5f5',
    });
    expect(getSwatchSample(liberty, 'dark')).toEqual({
      primary: '#ff6b35',
      background: '#121212',
    });
  });
});

describe('ThemeSwatchPicker', () => {
  afterEach(cleanup);

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(THEME_KEY, 'liberty-city');
    localStorage.setItem(MODE_KEY, 'light');
  });

  it('opens on the selected theme page and marks the selection', async () => {
    await renderPicker();
    expect(screen.getByText('3 / 3')).toBeTruthy();
    expect(swatches()).toHaveLength(2);
    expect(pressed('Liberty City theme')).toBe('true');
    expect(pressed('Arasaka theme')).toBe('false');
  });

  it('browses pages without changing theme or mode', async () => {
    await renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Next themes' }));
    expect(screen.getByText('1 / 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous themes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous themes' }));
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(swatches()).toHaveLength(6);

    expect(localStorage.getItem(THEME_KEY)).toBe('liberty-city');
    expect(localStorage.getItem(MODE_KEY)).toBe('light');
  });

  it('selects a theme through the provider and persists it', async () => {
    await renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Previous themes' }));
    const target = swatches()[0];
    const name = target.getAttribute('aria-label') ?? '';
    fireEvent.click(target);
    await act(async () => undefined);

    expect(pressed(name)).toBe('true');
    expect(
      swatches().filter((s) => s.getAttribute('aria-pressed') === 'true')
    ).toHaveLength(1);
    expect(localStorage.getItem(THEME_KEY)).toBe(enhancedThemes[6].id);
    expect(localStorage.getItem(MODE_KEY)).toBe('light');
    expect(screen.getByText('2 / 3')).toBeTruthy();
  });

  it('keeps the browsed page when switching mode and offers every mode', async () => {
    await renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Next themes' }));
    expect(screen.getByText('1 / 3')).toBeTruthy();

    for (const mode of ['Dark mode', 'System mode', 'Light mode']) {
      fireEvent.click(screen.getByRole('button', { name: mode }));
      await act(async () => undefined);
      expect(pressed(mode)).toBe('true');
      expect(screen.getByText('1 / 3')).toBeTruthy();
    }
    expect(localStorage.getItem(MODE_KEY)).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('liberty-city');
  });
});
