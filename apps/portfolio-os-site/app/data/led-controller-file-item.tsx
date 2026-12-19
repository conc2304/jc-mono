import { LightbulbCircle } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem, DefaultTileContent } from '@jc/file-system';

export const LEDControllerFileItem: FileSystemItem = {
  id: uuidv4(),
  name: 'LED Controller',
  icon: <LightbulbCircle />,
  type: 'link',
  extension: 'led',
  mimeType: 'application/tox',
  dateModified: new Date('2025-11-24'),
  dateCreated: new Date('2025-12-10'),
  path: '',
  parentId: '',
  metadata: {
    tags: ['fun', 'led', 'touchdesigner'],
    favorite: false,
    description:
      'UI interface to control my led lights at home through Touchdesigner.',
    thumbnail: {
      relativePath: 'ui-images/led-controller-hero-dark.jpg',
      alt: 'LED Controller in dark mode with brightness and hue controls, solid color swatches, gradient pattern types and gradient color presets',
    },
    customProperties: {
      linkUrl: '/led-controller',
    },
  },
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'small',
      color: 'warning',
    },
  },
};
