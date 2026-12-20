import {
  CHOIR_DETUNED,
  CURIO_ORDER,
  ENDING,
  EXIT_LINE,
  FRAGMENT_ORDER,
  HELP,
  HINTS,
  INTRO,
  REPLAY_LINE,
  SIDE_BEACONS,
  SIDE_TEXT,
  SYSTEMS,
  SYSTEM_ORDER,
} from './content';
import { parse, suggest } from './parser';
import {
  BANDS,
  LOCK_CLARITY,
  MINOR_RATIOS,
  TUNE_STEP,
  bandOf,
  chordError,
  clarity,
  clarityLabel,
  isHarmonic,
  isQuiet,
  roundTuning,
} from './signal';

import type {
  Band,
  BodyDef,
  CurioId,
  FragmentId,
  GameEvent,
  GameState,
  LogKind,
  LogLine,
  StepContext,
  SystemId,
} from './types';

const MAX_LOG = 200;
const START_TUNING = 3;

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

const lines = (
  kind: LogKind,
  texts: readonly string[],
  startId: number
): LogLine[] => texts.map((text, i) => ({ id: startId + i, kind, text }));

export const createInitialState = (
  now: number,
  heardBefore = false,
  curios: CurioId[] = []
): GameState => ({
  phase: 'playing',
  system: 'halcyon',
  location: null,
  revealed: ['halcyon'],
  jumps: [],
  scanned: [],
  fragments: {
    halcyon: { found: false, locked: false },
    vesper: { found: false, locked: false },
    orrery: { found: false, locked: false },
  },
  active: null,
  side: null,
  curios,
  tuning: START_TUNING,
  filters: [],
  chord: { ...CHOIR_DETUNED },
  focus: 'halcyon',
  tab: 'scope',
  hint: { objective: '', level: 0 },
  pulsarEpoch: now,
  log: lines('narration', heardBefore ? [...INTRO, REPLAY_LINE] : INTRO, 0),
  heardBefore,
});

export const objective = (s: GameState): string => {
  if (s.phase === 'ended') return 'ended';
  if (s.system === 'choir') return 'chord-choir';
  const fragment = SYSTEMS[s.system].fragment;
  if (!fragment) return 'ended';
  const state = s.fragments[fragment.id];
  if (!state.found) return `find-${s.system}`;
  if (!state.locked) {
    const noisy =
      fragment.signal.interference &&
      !s.filters.includes(bandOf(fragment.signal.interference.freq));
    return noisy ? `filter-${s.system}` : `tune-${s.system}`;
  }
  return `jump-${fragment.reveals}`;
};

/** The signal currently drawn on the scope (a side beacon or a fragment), if any. */
export const activeSignal = (s: GameState) => {
  if (s.side) return SIDE_BEACONS[s.side].signal;
  return s.active ? SYSTEMS[s.active].fragment?.signal ?? null : null;
};

export const currentClarity = (s: GameState) => {
  const signal = activeSignal(s);
  return signal ? clarity(s.tuning, signal, s.filters) : 0;
};

const pct = (value: number) => `${Math.round(value * 100)}%`;

const resolveBody = (s: GameState, name: string): BodyDef | null => {
  const bodies = SYSTEMS[s.system].bodies;
  const exact = bodies.find(
    (b) =>
      b.id === name || b.aliases.includes(name) || b.name.toLowerCase() === name
  );
  if (exact) return exact;
  const partial = bodies.filter((b) =>
    b.aliases.some((a) => a.startsWith(name))
  );
  return partial.length === 1 ? partial[0] : null;
};

const resolveSystem = (name: string): SystemId | null =>
  SYSTEM_ORDER.find((id) => {
    const full = SYSTEMS[id].name.toLowerCase();
    return (
      id === name ||
      full === name ||
      full.replace(/^the /, '') === name ||
      full.split(' ')[0] === name
    );
  }) ?? null;

const resolveFragment = (name: string): FragmentId | null =>
  FRAGMENT_ORDER.find((id) => id === name || resolveSystem(name) === id) ??
  null;

const bodyList = (s: GameState) =>
  SYSTEMS[s.system].bodies.map((b) => b.aliases[0]).join(', ');

export const step = (
  state: GameState,
  input: string,
  ctx: StepContext
): StepResult => {
  const text = input.trim();
  if (!text) return { state, events: [] };

  const command = parse(text);
  let next: GameState = { ...state };
  const out: Array<[LogKind, string]> = [];
  const events: GameEvent[] = [];
  const say = (kind: LogKind, ...texts: string[]) =>
    texts.forEach((t) => out.push([kind, t]));

  const ended = state.phase === 'ended';
  const blockedWhenEnded = ['jump', 'lock', 'filter'];

  const award = (id: CurioId, ...texts: string[]) => {
    say('narration', ...texts);
    if (next.curios.includes(id)) return;
    next.curios = [...next.curios, id];
    events.push({ type: 'curio', id });
    if (CURIO_ORDER.every((c) => next.curios.includes(c)))
      say('narration', SIDE_TEXT.allFound);
  };

  if (command.verb === 'restart') {
    next = createInitialState(ctx.now, state.heardBefore, state.curios);
    events.push({ type: 'restart' }, { type: 'arrive', system: 'halcyon' });
    return { state: next, events };
  }

  if (!command.verb) {
    const fallback = suggest(state)[0] ?? 'help';
    say(
      'error',
      `Sensors don't parse "${command.word}". Try \`${fallback}\` or \`help\`.`
    );
  } else if (ended && blockedWhenEnded.includes(command.verb)) {
    say('narration', HINTS['ended'][0]);
  } else {
    switch (command.verb) {
      case 'look': {
        say('narration', SYSTEMS[state.system].look);
        events.push({ type: 'look' });
        break;
      }
      case 'scan':
      case 'go': {
        if (!command.rest) {
          say(
            'error',
            `${
              command.verb === 'scan' ? 'Scan' : 'Approach'
            } what? Nearby: ${bodyList(state)}.`
          );
          break;
        }
        const body = resolveBody(state, command.rest);
        if (!body) {
          say(
            'error',
            `Nothing called "${command.rest}" here. Nearby: ${bodyList(state)}.`
          );
          break;
        }
        next.location = body.id;
        if (command.verb === 'go') {
          say('narration', `You drift toward ${body.name}.`);
          events.push({ type: 'focus-body', body: body.id });
          break;
        }
        next.scanned = state.scanned.includes(body.id)
          ? state.scanned
          : [...state.scanned, body.id];
        const fragment = body.fragment;
        const found = !!fragment && !state.fragments[fragment].found;
        const hasCompass = state.curios.includes('compass');
        say(
          'narration',
          body.id === 'nebula' && hasCompass ? SIDE_TEXT.nebulaQuiet : body.scan
        );
        if (fragment && found) {
          next.fragments = {
            ...state.fragments,
            [fragment]: { found: true, locked: false },
          };
          next.active = fragment;
          next.side = null;
          next.tab = 'scope';
        } else if (fragment && state.fragments[fragment].locked) {
          say(
            'system',
            'The beacon is quiet now. Its fragment is already locked.'
          );
          if (body.id === 'rings') {
            if (state.curios.includes('shard'))
              say('narration', SIDE_TEXT.shardTaken);
            else {
              say('narration', SIDE_BEACONS.shard.found);
              next.side = 'shard';
              next.tab = 'scope';
            }
          } else if (body.id === 'orrery') {
            if (state.curios.includes('cog'))
              say('narration', SIDE_TEXT.cogTaken);
            else if (isQuiet(ctx.now, state.pulsarEpoch))
              award('cog', SIDE_TEXT.cogFound);
            else say('narration', SIDE_TEXT.cogGlare);
          }
        }
        if (body.id === 'nebula' && !hasCompass) {
          say('narration', SIDE_BEACONS.compass.found);
          next.side = 'compass';
          next.tab = 'scope';
        }
        events.push({ type: 'scan', body: body.id, found });
        break;
      }
      case 'tune': {
        const arg = command.rest;
        const atChoir = state.system === 'choir';
        const current = atChoir ? state.chord[state.focus] : state.tuning;
        let value: number | null = null;
        if (arg === 'up' || arg === '+') value = current + TUNE_STEP;
        else if (arg === 'down' || arg === '-') value = current - TUNE_STEP;
        else if (arg && Number.isFinite(Number(arg))) value = Number(arg);
        if (value === null) {
          say(
            'error',
            'Tune to what? Try `tune 4.2`, `tune up` or `tune down`.'
          );
          break;
        }
        const tuned = roundTuning(value);
        if (atChoir) {
          next.chord = { ...state.chord, [state.focus]: tuned };
          const notes = FRAGMENT_ORDER.map((f) => next.chord[f]);
          const reading = ended
            ? `Chord ${notes.map((n) => n.toFixed(1)).join(' / ')}.`
            : `Chord error ${pct(chordError(notes))}.`;
          say(
            'system',
            `${SYSTEMS[state.focus].name} fragment at ${tuned.toFixed(
              1
            )}. ${reading}`
          );
          break;
        }
        next.tuning = tuned;
        const signal = activeSignal(next);
        if (!signal) {
          say(
            'system',
            `Tuning ${tuned.toFixed(
              1
            )}. Nothing on the scope to tune against yet.`
          );
          break;
        }
        const value01 = clarity(tuned, signal, next.filters);
        say(
          'system',
          `Tuning ${tuned.toFixed(1)}: clarity ${pct(value01)} (${clarityLabel(
            value01
          )}).`
        );
        break;
      }
      case 'filter': {
        const arg = command.rest;
        if (['off', 'none', 'clear'].includes(arg)) {
          next.filters = [];
          say('system', 'Filters cleared.');
          break;
        }
        if (!(arg in BANDS)) {
          say(
            'error',
            'Filter which band? Try `filter low`, `filter mid`, `filter high` or `filter off`.'
          );
          break;
        }
        const band = arg as Band;
        if (state.filters.includes(band)) {
          say('system', `The ${band} band is already filtered.`);
          break;
        }
        next.filters = [...state.filters, band];
        say('system', `Filtering the ${band} band.`);
        const signal = activeSignal(state);
        if (signal && bandOf(signal.target) === band) {
          say(
            'narration',
            'The fragment vanishes with it. Wrong band. Try `filter off`.'
          );
        } else if (
          signal?.interference &&
          bandOf(signal.interference.freq) === band
        ) {
          say('narration', "Rime's hum drops away. One voice remains.");
        }
        break;
      }
      case 'lock': {
        if (state.system === 'choir') {
          say(
            'error',
            'Your fragments are already locked. Tune the chord, then `sing`.'
          );
          break;
        }
        const fragment = SYSTEMS[state.system].fragment;
        const onScope =
          !!state.side ||
          (!!fragment &&
            !!state.active &&
            !state.fragments[fragment.id].locked);
        if (!onScope) {
          say('error', 'Nothing on the scope to lock.');
          break;
        }
        const value01 = currentClarity(state);
        if (value01 < LOCK_CLARITY) {
          say(
            'error',
            `Clarity ${pct(value01)}. Not clean enough to lock (needs ${pct(
              LOCK_CLARITY
            )}).`
          );
          break;
        }
        if (state.side) {
          next.side = null;
          next.filters = [];
          award(state.side, SIDE_BEACONS[state.side].lock);
          break;
        }
        if (!fragment) break;
        next.fragments = {
          ...state.fragments,
          [fragment.id]: { found: true, locked: true },
        };
        next.active = null;
        next.filters = [];
        next.revealed = [...state.revealed, fragment.reveals];
        next.tab = 'chart';
        say('narration', fragment.lock);
        events.push({ type: 'lock', fragment: fragment.id });
        break;
      }
      case 'jump': {
        const to = command.rest ? resolveSystem(command.rest) : null;
        if (!to || !state.revealed.includes(to)) {
          const charted = state.revealed
            .map((id) => SYSTEMS[id].name)
            .join(', ');
          say(
            'error',
            `No coordinates for that. Your chart shows: ${charted}.`
          );
          break;
        }
        if (to === state.system) {
          say('error', "You're already here.");
          break;
        }
        if (to === 'choir') {
          if (state.system !== 'orrery') {
            say('error', "Only the Orrery's pulsar can throw you that far.");
            break;
          }
          if (!isQuiet(ctx.now, state.pulsarEpoch)) {
            say(
              'narration',
              'The pulse scatters your jump vector. Wait for the quiet.'
            );
            events.push({ type: 'jump-failed' });
            break;
          }
        }
        const fragment = SYSTEMS[to].fragment;
        next.jumps = [...state.jumps, [state.system, to]];
        next.system = to;
        next.location = null;
        next.filters = [];
        next.side = null;
        next.active =
          fragment &&
          state.fragments[fragment.id].found &&
          !state.fragments[fragment.id].locked
            ? fragment.id
            : null;
        if (to === 'orrery') next.pulsarEpoch = ctx.now;
        if (to === 'choir') {
          next.chord = { ...CHOIR_DETUNED };
          next.focus = 'halcyon';
          next.tab = 'scope';
        }
        say('narration', SYSTEMS[to].arrive);
        events.push({ type: 'jump', from: state.system, to });
        break;
      }
      case 'focus': {
        if (state.system !== 'choir') {
          say('error', 'Nothing to focus on yet. That comes later.');
          break;
        }
        const fragment = resolveFragment(command.rest);
        if (!fragment) {
          say('error', `Focus which fragment? ${FRAGMENT_ORDER.join(', ')}.`);
          break;
        }
        next.focus = fragment;
        say(
          'system',
          `Focused on the ${SYSTEMS[fragment].name} fragment (${state.chord[
            fragment
          ].toFixed(1)}).`
        );
        break;
      }
      case 'sing': {
        if (state.system !== 'choir') {
          say('error', 'There is no one here to hear it.');
          break;
        }
        const notes = FRAGMENT_ORDER.map((f) => state.chord[f]);
        if (ended) {
          if (state.curios.includes('ember'))
            say('narration', SIDE_TEXT.emberTaken);
          else if (isHarmonic(notes, MINOR_RATIOS))
            award('ember', ...SIDE_TEXT.emberFound);
          else if (isHarmonic(notes)) say('narration', SIDE_TEXT.answered);
          else
            say(
              'narration',
              'The notes grind against each other. The dying star does not answer.'
            );
          break;
        }
        if (!isHarmonic(notes)) {
          say(
            'narration',
            `The notes grind against each other. Chord error ${pct(
              chordError(notes)
            )} (needs under 2%).`
          );
          break;
        }
        next.phase = 'ended';
        next.heardBefore = true;
        next.tab = 'chart';
        say('narration', ...ENDING);
        events.push({ type: 'ending' });
        break;
      }
      case 'chart':
      case 'scope': {
        next.tab = command.verb;
        say(
          'system',
          `${
            command.verb === 'chart' ? 'Star chart' : 'Signal scope'
          } on the instrument panel.`
        );
        break;
      }
      case 'log': {
        const charted = state.revealed.map((id) => SYSTEMS[id].name).join(', ');
        const locked = FRAGMENT_ORDER.filter(
          (f) => state.fragments[f].locked
        ).length;
        const held = state.curios.length
          ? ` Curios: ${state.curios.length} of ${CURIO_ORDER.length}.`
          : '';
        say(
          'system',
          `In ${
            SYSTEMS[state.system].name
          }. Charted: ${charted}. Fragments locked: ${locked} of 3.${held}`
        );
        break;
      }
      case 'hold': {
        next.tab = 'hold';
        say(
          'system',
          `Hold on the instrument panel: ${state.curios.length} of ${CURIO_ORDER.length} curios.`
        );
        break;
      }
      case 'exit': {
        say('narration', EXIT_LINE);
        events.push({ type: 'exit' });
        break;
      }
      case 'thanks': {
        if (state.curios.includes('holotape'))
          say('narration', SIDE_TEXT.holotapeAgain);
        else award('holotape', ...SIDE_TEXT.holotape);
        break;
      }
      case 'help': {
        say('system', ...HELP);
        break;
      }
      case 'hint': {
        const goal = objective(state);
        const level = state.hint.objective === goal ? state.hint.level : 0;
        const hints = HINTS[goal] ?? HINTS['ended'];
        say('system', hints[Math.min(level, hints.length - 1)]);
        next.hint = { objective: goal, level: level + 1 };
        break;
      }
    }
  }

  const firstId = (state.log[state.log.length - 1]?.id ?? -1) + 1;
  const added = [
    { id: firstId, kind: 'input' as const, text },
    ...out.map(([kind, t], i) => ({ id: firstId + 1 + i, kind, text: t })),
  ];
  next.log = [...state.log, ...added].slice(-MAX_LOG);
  return { state: next, events };
};
