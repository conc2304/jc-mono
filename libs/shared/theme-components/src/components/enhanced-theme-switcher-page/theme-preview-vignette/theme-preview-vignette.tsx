import React, { useMemo } from 'react';
import {
  Alert,
  Box,
  Paper,
  Stack,
  TextField,
  ThemeProvider,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import type { PaletteOptions } from '@mui/material';
import {
  Delete as DeleteIcon,
  Palette as PaletteIcon,
  Save,
} from '@mui/icons-material';
import { Maximize2, X } from 'lucide-react';

import { createThemeFromOptions } from '@jc/themes';
import {
  AugmentedButton,
  AugmentedIconButton,
  TitleBarName,
} from '@jc/ui-components';

export type CustomThemeColors = {
  primary: string;
  secondary: string;
  warning: string;
  error: string;
  success: string;
  info: string;
  background: string;
  paper: string;
  textPrimary: string;
  textSecondary: string;
};

export function buildCustomPalette(colors: CustomThemeColors): PaletteOptions {
  return {
    primary: { main: colors.primary },
    secondary: { main: colors.secondary },
    warning: { main: colors.warning },
    error: { main: colors.error },
    success: { main: colors.success },
    info: { main: colors.info },
    background: {
      default: colors.background,
      paper: colors.paper,
    },
    text: {
      primary: colors.textPrimary,
      secondary: colors.textSecondary,
    },
  };
}

type ThemePreviewVignetteProps = {
  /**
   * Draft palette for the customizer. When omitted, the vignette uses the
   * ambient theme (selected theme already applied to Control Center).
   */
  colors?: CustomThemeColors;
};

/**
 * Compact desktop-chrome preview.
 * With `colors`, wraps a local ThemeProvider so drafts don't affect the shell.
 */
export function ThemePreviewVignette({ colors }: ThemePreviewVignetteProps) {
  const previewTheme = useMemo(
    () =>
      colors
        ? createThemeFromOptions({ palette: buildCustomPalette(colors) })
        : null,
    [colors]
  );

  if (previewTheme) {
    return (
      <ThemeProvider theme={previewTheme}>
        <VignetteWindow />
      </ThemeProvider>
    );
  }

  return <VignetteWindow />;
}

/** Decorative window chrome — hover styles only, no real window actions. */
function noopTitleAction(event: React.MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
}

function VignetteWindow() {
  const theme = useTheme();
  const tabBackground = alpha(theme.palette.background.paper, 0.7);
  const actionsBorder =
    theme.palette.primary.light || theme.palette.primary.main;
  const controlSize = theme.mixins.window.titleBar.height;
  const controlHoverBg = alpha(theme.palette.primary.main, 0.22);
  const closeHoverBg = theme.palette.error.main;
  const closeHoverFg = theme.palette.getContrastText(closeHoverBg);

  const sharedControlSx = {
    color: theme.palette.text.primary,
    height: '100%',
    width: controlSize,
    minWidth: controlSize,
    p: 0,
    borderRadius: 0,
    cursor: 'default',
    '& svg': { strokeWidth: '2.5px !important' },
    '&[data-augmented-ui]:hover': {
      '--aug-border-bg': 'transparent',
    },
  } as const;

  return (
    <Box
      className="ThemePreviewVignette--root"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 0,
        backgroundColor: 'background.default',
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Box
        className="ThemePreviewVignette--window"
        sx={{
          maxWidth: '28rem',
          mx: 'auto',
          position: 'relative',
        }}
      >
        <Box
          className="Titlebar--move-handler"
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            mb: '-2px',
          }}
        >
          <TitleBarName
            icon={<PaletteIcon fontSize="small" />}
            title="PREVIEW_WINDOW"
            background={tabBackground}
            color={theme.palette.text.primary}
            borderColor={theme.palette.primary.main}
          />
          <Box
            className="TitleBar--actions"
            aria-hidden
            data-augmented-ui="border tl-2-clip-y tr-clip"
            sx={{
              display: 'flex',
              alignItems: 'stretch',
              height: controlSize,
              p: 0,
              overflow: 'hidden',
              background: tabBackground,
              '&[data-augmented-ui]': {
                '--aug-tr': '5px',
                '--aug-tl': '5px',
                '--aug-bl': '5px',
                '--aug-br': '5px',
                '--aug-border-all': '2px',
                '--aug-border-bottom': '-2px',
                '--aug-border-bg': actionsBorder,
              },
            }}
          >
            <AugmentedIconButton
              size="small"
              shape="buttonRight"
              disableRipple
              color="inherit"
              tabIndex={-1}
              onClick={noopTitleAction}
              sx={{
                ...sharedControlSx,
                '&:hover': {
                  backgroundColor: controlHoverBg,
                },
              }}
            >
              <Maximize2 fontWeight={800} fontSize="2rem" strokeWidth={4} />
            </AugmentedIconButton>
            <AugmentedIconButton
              size="small"
              shape="buttonRight"
              disableRipple
              color="inherit"
              tabIndex={-1}
              onClick={noopTitleAction}
              sx={{
                ...sharedControlSx,
                '&:hover': {
                  backgroundColor: closeHoverBg,
                  color: closeHoverFg,
                },
              }}
            >
              <X />
            </AugmentedIconButton>
          </Box>
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: 0,
            border: `2px solid ${theme.palette.primary.main}`,
            backgroundColor: tabBackground,
          }}
        >
          <Stack spacing={2}>
            <Box>
              <Typography variant="h6" color="text.primary">
                Sample Panel
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Title, body, controls, and status under this palette.
              </Typography>
            </Box>

            <TextField
              size="small"
              label="Sample input"
              defaultValue="Theme draft"
              fullWidth
            />

            <Alert severity="info" variant="outlined">
              Status colors update with the palette.
            </Alert>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <AugmentedButton
                variant="outlined"
                color="primary"
                size="medium"
                shape="buttonLeftTop"
                startIcon={<Save fontSize="small" />}
                sx={{ flex: 1 }}
              >
                Primary
              </AugmentedButton>
              <AugmentedButton
                variant="outlined"
                color="secondary"
                size="medium"
                shape="buttonMiddle"
                sx={{ flex: 1 }}
              >
                Secondary
              </AugmentedButton>
              <AugmentedButton
                variant="outlined"
                color="error"
                size="medium"
                shape="buttonRightTop"
                startIcon={<DeleteIcon fontSize="small" />}
                sx={{ flex: 1 }}
              >
                Danger
              </AugmentedButton>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
