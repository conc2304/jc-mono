import { ReactNode, useMemo } from 'react';

import { DesktopOS } from '@jc/desktop-OS';
import { ContactInfoWidget } from '@jc/portfolio';

import { PROJECT_NAVIGATION_GROUP } from '../data/coding-projects/project-files';
import { FileSystem } from '../data/file-system';
import { withLabUnlocked } from '../data/misc/void-lab-file-item';
import { buildPortfolioSearchDocuments } from '../data/search-adapter';
import { useLabUnlocked } from './void/use-lab-unlocked';

type DesktopSystemProps = {
  onOpenWindow?: (fsId: string) => void;
  onReplaceWindowContent?: (
    windowId: string,
    metadata?: Record<string, unknown>
  ) => void;
  sideEffects?: ReactNode;
};

const DesktopSystem = ({
  onOpenWindow,
  onReplaceWindowContent,
  sideEffects,
}: DesktopSystemProps) => {
  const labUnlocked = useLabUnlocked();
  const fileSystem = useMemo(
    () => (labUnlocked ? withLabUnlocked(FileSystem) : FileSystem),
    [labUnlocked]
  );

  return (
    <DesktopOS
      fileSystem={fileSystem}
      navigationGroups={[PROJECT_NAVIGATION_GROUP]}
      footer={<ContactInfoWidget />}
      onOpenWindow={onOpenWindow}
      onReplaceWindowContent={onReplaceWindowContent}
      sideEffects={sideEffects}
      searchDocumentsAdapter={buildPortfolioSearchDocuments}
    />
  );
};
export default DesktopSystem;
