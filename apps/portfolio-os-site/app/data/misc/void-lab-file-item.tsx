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
