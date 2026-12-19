import type { EnhancedThemeOption } from '@jc/themes';

/** Hidden theme unlocked by the 404 easter egg; added through the theme provider's custom themes. */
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
      main: '#FF2BD6',
      light: '#FF7AE6',
      dark: '#C4009F',
      contrastText: '#0A0A12',
    },
    secondary: {
      main: '#00F0FF',
      light: '#7CF8FF',
      dark: '#00B8C4',
      contrastText: '#0A0A12',
    },
    error: { main: '#FF3355', light: '#FF7088', dark: '#C4002A' },
    warning: { main: '#FFD400', light: '#FFE566', dark: '#C4A300' },
    info: { main: '#7C5CFF', light: '#A893FF', dark: '#5236D6' },
    success: { main: '#39FF88', light: '#88FFB8', dark: '#00C45A' },
    background: { default: '#07070D', paper: '#11111C' },
    text: { primary: '#F2F0FF', secondary: '#A9A6C8' },
    divider: '#2A2840',
  },
  lightPalette: {
    mode: 'light',
    primary: {
      main: '#B8008F',
      light: '#E040B8',
      dark: '#80005F',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#007A85',
      light: '#00A3B0',
      dark: '#00535B',
      contrastText: '#FFFFFF',
    },
    error: { main: '#C4002A', light: '#E0405E', dark: '#8A001D' },
    warning: { main: '#8A6D00', light: '#B08C00', dark: '#5C4900' },
    info: { main: '#4A2DD6', light: '#7C5CFF', dark: '#311C99' },
    success: { main: '#00804A', light: '#00A35E', dark: '#005631' },
    background: { default: '#F4F1FF', paper: '#FFFFFF' },
    text: { primary: '#14121F', secondary: '#55526B' },
    divider: '#D9D4F0',
  },
};
