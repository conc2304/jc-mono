import { type Ref, useEffect, useMemo, useState } from 'react';
import { alpha, Box, Typography, useTheme } from '@mui/material';
import gsap from 'gsap';

import { BootText } from '@jc/boot-loader';

import type { WarpMode } from './boot-warp-controller';
import type { RebootPhase } from './reboot-controller';
import type { RebootScript } from '../../data/themed-data/themed-reboot-script';

const scanLines = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  background: 'linear-gradient(transparent 50%, rgba(0, 255, 136, 0.03) 50%)',
  backgroundSize: '100% 4px',
} as const;

const BiosScreen = ({
  bios,
  showMemory,
}: {
  bios: RebootScript['bios'];
  showMemory: boolean;
}) => {
  const [memory, setMemory] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);

  useEffect(() => {
    const counter = { kb: 0 };
    const tl = gsap.timeline();
    if (showMemory) {
      tl.to(counter, {
        kb: bios.memoryKb,
        duration: 0.45,
        ease: 'none',
        onUpdate: () => setMemory(Math.round(counter.kb / 1024) * 1024),
      });
    }
    bios.lines.forEach((_, index) =>
      tl.call(
        () => setVisibleLines(index + 1),
        [],
        `+=${showMemory ? 0.12 : 0.08}`
      )
    );
    return () => {
      tl.kill();
    };
  }, [bios, showMemory]);

  return (
    <Box
      sx={{
        position: 'absolute',
        top: { xs: 24, md: 48 },
        left: { xs: 20, md: 56 },
        right: 20,
        fontFamily: 'monospace',
        color: '#c8c8c8',
        fontSize: { xs: '0.75rem', md: '0.95rem' },
        lineHeight: 1.7,
        textShadow: '0 0 6px rgba(200, 200, 200, 0.35)',
      }}
    >
      <Box sx={{ color: '#ffffff', mb: 1.5 }}>{bios.title}</Box>
      {showMemory && (
        <Box>
          Memory test: {memory}K{memory >= bios.memoryKb ? ' OK' : ''}
        </Box>
      )}
      {bios.lines.slice(0, visibleLines).map((line) => (
        <Box key={line}>{line}</Box>
      ))}
      <Box
        component="span"
        sx={{
          display: 'inline-block',
          width: '0.6em',
          height: '1.1em',
          verticalAlign: 'text-bottom',
          bgcolor: '#c8c8c8',
          animation: 'biosCursor 0.8s steps(1) infinite',
          '@keyframes biosCursor': { '50%': { opacity: 0 } },
        }}
      />
    </Box>
  );
};

export interface RebootOverlayProps {
  phase: RebootPhase;
  mode: WarpMode;
  script: RebootScript;
  scrambleCharSet: string;
  blackoutRef: Ref<HTMLDivElement>;
  dotRef: Ref<HTMLDivElement>;
  onShutdownLogged: () => void;
}

export const RebootOverlay = ({
  phase,
  mode,
  script,
  scrambleCharSet,
  blackoutRef,
  dotRef,
  onShutdownLogged,
}: RebootOverlayProps) => {
  const theme = useTheme();
  const showLog = phase === 'shutdown' && mode !== 'reduced';
  const showBios = phase === 'bios' || phase === 'poweron';
  const shutdown = useMemo(
    () => (mode === 'compact' ? script.shutdown.slice(-3) : script.shutdown),
    [mode, script]
  );

  return (
    <>
      {showLog && (
        <Box
          className="RebootOverlay--terminal"
          sx={{
            position: 'absolute',
            left: { xs: 12, md: 32 },
            right: { xs: 12, md: 'auto' },
            bottom: { xs: 72, md: 96 },
            width: { md: 440 },
            height: { xs: 132, md: 168 },
          }}
        >
          <Box
            data-augmented-ui="tl-clip br-clip border"
            sx={{
              height: '100%',
              p: 1.5,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              bgcolor: alpha(theme.palette.background.paper, 0.85),
              backdropFilter: 'blur(4px)',
              '--aug-border-all': '1px',
              '--aug-border-bg': theme.palette.primary.main,
              '--aug-tl': '12px',
              '--aug-br': '12px',
            }}
          >
            <Box sx={scanLines} />
            <Typography
              variant="caption"
              color="primary"
              sx={{ display: 'block', letterSpacing: '0.2em', px: 1 }}
            >
              SYSTEM SHUTDOWN
            </Typography>
            <BootText
              bootMessages={shutdown}
              textColor={theme.palette.text.primary}
              flex={1}
              autoScroll
              charDelay={0.006}
              scrambleDuration={0.12}
              scrambleChars={4}
              lineDelay={0.04}
              scrambleCharSet={scrambleCharSet}
              onComplete={onShutdownLogged}
            />
          </Box>
        </Box>
      )}

      <Box
        ref={blackoutRef}
        className="RebootOverlay--blackout"
        sx={{
          position: 'absolute',
          inset: 0,
          bgcolor: '#000',
          visibility: 'hidden',
          opacity: 0,
        }}
      >
        <Box sx={scanLines} />
        {showBios && (
          <BiosScreen bios={script.bios} showMemory={mode === 'full'} />
        )}
      </Box>

      <Box
        ref={dotRef}
        className="RebootOverlay--dot"
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: 6,
          height: 6,
          mt: '-3px',
          ml: '-3px',
          borderRadius: '50%',
          bgcolor: '#fff',
          boxShadow: `0 0 12px 4px ${
            theme.palette.primary.light
          }, 0 0 32px 10px ${alpha(theme.palette.primary.main, 0.6)}`,
          visibility: 'hidden',
          opacity: 0,
        }}
      />
    </>
  );
};
