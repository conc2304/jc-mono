import { ReactNode } from 'react';
import { Box, SxProps, Theme, Typography, useTheme } from '@mui/material';

export type TitleBarNameProps = {
  title: ReactNode;
  icon?: ReactNode;
  borderColor: string;
  background: string;
  color: string;
  /**
   * Window title-bar tab layout (height, maxWidth, left margin).
   * Set false for in-panel section labels.
   */
  asWindowTab?: boolean;
  className?: string;
  sx?: SxProps<Theme>;
};

/**
 * Augmented title chip used by window title bars (`TitleBar--name`)
 * and reusable for panel section headers.
 */
export const TitleBarName = ({
  title,
  icon,
  borderColor,
  background,
  color,
  asWindowTab = true,
  className,
  sx,
}: TitleBarNameProps) => {
  const theme = useTheme();

  return (
    <Box
      className={['TitleBar--name', className].filter(Boolean).join(' ')}
      data-augmented-ui="border tr-2-clip-y tl-clip"
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: theme.mixins.window.titleBar.height,
          pt: 0.5,
          pl: 1.5,
          pr: 2.5,
          background,
          // Window tabs sit over moving chrome and use blur; panel tabs match
          // their paper card fill and should stay opaque.
          backdropFilter: asWindowTab ? 'blur(4px)' : 'none',
          color,
          ...(asWindowTab
            ? {
                maxWidth: 0.6,
                ml: 2,
              }
            : {
                maxWidth: '100%',
                ml: 0,
                width: 'fit-content',
              }),
          '&[data-augmented-ui]': {
            '--aug-tr': '5px',
            '--aug-tl': '5px',
            '--aug-bl': '5px',
            '--aug-br': '5px',
            '--aug-border-all': '2px',
            '--aug-border-bottom': '-2px',
            '--aug-border-bg': borderColor,
          },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {icon}
      <Typography
        variant="h3"
        component="span"
        sx={{
          ml: icon ? 1 : 0,
          display: '-webkit-box',
          WebkitLineClamp: 1,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          wordBreak: 'break-word',
          fontWeight: 'bold',
          letterSpacing: '2px',
          textTransform: 'uppercase',
        }}
      >
        {title}
      </Typography>
    </Box>
  );
};
