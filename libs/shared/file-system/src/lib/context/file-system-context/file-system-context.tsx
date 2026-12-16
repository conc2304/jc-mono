import { createContext } from 'react';

import { ScrollAwareClickConfig, ViewMode, SortOrder } from '@jc/ui-components';

import { FolderSortBy } from '../../components/file-manager/sort-folder-items';
import { BaseFileSystemItem } from '../../types';

export const FileSystemContext = createContext<{
  fs: BaseFileSystemItem[];
  items: BaseFileSystemItem[];
  currentPath: string;
  selectedItems: string[];
  viewMode: ViewMode;
  sortBy: FolderSortBy;
  sortOrder: SortOrder;
  recommendedSortAvailable: boolean;
  navigateToPath: (path: string) => void;
  navigateToParent?: () => void;
  selectItem: (id: string, multi?: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
  setSorting: (sortBy: FolderSortBy, order: SortOrder) => void;
  moveItems: (itemIds: string[], targetPath: string) => void;
  draggedItems: string[];
  setDraggedItems: (items: string[]) => void;
  scrollConfig?: ScrollAwareClickConfig;
} | null>(null);
