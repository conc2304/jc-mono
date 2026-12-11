import {
  FocusEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type CompositeOrientation = 'vertical' | 'horizontal' | 'grid';

export type UseCompositeNavigationOptions = {
  itemIds: string[];
  orientation: CompositeOrientation;
  /** Column count for grid orientation; defaults to 1 */
  columns?: number;
  /** Prefer this id for initial / synced focus when present in itemIds */
  preferredFocusId?: string | null;
  /**
   * When true (default), arrow navigation also invokes onArrowSelect
   * so selection tracks focus in single-select mode.
   */
  syncSelectionOnArrow?: boolean;
  onArrowSelect?: (id: string) => void;
  onActivate?: (id: string) => void;
  onSpaceSelect?: (id: string) => void;
  onBackspace?: () => void;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/** Exported for unit tests and spatial callers. */
export function nextIndexForKey(
  currentIndex: number,
  key: string,
  orientation: CompositeOrientation,
  columns: number,
  length: number
): number | null {
  if (length === 0) return null;

  const cols = Math.max(1, columns);

  switch (key) {
    case 'ArrowUp': {
      if (orientation === 'horizontal') return null;
      if (orientation === 'grid') {
        const next = currentIndex - cols;
        return next >= 0 ? next : currentIndex;
      }
      return currentIndex > 0 ? currentIndex - 1 : currentIndex;
    }
    case 'ArrowDown': {
      if (orientation === 'horizontal') return null;
      if (orientation === 'grid') {
        const next = currentIndex + cols;
        return next < length ? next : currentIndex;
      }
      return currentIndex < length - 1 ? currentIndex + 1 : currentIndex;
    }
    case 'ArrowLeft': {
      if (orientation === 'vertical') return null;
      if (orientation === 'grid') {
        if (currentIndex % cols === 0) return currentIndex;
        return currentIndex - 1;
      }
      return currentIndex > 0 ? currentIndex - 1 : currentIndex;
    }
    case 'ArrowRight': {
      if (orientation === 'vertical') return null;
      if (orientation === 'grid') {
        if (currentIndex % cols === cols - 1 || currentIndex >= length - 1) {
          return currentIndex;
        }
        return currentIndex + 1;
      }
      return currentIndex < length - 1 ? currentIndex + 1 : currentIndex;
    }
    case 'Home': {
      if (orientation === 'grid') {
        const rowStart = currentIndex - (currentIndex % cols);
        return rowStart;
      }
      return 0;
    }
    case 'End': {
      if (orientation === 'grid') {
        const rowStart = currentIndex - (currentIndex % cols);
        return Math.min(rowStart + cols - 1, length - 1);
      }
      return length - 1;
    }
    default:
      return null;
  }
}

/**
 * Roving tabindex + directional navigation for listbox / layout-grid composites.
 * Owns local focusedId independently of selection.
 */
export function useCompositeNavigation({
  itemIds,
  orientation,
  columns = 1,
  preferredFocusId = null,
  syncSelectionOnArrow = true,
  onArrowSelect,
  onActivate,
  onSpaceSelect,
  onBackspace,
}: UseCompositeNavigationOptions) {
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const seedId = useMemo(() => {
    if (preferredFocusId && itemIds.includes(preferredFocusId)) {
      return preferredFocusId;
    }
    return itemIds[0] ?? null;
  }, [preferredFocusId, itemIds]);

  // Keep focusedId valid as items change; seed without forcing selection
  useEffect(() => {
    setFocusedId((prev) => {
      if (prev && itemIds.includes(prev)) return prev;
      return seedId;
    });
  }, [itemIds, seedId]);

  const focusItem = useCallback((id: string | null) => {
    setFocusedId(id);
    if (!id) return;
    const el = itemRefs.current.get(id);
    if (el) {
      el.focus({ preventScroll: false });
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, []);

  const moveFocus = useCallback(
    (id: string, { select }: { select: boolean }) => {
      focusItem(id);
      if (select && syncSelectionOnArrow) {
        onArrowSelect?.(id);
      }
    },
    [focusItem, onArrowSelect, syncSelectionOnArrow]
  );

  const handleItemKeyDown = useCallback(
    (id: string, e: KeyboardEvent) => {
      const index = itemIds.indexOf(id);
      if (index < 0) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        onActivate?.(id);
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        onSpaceSelect?.(id);
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        onBackspace?.();
        return;
      }

      const next = nextIndexForKey(
        index,
        e.key,
        orientation,
        columns,
        itemIds.length
      );
      if (next == null || next === index) return;

      e.preventDefault();
      const nextId = itemIds[next];
      if (nextId) {
        moveFocus(nextId, { select: true });
      }
    },
    [
      itemIds,
      orientation,
      columns,
      onActivate,
      onSpaceSelect,
      onBackspace,
      moveFocus,
    ]
  );

  const registerItem = useCallback((id: string, el: HTMLElement | null) => {
    if (el) {
      itemRefs.current.set(id, el);
    } else {
      itemRefs.current.delete(id);
    }
  }, []);

  const getItemProps = useCallback(
    (id: string, options?: { selected?: boolean; label?: string }) => {
      const isFocused = focusedId === id;
      const role =
        orientation === 'grid' ? ('gridcell' as const) : ('option' as const);

      return {
        id: `composite-item-${id}`,
        role,
        tabIndex: isFocused ? 0 : -1,
        'aria-selected': options?.selected ?? false,
        'aria-label': options?.label,
        'data-composite-item': id,
        'data-focused': isFocused ? 'true' : 'false',
        ref: (el: HTMLElement | null) => registerItem(id, el),
        onFocus: (e: FocusEvent) => {
          // Focus without auto-select
          if (e.target === e.currentTarget) {
            setFocusedId(id);
          }
        },
        onKeyDown: (e: KeyboardEvent) => handleItemKeyDown(id, e),
      };
    },
    [focusedId, orientation, registerItem, handleItemKeyDown]
  );

  const containerRole =
    orientation === 'grid' ? ('grid' as const) : ('listbox' as const);

  const containerProps = useMemo(
    () => ({
      role: containerRole,
      tabIndex: itemIds.length === 0 ? 0 : -1,
      'data-composite-collection': '' as const,
      // Only the empty collection is the window's preferred focus target
      ...(itemIds.length === 0
        ? ({ 'data-window-preferred-focus': '' } as const)
        : {}),
      onKeyDown: (e: KeyboardEvent) => {
        if (itemIds.length === 0) return;
        if (
          e.key === 'ArrowDown' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === 'Home' ||
          e.key === 'End'
        ) {
          e.preventDefault();
          const startId = focusedId ?? itemIds[0];
          if (startId) {
            handleItemKeyDown(startId, e);
          }
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          onBackspace?.();
        }
      },
    }),
    [containerRole, focusedId, itemIds, handleItemKeyDown, onBackspace]
  );

  return {
    focusedId,
    setFocusedId: focusItem,
    containerProps,
    getItemProps,
    moveFocus,
  };
}

export function estimateGridColumns(
  containerWidth: number,
  minItemWidth: number,
  gap = 16
): number {
  if (containerWidth <= 0 || minItemWidth <= 0) return 1;
  return clamp(
    Math.floor((containerWidth + gap) / (minItemWidth + gap)),
    1,
    24
  );
}
