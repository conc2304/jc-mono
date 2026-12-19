import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/** `undefined` during SSR and the first client render, then the live preference. */
export const usePrefersReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<
    boolean | undefined
  >(undefined);

  useEffect(() => {
    const query = window.matchMedia?.(QUERY);
    if (!query) {
      setPrefersReducedMotion(false);
      return;
    }
    const update = () => setPrefersReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return prefersReducedMotion;
};
