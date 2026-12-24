import React, { type Ref } from 'react';
import { Box, useTheme } from '@mui/material';

import {
  TorusFieldProgressMemo,
  type TorusFieldTransitionHandle,
} from '../../../torus-field-progress';
import { ScanLinesOverlay } from '../../atoms';

interface TorusProgressPanelProps {
  progress?: number;
  progressMessage?: string;
  hideText?: boolean;
  showAsBackground?: boolean;
  torusRef?: Ref<TorusFieldTransitionHandle>;
}

export const TorusProgressPanel: React.FC<TorusProgressPanelProps> = ({
  progress,
  progressMessage,
  hideText = false,
  showAsBackground = false,
  torusRef,
}) => {
  const theme = useTheme();

  const colors = {
    backgroundColor: theme.palette.background.paper,
    beamColor: theme.palette.getInvertedMode('info'),
    torusColor: theme.palette.primary.main,
    particleColor: theme.palette.getInvertedMode('info'),
    verticalLineColor: theme.palette.warning.main,
    themeMode: theme.palette.mode,
  };

  if (showAsBackground) {
    return (
      <Box
        data-boot-torus=""
        sx={{
          position: 'absolute',
          height: '100%',
          width: '100%',
          top: 0,
          zIndex: 0,
          opacity: 0.25,
          pointerEvents: 'none',
        }}
      >
        <TorusFieldProgressMemo
          ref={torusRef}
          hideText
          colors={colors}
          progress={progress}
          progressMessage={progressMessage}
        />
        <ScanLinesOverlay className="ScanLinesOverlay--component" />
      </Box>
    );
  }

  return (
    <Box
      data-boot-torus=""
      sx={{ position: 'relative', width: '100%', height: '100%' }}
    >
      <TorusFieldProgressMemo
        ref={torusRef}
        progress={progress}
        progressMessage={progressMessage}
        hideText={hideText}
        colors={colors}
      />
      <ScanLinesOverlay className="ScanLinesOverlay--component" />
    </Box>
  );
};

export default TorusProgressPanel;
