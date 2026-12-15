import { RocketLaunch } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  gravityScavengerProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const gravityScavengerFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Gravity-Scavenger.proj',
  icon: <RocketLaunch fontSize="large" />,
  type: 'file',
  size: 1572864, // ~1.5MB - comprehensive Unity game with physics, AI, and procedural systems
  mimeType: 'application/pdf',
  dateModified: new Date('2024-05-15'),
  dateCreated: new Date('2024-01-15'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'school',
      'featured',
      'unity',
      'game-dev',
      'physics',
      'procedural',
      'harvard-gd50',
    ],
    favorite: true,
    thumbnail: gravityScavengerProject.media.hero,

    description:
      'I built a game where a planet’s pull can bend your flight path toward the resources you need or send you straight into trouble.',
  },
  fileData: gravityScavengerProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
