import { type RefObject, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useWarpTransition } from './warp-transition-provider';

import type { RebootLocationState } from './reboot-controller';

// The torus builds its scene on mount; powering on before that stalls the CRT.
const BOOT_READY_SELECTOR = '[data-boot-torus] canvas';
const BOOT_WAIT_MS = 4000;

/**
 * On a reboot arrival, keeps the boot screen hidden behind the BIOS until it
 * mounts, hands it to the reboot overlay to power on, then clears the history
 * flag so a reload or back navigation doesn't replay the reboot.
 */
export function useRebootArrival(rootRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const navigate = useNavigate();
  const { arriveBoot } = useWarpTransition();
  const [pending, setPending] = useState(() =>
    Boolean((location.state as RebootLocationState | null)?.reboot)
  );

  useEffect(() => {
    if (!pending) return;
    const root = rootRef.current;
    if (!root) return;

    let cancelled = false;
    let started = false;
    let frame = 0;
    const begin = () => {
      if (started) return;
      started = true;
      observer.disconnect();
      clearTimeout(timeout);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(arrive);
      });
    };
    const arrive = () => {
      arriveBoot(root).then(() => {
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
      if (root.querySelector(BOOT_READY_SELECTOR)) begin();
    });
    const timeout = setTimeout(begin, BOOT_WAIT_MS);

    if (root.querySelector(BOOT_READY_SELECTOR)) begin();
    else observer.observe(root, { childList: true, subtree: true });

    return () => {
      cancelled = true;
      observer.disconnect();
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [
    pending,
    arriveBoot,
    navigate,
    location.pathname,
    location.search,
    location.hash,
    rootRef,
  ]);

  return { pending };
}
