import {
  ECOPUNK_PACKAGE_DEFAULT_SCENE,
  ECOPUNK_PACKAGE_SCENES,
} from './staged-package';

/** One DesktopOS application hosting every web-supported OF scene in a single runtime session. */
export const ECOPUNK_APP_ID = 'ecopunk-video-collage';
export const ECOPUNK_APP_NAME = 'Ecopunk Video Collage';
export const ECOPUNK_ROUTE_SLUG = 'ecopunk';
export const ECOPUNK_APP_PATH = `/home/misc/${ECOPUNK_ROUTE_SLUG}`;

/** Pre-Phase-4 per-scene Misc URLs; they history-replace to the canonical app URL. */
export const ECOPUNK_LEGACY_SLUGS: Record<string, string> = {
  'quadrant-crosshair': 'quadrant-crosshair',
  'fragment-trail': 'fragment-trail',
};

export const ECOPUNK_DEFAULT_SKIN = 'dark-moss-experimental';

export type EcopunkLaunchMode = 'installation' | 'standalone';
export const ECOPUNK_DEFAULT_MODE: EcopunkLaunchMode = 'installation';

export type EcopunkScene = { id: string; title: string };

/** Scenes the staged package advertises (web-scenes.json); reconciled with runtime capabilities at ready. */
export const ECOPUNK_SCENES: readonly EcopunkScene[] = ECOPUNK_PACKAGE_SCENES;
export const ECOPUNK_DEFAULT_SCENE: string =
  ECOPUNK_PACKAGE_DEFAULT_SCENE || 'quadrant-crosshair';

export type EcopunkQuery = {
  /** Requested scene, or null when the URL names none. */
  scene: string | null;
  sceneValid: boolean;
  mode: EcopunkLaunchMode;
};

export function parseEcopunkQuery(
  search: string,
  supported: readonly string[] = ECOPUNK_SCENES.map((s) => s.id)
): EcopunkQuery {
  const params = new URLSearchParams(search);
  const raw = params.get('scene');
  const scene = raw && raw.trim() ? raw.trim() : null;
  return {
    scene,
    sceneValid: scene !== null && supported.includes(scene),
    mode: params.get('mode') === 'standalone' ? 'standalone' : 'installation',
  };
}

/** Same search string with `scene` set; unrelated params (including `mode`) are kept in place. */
export function withScene(search: string, scene: string): string {
  const params = new URLSearchParams(search);
  params.set('scene', scene);
  const out = params.toString();
  return out ? `?${out}` : '';
}

export function ecopunkSceneUrl(
  scene: string,
  mode?: EcopunkLaunchMode
): string {
  const params = new URLSearchParams({ scene });
  if (mode === 'standalone') params.set('mode', 'standalone');
  return `${ECOPUNK_APP_PATH}?${params.toString()}`;
}

/**
 * Remote media catalog the runtime loads instead of its single packaged clip
 * (VITE_ECOPUNK_MEDIA_CATALOG_URL). Media never ships with the site; without a
 * valid absolute http(s) URL the runtime keeps the packaged fallback.
 */
export function ecopunkMediaCatalogUrl(
  raw: string | undefined = import.meta.env.VITE_ECOPUNK_MEDIA_CATALOG_URL
): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function sceneTitle(id: string): string {
  return ECOPUNK_SCENES.find((s) => s.id === id)?.title ?? id;
}
