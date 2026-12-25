import { BaseFileSystemItem, FileSystemItem } from '@jc/file-system';

/**
 * Newest `dateModified` among `children`, or `undefined` when none qualify.
 * Future dates (e.g. easter-egg timestamps) are ignored.
 */
export function latestChildModified(
  children: BaseFileSystemItem[],
  now = new Date()
): Date | undefined {
  let latest: Date | undefined;
  for (const { dateModified } of children) {
    const time = dateModified?.getTime();
    if (time === undefined || Number.isNaN(time) || time > now.getTime()) {
      continue;
    }
    if (!latest || time > latest.getTime()) latest = dateModified;
  }
  return latest;
}

export function setFileSystemHierarchy<T = any, P = any>(
  items: FileSystemItem<T, P>[],
  parentPath = '',
  parentId: string | null = null
): FileSystemItem<T, P>[] {
  return items.map((item) => {
    // Calculate the new path for this item
    const newPath = parentPath ? `${parentPath}/${item.name}` : `/${item.name}`;

    // Create the updated item with new path and parentId
    const updatedItem: FileSystemItem<T, P> = {
      ...item,
      path: newPath,
      parentId: parentId,
    };

    // If this item has children, recursively update them
    if (item.children && item.children.length > 0) {
      updatedItem.children = setFileSystemHierarchy(
        item.children,
        newPath,
        item.id
      );
      // Folders report their newest child; children are already rolled up.
      updatedItem.dateModified =
        latestChildModified(updatedItem.children) ?? item.dateModified;
    }

    return updatedItem;
  });
}
