import { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';

import { BaseFileSystemItem } from '../types';
import {
  FileSystemSearchProvider,
  SearchDocumentsAdapter,
  useFileSystemSearch,
} from './search-provider';

import type { FileSystemSearchDocument, FileSystemSearchHit } from './types';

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

const catalog: BaseFileSystemItem[] = [
  item({ id: 'resume-1', name: 'Resume', path: '/Resume' }),
  item({
    id: 'projects-1',
    name: 'Projects',
    type: 'folder',
    path: '/Projects',
    children: [
      item({
        id: 'lightform-1',
        name: 'Lightform-Controller.proj',
        path: '/Projects/Lightform-Controller.proj',
      }),
    ],
  }),
];

const adapter: SearchDocumentsAdapter = (items) => {
  const documents: FileSystemSearchDocument<BaseFileSystemItem>[] = [];
  const walk = (list: readonly BaseFileSystemItem[]) => {
    for (const entry of list) {
      documents.push({
        targetKey: `${entry.type}:${entry.path}`,
        runtimeId: entry.id,
        kind: entry.type,
        title: entry.name,
        filename: entry.name,
        extension: null,
        path: entry.path,
        parentPath: '/',
        fields: { title: [entry.name], filename: [entry.name] },
        sourceItem: entry,
      });
      if (entry.children) walk(entry.children);
    }
  };
  walk(items);
  return documents;
};

function wrapperFor(
  items: BaseFileSystemItem[],
  searchDocumentsAdapter?: SearchDocumentsAdapter
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <FileSystemSearchProvider
        fileSystemItems={items}
        searchDocumentsAdapter={searchDocumentsAdapter}
      >
        {children}
      </FileSystemSearchProvider>
    );
  };
}

describe('FileSystemSearchProvider', () => {
  it('returns no hits when no adapter is installed', () => {
    const { result } = renderHook(() => useFileSystemSearch(), {
      wrapper: wrapperFor(catalog),
    });
    expect(result.current.enabled).toBe(false);
    expect(result.current.query('Resume')).toEqual([]);
  });

  it('builds the index lazily and reuses it across consumers', () => {
    const countingAdapter = jest.fn(adapter);
    const { result } = renderHook(
      () => ({
        first: useFileSystemSearch(),
        second: useFileSystemSearch(),
      }),
      { wrapper: wrapperFor(catalog, countingAdapter) }
    );

    expect(countingAdapter).not.toHaveBeenCalled();
    const indexA = result.current.first.getIndex();
    const indexB = result.current.second.getIndex();
    expect(countingAdapter).toHaveBeenCalledTimes(1);
    expect(indexA).toBe(indexB);

    const globalHits = result.current.first.query('Lightform');
    const scopedHits = result.current.second.query('Lightform', {
      scope: { folderPath: '/Projects' },
    });
    expect(globalHits[0]?.filename).toBe('Lightform-Controller.proj');
    expect(scopedHits[0]?.filename).toBe('Lightform-Controller.proj');
    expect(countingAdapter).toHaveBeenCalledTimes(1);
  });

  it('lets two consumers query different scopes without interference', () => {
    const { result } = renderHook(
      () => ({
        first: useFileSystemSearch(),
        second: useFileSystemSearch(),
      }),
      { wrapper: wrapperFor(catalog, adapter) }
    );

    const globalHits = result.current.first.query('Resume');
    const scopedHits = result.current.second.query('Resume', {
      scope: { folderPath: '/Projects' },
    });

    expect(
      globalHits.map(
        (hit: FileSystemSearchHit<BaseFileSystemItem>) => hit.filename
      )
    ).toEqual(['Resume']);
    expect(scopedHits).toEqual([]);
    expect(result.current.first.getIndex()).toBe(
      result.current.second.getIndex()
    );
  });

  it('invalidates the cached index when the catalog snapshot changes', () => {
    const countingAdapter = jest.fn(adapter);
    let items = catalog;
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <FileSystemSearchProvider
          fileSystemItems={items}
          searchDocumentsAdapter={countingAdapter}
        >
          {children}
        </FileSystemSearchProvider>
      );
    }

    const { result, rerender } = renderHook(() => useFileSystemSearch(), {
      wrapper: Wrapper,
    });
    result.current.getIndex();
    expect(countingAdapter).toHaveBeenCalledTimes(1);

    items = catalog.map((entry) =>
      entry.name === 'Resume' ? { ...entry, id: 'resume-2' } : entry
    );
    rerender();
    const hits = result.current.query('Resume');
    expect(countingAdapter).toHaveBeenCalledTimes(2);
    expect(hits[0]?.runtimeId).toBe('resume-2');
  });
});
