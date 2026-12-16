import {
  clearFolderSortState,
  clearFolderSortStateForWindow,
  resolveFolderSortState,
  sortFolderItems,
  writeFolderSortState,
} from './sort-folder-items';
import { BaseFileSystemItem } from '../../types';

function item(
  partial: Partial<BaseFileSystemItem> & Pick<BaseFileSystemItem, 'id' | 'name'>
): BaseFileSystemItem {
  return {
    type: 'file',
    icon: null,
    dateModified: new Date('2024-01-01'),
    dateCreated: new Date('2024-01-01'),
    path: `/${partial.name}`,
    metadata: { tags: [], favorite: false },
    ...partial,
  };
}

describe('sortFolderItems', () => {
  const recommendedCompare = (a: BaseFileSystemItem, b: BaseFileSystemItem) =>
    a.id.localeCompare(b.id);

  beforeEach(() => {
    clearFolderSortState();
  });

  it('applies recommended rank and ignores favorites and reverse order', () => {
    const items = [
      item({
        id: 'c',
        name: 'Charlie',
        metadata: { tags: [], favorite: true },
        dateModified: new Date('2026-01-01'),
      }),
      item({
        id: 'a',
        name: 'Alpha',
        metadata: { tags: [], favorite: false },
        dateModified: new Date('2020-01-01'),
      }),
      item({
        id: 'b',
        name: 'Bravo',
        metadata: { tags: [], favorite: true },
      }),
    ];

    expect(
      sortFolderItems(items, {
        sortBy: 'recommended',
        sortOrder: 'desc',
        recommendedCompare,
      }).map((entry) => entry.id)
    ).toEqual(['a', 'b', 'c']);
  });

  it('keeps favorites-first explicit sorts for folders without recommended capability', () => {
    const items = [
      item({ id: 'b', name: 'Bravo', metadata: { tags: [], favorite: false } }),
      item({ id: 'a', name: 'Alpha', metadata: { tags: [], favorite: true } }),
      item({
        id: 'c',
        name: 'Charlie',
        metadata: { tags: [], favorite: false },
      }),
    ];

    expect(
      sortFolderItems(items, { sortBy: 'name', sortOrder: 'asc' }).map(
        (entry) => entry.name
      )
    ).toEqual(['Alpha', 'Bravo', 'Charlie']);

    expect(
      sortFolderItems(items, { sortBy: 'name', sortOrder: 'desc' }).map(
        (entry) => entry.name
      )
    ).toEqual(['Alpha', 'Charlie', 'Bravo']);
  });

  it('restores recommended after an explicit descending sort', () => {
    const items = [
      item({ id: 'b', name: 'Bravo' }),
      item({ id: 'a', name: 'Alpha' }),
    ];

    const named = sortFolderItems(items, {
      sortBy: 'name',
      sortOrder: 'desc',
      recommendedCompare,
    });
    expect(named.map((entry) => entry.id)).toEqual(['b', 'a']);

    expect(
      sortFolderItems(items, {
        sortBy: 'recommended',
        sortOrder: 'asc',
        recommendedCompare,
      }).map((entry) => entry.id)
    ).toEqual(['a', 'b']);
  });

  it('does not mutate the input array', () => {
    const items = Object.freeze([
      item({ id: 'b', name: 'Bravo' }),
      item({ id: 'a', name: 'Alpha' }),
    ]);
    const snapshot = items.map((entry) => entry.id);
    sortFolderItems(items, {
      sortBy: 'recommended',
      sortOrder: 'asc',
      recommendedCompare,
    });
    expect(items.map((entry) => entry.id)).toEqual(snapshot);
  });

  it('defaults folders with recommended capability to Recommended and others to Name', () => {
    expect(
      resolveFolderSortState({
        windowId: 'w1',
        path: '/Projects',
        hasRecommendedSort: true,
      }).sortBy
    ).toBe('recommended');

    expect(
      resolveFolderSortState({
        windowId: 'w1',
        path: '/misc',
        hasRecommendedSort: false,
      }).sortBy
    ).toBe('name');
  });

  it('scopes restored sort choices by window and path', () => {
    writeFolderSortState('w1', '/Projects', {
      sortBy: 'date',
      sortOrder: 'desc',
    });
    writeFolderSortState('w2', '/Projects', {
      sortBy: 'name',
      sortOrder: 'asc',
    });

    expect(
      resolveFolderSortState({
        windowId: 'w1',
        path: '/Projects',
        hasRecommendedSort: true,
      })
    ).toEqual({ sortBy: 'date', sortOrder: 'desc' });

    expect(
      resolveFolderSortState({
        windowId: 'w2',
        path: '/Projects',
        hasRecommendedSort: true,
      })
    ).toEqual({ sortBy: 'name', sortOrder: 'asc' });

    expect(
      resolveFolderSortState({
        windowId: 'w1',
        path: '/misc',
        hasRecommendedSort: false,
      }).sortBy
    ).toBe('name');
  });

  it('drops a closed window sort choice so the next mount can default again', () => {
    writeFolderSortState('w1', '/Projects', {
      sortBy: 'name',
      sortOrder: 'desc',
    });

    clearFolderSortStateForWindow('w1');

    expect(
      resolveFolderSortState({
        windowId: 'w1',
        path: '/Projects',
        hasRecommendedSort: true,
      })
    ).toEqual({ sortBy: 'recommended', sortOrder: 'asc' });
  });
});
