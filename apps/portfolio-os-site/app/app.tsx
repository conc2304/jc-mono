import { useMemo } from 'react';

import { BootLayout } from '@jc/boot-loader';
import { useColorMode, useEnhancedTheme } from '@jc/themes';

import { useWarpTransition } from './components/warp/warp-transition-provider';
import { getThemedDataset } from './data/themed-data/get-themed-dataset';

export default function App() {
  const { currentThemeId } = useEnhancedTheme();
  const { startBootWarp } = useWarpTransition();
  const { resolvedMode } = useColorMode();

  // Rebuild only when theme/mode change — random themed lines must stay stable mid-boot
  const themedBootData = useMemo(
    () => getThemedDataset(currentThemeId, resolvedMode),
    [currentThemeId, resolvedMode]
  );

  const preloadHome = () => {
    import('./routes/home');
  };

  return (
    <BootLayout
      {...themedBootData}
      triggerPreload={preloadHome}
      onEnterTransition={(context) => {
        preloadHome();
        startBootWarp(context);
      }}
    />
  );
}
