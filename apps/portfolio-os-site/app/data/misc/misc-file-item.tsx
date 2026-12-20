import { SportsEsports } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

import { BoidsFileSystemItem } from './boids-file-item';
import { ConnectFourFileSystemItem } from './connect-four-file-item';
import { EcopunkVideoCollageFileSystemItem } from './ecopunk-video-collage-file-item';
import { GradientShaderScreenSaverFileSystemItem } from './gradient-shader-screen-saver-file-item';
import { VoidLabFileSystemItem } from './void-lab-file-item';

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
    thumbnail: {
      relativePath: 'ui-images/misc-hero.jpg',
      alt: 'Collage of the Misc experiences: Ecopunk Video Collage, Connect Four, Gradient Screen Saver and 3D Boids',
    },
  },
  children: [
    EcopunkVideoCollageFileSystemItem,
    ConnectFourFileSystemItem,
    GradientShaderScreenSaverFileSystemItem,
    BoidsFileSystemItem,
    VoidLabFileSystemItem,
  ],
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'medium',
      color: 'secondary',
    },
  },
};
