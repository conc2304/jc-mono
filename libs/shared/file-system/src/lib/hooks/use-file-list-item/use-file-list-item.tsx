import {
  CSSProperties,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import { ScrollAwareClickConfig, useScrollAwareClick } from '@jc/ui-components';

import { FileSystemContext } from '../../context';
import { BaseFileSystemItem } from '../../types';

export type FileSystemItemHandlers = {
  onItemClick: (item: BaseFileSystemItem, e: React.MouseEvent) => void;
  onItemActivate?: (item: BaseFileSystemItem) => void;
  onDragStart?: (item: BaseFileSystemItem) => void;
  onDragOver?: (item: BaseFileSystemItem, e: React.DragEvent) => void;
  onDrop?: (item: BaseFileSystemItem, e: React.DragEvent) => void;
};

export const useFileSystemItem = (
  item: BaseFileSystemItem,
  handlers: FileSystemItemHandlers,
  viewConfig?: Partial<ScrollAwareClickConfig>,
  compositeProps?: Record<string, unknown>
) => {
  const context = useContext(FileSystemContext);
  const [clickTimeout, setClickTimeout] = useState<NodeJS.Timeout | null>(null);

  const config = useMemo(
    () => ({
      threshold: 10,
      touchAction: 'manipulation' as const,
      debug: false,
      doubleClickDelay: 250,
      ...context?.scrollConfig,
      ...viewConfig,
    }),
    [context?.scrollConfig, viewConfig]
  );

  const scrollAware = useScrollAwareClick<HTMLElement>(
    (e) => {
      if (config.doubleClickDelay > 0) {
        if (clickTimeout) {
          clearTimeout(clickTimeout);
        }

        const timeout = setTimeout(() => {
          handlers.onItemClick(item, e);
          setClickTimeout(null);
        }, config.doubleClickDelay);

        setClickTimeout(timeout);
      } else {
        handlers.onItemClick(item, e);
      }
    },
    {
      threshold: config.threshold,
      touchAction: config.touchAction,
      debug: config.debug,
    }
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!scrollAware.state.moved) {
        // Mirror select-or-open via a synthetic click path
        handlers.onItemClick(item, e as unknown as React.MouseEvent);
      }
    },
    [scrollAware.state.moved, item, handlers]
  );

  const {
    ref: compositeRef,
    onKeyDown: compositeKeyDown,
    onFocus: compositeFocus,
    ...restComposite
  } = (compositeProps ?? {}) as {
    ref?: (el: HTMLElement | null) => void;
    onKeyDown?: (e: React.KeyboardEvent) => void;
    onFocus?: (e: React.FocusEvent) => void;
  };

  return {
    itemProps: {
      ...scrollAware.props,
      onTouchEnd: handleTouchEnd,
      ...(handlers.onDragStart && {
        draggable: true,
        onDragStart: () => handlers.onDragStart!(item),
        onDragOver: (e: React.DragEvent) => handlers.onDragOver?.(item, e),
        onDrop: (e: React.DragEvent) => handlers.onDrop?.(item, e),
      }),
      ...restComposite,
      ref: compositeRef,
      onKeyDown: compositeKeyDown,
      onFocus: compositeFocus,
    },
    scrollState: scrollAware.state,
    mergeStyles: (additionalStyles: CSSProperties = {}) => ({
      ...scrollAware.props.style,
      cursor: 'pointer',
      ...additionalStyles,
    }),
  };
};
