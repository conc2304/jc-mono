import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Terminal } from './terminal';

import type { LogLine } from '../engine/types';

const log: LogLine[] = [
  { id: 0, kind: 'narration', text: 'You wake. Type `help`.' },
  { id: 1, kind: 'error', text: 'Nope.' },
];

const setup = (complete = (_: string) => [] as string[]) => {
  const onSubmit = vi.fn();
  render(
    <Terminal
      log={log}
      chips={['scan rings', 'look']}
      complete={complete}
      onSubmit={onSubmit}
    />
  );
  return {
    onSubmit,
    input: screen.getByRole('textbox', { name: 'Command' }) as HTMLInputElement,
  };
};

describe('Terminal', () => {
  afterEach(cleanup);

  it('renders the log in a live region with inline code', () => {
    setup();
    const region = screen.getByRole('log', { name: 'Ship log' });
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.querySelector('code')?.textContent).toBe('help');
  });

  it('submits typed commands and clears the prompt', () => {
    const { onSubmit, input } = setup();
    fireEvent.change(input, { target: { value: '  scan thessaly ' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(onSubmit).toHaveBeenCalledWith('scan thessaly');
    expect(input.value).toBe('');
  });

  it('submits chips as commands', () => {
    const { onSubmit } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'scan rings' }));
    expect(onSubmit).toHaveBeenCalledWith('scan rings');
  });

  it('cycles Tab completions and walks history with the arrow keys', () => {
    const { input } = setup((partial) =>
      ['scan rings', 'scope'].filter((c) => c.startsWith(partial))
    );
    fireEvent.change(input, { target: { value: 'sc' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('scan rings');
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('scope');
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('scan rings');

    fireEvent.submit(input.closest('form') as HTMLFormElement);
    fireEvent.change(input, { target: { value: 'look' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('look');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('scan rings');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('look');
  });
});
