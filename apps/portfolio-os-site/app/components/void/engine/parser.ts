import { FRAGMENT_ORDER, SIDE_BEACONS, SYSTEMS } from './content';
import { LOCK_CLARITY, clarity } from './signal';

import type { Command, GameState, SystemId, Verb } from './types';

const VERBS: Record<string, Verb> = {
  look: 'look',
  l: 'look',
  scan: 'scan',
  examine: 'scan',
  x: 'scan',
  inspect: 'scan',
  go: 'go',
  approach: 'go',
  fly: 'go',
  tune: 'tune',
  filter: 'filter',
  lock: 'lock',
  jump: 'jump',
  warp: 'jump',
  focus: 'focus',
  select: 'focus',
  sing: 'sing',
  transmit: 'sing',
  chart: 'chart',
  map: 'chart',
  scope: 'scope',
  log: 'log',
  recap: 'log',
  help: 'help',
  '?': 'help',
  hint: 'hint',
  hold: 'hold',
  inventory: 'hold',
  inv: 'hold',
  curios: 'hold',
  thanks: 'thanks',
  thank: 'thanks',
  thx: 'thanks',
  curiosity: 'thanks',
  exit: 'exit',
  quit: 'exit',
  leave: 'exit',
  home: 'exit',
  restart: 'restart',
};

const FILLER = new Set([
  'the',
  'a',
  'an',
  'at',
  'to',
  'on',
  'into',
  'toward',
  'towards',
  'with',
]);

export const parse = (input: string): Command => {
  const words = input
    .toLowerCase()
    .replace(/[^a-z0-9.?+\-\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const [word = '', ...rest] = words;
  return {
    verb: VERBS[word] ?? null,
    word,
    rest: rest.filter((w) => !FILLER.has(w)).join(' '),
  };
};

/** Every command that makes sense right now; the first few become chips. */
export const suggest = (state: GameState): string[] => {
  if (state.phase === 'ended') return ['restart', 'log'];
  const system = SYSTEMS[state.system];
  const out: string[] = [];

  if (state.system === 'choir') {
    out.push(
      ...FRAGMENT_ORDER.filter((f) => f !== state.focus).map(
        (f) => `focus ${f}`
      )
    );
    out.push('tune down', 'tune up', 'sing');
  } else {
    const fragment = system.fragment;
    const fragmentState = fragment && state.fragments[fragment.id];
    if (state.side) {
      const { signal } = SIDE_BEACONS[state.side];
      if (signal.interference && !state.filters.includes('high'))
        out.push('filter high');
      out.push('tune down', 'tune up');
      if (clarity(state.tuning, signal, state.filters) >= LOCK_CLARITY)
        out.unshift('lock');
    } else if (fragment && fragmentState?.found && !fragmentState.locked) {
      const { interference } = fragment.signal;
      if (interference && !state.filters.includes('high'))
        out.push('filter high');
      out.push('tune down', 'tune up');
      if (clarity(state.tuning, fragment.signal, state.filters) >= LOCK_CLARITY)
        out.unshift('lock');
    } else {
      const unscanned = system.bodies.filter(
        (b) => !state.scanned.includes(b.id)
      );
      out.push(...unscanned.map((b) => `scan ${b.aliases[0]}`));
    }
    const visited = new Set<SystemId>([
      'halcyon',
      ...state.jumps.map(([, to]) => to),
    ]);
    out.push(
      ...state.revealed
        .filter((id) => !visited.has(id))
        .map((id) => `jump ${id}`)
    );
  }
  out.push('look', 'hint');
  return out;
};

const ALWAYS = [
  'help',
  'chart',
  'scope',
  'hold',
  'log',
  'restart',
  'exit',
  'filter off',
  'filter low',
  'filter mid',
];

/** Candidates for Tab completion: contextual suggestions first, then everything else. */
export const completions = (state: GameState, partial: string) => {
  const system = SYSTEMS[state.system];
  const pool = [
    ...suggest(state),
    ...system.bodies.flatMap((b) => [
      `scan ${b.aliases[0]}`,
      `go ${b.aliases[0]}`,
    ]),
    ...state.revealed.map((id) => `jump ${id}`),
    ...ALWAYS,
  ];
  const needle = partial.toLowerCase().trimStart();
  return [...new Set(pool)].filter((c) => c.startsWith(needle) && c !== needle);
};
