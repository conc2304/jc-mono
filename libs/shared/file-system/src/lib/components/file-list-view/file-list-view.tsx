import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { IconsView, ListView, DetailsView } from './views';
import { HolographicCardView } from './views/holographic-card-view';
import { FileSystemContext } from '../../context/file-system-context/file-system-context';
import { useWindowActions } from '../../context/window-context/window-context';
import {
  estimateGridColumns,
  useCompositeNavigation,
} from '../../hooks/use-composite-navigation';
import { BaseFileSystemItem } from '../../types';
import { activateFileSystemItem } from '../file-manager/search/activate-file-system-item';

const FOCUS_VISIBLE_SX = {
  '& [data-composite-item]:focus': {
    outline: 'none',
  },
  '& [data-composite-item]:focus-visible': {
    outline: (theme: { palette: { primary: { main: string } } }) =>
      `2px solid ${theme.palette.primary.main}`,
    outlineOffset: '2px',
  },
};

export const FileListView = ({ items }: { items: BaseFileSystemItem[] }) => {
  const context = useContext(FileSystemContext);
  const { openWindow } = useWindowActions();
  const navigate = useNavigate();
  const [gridColumns, setGridColumns] = useState(3);
  const collectionRef = React.useRef<HTMLDivElement>(null);

  const activateItem = useCallback(
    (item: BaseFileSystemItem) => {
      activateFileSystemItem(item, {
        navigate,
        openWindow,
        navigateToPath: context?.navigateToPath,
      });
    },
    [context, navigate, openWindow]
  );

  const activateById = useCallback(
    (id: string) => {
      const item = items.find((i) => i.id === id);
      if (item) activateItem(item);
    },
    [items, activateItem]
  );

  // Select-or-open: first click selects; click already-selected opens
  const handleItemClick = useCallback(
    (item: BaseFileSystemItem, event: React.MouseEvent) => {
      event.preventDefault();
      if (event.button === 2) return;

      const alreadySelected = context?.selectedItems.includes(item.id);
      if (alreadySelected) {
        activateItem(item);
        return;
      }

      context?.selectItem(item.id, false);
    },
    [context, activateItem]
  );

  const handleDragStart = useCallback(
    (item: BaseFileSystemItem) => {
      context?.setDraggedItems([item.id]);
    },
    [context]
  );

  const handleDragOver = useCallback(
    (targetItem: BaseFileSystemItem, e: React.DragEvent) => {
      e.preventDefault();
      if (e.button === 2) return;
    },
    []
  );

  const handleDrop = useCallback(
    (targetItem: BaseFileSystemItem, e: React.DragEvent) => {
      e.preventDefault();
      if (e.button === 2) return;
      if (targetItem.type === 'folder' && context?.draggedItems) {
        context.moveItems(context.draggedItems, targetItem.path);
      }
    },
    [context]
  );

  const handlers = useMemo(
    () => ({
      onItemClick: handleItemClick,
      onItemActivate: activateItem,
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
    }),
    [handleItemClick, activateItem, handleDragStart, handleDragOver, handleDrop]
  );

  const viewMode = context?.viewMode ?? 'list';
  const orientation =
    viewMode === 'list' || viewMode === 'details' ? 'vertical' : 'grid';

  const itemIds = useMemo(() => items.map((i) => i.id), [items]);
  const preferredFocusId = context?.selectedItems[0] ?? null;

  const navigateParent = useCallback(() => {
    context?.navigateToParent?.();
  }, [context]);

  const { containerProps, getItemProps } = useCompositeNavigation({
    itemIds,
    orientation,
    columns: orientation === 'grid' ? gridColumns : 1,
    preferredFocusId,
    onArrowSelect: (id) => context?.selectItem(id, false),
    onActivate: activateById,
    onSpaceSelect: (id) => context?.selectItem(id, false),
    onBackspace: navigateParent,
  });

  // Estimate grid columns from collection width
  useEffect(() => {
    if (orientation !== 'grid') return;
    const el = collectionRef.current;
    if (!el) return;

    const minWidth = viewMode === 'cards' ? 300 : 96;
    const update = () => {
      setGridColumns(estimateGridColumns(el.clientWidth, minWidth, 16));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orientation, viewMode]);

  const viewConfig = useMemo(() => {
    const base = { doubleClickDelay: 0 as const };
    if (viewMode === 'details') {
      return { ...base, touchAction: 'pan-y' as const, threshold: 12 };
    }
    if (viewMode === 'icons' || viewMode === 'cards') {
      return { ...base, touchAction: 'manipulation' as const, threshold: 8 };
    }
    return { ...base, touchAction: 'pan-y' as const, threshold: 10 };
  }, [viewMode]);

  const view = (() => {
    if (viewMode === 'details') {
      return (
        <DetailsView
          items={items}
          handlers={handlers}
          viewConfig={viewConfig}
          getItemProps={getItemProps}
        />
      );
    }
    if (viewMode === 'icons') {
      return (
        <IconsView
          items={items}
          handlers={handlers}
          viewConfig={viewConfig}
          getItemProps={getItemProps}
        />
      );
    }
    if (viewMode === 'cards') {
      return (
        <HolographicCardView
          items={items}
          handlers={handlers}
          viewConfig={viewConfig}
          getItemProps={getItemProps}
        />
      );
    }
    return (
      <ListView
        items={items}
        handlers={handlers}
        viewConfig={viewConfig}
        getItemProps={getItemProps}
      />
    );
  })();

  return (
    <Box
      ref={collectionRef}
      className="FileListView--collection"
      sx={{
        height: '100%',
        outline: 'none',
        ...FOCUS_VISIBLE_SX,
        '&:focus-visible': {
          outline: (theme) => `2px solid ${theme.palette.primary.main}`,
          outlineOffset: '-2px',
        },
      }}
      {...containerProps}
    >
      {view}
    </Box>
  );
};
