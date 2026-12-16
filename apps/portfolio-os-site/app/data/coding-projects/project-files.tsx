import { createNavigationGroup, FileSystemItem } from '@jc/file-system';
import { BrutalistTemplateProps, ProjectData } from '@jc/portfolio';

import {
  andianGroupFileSystemItem,
  atomicVisualizerFileSystemItem,
  climateDataVizFileSystemItem,
  gravityScavengerFileSystemItem,
  lightformWebControllerFileSystemItem,
  simplisafeJawaFileSystemItem,
  terrainifyFileSystemItem,
  tunecraftFileSystemItem,
  verdantiaFileSystemItem,
  vyzbyFileSystemItem,
  solarThermalFileSystemItem,
  dgmdE45AnimationFileSystemItem,
} from '.';
import { NAVIGATION_GROUPS } from '../constants';
import { comparePortfolioProjectItems } from './project-order';

export const allPortfolioProjectFiles: FileSystemItem<
  ProjectData,
  BrutalistTemplateProps
>[] = [
  andianGroupFileSystemItem,
  lightformWebControllerFileSystemItem,
  climateDataVizFileSystemItem,
  gravityScavengerFileSystemItem,
  verdantiaFileSystemItem,
  tunecraftFileSystemItem,
  vyzbyFileSystemItem,
  solarThermalFileSystemItem,
  atomicVisualizerFileSystemItem,
  terrainifyFileSystemItem,
  dgmdE45AnimationFileSystemItem,
  simplisafeJawaFileSystemItem,
].map(
  (projectFileItem): FileSystemItem<ProjectData, BrutalistTemplateProps> => ({
    ...projectFileItem,

    renderer: projectFileItem.renderer
      ? {
          ...projectFileItem.renderer,
          navigationGroup: NAVIGATION_GROUPS.Projects,
          shouldNavigate: true,
        }
      : undefined,
  })
);

export const PROJECT_NAVIGATION_GROUP = createNavigationGroup(
  NAVIGATION_GROUPS.Projects,
  'Portfolio Projects',
  (item) => item.name.endsWith('.proj') && item.type === 'file',
  {
    sortBy: comparePortfolioProjectItems,
  }
);
