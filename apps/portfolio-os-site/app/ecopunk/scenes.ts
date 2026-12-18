/** Production OF scenes exposed as DesktopOS Misc entries. */
export const ECOPUNK_SCENES = {
  'quadrant-crosshair': {
    sceneId: 'quadrant-crosshair',
    title: 'Quadrant Crosshair',
  },
  'fragment-trail': {
    sceneId: 'fragment-trail',
    title: 'Fragment Trail',
  },
} as const;

export type EcopunkSceneId = keyof typeof ECOPUNK_SCENES;

export const ECOPUNK_DEFAULT_SKIN = 'dark-moss-experimental';
export const ECOPUNK_DEFAULT_MODE = 'standalone';
