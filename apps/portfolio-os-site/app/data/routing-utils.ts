import { FileSystemItem } from '@jc/file-system';

export function nameToSlug(name: string): string {
  const withoutExtension = name.includes('.')
    ? name.slice(0, name.lastIndexOf('.'))
    : name;
  return withoutExtension.toLowerCase().replace(/\s+/g, '-');
}

/** URL slug for an item: `customProperties.routeSlug` when set, else derived from its name. */
export function itemSlug(item: FileSystemItem): string {
  const custom = item.metadata?.customProperties?.routeSlug;
  return typeof custom === 'string' && custom ? custom : nameToSlug(item.name);
}

/**
 * Query params implied by a legacy alias slug (`customProperties.routeAliases`), or null when `slug`
 * is not an alias of `item`.
 */
function aliasQuery(
  slug: string,
  item: FileSystemItem
): Record<string, string> | null {
  const aliases = item.metadata?.customProperties?.routeAliases;
  if (!aliases || typeof aliases !== 'object') return null;
  const query = (aliases as Record<string, unknown>)[slug];
  return query && typeof query === 'object'
    ? (query as Record<string, string>)
    : null;
}

export function slugMatchesItem(slug: string, item: FileSystemItem): boolean {
  return itemSlug(item) === slug || aliasQuery(slug, item) !== null;
}

export function buildFlatIndex(
  fileSystem: FileSystemItem[]
): Map<string, FileSystemItem> {
  const index = new Map<string, FileSystemItem>();

  function traverse(items: FileSystemItem[]): void {
    for (const item of items) {
      index.set(item.id, item);
      if (item.children && item.children.length > 0) {
        traverse(item.children as FileSystemItem[]);
      }
    }
  }

  traverse(fileSystem);
  return index;
}

export function resolvePathSlugs(
  slugs: string[],
  fileSystem: FileSystemItem[]
): FileSystemItem[] {
  const resolved: FileSystemItem[] = [];
  let currentLevel: FileSystemItem[] = fileSystem;

  for (const slug of slugs) {
    const match = currentLevel.find((item) => slugMatchesItem(slug, item));
    if (!match) break;
    resolved.push(match);
    currentLevel = (match.children as FileSystemItem[] | undefined) ?? [];
  }

  return resolved;
}

/**
 * Canonical URL for a `/home/...` path that reaches an item through a legacy alias slug, or null when
 * the path is already canonical. Alias params fill in only what the URL does not already set.
 */
export function resolveLegacyRedirect(
  slugs: string[],
  search: string,
  fileSystem: FileSystemItem[]
): string | null {
  const items = resolvePathSlugs(slugs, fileSystem);
  let redirected = false;
  const params = new URLSearchParams(search);
  items.forEach((item, i) => {
    if (itemSlug(item) === slugs[i]) return;
    const query = aliasQuery(slugs[i], item);
    if (!query) return;
    redirected = true;
    for (const [k, v] of Object.entries(query))
      if (!params.has(k)) params.set(k, v);
  });
  if (!redirected) return null;
  const qs = params.toString();
  return '/home/' + items.map(itemSlug).join('/') + (qs ? `?${qs}` : '');
}

export function itemToPathSlugs(
  item: FileSystemItem,
  fileSystem: FileSystemItem[]
): string[] {
  const index = buildFlatIndex(fileSystem);
  const chain: FileSystemItem[] = [];

  let current: FileSystemItem | undefined = item;
  while (current) {
    chain.unshift(current);
    const parentId = current.parentId;
    current = parentId ? index.get(parentId) : undefined;
  }

  return chain.map(itemSlug);
}
