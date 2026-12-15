import { MusicNote } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';

import { FileSystemItem } from '@jc/file-system';
import {
  tunecraftProject,
  BrutalistTemplate,
  BrutalistTemplateProps,
  ProjectData,
} from '@jc/portfolio';

export const tunecraftFileSystemItem: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
> = {
  id: uuidv4(),
  name: 'Tune-Craft.proj',
  icon: <MusicNote fontSize="large" />,
  type: 'file',
  size: 1048576, // 1MB - computer vision + TouchDesigner + Ableton integration project
  mimeType: 'application/pdf',
  dateModified: new Date('2023-12-15'),
  dateCreated: new Date('2023-09-01'),
  path: '',
  parentId: '',
  metadata: {
    tags: [
      'graduate',
      'featured',
      'computer-vision',
      'touchdesigner',
      'audio-visual',
      'mediapipe',
      'harvard',
    ],
    favorite: true,
    thumbnail: tunecraftProject.media.hero,

    description:
      'I used a camera to turn the position and rotation of a shoe into live controls for Ableton Live.',
  },
  fileData: tunecraftProject,
  renderer: {
    component: BrutalistTemplate,
    props: {},
  },
};
