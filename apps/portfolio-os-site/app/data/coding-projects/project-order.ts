/**
 * Canonical editorial order for portfolio projects.
 *
 * Promote a project by moving its stable `ProjectData.id` earlier in
 * `PROJECT_COLLECTIONS` (within a tier, or into a higher tier). Consumers
 * derive rank from array position in flagship → featured → standard order.
 * Unlisted projects stay valid and sort after ranked IDs, then by ID.
 *
 * This module is data-only: no React, filesystem registry, or UI imports.
 */

export const PROJECT_COLLECTIONS = {
  flagship: [
    'lightform-web-controller',
    'andian-group-real-estate-site',
    'verdantia-urban-reforestation-city-builder',
  ],
  featured: [
    'simplisafe-project-jawa',
    'solar-thermal-system-simulator',
    'tunecraft-6d-object-tracking-audio-control',
    'climate-impact-data-visualization',
  ],
  standard: [
    'gravity-scavenger-physics-space-game',
    'vyzby-interactive-audio-visualizer',
    'terrainify-procedural-terrain-generator',
    '3d-atomic-visualizer',
    'dgmd-e45-3d-animation',
  ],
} as const;

export type ProjectCollectionTier = keyof typeof PROJECT_COLLECTIONS;

const TIER_SEQUENCE: readonly ProjectCollectionTier[] = [
  'flagship',
  'featured',
  'standard',
];

export const PROJECT_ORDER_IDS: readonly string[] = TIER_SEQUENCE.flatMap(
  (tier) => [...PROJECT_COLLECTIONS[tier]]
);

export type ProjectOrderValidation = {
  duplicateCuratedIds: string[];
  staleCuratedIds: string[];
  duplicateCatalogIds: string[];
  unrankedCatalogIds: string[];
  catalogIdsMissingFromOrder: string[];
  orderIdsMissingFromCatalog: string[];
};

type RankedProjectLike = {
  fileData?: { id?: string } | null;
};

function buildRankLookup(
  orderedIds: readonly string[]
): ReadonlyMap<string, number> {
  const rank = new Map<string, number>();
  orderedIds.forEach((id, index) => {
    if (!rank.has(id)) {
      rank.set(id, index);
    }
  });
  return rank;
}

const PROJECT_RANK = buildRankLookup(PROJECT_ORDER_IDS);

export function createProjectIdComparator(
  orderedIds: readonly string[]
): (aId: string | undefined, bId: string | undefined) => number {
  const rank = buildRankLookup(orderedIds);

  return (aId, bId) => {
    const a = aId ?? '';
    const b = bId ?? '';
    if (a === b) return 0;

    const aRank = rank.get(a);
    const bRank = rank.get(b);
    const aRanked = aRank !== undefined;
    const bRanked = bRank !== undefined;

    if (aRanked && bRanked) return (aRank as number) - (bRank as number);
    if (aRanked) return -1;
    if (bRanked) return 1;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  };
}

export const comparePortfolioProjectIds =
  createProjectIdComparator(PROJECT_ORDER_IDS);

export function getPortfolioProjectId(
  item: RankedProjectLike
): string | undefined {
  const id = item.fileData?.id;
  return typeof id === 'string' && id.length > 0 ? id : undefined;
}

export function comparePortfolioProjectItems(
  a: RankedProjectLike,
  b: RankedProjectLike
): number {
  return comparePortfolioProjectIds(
    getPortfolioProjectId(a),
    getPortfolioProjectId(b)
  );
}

export function sortPortfolioProjectFiles<T extends RankedProjectLike>(
  items: readonly T[]
): T[] {
  return [...items].sort(comparePortfolioProjectItems);
}

export function sortPortfolioProjectData<T extends { id?: string }>(
  items: readonly T[]
): T[] {
  return [...items].sort((a, b) => comparePortfolioProjectIds(a.id, b.id));
}

export function validateProjectOrderCatalog(
  catalogIds: readonly string[],
  orderedIds: readonly string[] = PROJECT_ORDER_IDS
): ProjectOrderValidation {
  const curatedCounts = new Map<string, number>();
  orderedIds.forEach((id) => {
    curatedCounts.set(id, (curatedCounts.get(id) ?? 0) + 1);
  });

  const catalogCounts = new Map<string, number>();
  catalogIds.forEach((id) => {
    catalogCounts.set(id, (catalogCounts.get(id) ?? 0) + 1);
  });

  const duplicateCuratedIds = [...curatedCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id)
    .sort();

  const duplicateCatalogIds = [...catalogCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id)
    .sort();

  const catalogSet = new Set(catalogIds);
  const curatedSet = new Set(orderedIds);

  const staleCuratedIds = [...curatedSet]
    .filter((id) => !catalogSet.has(id))
    .sort();

  const unrankedCatalogIds = [...catalogSet]
    .filter((id) => !curatedSet.has(id))
    .sort();

  return {
    duplicateCuratedIds,
    staleCuratedIds,
    duplicateCatalogIds,
    unrankedCatalogIds,
    catalogIdsMissingFromOrder: unrankedCatalogIds,
    orderIdsMissingFromCatalog: staleCuratedIds,
  };
}

export function getProjectRank(id: string): number | undefined {
  return PROJECT_RANK.get(id);
}
