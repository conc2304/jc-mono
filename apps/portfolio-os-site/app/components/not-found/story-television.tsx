import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { FastForward, FastRewind, Pause, PlayArrow } from '@mui/icons-material';

import { type Corner, bevelAttr, bevelVars, insetFocusRing } from './bevel';
import { STORY_CLIPS } from './story-manifest';
import { usePrefersReducedMotion } from './use-prefers-reduced-motion';
import { type StoryPlayback, useStoryPlayback } from './use-story-playback';

import type { NotFoundTokens } from './not-found-tokens';

const HOUSING_RATIO = 1.25;

const KEY_CORNERS = {
  first: ['tl', 'bl'],
  middle: [],
  last: ['tr', 'br'],
} as const satisfies Record<string, readonly Corner[]>;

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.95' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export const StoryTelevision = ({ tokens }: { tokens: NotFoundTokens }) => {
  const reducedMotion = usePrefersReducedMotion();
  const playback = useStoryPlayback({ clips: STORY_CLIPS, reducedMotion });
  return <TelevisionSet tokens={tokens} playback={playback} />;
};

const Vents = ({ color }: { color: string }) => (
  <Box
    aria-hidden="true"
    sx={{
      display: 'grid',
      gap: '18%',
      width: 'clamp(16px, 9cqw, 40px)',
      height: 'clamp(12px, 6cqh, 26px)',
      gridTemplateRows: 'repeat(4, 1fr)',
      flexShrink: 0,
    }}
  >
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} sx={{ backgroundColor: color }} />
    ))}
  </Box>
);

const TransportKey = ({
  label,
  onClick,
  tokens,
  children,
  position,
}: {
  label: string;
  onClick: () => void;
  tokens: NotFoundTokens;
  children: ReactNode;
  position: 'first' | 'middle' | 'last';
}) => (
  <ButtonBase
    aria-label={label}
    title={label}
    onClick={onClick}
    disableRipple
    data-augmented-ui={bevelAttr(KEY_CORNERS[position])}
    sx={{
      width: 'clamp(36px, 12cqw, 64px)',
      height: 'clamp(30px, 8.5cqh, 44px)',
      backgroundColor: tokens.key,
      color: tokens.keyInk,
      marginLeft: position === 'first' ? 0 : '-2px',
      ...bevelVars('7px', tokens.ink, '2px', KEY_CORNERS[position]),
      '& svg': { fontSize: 'clamp(16px, 5cqh, 24px)' },
      '&:hover': {
        backgroundColor: tokens.keyHover,
        color: tokens.keyHoverInk,
      },
      '&:active': { transform: 'translateY(1px)' },
      ...insetFocusRing(-5),
    }}
  >
    {children}
  </ButtonBase>
);

export const TelevisionSet = ({
  tokens,
  playback,
}: {
  tokens: NotFoundTokens;
  playback: StoryPlayback;
}) => {
  const { clip, index, count, status, isPlaying, isSwitching } = playback;
  const channel = String(index + 1).padStart(2, '0');
  const notice =
    status === 'blocked'
      ? 'Press play to start'
      : status === 'error'
      ? 'Signal lost'
      : null;

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        containerType: 'size',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: `min(100cqw, calc(100cqh * ${HOUSING_RATIO} - 10px))`,
          aspectRatio: String(HOUSING_RATIO),
          mb: '10px',
        }}
      >
        <Box
          aria-hidden="true"
          data-augmented-ui={bevelAttr(['bl', 'br'])}
          sx={{
            position: 'absolute',
            left: '18%',
            right: '18%',
            bottom: -9,
            height: 11,
            backgroundColor: tokens.accentPressed,
            ...bevelVars('5px', tokens.ink, '2px', ['bl', 'br']),
            '--aug-border-top': '0px',
          }}
        />
        <Box
          data-augmented-ui={bevelAttr()}
          sx={{
            height: '100%',
            display: 'grid',
            gridTemplateRows: 'minmax(0, 1fr) auto',
            gap: 'clamp(6px, 3cqh, 14px)',
            p: 'clamp(8px, 4cqw, 20px)',
            pb: 'clamp(6px, 3cqh, 14px)',
            backgroundColor: tokens.accent,
            ...bevelVars('clamp(10px, 5cqw, 24px)', tokens.ink),
          }}
        >
          <Box
            data-augmented-ui={bevelAttr()}
            sx={{
              minHeight: 0,
              p: 'clamp(5px, 1.8cqw, 10px)',
              backgroundColor: tokens.key,
              ...bevelVars('clamp(8px, 4cqw, 20px)', tokens.ink),
            }}
          >
            <Box
              data-augmented-ui={bevelAttr()}
              sx={{
                height: '100%',
                p: '2px',
                overflow: 'hidden',
                backgroundColor: tokens.screen,
                ...bevelVars('clamp(6px, 3cqw, 16px)', tokens.ink),
              }}
            >
              <Box
                component="video"
                ref={playback.videoRef}
                src={clip.src}
                poster={clip.poster}
                muted
                playsInline
                disablePictureInPicture
                preload={isPlaying ? 'auto' : 'none'}
                aria-label={`Story channel ${index + 1} of ${count}: ${
                  clip.label
                }`}
                {...playback.mediaProps}
                sx={{
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  imageRendering: 'pixelated',
                }}
              />
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  background:
                    'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 1px, transparent 1px 3px)',
                }}
              />
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  backgroundColor: tokens.screen,
                  backgroundImage: NOISE,
                  backgroundSize: '160px 120px',
                  opacity: isSwitching ? 1 : 0,
                  transition: 'opacity 80ms linear',
                }}
              />
              <Typography
                aria-hidden="true"
                variant="overline"
                sx={{
                  position: 'absolute',
                  top: '6%',
                  left: '5%',
                  px: 0.75,
                  fontSize: 'clamp(10px, 3.4cqh, 14px)',
                  lineHeight: 1.4,
                  color: tokens.screenInk,
                  backgroundColor: tokens.screen,
                  pointerEvents: 'none',
                }}
              >
                CH {channel}
                {!isPlaying && status !== 'idle' ? ' ‖' : ''}
              </Typography>
              {notice && (
                <Typography
                  role="status"
                  variant="overline"
                  sx={{
                    position: 'absolute',
                    left: '50%',
                    bottom: '8%',
                    transform: 'translateX(-50%)',
                    px: 1,
                    fontSize: 'clamp(11px, 3.6cqh, 15px)',
                    lineHeight: 1.4,
                    whiteSpace: 'nowrap',
                    color: tokens.screenInk,
                    backgroundColor: tokens.screen,
                  }}
                >
                  {notice}
                </Typography>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              minWidth: 0,
            }}
          >
            <Vents color={tokens.accentInk} />
            <Box
              role="group"
              aria-label="Story playback"
              sx={{ display: 'flex' }}
            >
              <TransportKey
                label="Previous clip"
                onClick={playback.previous}
                tokens={tokens}
                position="first"
              >
                <FastRewind />
              </TransportKey>
              <TransportKey
                label={isPlaying ? 'Pause story' : 'Play story'}
                onClick={playback.toggle}
                tokens={tokens}
                position="middle"
              >
                {isPlaying ? <Pause /> : <PlayArrow />}
              </TransportKey>
              <TransportKey
                label="Next clip"
                onClick={playback.next}
                tokens={tokens}
                position="last"
              >
                <FastForward />
              </TransportKey>
            </Box>
            <Vents color={tokens.accentInk} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
