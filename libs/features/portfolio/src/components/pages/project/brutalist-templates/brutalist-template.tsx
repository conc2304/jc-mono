import React, { useEffect, useRef, useState } from 'react';
import { Box, styled } from '@mui/material';

import { NavigationContext } from '@jc/file-system';
import {
  ImageRenderAttributes,
  MarkdownRenderer,
  useMediaProvider,
} from '@jc/ui-components';

import ProjectData from '../types';
import { DesktopContent } from './desktop/desktop-content';
import { HeroSection } from './hero/hero-section';
import { MobileContent } from './mobile/mobile-content';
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
  '& .mobile-layout': {
    display: 'block',
    '@container (min-width: 769px)': {
      display: 'none',
    },
  },
  '& .desktop-layout': {
    display: 'none',
    '@container (min-width: 769px)': {
      display: 'block',
    },
  },
  // Sticky nav stays visually on top; DOM order puts it after content for Tab
  '& .project-navigator': {
    order: -1,
    position: 'sticky',
    top: 0,
    zIndex: theme.zIndex.appBar,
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
  // Project props
  ...portfolioProject
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');

  const { generateImageSources } = useMediaProvider().provider;

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    }
    // Reset active tab to overview when project changes
    setActiveTab('overview');
  }, [portfolioProject.projectName]);

  const projectData = { ...portfolioProject };

  const getStatusColor = (
    status?: string
  ): 'success' | 'warning' | 'default' | 'primary' => {
    switch (status) {
      case 'live':
        return 'success';
      case 'in-progress':
        return 'warning';
      case 'archived':
        return 'default';
      default:
        return 'primary';
    }
  };

  const renderContent = (content?: string | string[]): React.ReactNode => {
    return <MarkdownRenderer content={content} />;
  };

  const tabsData = [
    { key: 'overview', label: 'Overview' },
    { key: 'process', label: 'Process' },
    { key: 'results', label: 'Results' },
    { key: 'challenges', label: 'Challenges' },
    { key: 'learnings', label: 'Learnings' },
  ];

  const handleTabChange = (
    event: React.SyntheticEvent,
    newValue: string
  ): void => {
    setActiveTab(newValue);
  };

  const heroImageData: ImageRenderAttributes = {
    ...generateImageSources(projectData.media.hero.relativePath, 'hero'),
    alt: projectData.media.hero.alt,
    caption: projectData.media.hero.caption,
    detailedCaption: projectData.media.hero.detailedCaption,
  };

  return (
    <ResponsiveContainer ref={containerRef}>
      {/* Polite announcement when browsing projects with preserved nav focus */}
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

      {/* Shared title = preferred focus on open; then tabs → media → links */}
      <HeroSection
        heroImage={heroImageData}
        heroSkeletonSrc={projectData.media.hero.relativePath}
        projectName={projectData.projectName}
        description={projectData.basics?.description}
        projectSubtitle={projectData.projectSubtitle}
      />

      <MobileContent
        activeTab={activeTab}
        data={projectData}
        renderContent={renderContent}
        tabs={tabsData}
        onTabChange={setActiveTab}
        status={projectData.metadata?.status}
        getStatusColor={getStatusColor}
      />

      <DesktopContent
        projectData={projectData}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        tabs={tabsData}
        renderContent={renderContent}
      />

      {/* Last in Tab order; visually first via .project-navigator order */}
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
    </ResponsiveContainer>
  );
};
