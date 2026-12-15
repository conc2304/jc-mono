import React, { useEffect, useRef } from 'react';
import { Box, styled } from '@mui/material';

import { NavigationContext } from '@jc/file-system';
import { ImageRenderAttributes, useMediaProvider } from '@jc/ui-components';

import ProjectData from '../types';
import { CaseStudyLayout } from './case-study-layout';
import { HeroSection } from './hero/hero-section';
import { DesktopNavigation } from './navigation/desktop-navigation';
import { MobileNavigation } from './navigation/mobile-navigation';

const ResponsiveContainer = styled(Box)(({ theme }) => ({
  height: '100%',
  width: '100%',
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  overflow: 'auto',
  paddingBottom: '8rem',
  containerType: 'inline-size',
  display: 'flex',
  flexDirection: 'column',
  '& .mobile-layout.project-navigator': {
    display: 'block',
    '@container (min-width: 769px)': {
      display: 'none',
    },
  },
  '& .desktop-layout.project-navigator': {
    display: 'none',
    '@container (min-width: 769px)': {
      display: 'block',
    },
  },
  '& .project-navigator': {
    position: 'sticky',
    top: 0,
    zIndex: theme.zIndex.appBar,
    flexShrink: 0,
  },
}));

export interface BrutalistTemplateProps {
  hasNavigation?: boolean;
}

export const BrutalistTemplate: React.FC<
  BrutalistTemplateProps & ProjectData & NavigationContext
> = ({
  hasNavigation = false,
  onNext,
  onPrevious,
  onSelectItem,
  navigationInfo,
  ...portfolioProject
}) => {
  const containerRef = useRef<null | {
    scrollTo: (options: { top: number; behavior?: 'smooth' | 'auto' }) => void;
  }>(null);
  const { generateImageSources } = useMediaProvider().provider;
  const projectData = { ...portfolioProject };

  useEffect(() => {
    containerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }, [portfolioProject.projectName, portfolioProject.id]);

  const heroImageData: ImageRenderAttributes = {
    ...generateImageSources(projectData.media.hero.relativePath, 'hero'),
    alt: projectData.media.hero.alt,
    caption: projectData.media.hero.caption,
    detailedCaption: projectData.media.hero.detailedCaption,
  };

  return (
    <ResponsiveContainer ref={containerRef}>
      <Box
        component="div"
        aria-live="polite"
        aria-atomic="true"
        sx={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {projectData.projectName}
      </Box>

      {/* Sticky project controls first in DOM */}
      <MobileNavigation
        hasNavigation={hasNavigation}
        onNext={onNext}
        onPrevious={onPrevious}
        navigationInfo={navigationInfo}
      />

      <DesktopNavigation
        title={projectData.projectName}
        onNext={onNext}
        onPrevious={onPrevious}
        onSelectItem={onSelectItem}
        navigationInfo={navigationInfo}
      />

      <HeroSection
        heroImage={heroImageData}
        heroSkeletonSrc={projectData.media.hero.relativePath}
        projectName={projectData.projectName}
        description={projectData.basics?.description}
        projectSubtitle={projectData.projectSubtitle}
      />

      <CaseStudyLayout projectData={projectData} />
    </ResponsiveContainer>
  );
};
