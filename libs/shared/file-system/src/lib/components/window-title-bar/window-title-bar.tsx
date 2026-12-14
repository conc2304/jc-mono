import { type MouseEvent, type ReactNode } from 'react';
import { Box, useTheme } from '@mui/material';

import { TitleBarName } from '@jc/ui-components';

import { useWindowManager } from '../../context';
import { WindowControls } from '../window-controls';
import { resolveWindowActionAppearance } from './resolve-window-action-appearance';

type WindowTitleBarProps = {
  isActive?: boolean;
  id: string;
  icon: ReactNode;
  title: string;
  onMouseDown: (e: MouseEvent, windowId: string) => void;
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
        <TitleBarName
          icon={icon}
          title={title}
          background={appearance.background}
          color={appearance.titleForeground}
          borderColor={appearance.titleBorderColor}
        />
        <Box
          className="TitleBar--actions"
          data-augmented-ui="border tl-2-clip-y tr-clip"
          onMouseDown={(e) => e.stopPropagation()}
          sx={{
            display: 'flex',
            alignItems: 'stretch',
            height: theme.mixins.window.titleBar.height,
            p: 0,
            overflow: 'hidden',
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

export { TitleBarName } from '@jc/ui-components';
