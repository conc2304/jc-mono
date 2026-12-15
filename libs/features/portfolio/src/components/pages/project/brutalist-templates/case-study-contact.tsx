import React from 'react';
import { Link, Paper, Typography, alpha, useTheme } from '@mui/material';

import { ResumeData } from '../../../../data/resume';

export type CaseStudyContactProps = {
  /** When false, panel is omitted (missing destination). */
  available?: boolean;
};

export const CaseStudyContact: React.FC<CaseStudyContactProps> = ({
  available = true,
}) => {
  const theme = useTheme();
  const email = ResumeData.contactInfo?.email?.trim();

  if (!available || !email) {
    return null;
  }

  const href = `mailto:${email}`;

  return (
    <Paper
      component="aside"
      aria-label="Contact"
      sx={{
        mt: 2,
        p: 3,
        backgroundColor: alpha(theme.palette.background.paper, 0.35),
        border: `1px solid ${theme.palette.secondary.main}`,
      }}
    >
      <Typography
        variant="h6"
        sx={{ mb: 1.5, color: theme.palette.text.primary }}
      >
        Interested in working together?
      </Typography>
      <Link
        href={href}
        underline="hover"
        sx={{
          color: theme.palette.getInvertedMode('info'),
          fontWeight: 600,
          '&:hover': { color: theme.palette.info.main },
        }}
      >
        Get in touch ↗
      </Link>
    </Paper>
  );
};

/** Resolves whether the contact CTA can render. */
export function resolveCaseStudyContactDestination(): {
  available: boolean;
  href: string | null;
} {
  const email = ResumeData.contactInfo?.email?.trim();
  if (!email) return { available: false, href: null };
  return { available: true, href: `mailto:${email}` };
}
