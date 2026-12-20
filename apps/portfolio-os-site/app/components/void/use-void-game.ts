import { useCallback, useRef, useState } from 'react';

import { CURIO_ORDER } from './engine/content';
import { createInitialState, step } from './engine/step';

import type {
  CurioId,
  GameEvent,
  GameState,
  InstrumentTab,
} from './engine/types';

export const CHOIR_HEARD_KEY = 'void-lab-choir-heard';
export const CURIOS_KEY = 'void-lab-curios';

const now = () => (typeof performance === 'undefined' ? 0 : performance.now());

const readHeard = () => {
  try {
    return (
      typeof window !== 'undefined' &&
      localStorage.getItem(CHOIR_HEARD_KEY) === '1'
    );
  } catch {
    return false;
  }
};

const readCurios = (): CurioId[] => {
  try {
    if (typeof window === 'undefined') return [];
    const parsed: unknown = JSON.parse(
      localStorage.getItem(CURIOS_KEY) ?? '[]'
    );
    return Array.isArray(parsed)
      ? CURIO_ORDER.filter((id) => parsed.includes(id))
      : [];
  } catch {
    return [];
  }
};

const writeCurios = (curios: CurioId[]) => {
  try {
    localStorage.setItem(CURIOS_KEY, JSON.stringify(curios));
  } catch {
    // Private mode: curios last until the tab closes.
  }
};

type Listener = (event: GameEvent, state: GameState) => void;

export const useVoidGame = () => {
  const [state, setState] = useState<GameState>(() =>
    createInitialState(now(), readHeard(), readCurios())
  );
  const stateRef = useRef(state);
  const listeners = useRef(new Set<Listener>());

  const commit = (next: GameState) => {
    stateRef.current = next;
    setState(next);
  };

  const submit = useCallback((text: string) => {
    const { state: next, events } = step(stateRef.current, text, {
      now: now(),
    });
    commit(next);
    for (const event of events) {
      if (event.type === 'ending') {
        try {
          localStorage.setItem(CHOIR_HEARD_KEY, '1');
        } catch {
          // Private mode: the replay line just won't appear next time.
        }
      }
      if (event.type === 'curio') writeCurios(next.curios);
      listeners.current.forEach((listener) => listener(event, next));
    }
  }, []);

  const setTab = useCallback(
    (tab: InstrumentTab) => commit({ ...stateRef.current, tab }),
    []
  );

  /** Subscribe to engine events (the 3D scene renders them). Returns an unsubscribe function. */
  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  return { state, submit, setTab, subscribe };
};
