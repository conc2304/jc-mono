import { BaseFileSystemItem } from '../../../types';

export function getFileSystemItemLinkUrl(
  item: BaseFileSystemItem
): string | undefined {
  const linkUrl = item.metadata?.customProperties?.linkUrl;
  return item.type === 'link' && typeof linkUrl === 'string'
    ? linkUrl
    : undefined;
}

export function activateFileSystemItem(
  item: BaseFileSystemItem,
  deps: {
    navigate: (url: string) => void;
    openWindow: (id: string) => void;
    navigateToPath?: (path: string) => void;
  }
): void {
  if (item.type === 'folder') {
    deps.navigateToPath?.(item.path);
    return;
  }

  const linkUrl = getFileSystemItemLinkUrl(item);
  if (linkUrl) {
    deps.navigate(linkUrl);
    return;
  }

  deps.openWindow(item.id);
}
