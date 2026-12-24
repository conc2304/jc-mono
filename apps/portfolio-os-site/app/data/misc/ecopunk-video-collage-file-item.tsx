import { lazy, Suspense } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { CenterFocusStrong } from '@mui/icons-material';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

import {
  ECOPUNK_APP_ID,
  ECOPUNK_APP_NAME,
  ECOPUNK_LEGACY_SLUGS,
  ECOPUNK_ROUTE_SLUG,
  ECOPUNK_SCENES,
  ecopunkSceneUrl,
} from '../../ecopunk/scenes';

const EcopunkRuntimeHost = lazy(
  () => import('../../components/ecopunk/ecopunk-runtime-host')
);

function EcopunkVideoCollageLazy() {
  return (
    <Suspense
      fallback={
        <Box
          sx={{
            width: '100%',
            height: '100%',
            minHeight: 320,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: '#050807',
          }}
        >
          <CircularProgress />
        </Box>
      }
    >
      <EcopunkRuntimeHost />
    </Suspense>
  );
}

export const EcopunkVideoCollageFileSystemItem: FileSystemItem = {
  id: ECOPUNK_APP_ID,
  name: ECOPUNK_APP_NAME,
  icon: <CenterFocusStrong />,
  type: 'file',
  extension: 'eco',
  mimeType: 'application/x-ecopunk-runtime',
  dateModified: new Date('2026-12-18'),
  dateCreated: new Date('2025-04-15'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'ecopunk',
      'creative coding',
      'visual',
      'webassembly',
      'installation',
      'openframeworks',
    ],
    favorite: true,
    description:
      'Ecopunk Video Collage — the production openFrameworks installation runtime: live footage through Quadrant Crosshair, CRT Phosphor, Fragment Trail and Raw Video, navigable from the HUD.',
    thumbnail: {
      relativePath: 'ui-images/ecopunk-video-collage-hero.png',
      alt: 'Four-panel Ecopunk collage: iridescent petals under a crosshair HUD, grayscale microscopy with a radar sweep, a phosphor dot field, and a violet flower overlaid with glyph trails',
    },
    customProperties: {
      routeSlug: ECOPUNK_ROUTE_SLUG,
      routeAliases: Object.fromEntries(
        Object.entries(ECOPUNK_LEGACY_SLUGS).map(([slug, scene]) => [
          slug,
          { scene },
        ])
      ),
      searchTargets: ECOPUNK_SCENES.map((scene) => ({
        key: scene.id,
        title: scene.title,
        url: ecopunkSceneUrl(scene.id),
        description: `${scene.title} scene in ${ECOPUNK_APP_NAME}.`,
        tags: ['ecopunk', 'scene'],
      })),
    },
  },
  fileData: {},
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'medium',
      color: 'success',
    },
  },
  renderer: {
    component: EcopunkVideoCollageLazy,
    props: {},
  },
};
