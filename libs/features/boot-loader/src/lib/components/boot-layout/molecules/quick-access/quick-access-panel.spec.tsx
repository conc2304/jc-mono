import { ThemeProvider, createTheme } from '@mui/material';
import { fireEvent, render, screen } from '@testing-library/react';

import { QuickAccessPanel } from './quick-access-panel';

jest.mock('@jc/ui-components', () => ({
  AugmentedButton: ({
    children,
    component,
    href,
    target,
    rel,
    onClick,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
    onKeyDown,
    type,
    ...rest
  }: any) => {
    const Tag = component === 'a' ? 'a' : 'button';
    return (
      <Tag
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        type={Tag === 'button' ? type ?? 'button' : undefined}
        {...rest}
      >
        {children}
      </Tag>
    );
  },
}));

const theme = createTheme();

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
});

function renderPanel(
  props: Partial<React.ComponentProps<typeof QuickAccessPanel>> = {}
) {
  const requestInternal = jest.fn();
  const clearPending = jest.fn();

  const view = render(
    <ThemeProvider theme={theme}>
      <QuickAccessPanel
        isComplete={false}
        pendingId={null}
        requestInternal={requestInternal}
        clearPending={clearPending}
        {...props}
      />
    </ThemeProvider>
  );

  return { ...view, requestInternal, clearPending };
}

describe('QuickAccessPanel', () => {
  it('renders the default header and available destinations without About', () => {
    renderPanel();

    expect(
      screen.getByText(/QUICK ACCESS\s*\/\/\s*SELECT DESTINATION/)
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Projects' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'About Me' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Résumé' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')
    ).toBe('https://github.com/conc2304');
    expect(
      screen.getByRole('link', { name: 'LinkedIn' }).getAttribute('href')
    ).toBe('https://www.linkedin.com/in/jose-conchello/');
    expect(
      screen.getByRole('link', { name: 'Contact' }).getAttribute('href')
    ).toBe('mailto:jose.conchello@gmail.com');
  });

  it('requests an internal launch for Projects without navigating away for externals', () => {
    const { requestInternal } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Projects' }));
    expect(requestInternal).toHaveBeenCalledWith('projects', '/home/projects');

    fireEvent.click(screen.getByRole('link', { name: 'GitHub' }));
    expect(requestInternal).not.toHaveBeenCalledTimes(2);
  });

  it('prefers keyboard focus status copy over hover', () => {
    renderPanel();

    const projects = screen.getByRole('button', { name: 'Projects' });
    const resume = screen.getByRole('button', { name: 'Résumé' });

    fireEvent.mouseEnter(projects);
    expect(screen.getByText(/MOUNT PROJECT DIRECTORY/)).toBeTruthy();

    fireEvent.focus(resume);
    expect(screen.getByText(/ACCESS PERSONNEL RECORDS/)).toBeTruthy();

    fireEvent.blur(resume);
    expect(screen.getByText(/MOUNT PROJECT DIRECTORY/)).toBeTruthy();

    fireEvent.mouseLeave(projects);
    expect(screen.getByText(/SELECT DESTINATION/)).toBeTruthy();
  });

  it('marks the pending internal cell', () => {
    renderPanel({ pendingId: 'projects' });
    expect(
      screen.getByRole('button', { name: 'Projects' }).getAttribute('aria-busy')
    ).toBe('true');
  });
});
