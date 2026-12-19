import { Box, useTheme } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

import { DiagonalLines } from '../diagonal-lines';

export interface HazardBandProps {
  height: number | string;
  /** augmented-ui mixins, e.g. "both tl-clip tr-clip". */
  clip: string;
  /** Band fill; defaults to the inverted error colour. */
  fill?: string;
  /** Stripe colour; defaults to background.paper. */
  stripe?: string;
  lineThickness?: number;
  spacing?: number;
  sx?: SxProps<Theme>;
}

export function HazardBand({
  height,
  clip,
  fill,
  stripe,
  lineThickness = 14,
  spacing = 28,
  sx,
}: HazardBandProps) {
  const theme = useTheme();
  const bandFill = fill ?? theme.palette.getInvertedMode('error', false);

  return (
    <Box
      data-augmented-ui={clip}
      aria-hidden="true"
      sx={[
        {
          position: 'relative',
          width: '100%',
          height,
          overflow: 'hidden',
          pointerEvents: 'none',
          backgroundColor: bandFill,
          '--aug-border-bg': bandFill,
          '--aug-inlay-bg': bandFill,
          '--aug-border-all': '2px',
          '--aug-tl': '0.75rem',
          '--aug-tr': '0.75rem',
          '--aug-bl': '0.75rem',
          '--aug-br': '0.75rem',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <DiagonalLines
        lineThickness={lineThickness}
        spacing={spacing}
        direction="diagonal-alt"
        width="110%"
        height="110%"
        color={stripe ?? theme.palette.background.paper}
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
