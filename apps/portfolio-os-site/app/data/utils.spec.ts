import { describe, expect, it } from 'vitest';

import type { FileSystemItem } from '@jc/file-system';

import { latestChildModified, setFileSystemHierarchy } from './utils';

const item = (
  id: string,
  dateModified: Date,
  children?: FileSystemItem[]
): FileSystemItem => ({
  id,
  name: id,
  type: children ? 'folder' : 'file',
  icon: null,
  dateModified,
  dateCreated: new Date('2020-01-01'),
  path: '',
  metadata: { tags: [], favorite: false },
  children,
});

describe('latestChildModified', () => {
  const now = new Date('2026-12-25');

  it('returns the newest past date', () => {
    expect(
      latestChildModified(
        [item('a', new Date('2024-01-01')), item('b', new Date('2025-06-01'))],
        now
      )
    ).toEqual(new Date('2025-06-01'));
  });

  it('ignores future and invalid dates', () => {
    expect(
      latestChildModified(
        [
          item('a', new Date('2024-01-01')),
          item('b', new Date(4004, 3, 4)),
          item('c', new Date('nope')),
        ],
        now
      )
    ).toEqual(new Date('2024-01-01'));
    expect(latestChildModified([item('d', new Date(4004, 3, 4))], now)).toBe(
      undefined
    );
  });
});

describe('setFileSystemHierarchy', () => {
  it('rolls the newest descendant date up through nested folders', () => {
    const [root] = setFileSystemHierarchy([
      item('root', new Date('2020-01-01'), [
        item('old', new Date('2021-01-01')),
        item('sub', new Date('2020-01-01'), [
          item('new', new Date('2025-03-03')),
        ]),
      ]),
    ]);
    expect(root.dateModified).toEqual(new Date('2025-03-03'));
    expect(root.children?.[1].dateModified).toEqual(new Date('2025-03-03'));
  });

  it('keeps the folder date when no child qualifies', () => {
    const [empty, future] = setFileSystemHierarchy([
      item('empty', new Date('2022-02-02'), []),
      item('future', new Date('2022-02-02'), [item('x', new Date(4004, 3, 4))]),
    ]);
    expect(empty.dateModified).toEqual(new Date('2022-02-02'));
    expect(future.dateModified).toEqual(new Date('2022-02-02'));
  });
});
