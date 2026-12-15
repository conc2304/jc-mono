import React from 'react';
import { Box, Container, styled } from '@mui/material';

import { MediaGallery, simplePriorityVideoSort } from '@jc/ui-components';

import { adaptCaseStudyContent } from './adapt-case-study-content';
import { buildProjectSidebarModel } from './build-project-sidebar-model';
import {
  CaseStudyContact,
  resolveCaseStudyContactDestination,
} from './case-study-contact';
import { CaseStudyDetails } from './case-study-details';
import { CaseStudyNarrative } from './case-study-narrative';
import { CaseStudyResources } from './case-study-resources';

import type { ProjectData } from '../types';

/**
 * Single responsive case-study body (no duplicate mobile/desktop trees).
 * Container breakpoint ~769px matches BrutalistTemplate shell.
 *
 * Narrow order: resources → gallery → details → narrative → contact
 * Desktop: sticky sidebar (resources+details) | gallery → narrative → contact
 */
const LayoutRoot = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'hasGallery',
})<{ hasGallery: boolean }>(({ theme, hasGallery }) => ({
  display: 'grid',
  gap: theme.spacing(3),
  width: '100%',
  gridTemplateColumns: '1fr',
  gridTemplateAreas: hasGallery
    ? `
    "resources"
    "gallery"
    "details"
    "narrative"
    "contact"
  `
    : `
    "resources"
    "details"
    "narrative"
    "contact"
  `,
  '& .case-study-sidebar': {
    display: 'contents',
  },
  '& .case-study-resources': {
    gridArea: 'resources',
  },
  '& .case-study-details': {
    gridArea: 'details',
  },
  '& .case-study-gallery': {
    gridArea: 'gallery',
  },
  '& .case-study-narrative': {
    gridArea: 'narrative',
  },
  '& .case-study-contact': {
    gridArea: 'contact',
  },
  '@container (min-width: 769px)': {
    gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 9fr)',
    gridTemplateAreas: hasGallery
      ? `
      "sidebar gallery"
      "sidebar narrative"
      "sidebar contact"
    `
      : `
      "sidebar narrative"
      "sidebar contact"
    `,
    columnGap: theme.spacing(4),
    rowGap: theme.spacing(4),
    alignItems: 'start',
    '& .case-study-sidebar': {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing(3),
      gridArea: 'sidebar',
      position: 'sticky',
      top: theme.spacing(10),
      maxHeight: 'calc(100vh - 6.5rem)',
      overflowY: 'auto',
      alignSelf: 'start',
      '& .case-study-resources, & .case-study-details': {
        gridArea: 'auto',
      },
    },
  },
}));

export type CaseStudyLayoutProps = {
  projectData: ProjectData;
};

export const CaseStudyLayout: React.FC<CaseStudyLayoutProps> = ({
  projectData,
}) => {
  const sidebarModel = buildProjectSidebarModel(projectData);
  const { sections, editorialFlags } = adaptCaseStudyContent({
    heroDescription: projectData.basics?.description,
    context: projectData.basics?.context,
    myRole: projectData.technical?.myRole,
    content: projectData.content,
    sectionTitles: projectData.caseStudy?.sectionTitles,
  });
  const contact = resolveCaseStudyContactDestination();

  const hasGallery =
    (projectData.media?.screenshots?.length ?? 0) > 0 ||
    (projectData.media?.videos?.length ?? 0) > 0;

  if (
    typeof process !== 'undefined' &&
    process.env.NODE_ENV !== 'production' &&
    editorialFlags.length
  ) {
    console.info(`[case-study] ${projectData.id}:`, editorialFlags.join(' | '));
  }

  if (!contact.available) {
    console.warn(
      '[case-study] Contact CTA omitted — ResumeData.contactInfo.email missing'
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 }, width: '100%' }}>
      <LayoutRoot className="case-study-layout" hasGallery={hasGallery}>
        <Box className="case-study-sidebar">
          <Box className="case-study-resources">
            <CaseStudyResources resources={sidebarModel.resources} />
          </Box>
          <Box className="case-study-details">
            <CaseStudyDetails model={sidebarModel} />
          </Box>
        </Box>

        {hasGallery ? (
          <Box className="case-study-gallery" sx={{ minWidth: 0 }}>
            <MediaGallery
              key={projectData.id}
              images={projectData.media?.screenshots}
              videos={projectData.media?.videos}
              sortFunction={simplePriorityVideoSort}
            />
          </Box>
        ) : null}

        <Box className="case-study-narrative" sx={{ minWidth: 0 }}>
          <CaseStudyNarrative sections={sections} />
        </Box>

        <Box className="case-study-contact">
          <CaseStudyContact available={contact.available} />
        </Box>
      </LayoutRoot>
    </Container>
  );
};
