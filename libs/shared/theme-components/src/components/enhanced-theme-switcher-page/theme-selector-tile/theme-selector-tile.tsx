import React, { useMemo } from 'react';
import {
  Box,
  Chip,
  IconButton,
  Stack,
  ThemeProvider,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { Check as CheckIcon, Delete as DeleteIcon } from '@mui/icons-material';

import { EnhancedThemeOption } from '@jc/themes';
import { AugmentedButton } from '@jc/ui-components';

import {
  ResolvedColorMode,
  resolveCandidatePalette,
  resolveCandidateTheme,
} from './resolve-candidate-theme';

export interface ThemeSelectorTileProps {
  themeOption: EnhancedThemeOption;
  selected: boolean;
  resolvedMode: ResolvedColorMode;
  onSelect: (themeId: string) => void;
  onDelete?: (themeId: string, themeName: string) => void;
}

const SWATCH_KEYS = [
  'primary',
  'secondary',
  'warning',
  'error',
  'success',
  'info',
] as const;

/** Tile + selection chrome share this bevel; BR uses the wider `br-2-clip-x`. */
const TILE_AUG_CLIP = 'tl-clip tr-clip br-2-clip-x bl-clip border';

/**
 * Control Center theme tile: the activation control is an AugmentedButton
 * painted from the candidate theme. Selection / focus chrome stay on the
 * outer (parent-theme) wrapper so they are not clipped by augmented-ui.
 */
export const ThemeSelectorTile = React.memo(function ThemeSelectorTile({
  themeOption,
  selected,
  resolvedMode,
  onSelect,
  onDelete,
}: ThemeSelectorTileProps) {
  const parentTheme = useTheme();
  const candidateTheme = useMemo(
    () => resolveCandidateTheme(themeOption, resolvedMode),
    [themeOption, resolvedMode]
  );
  const candidatePalette = useMemo(
    () => resolveCandidatePalette(themeOption, resolvedMode),
    [themeOption, resolvedMode]
  );

  const paper = candidateTheme.palette.background.paper;
  const primaryMain = candidateTheme.palette.primary.main;
  const textPrimary = candidateTheme.palette.text.primary;
  const textSecondary = candidateTheme.palette.text.secondary;
  const secondaryMain = candidateTheme.palette.secondary.main;
  const divider =
    typeof candidateTheme.palette.divider === 'string'
      ? candidateTheme.palette.divider
      : alpha(textPrimary, 0.3);

  const isCustom = themeOption.category === 'custom';

  const swatches = SWATCH_KEYS.flatMap((key) => {
    const entry = candidatePalette[key];
    if (!entry || typeof entry !== 'object' || !('main' in entry)) {
      return [];
    }
    return [{ key, color: String(entry.main) }];
  });

  return (
    <Box
      className="ThemeSelectorTile--root"
      data-theme-id={themeOption.id}
      data-selected={selected ? 'true' : 'false'}
      sx={{ position: 'relative' }}
    >
      {/*
        Selection / focus chrome wraps the tile so the border follows the same
        clipped bevel as the preview button (not a rectangular outline).
        Transparent border when idle reserves layout space and avoids shift.
      */}
      <Box
        className="ThemeSelectorTile--chrome"
        data-augmented-ui={TILE_AUG_CLIP}
        sx={{
          p: '8px',
          '&[data-augmented-ui]': {
            '--aug-border-all': '2px',
            '--aug-border-bg': selected
              ? parentTheme.palette.warning.main
              : 'transparent',
            '--aug-tl': '0.8rem',
            '--aug-tr': '0.8rem',
            '--aug-bl': '0.8rem',
            '--aug-br-extend2': '33%',
            '--aug-br': '1.25rem',
            '--aug-br-exte': '0rem',
          },
          '.ThemeSelectorTile--root:focus-within > &': {
            '--aug-border-bg': parentTheme.palette.info.main,
          },
        }}
      >
        {/* Selected marker lives outside the clipped preview button. */}
        <Box
          aria-hidden
          className="ThemeSelectorTile--selected-marker"
          sx={{
            position: 'absolute',
            top: 10,
            right: isCustom ? 42 : 10,
            zIndex: 2,
            width: 24,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            color: parentTheme.palette.warning.main,
            opacity: selected ? 1 : 0,
          }}
        >
          <CheckIcon fontSize="small" />
        </Box>

        {isCustom && onDelete && (
          <IconButton
            size="small"
            aria-label={`Delete ${themeOption.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(themeOption.id, themeOption.name);
            }}
            sx={{
              position: 'absolute',
              top: 6,
              right: 6,
              zIndex: 3,
              color: parentTheme.palette.error.main,
              '&:hover': {
                backgroundColor: alpha(parentTheme.palette.error.main, 0.1),
              },
            }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        )}

        <ThemeProvider theme={candidateTheme}>
          <AugmentedButton
            className="ThemeSelectorTile--preview"
            fullWidth
            variant="outlined"
            color="primary"
            shape="buttonClipped"
            data-augmented-ui={TILE_AUG_CLIP}
            aria-pressed={selected}
            aria-label={`Select theme ${themeOption.name}`}
            data-candidate-paper={paper}
            data-candidate-primary={primaryMain}
            data-candidate-text={textPrimary}
            onClick={() => onSelect(themeOption.id)}
            sx={{
              justifyContent: 'flex-start',
              textAlign: 'left',
              textTransform: 'none',
              letterSpacing: 'normal',
              px: 2,
              py: 1.5,
              minWidth: '5.875rem', // 94px
              minHeight: 72,
              // Opaque candidate face — do not inherit parent paper opacity.
              backgroundColor: `${paper} !important`,
              backgroundImage: 'none !important',
              color: textPrimary,
              opacity: 1,
              '&[data-augmented-ui]': {
                // Solid candidate primary so cut corners paint the theme accent.
                '--aug-border-bg': primaryMain,
                '--aug-border-all': '2px',
                '--aug-br-extend2': '33%',
                // Match AugmentedButton medium corner scale; BR uses 2-clip-x width.
                '--aug-br': '1.25rem',
                background: `${paper} !important`,
              },
              '&[data-augmented-ui]:hover': {
                // Keep resting preview readable; hover still uses candidate primary.
                '--aug-border-bg': primaryMain,
              },
              '&:hover': {
                backgroundColor: `${paper} !important`,
                backgroundImage: 'none !important',
                // Subtle candidate-primary wash without leaking parent surface.
                boxShadow: `inset 0 0 0 9999px ${alpha(primaryMain, 0.12)}`,
              },
              '&:active': {
                boxShadow: `inset 0 0 0 9999px ${alpha(primaryMain, 0.22)}`,
              },
              // Suppress the shared swipe overlay so face stays opaque paper.
              '&::before': {
                display: 'none',
              },
            }}
          >
            <Stack
              spacing={0.75}
              alignItems="flex-start"
              sx={{ width: '100%', pr: isCustom ? 5 : 4 }}
            >
              <Box
                sx={{
                  display: 'flex',
                  width: '100%',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 1,
                }}
              >
                <Typography
                  component="span"
                  variant="subtitle2"
                  sx={{
                    color: textPrimary,
                    fontWeight: 'bold',
                    lineHeight: 1.3,
                  }}
                >
                  {themeOption.name}
                </Typography>
                <Chip
                  label={themeOption.category}
                  size="small"
                  variant="outlined"
                  sx={{
                    borderRadius: 0,
                    color: secondaryMain,
                    borderColor: secondaryMain,
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    height: 22,
                    flexShrink: 0,
                    pointerEvents: 'none',
                  }}
                />
              </Box>
              {themeOption.description ? (
                <Typography
                  component="span"
                  variant="caption"
                  sx={{
                    color: textSecondary,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {themeOption.description}
                </Typography>
              ) : null}
              {swatches.length > 0 ? (
                <Stack
                  direction="row"
                  spacing={0.5}
                  className="ThemeSelectorTile--swatches"
                  sx={{ mt: 0.5 }}
                >
                  {swatches.map(({ key, color }) => (
                    <Box
                      key={key}
                      title={key}
                      aria-hidden
                      sx={{
                        width: 20,
                        height: 20,
                        flexShrink: 0,
                        backgroundColor: color,
                        border: `1px solid ${divider}`,
                      }}
                    />
                  ))}
                </Stack>
              ) : null}
            </Stack>
          </AugmentedButton>
        </ThemeProvider>
      </Box>
    </Box>
  );
});
