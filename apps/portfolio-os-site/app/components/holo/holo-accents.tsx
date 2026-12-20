import { GlobalStyles } from '@mui/material';

import { HOLO_INK, holoLinear } from './holo-palette';

// `html body` outranks the single-class emotion rules these override without beating
// components that pin their own look with `&&` (e.g. the 404 CTA).
export const HoloAccents = () => (
  <GlobalStyles
    styles={{
      'html body .WindowContent--root[data-augmented-ui]': {
        '--aug-border-bg': holoLinear(135),
      },
      'html body :is(.MuiTypography-h1, .MuiTypography-h2, .MuiTypography-h3):not(button *, a *)':
        {
          backgroundImage: holoLinear(100),
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent',
        },
      'html body .MuiButton-containedPrimary': {
        backgroundImage: holoLinear(100),
        color: HOLO_INK,
      },
    }}
  />
);
