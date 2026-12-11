import { ScrollAwareClickConfig } from '@jc/ui-components';

import { FileSystemItemHandlers } from '../../../hooks/use-file-list-item/use-file-list-item';
import { BaseFileSystemItem } from '../../../types';

export type FileListHandlers = FileSystemItemHandlers & {
  onDragStart: (item: BaseFileSystemItem) => void;
  onDragOver: (item: BaseFileSystemItem, e: React.DragEvent) => void;
  onDrop: (item: BaseFileSystemItem, e: React.DragEvent) => void;
};

export type CompositeItemPropsGetter = (
  id: string,
  options?: { selected?: boolean; label?: string }
) => Record<string, unknown>;

export interface FileListViewProps {
  items: BaseFileSystemItem[];
  handlers: FileListHandlers;
  viewConfig?: Partial<ScrollAwareClickConfig>;
  containerProps?: Record<string, unknown>;
  getItemProps?: CompositeItemPropsGetter;
}

export interface FileListItemProps {
  item: BaseFileSystemItem;
  handlers: FileListHandlers;
  viewConfig?: Partial<ScrollAwareClickConfig>;
  getItemProps?: CompositeItemPropsGetter;
}
