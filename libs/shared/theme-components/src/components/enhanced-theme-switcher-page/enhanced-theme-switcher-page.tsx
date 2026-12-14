// TODO Refactor into smaller components
import React, { useRef, useState } from 'react';
import {
  Box,
  Container,
  Grid,
  Paper,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Card,
  CardContent,
  Stack,
  Alert,
  Switch,
  FormControlLabel,
  Tabs,
  Tab,
  AppBar,
  Toolbar,
  useTheme,
  styled,
  alpha,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Palette as PaletteIcon,
  Monitor as MonitorIcon,
  Visibility,
  Save,
  RestartAlt,
  PlayArrow,
  Close,
} from '@mui/icons-material';

import {
  EnhancedThemeOption,
  useColorMode,
  useEnhancedTheme,
} from '@jc/themes';
import { AugmentedButton, TitleBarName } from '@jc/ui-components';

import { ColorModeSwitcherSpeedDial } from '../color-mode-switcher-speed-dial';
import { ThemePreviewVignette } from './theme-preview-vignette';
import { ThemeSelectorTile } from './theme-selector-tile';

// Styled Components with Cyberpunk Aesthetic
/** Matches global MuiPaper fill so section title tabs can share the same paint. */
const cyberPaperBackground = (theme: {
  palette: { background: { paper: string } };
}) => alpha(theme.palette.background.paper, 0.7);

const CyberPaper = styled(Paper)(({ theme }) => ({
  backgroundColor: cyberPaperBackground(theme),
  border: `2px solid ${theme.palette.primary.main}`,
  borderRadius: 0,
  boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.3)}`,
  overflow: 'hidden',
}));

/** Section paper with a TitleBarName tab sitting on the top border (not inside). */
const CyberPaperSection = ({
  title,
  icon,
  color,
  borderColor,
  children,
  paperSx,
  sx,
}: {
  title: string;
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  children: React.ReactNode;
  paperSx?: object;
  sx?: object;
}) => {
  const theme = useTheme();

  return (
    <Box
      className="CyberPaperSection--root"
      sx={{ position: 'relative', ...sx }}
    >
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'flex-end',
          px: 2,
          // Sit the tab on the paper's top edge (TitleBar uses -2px bottom border).
          mb: '-2px',
        }}
      >
        <TitleBarName
          asWindowTab={false}
          icon={icon}
          title={title}
          background={cyberPaperBackground(theme)}
          color={color}
          borderColor={borderColor}
        />
      </Box>
      <CyberPaper sx={{ borderColor, ...paperSx }}>{children}</CyberPaper>
    </Box>
  );
};

const CyberCard = styled(Card)(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: 0,
  boxShadow: 'none',
  transition: 'all 0.3s ease',
  '&:hover': {
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 15px ${alpha(theme.palette.primary.main, 0.2)}`,
  },
}));

const CyberButton = styled(Button)(({ theme }) => ({
  borderRadius: 0,
  border: `2px solid ${theme.palette.primary.main}`,

  fontSize: '12px',
  fontWeight: 'bold',
  letterSpacing: '2px',
  textTransform: 'uppercase',
  padding: '12px 24px',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.3)}`,
  },
}));

const CyberTextField = styled(TextField)(({ theme }) => ({
  '& .MuiInputLabel-root': {
    color: theme.palette.primary.main,

    fontSize: '12px',
    fontWeight: 'bold',
    letterSpacing: '2px',
    textTransform: 'uppercase',
  },
  '& .MuiOutlinedInput-root': {
    fontSize: '12px',
    borderRadius: 0,
    '& fieldset': {
      borderColor: theme.palette.divider,
      borderWidth: '2px',
    },
    '&:hover fieldset': {
      borderColor: theme.palette.primary.main,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      borderWidth: '2px',
    },
  },
}));

const CyberSelect = styled(Select)(({ theme }) => ({
  fontSize: '12px',
  borderRadius: 0,
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: theme.palette.divider,
    borderWidth: '2px',
  },
  '&:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: theme.palette.primary.main,
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: theme.palette.primary.main,
    borderWidth: '2px',
  },
}));

const CyberTypography = styled(Typography)(() => ({
  fontWeight: 'bold',
  letterSpacing: '2px',
  textTransform: 'uppercase',
}));

const StatusIndicator = styled(Box)<{ colors: string[] }>(({ colors }) => {
  // Pre-calculate the keyframes object
  const keyframeSteps: Record<string, { backgroundColor: string }> = {};

  colors.forEach((color, index) => {
    const percentage = `${Math.round((index / colors.length) * 100)}%`;
    keyframeSteps[percentage] = { backgroundColor: color };
  });

  // Ensure loop back to first color
  keyframeSteps['100%'] = { backgroundColor: colors[0] };

  const pulseSec = 2;
  const rotateSec = colors.length * pulseSec;
  return {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    backgroundColor: colors[0],
    animation: `colorRotate ${rotateSec}s infinite linear, pulse ${pulseSec}s infinite ease-in-out`,

    '@keyframes colorRotate': keyframeSteps,

    '@keyframes pulse': {
      '0%, 100%': { opacity: 1, transform: 'scale(1)' },
      '50%': { opacity: 0.7, transform: 'scale(0.9)' },
    },
  };
});

export const ThemeCustomizerPage: React.FC = () => {
  const theme = useTheme();
  const {
    themes,
    currentThemeId,
    currentTheme,
    changeTheme,
    addTheme,
    removeTheme,
    isHydrated,
  } = useEnhancedTheme();

  const { mode, resolvedMode, systemMode } = useColorMode();

  const [isCustomizing, setIsCustomizing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'success' });
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    themeId: string;
    themeName: string;
  }>({ open: false, themeId: '', themeName: '' });

  // Custom theme state
  const [customColors, setCustomColors] = useState({
    primary: '#00ffff',
    secondary: '#ff00ff',
    warning: '#ffff00',
    error: '#ff0040',
    success: '#00ff40',
    info: '#4080ff',
    background: '#0a0a0a',
    paper: '#1a1a1a',
    textPrimary: '#ffffff',
    textSecondary: '#cccccc',
  });

  // Get current theme palette
  const currentPalette = currentTheme
    ? resolvedMode === 'dark'
      ? currentTheme.darkPalette
      : currentTheme.lightPalette
    : {};

  const scrollContainer = useRef<HTMLDivElement>(null);

  const handleColorChange = (colorKey: string, value: string) => {
    setCustomColors((prev) => ({
      ...prev,
      [colorKey]: value,
    }));
  };

  const handleThemeChange = (themeId: string) => {
    changeTheme(themeId);
    setSnackbar({
      open: true,
      message: `Theme changed to ${themes.find((t) => t.id === themeId)?.name}`,
      severity: 'success',
    });
  };

  const applyCustomTheme = () => {
    const newTheme: EnhancedThemeOption = {
      id: `custom-${Date.now()}`,
      name: 'Custom Theme',
      category: 'custom',
      description: 'Your custom creation',
      lightPalette: {
        primary: { main: customColors.primary },
        secondary: { main: customColors.secondary },
        warning: { main: customColors.warning },
        error: { main: customColors.error },
        success: { main: customColors.success },
        info: { main: customColors.info },
        background: {
          default: customColors.background,
          paper: customColors.paper,
        },
        text: {
          primary: customColors.textPrimary,
          secondary: customColors.textSecondary,
        },
      },
      darkPalette: {
        primary: { main: customColors.primary },
        secondary: { main: customColors.secondary },
        warning: { main: customColors.warning },
        error: { main: customColors.error },
        success: { main: customColors.success },
        info: { main: customColors.info },
        background: {
          default: customColors.background,
          paper: customColors.paper,
        },
        text: {
          primary: customColors.textPrimary,
          secondary: customColors.textSecondary,
        },
      },
    };

    addTheme(newTheme);
    changeTheme(newTheme.id);
    setIsCustomizing(false);
    setSnackbar({
      open: true,
      message: 'Custom theme created and applied!',
      severity: 'success',
    });
  };

  const handleDeleteTheme = (themeId: string, themeName: string) => {
    setDeleteDialog({
      open: true,
      themeId,
      themeName,
    });
  };

  const confirmDeleteTheme = () => {
    removeTheme(deleteDialog.themeId);
    setDeleteDialog({ open: false, themeId: '', themeName: '' });
    setSnackbar({
      open: true,
      message: `Theme "${deleteDialog.themeName}" deleted`,
      severity: 'success',
    });
  };

  const resetCustomColors = () => {
    setCustomColors({
      primary: '#00ffff',
      secondary: '#ff00ff',
      warning: '#ffff00',
      error: '#ff0040',
      success: '#00ff40',
      info: '#4080ff',
      background: '#0a0a0a',
      paper: '#1a1a1a',
      textPrimary: '#ffffff',
      textSecondary: '#cccccc',
    });
  };

  // Color Input Component
  const ColorInput: React.FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
  }> = ({ label, value, onChange }) => (
    <Box sx={{ mb: 3 }}>
      <CyberTypography
        variant="caption"
        sx={{ mb: 1, display: 'block', color: 'primary.main' }}
      >
        {label}
      </CyberTypography>
      <Stack direction="row" spacing={2} alignItems="center">
        <Box
          component="input"
          type="color"
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            onChange(e.target.value)
          }
          sx={{
            width: 60,
            height: 40,
            border: `2px solid ${theme.palette.primary.main}`,
            borderRadius: 0,
            cursor: 'pointer',
            backgroundColor: value,
          }}
        />
        <CyberTextField
          size="small"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          sx={{ flex: 1 }}
          slotProps={{
            htmlInput: { style: { fontSize: '12px' } },
          }}
        />
      </Stack>
    </Box>
  );

  // Show loading state if not hydrated
  if (!isHydrated) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <Typography>Loading theme configuration...</Typography>
      </Box>
    );
  }

  return (
    <Box
      className="EnhancedThemeSwitcher--root"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'background.default',
      }}
    >
      {/* Header */}
      <AppBar
        position="static"
        elevation={0}
        sx={{
          backgroundColor: 'background.paper',
          borderBottom: `2px solid ${theme.palette.primary.main}`,
        }}
      >
        <Toolbar sx={{ flexWrap: 'wrap', justifyContent: 'center', py: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flexGrow: 1,
              flexWrap: 'wrap',
            }}
          >
            <Box>
              <CyberTypography variant="h3" color="primary">
                THEME_CONTROL_CENTER
              </CyberTypography>
              <Typography variant="caption" color="success">
                Advanced theme management & customizations
              </Typography>
            </Box>
          </Box>
          <ColorModeSwitcherSpeedDial spacing={0} />
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Container
        className="EnhancedThemeSwitcher--main-content"
        maxWidth="xl"
        ref={scrollContainer}
        sx={{
          pt: 4,
          pb: 4,
          height: '100%',
          overflow: 'hidden',
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          // Layout against the Theme Picker window width, not the viewport.
          containerType: 'inline-size',
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gap: 4,
            flex: 1,
            minHeight: 0,
            gridTemplateColumns: '1fr',
            overflowY: 'auto',
            // ~768px content width: keep side-by-side until the window is actually narrow.
            '@container (min-width: 48rem)': {
              gridTemplateColumns: 'minmax(13.125rem, 1fr) 2fr',
              gridTemplateRows: 'minmax(0, 1fr)',
              overflow: 'hidden',
            },
          }}
        >
          {/* Theme Selector Panel */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              maxHeight: '40vh',
              '@container (min-width: 48rem)': {
                maxHeight: 'none',
                height: '100%',
              },
            }}
          >
            <CyberPaperSection
              title="THEME_SELECTOR"
              icon={<PaletteIcon fontSize="small" />}
              color={theme.palette.primary.main}
              borderColor={theme.palette.primary.main}
              sx={{
                minWidth: '13.125rem', // 210px
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
              paperSx={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  p: 3,
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                }}
              >
                <Stack spacing={2}>
                  {themes.map((themeOption) => (
                    <ThemeSelectorTile
                      key={themeOption.id}
                      themeOption={themeOption}
                      selected={currentThemeId === themeOption.id}
                      resolvedMode={resolvedMode}
                      onSelect={handleThemeChange}
                      onDelete={handleDeleteTheme}
                    />
                  ))}
                </Stack>
              </Box>
            </CyberPaperSection>
          </Box>

          {/* Main Content Area */}
          <Box
            sx={{
              minWidth: 0,
              minHeight: 0,
              '@container (min-width: 48rem)': {
                height: '100%',
                overflowY: 'auto',
              },
            }}
          >
            {isCustomizing ? (
              /* Theme Customizer */
              <Stack spacing={4}>
                <CyberPaperSection
                  title="THEME_CUSTOMIZER"
                  icon={<PaletteIcon fontSize="small" />}
                  color={theme.palette.warning.main}
                  borderColor={theme.palette.warning.main}
                >
                  <Box sx={{ p: 4 }}>
                    <Grid container spacing={4}>
                      {/* Core Colors */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{
                            color: 'secondary.main',
                            mb: 3,
                            pb: 1,
                            borderBottom: `1px solid ${theme.palette.secondary.main}`,
                          }}
                        >
                          Core Colors
                        </CyberTypography>
                        <ColorInput
                          label="Primary"
                          value={customColors.primary}
                          onChange={(v) => handleColorChange('primary', v)}
                        />
                        <ColorInput
                          label="Secondary"
                          value={customColors.secondary}
                          onChange={(v) => handleColorChange('secondary', v)}
                        />
                        <ColorInput
                          label="Success"
                          value={customColors.success}
                          onChange={(v) => handleColorChange('success', v)}
                        />
                      </Grid>

                      {/* Status Colors */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{
                            color: 'secondary.main',
                            mb: 3,
                            pb: 1,
                            borderBottom: `1px solid ${theme.palette.secondary.main}`,
                          }}
                        >
                          Status Colors
                        </CyberTypography>
                        <ColorInput
                          label="Warning"
                          value={customColors.warning}
                          onChange={(v) => handleColorChange('warning', v)}
                        />
                        <ColorInput
                          label="Error"
                          value={customColors.error}
                          onChange={(v) => handleColorChange('error', v)}
                        />
                        <ColorInput
                          label="Info"
                          value={customColors.info}
                          onChange={(v) => handleColorChange('info', v)}
                        />
                      </Grid>

                      {/* Background Colors */}
                      <Grid size={{ xs: 12 }}>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{
                            color: 'secondary.main',
                            mb: 3,
                            pb: 1,
                            borderBottom: `1px solid ${theme.palette.secondary.main}`,
                          }}
                        >
                          Background & Text
                        </CyberTypography>
                        <Grid container spacing={3}>
                          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <ColorInput
                              label="Background"
                              value={customColors.background}
                              onChange={(v) =>
                                handleColorChange('background', v)
                              }
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <ColorInput
                              label="Paper"
                              value={customColors.paper}
                              onChange={(v) => handleColorChange('paper', v)}
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <ColorInput
                              label="Text Primary"
                              value={customColors.textPrimary}
                              onChange={(v) =>
                                handleColorChange('textPrimary', v)
                              }
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <ColorInput
                              label="Text Secondary"
                              value={customColors.textSecondary}
                              onChange={(v) =>
                                handleColorChange('textSecondary', v)
                              }
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    </Grid>

                    {/* Action Buttons */}
                    <Box
                      sx={{
                        mt: 6,
                        pt: 4,
                        borderTop: `2px solid ${theme.palette.primary.main}`,
                      }}
                    >
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={2}
                      >
                        <AugmentedButton
                          variant="outlined"
                          color="success"
                          size="large"
                          shape="buttonLeftTop"
                          onClick={applyCustomTheme}
                          startIcon={<Save />}
                          sx={{ flex: 1 }}
                        >
                          Apply Custom Theme
                        </AugmentedButton>

                        <AugmentedButton
                          variant="outlined"
                          color="error"
                          size="large"
                          shape="buttonMiddle"
                          onClick={resetCustomColors}
                          startIcon={<RestartAlt />}
                        >
                          Reset
                        </AugmentedButton>

                        <AugmentedButton
                          variant="outlined"
                          color="warning"
                          size="large"
                          shape="buttonRightTop"
                          onClick={() => setIsCustomizing(false)}
                          startIcon={<Close />}
                        >
                          Exit
                        </AugmentedButton>
                      </Stack>
                    </Box>
                  </Box>
                </CyberPaperSection>

                <CyberPaperSection
                  title="LIVE_PREVIEW"
                  icon={<Visibility fontSize="small" />}
                  color={theme.palette.info.main}
                  borderColor={theme.palette.info.main}
                >
                  <ThemePreviewVignette colors={customColors} />
                </CyberPaperSection>
              </Stack>
            ) : (
              /* Theme Details & Preview */
              <Stack spacing={4}>
                {/* Current Theme Details */}
                <CyberPaperSection
                  title="CURRENT_THEME"
                  icon={<MonitorIcon fontSize="small" />}
                  color={theme.palette.secondary.main}
                  borderColor={theme.palette.secondary.main}
                >
                  <Box sx={{ p: 4 }}>
                    <Grid container spacing={4}>
                      <Grid size={{ xs: 12, lg: 8 }}>
                        <Box sx={{ mb: 3 }}>
                          <Typography
                            variant="h5"
                            sx={{
                              color: 'success.main',

                              fontWeight: 'bold',
                            }}
                          >
                            {currentTheme?.name || 'No Theme Selected'}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: 'text.secondary',

                              mt: 1,
                            }}
                          >
                            {currentTheme?.description ||
                              'Please select a theme'}
                          </Typography>
                        </Box>

                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ flexWrap: 'wrap', gap: 1 }}
                        >
                          <Chip
                            label={
                              currentTheme?.category?.toUpperCase() || 'NONE'
                            }
                            size="small"
                            variant="outlined"
                            sx={{
                              borderRadius: 0,
                              color: 'info.main',
                              borderColor: 'info.main',

                              fontSize: '10px',
                            }}
                          />
                          <Chip
                            label={`${resolvedMode.toUpperCase()}_MODE`}
                            size="small"
                            variant="outlined"
                            sx={{
                              borderRadius: 0,
                              color: 'warning.main',
                              borderColor: 'warning.main',

                              fontSize: '10px',
                            }}
                          />
                          {mode === 'system' && (
                            <Chip
                              label={`SYSTEM_${systemMode?.toUpperCase()}`}
                              size="small"
                              variant="outlined"
                              sx={{
                                borderRadius: 0,
                                color: 'secondary.main',
                                borderColor: 'secondary.main',

                                fontSize: '10px',
                              }}
                            />
                          )}
                        </Stack>
                      </Grid>

                      {/* Color Palette */}
                      <Grid size={{ xs: 12, lg: 4 }}>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{ color: 'primary.main', mb: 2 }}
                        >
                          Color Palette
                        </CyberTypography>
                        {currentPalette && (
                          <Grid container spacing={1}>
                            {Object.entries(currentPalette)
                              .filter(([key]) =>
                                [
                                  'primary',
                                  'secondary',
                                  'warning',
                                  'error',
                                  'success',
                                  'info',
                                ].includes(key)
                              )
                              .map(([key, value]) => (
                                <Grid size={{ xs: 4 }} key={key}>
                                  <Box sx={{ textAlign: 'center' }}>
                                    <Box
                                      data-augmented-ui="all-hex-alt border"
                                      title={key}
                                      sx={{
                                        mx: 'auto',
                                        mb: 1,
                                        backgroundColor: value.main,
                                        cursor: 'pointer',
                                        transition: 'transform 0.3s ease',
                                        '&[data-augmented-ui]': {
                                          // Size via aug only so hex keeps its aspect ratio.
                                          '--aug-all-width': '3.125rem', // 50px
                                          '--aug-border-all': '2px',
                                          '--aug-border-bg':
                                            theme.palette.divider,
                                        },
                                        '&:hover': {
                                          transform: 'scale(1.1)',
                                          zIndex: 1,
                                          '&[data-augmented-ui]': {
                                            '--aug-border-bg':
                                              theme.palette.primary.main,
                                          },
                                        },
                                      }}
                                    />
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        fontSize: '10px',
                                        textTransform: 'uppercase',
                                        color: 'text.secondary',
                                        display: 'block',
                                      }}
                                    >
                                      {key}
                                    </Typography>
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        fontSize: '9px',
                                        color: 'text.secondary',
                                        display: 'block',
                                        mt: 0.5,
                                      }}
                                    >
                                      {value.main}
                                    </Typography>
                                  </Box>
                                </Grid>
                              ))}
                          </Grid>
                        )}
                      </Grid>
                    </Grid>
                  </Box>
                </CyberPaperSection>

                {/* Theme Statistics */}
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <CyberCard
                      sx={{ borderColor: 'success.main', textAlign: 'center' }}
                    >
                      <CardContent>
                        <Typography
                          variant="h3"
                          sx={{
                            color: 'success.main',

                            fontWeight: 'bold',
                          }}
                        >
                          {themes.length}
                        </Typography>
                        <CyberTypography
                          variant="caption"
                          sx={{ color: 'text.secondary' }}
                        >
                          Available Themes
                        </CyberTypography>
                      </CardContent>
                    </CyberCard>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <CyberCard
                      sx={{ borderColor: 'warning.main', textAlign: 'center' }}
                    >
                      <CardContent>
                        <Typography
                          variant="h3"
                          sx={{
                            color: 'warning.main',

                            fontWeight: 'bold',
                          }}
                        >
                          {resolvedMode === 'dark' ? 'DARK' : 'LIGHT'}
                        </Typography>
                        <CyberTypography
                          variant="caption"
                          sx={{ color: 'text.secondary' }}
                        >
                          Current Mode
                        </CyberTypography>
                      </CardContent>
                    </CyberCard>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <CyberCard
                      sx={{ borderColor: 'info.main', textAlign: 'center' }}
                    >
                      <CardContent>
                        <Typography
                          variant="h3"
                          sx={{
                            color: 'info.main',

                            fontWeight: 'bold',
                          }}
                        >
                          {themes.filter((t) => t.category === 'custom').length}
                        </Typography>
                        <CyberTypography
                          variant="caption"
                          sx={{ color: 'text.secondary', display: 'block' }}
                        >
                          Custom Themes
                        </CyberTypography>
                        <CyberButton
                          size="small"
                          variant={isCustomizing ? 'contained' : 'outlined'}
                          onClick={() => {
                            setIsCustomizing(!isCustomizing);
                            if (scrollContainer.current) {
                              scrollContainer.current.scrollTo({
                                top: 0,
                                behavior: 'smooth',
                              });
                            }
                          }}
                          sx={{
                            mt: 1.5,
                            borderColor: 'warning.main',
                            color: isCustomizing
                              ? 'background.default'
                              : 'warning.main',
                            backgroundColor: isCustomizing
                              ? 'warning.main'
                              : 'transparent',
                            '&:hover': {
                              backgroundColor: isCustomizing
                                ? 'warning.main'
                                : alpha(theme.palette.warning.main, 0.1),
                            },
                          }}
                          startIcon={<PaletteIcon fontSize="small" />}
                        >
                          {isCustomizing ? 'Exit Customizer' : 'Create Custom'}
                        </CyberButton>
                      </CardContent>
                    </CyberCard>
                  </Grid>
                </Grid>

                {/* Component Showcase */}
                <CyberPaperSection
                  title="COMPONENT_SHOWCASE"
                  icon={<PlayArrow fontSize="small" />}
                  color={theme.palette.info.main}
                  borderColor={theme.palette.info.main}
                >
                  <Box sx={{ p: 4 }}>
                    <Tabs
                      value={activeTab}
                      onChange={(_, newValue) => setActiveTab(newValue)}
                      sx={{
                        mb: 4,
                        '& .MuiTab-root': {
                          fontSize: '12px',
                          fontWeight: 'bold',
                          textTransform: 'uppercase',
                          letterSpacing: '1px',
                        },
                        '& .MuiTabs-indicator': {
                          height: '3px',
                          backgroundColor: theme.palette.primary.main,
                        },
                      }}
                    >
                      <Tab label="Buttons" />
                      <Tab label="Status" />
                      <Tab label="Typography" />
                      <Tab label="Forms" />
                    </Tabs>

                    {/* Tab Content */}
                    {activeTab === 0 && (
                      <Box>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{ color: 'secondary.main', mb: 3 }}
                        >
                          Button Variations
                        </CyberTypography>
                        <Grid container spacing={2}>
                          {[
                            { label: 'Primary Button', color: 'primary' },
                            { label: 'Secondary Button', color: 'secondary' },
                            { label: 'Success Button', color: 'success' },
                            { label: 'Warning Button', color: 'warning' },
                            { label: 'Error Button', color: 'error' },
                            { label: 'Info Button', color: 'info' },
                          ].map((btn, index) => (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                              <Button
                                fullWidth
                                variant="contained"
                                color={btn.color as any}
                                sx={{
                                  borderRadius: 0,

                                  fontSize: '12px',
                                  fontWeight: 'bold',
                                  textTransform: 'uppercase',
                                  py: 2,
                                  border: `2px solid`,
                                  borderColor: `${btn.color}.main`,
                                }}
                              >
                                {btn.label}
                              </Button>
                            </Grid>
                          ))}
                        </Grid>
                      </Box>
                    )}

                    {activeTab === 1 && (
                      <Box>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{ color: 'secondary.main', mb: 3 }}
                        >
                          Status Cards
                        </CyberTypography>
                        <Grid container spacing={2}>
                          {[
                            {
                              type: 'success',
                              title: 'System Online',
                              message: 'All systems operational',
                              color: theme.palette.success.main,
                            },
                            {
                              type: 'warning',
                              title: 'Low Resources',
                              message: 'Memory usage at 85%',
                              color: theme.palette.warning.main,
                            },
                            {
                              type: 'error',
                              title: 'Connection Failed',
                              message: 'Unable to connect to server',
                              color: theme.palette.error.main,
                            },
                            {
                              type: 'info',
                              title: 'Update Available',
                              message: 'New theme version ready',
                              color: theme.palette.info.main,
                            },
                          ].map((status, index) => (
                            <Grid size={{ xs: 12, md: 6 }} key={index}>
                              <Alert
                                severity={status.type as any}
                                sx={{
                                  borderRadius: 0,
                                  border: `2px solid ${status.color}`,
                                  backgroundColor: alpha(status.color, 0.1),
                                  '& .MuiAlert-message': {},
                                  '& .MuiAlert-icon': {
                                    fontSize: '20px',
                                  },
                                }}
                              >
                                <Typography
                                  variant="subtitle2"
                                  sx={{ fontWeight: 'bold', mb: 0.5 }}
                                >
                                  {status.title}
                                </Typography>
                                <Typography variant="caption">
                                  {status.message}
                                </Typography>
                              </Alert>
                            </Grid>
                          ))}
                        </Grid>
                      </Box>
                    )}

                    {activeTab === 2 && (
                      <Box>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{ color: 'secondary.main', mb: 3 }}
                        >
                          Typography Scale
                        </CyberTypography>
                        <Stack spacing={2}>
                          <Typography
                            variant="h2"
                            sx={{
                              color: 'primary.main',

                              fontWeight: 'bold',
                            }}
                          >
                            H1 - Primary Heading
                          </Typography>
                          <Typography
                            variant="h3"
                            sx={{
                              color: 'secondary.main',

                              fontWeight: 'bold',
                            }}
                          >
                            H2 - Secondary Heading
                          </Typography>
                          <Typography
                            variant="h4"
                            sx={{
                              color: 'text.primary',

                              fontWeight: 'semibold',
                            }}
                          >
                            H3 - Tertiary Heading
                          </Typography>
                          <Typography
                            variant="body1"
                            sx={{
                              color: 'text.primary',
                            }}
                          >
                            Body text with normal weight and primary color
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: 'text.secondary',
                            }}
                          >
                            Secondary text with smaller size and muted color
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'info.main',

                              fontWeight: 'bold',
                              textTransform: 'uppercase',
                              letterSpacing: '2px',
                            }}
                          >
                            Label text - uppercase and tracked
                          </Typography>
                        </Stack>
                      </Box>
                    )}

                    {activeTab === 3 && (
                      <Box>
                        <CyberTypography
                          variant="subtitle2"
                          sx={{ color: 'secondary.main', mb: 3 }}
                        >
                          Form Elements
                        </CyberTypography>
                        <Grid container spacing={4}>
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Stack spacing={3}>
                              <CyberTextField
                                fullWidth
                                label="Input Field"
                                placeholder="Enter text here..."
                                variant="outlined"
                              />
                              <FormControl fullWidth>
                                <InputLabel
                                  sx={{
                                    fontSize: '12px',
                                    fontWeight: 'bold',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  Select Dropdown
                                </InputLabel>
                                <CyberSelect
                                  label="Select Dropdown"
                                  defaultValue=""
                                >
                                  <MenuItem value="option1">Option 1</MenuItem>
                                  <MenuItem value="option2">Option 2</MenuItem>
                                  <MenuItem value="option3">Option 3</MenuItem>
                                </CyberSelect>
                              </FormControl>
                            </Stack>
                          </Grid>
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Stack spacing={3}>
                              <CyberTextField
                                fullWidth
                                label="Textarea"
                                placeholder="Enter multiple lines..."
                                multiline
                                rows={4}
                                variant="outlined"
                              />
                              <FormControlLabel
                                control={
                                  <Switch
                                    sx={{
                                      '& .MuiSwitch-track': {
                                        borderRadius: 0,
                                      },
                                      '& .MuiSwitch-thumb': {
                                        borderRadius: 0,
                                      },
                                    }}
                                  />
                                }
                                label={
                                  <Typography
                                    sx={{
                                      fontSize: '12px',
                                      fontWeight: 'bold',
                                      textTransform: 'uppercase',
                                    }}
                                  >
                                    Toggle Switch
                                  </Typography>
                                }
                              />
                            </Stack>
                          </Grid>
                        </Grid>
                      </Box>
                    )}
                  </Box>
                </CyberPaperSection>
              </Stack>
            )}
          </Box>
        </Box>
      </Container>

      {/* Footer Status */}
      <Box
        className="EnhancedThemeSwitcher--footer"
        sx={{
          borderTop: `2px solid ${theme.palette.primary.main}`,
          borderRadius: 0,
          backgroundColor: 'background.paper',
          p: 3,
          [theme.breakpoints.down('md')]: {
            py: 1,
          },
        }}
      >
        <Container maxWidth="xl">
          <Grid
            container
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Grid size={{ xs: 12, sm: 8 }}>
              <Stack
                direction="row"
                spacing={3}
                alignItems="center"
                sx={{ flexWrap: 'wrap' }}
              >
                {
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,

                      [theme.breakpoints.down('sm')]: {
                        display: 'none',
                      },
                    }}
                  >
                    <StatusIndicator
                      colors={[
                        theme.palette.getInvertedMode('primary', true),
                        theme.palette.getInvertedMode('secondary', true),
                        theme.palette.getInvertedMode('error', true),
                        theme.palette.getInvertedMode('warning', true),
                        theme.palette.getInvertedMode('info', true),
                        theme.palette.getInvertedMode('success', true),
                      ]}
                    />
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary' }}
                    >
                      COLORS_ACTIVE
                    </Typography>
                  </Box>
                }
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Theme: {currentTheme?.name?.toUpperCase() || 'NONE'} | Mode:{' '}
                  {mode === 'system' && ` [SYSTEM] `}
                  {resolvedMode.toUpperCase()}
                </Typography>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{
            borderRadius: 0,

            textTransform: 'uppercase',
            fontSize: '12px',
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Delete Theme Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() =>
          setDeleteDialog({ open: false, themeId: '', themeName: '' })
        }
        PaperProps={{
          sx: {
            borderRadius: 0,
            border: `2px solid ${theme.palette.error.main}`,
          },
        }}
      >
        <DialogTitle sx={{ textTransform: 'uppercase' }}>
          Confirm Delete
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{deleteDialog.themeName}"? This
            action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() =>
              setDeleteDialog({ open: false, themeId: '', themeName: '' })
            }
            sx={{ textTransform: 'uppercase' }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmDeleteTheme}
            color="error"
            variant="contained"
            sx={{
              textTransform: 'uppercase',
              borderRadius: 0,
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
