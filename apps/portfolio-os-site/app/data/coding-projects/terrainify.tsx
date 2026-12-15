import { Terrain } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  terrainifyProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const terrainifyFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Terrainify.proj',
  icon: <Terrain fontSize="large" />,
  type: 'file',
  size: 786432, // ~768KB - Maya plugin with procedural generation and BPM systems
  mimeType: 'application/pdf',
  dateModified: new Date('2024-01-15'),
  dateCreated: new Date('2023-03-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'personal',
      'featured',
      'maya-plugin',
      'procedural',
      'audio-visual',
      'creative-coding',
      'python',
    ],
    favorite: false,
    thumbnail: terrainifyProject.media.hero,

    description:
      'I built a Maya plug-in that turns a flat surface into a landscape and times its movement to a beat.',
  },
  fileData: terrainifyProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
