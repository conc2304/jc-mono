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

import { createThemeFromOptions } from '@jc/themes';
import { AugmentedButton, TitleBarName } from '@jc/ui-components';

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
  colors: CustomThemeColors;
};

/**
 * Compact desktop-chrome preview of draft custom colors.
 * Uses a local ThemeProvider so edits do not affect the Control Center shell.
 */
export function ThemePreviewVignette({ colors }: ThemePreviewVignetteProps) {
  const previewTheme = useMemo(
    () => createThemeFromOptions({ palette: buildCustomPalette(colors) }),
    [colors]
  );

  return (
    <ThemeProvider theme={previewTheme}>
      <VignetteWindow />
    </ThemeProvider>
  );
}

function VignetteWindow() {
  const theme = useTheme();
  const tabBackground = alpha(theme.palette.background.paper, 0.7);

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
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'flex-end',
            px: 2,
            mb: '-2px',
          }}
        >
          <TitleBarName
            asWindowTab={false}
            icon={<PaletteIcon fontSize="small" />}
            title="PREVIEW_WINDOW"
            background={tabBackground}
            color={theme.palette.primary.main}
            borderColor={theme.palette.primary.main}
          />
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
                Title, body, controls, and status under your draft palette.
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
