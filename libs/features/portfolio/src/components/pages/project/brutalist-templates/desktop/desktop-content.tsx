import React from 'react';
import { Container, Grid } from '@mui/material';

import { DesktopMainContent } from './desktop-main-content';
import { DesktopSidebar } from './desktop-sidebar';
import { ProjectData } from '../../types';

interface TabData {
  key: string;
  label: string;
}

interface DesktopContentProps {
  projectData: ProjectData;
  activeTab: string;
  onTabChange: (event: React.SyntheticEvent, newValue: string) => void;
  tabs: TabData[];
  renderContent: (content?: string | string[]) => React.ReactNode;
}

export const DesktopContent: React.FC<DesktopContentProps> = ({
  projectData,
  activeTab,
  onTabChange,
  tabs,
  renderContent,
}) => {
  return (
    <Container maxWidth="xl" className="desktop-layout" sx={{ py: 4 }}>
      {/* DOM/tab order: tabs + media, then links. Visual: sidebar left via order */}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, lg: 9 }} sx={{ order: { xs: 1, lg: 2 } }}>
          <DesktopMainContent
            projectData={projectData}
            activeTab={activeTab}
            onTabChange={onTabChange}
            tabs={tabs}
            renderContent={renderContent}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 3 }} sx={{ order: { xs: 2, lg: 1 } }}>
          <DesktopSidebar data={projectData} />
        </Grid>
      </Grid>
    </Container>
  );
};
