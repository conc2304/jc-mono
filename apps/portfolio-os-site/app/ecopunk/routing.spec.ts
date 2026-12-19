import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  Object.defineProperty(globalThis, 'matchMedia', {
    writable: true,
    configurable: true,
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
});

import {
  ECOPUNK_APP_ID,
  ECOPUNK_APP_PATH,
  ecopunkMediaCatalogUrl,
  parseEcopunkQuery,
  withScene,
} from './scenes';
import { FileSystem } from '../data/file-system';
import { EcopunkVideoCollageFileSystemItem } from '../data/misc/ecopunk-video-collage-file-item';
import {
  buildFlatIndex,
  itemToPathSlugs,
  resolveLegacyRedirect,
  resolvePathSlugs,
} from '../data/routing-utils';
import { buildPortfolioSearchDocuments } from '../data/search-adapter';

const SUPPORTED = [
  'quadrant-crosshair',
  'crt-phosphor',
  'fragment-trail',
  'raw-video',
];

describe('Ecopunk Video Collage routing', () => {
  it('registers exactly one Misc app with a stable id at /home/misc/ecopunk', () => {
    const misc = FileSystem.find((i) => i.name === 'Misc');
    const ecopunk = (misc?.children ?? []).filter((c) =>
      c.metadata?.tags?.includes('ecopunk')
    );
    expect(ecopunk.map((c) => c.id)).toEqual([ECOPUNK_APP_ID]);
    const item = buildFlatIndex(FileSystem).get(ECOPUNK_APP_ID);
    if (!item) throw new Error('Ecopunk app item missing');
    expect('/home/' + itemToPathSlugs(item, FileSystem).join('/')).toBe(
      ECOPUNK_APP_PATH
    );
  });

  it('resolves the canonical path to the single app', () => {
    const items = resolvePathSlugs(['misc', 'ecopunk'], FileSystem);
    expect(items.map((i) => i.id).at(-1)).toBe(ECOPUNK_APP_ID);
    expect(
      resolveLegacyRedirect(
        ['misc', 'ecopunk'],
        '?scene=fragment-trail',
        FileSystem
      )
    ).toBeNull();
  });

  it('redirects old per-scene links to the canonical app URL, keeping unrelated params', () => {
    for (const scene of ['quadrant-crosshair', 'fragment-trail']) {
      expect(resolvePathSlugs(['misc', scene], FileSystem).at(-1)?.id).toBe(
        ECOPUNK_APP_ID
      );
      expect(resolveLegacyRedirect(['misc', scene], '', FileSystem)).toBe(
        `/home/misc/ecopunk?scene=${scene}`
      );
    }
    expect(
      resolveLegacyRedirect(['misc', 'fragment-trail'], '?utm=x', FileSystem)
    ).toBe('/home/misc/ecopunk?utm=x&scene=fragment-trail');
  });

  it('parses scene and mode from the query', () => {
    expect(parseEcopunkQuery('', SUPPORTED)).toEqual({
      scene: null,
      sceneValid: false,
      mode: 'installation',
    });
    expect(parseEcopunkQuery('?scene=fragment-trail', SUPPORTED)).toMatchObject(
      {
        scene: 'fragment-trail',
        sceneValid: true,
        mode: 'installation',
      }
    );
    expect(
      parseEcopunkQuery('?scene=fragment-trail&mode=standalone', SUPPORTED).mode
    ).toBe('standalone');
    expect(parseEcopunkQuery('?scene=nope', SUPPORTED)).toMatchObject({
      scene: 'nope',
      sceneValid: false,
    });
  });

  it('updates only the scene param', () => {
    expect(withScene('?mode=standalone&scene=a&x=1', 'b')).toBe(
      '?mode=standalone&scene=b&x=1'
    );
    expect(withScene('', 'b')).toBe('?scene=b');
  });
});

describe('Ecopunk search', () => {
  it('indexes the app once and each packaged scene as a link into it', () => {
    const docs = buildPortfolioSearchDocuments(FileSystem);
    const appDocs = docs.filter((d) => d.runtimeId === ECOPUNK_APP_ID);
    expect(appDocs).toHaveLength(1);
    const targets = (EcopunkVideoCollageFileSystemItem.metadata.customProperties
      ?.searchTargets ?? []) as {
      key: string;
      url: string;
    }[];
    const sceneDocs = docs.filter((d) =>
      d.runtimeId.startsWith(`${ECOPUNK_APP_ID}:`)
    );
    expect(sceneDocs).toHaveLength(targets.length);
    for (const doc of sceneDocs) {
      expect(doc.kind).toBe('link');
      expect(doc.sourceItem.metadata.customProperties?.linkUrl).toMatch(
        /^\/home\/misc\/ecopunk\?scene=/
      );
    }
  });
});

describe('Ecopunk media catalog URL', () => {
  it('passes through absolute http(s) catalog URLs only', () => {
    const url = 'https://media.example.com/ecopunk/catalog/v1/catalog.json';
    expect(ecopunkMediaCatalogUrl(url)).toBe(url);
    expect(ecopunkMediaCatalogUrl(' http://127.0.0.1:4320/c.json ')).toBe(
      'http://127.0.0.1:4320/c.json'
    );
    expect(ecopunkMediaCatalogUrl(undefined)).toBeNull();
    expect(ecopunkMediaCatalogUrl('')).toBeNull();
    expect(ecopunkMediaCatalogUrl('/ecopunk/catalog.json')).toBeNull();
    expect(ecopunkMediaCatalogUrl('javascript:alert(1)')).toBeNull();
  });
});
