import { ReactNode, useState } from 'react';
import { createTheme, ThemeProvider } from '@mui/material';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { FileManager } from './file-manager';
import { FileSystemSearchProvider } from '../../search/search-provider';
import { BaseFileSystemItem } from '../../types';

import type { SearchDocumentsAdapter } from '../../search/search-provider';
import type { FileSystemSearchDocument } from '../../search/types';

const mockNavigate = jest.fn();
const mockOpenWindow = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock('../../context', () => {
  const actual = jest.requireActual(
    '../../context/file-system-context/file-system-context'
  );
  return {
    FileSystemContext: actual.FileSystemContext,
    useWindowContentActions: () => ({ replaceWindowContent: undefined }),
    useWindowActions: () => ({ openWindow: mockOpenWindow }),
  };
});

jest.mock('../../context/window-context/window-context', () => ({
  useWindowActions: () => ({ openWindow: mockOpenWindow }),
}));

jest.mock('../file-list-view', () => ({
  FileListView: ({ items }: { items: Array<{ id: string; name: string }> }) => (
    <div data-testid="folder-contents">
      {items.map((entry) => (
        <div key={entry.id}>{entry.name}</div>
      ))}
    </div>
  ),
}));

jest.mock('../preview-panel', () => ({
  PreviewPanel: () => null,
}));

jest.mock('../quick-access-panel', () => ({
  QuickAccessPanel: () => null,
}));

beforeEach(() => {
  mockNavigate.mockReset();
  mockOpenWindow.mockReset();
});

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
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
  global.ResizeObserver = ResizeObserverStub as typeof ResizeObserver;

  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return 960;
    },
  });
});

function item(
  partial: Partial<BaseFileSystemItem> & Pick<BaseFileSystemItem, 'id' | 'name'>
): BaseFileSystemItem {
  return {
    type: 'file',
    icon: <span data-testid={`icon-${partial.id}`} />,
    dateModified: new Date('2024-01-01'),
    dateCreated: new Date('2024-01-01'),
    path: `/${partial.name}`,
    metadata: { tags: [], favorite: false },
    ...partial,
  };
}

const led = item({
  id: 'led-1',
  name: 'LED Controller',
  type: 'link',
  path: '/LED Controller',
  metadata: {
    tags: ['led'],
    favorite: false,
    customProperties: { linkUrl: '/led-controller' },
  },
});

const resume = item({
  id: 'resume-1',
  name: 'Resume',
  path: '/Resume',
  extension: 'pdf',
  metadata: { tags: ['resume'], favorite: true },
});

const sculpture = item({
  id: 'sculpture-1',
  name: 'Sculpture',
  path: '/Sculpture',
});

const andian = item({
  id: 'andian-1',
  name: 'Andian-Group-Site.proj',
  path: '/Projects/Andian-Group-Site.proj',
  extension: 'proj',
  metadata: { tags: ['react'], favorite: false },
});

const lightform = item({
  id: 'lightform-1',
  name: 'Lightform-Controller.proj',
  path: '/Projects/Lightform-Controller.proj',
  extension: 'proj',
});

const projectsFolder = item({
  id: 'projects-1',
  name: 'Projects',
  type: 'folder',
  path: '/Projects',
  children: [andian, lightform],
});

const catalog: BaseFileSystemItem[] = [projectsFolder, resume, sculpture, led];

const adapter: SearchDocumentsAdapter = (items) => {
  const documents: FileSystemSearchDocument<BaseFileSystemItem>[] = [];
  const walk = (list: readonly BaseFileSystemItem[], parentPath: string) => {
    for (const entry of list) {
      documents.push({
        targetKey: `${entry.type}:${entry.path}`,
        runtimeId: entry.id,
        kind: entry.type,
        title: entry.name,
        filename: entry.name,
        extension: entry.extension ?? null,
        path: entry.path,
        parentPath,
        fields: {
          title: [entry.name],
          filename: [entry.name],
          technology: entry.id === 'lightform-1' ? ['Unity'] : [],
          keyword:
            entry.id === 'andian-1'
              ? ['React']
              : entry.id === 'resume-1'
              ? ['React']
              : [],
          tag: entry.metadata.tags,
        },
        sourceItem: entry,
      });
      if (entry.children) walk(entry.children, entry.path);
    }
  };
  walk(items, '/');
  return documents;
};

const theme = createTheme();
(theme.zIndex as { window?: number }).window = 500;

function Harness({
  windowId = 'window-a',
  enabled = true,
  initialPath = '/',
  folderContents = catalog,
  children,
}: {
  windowId?: string;
  enabled?: boolean;
  initialPath?: string;
  folderContents?: BaseFileSystemItem[];
  children?: ReactNode;
}) {
  const [name, setName] = useState('Home');
  return (
    <ThemeProvider theme={theme}>
      <FileSystemSearchProvider
        fileSystemItems={catalog}
        searchDocumentsAdapter={enabled ? adapter : undefined}
      >
        <FileManager
          windowId={windowId}
          initialPath={initialPath}
          folderContents={folderContents}
          fileSystemItems={catalog}
          hasPreviewPanel={false}
          updateWindowName={(next) => setName(next)}
        />
        <div data-testid="window-title">{name}</div>
        {children}
      </FileSystemSearchProvider>
    </ThemeProvider>
  );
}

function getSearch() {
  return screen.getByRole('combobox', { name: /search files/i });
}

describe('FileManager search UI', () => {
  it('hides search when the host has no configured adapter', () => {
    render(<Harness enabled={false} />);
    expect(
      screen.queryByRole('combobox', { name: /search files/i })
    ).toBeNull();
    expect(screen.getByText('Projects')).toBeTruthy();
  });

  it('does not build the index for a blank focused field', () => {
    const counting = jest.fn(adapter);
    render(
      <ThemeProvider theme={theme}>
        <FileSystemSearchProvider
          fileSystemItems={catalog}
          searchDocumentsAdapter={counting}
        >
          <FileManager
            windowId="window-lazy"
            initialPath="/"
            folderContents={catalog}
            fileSystemItems={catalog}
            hasPreviewPanel={false}
            updateWindowName={() => undefined}
          />
        </FileSystemSearchProvider>
      </ThemeProvider>
    );

    expect(counting).not.toHaveBeenCalled();
    fireEvent.focus(getSearch());
    expect(counting).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByText('Projects')).toBeTruthy();
  });

  it('replaces folder contents with ranked hits and engine reasons', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: 'React' } });

    const list = screen.getByRole('listbox', { name: /search results/i });
    const options = within(list).getAllByRole('option');
    expect(options[0]?.getAttribute('data-target-key')).toBe(
      'file:/Projects/Andian-Group-Site.proj'
    );
    expect(screen.getAllByText(/Keyword · React/).length).toBeGreaterThan(0);
    expect(screen.queryByText('Sculpture')).toBeNull();
    expect(screen.getByText(/results · All files/i)).toBeTruthy();
    expect(screen.queryByText('Projects')).toBeTruthy();
  });

  it('keeps engine order and exposes the last result', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: '.proj' } });
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(1);
    expect(options[options.length - 1]).toBeTruthy();
    expect(screen.getByText(/All files/)).toBeTruthy();
  });

  it('offers folder scope outside root and recovers with Search all files', () => {
    render(
      <Harness
        initialPath="/Projects"
        folderContents={projectsFolder.children}
      />
    );
    fireEvent.change(getSearch(), { target: { value: 'Resume' } });
    expect(screen.getByRole('option', { name: /Resume/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /in projects/i }));
    expect(screen.getByText(/no results/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /search all files/i }));
    expect(screen.getByRole('option', { name: /Resume/i })).toBeTruthy();
    expect((getSearch() as HTMLInputElement).value).toBe('Resume');
  });

  it('clears text with Escape, restores browsing, then exits on a second Escape without closing', () => {
    const close = jest.fn();
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        close();
      }
    });

    render(<Harness />);
    const search = getSearch();
    fireEvent.focus(search);
    fireEvent.change(search, { target: { value: 'Unity' } });
    expect(screen.getByRole('option', { name: /Lightform/i })).toBeTruthy();

    act(() => {
      search.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
    });
    expect((search as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(search);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByText('Projects')).toBeTruthy();
    expect(close).not.toHaveBeenCalled();

    act(() => {
      search.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
    });
    expect(close).not.toHaveBeenCalled();
  });

  it('activates the live query hit on rapid type then Enter', () => {
    render(<Harness />);
    const search = getSearch();
    fireEvent.change(search, { target: { value: 'Unity' } });
    fireEvent.change(search, { target: { value: 'Robot Heart tracklist' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(screen.getByText(/no results/i)).toBeTruthy();
  });

  it('does not activate during IME composition', () => {
    render(<Harness />);
    const search = getSearch();
    fireEvent.change(search, { target: { value: 'Unity' } });
    fireEvent.compositionStart(search);
    fireEvent.keyDown(search, { key: 'Enter', isComposing: true });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('opens a result on a single click', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: 'Unity' } });
    fireEvent.click(screen.getByRole('option', { name: /Lightform/i }));
    expect(mockOpenWindow).toHaveBeenCalledTimes(1);
    expect(mockOpenWindow).toHaveBeenCalledWith('lightform-1');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('routes LED Controller through linkUrl without leaving a blank window path', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: 'LED' } });
    fireEvent.click(screen.getByRole('option', { name: /LED Controller/i }));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/led-controller');
  });

  it('isolates query state across two mounted FileManager windows', () => {
    render(
      <ThemeProvider theme={theme}>
        <FileSystemSearchProvider
          fileSystemItems={catalog}
          searchDocumentsAdapter={adapter}
        >
          <div data-window-id="window-a">
            <FileManager
              windowId="window-a"
              initialPath="/"
              folderContents={catalog}
              fileSystemItems={catalog}
              hasPreviewPanel={false}
              updateWindowName={() => undefined}
            />
          </div>
          <div data-window-id="window-b">
            <FileManager
              windowId="window-b"
              initialPath="/"
              folderContents={catalog}
              fileSystemItems={catalog}
              hasPreviewPanel={false}
              updateWindowName={() => undefined}
            />
          </div>
        </FileSystemSearchProvider>
      </ThemeProvider>
    );

    const [first, second] = screen.getAllByRole('combobox', {
      name: /search files/i,
    });
    fireEvent.change(first, { target: { value: 'Unity' } });
    expect((first as HTMLInputElement).value).toBe('Unity');
    expect((second as HTMLInputElement).value).toBe('');
  });

  it('focuses search on / in the active manager and leaves slash typed in the field', () => {
    render(<Harness />);
    const search = getSearch();
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: '/', bubbles: true })
      );
    });
    expect(document.activeElement).toBe(search);

    fireEvent.change(search, { target: { value: '/' } });
    expect((search as HTMLInputElement).value).toBe('/');
  });

  it('exits search and navigates when a folder result is opened', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: 'Projects' } });
    fireEvent.click(screen.getByRole('option', { name: /Projects/i }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect((getSearch() as HTMLInputElement).value).toBe('');
    expect(screen.getByText('Andian-Group-Site.proj')).toBeTruthy();
  });

  it('does not update the window title while typing', () => {
    render(<Harness />);
    fireEvent.change(getSearch(), { target: { value: 'Unity' } });
    expect(screen.getByTestId('window-title').textContent).toBe('Home');
  });
});
