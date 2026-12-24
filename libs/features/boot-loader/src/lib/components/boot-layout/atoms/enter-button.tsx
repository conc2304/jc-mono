// import { alpha } from '@mui/system';
import { useRef } from 'react';
import { ButtonProps, Typography } from '@mui/material';
import { Property } from 'csstype';
import { useNavigate } from 'react-router-dom';

import { AugmentedButton } from '@jc/ui-components';

// const url = '/gifs/art-flow-bg.gif';
// const urlStyle = `url("${url}") 50% 50% / 200% 200%;`;
// const gradientStyle = `linear-gradient(135deg, ${alpha('#fff', 0.2)}, ${alpha(
//   '#000',
//   0.2
// )})`;
// const bgStyle = `${gradientStyle}, ${urlStyle}`;

interface EnterButtonProps extends ButtonProps {
  fontSize?: Property.FontSize;
  /** Replaces the default `navigate('/home')` on a primary activation. */
  onEnter?: () => void;
}

export const EnterButton = ({
  fontSize,
  onEnter,
  ...buttonProps
}: EnterButtonProps) => {
  const navigate = useNavigate();
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef(false);
  const timerThreshold = 500;

  const clearPressTimer = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handlePressStart = () => {
    isLongPressRef.current = false;
    pressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      navigate('/led-controller');
    }, timerThreshold);
  };

  const handlePressEnd = () => {
    clearPressTimer();
  };

  const handlePressCancel = () => {
    clearPressTimer();
    isLongPressRef.current = false;
  };

  // Keyboard Enter/Space synthesize click (not mousedown/mouseup).
  // Route primary navigation through click so both pointer and keyboard work.
  // Ignore activations that originate from another focused control (e.g. Quick Access).
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    buttonProps.onClick?.(e);
    if (e.defaultPrevented) return;
    if (isLongPressRef.current) return;
    if (
      e.target instanceof Element &&
      e.currentTarget instanceof Element &&
      !e.currentTarget.contains(e.target)
    ) {
      return;
    }
    if (onEnter) onEnter();
    else navigate('/home');
  };

  return (
    <AugmentedButton
      variant="contained"
      shape="buttonRight"
      fullWidth
      size="large"
      sx={{
        flexGrow: 1,
        flexShrink: 0,
        height: '100%',
        '&[data-augmented-ui]': {
          '--aug-border-all': '2px',
        },
      }}
      {...buttonProps}
      onMouseDown={(e) => {
        buttonProps.onMouseDown?.(e);
        handlePressStart();
      }}
      onMouseUp={(e) => {
        buttonProps.onMouseUp?.(e);
        handlePressEnd();
      }}
      onMouseLeave={(e) => {
        buttonProps.onMouseLeave?.(e);
        handlePressCancel();
      }}
      onTouchStart={(e) => {
        buttonProps.onTouchStart?.(e);
        handlePressStart();
      }}
      onTouchEnd={(e) => {
        buttonProps.onTouchEnd?.(e);
        handlePressEnd();
      }}
      onTouchCancel={(e) => {
        buttonProps.onTouchCancel?.(e);
        handlePressCancel();
      }}
      onClick={handleClick}
    >
      <Typography
        variant="h1"
        color="background.paper"
        fontSize={fontSize}
        sx={{
          '&.MuiTypography-root': {
            fontSize: fontSize,
            letterSpacing: '0.75rem',
          },
        }}
      >
        ENTER
      </Typography>
    </AugmentedButton>
  );
};
