import { ReactNode } from 'react';
import { ThemeProvider } from '@mui/material';
import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  FileManager,
  FileSystemSearchProvider,
  WindowProvider,
  useFileSystemSearch,
  type BaseFileSystemItem,
} from '@jc/file-system';
import { createThemeFromOptions } from '@jc/themes';
import { MediaProvider } from '@jc/ui-components';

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

  class ResizeObserverStub {
    observe() {
      return undefined;
    }
    unobserve() {
      return undefined;
    }
    disconnect() {
      return undefined;
    }
  }
  globalThis.ResizeObserver =
    ResizeObserverStub as typeof globalThis.ResizeObserver;

  Object.defineProperty(globalThis.HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return 960;
    },
  });
});

import { FileSystem } from './file-system';
import { buildPortfolioSearchDocuments } from './search-adapter';

const mediaProvider = {
  name: 'test',
  generateImageSources: () => ({ src: '', srcSet: '' }),
  generateVideoUrl: () => '',
  generatePlaceholder: () => '',
  isVideo: () => false,
  isImage: () => true,
};

const theme = createThemeFromOptions({});

function Harness({
  initialPath = '/',
  folderContents = FileSystem as BaseFileSystemItem[],
  adapter = buildPortfolioSearchDocuments,
}: {
  initialPath?: string;
  folderContents?: BaseFileSystemItem[];
  adapter?: typeof buildPortfolioSearchDocuments;
}) {
  return (
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <MediaProvider provider={mediaProvider}>
          <WindowProvider fileSystemItems={FileSystem}>
            <FileSystemSearchProvider
              fileSystemItems={FileSystem}
              searchDocumentsAdapter={adapter}
            >
              <FileManager
                windowId="window-home"
                initialPath={initialPath}
                folderContents={folderContents}
                fileSystemItems={FileSystem as BaseFileSystemItem[]}
                hasPreviewPanel={false}
                updateWindowName={() => undefined}
              />
            </FileSystemSearchProvider>
          </WindowProvider>
        </MediaProvider>
      </MemoryRouter>
    </ThemeProvider>
  );
}

function typeQuery(value: string) {
  const input = screen.getByRole('combobox', { name: /search files/i });
  fireEvent.change(input, { target: { value } });
  return input;
}

function renderedKeys() {
  return screen
    .getAllByRole('option')
    .map((option) => option.getAttribute('data-target-key'));
}

afterEach(() => {
  cleanup();
});

describe('FileManager search UI catalog', () => {
  it('keeps the index lazy until a nonblank query', () => {
    const counting = vi.fn(buildPortfolioSearchDocuments);
    render(<Harness adapter={counting} />);
    expect(counting).not.toHaveBeenCalled();
    fireEvent.focus(screen.getByRole('combobox', { name: /search files/i }));
    expect(counting).not.toHaveBeenCalled();
    typeQuery('Unity');
    expect(counting).toHaveBeenCalledTimes(1);
  });

  it('renders provider order and engine reasons for catalog queries', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <FileSystemSearchProvider
        fileSystemItems={FileSystem}
        searchDocumentsAdapter={buildPortfolioSearchDocuments}
      >
        {children}
      </FileSystemSearchProvider>
    );

    render(<Harness />);

    const queries = [
      'React',
      '.proj',
      '.pdf',
      'lightfrom',
      'React Three Fiber',
    ];
    for (const query of queries) {
      typeQuery(query);
      const { result } = renderHook(() => useFileSystemSearch(), { wrapper });
      const expected = result.current
        .query(query)
        .map((hit: { targetKey: string }) => hit.targetKey);
      expect(renderedKeys()).toEqual(expected);
    }

    typeQuery('React');
    const andian = screen.getByRole('option', { name: /Andian/i });
    expect(within(andian).getByText('Keyword · React')).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Sculpture/i })).toBeNull();

    typeQuery('.pdf');
    expect(renderedKeys()).toEqual(['file:/Resume']);

    typeQuery('Robot Heart tracklist');
    expect(screen.getByText(/no results/i)).toBeTruthy();
  });

  it('honors folder navigation and Home after a search result opens a folder', () => {
    render(
      <Harness
        initialPath="/misc"
        folderContents={
          (FileSystem.find((item) => item.path === '/misc')
            ?.children as BaseFileSystemItem[]) ?? []
        }
      />
    );

    typeQuery('Projects');
    const folder = screen
      .getAllByRole('option')
      .find(
        (option) =>
          option.getAttribute('data-target-key') === 'folder:/Projects'
      );
    expect(folder).toBeTruthy();
    if (!folder) {
      throw new Error('Expected Projects folder result');
    }
    fireEvent.click(folder);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getAllByText(/Andian/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByText('Misc')).toBeTruthy();
    expect(screen.getByText('Resume')).toBeTruthy();
  });
});
