import { SortBy, SortOrder } from '@jc/ui-components';

import { BaseFileSystemItem, FolderItemComparator } from '../../types';

export type FolderSortBy = SortBy | 'recommended';

export type FolderSortState = {
  sortBy: FolderSortBy;
  sortOrder: SortOrder;
};

const folderSortByWindow = new Map<string, Map<string, FolderSortState>>();

export function folderSortStateKey(windowId: string | undefined): string {
  return windowId ?? 'default';
}

export function readFolderSortState(
  windowId: string | undefined,
  path: string
): FolderSortState | undefined {
  return folderSortByWindow.get(folderSortStateKey(windowId))?.get(path);
}

export function writeFolderSortState(
  windowId: string | undefined,
  path: string,
  state: FolderSortState
): void {
  const key = folderSortStateKey(windowId);
  const byPath =
    folderSortByWindow.get(key) ?? new Map<string, FolderSortState>();
  byPath.set(path, state);
  folderSortByWindow.set(key, byPath);
}

export function clearFolderSortStateForWindow(
  windowId: string | undefined
): void {
  folderSortByWindow.delete(folderSortStateKey(windowId));
}

/** Test helper — do not use as preference persistence. */
export function clearFolderSortState(): void {
  folderSortByWindow.clear();
}

export function resolveFolderSortState(options: {
  windowId?: string;
  path: string;
  hasRecommendedSort: boolean;
}): FolderSortState {
  const stored = readFolderSortState(options.windowId, options.path);
  if (stored) {
    if (stored.sortBy === 'recommended' && !options.hasRecommendedSort) {
      return { sortBy: 'name', sortOrder: 'asc' };
    }
    if (stored.sortBy === 'recommended') {
      return { sortBy: 'recommended', sortOrder: 'asc' };
    }
    return stored;
  }

  return {
    sortBy: options.hasRecommendedSort ? 'recommended' : 'name',
    sortOrder: 'asc',
  };
}

export function findFolderByPath(
  items: readonly BaseFileSystemItem[],
  path: string
): BaseFileSystemItem | undefined {
  for (const item of items) {
    if (item.path === path && item.type === 'folder') {
      return item;
    }
    if (item.children?.length) {
      const nested = findFolderByPath(item.children, path);
      if (nested) return nested;
    }
  }
  return undefined;
}

export function getRecommendedComparator(
  folder: BaseFileSystemItem | undefined
): FolderItemComparator | undefined {
  return folder?.folderSort?.compareRecommended;
}

export function sortFolderItems(
  items: readonly BaseFileSystemItem[],
  options: {
    sortBy: FolderSortBy;
    sortOrder: SortOrder;
    recommendedCompare?: FolderItemComparator;
  }
): BaseFileSystemItem[] {
  const next = [...items];

  if (options.sortBy === 'recommended' && options.recommendedCompare) {
    next.sort(options.recommendedCompare);
    return next;
  }

  next.sort((a, b) => {
    const aIsFavorite = a.metadata?.favorite === true;
    const bIsFavorite = b.metadata?.favorite === true;

    if (aIsFavorite && !bIsFavorite) return -1;
    if (!aIsFavorite && bIsFavorite) return 1;

    let comparison = 0;
    switch (options.sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name);
        break;
      case 'date':
        comparison = a.dateModified.getTime() - b.dateModified.getTime();
        break;
      case 'size':
        comparison = (a.size || 0) - (b.size || 0);
        break;
      case 'type':
        comparison = a.type.localeCompare(b.type);
        break;
      default:
        comparison = a.name.localeCompare(b.name);
        break;
    }

    return options.sortOrder === 'asc' ? comparison : -comparison;
  });

  return next;
}
