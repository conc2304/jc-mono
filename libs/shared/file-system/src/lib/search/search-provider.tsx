import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';

import { FileSystemItem } from '../types';
import { createSearchIndex, querySearchIndex } from './search-index';

import type {
  FileSystemSearchDocument,
  FileSystemSearchHit,
  QuerySearchIndexOptions,
  SearchIndex,
} from './types';

export type SearchDocumentsAdapter<
  TItem extends FileSystemItem = FileSystemItem
> = (items: readonly TItem[]) => readonly FileSystemSearchDocument<TItem>[];

export interface FileSystemSearchApi<
  TItem extends FileSystemItem = FileSystemItem
> {
  enabled: boolean;
  query: (
    query: string,
    options?: QuerySearchIndexOptions
  ) => FileSystemSearchHit<TItem>[];
  getIndex: () => SearchIndex<TItem> | null;
}

const FileSystemSearchContext = createContext<FileSystemSearchApi | null>(null);

interface CachedIndex<TItem extends FileSystemItem> {
  items: readonly TItem[];
  adapter: SearchDocumentsAdapter<TItem>;
  index: SearchIndex<TItem>;
}

export function FileSystemSearchProvider<
  TItem extends FileSystemItem = FileSystemItem
>({
  children,
  fileSystemItems,
  searchDocumentsAdapter,
}: {
  children: ReactNode;
  fileSystemItems: readonly TItem[];
  searchDocumentsAdapter?: SearchDocumentsAdapter<TItem>;
}) {
  const cacheRef = useRef<CachedIndex<TItem> | null>(null);

  const getIndex = useCallback((): SearchIndex<TItem> | null => {
    if (!searchDocumentsAdapter) {
      cacheRef.current = null;
      return null;
    }

    const cached = cacheRef.current;
    if (
      cached &&
      cached.items === fileSystemItems &&
      cached.adapter === searchDocumentsAdapter
    ) {
      return cached.index;
    }

    const documents = searchDocumentsAdapter(fileSystemItems);
    const index = createSearchIndex(documents);
    cacheRef.current = {
      items: fileSystemItems,
      adapter: searchDocumentsAdapter,
      index,
    };
    return index;
  }, [fileSystemItems, searchDocumentsAdapter]);

  const value = useMemo<FileSystemSearchApi<TItem>>(
    () => ({
      enabled: Boolean(searchDocumentsAdapter),
      getIndex,
      query: (query, options) => {
        const index = getIndex();
        if (!index) {
          return [];
        }
        return querySearchIndex(index, query, options);
      },
    }),
    [getIndex, searchDocumentsAdapter]
  );

  return (
    <FileSystemSearchContext.Provider value={value as FileSystemSearchApi}>
      {children}
    </FileSystemSearchContext.Provider>
  );
}

export function useFileSystemSearch<
  TItem extends FileSystemItem = FileSystemItem
>(): FileSystemSearchApi<TItem> {
  const context = useContext(FileSystemSearchContext);
  if (!context) {
    return {
      enabled: false,
      getIndex: () => null,
      query: () => [],
    };
  }
  return context as FileSystemSearchApi<TItem>;
}
