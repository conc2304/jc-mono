import { Box, useMediaQuery, useTheme } from '@mui/material';
import { Maximize2, Minimize2, X } from 'lucide-react';

import {
  AugmentedIconButton,
  AugmentedIconButtonProps,
} from '@jc/ui-components';

import { useWindowActions } from '../../context';

import type { WindowActionAppearance } from '../window-title-bar/resolve-window-action-appearance';

type WindowControlProps = {
  id: string;
  appearance: WindowActionAppearance;
  windowMaximized: boolean;
  windowDocked?: 'left' | 'right' | null;
  hasMinimize?: boolean;
};

export const WindowControls = ({
  id,
  appearance,
  hasMinimize = false,
  windowMaximized,
  windowDocked: _windowDocked = null,
}: WindowControlProps) => {
  const { minimizeWindow, maximizeWindow, closeWindow } = useWindowActions();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('md'));

  const sharedButtonSx = {
    color: appearance.foreground,
    overflow: 'visible',
    '& svg': { strokeWidth: '2.5px !important' },
    '&:focus-visible': {
      outline: `2px solid ${appearance.focusRing}`,
      outlineOffset: 2,
      zIndex: 1,
    },
    '&[data-augmented-ui]:hover': {
      '--aug-border-bg': 'transparent',
    },
  } as const;

  const controlButtonProps: AugmentedIconButtonProps = {
    size: 'small',
    shape: 'buttonRight',
    disableRipple: true,
    color: 'inherit',
    sx: {
      ...sharedButtonSx,
      '&:hover': {
        backgroundColor: appearance.hoverBackground,
        color: appearance.hoverForeground,
      },
      '&:active': {
        backgroundColor: appearance.pressedBackground,
        color: appearance.pressedForeground,
      },
    },
  };

  const closeButtonProps: AugmentedIconButtonProps = {
    size: 'small',
    shape: 'buttonRight',
    disableRipple: true,
    color: 'inherit',
    sx: {
      ...sharedButtonSx,
      '&:hover': {
        backgroundColor: appearance.closeHoverBackground,
        color: appearance.closeHoverForeground,
      },
      '&:active': {
        backgroundColor: appearance.closePressedBackground,
        color: appearance.closePressedForeground,
      },
    },
  };

  const getMaximizeIcon = () => {
    if (windowMaximized) {
      return <Minimize2 fontWeight={800} fontSize={'2rem'} strokeWidth={4} />;
    }
    return <Maximize2 fontWeight={800} fontSize={'2rem'} strokeWidth={4} />;
  };

  const getMaximizeLabel = () => {
    if (windowMaximized) {
      return 'Restore window';
    }
    return 'Maximize window';
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        height: theme.mixins.window.titleBar.height,
        overflow: 'visible',
      }}
    >
      {!isXs && (
        <Box sx={{ display: 'flex', color: appearance.foreground }}>
          {hasMinimize && (
            <AugmentedIconButton
              {...controlButtonProps}
              onClick={(e) => {
                e.stopPropagation();
                minimizeWindow(id);
              }}
              aria-label="Minimize window"
            >
              <Minimize2 />
            </AugmentedIconButton>
          )}
          <AugmentedIconButton
            {...controlButtonProps}
            onClick={(e) => {
              e.stopPropagation();
              maximizeWindow(id);
            }}
            aria-label={getMaximizeLabel()}
            title={getMaximizeLabel()}
          >
            {!hasMinimize && windowMaximized ? (
              <Minimize2 fontWeight={800} fontSize={'2rem'} strokeWidth={4} />
            ) : (
              getMaximizeIcon()
            )}
          </AugmentedIconButton>
        </Box>
      )}

      <Box sx={{ color: appearance.foreground }}>
        <AugmentedIconButton
          {...closeButtonProps}
          onClick={(e) => {
            e.stopPropagation();
            closeWindow(id);
          }}
          aria-label="Close window"
        >
          <X />
        </AugmentedIconButton>
      </Box>
    </Box>
  );
};
