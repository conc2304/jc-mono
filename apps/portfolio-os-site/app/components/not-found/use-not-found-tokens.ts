import { useMemo } from 'react';
import { useTheme } from '@mui/material/styles';

import { resolveNotFoundTokens } from './not-found-tokens';

export const useNotFoundTokens = () => {
  const theme = useTheme();
  return useMemo(() => resolveNotFoundTokens(theme), [theme]);
};
