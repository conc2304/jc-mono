import { SportsEsports } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

import { BoidsFileSystemItem } from './boids-file-item';
import { ConnectFourFileSystemItem } from './connect-four-file-item';
import { FragmentTrailFileSystemItem } from './fragment-trail-file-item';
import { GradientShaderScreenSaverFileSystemItem } from './gradient-shader-screen-saver-file-item';
import { QuadrantCrosshairFileSystemItem } from './quadrant-crosshair-file-item';

export const MiscFileSystemItem: FileSystemItem = {
  id: uuidv4(),
  name: 'Misc',
  icon: <SportsEsports />,
  type: 'folder',
  dateModified: new Date('2025-06-15'),
  dateCreated: new Date('2025-06-15'),
  path: '/misc',
  metadata: {
    tags: ['fun', 'games'],
    favorite: false,
    description: 'Miscellaneous interactive experiences.',
  },
  children: [
    QuadrantCrosshairFileSystemItem,
    FragmentTrailFileSystemItem,
    ConnectFourFileSystemItem,
    GradientShaderScreenSaverFileSystemItem,
    BoidsFileSystemItem,
  ],
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'medium',
      color: 'secondary',
    },
  },
};
