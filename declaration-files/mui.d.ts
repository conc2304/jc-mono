import type { CSSProperties, Theme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface BreakpointOverrides {
    // Add custom height breakpoints
    shortHeight: true;
    mediumHeight: true;
    tallHeight: true;
  }

  // Allow for custom mixins to be added
  interface Mixins {
    taskbar: CSSProperties;
    window: {
      titleBar: CSSProperties;
    };
    desktopIcon: CSSProperties;
    paper: CSSProperties;
  }

  interface ZIndex {
    window: number;
  }

  type PaletteOptionName =
    | 'primary'
    | 'secondary'
    | 'error'
    | 'warning'
    | 'info'
    | 'success';
  interface Palette {
    getInvertedMode(): 'light' | 'dark';
    getInvertedMode(paletteColor: PaletteOptionName): string;
    getInvertedMode(paletteColor: PaletteOptionName, reInvert: boolean): string;
    getHighestContrastColor<T extends string>(
      background: string,
      semanticColors: readonly T[],
      theme: Theme
    ): { colorKey: T; variant: 'main' | 'light' | 'dark'; hex: string };
  }

  interface TypographyVariants {
    display: CSSProperties;
    displayOutline?: CSSProperties;
    monospace: CSSProperties;
  }

  interface TypographyVariantsOptions {
    display?: CSSProperties;
    displayOutline?: CSSProperties;
    monospace?: CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    display: true;
    displayOutline: true;
    monospace: true;
  }
}
