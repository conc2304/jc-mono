import { lazy, Suspense, useRef } from 'react';
import { Box } from '@mui/material';

import { LoadingFallback } from '@jc/ui-components';

import { useBootWarpArrival } from '../components/warp/use-boot-warp-arrival';
import { useRouteWindows } from '../hooks/use-route-windows';
import { useWindowCloseUrlSync } from '../hooks/use-window-close-url-sync';
import { useWindowUrlSync } from '../hooks/use-window-url-sync';

const DesktopOS = lazy(() => import('../components/desktop-system'));

function RouteWindowsSync() {
  useRouteWindows();
  useWindowCloseUrlSync();
  return null;
}

export function Home() {
  const { onOpenWindow, onReplaceWindowContent } = useWindowUrlSync();
  const containerRef = useRef<HTMLDivElement>(null);
  const { pending: warpArrivalPending } = useBootWarpArrival(containerRef);

  return (
    <Box
      ref={containerRef}
      data-reboot-screen=""
      position={'relative'}
      height={'100%'}
      style={warpArrivalPending ? { opacity: 0 } : undefined}
    >
      <Suspense
        fallback={
          warpArrivalPending ? null : (
            <LoadingFallback message="Loading portfolio operating system..." />
          )
        }
      >
        <DesktopOS
          onOpenWindow={onOpenWindow}
          onReplaceWindowContent={onReplaceWindowContent}
          sideEffects={<RouteWindowsSync />}
        />
      </Suspense>
    </Box>
  );
}

export default Home;
