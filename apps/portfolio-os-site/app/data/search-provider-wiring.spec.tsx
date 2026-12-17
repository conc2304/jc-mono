import { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    } as unknown);

  Object.defineProperty(globalThis, 'matchMedia', {
    writable: true,
    configurable: true,
    value: matchMedia,
  });
});

import {
  FileSystemSearchProvider,
  useFileSystemSearch,
  type BaseFileSystemItem,
} from '@jc/file-system';

import { FileSystem } from './file-system';
import { buildPortfolioSearchDocuments } from './search-adapter';

function wrapperFor(
  items: BaseFileSystemItem[],
  adapter?: typeof buildPortfolioSearchDocuments
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <FileSystemSearchProvider
        fileSystemItems={items}
        searchDocumentsAdapter={adapter}
      >
        {children}
      </FileSystemSearchProvider>
    );
  };
}

describe('FileManager-ready search wiring', () => {
  it('stays inert when no adapter is installed', () => {
    const { result } = renderHook(() => useFileSystemSearch(), {
      wrapper: wrapperFor(FileSystem),
    });
    expect(result.current.enabled).toBe(false);
    expect(result.current.query('Lightform')).toEqual([]);
  });

  it('lets consumers query the real catalog through one lazy index', () => {
    const countingAdapter = vi.fn(buildPortfolioSearchDocuments);
    const { result } = renderHook(
      () => ({
        first: useFileSystemSearch(),
        second: useFileSystemSearch(),
      }),
      { wrapper: wrapperFor(FileSystem, countingAdapter) }
    );

    expect(countingAdapter).not.toHaveBeenCalled();
    const lightform = result.current.first.query('Lightform-Controller.proj');
    const scopedResume = result.current.second.query('Resume', {
      scope: { folderPath: '/Projects' },
    });

    expect(countingAdapter).toHaveBeenCalledTimes(1);
    expect(result.current.first.getIndex()).toBe(
      result.current.second.getIndex()
    );
    expect(lightform[0]?.targetKey).toBe('project:lightform-web-controller');
    expect(scopedResume).toEqual([]);
  });
});
