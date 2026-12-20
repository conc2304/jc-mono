export type SystemId = 'halcyon' | 'vesper' | 'orrery' | 'choir';
export type FragmentId = 'halcyon' | 'vesper' | 'orrery';
export type Band = 'low' | 'mid' | 'high';
export type InstrumentTab = 'scope' | 'chart' | 'hold';
export type CurioId = 'shard' | 'compass' | 'cog' | 'ember' | 'holotape';
/** Curios won by tuning and locking a beacon on the scope, like a fragment. */
export type SideBeaconId = 'shard' | 'compass';
export type CurioModel = 'prism' | 'compass' | 'gear' | 'seed' | 'cassette';

export interface CurioDef {
  id: CurioId;
  name: string;
  lore: string;
  model: CurioModel;
  color: string;
}

export interface SignalDef {
  /** Carrier frequency the player must tune to; always on the 0.1 tuning grid. */
  target: number;
  /** Relative amplitudes of the 1st, 2nd and 3rd harmonics. */
  harmonics: readonly number[];
  noise: number;
  interference?: { freq: number; amp: number };
}

export type BodyKind =
  | 'star'
  | 'gas-giant'
  | 'ring'
  | 'moon'
  | 'nebula'
  | 'structure'
  | 'pulsar'
  | 'black-hole';

export interface BodyDef {
  id: string;
  name: string;
  aliases: readonly string[];
  kind: BodyKind;
  scan: string;
  fragment?: FragmentId;
  visual: {
    color: string;
    radius: number;
    position: readonly [number, number, number];
  };
}

export interface SystemDef {
  id: SystemId;
  name: string;
  look: string;
  arrive: string;
  starColor: string;
  nebulaColor: string;
  bodies: readonly BodyDef[];
  fragment?: {
    id: FragmentId;
    signal: SignalDef;
    lock: string;
    reveals: SystemId;
  };
  /** Position on the star chart, in a 0–100 box. */
  chart: readonly [number, number];
}

export type Verb =
  | 'look'
  | 'scan'
  | 'go'
  | 'tune'
  | 'filter'
  | 'lock'
  | 'jump'
  | 'focus'
  | 'sing'
  | 'chart'
  | 'scope'
  | 'log'
  | 'help'
  | 'hint'
  | 'hold'
  | 'thanks'
  | 'exit'
  | 'restart';

export interface Command {
  verb: Verb | null;
  /** The first word as typed, for "unknown command" replies. */
  word: string;
  /** Everything after the verb, lowercased with articles removed. */
  rest: string;
}

export interface FragmentState {
  found: boolean;
  locked: boolean;
}

export interface GameState {
  phase: 'playing' | 'ended';
  system: SystemId;
  location: string | null;
  revealed: SystemId[];
  jumps: Array<[SystemId, SystemId]>;
  scanned: string[];
  fragments: Record<FragmentId, FragmentState>;
  active: FragmentId | null;
  /** A side beacon on the scope; takes precedence over `active`. */
  side: SideBeaconId | null;
  curios: CurioId[];
  tuning: number;
  filters: Band[];
  chord: Record<FragmentId, number>;
  focus: FragmentId;
  tab: InstrumentTab;
  hint: { objective: string; level: number };
  /** Clock reading (ms) when the pulsar's phase was last zeroed. */
  pulsarEpoch: number;
  log: LogLine[];
  heardBefore: boolean;
}

export type LogKind = 'input' | 'narration' | 'system' | 'error';

export interface LogLine {
  id: number;
  kind: LogKind;
  text: string;
}

export type GameEvent =
  | { type: 'arrive'; system: SystemId }
  | { type: 'look' }
  | { type: 'focus-body'; body: string }
  | { type: 'scan'; body: string; found: boolean }
  | { type: 'lock'; fragment: FragmentId }
  | { type: 'jump'; from: SystemId; to: SystemId }
  | { type: 'jump-failed' }
  | { type: 'ending' }
  | { type: 'curio'; id: CurioId }
  | { type: 'exit' }
  | { type: 'restart' };

export interface StepContext {
  /** Monotonic clock in ms (performance.now in the browser). */
  now: number;
}
