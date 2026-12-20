import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CurioHold } from './curio-hold';
import { CURIOS } from '../engine/content';
import { createInitialState } from '../engine/step';

vi.mock('./curio-models', () => ({ CurioStage: { create: () => null } }));

describe('CurioHold', () => {
  afterEach(cleanup);

  it('shows an empty hold without hinting at what is missing', () => {
    render(<CurioHold state={createInitialState(0)} reducedMotion />);
    expect(screen.getByText('0 / 5 curios')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Uncharted' })).toHaveLength(
      5
    );
    expect(screen.getByRole('status').textContent).toMatch(/hold is empty/i);
    expect(screen.queryByText(CURIOS.cog.name)).toBeNull();
  });

  it('lists found curios, shows the latest one, and falls back to glyphs without WebGL', () => {
    render(
      <CurioHold
        state={createInitialState(0, false, ['shard', 'holotape'])}
        reducedMotion
      />
    );
    expect(screen.getByText('2 / 5 curios')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      CURIOS.holotape.name
    );
    expect(
      screen
        .getByRole('button', { name: CURIOS.shard.name })
        .querySelector('svg')
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: CURIOS.shard.name }));
    expect(screen.getByRole('status').textContent).toContain(CURIOS.shard.lore);
    fireEvent.click(screen.getAllByRole('button', { name: 'Uncharted' })[0]);
    expect(screen.getByRole('status').textContent).toMatch(/uncharted/i);
  });
});
