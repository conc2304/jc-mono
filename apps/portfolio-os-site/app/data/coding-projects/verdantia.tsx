import { Compost } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  verdantiaProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const verdantiaFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Verdantia.proj',
  icon: <Compost fontSize="large" />,
  type: 'file',
  size: 2621440, // ~2.5MB - comprehensive Unity game with calculus, museum installation, and educational systems
  mimeType: 'application/pdf',
  dateModified: new Date('2024-05-15'),
  dateCreated: new Date('2023-09-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'graduate',
      'featured',
      'unity',
      'environmental',
      'calculus',
      'museum',
      'capstone',
      'harvard',
    ],
    favorite: true,
    thumbnail: verdantiaProject.media.hero,
    description:
      'Where would you plant trees to cool a neighborhood? I built Verdantia so players could try different layouts and watch the heat map change.',
  },
  fileData: verdantiaProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
