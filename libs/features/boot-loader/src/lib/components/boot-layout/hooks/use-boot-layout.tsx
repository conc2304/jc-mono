// hooks/useBootLayout.ts
import { useState, useCallback, useMemo } from 'react';
import { useTheme, useMediaQuery } from '@mui/material';
import { Property } from 'csstype';

import {
  MetricGroup,
  RadarData,
} from '../../radar-chart-widget/radar-chart-widget';
import { useSharedAnimatedData } from '../../radar-chart-widget/use-animated-data';
import { radarAnimationConfig } from '../default-data';

const DEFAULT_BACKGROUND_SIZE = 200;
const DEFAULT_BACKGROUND_BLEND_MODE: Property.BackgroundBlendMode =
  'color-burn';

export const useBootLayout = (radarMetricsConfig: any) => {
  const theme = useTheme();
  const isMd = useMediaQuery(theme.breakpoints.between('sm', 'lg'));
  const isSm = useMediaQuery(theme.breakpoints.down('sm'));
  const isXs = useMediaQuery(theme.breakpoints.down('xs'));

  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    message: '',
  });

  const [isComplete, setIsComplete] = useState(false);

  // Artwork defaults (no UI controls — Quick Access replaced BackgroundControls)
  const backgroundState = useMemo(
    () => ({
      animateBackground: false,
      backgroundSize: DEFAULT_BACKGROUND_SIZE,
      backgroundBlendMode: DEFAULT_BACKGROUND_BLEND_MODE,
    }),
    []
  );

  const baseRadarData: RadarData = useMemo(() => {
    const systemMetrics: MetricGroup = [
      { value: 87.5, metricGroupName: 'Player 1' },
      { value: 42.3, metricGroupName: 'Player 1' },
      { value: 68.7, metricGroupName: 'Player 1' },
      { value: 91.2, metricGroupName: 'Player 1' },
      { value: 45.8, metricGroupName: 'Player 1' },
      { value: 73.4, metricGroupName: 'Player 1' },
    ].map((unThemedMetric, i) => ({
      ...unThemedMetric,
      axis: radarMetricsConfig.metrics[i].label,
      formatFn: radarMetricsConfig.metrics[i].formatFn,
    }));

    return [systemMetrics];
  }, [radarMetricsConfig]);

  const { animatedData, startAnimation, stopAnimation } = useSharedAnimatedData(
    baseRadarData,
    radarAnimationConfig
  );

  const handleProgress = useCallback(
    (
      percentComplete: number,
      currentMessage: string,
      _messageIndex: number,
      _charIndex: number
    ) => {
      setProgress((prevProgress) => ({
        current: percentComplete,
        total: 7,
        // Keep prior label on blank spacer lines so the torus text doesn't flash empty
        message: currentMessage === '' ? prevProgress.message : currentMessage,
      }));
    },
    []
  );

  const handleBootComplete = useCallback(() => {
    setIsComplete(true);
  }, []);

  return {
    theme,
    breakpoints: { isMd, isSm, isXs },
    progress,
    isComplete,
    backgroundState,
    radarData: {
      animatedData,
      startAnimation,
      stopAnimation,
    },
    handlers: {
      handleProgress,
      handleBootComplete,
    },
  };
};
