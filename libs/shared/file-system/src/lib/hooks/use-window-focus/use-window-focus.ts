import {
  FocusEvent,
  KeyboardEvent,
  RefObject,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import { useWindowActions } from '../../context';

import type { WindowPendingFocus } from '../../types';

type WindowAnimationState =
  | 'normal'
  | 'opening'
  | 'closing'
  | 'minimizing'
  | 'maximizing'
  | 'docking';

export type UseWindowFocusOptions = {
  windowId: string;
  windowRef: RefObject<HTMLElement | null>;
  isActive: boolean;
  animationState: WindowAnimationState;
  minimized: boolean;
  pendingFocus?: WindowPendingFocus | null;
  onPendingFocusHandled?: () => void;
};

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[data-window-preferred-focus]',
].join(', ');

function isElementVisible(el: HTMLElement): boolean {
  let node: HTMLElement | null = el;
  while (node && node !== document.documentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
    node = node.parentElement;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function queryVisible(root: HTMLElement, selector: string): HTMLElement | null {
  const nodes = root.querySelectorAll<HTMLElement>(selector);
  for (const node of nodes) {
    if (isElementVisible(node)) return node;
  }
  return null;
}

function focusElement(el: HTMLElement | null | undefined) {
  if (!el || !document.contains(el)) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}

/**
 * Window DOM focus lifecycle: open/restore destinations, Escape dismiss,
 * content-replacement policies, activation via focus-in.
 */
export function useWindowFocus({
  windowId,
  windowRef,
  isActive,
  animationState,
  minimized,
  pendingFocus = null,
  onPendingFocusHandled,
}: UseWindowFocusOptions) {
  const { closeWindow, bringToFront } = useWindowActions();

  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const invokerRef = useRef<HTMLElement | null>(null);
  const prevAnimationRef = useRef(animationState);
  const prevMinimizedRef = useRef(minimized);
  const hasCapturedInvokerRef = useRef(false);

  /** Preferred entry for new content / open — ignores lastFocused. */
  const resolvePreferredTarget = useCallback((): HTMLElement | null => {
    const root = windowRef.current;
    if (!root) return null;

    const preferred = queryVisible(root, '[data-window-preferred-focus]');
    if (preferred) return preferred;

    const compositeFocused = queryVisible(
      root,
      '[data-composite-item][data-focused="true"], [data-composite-item][tabindex="0"]'
    );
    if (compositeFocused) return compositeFocused;

    const content = root.querySelector<HTMLElement>('.Window--content');
    if (!content) return root;

    const nested = queryVisible(content, FOCUSABLE_SELECTOR);
    return nested ?? content;
  }, [windowRef]);

  /** Reactivate / restore — last focused, then preferred. */
  const resolveRestoreTarget = useCallback((): HTMLElement | null => {
    const root = windowRef.current;
    if (!root) return null;

    if (
      lastFocusedRef.current &&
      root.contains(lastFocusedRef.current) &&
      document.contains(lastFocusedRef.current) &&
      isElementVisible(lastFocusedRef.current)
    ) {
      return lastFocusedRef.current;
    }

    return resolvePreferredTarget();
  }, [windowRef, resolvePreferredTarget]);

  const focusPreferredTarget = useCallback(() => {
    const target = resolvePreferredTarget();
    if (target) {
      if (!target.hasAttribute('tabindex')) {
        target.tabIndex = -1;
      }
      focusElement(target);
    }
  }, [resolvePreferredTarget]);

  const focusRestoreTarget = useCallback(() => {
    const target = resolveRestoreTarget();
    if (target) {
      if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
        // already has tabindex -1 from preferred markers
      }
      focusElement(target);
    }
  }, [resolveRestoreTarget]);

  // Capture invoker once when this window begins opening
  useEffect(() => {
    const wasOpening = prevAnimationRef.current === 'opening';
    if (animationState === 'opening' && !wasOpening) {
      hasCapturedInvokerRef.current = false;
    }

    if (
      animationState === 'opening' &&
      !hasCapturedInvokerRef.current &&
      !minimized
    ) {
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        active !== document.body &&
        !windowRef.current?.contains(active)
      ) {
        invokerRef.current = active;
      }
      hasCapturedInvokerRef.current = true;
    }

    prevAnimationRef.current = animationState;
  }, [animationState, minimized, windowRef]);

  // Open: always preferred target (e.g. project title), not lastFocused
  useEffect(() => {
    if (minimized) return;
    if (animationState !== 'opening') return;

    const frame = requestAnimationFrame(() => {
      focusPreferredTarget();
    });
    return () => cancelAnimationFrame(frame);
  }, [animationState, minimized, focusPreferredTarget]);

  // Un-minimize: restore last focused when possible
  useEffect(() => {
    const wasMinimized = prevMinimizedRef.current;
    prevMinimizedRef.current = minimized;

    if (wasMinimized && !minimized && isActive && animationState === 'normal') {
      const frame = requestAnimationFrame(() => focusRestoreTarget());
      return () => cancelAnimationFrame(frame);
    }
  }, [minimized, isActive, animationState, focusRestoreTarget]);

  // Content replacement focus policies (after React commits)
  useEffect(() => {
    if (!pendingFocus || minimized) return;
    if (animationState === 'closing' || animationState === 'minimizing') return;

    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      const root = windowRef.current;
      if (!root) {
        onPendingFocusHandled?.();
        return;
      }

      if (pendingFocus.policy === 'preserve' && pendingFocus.preserveKey) {
        const preserved = queryVisible(
          root,
          `[data-window-focus-key="${pendingFocus.preserveKey}"]`
        );
        if (focusElement(preserved)) {
          onPendingFocusHandled?.();
          return;
        }
      }

      if (pendingFocus.policy === 'restore') {
        if (focusElement(resolveRestoreTarget())) {
          onPendingFocusHandled?.();
          return;
        }
      }

      // preferred, or preserve/restore fallback
      focusPreferredTarget();
      onPendingFocusHandled?.();
    };

    // Double rAF: wait for layout after content swap
    const outer = requestAnimationFrame(() => {
      requestAnimationFrame(apply);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(outer);
    };
  }, [
    pendingFocus,
    minimized,
    animationState,
    windowRef,
    focusPreferredTarget,
    resolveRestoreTarget,
    onPendingFocusHandled,
  ]);

  // Move focus out when minimizing
  useEffect(() => {
    if (animationState !== 'minimizing') return;

    const root = windowRef.current;
    if (!root?.contains(document.activeElement)) return;

    const taskbarControl = document.querySelector<HTMLElement>(
      '.TaskBar--windows button, .TaskBar--root button'
    );
    if (!focusElement(taskbarControl)) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
  }, [animationState, windowRef]);

  // Restore invoker when closing
  useEffect(() => {
    if (animationState !== 'closing') return;

    const invoker = invokerRef.current;
    const frame = requestAnimationFrame(() => {
      if (focusElement(invoker)) return;

      const nextWindow = document.querySelector<HTMLElement>(
        '.Window--root[data-window-active="true"] .Window--content, .Window--root[data-window-active="true"]'
      );
      if (focusElement(nextWindow)) return;

      const desktop = document.querySelector<HTMLElement>(
        '[data-desktop-composite], .TileGrid--root .TileComponent--focus-target[tabindex="0"], .TileGrid--root, .Desktop--root'
      );
      focusElement(desktop);
    });

    return () => cancelAnimationFrame(frame);
  }, [animationState]);

  // Escape closes active window if not consumed
  useEffect(() => {
    if (!isActive || minimized) return;
    if (animationState === 'closing' || animationState === 'minimizing') return;

    const onDocumentKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (e.defaultPrevented || e.repeat) return;

      const root = windowRef.current;
      const activeEl = document.activeElement;
      const focusInside =
        !activeEl ||
        activeEl === document.body ||
        (root != null && root.contains(activeEl));

      if (!focusInside) return;

      e.preventDefault();
      closeWindow(windowId);
    };

    document.addEventListener('keydown', onDocumentKeyDown);
    return () => document.removeEventListener('keydown', onDocumentKeyDown);
  }, [isActive, minimized, animationState, closeWindow, windowId, windowRef]);

  const onFocusCapture = useCallback(
    (e: FocusEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      if (!windowRef.current?.contains(target)) return;

      lastFocusedRef.current = target;

      if (!isActive) {
        bringToFront(windowId);
      }
    },
    [bringToFront, isActive, windowId, windowRef]
  );

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && e.defaultPrevented) {
      return;
    }
  }, []);

  return {
    onFocusCapture,
    onKeyDown,
    focusPreferredTarget,
  };
}
