import { useCallback, useEffect, useState } from 'react';

type NavigateFn = (to: string) => void;

export function usePendingBootLaunch({
  isComplete,
  navigate,
}: {
  isComplete: boolean;
  navigate: NavigateFn;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);

  useEffect(() => {
    if (!isComplete || !pendingRoute) return;

    const route = pendingRoute;
    setPendingId(null);
    setPendingRoute(null);
    navigate(route);
  }, [isComplete, pendingRoute, navigate]);

  const requestInternal = useCallback(
    (id: string, route: string) => {
      if (isComplete) {
        setPendingId(null);
        setPendingRoute(null);
        navigate(route);
        return;
      }

      setPendingId(id);
      setPendingRoute(route);
    },
    [isComplete, navigate]
  );

  const clearPending = useCallback(() => {
    setPendingId(null);
    setPendingRoute(null);
  }, []);

  return {
    pendingId,
    requestInternal,
    clearPending,
  };
}
