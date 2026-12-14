import type { EnhancedThemeOption } from '@jc/themes';

import {
  clearCandidateThemeCache,
  resolveCandidatePalette,
  resolveCandidateTheme,
} from './resolve-candidate-theme';

const baseTheme = (
  overrides: Partial<EnhancedThemeOption> = {}
): EnhancedThemeOption => ({
  id: 'fixture-theme',
  name: 'Fixture',
  category: 'minimal',
  description: 'test',
  supportsLight: true,
  supportsDark: true,
  lightPalette: {
    mode: 'light',
    primary: { main: '#111111' },
    secondary: { main: '#222222' },
    background: { default: '#fafafa', paper: '#ffffff' },
    text: { primary: '#000000', secondary: '#333333' },
  },
  darkPalette: {
    mode: 'dark',
    primary: { main: '#abcdef' },
    secondary: { main: '#fedcba' },
    background: { default: '#101010', paper: '#202020' },
    text: { primary: '#eeeeee', secondary: '#cccccc' },
  },
  ...overrides,
});

describe('resolveCandidatePalette', () => {
  it('returns dark palette for dark mode when supported', () => {
    const palette = resolveCandidatePalette(baseTheme(), 'dark');
    expect(palette.primary?.main).toBe('#abcdef');
    expect(palette.background?.paper).toBe('#202020');
  });

  it('returns light palette for light mode when supported', () => {
    const palette = resolveCandidatePalette(baseTheme(), 'light');
    expect(palette.primary?.main).toBe('#111111');
    expect(palette.background?.paper).toBe('#ffffff');
  });

  it('falls back to light when dark is unsupported', () => {
    const palette = resolveCandidatePalette(
      baseTheme({ supportsDark: false }),
      'dark'
    );
    expect(palette.primary?.main).toBe('#111111');
  });

  it('falls back to dark when light is unsupported', () => {
    const palette = resolveCandidatePalette(
      baseTheme({ supportsLight: false }),
      'light'
    );
    expect(palette.primary?.main).toBe('#abcdef');
  });
});

describe('resolveCandidateTheme', () => {
  beforeEach(() => {
    clearCandidateThemeCache();
  });

  it('builds a theme whose palette matches the candidate mode', () => {
    const theme = resolveCandidateTheme(baseTheme(), 'dark');
    expect(theme.palette.primary.main.toLowerCase()).toBe('#abcdef');
    expect(theme.palette.background.paper.toLowerCase()).toBe('#202020');
    expect(theme.palette.text.primary.toLowerCase()).toBe('#eeeeee');
  });

  it('reuses the same instance for identical candidate + mode', () => {
    const option = baseTheme();
    const first = resolveCandidateTheme(option, 'light');
    const second = resolveCandidateTheme(option, 'light');
    expect(second).toBe(first);
  });

  it('does not reuse cache across modes', () => {
    const option = baseTheme();
    const light = resolveCandidateTheme(option, 'light');
    const dark = resolveCandidateTheme(option, 'dark');
    expect(dark).not.toBe(light);
    expect(dark.palette.mode).toBe('dark');
    expect(light.palette.mode).toBe('light');
  });

  it('invalidates when custom palette contents change', () => {
    const original = baseTheme({
      id: 'custom-1',
      category: 'custom',
    });
    const first = resolveCandidateTheme(original, 'dark');

    const edited: EnhancedThemeOption = {
      ...original,
      darkPalette: {
        ...original.darkPalette,
        primary: { main: '#00ff00' },
        background: { default: '#010101', paper: '#030303' },
      },
    };
    const second = resolveCandidateTheme(edited, 'dark');
    expect(second).not.toBe(first);
    expect(second.palette.primary.main.toLowerCase()).toBe('#00ff00');
    expect(second.palette.background.paper.toLowerCase()).toBe('#030303');
  });
});
