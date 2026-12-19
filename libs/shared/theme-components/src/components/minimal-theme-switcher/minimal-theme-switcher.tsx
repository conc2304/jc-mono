import { Box, SimplePaletteColorOptions } from '@mui/material';

import {
  EnhancedThemeOption,
  useColorMode,
  useEnhancedTheme,
} from '@jc/themes';

import { ModeSwitcherButtonGroup } from '../mode-switcher-button-group';

/** Themes that can render in `resolvedMode` (same rule as EnhancedThemeSwitcher), in registry order. */
export const getModeCompatibleThemes = (
  themes: EnhancedThemeOption[],
  resolvedMode: 'light' | 'dark'
) =>
  themes.filter((theme) =>
    resolvedMode === 'dark'
      ? theme.supportsDark !== false
      : theme.supportsLight !== false
  );

export const MinimalThemeSwitcher = () => {
  const { themes, currentThemeId, changeTheme } = useEnhancedTheme();
  const { mode, setMode, resolvedMode, systemMode } = useColorMode();

  const getThemeColors = (theme: EnhancedThemeOption, currentMode: string) => {
    const palette =
      currentMode === 'dark' ? theme.darkPalette : theme.lightPalette;

    return [
      (palette.primary as SimplePaletteColorOptions).main,
      (palette.secondary as SimplePaletteColorOptions).main,
      (palette.error as SimplePaletteColorOptions).main,
      (palette.warning as SimplePaletteColorOptions).main,
      (palette.info as SimplePaletteColorOptions).main,
      (palette.success as SimplePaletteColorOptions).main,
    ];
  };

  const handleThemeSelect = (themeId: string, mode: 'light' | 'dark') => {
    changeTheme(themeId);
    setMode(mode);
  };

  const availableThemes = getModeCompatibleThemes(themes, resolvedMode);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        p: 2,
        height: '100%',
      }}
    >
      {/* Mode Toggle Button */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          flexShrink: 0,
          px: 2,
        }}
      >
        <ModeSwitcherButtonGroup
          compact
          mode={mode}
          resolvedMode={resolvedMode}
          systemMode={systemMode}
          onModeChange={(nextMode) => setMode(nextMode)}
        />
      </Box>

      {/* Theme Previews */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          flexGrow: 1,
          maxHeight: '100%',
          minHeight: 0,
          height: '100%',
          overflowY: 'auto',
        }}
      >
        {availableThemes.map((themeDisplay) => {
          const isSelected = themeDisplay.id === currentThemeId;

          const backgroundPaperLight =
            themeDisplay.lightPalette?.background?.paper ?? '#F1F1F1';
          const colorsLight = getThemeColors(themeDisplay, 'light');
          const backgroundPaperDark =
            themeDisplay.darkPalette?.background?.paper ?? '#DDD';
          const colorsDark = getThemeColors(themeDisplay, 'dark');

          return (
            <Box
              key={themeDisplay.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                p: 1,
                border: 2,
                borderStyle: 'dotted',
                borderColor: isSelected ? 'primary.main' : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: isSelected ? 'primary.main' : 'divider',
                },
              }}
            >
              {/* Background Paper Box */}
              {[
                {
                  bg: backgroundPaperLight,
                  colors: colorsLight,
                  mode: 'light' as const,
                },
                {
                  bg: backgroundPaperDark,
                  colors: colorsDark,
                  mode: 'dark' as const,
                },
              ].map(({ bg, colors, mode }, i) => (
                <Box
                  key={`${bg}-${colors[i].toString()}-${mode}`}
                  onClick={() =>
                    handleThemeSelect(themeDisplay.id, mode as 'light' | 'dark')
                  }
                  sx={{
                    width: '50%',
                    height: 32,
                    backgroundColor: bg,
                    border: '3px solid',
                    borderColor:
                      isSelected && mode === resolvedMode
                        ? 'success.main'
                        : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    p: 0.5,
                  }}
                >
                  {/* Color Palette Boxes */}
                  <Box
                    sx={(theme) => ({
                      display: 'flex',
                      gap: 0,
                      width: '100%',
                      height: '100%',
                      border: '3px dotted',
                      borderColor:
                        isSelected && mode === resolvedMode
                          ? theme.palette.getInvertedMode('primary')
                          : 'transparent',
                    })}
                  >
                    {colors.map((color, index) => (
                      <Box
                        key={index}
                        sx={{
                          flexGrow: 1,
                          height: '100%',
                          backgroundColor: color,
                          border: '1px solid rgba(0,0,0,0.1)',
                          borderRadius: 0.25,
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
