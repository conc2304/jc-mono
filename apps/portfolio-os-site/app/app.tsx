import { useMemo, useRef } from 'react';
import { Box } from '@mui/material';

import { BootLayout } from '@jc/boot-loader';
import { useColorMode, useEnhancedTheme } from '@jc/themes';

import { useRebootArrival } from './components/warp/use-reboot-arrival';
import { useWarpTransition } from './components/warp/warp-transition-provider';
import { getThemedDataset } from './data/themed-data/get-themed-dataset';

export default function App() {
  const { currentThemeId } = useEnhancedTheme();
  const { startBootWarp } = useWarpTransition();
  const { resolvedMode } = useColorMode();
  const rootRef = useRef<HTMLDivElement>(null);
  const { pending: rebootPending } = useRebootArrival(rootRef);

  // Rebuild only when theme/mode change — random themed lines must stay stable mid-boot
  const themedBootData = useMemo(
    () => getThemedDataset(currentThemeId, resolvedMode),
    [currentThemeId, resolvedMode]
  );

  const preloadHome = () => {
    import('./routes/home');
  };

  return (
    <Box
      ref={rootRef}
      height="100%"
      style={rebootPending ? { opacity: 0 } : undefined}
    >
      <BootLayout
        {...themedBootData}
        triggerPreload={preloadHome}
        onEnterTransition={(context) => {
          preloadHome();
          startBootWarp(context);
        }}
      />
    </Box>
  );
}
