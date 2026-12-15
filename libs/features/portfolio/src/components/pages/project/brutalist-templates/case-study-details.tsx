import React from 'react';
import {
  Box,
  Chip,
  Link,
  Paper,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { People } from '@mui/icons-material';

import type { ProjectSidebarModel } from './build-project-sidebar-model';

export const CaseStudyDetails: React.FC<{
  model: ProjectSidebarModel;
  compact?: boolean;
}> = ({ model, compact = false }) => {
  const theme = useTheme();
  const { details, technologies, collaborators, teamLabel } = model;
  const hasDetails = details.length > 0;
  const hasTech = technologies.length > 0;
  const hasTeam = collaborators.length > 0;

  if (!hasDetails && !hasTech && !hasTeam) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {hasDetails && (
        <Paper
          component="section"
          aria-label="Project details"
          sx={{
            backgroundColor: alpha(theme.palette.background.paper, 0.3),
            border: `1px solid ${theme.palette.secondary.main}`,
            p: compact ? 2 : 3,
          }}
        >
          <Typography variant={compact ? 'subtitle2' : 'h6'} sx={{ mb: 1.5 }}>
            Details
          </Typography>
          {details.map((item) => (
            <Box key={item.id} sx={{ mb: 1.5 }}>
              <Typography
                variant="caption"
                sx={{
                  textTransform: 'uppercase',
                  letterSpacing: 2,
                  color: theme.palette.getInvertedMode('secondary'),
                }}
              >
                {item.label}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  // Role/context can be long — don't force capitalize
                  textTransform:
                    item.id === 'role' || item.id === 'context'
                      ? 'none'
                      : 'capitalize',
                }}
              >
                {item.href ? (
                  <Link
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ color: 'inherit' }}
                  >
                    {item.value}
                  </Link>
                ) : (
                  item.value
                )}
              </Typography>
            </Box>
          ))}
        </Paper>
      )}

      {hasTeam && (
        <Paper
          component="section"
          aria-label="Collaborators"
          sx={{
            backgroundColor: alpha(theme.palette.background.paper, 0.3),
            border: `1px solid ${theme.palette.secondary.main}`,
            p: compact ? 2 : 3,
          }}
        >
          <Typography variant={compact ? 'subtitle2' : 'h6'} sx={{ mb: 1.5 }}>
            {teamLabel}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {collaborators.map((collaborator, index) => (
              <Box
                key={`${collaborator.name}-${index}`}
                sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
              >
                <People
                  sx={{
                    fontSize: 16,
                    color: theme.palette.secondary[theme.palette.mode],
                  }}
                />
                <Box>
                  {collaborator.url ? (
                    <Link
                      href={collaborator.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        color: theme.palette.getInvertedMode('secondary'),
                      }}
                    >
                      {collaborator.name}
                    </Link>
                  ) : (
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        color: theme.palette.getInvertedMode('secondary'),
                      }}
                    >
                      {collaborator.name}
                    </Typography>
                  )}
                  {collaborator.role && (
                    <Typography
                      variant="caption"
                      sx={{
                        color: theme.palette.text.secondary,
                        display: 'block',
                      }}
                    >
                      {collaborator.role}
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}
          </Box>
        </Paper>
      )}

      {hasTech && (
        <Paper
          component="section"
          aria-label="Technologies"
          sx={{
            backgroundColor: alpha(theme.palette.background.paper, 0.3),
            border: `1px solid ${theme.palette.secondary.main}`,
            p: compact ? 2 : 3,
          }}
        >
          <Typography variant={compact ? 'subtitle2' : 'h6'} sx={{ mb: 1.5 }}>
            Technologies
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {technologies.map((tech) => (
              <Chip
                key={tech}
                label={tech}
                sx={{
                  backgroundColor: theme.palette.getInvertedMode('secondary'),
                  color: theme.palette.getContrastText(
                    theme.palette.getInvertedMode('secondary')
                  ),
                  border: `1px solid ${
                    theme.palette.secondary[theme.palette.mode]
                  }`,
                }}
              />
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
};
