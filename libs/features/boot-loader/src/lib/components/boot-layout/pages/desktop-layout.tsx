import React, { CSSProperties, lazy, Suspense, type Ref } from 'react';
import { alpha, Box, Grid, Stack, Typography, useTheme } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { DiagonalLines } from '@jc/ui-components';

import { BrowserFrame, EnterButton, AugmentedPanel } from '../atoms';
import { Header, GifContainer, Footer } from '../molecules';
import { QuickAccessPanel } from '../molecules/quick-access/quick-access-panel';
import { usePendingBootLaunch } from '../molecules/quick-access/use-pending-boot-launch';
import { ThemePickerPanel } from '../molecules/theme-picker/theme-picker';
import { ProgressPanel } from '../panels';

import type { TorusFieldTransitionHandle } from '../../torus-field-progress';

const TorusProgressPanel = lazy(
  () => import('../panels/torus-progress-panel/torus-progress-panel')
);

const BootTextPanel = lazy(
  () => import('../panels/boot-text-panel/boot-text-panel')
);

interface FullDesktopLayoutProps {
  bootMessages: any[];
  scrambleCharacterSet: string;
  passwordMessage: string;
  themedWidgetGifUrl: any;
  progressMessages: any;
  radarMetricsConfig: any;
  infoPanelContent: any;
  progress: any;
  isComplete: boolean;
  backgroundState: any;
  radarData: any;
  handlers: any;
  bgTexture: {
    url: string;
    style: CSSProperties;
  };
  triggerPreload?: () => void;
  torusRef?: Ref<TorusFieldTransitionHandle>;
  onEnter?: () => void;
}

const FullDesktopLayout: React.FC<FullDesktopLayoutProps> = ({
  bootMessages,
  scrambleCharacterSet,
  passwordMessage,
  themedWidgetGifUrl,
  progressMessages,
  progress,
  isComplete,
  handlers,
  triggerPreload,
  torusRef,
  onEnter,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { pendingId, requestInternal, clearPending } = usePendingBootLaunch({
    isComplete,
    navigate,
  });

  return (
    <BrowserFrame>
      <Header passwordMsg={passwordMessage} />

      <Box p={2} flex={1} position={'relative'} zIndex={1}>
        <Grid container spacing={2} height="100%">
          {/* Left Panel */}
          <Grid size={{ xs: 3 }} height="100%">
            <Box
              display="flex"
              flexDirection="column"
              gap={2}
              flexGrow={1}
              height="100%"
            >
              <Box flex={1} display="flex" flexDirection="column" gap={1}>
                <AugmentedPanel
                  augmentType="bootText"
                  sx={{
                    flexGrow: 1,
                    width: '100%',
                    backgroundColor: 'transparent',
                    position: 'relative',
                    overflow: 'hidden',
                    padding: theme.spacing(0),
                  }}
                >
                  <Suspense
                    fallback={
                      <Box sx={{ bgcolor: 'background.paper', opacity: 0.5 }} />
                    }
                  >
                    <TorusProgressPanel
                      torusRef={torusRef}
                      progress={progress.current}
                      progressMessage={progress.message}
                    />
                  </Suspense>
                </AugmentedPanel>
                <GifContainer
                  url={themedWidgetGifUrl.url}
                  sx={{
                    height: 128,
                    backgroundPositionY: themedWidgetGifUrl.backgroundPositionY,
                  }}
                />
              </Box>
            </Box>
          </Grid>

          {/* Center Panel */}
          <Grid size={{ xs: 5 }} display={'flex'} position={'relative'}>
            {/* Accent Diags */}
            <Box
              data-augmented-ui="bl-2-clip-x tr-clip"
              sx={{
                '--aug-bl': '3.5rem',
                '--aug-bl-extend1': 'calc(100% - 7rem)',
                position: 'absolute',
                top: 0,
                right: 0,
                width: `calc(25% + 7rem - 8px)`,
                height: 'calc(7rem - 8px)',
              }}
            >
              <DiagonalLines
                height="100%"
                width="100%"
                lineThickness={1}
                spacing={10}
                color={alpha(theme.palette.primary.main, 0.5)}
                direction="diagonal-alt"
              />
            </Box>

            {/* Main */}
            <Stack flex={1} gap={1}>
              <Stack
                flex={1}
                data-augmented-ui="both tr-2-clip-x tl-2-clip-y"
                sx={{
                  '--aug-border-all': '1px',
                  '--aug-tl2': '0.5rem',
                  '--aug-tl1': '0.5rem',
                  '--aug-tr1': '3.5rem',
                  '--aug-tr-extend1': '25%',
                  '--aug-tl-extend1': '20%',
                  '--aug-inlay-bg': theme.palette.background.paper,
                  '--aug-inlay-opacity': 0.6,
                  '--aug-inlay-x': '1rem',
                  '--aug-inlay-y': '1rem',
                }}
              >
                {/* Hero Text */}
                <Stack
                  flex={1}
                  alignItems="center"
                  justifyContent="space-between"
                  data-augmented-ui=""
                  pl={8}
                >
                  <Stack
                    width={'100%'}
                    display={'flex'}
                    justifyContent={'left'}
                    mt="3rem"
                    gap={0.5}
                  >
                    <Typography
                      variant="h4"
                      color="primary"
                      mr="calc(7rem + 25%)"
                    >
                      A Portfolio Site Experience by
                    </Typography>

                    <Typography
                      variant="display"
                      color="primary"
                      mr="calc(3.5rem * 0.5 )"
                      my={4}
                      sx={{
                        fontSize: {
                          xs: '2.25rem',
                          md: '2.5rem',
                          lg: '2.75rem',
                        },
                      }}
                    >
                      Jose Conchello
                    </Typography>
                    <Typography
                      variant="h2"
                      color="primary"
                      mr="calc(3.5rem * 0.5)"
                    >
                      UI Engineer & Artist
                    </Typography>
                    <Typography variant="h2" color="primary">
                      Creative Technologist
                    </Typography>
                  </Stack>

                  {/* Enter Button */}
                  <Stack
                    justifyContent={'space-around'}
                    width={'100%'}
                    flexGrow={1}
                    pr={8}
                    mt={2}
                  >
                    <Stack width={'100%'} height="33%">
                      <EnterButton
                        onMouseEnter={triggerPreload}
                        fontSize={'3.5rem'}
                        onClick={() => {
                          clearPending();
                        }}
                        onEnter={onEnter}
                      />
                    </Stack>

                    <Stack width="100%" px={6}></Stack>
                  </Stack>
                </Stack>
              </Stack>
              <ThemePickerPanel />
            </Stack>
          </Grid>

          {/* Right Panel */}
          <Grid size={{ xs: 4 }}>
            <Stack gap={2} height="100%">
              <Stack height={'100px'}>
                <ProgressPanel
                  progress={progress}
                  isComplete={isComplete}
                  progressMessages={progressMessages}
                />
              </Stack>

              <Box flex="1 1 0" minHeight={0} overflow="hidden">
                <Suspense
                  fallback={
                    <Box sx={{ bgcolor: 'background.paper', opacity: 0.5 }} />
                  }
                >
                  <BootTextPanel
                    bootMessages={bootMessages}
                    scrambleCharacterSet={scrambleCharacterSet}
                    onProgress={handlers.handleProgress}
                    onComplete={handlers.handleBootComplete}
                    textWrapMode="wrap"
                    flex={1}
                  />
                </Suspense>
              </Box>

              <QuickAccessPanel
                isComplete={isComplete}
                pendingId={pendingId}
                requestInternal={requestInternal}
                clearPending={clearPending}
              />
            </Stack>
          </Grid>
        </Grid>
      </Box>
      <Footer />
    </BrowserFrame>
  );
};

export default FullDesktopLayout;
