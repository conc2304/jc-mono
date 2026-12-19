import { createTheme } from '@mui/material/styles';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { HomeButton } from './home-button';
import { resolveNotFoundTokens } from './not-found-tokens';

const tokens = resolveNotFoundTokens(createTheme());

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

// Declarative router: the data router's navigate() trips jsdom's AbortSignal check.
const renderAt = () =>
  render(
    <MemoryRouter initialEntries={['/nope']}>
      <Location />
      <Routes>
        <Route path="/home" element={<p>Home screen</p>} />
        <Route path="*" element={<HomeButton tokens={tokens} />} />
      </Routes>
    </MemoryRouter>
  );

/** Records whether the app handled the click, then stops jsdom attempting a real navigation. */
const clickAndReportPrevented = (
  element: Element,
  init?: Parameters<typeof fireEvent.click>[1]
) => {
  let prevented = false;
  const record = (event: Event) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener('click', record);
  fireEvent.click(element, init);
  document.removeEventListener('click', record);
  return prevented;
};

describe('HomeButton', () => {
  afterEach(cleanup);

  it('is a real link to /home with a single accessible name', () => {
    renderAt();
    const link = screen.getByRole('link', { name: 'Go home' });
    expect(link.getAttribute('href')).toBe('/home');
  });

  it('navigates client-side on a plain click', async () => {
    renderAt();
    const prevented = clickAndReportPrevented(
      screen.getByRole('link', { name: 'Go home' })
    );
    expect(prevented).toBe(true);
    expect(await screen.findByText('Home screen')).toBeTruthy();
    expect(screen.getByTestId('location').textContent).toBe('/home');
  });

  it('leaves modified clicks to the browser', () => {
    renderAt();
    const prevented = clickAndReportPrevented(
      screen.getByRole('link', { name: 'Go home' }),
      { metaKey: true }
    );
    expect(prevented).toBe(false);
    expect(screen.getByTestId('location').textContent).toBe('/nope');
  });
});
