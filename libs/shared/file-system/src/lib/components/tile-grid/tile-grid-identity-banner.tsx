import { Box, Typography, alpha, useTheme } from '@mui/material';

const IDENTITY_NAME = 'JOSE CONCHELLO';
const IDENTITY_TAGLINE =
  'SOFTWARE ENGINEERING　 / 　CREATIVE CODING　 / 　DIGITAL ART';

const IDENTITY_TAGLINE_MOBILE = 'CODER　 / 　CREATIVE';

/** Top inset so absolute-placed tiles clear the overlay plate + a few px gap. */
export const IDENTITY_BANNER_STAGE_INSET_PX = 24;

/**
 * Overlay identity nameplate for the desktop tile grid — pinned under the
 * container top border; tiles scroll underneath.
 */
export const TileGridIdentityBanner = () => {
  const theme = useTheme();

  return (
    <Box
      className="TileGridIdentityBanner--root"
      data-warp-hud="banner"
      aria-label={`${IDENTITY_NAME}. ${IDENTITY_TAGLINE}`}
      sx={{
        position: 'absolute',
        top: 8,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 2,
        display: 'flex',
        justifyContent: 'center',
        maxWidth: 'calc(100% - 16px)',
        pointerEvents: 'none',
        bgcolor: 'transparent',
      }}
    >
      <Box
        className="TileGridIdentityBanner--plate"
        data-augmented-ui="border tl-clip tr-clip bl-clip br-clip"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 1.5, sm: 2.5 },
          py: 0.5,
          maxWidth: '100%',
          bgcolor: alpha(theme.palette.background.paper, 0.72),
          backdropFilter: 'blur(8px)',
          '&[data-augmented-ui]': {
            '--aug-tl': '6px',
            '--aug-tr': '6px',
            '--aug-bl': '6px',
            '--aug-br': '6px',
            '--aug-border-all': '1.5px',
            '--aug-border-bg': theme.palette.secondary.main,
          },
        }}
      >
        <Typography
          component="span"
          variant="subtitle2"
          sx={{
            color: theme.palette.text.primary,
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            lineHeight: 1.2,
            textAlign: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          {IDENTITY_NAME}
        </Typography>
        <Typography
          component="span"
          variant="caption"
          sx={{
            color: theme.palette.text.secondary,
            letterSpacing: { xs: '0.04em', sm: '0.12em' },
            textTransform: 'uppercase',
            lineHeight: 1.3,
            textAlign: 'center',
            fontSize: { xs: '0.6rem', sm: '0.7rem' },
            whiteSpace: { xs: 'normal', sm: 'nowrap' },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {IDENTITY_TAGLINE}
          </Box>
          <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
            {IDENTITY_TAGLINE_MOBILE}
          </Box>
        </Typography>
      </Box>
    </Box>
  );
};
