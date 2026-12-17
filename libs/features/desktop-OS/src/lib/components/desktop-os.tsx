import { ReactNode } from 'react';

import {
  BaseFileSystemItem,
  FileSystemSearchProvider,
  NavigationGroup,
  SearchDocumentsAdapter,
  WindowProvider,
} from '@jc/file-system';

import { DesktopContent } from './desktop-content';

type DesktopOSProps = {
  fileSystem?: BaseFileSystemItem[];
  navigationGroups?: NavigationGroup[];
  footer?: ReactNode;
  onOpenWindow?: (fsId: string) => void;
  onReplaceWindowContent?: (
    windowId: string,
    metadata?: Record<string, unknown>
  ) => void;
  /** Rendered inside WindowProvider — use to mount context-dependent hooks. */
  sideEffects?: ReactNode;
  searchDocumentsAdapter?: SearchDocumentsAdapter;
};

export const DesktopOS = ({
  fileSystem = [],
  navigationGroups = [],
  footer,
  onOpenWindow,
  onReplaceWindowContent,
  sideEffects,
  searchDocumentsAdapter,
}: DesktopOSProps) => {
  return (
    <WindowProvider
      fileSystemItems={fileSystem}
      navigationGroups={navigationGroups}
      windowAnimationType="fade"
      onOpenWindow={onOpenWindow}
      onReplaceWindowContent={onReplaceWindowContent}
    >
      <FileSystemSearchProvider
        fileSystemItems={fileSystem}
        searchDocumentsAdapter={searchDocumentsAdapter}
      >
        {sideEffects}
        <DesktopContent footer={footer} />
      </FileSystemSearchProvider>
    </WindowProvider>
  );
};
