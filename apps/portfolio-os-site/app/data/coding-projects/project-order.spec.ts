import { describe, expect, it } from 'vitest';

import {
  comparePortfolioProjectIds,
  createProjectIdComparator,
  PROJECT_ORDER_IDS,
  sortPortfolioProjectData,
  validateProjectOrderCatalog,
} from './project-order';

/** Independent expected sequence — not derived from PROJECT_COLLECTIONS. */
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

function freezeDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    value.forEach((entry) => freezeDeep(entry));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((entry) => freezeDeep(entry));
  }
  return Object.freeze(value);
}

describe('project editorial order', () => {
  it('matches the independent fixture sequence', () => {
    expect([...PROJECT_ORDER_IDS]).toEqual(EXPECTED_EDITORIAL_IDS);
  });

  it('sorts shuffled and frozen project data into the fixture sequence', () => {
    const shuffled = freezeDeep(
      [...EXPECTED_EDITORIAL_IDS]
        .reverse()
        .map((id) => ({ id, favorite: id.startsWith('a') }))
    );

    expect(sortPortfolioProjectData(shuffled).map((item) => item.id)).toEqual(
      EXPECTED_EDITORIAL_IDS
    );
  });

  it('places unranked projects after ranked IDs using ordinal ID order', () => {
    const items = [
      { id: 'zeta-unranked' },
      { id: 'andian-group-real-estate-site' },
      { id: 'alpha-unranked' },
      { id: 'lightform-web-controller' },
    ];

    expect(sortPortfolioProjectData(items).map((item) => item.id)).toEqual([
      'lightform-web-controller',
      'andian-group-real-estate-site',
      'alpha-unranked',
      'zeta-unranked',
    ]);
  });

  it('treats equal IDs as equal', () => {
    expect(
      comparePortfolioProjectIds(
        'lightform-web-controller',
        'lightform-web-controller'
      )
    ).toBe(0);
  });

  it('promotes a project by moving its ID earlier in a comparator list', () => {
    const promoted = createProjectIdComparator([
      'simplisafe-project-jawa',
      ...EXPECTED_EDITORIAL_IDS.filter(
        (id) => id !== 'simplisafe-project-jawa'
      ),
    ]);

    const sorted = [...EXPECTED_EDITORIAL_IDS].sort(promoted);
    expect(sorted[0]).toBe('simplisafe-project-jawa');
    expect(sorted[1]).toBe('lightform-web-controller');
  });

  it('does not mutate the input array', () => {
    const input = freezeDeep(
      EXPECTED_EDITORIAL_IDS.map((id) => ({ id })).reverse()
    );
    const snapshot = input.map((item) => item.id);
    sortPortfolioProjectData(input);
    expect(input.map((item) => item.id)).toEqual(snapshot);
  });
});

describe('validateProjectOrderCatalog', () => {
  it('accepts the current curated list against itself', () => {
    const result = validateProjectOrderCatalog(EXPECTED_EDITORIAL_IDS);
    expect(result.duplicateCuratedIds).toEqual([]);
    expect(result.staleCuratedIds).toEqual([]);
    expect(result.duplicateCatalogIds).toEqual([]);
    expect(result.unrankedCatalogIds).toEqual([]);
  });

  it('reports duplicate curated IDs, stale references, and duplicate catalog IDs', () => {
    const result = validateProjectOrderCatalog(
      ['lightform-web-controller', 'lightform-web-controller', 'new-project'],
      [
        'lightform-web-controller',
        'missing-renamed-id',
        'lightform-web-controller',
      ]
    );

    expect(result.duplicateCuratedIds).toEqual(['lightform-web-controller']);
    expect(result.staleCuratedIds).toEqual(['missing-renamed-id']);
    expect(result.duplicateCatalogIds).toEqual(['lightform-web-controller']);
    expect(result.unrankedCatalogIds).toEqual(['new-project']);
  });

  it('keeps new unranked catalog IDs valid', () => {
    const result = validateProjectOrderCatalog([
      ...EXPECTED_EDITORIAL_IDS,
      'brand-new-unranked-project',
    ]);
    expect(result.duplicateCatalogIds).toEqual([]);
    expect(result.staleCuratedIds).toEqual([]);
    expect(result.unrankedCatalogIds).toEqual(['brand-new-unranked-project']);
  });
});
