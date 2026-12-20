import { Box, Typography } from '@mui/material';

export const OPENER_TEXT =
  'A moment ago, on a page that wasn’t supposed to exist…';
export const CRAWL_EPISODE = 'Episode 404';
export const CRAWL_TITLE = 'A New Curiosity';
export const CRAWL_PARAGRAPHS = [
  'It is a period of broken links. Most visitors, faced with a page that is not there, turn back toward home.',
  'But not you. You lingered on every strange mark of the lost page, found the signal hidden in its static, and followed it here.',
  'Thank you for your curiosity. It is the same restless instinct that built this place, one experiment at a time.',
  'Now the TERN, a lone cartographer drone, wakes at the edge of the charted dark. A faint signal is calling. Where it leads is up to you…',
] as const;

export const OPENER_MS = 4200;
export const CRAWL_MS = 26250;

const CRAWL_YELLOW = '#ffd84a';
const OPENER_BLUE = '#4fd2ff';

/** CSS-only starfield so the crawl has stars before the 3D scene is revealed. */
const STARS = [
  'radial-gradient(1px 1px at 12% 18%, #fff 50%, transparent 51%)',
  'radial-gradient(1px 1px at 72% 9%, #cfe 50%, transparent 51%)',
  'radial-gradient(1.5px 1.5px at 33% 64%, #fff 50%, transparent 51%)',
  'radial-gradient(1px 1px at 88% 52%, #ffe 50%, transparent 51%)',
  'radial-gradient(1px 1px at 52% 31%, #fff 50%, transparent 51%)',
  'radial-gradient(1.5px 1.5px at 6% 82%, #dff 50%, transparent 51%)',
  'radial-gradient(1px 1px at 64% 86%, #fff 50%, transparent 51%)',
  'radial-gradient(1px 1px at 94% 24%, #fff 50%, transparent 51%)',
].join(', ');

export const OpeningCrawl = ({ phase }: { phase: 'opener' | 'crawl' }) => (
  <Box
    sx={{
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      backgroundImage: STARS,
      backgroundSize: '420px 420px',
      '@keyframes openerFade': {
        '0%': { opacity: 0 },
        '20%, 75%': { opacity: 1 },
        '100%': { opacity: 0 },
      },
      '@keyframes crawlUp': {
        from: { transform: 'translateY(0)' },
        // Its own height plus the plane's, so the last line clears the vanishing point.
        to: { transform: 'translateY(calc(-100% - 110dvh))' },
      },
    }}
  >
    {phase === 'opener' ? (
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          px: 3,
        }}
      >
        <Typography
          sx={{
            maxWidth: 560,
            color: OPENER_BLUE,
            fontSize: 'clamp(1.05rem, 2.6vw, 1.6rem)',
            lineHeight: 1.5,
            letterSpacing: '0.02em',
            animation: `openerFade ${OPENER_MS}ms ease-in-out both`,
          }}
        >
          {OPENER_TEXT}
        </Typography>
      </Box>
    ) : (
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          perspective: '380px',
          perspectiveOrigin: '50% 30%',
          // Lines fade as they recede into the distance.
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 45%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: '50%',
            bottom: 0,
            width: 'min(86vw, 620px)',
            height: '100%',
            transform: 'translateX(-50%) rotateX(26deg)',
            transformOrigin: '50% 100%',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: '100%',
              width: '100%',
              color: CRAWL_YELLOW,
              textAlign: 'justify',
              fontWeight: 700,
              fontSize: 'clamp(1.25rem, 3.4vw, 2.1rem)',
              lineHeight: 1.45,
              animation: `crawlUp ${CRAWL_MS}ms linear both`,
            }}
          >
            <Typography
              variant="overline"
              component="p"
              sx={{
                textAlign: 'center',
                color: 'inherit',
                fontSize: '0.9em',
                lineHeight: 1.2,
                letterSpacing: '0.3em',
              }}
            >
              {CRAWL_EPISODE}
            </Typography>
            <Typography
              variant="h2"
              component="p"
              // `&&` outranks the theme's responsive h2 font sizes.
              sx={{
                '&&': {
                  textAlign: 'center',
                  color: 'inherit',
                  fontSize: '2.4em',
                  lineHeight: 1.1,
                  mb: '0.8em',
                  textTransform: 'uppercase',
                },
              }}
            >
              {CRAWL_TITLE}
            </Typography>
            {CRAWL_PARAGRAPHS.map((paragraph) => (
              <Box key={paragraph} component="p" sx={{ m: 0, mb: '0.9em' }}>
                {paragraph}
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    )}
  </Box>
);
