import { MovieFilter } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  lightformWebControllerProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const lightformWebControllerFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Lightform-Controller.proj',
  icon: <MovieFilter fontSize="large" />,
  type: 'file',
  size: 1835008, // ~1.75MB - PWA with hardware integration, multiple apps, and creative coding
  mimeType: 'application/pdf',
  dateModified: new Date('2021-06-30'),
  dateCreated: new Date('2020-08-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'work',
      'featured',
      'pwa',
      'hardware-integration',
      'projection-mapping',
      'lightform',
      'creative-coding',
    ],
    favorite: true,
    thumbnail: lightformWebControllerProject.media.hero,

    description:
      'I built the software that let people set up a Lightform projector with a remote, then use their phone to shape the image on the wall.',
  },
  fileData: lightformWebControllerProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
