import { ErrorOutline } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem, DefaultTileContent } from '@jc/file-system';

export const NotFound404FileSystemItem: FileSystemItem = {
  id: uuidv4(),
  name: '404',
  icon: <ErrorOutline />,
  type: 'link',
  extension: 'err',
  mimeType: 'application/x-error',
  dateModified: new Date('2025-06-15'),
  dateCreated: new Date('2025-06-15'),
  path: '',
  parentId: '',
  metadata: {
    tags: ['system'],
    favorite: false,
    description: 'Navigate to the page not found experience.',
    thumbnail: {
      relativePath: 'ui-images/404-hero.jpg',
      alt: 'Page not found screen with a large striped 404 glyph, "Are you lost?" prompt and a Home button in a red, blue and orange game-UI frame',
    },
    customProperties: {
      linkUrl: '/nope',
    },
  },
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'small',
      color: 'error',
    },
  },
};
