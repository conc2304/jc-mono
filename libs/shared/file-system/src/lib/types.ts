import { ComponentType, ReactNode } from 'react';
import { PaletteOptionName } from '@mui/material/styles';
import { Property } from 'csstype';

import { BaseImageData } from '@jc/ui-components';

import { TileContentProps } from './components';

import type { WindowPendingFocus } from './types/window-focus';

export type {
  WindowFocusPolicy,
  WindowPendingFocus,
  ReplaceWindowContentOptions,
} from './types/window-focus';

export type FolderItemComparator = (
  a: BaseFileSystemItem,
  b: BaseFileSystemItem
) => number;

/**
 * Optional folder-owned sort. FileManager stays independent of feature ranking.
 * Keep this on runtime folder definitions; do not serialize the comparator.
 */
export interface FolderSortCapability {
  compareRecommended: FolderItemComparator;
}

export interface BaseFileSystemItem {
  id: string;
  name: string;
  type: 'file' | 'folder' | 'link' | string;
  icon: ReactNode;
  size?: number;
  dateModified: Date;
  dateCreated: Date;
  extension?: string;
  mimeType?: string;
  path: string;
  parentId?: string | null;
  children?: BaseFileSystemItem[];
  metadata: FileSystemMetaData;
  folderSort?: FolderSortCapability;

  tileRenderer?: TileRenderer<any, any>;
  tileData?: any; // Custom data for the tile
}

export interface FileSystemMetaData {
  description?: string;
  tags: string[];
  favorite: boolean;
  thumbnail?: BaseImageData;
  customProperties?: Record<string, any>;
}

// Navigation context interface that any file can implement
export interface NavigationInfo {
  currentIndex: number;
  totalItems: number;
  hasNext: boolean;
  hasPrevious: boolean;
  items: { id: string; name: string }[];
}
export interface NavigationContext {
  onNext?: () => void;
  onPrevious?: () => void;
  onSelectItem?: (id: string) => void;
  navigationInfo?: NavigationInfo;
}

// Renderer configuration
export interface FileRenderer<TData = object, TProps = object> {
  component: ComponentType<TData & TProps & NavigationContext>;
  props?: TProps;
  navigationGroup?: string; // ID of the navigation group this file belongs to
  shouldNavigate?: boolean;
}

// Generic FileSystemItem
export interface FileSystemItem<TData = object, TProps = object>
  extends BaseFileSystemItem {
  // File-specific data (only for files, not folders)
  fileData?: TData;

  // Renderer configuration (only for files with data)
  renderer?: FileRenderer<TData, TProps>;
}

// Generic Desktop Tile Item
export interface TileConfig {
  size: 'small' | 'medium' | 'large'; // 1x1, 1x2, 2x2
  color: PaletteOptionName | Property.BackgroundColor;
  showLiveContent?: boolean;
  updateInterval?: number; // ms for content rotation
}

export interface TileRenderer<TData = object, TProps = object> {
  component: ComponentType<TileContentProps<TData> & TProps>;
  props?: TProps;
  config: TileConfig;
}
export interface DesktopTile<TData = object, TProps = object> {
  tileRenderer?: TileRenderer<TData, TProps>;
  tileData?: TData;
}

export interface DesktopItemMetaData {
  id: string;
  name: string;
  icon: ReactNode;
}

export interface ItemPosition {
  x: number;
  y: number;
}

export interface WindowMetaData {
  id: string;
  title: string;
  icon: ReactNode;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  windowContent: ReactNode;
  isActive: boolean;

  // Animation Props
  isOpening?: boolean;
  isClosing?: boolean;
  animationState?:
    | 'normal'
    | 'opening'
    | 'closing'
    | 'minimizing'
    | 'maximizing'
    | 'docking';

  /** One-shot focus request after content replacement; cleared after apply. */
  pendingFocus?: WindowPendingFocus | null;
}

export interface QuickAccessItem {
  id: string;
  name: string;
  icon: ReactNode;
  path: string;
  type: 'folder' | 'application';
  category?: string;
}
