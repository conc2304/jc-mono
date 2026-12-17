/**
 * Optional discovery terms keyed by stable `ProjectData.id`.
 * These stay in the app layer so shared search never learns portfolio IDs.
 * Only accurate phrases missing from allowlisted public metadata are listed.
 */
export const PROJECT_SEARCH_TERMS: Readonly<
  Record<string, { keywords: readonly string[] }>
> = {
  // Visible stack lists Next.js; the public case study describes a React stack.
  'andian-group-real-estate-site': { keywords: ['React'] },
  // Public context is "Climate tech"; recruiters search the expanded phrase.
  'solar-thermal-system-simulator': { keywords: ['climate technology'] },
  // Public case-study framing includes city planning; captions are not indexed.
  'verdantia-urban-reforestation-city-builder': { keywords: ['city planning'] },
  // Public tags say procedural generation; the discovery phrase is generative art.
  'terrainify-procedural-terrain-generator': { keywords: ['generative art'] },
};

export function validateProjectSearchTerms(
  catalogIds: readonly string[],
  terms: Readonly<
    Record<string, { keywords: readonly string[] }>
  > = PROJECT_SEARCH_TERMS
): string[] {
  const catalog = new Set(catalogIds);
  return Object.keys(terms)
    .filter((id) => !catalog.has(id))
    .sort();
}
