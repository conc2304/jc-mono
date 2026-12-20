import { useEffect } from 'react';

import { type EnhancedThemeOption, useEnhancedTheme } from '@jc/themes';

/**
 * Hidden theme unlocked by the 404 easter egg; added through the theme provider's custom themes.
 * Holographic foil: charcoal surfaces with pastel-foil light (see components/holo).
 */
export const SIGNAL_THEME: EnhancedThemeOption = {
  id: 'signal-404',
  name: 'Signal 404',
  description: 'Unlocked by finding every signal on the 404 page',
  category: 'custom',
  supportsLight: true,
  supportsDark: true,
  darkPalette: {
    mode: 'dark',
    primary: {
      main: '#FF8AD8',
      light: '#FFB8E8',
      dark: '#D052A8',
      contrastText: '#14121F',
    },
    secondary: {
      main: '#7FE6FF',
      light: '#B8F2FF',
      dark: '#3BB5D1',
      contrastText: '#14121F',
    },
    error: { main: '#FF7A9A', light: '#FFA8BC', dark: '#D8466B' },
    warning: { main: '#F4EA8A', light: '#F9F3BE', dark: '#C9BD4E' },
    info: { main: '#C3AEFF', light: '#DCD0FF', dark: '#8E72E6' },
    success: { main: '#8CF2C4', light: '#BDF8DD', dark: '#4CC493' },
    background: { default: '#0E0E13', paper: '#17171F' },
    text: { primary: '#F5F3FF', secondary: '#B9B5CE' },
    divider: '#2E2C3D',
  },
  lightPalette: {
    mode: 'light',
    primary: {
      main: '#A8247F',
      light: '#D05AA8',
      dark: '#741658',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#006F80',
      light: '#2C97A8',
      dark: '#004C58',
      contrastText: '#FFFFFF',
    },
    error: { main: '#C2183F', light: '#E04B6C', dark: '#86102B' },
    warning: { main: '#736300', light: '#9C8800', dark: '#4D4200' },
    info: { main: '#5A3ED0', light: '#8570E6', dark: '#3D2A94' },
    success: { main: '#0A7A52', light: '#3A9E78', dark: '#055236' },
    background: { default: '#F7F6FB', paper: '#FFFFFF' },
    text: { primary: '#14121F', secondary: '#55526B' },
    divider: '#DCD7EE',
  },
};

/**
 * Unlocking saves a copy of the theme to storage, and the provider prefers that copy on load.
 * Replace a stale saved copy so visitors who unlocked earlier get the current design.
 */
export const useSyncSignalTheme = () => {
  const { themes, addTheme } = useEnhancedTheme();
  const saved = themes.find((theme) => theme.id === SIGNAL_THEME.id);

  useEffect(() => {
    if (saved && JSON.stringify(saved) !== JSON.stringify(SIGNAL_THEME))
      addTheme(SIGNAL_THEME);
  }, [saved, addTheme]);
};
