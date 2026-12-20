import { parse } from './engine/parser';
import {
  type EventName,
  type EventParams,
  track as sendEvent,
} from '../../analytics/events';

import type { GameEvent, GameState } from './engine/types';

type Track = <K extends EventName>(name: K, params: EventParams[K]) => void;

/** Per-visit lab engagement: first use of each verb, one-off milestones, curios and exits. */
export const createLabAnalytics = (track: Track = sendEvent) => {
  const verbsSeen = new Set<string>();
  const milestones = new Set<string>();
  let commandCount = 0;

  const milestone = (name: string) => {
    if (milestones.has(name)) return;
    milestones.add(name);
    track('lab_milestone', { milestone: name, command_count: commandCount });
  };

  const exit = (method: 'command' | 'button', state: GameState) =>
    track('lab_exit', {
      method,
      system: state.system,
      command_count: commandCount,
      curio_total: state.curios.length,
    });

  return {
    exit,
    command(text: string) {
      if (!text.trim()) return;
      commandCount += 1;
      if (commandCount === 1) milestone('first_command');
      // Only the recognised verb is reported, never the typed text.
      const verb = parse(text).verb ?? 'unknown';
      if (verbsSeen.has(verb)) return;
      verbsSeen.add(verb);
      track('lab_command_first_use', { verb, command_count: commandCount });
    },
    event(event: GameEvent, state: GameState) {
      if (event.type === 'lock') milestone(`fragment_${event.fragment}`);
      else if (event.type === 'jump') milestone(`arrive_${event.to}`);
      else if (event.type === 'ending') milestone('ending');
      else if (event.type === 'curio')
        track('lab_curio', {
          curio: event.id,
          curio_total: state.curios.length,
        });
      else if (event.type === 'exit') exit('command', state);
    },
  };
};

export type LabAnalytics = ReturnType<typeof createLabAnalytics>;
