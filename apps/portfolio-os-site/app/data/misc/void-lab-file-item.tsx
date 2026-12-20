import { TravelExplore } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { DefaultTileContent, FileSystemItem } from '@jc/file-system';

import {
  LAB_LOCKED_HINT,
  VoidLabLauncher,
} from '../../components/misc/void-lab-launcher';

export const VoidLabFileSystemItem: FileSystemItem = {
  id: uuidv4(),
  name: 'Uncharted Lab',
  icon: <TravelExplore />,
  type: 'file',
  size: 404 * 1024,
  extension: 'lab',
  mimeType: 'application/x-secret-lab',
  // Local-time constructor: an ISO string parses as UTC and would show April 3 west of Greenwich.
  dateModified: new Date(4004, 3, 4),
  dateCreated: new Date(4004, 3, 4),
  path: '',
  parentId: '',
  metadata: {
    tags: ['fun', 'secret', 'game'],
    favorite: false,
    description: LAB_LOCKED_HINT,
  },
  fileData: {},
  tileRenderer: {
    component: DefaultTileContent,
    config: {
      size: 'small',
      color: 'info',
    },
  },
  renderer: {
    component: VoidLabLauncher,
    props: {},
  },
};

const LAB_UNLOCKED_METADATA = {
  description:
    'Signal acquired. Drop out of warp and chart the systems beyond the edge of the map.',
  thumbnail: {
    relativePath: 'ui-images/uncharted-lab-hero.jpg',
    alt: 'A blazing star emerging from an amber nebula as the cartographer drone drops out of warp',
  },
};

/** The hero and description stay hidden until the lab is unlocked, so the file tree swaps them in. */
export const withLabUnlocked = <T extends FileSystemItem>(items: T[]): T[] =>
  items.map((item) => {
    if (item.id === VoidLabFileSystemItem.id) {
      return {
        ...item,
        metadata: { ...item.metadata, ...LAB_UNLOCKED_METADATA },
      };
    }
    return item.children
      ? { ...item, children: withLabUnlocked(item.children) }
      : item;
  });
