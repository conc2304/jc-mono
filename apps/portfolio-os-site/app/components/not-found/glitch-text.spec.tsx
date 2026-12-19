import { ThemeProvider, createTheme } from '@mui/material/styles';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GlitchText } from '@jc/ui-components';

// jsdom has no computed transforms for GSAP's ticker; the layers are created before any tween runs.
vi.mock('gsap', async (importOriginal) => {
  const actual = await importOriginal<typeof import('gsap')>();
  const timeline = { to: () => timeline, call: () => timeline };
  const gsap = Object.assign(Object.create(actual.gsap), {
    timeline: () => timeline,
    killTweensOf: vi.fn(),
  });
  return { ...actual, gsap, default: gsap };
});

const theme = createTheme();

const mockReducedMotion = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );

const renderHeading = (sx?: Parameters<typeof GlitchText>[0]['sx']) =>
  render(
    <ThemeProvider theme={theme}>
      <GlitchText component="h1" data-testid="glitch" sx={sx}>
        Page not found
      </GlitchText>
    </ThemeProvider>
  );

describe('GlitchText', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('applies object, function and array sx to the outer element', () => {
    renderHeading([
      { letterSpacing: '3px' },
      (t) => ({ color: t.palette.primary.main }),
    ]);
    const outer = screen.getByTestId('glitch');
    const style = getComputedStyle(outer);
    expect(style.letterSpacing).toBe('3px');
    expect(style.color).toBe('rgb(25, 118, 210)');
    expect(style.position).toBe('relative');
  });

  it('exposes one accessible reading and hides the visual copy', () => {
    renderHeading();
    expect(
      screen.getByRole('heading', { name: 'Page not found' })
    ).toBeTruthy();
    const hidden = screen
      .getByTestId('glitch')
      .querySelector('[aria-hidden="true"]');
    expect(hidden?.textContent).toBe('Page not found');
  });

  it('marks glitch layers as hidden from assistive technology', async () => {
    mockReducedMotion(false);
    renderHeading();
    await act(async () => undefined);
    fireEvent.mouseEnter(screen.getByTestId('glitch'));
    const layers = screen
      .getByTestId('glitch')
      .querySelectorAll('.glitch-layer');
    expect(layers.length).toBeGreaterThan(0);
    layers.forEach((layer) =>
      expect(layer.getAttribute('aria-hidden')).toBe('true')
    );
  });

  it('does not glitch under prefers-reduced-motion', async () => {
    mockReducedMotion(true);
    renderHeading();
    await act(async () => undefined);
    fireEvent.mouseEnter(screen.getByTestId('glitch'));
    expect(
      screen.getByTestId('glitch').querySelectorAll('.glitch-layer')
    ).toHaveLength(0);
  });
});
