import { ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { Box, useTheme } from '@mui/material';
import { useMediaQuery } from '@mui/system';
import { Computer } from 'lucide-react';

import { SortOrder, ViewMode } from '@jc/ui-components';

import { FileSystemContext, useWindowContentActions } from '../../context';
import { BaseFileSystemItem } from '../../types';
import { useFileSystemManager } from '../../use-file-system-manager';
import { BreadcrumbNavigation } from '../breadcrumb-navigation';
import { FileListView } from '../file-list-view';
import { ViewControls } from '../file-view-controls';
import { PreviewPanel } from '../preview-panel';
import { QuickAccessPanel } from '../quick-access-panel';
import {
  findFolderByPath,
  FolderSortBy,
  getRecommendedComparator,
  resolveFolderSortState,
  sortFolderItems,
  writeFolderSortState,
} from './sort-folder-items';

/** Per-window map of parentPath → child folder id last entered (for Backspace restore). */
const focusRestoreByWindow = new Map<string, Record<string, string>>();

function getParentPath(path: string): string | null {
  if (!path || path === '/') return null;
  const trimmed =
    path.endsWith('/') && path.length > 1 ? path.slice(0, -1) : path;
  const idx = trimmed.lastIndexOf('/');
  if (idx <= 0) return '/';
  return trimmed.slice(0, idx) || '/';
}

interface FileManagerProps {
  windowId?: string;
  initialPath: string;
  folderContents: BaseFileSystemItem[];
  fileSystemItems: BaseFileSystemItem[];
  hasQuickAccessPanel?: boolean;
  hasPreviewPanel?: boolean;
  updateWindowName: (name: string, icon: ReactNode) => void;
  /** Selection to apply on mount (e.g. restore focus after Backspace). */
  initialSelectedIds?: string[];
}

export const FileManager = ({
  windowId,
  fileSystemItems,
  initialPath,
  folderContents: folderContentsProp,
  hasQuickAccessPanel = false,
  hasPreviewPanel = true,
  updateWindowName,
  initialSelectedIds = [],
}: FileManagerProps) => {
  const theme = useTheme();
  const isLg = useMediaQuery(theme.breakpoints.up('md'));
  const { getItemById } = useFileSystemManager(fileSystemItems);

  const [folderContents, setFolderContents] = useState(folderContentsProp);
  const [quickAccessCollapsed, setQuickAccessCollapsed] = useState(true);
  const [previewCollapsed, setPreviewCollapsed] = useState(!hasPreviewPanel);
  const [currentPath, setCurrentPath] = useState(initialPath);
  const [selectedItems, setSelectedItems] =
    useState<string[]>(initialSelectedIds);

  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const initialFolder = findFolderByPath(fileSystemItems, initialPath);
  const initialRecommendedCompare = getRecommendedComparator(initialFolder);
  const initialSort = resolveFolderSortState({
    windowId,
    path: initialPath,
    hasRecommendedSort: Boolean(initialRecommendedCompare),
  });
  const [sortBy, setSortBy] = useState<FolderSortBy>(initialSort.sortBy);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSort.sortOrder);
  const [draggedItems, setDraggedItems] = useState<string[]>([]);

  const currentPathRef = useRef(currentPath);
  currentPathRef.current = currentPath;

  const { replaceWindowContent } = useWindowContentActions();

  const recordEnteredChild = useCallback(
    (parentPath: string, childFolderId: string) => {
      const key = windowId ?? 'default';
      const existing = focusRestoreByWindow.get(key) ?? {};
      focusRestoreByWindow.set(key, {
        ...existing,
        [parentPath]: childFolderId,
      });
    },
    [windowId]
  );

  const getRestoreId = useCallback(
    (path: string) => {
      const key = windowId ?? 'default';
      return focusRestoreByWindow.get(key)?.[path];
    },
    [windowId]
  );

  const mountFileManager = useCallback(
    (
      path: string,
      contents: BaseFileSystemItem[],
      title: string,
      icon: ReactNode,
      selectedIds: string[],
      metadata: Record<string, unknown>
    ) => {
      if (windowId && replaceWindowContent) {
        replaceWindowContent(
          windowId,
          <FileManager
            windowId={windowId}
            initialPath={path}
            folderContents={contents}
            fileSystemItems={fileSystemItems}
            hasQuickAccessPanel={hasQuickAccessPanel}
            hasPreviewPanel={hasPreviewPanel}
            updateWindowName={updateWindowName}
            initialSelectedIds={selectedIds}
          />,
          title,
          icon,
          {
            addToHistory: true,
            metadata: {
              path,
              type: 'folder',
              ...metadata,
            },
          }
        );
      } else {
        const nextFolder = findFolderByPath(fileSystemItems, path);
        const nextRecommended = getRecommendedComparator(nextFolder);
        const nextSort = resolveFolderSortState({
          windowId,
          path,
          hasRecommendedSort: Boolean(nextRecommended),
        });
        setCurrentPath(path);
        setFolderContents(contents);
        setSelectedItems(selectedIds);
        setSortBy(nextSort.sortBy);
        setSortOrder(nextSort.sortOrder);
        updateWindowName(title, icon);
      }
    },
    [
      windowId,
      replaceWindowContent,
      fileSystemItems,
      hasQuickAccessPanel,
      hasPreviewPanel,
      updateWindowName,
    ]
  );

  const navigateToPath = useCallback(
    (path: string, options?: { restoreSelection?: boolean }) => {
      const fromPath = currentPathRef.current;
      const restoreSelection = options?.restoreSelection ?? false;

      if (path === '/') {
        const selectedIds =
          restoreSelection && getRestoreId('/')
            ? [getRestoreId('/') as string]
            : [];
        mountFileManager(
          '/',
          fileSystemItems,
          'Home',
          <Computer fontSize={24} />,
          selectedIds,
          {}
        );
        return;
      }

      const targetFolder = fileSystemItems.find(
        (item) => item.path === path && item.type === 'folder'
      );
      if (!targetFolder?.children) return;

      // Recording child entered from parent enables Backspace restore
      if (!restoreSelection && fromPath !== path) {
        recordEnteredChild(fromPath, targetFolder.id);
      }

      const selectedIds =
        restoreSelection && getRestoreId(path)
          ? [getRestoreId(path) as string]
          : [];

      mountFileManager(
        path,
        targetFolder.children,
        targetFolder.name,
        targetFolder.icon,
        selectedIds,
        { folderId: targetFolder.id }
      );
    },
    [fileSystemItems, mountFileManager, recordEnteredChild, getRestoreId]
  );

  const navigateToParent = useCallback(() => {
    const parent = getParentPath(currentPathRef.current);
    if (parent == null) return;
    navigateToPath(parent, { restoreSelection: true });
  }, [navigateToPath]);

  const selectItem = useCallback((id: string, multi = false) => {
    if (multi) {
      setSelectedItems((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else {
      setSelectedItems([id]);
    }
  }, []);

  const setSorting = (newSortBy: FolderSortBy, newSortOrder: SortOrder) => {
    const nextOrder: SortOrder =
      newSortBy === 'recommended' ? 'asc' : newSortOrder;
    setSortBy(newSortBy);
    setSortOrder(nextOrder);
    writeFolderSortState(windowId, currentPathRef.current, {
      sortBy: newSortBy,
      sortOrder: nextOrder,
    });
  };

  const moveItems = (itemIds: string[], targetPath: string) => {
    console.log('Moving items:', itemIds, 'to:', targetPath);
    setDraggedItems([]);
  };

  const currentFolder = useMemo(
    () => findFolderByPath(fileSystemItems, currentPath),
    [fileSystemItems, currentPath]
  );
  const recommendedCompare = getRecommendedComparator(currentFolder);
  const recommendedSortAvailable = Boolean(recommendedCompare);

  const folderItems = useMemo(() => {
    const items = folderContents.filter((item) => {
      if (currentPath === '/') {
        return !item.parentId;
      }
      return item.path.startsWith(currentPath) && item.path !== currentPath;
    });

    return sortFolderItems(items, {
      sortBy,
      sortOrder,
      recommendedCompare,
    });
  }, [folderContents, currentPath, sortBy, sortOrder, recommendedCompare]);

  const contextValue = {
    fs: fileSystemItems,
    items: folderItems,
    currentPath,
    selectedItems,
    viewMode,
    sortBy,
    sortOrder,
    recommendedSortAvailable,
    navigateToPath,
    navigateToParent,
    selectItem,
    setViewMode,
    setSorting,
    moveItems,
    draggedItems,
    setDraggedItems,
  };

  const selectedItem = getItemById(selectedItems[0]);

  return (
    <FileSystemContext.Provider value={contextValue}>
      <Box
        className="FileManager--root"
        sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <BreadcrumbNavigation />
        <ViewControls />

        <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
          {hasQuickAccessPanel && isLg && (
            <QuickAccessPanel
              collapsed={quickAccessCollapsed}
              onToggle={() => setQuickAccessCollapsed(!quickAccessCollapsed)}
            />
          )}

          <Box sx={{ flex: 2, overflow: 'auto' }}>
            <FileListView items={folderItems} />
          </Box>

          {hasPreviewPanel && isLg && (
            <Box
              className="PreviewPanel--container"
              sx={{ flexShrink: 0, display: 'flex', minHeight: 0 }}
            >
              <PreviewPanel
                collapsed={previewCollapsed}
                onToggle={() => setPreviewCollapsed(!previewCollapsed)}
                selectedItem={selectedItem || null}
              />
            </Box>
          )}
        </Box>
      </Box>
    </FileSystemContext.Provider>
  );
};
