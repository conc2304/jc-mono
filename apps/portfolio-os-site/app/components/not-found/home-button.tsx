import type { MouseEvent } from 'react';
import { Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AugmentedButton } from '@jc/ui-components';

import type { NotFoundTokens } from './not-found-tokens';

export const HOME_PATH = '/home';
export const SECRET_PATH = '/lab';

const labelSx = {
  fontSize: 'inherit',
  lineHeight: 'inherit',
  color: 'inherit',
};

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

interface HomeButtonProps {
  tokens: NotFoundTokens;
  to?: string;
  label?: string;
  icon?: string;
  iconPosition?: 'start' | 'end';
  /** Both variants keep the shared rainbow-swipe augmented border. */
  variant?: 'contained' | 'outlined';
  sx?: object;
  /** Fires on every click, including modified clicks the browser handles itself. */
  onActivate?: () => void;
}

export const HomeButton = ({
  tokens,
  to = HOME_PATH,
  label = 'Go home',
  icon = '←',
  iconPosition = 'start',
  variant = 'contained',
  sx,
  onActivate,
}: HomeButtonProps) => {
  const navigate = useNavigate();
  const contained = variant === 'contained';

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onActivate?.();
    if (event.defaultPrevented || !isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate(to);
  };

  const iconNode = (
    <Typography component="span" variant="h3" aria-hidden="true" sx={labelSx}>
      {icon}
    </Typography>
  );

  return (
    <AugmentedButton
      href={to}
      onClick={handleClick}
      variant={variant}
      disableRipple
      disableFocusRipple
      disableElevation
      // `&&` matches the specificity of the theme's MuiButton/MuiButtonBase overrides.
      sx={{
        '&&': {
          width: '100%',
          minWidth: 0,
          minHeight: 48,
          px: 3,
          py: 'clamp(6px, 1.2vh, 14px)',
          gap: '0.4em',
          fontSize: 'clamp(1.15rem, min(4.4cqi, 4.6vh), 2.6rem)',
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          // The theme's contained gradient isn't contrast-checked against the label; use the token fill.
          backgroundImage: 'none',
          backgroundColor: contained ? tokens.accent : tokens.panel,
          color: contained ? tokens.accentInk : tokens.ink,
          border: 'none',
        },
        '&&[data-augmented-ui]': {
          '--aug-tl': '8px',
          '--aug-tr': '8px',
          '--aug-bl': '8px',
          '--aug-br': '8px',
        },
        '&&:hover': {
          backgroundImage: 'none',
          backgroundColor: tokens.accentHover,
          color: tokens.accentHoverInk,
        },
        '&&:active': {
          backgroundImage: 'none',
          backgroundColor: tokens.accentPressed,
          color: tokens.accentPressedInk,
        },
        // The augmented clip-path would cut an outside ring, so the indicator sits inside the shape.
        '&&.Mui-focusVisible, &&:focus-visible': {
          outline: '3px solid currentColor',
          outlineOffset: -7,
        },
        ...sx,
      }}
    >
      {iconPosition === 'start' && iconNode}
      <Typography component="span" variant="h3" sx={labelSx}>
        {label}
      </Typography>
      {iconPosition === 'end' && iconNode}
    </AugmentedButton>
  );
};
