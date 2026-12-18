import { lazy, Suspense } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { CenterFocusStrong } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

const EcopunkRuntimeHost = lazy(
  () => import('../../components/ecopunk/ecopunk-runtime-host')
);

function QuadrantCrosshairHostLazy() {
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
      <EcopunkRuntimeHost sceneId="quadrant-crosshair" />
    </Suspense>
  );
}

export const QuadrantCrosshairFileSystemItem: FileSystemItem = {
  id: uuidv4(),
  name: 'Quadrant Crosshair',
  icon: <CenterFocusStrong />,
  type: 'file',
  size: 16736461,
  extension: 'eco',
  mimeType: 'application/x-ecopunk-runtime',
  dateModified: new Date('2026-12-17'),
  dateCreated: new Date('2026-12-17'),
  path: '',
  parentId: '',
  metadata: {
    tags: ['ecopunk', 'visual', 'webassembly', 'installation'],
    favorite: true,
    description:
      'Ecopunk Quadrant Crosshair — production openFrameworks HUD with live footage and motion presets.',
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
    component: QuadrantCrosshairHostLazy,
    props: {},
  },
};
