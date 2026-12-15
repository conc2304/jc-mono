import React from 'react';
import {
  Box,
  Link,
  Paper,
  Typography,
  alpha,
  styled,
  useTheme,
} from '@mui/material';
import { Cases, GitHub, Link as LinkIcon, Preview } from '@mui/icons-material';

import type { ProjectResourceLink } from './build-project-sidebar-model';

const LinkStyled = styled(Link)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  color: theme.palette.getInvertedMode('info'),
  textDecoration: 'none',
  '&:hover': { color: theme.palette.info.main },
}));

function ResourceIcon({ kind }: { kind: ProjectResourceLink['kind'] }) {
  if (kind === 'demo') return <Preview fontSize="small" />;
  if (kind === 'source') return <GitHub fontSize="small" />;
  if (kind === 'additional') return <Cases fontSize="small" />;
  return <LinkIcon fontSize="small" />;
}

export const CaseStudyResources: React.FC<{
  resources: ProjectResourceLink[];
  compact?: boolean;
}> = ({ resources, compact = false }) => {
  const theme = useTheme();

  if (!resources.length) return null;

  return (
    <Paper
      component="section"
      aria-label="Project resources"
      sx={{
        backgroundColor: alpha(theme.palette.background.paper, 0.3),
        border: `1px solid ${theme.palette.secondary.main}`,
        p: compact ? 2 : 3,
      }}
    >
      <Typography variant={compact ? 'subtitle2' : 'h6'} sx={{ mb: 1.5 }}>
        Resources
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {resources.map((resource) => (
          <LinkStyled
            key={resource.id}
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ResourceIcon kind={resource.kind} />
            <Typography variant="body2">{resource.label}</Typography>
          </LinkStyled>
        ))}
      </Box>
    </Paper>
  );
};
