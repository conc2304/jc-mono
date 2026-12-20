import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useEnhancedTheme } from '@jc/themes';

import { SIGNAL_THEME } from './signal-theme';
import { track } from '../../../analytics/events';

export const EGG_TARGETS = [
  'registration',
  'crosshair',
  'barcode',
  'dots',
  'ticks',
  'cta-dots',
  'cta-crosshair',
  'digits',
] as const;

export type EggTarget = (typeof EGG_TARGETS)[number];

/** Every target must be found within this window, counted from the first find. */
export const EGG_WINDOW_MS = 20_000;

interface EasterEggState {
  found: ReadonlySet<EggTarget>;
  /** True once the hidden theme exists, which also persists the unlock across visits. */
  unlocked: boolean;
  /** True only in the session where the unlock happened, for the announcement. */
  justUnlocked: boolean;
  report: (target: EggTarget) => void;
}

const EasterEggContext = createContext<EasterEggState>({
  found: new Set(),
  unlocked: false,
  justUnlocked: false,
  report: () => undefined,
});

export const useEasterEgg = () => useContext(EasterEggContext);

export const EasterEggProvider = ({ children }: { children: ReactNode }) => {
  const { themes, addTheme, changeTheme } = useEnhancedTheme();
  const unlocked = themes.some((theme) => theme.id === SIGNAL_THEME.id);
  const [found, setFound] = useState<ReadonlySet<EggTarget>>(() => new Set());
  const [justUnlocked, setJustUnlocked] = useState(false);
  const windowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const applyPending = useRef(false);
  const startedAt = useRef(0);

  const clearWindow = () => {
    if (windowTimer.current) clearTimeout(windowTimer.current);
    windowTimer.current = null;
  };

  useEffect(() => clearWindow, []);

  const report = useCallback(
    (target: EggTarget) => {
      if (unlocked) return;
      setFound((prev) => (prev.has(target) ? prev : new Set(prev).add(target)));
      if (!windowTimer.current) {
        startedAt.current = Date.now();
        track('easter_egg_start', {});
        windowTimer.current = setTimeout(() => {
          windowTimer.current = null;
          setFound(new Set());
        }, EGG_WINDOW_MS);
      }
    },
    [unlocked]
  );

  useEffect(() => {
    if (unlocked || found.size < EGG_TARGETS.length) return;
    clearWindow();
    track('easter_egg_unlock', {
      seconds: Math.round((Date.now() - startedAt.current) / 1000),
    });
    applyPending.current = true;
    addTheme(SIGNAL_THEME);
  }, [found, unlocked, addTheme]);

  // `changeTheme` only accepts themes already in the provider's list, so apply after it lands.
  useEffect(() => {
    if (!unlocked || !applyPending.current) return;
    applyPending.current = false;
    changeTheme(SIGNAL_THEME.id);
    setJustUnlocked(true);
  }, [unlocked, changeTheme]);

  const value = useMemo(
    () => ({ found, unlocked, justUnlocked, report }),
    [found, unlocked, justUnlocked, report]
  );

  return (
    <EasterEggContext.Provider value={value}>
      {children}
    </EasterEggContext.Provider>
  );
};
