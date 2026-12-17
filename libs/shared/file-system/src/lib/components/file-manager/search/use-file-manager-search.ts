import {
  KeyboardEvent,
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { SortOrder, ViewMode } from '@jc/ui-components';

import { useFileSystemSearch } from '../../../search/search-provider';
import { BaseFileSystemItem } from '../../../types';
import { findFileSystemItemByIdWithPath } from '../../../utils';

import type { FileSystemSearchHit } from '../../../search/types';
import type { FolderSortBy } from '../sort-folder-items';

export const FILE_MANAGER_SEARCH_NARROW_WIDTH = 640;

export type FileManagerSearchScope = 'all' | 'folder';

export type BrowseSnapshot = {
  selectedItems: string[];
  viewMode: ViewMode;
  sortBy: FolderSortBy;
  sortOrder: SortOrder;
  scrollTop: number;
  focusItemId: string | null;
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function isWindowActive(root: HTMLElement | null): boolean {
  const windowRoot = root?.closest('.Window--root');
  if (!windowRoot) return true;
  return windowRoot.getAttribute('data-window-active') !== 'false';
}

function hasOpenModal(root: HTMLElement | null): boolean {
  if (!root) return false;
  return Boolean(
    root.querySelector('[aria-expanded="true"][aria-haspopup="menu"]') ||
      document.querySelector('.MuiModal-root [role="menu"]')
  );
}

export function useFileManagerSearch(options: {
  windowId?: string;
  currentPath: string;
  fileSystemItems: BaseFileSystemItem[];
  rootRef: RefObject<HTMLElement | null>;
  folderScrollRef: RefObject<HTMLElement | null>;
  selectedItems: string[];
  viewMode: ViewMode;
  sortBy: FolderSortBy;
  sortOrder: SortOrder;
  setSelectedItems: (ids: string[]) => void;
}) {
  const search = useFileSystemSearch<BaseFileSystemItem>();
  const [query, setQueryState] = useState('');
  const [scope, setScopeState] = useState<FileManagerSearchScope>('all');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [compactExpanded, setCompactExpanded] = useState(false);
  const [containerWidth, setContainerWidth] = useState(
    Number.POSITIVE_INFINITY
  );
  const snapshotRef = useRef<BrowseSnapshot | null>(null);
  const composingRef = useRef(false);
  const activatingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultSetKeyRef = useRef('');

  const compact = containerWidth < FILE_MANAGER_SEARCH_NARROW_WIDTH;
  const trimmed = query.trim();
  const showingResults = search.enabled && trimmed.length > 0;
  const inFolder = scope === 'folder' && options.currentPath !== '/';

  const hits = useMemo(() => {
    if (!showingResults) return [];
    return search.query(
      trimmed,
      inFolder ? { scope: { folderPath: options.currentPath } } : undefined
    );
  }, [showingResults, search, trimmed, inFolder, options.currentPath]);

  const resultSetKey = `${trimmed}\0${
    inFolder ? options.currentPath : 'all'
  }\0${hits.map((hit) => hit.targetKey).join('|')}`;

  useEffect(() => {
    if (!showingResults) {
      setActiveKey(null);
      resultSetKeyRef.current = '';
      return;
    }
    if (resultSetKeyRef.current !== resultSetKey) {
      resultSetKeyRef.current = resultSetKey;
      setActiveKey(hits[0]?.targetKey ?? null);
    }
  }, [showingResults, resultSetKey, hits]);

  useEffect(() => {
    const root = options.rootRef.current;
    if (!root) return;
    const update = () => setContainerWidth(root.clientWidth || 0);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, [options.rootRef]);

  const captureSnapshot = useCallback(() => {
    if (snapshotRef.current) return;
    const active = document.activeElement;
    const focusItemId =
      active instanceof HTMLElement
        ? active.getAttribute('data-composite-item')
        : null;
    snapshotRef.current = {
      selectedItems: [...options.selectedItems],
      viewMode: options.viewMode,
      sortBy: options.sortBy,
      sortOrder: options.sortOrder,
      scrollTop: options.folderScrollRef.current?.scrollTop ?? 0,
      focusItemId,
    };
  }, [options]);

  const restoreSnapshot = useCallback(
    (restoreFocus: boolean) => {
      const snapshot = snapshotRef.current;
      snapshotRef.current = null;
      if (!snapshot) return;
      const remaining = new Set(
        options.fileSystemItems.flatMap(function walk(item): string[] {
          return [item.id, ...(item.children?.flatMap(walk) ?? [])];
        })
      );
      options.setSelectedItems(
        snapshot.selectedItems.filter((id) => remaining.has(id))
      );
      requestAnimationFrame(() => {
        if (options.folderScrollRef.current) {
          options.folderScrollRef.current.scrollTop = snapshot.scrollTop;
        }
        if (!restoreFocus) return;
        const focusId = snapshot.focusItemId ?? snapshot.selectedItems[0];
        const target = focusId
          ? options.rootRef.current?.querySelector<HTMLElement>(
              `[data-composite-item="${focusId}"]`
            )
          : options.rootRef.current?.querySelector<HTMLElement>(
              '[data-composite-item][tabindex="0"]'
            );
        target?.focus({ preventScroll: true });
      });
    },
    [options]
  );

  const setQuery = useCallback(
    (value: string) => {
      const nextTrimmed = value.trim();
      if (nextTrimmed && !query.trim()) {
        captureSnapshot();
      }
      setQueryState(value);
      if (!nextTrimmed) {
        restoreSnapshot(false);
      }
    },
    [captureSnapshot, query, restoreSnapshot]
  );

  const setScope = useCallback((next: FileManagerSearchScope) => {
    setScopeState(next);
  }, []);

  const clearQuery = useCallback(() => {
    setQueryState('');
    restoreSnapshot(false);
    inputRef.current?.focus({ preventScroll: true });
  }, [restoreSnapshot]);

  const exitSearch = useCallback(
    (restoreFocus: boolean) => {
      setQueryState('');
      setScopeState('all');
      setCompactExpanded(false);
      restoreSnapshot(restoreFocus);
    },
    [restoreSnapshot]
  );

  const focusSearch = useCallback(() => {
    setCompactExpanded(true);
    inputRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (!compact) {
      setCompactExpanded(true);
      return;
    }
    if (query || document.activeElement === inputRef.current) {
      setCompactExpanded(true);
    }
  }, [compact, query, containerWidth]);

  useEffect(() => {
    if (!search.enabled) return;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' && event.key !== 'Escape') return;
      const root = options.rootRef.current;
      if (!root) return;
      if (!isWindowActive(root)) return;
      const targetNode = event.target instanceof Node ? event.target : null;
      const focusInside =
        root.contains(document.activeElement) ||
        document.activeElement === document.body ||
        document.activeElement === document.documentElement;

      if (event.key === '/') {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
          return;
        }
        if (event.isComposing || composingRef.current) return;
        if (isEditableTarget(event.target)) return;
        if (!focusInside && !(targetNode && root.contains(targetNode))) return;
        if (hasOpenModal(root)) return;
        event.preventDefault();
        focusSearch();
        return;
      }

      if (event.defaultPrevented || event.repeat) return;
      const input = inputRef.current;
      const focused =
        document.activeElement === input || event.target === input;
      if (!focused) return;

      event.preventDefault();
      event.stopPropagation();
      if (query) {
        clearQuery();
        return;
      }
      exitSearch(true);
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [
    search.enabled,
    options.rootRef,
    query,
    clearQuery,
    exitSearch,
    focusSearch,
  ]);

  const queryHits = useCallback(
    (value: string) => {
      const next = value.trim();
      if (!search.enabled || !next) return [];
      const scoped = scope === 'folder' && options.currentPath !== '/';
      return search.query(
        next,
        scoped ? { scope: { folderPath: options.currentPath } } : undefined
      );
    },
    [search, scope, options.currentPath]
  );

  const resolveLiveItem = useCallback(
    (hit: FileSystemSearchHit<BaseFileSystemItem>) => {
      const found = findFileSystemItemByIdWithPath(
        options.fileSystemItems,
        hit.runtimeId
      );
      return found?.item ?? hit.sourceItem;
    },
    [options.fileSystemItems]
  );

  const moveActive = useCallback(
    (delta: number) => {
      if (!hits.length) return;
      const index = Math.max(
        0,
        hits.findIndex((hit) => hit.targetKey === activeKey)
      );
      const next = Math.min(hits.length - 1, Math.max(0, index + delta));
      setActiveKey(hits[next].targetKey);
    },
    [hits, activeKey]
  );

  const onInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (query) {
          clearQuery();
        } else {
          exitSearch(true);
        }
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!showingResults) return;
        event.preventDefault();
        moveActive(event.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      if (event.key !== 'Enter') return;
      if (event.nativeEvent.isComposing || composingRef.current) return;
      event.preventDefault();
    },
    [showingResults, moveActive, query, clearQuery, exitSearch]
  );

  const idPrefix = `file-manager-search-${options.windowId ?? 'default'}`;

  return {
    enabled: search.enabled,
    query,
    setQuery,
    scope,
    setScope,
    hits,
    activeKey,
    setActiveKey,
    showingResults,
    compact,
    compactExpanded,
    setCompactExpanded,
    inputRef,
    composingRef,
    activatingRef,
    idPrefix,
    clearQuery,
    exitSearch,
    focusSearch,
    onInputKeyDown,
    queryHits,
    resolveLiveItem,
    inFolder,
  };
}
