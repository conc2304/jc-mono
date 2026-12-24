import React, { lazy, Suspense, useCallback, useRef } from 'react';
import { CSSProperties } from '@mui/material';

import { LoadingFallback } from '@jc/ui-components';

import { BootContainer } from './atoms';
import {
  defaultBootMessages,
  defaultGif,
  DefaultInfoPanelContent,
  DefaultPasswordHoverMessage,
  DefaultProgressMessages,
  DefaultRadarMetrics,
  defaultScrambleCharacterSet,
} from './default-data';
import { useBootLayout } from './hooks/use-boot-layout';

import type { TorusFieldTransitionHandle } from '../torus-field-progress';

const MobileLayout = lazy(() => import('./pages/mobile-layout'));
const TabletLayout = lazy(() => import('./pages/tablet-layout'));
const FullDesktopLayout = lazy(() => import('./pages/desktop-layout'));

export type BootLayoutVariant = 'desktop' | 'tablet' | 'mobile';

export interface BootEnterTransitionContext {
  /** Null when the torus panel hasn't loaded yet. */
  torus: TorusFieldTransitionHandle | null;
  bootRoot: HTMLElement | null;
  layout: BootLayoutVariant;
}

interface SciFiLayoutProps {
  className?: string;
  /** When set, ENTER calls this instead of navigating directly. */
  onEnterTransition?: (context: BootEnterTransitionContext) => void;
  bootMessages?: any[];
  scrambleCharacterSet?: string;
  themedWidgetGifUrl?: any;
  progressMessages?: { start: string; end: string };
  radarMetricsConfig?: any;
  infoPanelContent?: any;
  passwordMessage?: string;
  bgTexture: { url: string; style: CSSProperties };
  triggerPreload?: () => void;
}

export const BootLayout: React.FC<SciFiLayoutProps> = ({
  className = '',
  bootMessages = defaultBootMessages,
  scrambleCharacterSet = defaultScrambleCharacterSet,
  themedWidgetGifUrl: gifData,
  progressMessages = DefaultProgressMessages,
  radarMetricsConfig = DefaultRadarMetrics,
  infoPanelContent = DefaultInfoPanelContent,
  passwordMessage = DefaultPasswordHoverMessage,
  bgTexture = { url: '', style: {} },
  triggerPreload,
  onEnterTransition,
}) => {
  const {
    breakpoints,
    progress,
    isComplete,
    backgroundState,
    radarData,
    handlers,
  } = useBootLayout(radarMetricsConfig);

  const torusRef = useRef<TorusFieldTransitionHandle>(null);
  const bootRootRef = useRef<HTMLDivElement>(null);
  const layout: BootLayoutVariant = breakpoints.isSm
    ? 'mobile'
    : breakpoints.isMd
    ? 'tablet'
    : 'desktop';

  const handleEnter = useCallback(() => {
    onEnterTransition?.({
      torus: torusRef.current,
      bootRoot: bootRootRef.current,
      layout,
    });
  }, [onEnterTransition, layout]);

  const themedWidgetGifUrl = { ...defaultGif, ...gifData };
  const bgUrl = '/gifs/circle-tile-background.gif';

  const containerProps = {
    className: 'BootContainer--root ' + className,
    style: {
      backgroundImage: backgroundState.animateBackground
        ? `url(${bgUrl})`
        : 'initial',
      backgroundSize: `${backgroundState.backgroundSize}px`,
      backgroundRepeat: 'repeat',
      backgroundBlendMode: backgroundState.backgroundBlendMode,
    },
  };

  const commonProps = {
    bootMessages,
    scrambleCharacterSet,
    passwordMessage,
    themedWidgetGifUrl,
    bgTexture,
    progressMessages,
    radarMetricsConfig,
    infoPanelContent,
    progress,
    isComplete,
    backgroundState,
    radarData,
    handlers,
    triggerPreload,
    torusRef,
    onEnter: onEnterTransition ? handleEnter : undefined,
  };

  const getLayoutComponent = () => {
    if (layout === 'mobile') return <MobileLayout {...commonProps} />;
    if (layout === 'tablet') return <TabletLayout {...commonProps} />;
    return <FullDesktopLayout {...commonProps} />;
  };

  return (
    <BootContainer ref={bootRootRef} {...containerProps}>
      <Suspense
        fallback={<LoadingFallback message="Booting up portfolio..." />}
      >
        {getLayoutComponent()}
      </Suspense>
    </BootContainer>
  );
};
