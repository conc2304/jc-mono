import { type RefObject, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import {
  type BootWarpLocationState,
  useWarpTransition,
} from './warp-transition-provider';

// Tiles are placed after the grid measures itself, so wait for a real tile.
const HUD_READY_SELECTOR = '[data-warp-hud="tiles"] .TileComponent--root';
const HUD_WAIT_MS = 8000;

/**
 * On a boot-warp arrival, keeps the page hidden until the lazy desktop mounts,
 * hands it to the warp overlay to assemble, then clears the history flag so a
 * reload or back navigation doesn't replay the warp.
 */
export function useBootWarpArrival(
  containerRef: RefObject<HTMLElement | null>
) {
  const location = useLocation();
  const navigate = useNavigate();
  const { arriveHud } = useWarpTransition();
  const [pending, setPending] = useState(() =>
    Boolean((location.state as BootWarpLocationState | null)?.bootWarp)
  );

  useEffect(() => {
    if (!pending) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      observer.disconnect();
      clearTimeout(timeout);
      arriveHud(container).then(() => {
        if (cancelled) return;
        setPending(false);
        navigate(
          {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
          { replace: true, state: null }
        );
      });
    };

    const observer = new MutationObserver(() => {
      if (container.querySelector(HUD_READY_SELECTOR)) begin();
    });
    const timeout = setTimeout(begin, HUD_WAIT_MS);

    if (container.querySelector(HUD_READY_SELECTOR)) begin();
    else observer.observe(container, { childList: true, subtree: true });

    return () => {
      cancelled = true;
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, [
    pending,
    arriveHud,
    navigate,
    location.pathname,
    location.search,
    location.hash,
    containerRef,
  ]);

  return { pending };
}
