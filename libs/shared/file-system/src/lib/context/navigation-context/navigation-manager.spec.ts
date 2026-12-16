import {
  createNavigationGroup,
  FileSystemNavigationManager,
} from './navigation-manager';
import { FileSystemItem } from '../../types';

function project(
  id: string,
  name: string,
  extras?: Partial<FileSystemItem>
): FileSystemItem<{ id: string }> {
  return {
    id,
    name,
    type: 'file',
    icon: null,
    dateModified: extras?.dateModified ?? new Date('2024-01-01'),
    dateCreated: new Date('2024-01-01'),
    path: `/Projects/${name}`,
    metadata: extras?.metadata ?? { tags: [], favorite: false },
    fileData: { id },
    renderer: {
      component: () => null,
      navigationGroup: 'projects',
      shouldNavigate: true,
    },
    ...extras,
  };
}

describe('FileSystemNavigationManager sorting', () => {
  it('sorts a copy and leaves the source tree unchanged', () => {
    const items = [project('b', 'Bravo.proj'), project('a', 'Alpha.proj')];
    const folder: FileSystemItem = {
      id: 'folder',
      name: 'Projects',
      type: 'folder',
      icon: null,
      dateModified: new Date('2024-01-01'),
      dateCreated: new Date('2024-01-01'),
      path: '/Projects',
      metadata: { tags: [], favorite: false },
      children: items,
    };
    const snapshot = items.map((entry) => entry.id);

    const manager = new FileSystemNavigationManager([folder]);
    manager.registerNavigationGroup(
      createNavigationGroup(
        'projects',
        'Projects',
        (entry) => entry.name.endsWith('.proj'),
        { sortBy: (a, b) => a.id.localeCompare(b.id) }
      )
    );

    expect(
      manager.getNavigationGroupItems('projects').map((entry) => entry.id)
    ).toEqual(['a', 'b']);
    expect(items.map((entry) => entry.id)).toEqual(snapshot);
    expect(folder.children?.map((entry) => entry.id)).toEqual(snapshot);
  });

  it('filters ineligible items and wraps previous/next', () => {
    const folder: FileSystemItem = {
      id: 'folder',
      name: 'Projects',
      type: 'folder',
      icon: null,
      dateModified: new Date('2024-01-01'),
      dateCreated: new Date('2024-01-01'),
      path: '/Projects',
      metadata: { tags: [], favorite: false },
      children: [
        project('keep-2', 'Two.proj'),
        project('skip', 'Notes.txt'),
        project('keep-1', 'One.proj'),
      ],
    };

    const manager = new FileSystemNavigationManager([folder]);
    manager.registerNavigationGroup(
      createNavigationGroup(
        'projects',
        'Projects',
        (entry) => entry.name.endsWith('.proj'),
        { sortBy: (a, b) => a.id.localeCompare(b.id) }
      )
    );

    const groupItems = manager.getNavigationGroupItems('projects');
    expect(groupItems.map((entry) => entry.id)).toEqual(['keep-1', 'keep-2']);

    const titles: string[] = [];
    const firstNav = manager.getNavigationContext(
      'keep-1',
      'win',
      (_id, _content, title) => {
        titles.push(String(title));
      }
    );
    firstNav.onPrevious?.();
    expect(titles.at(-1)).toBe('Two.proj');
  });
});
