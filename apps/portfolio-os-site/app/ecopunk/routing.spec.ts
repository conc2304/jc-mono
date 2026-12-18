import { describe, expect, it } from 'vitest';

import { FragmentTrailFileSystemItem } from '../data/misc/fragment-trail-file-item';
import { MiscFileSystemItem } from '../data/misc/misc-file-item';
import { QuadrantCrosshairFileSystemItem } from '../data/misc/quadrant-crosshair-file-item';
import { nameToSlug, resolvePathSlugs } from '../data/routing-utils';

describe('ecopunk misc deep links', () => {
  it('slugifies registered names to the Phase-2 paths', () => {
    expect(nameToSlug('Quadrant Crosshair')).toBe('quadrant-crosshair');
    expect(nameToSlug('Fragment Trail')).toBe('fragment-trail');
    expect(nameToSlug(QuadrantCrosshairFileSystemItem.name)).toBe(
      'quadrant-crosshair'
    );
    expect(nameToSlug(FragmentTrailFileSystemItem.name)).toBe('fragment-trail');
  });

  it('resolves misc children for deep links', () => {
    const tree = [MiscFileSystemItem];
    const quadrant = resolvePathSlugs(['misc', 'quadrant-crosshair'], tree);
    expect(quadrant.map((i) => i.name)).toEqual(['Misc', 'Quadrant Crosshair']);
    expect(quadrant.at(-1)?.renderer?.component).toBeTruthy();

    const fragment = resolvePathSlugs(['misc', 'fragment-trail'], tree);
    expect(fragment.map((i) => i.name)).toEqual(['Misc', 'Fragment Trail']);
    expect(fragment.at(-1)?.renderer?.component).toBeTruthy();
  });
});
