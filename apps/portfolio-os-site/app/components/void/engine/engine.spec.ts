import { describe, expect, it } from 'vitest';

import { completions, parse, suggest } from './parser';
import {
  LOCK_CLARITY,
  PULSAR_PERIOD_MS,
  bandOf,
  chordError,
  clarity,
  isHarmonic,
  isQuiet,
  roundTuning,
} from './signal';
import { createInitialState, currentClarity, objective, step } from './step';

import type { GameEvent, GameState } from './types';

const QUIET_OFFSET = PULSAR_PERIOD_MS * 0.7;
const LOUD_OFFSET = PULSAR_PERIOD_MS * 0.1;

/** Runs commands in order at time `now`, returning the final state and every event. */
const play = (state: GameState, commands: string[], now = 0) => {
  const events: GameEvent[] = [];
  let s = state;
  for (const command of commands) {
    const result = step(s, command, { now });
    s = result.state;
    events.push(...result.events);
  }
  return { state: s, events };
};

const lastText = (s: GameState) => s.log[s.log.length - 1].text;

describe('parser', () => {
  it('maps synonyms and strips articles', () => {
    expect(parse('Examine the rings')).toEqual({
      verb: 'scan',
      word: 'examine',
      rest: 'rings',
    });
    expect(parse('warp to Vesper Drift!')).toEqual({
      verb: 'jump',
      word: 'warp',
      rest: 'vesper drift',
    });
    expect(parse('x thessaly')).toMatchObject({
      verb: 'scan',
      rest: 'thessaly',
    });
    expect(parse('tune 4.2')).toMatchObject({ verb: 'tune', rest: '4.2' });
    expect(parse('dance')).toMatchObject({ verb: null, word: 'dance' });
  });

  it('suggests contextual next steps and completes partial input', () => {
    const s = createInitialState(0);
    expect(suggest(s)).toEqual([
      'scan halcyon',
      'scan thessaly',
      'scan rings',
      'look',
      'hint',
    ]);
    expect(completions(s, 'sc')).toEqual(
      expect.arrayContaining(['scan rings', 'scope'])
    );
    expect(completions(s, 'scan r')).toEqual(['scan rings']);
  });
});

describe('signal maths', () => {
  const signal = { target: 4.2, harmonics: [1], noise: 0 };

  it('peaks at the target and falls off with tuning error', () => {
    expect(clarity(4.2, signal, [])).toBeCloseTo(1);
    expect(clarity(4.1, signal, [])).toBeLessThan(LOCK_CLARITY);
    expect(clarity(3, signal, [])).toBeLessThan(0.01);
  });

  it('caps clarity under interference until its band is filtered, and zeroes it when the target band is cut', () => {
    const noisy = { ...signal, interference: { freq: 7.4, amp: 1 } };
    expect(clarity(4.2, noisy, [])).toBeLessThan(LOCK_CLARITY);
    expect(clarity(4.2, noisy, ['high'])).toBeCloseTo(1);
    expect(clarity(4.2, noisy, ['mid'])).toBe(0);
    expect(bandOf(7.4)).toBe('high');
  });

  it('rounds tuning to the 0.1 grid within range', () => {
    expect(roundTuning(4.249)).toBe(4.2);
    expect(roundTuning(99)).toBe(9);
    expect(roundTuning(-3)).toBe(1);
  });

  it('accepts a 4:5:6 chord within 2%', () => {
    expect(isHarmonic([4, 5, 6])).toBe(true);
    expect(isHarmonic([6.9, 4.6, 5.8])).toBe(true);
    expect(isHarmonic([4.6, 4.9, 6.6])).toBe(false);
    expect(chordError([4, 5, 6])).toBe(0);
  });

  it('marks the quiet window of the pulsar period', () => {
    expect(isQuiet(QUIET_OFFSET, 0)).toBe(true);
    expect(isQuiet(LOUD_OFFSET, 0)).toBe(false);
    expect(isQuiet(PULSAR_PERIOD_MS * 5 + QUIET_OFFSET, 0)).toBe(true);
  });
});

describe('game', () => {
  it('plays the golden path from Halcyon to the Choir ending', () => {
    let { state, events } = play(createInitialState(0), [
      'look',
      'scan rings',
      'tune 4.2',
      'lock',
      'jump vesper',
      'scan hollow',
      'filter high',
      'tune 4.8',
      'lock',
      'jump orrery',
      'scan orrery',
      'tune 6',
      'lock',
    ]);
    expect(state.system).toBe('orrery');
    expect(state.revealed).toEqual(['halcyon', 'vesper', 'orrery', 'choir']);
    expect(events.filter((e) => e.type === 'lock')).toHaveLength(3);

    ({ state, events } = play(state, ['jump choir'], QUIET_OFFSET));
    expect(state.system).toBe('choir');
    expect(events).toContainEqual({
      type: 'jump',
      from: 'orrery',
      to: 'choir',
    });

    ({ state, events } = play(state, [
      'focus halcyon',
      'tune 4',
      'focus vesper',
      'tune 5',
      'focus orrery',
      'tune 6',
      'sing',
    ]));
    expect(state.phase).toBe('ended');
    expect(state.heardBefore).toBe(true);
    expect(events).toContainEqual({ type: 'ending' });
    expect(objective(state)).toBe('ended');
  });

  it('tracks objectives through each puzzle step', () => {
    let s = createInitialState(0);
    expect(objective(s)).toBe('find-halcyon');
    s = play(s, ['scan rings']).state;
    expect(objective(s)).toBe('tune-halcyon');
    s = play(s, ['tune 4.2', 'lock', 'jump vesper', 'scan hollow']).state;
    expect(objective(s)).toBe('filter-vesper');
    s = play(s, ['filter high']).state;
    expect(objective(s)).toBe('tune-vesper');
  });

  it('refuses to lock a fragment below the clarity threshold', () => {
    const { state } = play(createInitialState(0), [
      'scan rings',
      'tune 4',
      'lock',
    ]);
    expect(state.fragments.halcyon.locked).toBe(false);
    expect(currentClarity(state)).toBeLessThan(LOCK_CLARITY);
    expect(lastText(state)).toMatch(/not clean enough/i);
  });

  it('blocks the interference fragment until the right band is filtered', () => {
    const base = play(createInitialState(0), [
      'scan rings',
      'tune 4.2',
      'lock',
      'jump vesper',
      'scan hollow',
      'tune 4.8',
    ]).state;
    expect(play(base, ['lock']).state.fragments.vesper.locked).toBe(false);
    const wrong = play(base, ['filter mid']).state;
    expect(currentClarity(wrong)).toBe(0);
    expect(lastText(wrong)).toMatch(/wrong band/i);
    expect(
      play(wrong, ['filter off', 'filter high', 'lock']).state.fragments.vesper
        .locked
    ).toBe(true);
  });

  it('only jumps to the Choir from the Orrery during the quiet beat', () => {
    const atOrrery = play(createInitialState(0), [
      'scan rings',
      'tune 4.2',
      'lock',
      'jump vesper',
      'scan hollow',
      'filter high',
      'tune 4.8',
      'lock',
      'jump orrery',
      'scan orrery',
      'tune 6',
      'lock',
    ]).state;
    const loud = play(atOrrery, ['jump choir'], LOUD_OFFSET);
    expect(loud.state.system).toBe('orrery');
    expect(loud.events).toContainEqual({ type: 'jump-failed' });
    expect(play(atOrrery, ['jump choir'], QUIET_OFFSET).state.system).toBe(
      'choir'
    );
  });

  it('rejects uncharted jumps, unknown bodies and unknown verbs with a helpful reply', () => {
    const s = createInitialState(0);
    expect(lastText(play(s, ['jump orrery']).state)).toMatch(/no coordinates/i);
    expect(lastText(play(s, ['scan moon']).state)).toMatch(
      /nearby: halcyon, thessaly, rings/i
    );
    expect(lastText(play(s, ['dance']).state)).toMatch(
      /sensors don't parse "dance".*scan halcyon/i
    );
  });

  it('walks through progressive hints and resets them per objective', () => {
    const s = play(createInitialState(0), [
      'hint',
      'hint',
      'hint',
      'hint',
    ]).state;
    const hints = s.log.filter((l) => l.kind === 'system').map((l) => l.text);
    expect(hints).toEqual([
      'The signal is louder near Thessaly.',
      'Something is buried in the ice around Thessaly.',
      'Try `scan rings`.',
      'Try `scan rings`.',
    ]);
    const after = play(s, ['scan rings', 'hint']).state;
    expect(lastText(after)).toMatch(/line the waves up/i);
  });

  it('emits an exit event for exit and its synonyms, even after the ending', () => {
    for (const word of ['exit', 'quit', 'leave', 'home']) {
      const { state, events } = play(createInitialState(0), [word]);
      expect(events).toEqual([{ type: 'exit' }]);
      expect(lastText(state)).toMatch(/back to the portfolio/i);
    }
    const ended = { ...createInitialState(0), phase: 'ended' as const };
    expect(play(ended, ['exit']).events).toEqual([{ type: 'exit' }]);
  });

  it('keeps the hold, help and holotape commands working', () => {
    expect(parse('thank you')).toMatchObject({ verb: 'thanks' });
    expect(parse('inventory')).toMatchObject({ verb: 'hold' });
    const s = play(createInitialState(0), ['hold']).state;
    expect(s.tab).toBe('hold');
    expect(lastText(s)).toMatch(/0 of 5 curios/);
  });
});

const HALCYON_DONE = ['scan rings', 'tune 4.2', 'lock'];
const TO_ORRERY_DONE = [
  ...HALCYON_DONE,
  'jump vesper',
  'scan hollow',
  'filter high',
  'tune 4.8',
  'lock',
  'jump orrery',
  'scan orrery',
  'tune 6',
  'lock',
];
const curioEvents = (events: GameEvent[]) =>
  events.filter((e) => e.type === 'curio');

describe('curios', () => {
  it('finds the Ring Shard by rescanning the rings after the Halcyon fragment is locked', () => {
    const locked = play(createInitialState(0), HALCYON_DONE).state;
    const found = play(locked, ['scan rings']).state;
    expect(found.side).toBe('shard');
    expect(found.tab).toBe('scope');
    expect(play(found, ['tune 1.6', 'lock']).state.curios).toEqual([]);

    const { state, events } = play(found, ['tune 1.7', 'lock']);
    expect(state.curios).toEqual(['shard']);
    expect(state.side).toBeNull();
    expect(curioEvents(events)).toEqual([{ type: 'curio', id: 'shard' }]);
    expect(lastText(play(state, ['scan rings']).state)).toMatch(
      /already have its shard/i
    );
  });

  it("recovers the compass from the drone's log only once Rime's hum is filtered", () => {
    const atVesper = play(createInitialState(0), [
      ...HALCYON_DONE,
      'jump vesper',
      'scan nebula',
    ]).state;
    expect(atVesper.side).toBe('compass');
    expect(play(atVesper, ['tune 2.4', 'lock']).state.curios).toEqual([]);
    const { state } = play(atVesper, ['filter high', 'tune 2.4', 'lock']);
    expect(state.curios).toEqual(['compass']);
    expect(state.filters).toEqual([]);
    expect(lastText(play(state, ['scan nebula']).state)).toMatch(
      /drifts on, quiet/i
    );
  });

  it('keeps the main fragment playable after the drone side beacon', () => {
    const s = play(createInitialState(0), [
      ...HALCYON_DONE,
      'jump vesper',
      'scan nebula',
      'scan hollow',
      'filter high',
      'tune 4.8',
      'lock',
    ]).state;
    expect(s.fragments.vesper.locked).toBe(true);
    expect(s.curios).toEqual([]);
  });

  it('catches the Orrery Cog only in the quiet between pulses', () => {
    const atOrrery = play(createInitialState(0), TO_ORRERY_DONE).state;
    const loud = play(atOrrery, ['scan orrery'], LOUD_OFFSET).state;
    expect(loud.curios).toEqual([]);
    expect(lastText(loud)).toMatch(/pulse glare/i);
    expect(play(atOrrery, ['scan orrery'], QUIET_OFFSET).state.curios).toEqual([
      'cog',
    ]);
  });

  it('wins the Ember Seed with a minor chord after the ending, not before', () => {
    const atChoir = play(
      play(createInitialState(0), TO_ORRERY_DONE).state,
      ['jump choir'],
      QUIET_OFFSET
    ).state;
    const early = play(atChoir, [
      'focus halcyon',
      'tune 4',
      'focus vesper',
      'tune 4.8',
      'focus orrery',
      'tune 6',
      'sing',
    ]).state;
    expect(early.phase).toBe('playing');
    expect(early.curios).toEqual([]);

    const ended = play(atChoir, [
      'focus halcyon',
      'tune 4',
      'focus vesper',
      'tune 5',
      'focus orrery',
      'tune 6',
      'sing',
    ]).state;
    expect(ended.phase).toBe('ended');
    expect(lastText(play(ended, ['sing']).state)).toMatch(/already answered/i);
    expect(lastText(play(ended, ['jump halcyon']).state)).toMatch(/restart/i);

    const { state, events } = play(ended, ['focus vesper', 'tune 4.8', 'sing']);
    expect(state.curios).toEqual(['ember']);
    expect(curioEvents(events)).toHaveLength(1);
  });

  it('hands over the holotape once for thanks, and keeps curios through a restart', () => {
    const { state, events } = play(createInitialState(0), [
      'thanks',
      'curiosity',
    ]);
    expect(state.curios).toEqual(['holotape']);
    expect(curioEvents(events)).toHaveLength(1);
    expect(lastText(state)).toMatch(/curiosity suits you/i);
    expect(play(state, ['restart']).state.curios).toEqual(['holotape']);
  });

  it('marks the full set when the fifth curio arrives', () => {
    const s = play(
      createInitialState(0, false, ['shard', 'compass', 'cog', 'ember']),
      ['thanks']
    ).state;
    expect(s.curios).toHaveLength(5);
    expect(lastText(s)).toMatch(/cartographer's rest/i);
  });
});

describe('game (continued)', () => {
  it('ignores blank input, keeps ids unique and restarts with the replay line after an ending', () => {
    const s = createInitialState(0);
    expect(step(s, '   ', { now: 0 }).state).toBe(s);
    const played = play(s, ['look', 'help', 'nonsense']).state;
    const ids = played.log.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);

    const restarted = play({ ...played, heardBefore: true }, ['restart']).state;
    expect(restarted.system).toBe('halcyon');
    expect(lastText(restarted)).toMatch(/heard it before/i);
  });
});
