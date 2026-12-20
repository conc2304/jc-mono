import { useEnhancedTheme } from '@jc/themes';

import { SIGNAL_THEME } from '../not-found/easter-egg/signal-theme';

/** The lab unlocks with the 404 easter egg, which persists as the Signal theme in the user's custom themes. */
export const useLabUnlocked = () => {
  const { themes } = useEnhancedTheme();
  return themes.some((theme) => theme.id === SIGNAL_THEME.id);
};
