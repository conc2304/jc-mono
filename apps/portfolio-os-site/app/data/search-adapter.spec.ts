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
  createSearchIndex,
  querySearchIndex,
  type BaseFileSystemItem,
  type FileSystemSearchHit,
} from '@jc/file-system';

type CatalogHit = FileSystemSearchHit<BaseFileSystemItem>;

import { PROJECT_ORDER_IDS } from './coding-projects/project-order';
import { FileSystem } from './file-system';
import {
  buildPortfolioSearchDocuments,
  isHiddenOrRestricted,
} from './search-adapter';
import { PROJECT_SEARCH_TERMS } from './search-editorial-terms';

function countNodes(items: readonly BaseFileSystemItem[]): number {
  return items.reduce(
    (sum, item) => sum + 1 + countNodes(item.children ?? []),
    0
  );
}

function flatten(items: readonly BaseFileSystemItem[]): BaseFileSystemItem[] {
  const out: BaseFileSystemItem[] = [];
  const walk = (list: readonly BaseFileSystemItem[]) => {
    for (const item of list) {
      out.push(item);
      if (item.children?.length) walk(item.children);
    }
  };
  walk(items);
  return out;
}

function rankedKeys(query: string, options?: { folderPath: string }) {
  const index = createSearchIndex(buildPortfolioSearchDocuments(FileSystem));
  return querySearchIndex(
    index,
    query,
    options ? { scope: { folderPath: options.folderPath } } : undefined
  );
}

describe('portfolio search adapter', () => {
  const documents = buildPortfolioSearchDocuments(FileSystem);
  const allItems = flatten(FileSystem);

  it('indexes every eligible public item from the live catalog without a hardcoded runtime count', () => {
    const excludedSystemLinks = allItems.filter(
      (item) =>
        item.type === 'link' &&
        (item.metadata.tags ?? []).includes('system') &&
        ['/', '/nope'].includes(String(item.metadata.customProperties?.linkUrl))
    );
    const hidden = allItems.filter((item) => isHiddenOrRestricted(item));
    const searchTargets = allItems
      .filter((item) => !isHiddenOrRestricted(item))
      .flatMap((item) => item.metadata.customProperties?.searchTargets ?? []);
    expect(countNodes(FileSystem)).toBe(allItems.length);
    expect(documents.length).toBe(
      allItems.length -
        excludedSystemLinks.length -
        hidden.length +
        searchTargets.length
    );
    expect(documents.filter((doc) => doc.kind === 'project')).toHaveLength(
      PROJECT_ORDER_IDS.length
    );
    expect(
      documents.some((doc) => doc.targetKey === 'link:/LED Controller')
    ).toBe(true);
    expect(documents.some((doc) => doc.path === '/Reboot')).toBe(false);
    expect(documents.some((doc) => doc.path === '/404')).toBe(false);
  });

  it('uses stable project keys and path keys instead of runtime UUIDs', () => {
    const lightform = documents.find(
      (doc) => doc.targetKey === 'project:lightform-web-controller'
    );
    expect(lightform?.runtimeId).toBe(
      allItems.find((item) => item.name === 'Lightform-Controller.proj')?.id
    );
    expect(lightform?.filename).toBe('Lightform-Controller.proj');
    expect(lightform?.extension).toBe('proj');
    expect(
      documents.find((doc) => doc.targetKey === 'file:/Resume')?.extension
    ).toBe('pdf');
  });

  it('does not leak résumé phone numbers, emails, case-study prose, or asset paths', () => {
    const serialized = JSON.stringify(
      documents.map(({ sourceItem: _sourceItem, ...rest }) => rest)
    );
    expect(serialized).not.toMatch(/314-910-3729/);
    expect(serialized).not.toMatch(/jose\.conchello@gmail\.com/);
    expect(serialized).not.toMatch(/caseStudyOverview/);
    expect(serialized).not.toMatch(/projects\/andian-group\//);
    expect(serialized).not.toMatch(/relativePath/);
  });

  it('opens exact filenames, alternate titles, and typos to the same project', () => {
    expect(rankedKeys('Lightform-Controller.proj')[0]?.targetKey).toBe(
      'project:lightform-web-controller'
    );
    expect(rankedKeys('OAK')[0]?.targetKey).toBe(
      'project:lightform-web-controller'
    );
    expect(rankedKeys('lightfrom')[0]?.targetKey).toBe(
      'project:lightform-web-controller'
    );
    expect(rankedKeys('simplisfe')[0]?.targetKey).toBe(
      'project:simplisafe-project-jawa'
    );
  });

  it('maps résumé accents to the same résumé target', () => {
    expect(rankedKeys('résumé')[0]?.targetKey).toBe('file:/Resume');
    expect(rankedKeys('resume')[0]?.targetKey).toBe('file:/Resume');
  });

  it('returns every project in canonical order for .proj and only real PDFs for .pdf', () => {
    const projHits = rankedKeys('.proj');
    expect(projHits.map((hit: CatalogHit) => hit.targetKey)).toEqual(
      PROJECT_ORDER_IDS.map((id) => `project:${id}`)
    );
    expect(rankedKeys('.pdf').map((hit: CatalogHit) => hit.targetKey)).toEqual([
      'file:/Resume',
    ]);
  });

  it('makes Andian discoverable for React while keeping skills-only résumé below direct project matches', () => {
    const hits = rankedKeys('React');
    const andian = hits.find(
      (hit: CatalogHit) =>
        hit.targetKey === 'project:andian-group-real-estate-site'
    );
    expect(andian).toBeDefined();
    expect(andian?.match.field).toBe('keyword');
    expect(andian?.match.reason).toBe('Keyword · React');

    const directProjectIndexes = hits
      .map((hit: CatalogHit, index: number) =>
        hit.match.field === 'technology' && hit.kind === 'project' ? index : -1
      )
      .filter((index) => index >= 0);
    const resumeIndex = hits.findIndex(
      (hit: CatalogHit) => hit.targetKey === 'file:/Resume'
    );
    expect(directProjectIndexes.length).toBeGreaterThan(0);
    expect(resumeIndex).toBeGreaterThan(Math.max(...directProjectIndexes));
    expect(
      hits.some((hit: CatalogHit) => hit.targetKey === 'file:/Sculpture')
    ).toBe(false);
  });

  it('does not return partial résumé or VJ hits for multi-term queries', () => {
    const r3f = rankedKeys('React Three Fiber');
    expect(
      r3f.some((hit: CatalogHit) => hit.targetKey === 'file:/Resume')
    ).toBe(false);
    expect(r3f.map((hit: CatalogHit) => hit.targetKey)).toEqual(
      expect.arrayContaining([
        'project:3d-atomic-visualizer',
        'project:solar-thermal-system-simulator',
      ])
    );
    expect(
      rankedKeys('Robot Heart tracklist').some(
        (hit: CatalogHit) => hit.targetKey === 'file:/VJ Sets'
      )
    ).toBe(false);
  });

  it('reaches iOS Art from already-loaded gallery medium metadata', () => {
    const hits = rankedKeys('glitch');
    expect(hits[0]?.targetKey).toBe('file:/iOS Art');
    expect(hits[0]?.match.field).toBe('category');
    expect(hits[0]?.match.value).toMatch(/Glitch/);
    const ios = documents.find((doc) => doc.targetKey === 'file:/iOS Art');
    expect(ios?.fields.category ?? []).toEqual(
      expect.arrayContaining(['Glitch', 'Photography Edit', 'Mobile Art'])
    );
    expect(JSON.stringify(ios?.fields ?? {})).not.toMatch(/iOS_Made_/);
  });

  it('reports technology match reasons for shared skill queries', () => {
    const unity = rankedKeys('Unity');
    expect(unity[0]?.match.reason).toMatch(/^Technology · Unity$/);
    expect(
      unity
        .filter((hit: CatalogHit) => hit.kind === 'project')
        .slice(0, 2)
        .map((hit: CatalogHit) => hit.targetKey)
    ).toEqual(
      expect.arrayContaining([
        'project:verdantia-urban-reforestation-city-builder',
        'project:gravity-scavenger-physics-space-game',
      ])
    );
    expect(rankedKeys('Maya')[0]?.match.field).toBe('technology');
    expect(rankedKeys('C#')[0]?.match.reason).toMatch(/C#/);
    expect(rankedKeys('p5.js')[0]?.match.reason).toMatch(/p5\.js/i);
    expect(rankedKeys('Three.js')[0]?.match.reason).toMatch(/Three\.js/i);
    expect(rankedKeys('3D')[0]?.targetKey).toMatch(
      /3d|atomic|animation|boids/i
    );
  });

  it('supports discovery terms without changing visible technology chips', () => {
    const checks: Array<[string, string]> = [
      ['React', 'project:andian-group-real-estate-site'],
      ['real estate', 'project:andian-group-real-estate-site'],
      ['CMS', 'project:andian-group-real-estate-site'],
      ['enterprise software', 'project:simplisafe-project-jawa'],
      ['warehouse', 'project:simplisafe-project-jawa'],
      ['projection mapping', 'project:lightform-web-controller'],
      ['hardware', 'project:lightform-web-controller'],
      ['computer vision', 'project:tunecraft-6d-object-tracking-audio-control'],
      [
        'creative technology',
        'project:tunecraft-6d-object-tracking-audio-control',
      ],
      ['climate technology', 'project:solar-thermal-system-simulator'],
      ['urban heat', 'project:verdantia-urban-reforestation-city-builder'],
      ['city planning', 'project:verdantia-urban-reforestation-city-builder'],
      ['generative art', 'project:terrainify-procedural-terrain-generator'],
      ['data visualization', 'project:climate-impact-data-visualization'],
    ];

    for (const [query, target] of checks) {
      expect(
        rankedKeys(query).some((hit: CatalogHit) => hit.targetKey === target)
      ).toBe(true);
    }

    expect(
      PROJECT_SEARCH_TERMS['andian-group-real-estate-site']?.keywords
    ).toEqual(expect.arrayContaining(['React']));
  });

  it('scopes recursively, hides restricted branches, and keeps alias labels', () => {
    const projectsOnly = rankedKeys('Resume', { folderPath: '/Projects' });
    expect(projectsOnly).toEqual([]);
    expect(
      rankedKeys('Lightform', { folderPath: '/Projects' })[0]?.targetKey
    ).toBe('project:lightform-web-controller');

    const hiddenRoot: BaseFileSystemItem = {
      id: 'hidden-root',
      name: 'Secret',
      type: 'folder',
      icon: null,
      dateModified: new Date('2024-01-01'),
      dateCreated: new Date('2024-01-01'),
      path: '/Secret',
      metadata: {
        tags: [],
        favorite: false,
        customProperties: { hidden: true },
      },
      children: [
        {
          id: 'secret-child',
          name: 'SecretFile',
          type: 'file',
          icon: null,
          dateModified: new Date('2024-01-01'),
          dateCreated: new Date('2024-01-01'),
          path: '/Secret/SecretFile',
          metadata: { tags: ['classified'], favorite: false },
        },
      ],
    };
    const alias: BaseFileSystemItem = {
      id: 'alias-id',
      name: 'OAK Shortcut',
      type: 'file',
      icon: null,
      dateModified: new Date('2024-01-01'),
      dateCreated: new Date('2024-01-01'),
      path: '/OAK Shortcut',
      metadata: {
        tags: [],
        favorite: false,
        customProperties: {
          isAlias: true,
          aliasTargetKey: 'project:lightform-web-controller',
          aliasLabel: 'OAK Shortcut',
        },
      },
    };
    const privateAlias: BaseFileSystemItem = {
      ...alias,
      id: 'private-alias',
      name: 'Hidden Alias',
      path: '/Hidden Alias',
      metadata: {
        tags: [],
        favorite: false,
        customProperties: {
          isAlias: true,
          aliasTargetKey: 'file:/Secret/SecretFile',
        },
      },
    };

    const synthetic = buildPortfolioSearchDocuments([
      ...FileSystem,
      hiddenRoot,
      alias,
      privateAlias,
    ]);
    expect(synthetic.some((doc) => doc.path.startsWith('/Secret'))).toBe(false);
    const lightform = synthetic.find(
      (doc) => doc.targetKey === 'project:lightform-web-controller'
    );
    expect(lightform?.fields.slug ?? []).toEqual(
      expect.arrayContaining(['OAK Shortcut'])
    );
    expect(synthetic.some((doc) => doc.filename === 'Hidden Alias')).toBe(
      false
    );

    const syntheticIndex = createSearchIndex(synthetic);
    expect(
      querySearchIndex(syntheticIndex, 'SecretFile').map(
        (hit: CatalogHit) => hit.targetKey
      )
    ).toEqual([]);
    expect(
      querySearchIndex(syntheticIndex, 'OAK Shortcut', {
        scope: { folderPath: '/' },
      })[0]?.targetKey
    ).toBe('project:lightform-web-controller');
  });

  it('replaces stale runtime IDs when the catalog snapshot changes', () => {
    const first = buildPortfolioSearchDocuments(FileSystem);
    const remapped = FileSystem.map((item) => ({
      ...item,
      id: `reloaded-${item.name}`,
      children: item.children?.map((child) => ({
        ...child,
        id: `reloaded-${child.name}`,
      })),
    }));
    const second = buildPortfolioSearchDocuments(remapped);
    const firstLightform = first.find(
      (doc) => doc.targetKey === 'project:lightform-web-controller'
    );
    const secondLightform = second.find(
      (doc) => doc.targetKey === 'project:lightform-web-controller'
    );
    expect(firstLightform?.targetKey).toBe(secondLightform?.targetKey);
    expect(firstLightform?.runtimeId).not.toBe(secondLightform?.runtimeId);
    expect(secondLightform?.runtimeId).toBe(
      'reloaded-Lightform-Controller.proj'
    );
  });
});
