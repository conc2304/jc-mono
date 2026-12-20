import { describe, expect, it, vi } from 'vitest';

import { createInitialState } from './engine/step';
import { createLabAnalytics } from './lab-analytics';

const setup = () => {
  const track = vi.fn();
  return { track, analytics: createLabAnalytics(track) };
};

describe('createLabAnalytics', () => {
  it('reports the first command once and each verb on first use, never the typed text', () => {
    const { track, analytics } = setup();
    [
      'scan rings',
      'scan thessaly',
      '  ',
      'tune 4.2',
      'my secret phrase',
    ].forEach((t) => analytics.command(t));
    expect(track.mock.calls).toEqual([
      ['lab_milestone', { milestone: 'first_command', command_count: 1 }],
      ['lab_command_first_use', { verb: 'scan', command_count: 1 }],
      ['lab_command_first_use', { verb: 'tune', command_count: 3 }],
      ['lab_command_first_use', { verb: 'unknown', command_count: 4 }],
    ]);
    expect(JSON.stringify(track.mock.calls)).not.toContain('secret');
  });

  it('turns engine events into one-off milestones, curios and exits', () => {
    const { track, analytics } = setup();
    const state = createInitialState(0, false, ['shard']);
    analytics.command('lock');
    track.mockClear();
    analytics.event({ type: 'lock', fragment: 'halcyon' }, state);
    analytics.event({ type: 'jump', from: 'halcyon', to: 'vesper' }, state);
    analytics.event({ type: 'jump', from: 'vesper', to: 'halcyon' }, state);
    analytics.event({ type: 'jump', from: 'halcyon', to: 'vesper' }, state);
    analytics.event({ type: 'curio', id: 'shard' }, state);
    analytics.event({ type: 'scan', body: 'rings', found: false }, state);
    analytics.event({ type: 'exit' }, state);
    expect(track.mock.calls).toEqual([
      ['lab_milestone', { milestone: 'fragment_halcyon', command_count: 1 }],
      ['lab_milestone', { milestone: 'arrive_vesper', command_count: 1 }],
      ['lab_milestone', { milestone: 'arrive_halcyon', command_count: 1 }],
      ['lab_curio', { curio: 'shard', curio_total: 1 }],
      [
        'lab_exit',
        {
          method: 'command',
          system: 'halcyon',
          command_count: 1,
          curio_total: 1,
        },
      ],
    ]);
  });
});
