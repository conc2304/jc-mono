import { ReactNode } from 'react';
import { Box, Typography, useTheme } from '@mui/material';

import { useWindowManager } from '../../context';
import { WindowControls } from '../window-controls';
import { resolveWindowActionAppearance } from './resolve-window-action-appearance';

type WindowTitleBarProps = {
  isActive?: boolean;
  id: string;
  icon: ReactNode;
  title: string;
  onMouseDown: (e: React.MouseEvent<HTMLElement>, windowId: string) => void;
  windowMaximized: boolean;
  windowDocked?: 'left' | 'right' | null;
};

export const WindowTitleBar = ({
  isActive = false,
  id,
  icon,
  title,
  windowMaximized,
  windowDocked = null,
}: WindowTitleBarProps) => {
  const { handleWindowMouseDown } = useWindowManager();
  const theme = useTheme();
  const appearance = resolveWindowActionAppearance(theme, isActive);

  return (
    <Box className="TitleBar--root" sx={{ m: 0 }}>
      <Box
        className="Titlebar--move-handler"
        onMouseDown={(e) => handleWindowMouseDown(e, id)}
        draggable={true}
        sx={{
          cursor: 'move',
          m: 0,
          display: 'flex',
          alignItems: 'end',
          justifyContent: 'space-between',
          position: 'relative',
        }}
      >
        <Box
          className="TitleBar--name"
          data-augmented-ui="border tr-2-clip-y tl-clip"
          sx={{
            display: 'flex',
            alignItems: 'center',
            height: theme.mixins.window.titleBar.height,
            justifyContent: 'center',
            maxWidth: 0.6,
            ml: 2,
            pt: 0.5,
            pl: 1.5,
            pr: 2.5,
            background: appearance.background,
            backdropFilter: 'blur(4px)',
            color: appearance.titleForeground,

            '&[data-augmented-ui]': {
              '--aug-tr': '5px',
              '--aug-tl': '5px',
              '--aug-bl': '5px',
              '--aug-br': '5px',
              '--aug-border-all': '2px',
              '--aug-border-bottom': '-2px',
              '--aug-border-bg': appearance.titleBorderColor,
            },
          }}
        >
          {icon}
          <Typography
            variant="h3"
            component="span"
            sx={{
              ml: 1,
              display: '-webkit-box',
              WebkitLineClamp: 1,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              wordBreak: 'break-word',
            }}
          >
            {title}
          </Typography>
        </Box>
        <Box
          className="TitleBar--actions"
          data-augmented-ui="border tl-2-clip-y tr-clip"
          sx={{
            display: 'flex',
            alignItems: 'center',
            height: theme.mixins.window.titleBar.height,
            pt: 0.5,
            pr: 0.5,
            pl: 1,
            transition: theme.transitions.create(['background']),
            background: appearance.background,
            backdropFilter: 'blur(4px)',

            '&[data-augmented-ui]': {
              '--aug-tr': '5px',
              '--aug-tl': '5px',
              '--aug-bl': '5px',
              '--aug-br': '5px',
              '--aug-border-all': '2px',
              '--aug-border-bottom': '-2px',
              '--aug-border-bg': appearance.actionsBorderColor,
            },
          }}
        >
          <WindowControls
            id={id}
            appearance={appearance}
            windowMaximized={windowMaximized}
            windowDocked={windowDocked}
          />
        </Box>
      </Box>
    </Box>
  );
};
