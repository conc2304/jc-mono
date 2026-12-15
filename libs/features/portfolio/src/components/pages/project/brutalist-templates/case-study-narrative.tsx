import React from 'react';
import { Box, Divider, Typography, useTheme } from '@mui/material';

import { MarkdownRenderer } from '@jc/ui-components';

import type { CaseStudySection } from './adapt-case-study-content';

export const CaseStudyNarrative: React.FC<{
  sections: CaseStudySection[];
}> = ({ sections }) => {
  const theme = useTheme();

  if (!sections.length) return null;

  return (
    <Box
      component="article"
      aria-label="Case study"
      sx={{
        maxWidth: '42rem',
        '& .markdown-body, & p, & li': {
          lineHeight: 1.7,
        },
      }}
    >
      {sections.map((section, index) => (
        <Box
          key={section.id}
          component="section"
          id={`case-study-${section.id}`}
          sx={{ mb: index === sections.length - 1 ? 0 : 6 }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 2,
              mb: 2,
            }}
          >
            <Typography
              component="span"
              variant="overline"
              sx={{
                color: theme.palette.primary.main,
                letterSpacing: 3,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {String(section.displayIndex).padStart(2, '0')}
            </Typography>
            <Typography
              component="h2"
              variant="h4"
              sx={{
                fontWeight: 700,
                color: theme.palette.primary.main,
              }}
            >
              {section.title}
            </Typography>
          </Box>
          <Divider
            sx={{
              mb: 3,
              borderColor: theme.palette.secondary.main,
              opacity: 0.6,
            }}
          />
          <MarkdownRenderer content={section.markdown} />
        </Box>
      ))}
    </Box>
  );
};
