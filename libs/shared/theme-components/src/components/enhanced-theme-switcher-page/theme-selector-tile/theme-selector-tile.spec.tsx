import React from 'react';
import { createTheme, ThemeProvider } from '@mui/material';
import { fireEvent, render, screen } from '@testing-library/react';

import type { EnhancedThemeOption } from '@jc/themes';

import { clearCandidateThemeCache } from './resolve-candidate-theme';
import { ThemeSelectorTile } from './theme-selector-tile';

jest.mock('@jc/ui-components', () => {
  const ReactActual = jest.requireActual('react') as typeof React;
  return {
    AugmentedButton: ReactActual.forwardRef(function MockAugmentedButton(
      props: {
        children?: React.ReactNode;
        onClick?: (event: React.MouseEvent) => void;
        className?: string;
        'aria-pressed'?: boolean | 'true' | 'false';
        'aria-label'?: string;
        [key: string]: unknown;
      },
      ref: React.Ref<unknown>
    ) {
      const {
        children,
        onClick,
        className,
        'aria-pressed': ariaPressed,
        'aria-label': ariaLabel,
        ...rest
      } = props;
      const dataAttrs: Record<string, string> = {
        'data-augmented-ui':
          (props['data-augmented-ui'] as string) ||
          'tl-clip tr-clip br-2-clip-x bl-clip border',
      };
      for (const [key, value] of Object.entries(rest)) {
        if (key.startsWith('data-') && value != null) {
          dataAttrs[key] = String(value);
        }
      }
      return (
        <button
          ref={ref as React.RefObject<null>}
          type="button"
          className={className}
          aria-pressed={ariaPressed}
          aria-label={ariaLabel}
          onClick={onClick}
          {...dataAttrs}
        >
          {children}
        </button>
      );
    }),
  };
});

const oceanDepth: EnhancedThemeOption = {
  id: 'ocean-depth',
  name: 'Ocean Depth',
  description: 'Deep ocean theme',
  category: 'minimal',
  supportsLight: true,
  supportsDark: true,
  lightPalette: {
    mode: 'light',
    primary: { main: '#FF5722' },
    secondary: { main: '#00BCD4' },
    background: { default: '#00ACC1', paper: '#26C6DA' },
    text: { primary: '#FFFFFF', secondary: '#E0F2F1' },
  },
  darkPalette: {
    mode: 'dark',
    primary: { main: '#FF7043' },
    secondary: { main: '#40E0D0' },
    background: { default: '#006064', paper: '#00838F' },
    text: { primary: '#E0F2F1', secondary: '#B2DFDB' },
  },
};

const parentTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#00ff00' },
    warning: { main: '#ffcc00' },
    info: { main: '#3399ff' },
    error: { main: '#ff0040' },
    background: { default: '#000000', paper: '#111111' },
  },
});

function renderTile(
  props: Partial<React.ComponentProps<typeof ThemeSelectorTile>> = {}
) {
  const onSelect = props.onSelect ?? jest.fn();
  const result = render(
    <ThemeProvider theme={parentTheme}>
      <ThemeSelectorTile
        themeOption={oceanDepth}
        selected={false}
        resolvedMode="dark"
        onSelect={onSelect}
        {...props}
      />
    </ThemeProvider>
  );
  return { ...result, onSelect };
}

describe('ThemeSelectorTile', () => {
  beforeEach(() => {
    clearCandidateThemeCache();
  });

  it('renders candidate name and paints button face/border from candidate palette', () => {
    renderTile({ resolvedMode: 'dark' });

    const button = screen.getByRole('button', {
      name: /Select theme Ocean Depth/i,
    });
    expect(button).toBeTruthy();
    expect(button.getAttribute('data-augmented-ui')).toContain('br-2-clip-x');
    expect(button.getAttribute('data-candidate-primary')?.toLowerCase()).toBe(
      '#ff7043'
    );
    expect(button.getAttribute('data-candidate-paper')?.toLowerCase()).toBe(
      '#00838f'
    );
    expect(button.getAttribute('data-candidate-text')?.toLowerCase()).toBe(
      '#e0f2f1'
    );
    expect(screen.getByText('Ocean Depth')).toBeTruthy();
  });

  it('keeps candidate preview independent of the parent theme primary', () => {
    renderTile({ resolvedMode: 'dark' });
    const button = screen.getByRole('button', {
      name: /Select theme Ocean Depth/i,
    });

    // Parent primary (#00ff00) must not drive the preview paint tokens.
    expect(button.getAttribute('data-candidate-primary')?.toLowerCase()).toBe(
      '#ff7043'
    );
    expect(button.getAttribute('data-candidate-paper')?.toLowerCase()).toBe(
      '#00838f'
    );
    expect(parentTheme.palette.primary.main.toLowerCase()).toBe('#00ff00');
  });

  it('refreshes candidate tokens when mode changes', () => {
    const { rerender } = renderTile({ resolvedMode: 'dark' });

    rerender(
      <ThemeProvider theme={parentTheme}>
        <ThemeSelectorTile
          themeOption={oceanDepth}
          selected={false}
          resolvedMode="light"
          onSelect={jest.fn()}
        />
      </ThemeProvider>
    );

    const button = screen.getByRole('button', {
      name: /Select theme Ocean Depth/i,
    });
    expect(button.getAttribute('data-candidate-primary')?.toLowerCase()).toBe(
      '#ff5722'
    );
    expect(button.getAttribute('data-candidate-paper')?.toLowerCase()).toBe(
      '#26c6da'
    );
  });

  it('invokes selection once per activation and exposes aria-pressed', () => {
    const onSelect = jest.fn();
    renderTile({ selected: true, onSelect });

    const button = screen.getByRole('button', {
      name: /Select theme Ocean Depth/i,
    });
    expect(button.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('ocean-depth');
  });

  it('renders palette swatches and a clipped selection chrome frame', () => {
    const { container } = renderTile({ selected: true });

    const chrome = container.querySelector('.ThemeSelectorTile--chrome');
    expect(chrome?.getAttribute('data-augmented-ui')).toContain('br-2-clip-x');
    expect(chrome?.getAttribute('data-augmented-ui')).toContain('border');
    expect(
      screen
        .getByRole('button', { name: /Select theme Ocean Depth/i })
        .getAttribute('data-augmented-ui')
    ).toContain('br-2-clip-x');

    const swatches = container.querySelectorAll(
      '.ThemeSelectorTile--swatches > *'
    );
    expect(swatches.length).toBeGreaterThanOrEqual(2);
  });

  it('does not nest interactive controls inside the preview button', () => {
    const onDelete = jest.fn();
    const customTheme: EnhancedThemeOption = {
      ...oceanDepth,
      id: 'custom-1',
      name: 'Custom Theme',
      category: 'custom',
    };

    renderTile({
      themeOption: customTheme,
      onDelete,
    });

    const preview = screen.getByRole('button', {
      name: /Select theme Custom Theme/i,
    });
    const deleteBtn = screen.getByRole('button', {
      name: /Delete Custom Theme/i,
    });

    expect(preview.contains(deleteBtn)).toBe(false);

    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith('custom-1', 'Custom Theme');
  });
});
