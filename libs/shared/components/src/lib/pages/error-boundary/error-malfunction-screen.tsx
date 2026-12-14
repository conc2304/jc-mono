import { Box, Container, Stack, Typography, useTheme } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import type { SxProps, Theme } from '@mui/material/styles';

import { AugmentedButton } from '../../atoms/button';
import { DiagonalLines } from '../../atoms/diagonal-lines';
import { GlitchText } from '../../atoms/glitch-text';

export interface ErrorMalfunctionScreenProps {
  error: Error | null;
  onReboot: () => void;
  onHome: () => void;
}

function HazardBand({
  height,
  clip,
}: {
  height: number | string;
  clip: string;
}) {
  const theme = useTheme();

  return (
    <Box
      data-augmented-ui={clip}
      sx={{
        position: 'relative',
        width: '100%',
        height,
        overflow: 'hidden',
        backgroundColor: theme.palette.getInvertedMode('error', false),
        '--aug-border-bg': theme.palette.getInvertedMode('error', false),
        '--aug-inlay-bg': theme.palette.getInvertedMode('error', false),
        '--aug-border-all': '2px',
        '--aug-tl': '0.75rem',
        '--aug-tr': '0.75rem',
        '--aug-bl': '0.75rem',
        '--aug-br': '0.75rem',
      }}
    >
      <DiagonalLines
        lineThickness={14}
        spacing={28}
        direction="diagonal-alt"
        width="110%"
        height="110%"
        color={theme.palette.background.paper}
        opacity={1}
        sx={{
          position: 'absolute',
          inset: '-5%',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
}

function StripeEmbellishment({
  clip,
  sx,
}: {
  clip: string;
  sx?: SxProps<Theme>;
}) {
  const theme = useTheme();

  return (
    <Box
      data-augmented-ui={`both ${clip}`}
      sx={[
        {
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: theme.palette.error.main,
          '--aug-border-bg': theme.palette.getInvertedMode('error', false),
          '--aug-inlay-bg': theme.palette.error.main,
          '--aug-border-all': '2px',
          '--aug-tl': '1rem',
          '--aug-tr': '1rem',
          '--aug-bl': '1rem',
          '--aug-br': '1rem',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <DiagonalLines
        lineThickness={3}
        spacing={10}
        direction="diagonal-alt"
        width="120%"
        height="120%"
        color={theme.palette.background.paper}
        opacity={0.85}
        sx={{
          position: 'absolute',
          inset: '-10%',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
}

export function ErrorMalfunctionScreen({
  error,
  onReboot,
  onHome,
}: ErrorMalfunctionScreenProps) {
  return (
    <Box
      sx={(theme) => ({
        minHeight: '100vh',
        background: `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${theme.palette.background.paper} 50%, ${theme.palette.background.default} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        px: 2,
        py: 4,
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background: `
            repeating-linear-gradient(
              0deg,
              ${theme.palette.primary.main}08 0px,
              transparent 1px,
              transparent 2px,
              ${theme.palette.primary.main}08 3px
            )
          `,
          pointerEvents: 'none',
        },
      })}
    >
      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={1.5} alignItems="stretch">
          <HazardBand height={28} clip="both tl-clip tr-clip" />

          <Box
            data-augmented-ui="both b-clip-x tr-2-clip-x tl-2-clip-x"
            sx={(theme) => ({
              position: 'relative',
              textAlign: 'center',
              px: { xs: 2.5, md: 5 },
              py: { xs: 3, md: 4 },
              overflow: 'hidden',
              background: 'unset',
              border: 'unset',
              '--aug-tl': '1.25rem',
              '--aug-tr': '1.25rem',
              '--aug-tl-inset1': '0%',
              '--aug-tr-inset2': '0%',
              '--aug-tl-extend2': '12%',
              '--aug-tr-extend1': '12%',
              '--aug-bl': '1.25rem',
              '--aug-br': '1.25rem',
              '--aug-b-extend1': '55%',
              '--aug-border-bg': theme.palette.getInvertedMode('error', false),
              '--aug-border-all': '2px',
              '--aug-inlay-bg': theme.palette.background.paper,
              '--aug-inlay-all': '5px',
            })}
          >
            <Typography
              variant="overline"
              sx={(theme) => ({
                display: 'block',
                letterSpacing: '0.35em',
                color: theme.palette.error.main,
                opacity: 0.85,
                mb: 1,
              })}
            >
              ERROR
            </Typography>

            <Box
              sx={{
                width: '100%',
                maxWidth: '100%',
                overflow: 'hidden',
                mb: 2,
                // Reserve space so scramble/scale/hover cannot grow the panel
                minHeight: { xs: '3.25rem', sm: '4.25rem', md: '5.25rem' },
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GlitchText
                variant="h4"
                component="h1"
                intensity="low"
                autoGlitch
                autoGlitchInterval={4500}
                scrambleOnLeave={false}
                sx={(theme) => ({
                  fontWeight: 700,
                  fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' },
                  lineHeight: 1.15,
                  letterSpacing: { xs: '0.04em', md: '0.08em' },
                  color: theme.palette.error.main,
                  textShadow: `0 0 18px ${theme.palette.error.main}99`,
                  textTransform: 'uppercase',
                  width: '100%',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textAlign: 'center',
                })}
              >
                SYSTEM MALFUNCTION DETECTED
              </GlitchText>
            </Box>

            <Typography
              variant="body1"
              sx={(theme) => ({
                color: theme.palette.text.secondary,
                mb: 3.5,
                opacity: 0.85,
                fontFamily: 'monospace',
                wordBreak: 'break-word',
              })}
            >
              {error?.message || 'Unknown error occurred'}
            </Typography>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              justifyContent="center"
              alignItems="center"
              sx={{ mb: 3 }}
            >
              <AugmentedButton
                variant="outlined"
                color="primary"
                size="large"
                shape="buttonLeftTop"
                startIcon={<RestartAltIcon />}
                onClick={onReboot}
                sx={{ px: 3.5, py: 1.25, minWidth: 180 }}
              >
                REBOOT SYSTEM
              </AugmentedButton>

              <AugmentedButton
                variant="outlined"
                color="secondary"
                size="large"
                shape="buttonRightTop"
                startIcon={<HomeIcon />}
                onClick={onHome}
                sx={{ px: 3.5, py: 1.25, minWidth: 180 }}
              >
                RETURN HOME
              </AugmentedButton>
            </Stack>

            <Typography
              variant="caption"
              sx={(theme) => ({
                display: 'block',
                letterSpacing: '0.12em',
                color: theme.palette.primary.main,
                opacity: 0.65,
                textTransform: 'uppercase',
              })}
            >
              NEURAL LINK DISRUPTED - RECONNECTION REQUIRED
            </Typography>
          </Box>

          <HazardBand height={28} clip="both bl-clip br-clip" />

          <Stack
            direction="row"
            spacing={1.5}
            justifyContent="space-between"
            sx={{ pt: 0.5 }}
          >
            <StripeEmbellishment
              clip="br-clip tr-2-clip-y"
              sx={{
                width: { xs: '35%', sm: 140 },
                height: 36,
                '--aug-br': '2rem',
                '--aug-tr': '1rem',
                '--aug-tr-inset1': '20%',
              }}
            />
            <StripeEmbellishment
              clip="tl-clip bl-clip"
              sx={{
                width: { xs: '28%', sm: 100 },
                height: 36,
                '--aug-tl': '1.5rem',
                '--aug-bl': '1.5rem',
              }}
            />
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}

export default ErrorMalfunctionScreen;
