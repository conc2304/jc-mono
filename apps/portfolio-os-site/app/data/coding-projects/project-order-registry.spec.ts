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

import { FileSystemNavigationManager } from '@jc/file-system';

import {
  allPortfolioProjectFiles,
  PROJECT_NAVIGATION_GROUP,
} from './project-files';
import {
  PROJECT_ORDER_IDS,
  sortPortfolioProjectFiles,
  validateProjectOrderCatalog,
} from './project-order';
import { ProjectsFileSystemItem } from './projects-file-item';

const EXPECTED_EDITORIAL_IDS = [
  'lightform-web-controller',
  'andian-group-real-estate-site',
  'verdantia-urban-reforestation-city-builder',
  'simplisafe-project-jawa',
  'solar-thermal-system-simulator',
  'tunecraft-6d-object-tracking-audio-control',
  'climate-impact-data-visualization',
  'gravity-scavenger-physics-space-game',
  'vyzby-interactive-audio-visualizer',
  'terrainify-procedural-terrain-generator',
  '3d-atomic-visualizer',
  'dgmd-e45-3d-animation',
];

describe('portfolio project registry order', () => {
  it('reconciles curated IDs against the live catalog', () => {
    const catalogIds = allPortfolioProjectFiles.map(
      (item) => item.fileData?.id ?? ''
    );
    const result = validateProjectOrderCatalog(catalogIds);

    expect(result.duplicateCatalogIds).toEqual([]);
    expect(result.duplicateCuratedIds).toEqual([]);
    expect(result.staleCuratedIds).toEqual([]);
    expect(result.orderIdsMissingFromCatalog).toEqual([]);
    expect(catalogIds.slice().sort()).toEqual(
      [...EXPECTED_EDITORIAL_IDS].sort()
    );
    expect([...PROJECT_ORDER_IDS]).toEqual(EXPECTED_EDITORIAL_IDS);
  });

  it('sorts a shuffled copy of registered files without mutating registration order', () => {
    const registration = allPortfolioProjectFiles.map(
      (item) => item.fileData?.id
    );
    const shuffled = [...allPortfolioProjectFiles].reverse();
    Object.freeze(shuffled);

    expect(
      sortPortfolioProjectFiles(shuffled).map((item) => item.fileData?.id)
    ).toEqual(EXPECTED_EDITORIAL_IDS);
    expect(allPortfolioProjectFiles.map((item) => item.fileData?.id)).toEqual(
      registration
    );
  });

  it('exposes recommended sort and sorted live-tile data on the Projects folder', () => {
    expect(ProjectsFileSystemItem.folderSort?.compareRecommended).toBeTypeOf(
      'function'
    );
    expect(
      (ProjectsFileSystemItem.tileData as Array<{ id: string }>).map(
        (project) => project.id
      )
    ).toEqual(EXPECTED_EDITORIAL_IDS);
    expect(
      ProjectsFileSystemItem.children?.map((item) => item.fileData)
    ).toEqual(allPortfolioProjectFiles.map((item) => item.fileData));
  });

  it('navigates the canonical sequence including wrap-around', () => {
    const manager = new FileSystemNavigationManager([ProjectsFileSystemItem]);
    manager.registerNavigationGroup(PROJECT_NAVIGATION_GROUP);

    const groupItems = manager.getNavigationGroupItems(
      PROJECT_NAVIGATION_GROUP.id
    );
    expect(groupItems.map((item) => item.fileData?.id)).toEqual(
      EXPECTED_EDITORIAL_IDS
    );

    const first = groupItems[0];
    const last = groupItems[groupItems.length - 1];
    const replaced: string[] = [];

    const firstNav = manager.getNavigationContext(
      first.id,
      'window-a',
      (_windowId, _content, title) => {
        replaced.push(String(title));
      }
    );
    firstNav.onPrevious?.();
    expect(replaced.at(-1)).toBe(last.name);

    const lastNav = manager.getNavigationContext(
      last.id,
      'window-a',
      (_windowId, _content, title) => {
        replaced.push(String(title));
      }
    );
    lastNav.onNext?.();
    expect(replaced.at(-1)).toBe(first.name);

    const andian = groupItems.find(
      (item) => item.fileData?.id === 'andian-group-real-estate-site'
    );
    const verdantia = groupItems.find(
      (item) =>
        item.fileData?.id === 'verdantia-urban-reforestation-city-builder'
    );
    expect(andian).toBeDefined();
    expect(verdantia).toBeDefined();
    if (!andian || !verdantia) {
      throw new Error('Expected Andian and Verdantia in the navigation group');
    }

    const andianNav = manager.getNavigationContext(
      andian.id,
      'window-a',
      (_windowId, _content, title) => {
        replaced.push(String(title));
      }
    );
    andianNav.onNext?.();
    expect(replaced.at(-1)).toBe(verdantia.name);
  });

  it('does not mutate the filesystem tree while sorting navigation items', () => {
    const tree = [ProjectsFileSystemItem];
    const childOrder = ProjectsFileSystemItem.children?.map((item) => item.id);
    const manager = new FileSystemNavigationManager(tree);
    manager.registerNavigationGroup(PROJECT_NAVIGATION_GROUP);
    manager.getNavigationGroupItems(PROJECT_NAVIGATION_GROUP.id);
    expect(ProjectsFileSystemItem.children?.map((item) => item.id)).toEqual(
      childOrder
    );
  });
});
