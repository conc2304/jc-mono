import { Box, Button, Stack, Typography } from '@mui/material';
import { Lock, TravelExplore } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { SECRET_PATH } from '../not-found/home-button';
import { VOID } from '../void/palette';
import { useLabUnlocked } from '../void/use-lab-unlocked';

export const LAB_LOCKED_HINT =
  'Sealed. Some places only open to those who got lost first. Go find where nothing is found.';

export const VoidLabLauncher = () => {
  const unlocked = useLabUnlocked();
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        minHeight: 320,
        display: 'grid',
        placeItems: 'center',
        p: 4,
        color: VOID.ink,
        background:
          'radial-gradient(ellipse at 50% 35%, #141a3a 0%, #060814 70%)',
      }}
    >
      <Stack spacing={2.5} alignItems="center" sx={{ maxWidth: 460 }}>
        {unlocked ? (
          <TravelExplore sx={{ fontSize: 56, color: VOID.accent }} />
        ) : (
          <Lock sx={{ fontSize: 56, color: VOID.dim }} />
        )}
        <Typography
          variant="h4"
          component="h2"
          sx={{ letterSpacing: '0.18em', textTransform: 'uppercase' }}
        >
          {unlocked ? 'Signal acquired' : 'Access sealed'}
        </Typography>
        <Typography sx={{ color: VOID.dim, textAlign: 'center' }}>
          {unlocked
            ? 'The way into the lab is open. Chart the void, collect its curios, and find your way back.'
            : LAB_LOCKED_HINT}
        </Typography>
        {unlocked && (
          <Button
            variant="outlined"
            onClick={() => navigate(SECRET_PATH)}
            sx={{
              color: VOID.accent,
              borderColor: VOID.edge,
              '&:hover': { borderColor: VOID.accent },
            }}
          >
            Enter the lab →
          </Button>
        )}
      </Stack>
    </Box>
  );
};
