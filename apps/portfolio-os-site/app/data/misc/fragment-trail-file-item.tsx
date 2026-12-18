import { lazy, Suspense } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { BlurOn } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

const EcopunkRuntimeHost = lazy(
  () => import('../../components/ecopunk/ecopunk-runtime-host')
);

function FragmentTrailHostLazy() {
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
      <EcopunkRuntimeHost sceneId="fragment-trail" />
    </Suspense>
  );
}

export const FragmentTrailFileSystemItem: FileSystemItem = {
  id: uuidv4(),
  name: 'Fragment Trail',
  icon: <BlurOn />,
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
      'Ecopunk Fragment Trail — production openFrameworks HUD with fragment pool and browser-compatible effects.',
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
    component: FragmentTrailHostLazy,
    props: {},
  },
};
