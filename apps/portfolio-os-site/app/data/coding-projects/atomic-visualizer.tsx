import { Science } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  atomicVisualizerProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const atomicVisualizerFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Atomic-Visualizer.proj',
  icon: <Science fontSize="large" />,
  type: 'file',
  size: 342560, // ~335KB - substantial 3D web application
  mimeType: 'application/pdf',
  dateModified: new Date('2023-08-15'),
  dateCreated: new Date('2023-06-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'school',
      'featured',
      '3d',
      'webgl',
      'react-three-fiber',
      'harvard-cs50',
    ],
    favorite: false,
    thumbnail: atomicVisualizerProject.media.hero,
    description:
      'I built a browser-based explorer that turns the electron configurations of all 118 elements into animated 3D models.',
  },
  fileData: atomicVisualizerProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
