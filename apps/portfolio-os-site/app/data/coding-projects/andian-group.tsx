import { HomeWork } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  andianGroupProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const andianGroupFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'AndianGroup.proj',
  icon: <HomeWork fontSize="large" />,
  type: 'file',
  size: 1572864,
  mimeType: 'application/pdf',
  dateModified: new Date('2026-04-01'),
  dateCreated: new Date('2025-09-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'work',
      'featured',
      'nextjs',
      'sanity',
      'framer-motion',
      'real-estate',
      'cms',
      'professional',
    ],
    favorite: true,
    thumbnail: andianGroupProject.media.hero,
    description:
      'I built a website and a publishing tool that let Andian Group’s team add new properties while preserving the visual rhythm of the original design.',
  },
  fileData: andianGroupProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
