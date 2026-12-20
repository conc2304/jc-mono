import type {
  CurioDef,
  CurioId,
  FragmentId,
  SideBeaconId,
  SignalDef,
  SystemDef,
  SystemId,
} from './types';

export const SYSTEMS: Record<SystemId, SystemDef> = {
  halcyon: {
    id: 'halcyon',
    name: 'Halcyon',
    look: 'Halcyon burns amber at the edge of the charted dark. One gas giant, Thessaly, turns slowly inside a wide ring of ice. Somewhere in the static, something repeats.',
    arrive: 'Halcyon. Home, as much as anywhere is.',
    starColor: '#ffb347',
    nebulaColor: '#ff7a3d',
    chart: [14, 70],
    bodies: [
      {
        id: 'halcyon-star',
        name: 'Halcyon',
        aliases: ['halcyon', 'star', 'sun'],
        kind: 'star',
        scan: 'A steady amber star. Its light is old and unremarkable. The repeating signal is not coming from here.',
        visual: { color: '#ffb347', radius: 6, position: [-34, 4, -40] },
      },
      {
        id: 'thessaly',
        name: 'Thessaly',
        aliases: ['thessaly', 'giant', 'gas giant', 'planet'],
        kind: 'gas-giant',
        scan: "Thessaly's storms are slow and enormous. The signal is louder near its rings.",
        visual: { color: '#c98a5a', radius: 4, position: [6, 0, 0] },
      },
      {
        id: 'rings',
        name: "Thessaly's rings",
        aliases: ['rings', 'ring', 'ice', 'thessaly rings'],
        kind: 'ring',
        fragment: 'halcyon',
        scan: "Buried in the ice is a beacon, a cartographer's beacon older than your own hull. It sings one clear note. The fragment is on your scope.",
        visual: { color: '#e8d6c0', radius: 8, position: [6, 0, 0] },
      },
    ],
    fragment: {
      id: 'halcyon',
      signal: { target: 4.2, harmonics: [1, 0.35, 0.15], noise: 0.25 },
      lock: 'Fragment locked. The note resolves into coordinates: a blue drift further out. Vesper Drift is on your chart. In the quiet the beacon leaves behind, something smaller is still ticking in the ice.',
      reveals: 'vesper',
    },
  },
  vesper: {
    id: 'vesper',
    name: 'Vesper Drift',
    look: 'A blue nebula, thin as breath. Two ice moons drift through it: Rime, bright and cracked, and Hollow, dark and quiet. Your scope hisses with two voices at once.',
    arrive: 'Vesper Drift. The nebula swallows the jump flare whole.',
    starColor: '#7fb8ff',
    nebulaColor: '#3d6dff',
    chart: [40, 38],
    bodies: [
      {
        id: 'rime',
        name: 'Rime',
        aliases: ['rime', 'bright moon', 'cracked moon'],
        kind: 'moon',
        scan: "Rime's cracked ice rings like a bell under tidal stress. Its hum sits high on the band: loud, and in the way.",
        visual: { color: '#dff1ff', radius: 2.4, position: [-9, 3, -4] },
      },
      {
        id: 'hollow',
        name: 'Hollow',
        aliases: ['hollow', 'dark moon'],
        kind: 'moon',
        fragment: 'vesper',
        scan: "Inside Hollow, a second beacon. Its note is buried under Rime's hum. Filter the noise before you try to tune it.",
        visual: { color: '#5b6f8f', radius: 2, position: [8, -2, 2] },
      },
      {
        id: 'nebula',
        name: 'the nebula',
        aliases: ['nebula', 'cloud', 'drift', 'gas'],
        kind: 'nebula',
        scan: 'Ionised gas, glowing faintly. Something metal tumbles inside it: a drone older than you, still murmuring.',
        visual: { color: '#3d6dff', radius: 30, position: [0, 0, -30] },
      },
    ],
    fragment: {
      id: 'vesper',
      signal: {
        target: 4.8,
        harmonics: [1, 0.25, 0.3],
        noise: 0.3,
        interference: { freq: 7.4, amp: 0.9 },
      },
      lock: 'Fragment locked. Two notes now, and they agree on a direction: a ring of machinery around a dead star. The Orrery is on your chart.',
      reveals: 'orrery',
    },
  },
  orrery: {
    id: 'orrery',
    name: 'The Orrery',
    look: 'A pulsar ticks in the dark like a metronome. Around it hangs the Orrery, rings within rings of dead machinery, still turning. Every few seconds the pulse washes over your hull.',
    arrive: 'The Orrery. The pulse hits you before the light does.',
    starColor: '#d9d4ff',
    nebulaColor: '#8a5cff',
    chart: [68, 62],
    bodies: [
      {
        id: 'pulsar',
        name: 'the pulsar',
        aliases: ['pulsar', 'star', 'neutron star'],
        kind: 'pulsar',
        scan: "A neutron star spinning faster than thought. Its beam sweeps the system every three seconds. Between sweeps there's a moment of quiet, and in it something on the Orrery rattles.",
        visual: { color: '#d9d4ff', radius: 1.4, position: [0, 0, 0] },
      },
      {
        id: 'orrery',
        name: 'the Orrery',
        aliases: [
          'orrery',
          'machine',
          'machinery',
          'structure',
          'megastructure',
        ],
        kind: 'structure',
        fragment: 'orrery',
        scan: 'The Orrery was built to listen. At its heart a third beacon is still repeating the note it was given.',
        visual: { color: '#b9a8ff', radius: 9, position: [0, 0, 0] },
      },
    ],
    fragment: {
      id: 'orrery',
      signal: { target: 6, harmonics: [1, 0.5, 0.2], noise: 0.35 },
      lock: 'Fragment locked. Three notes. Together they point past the edge of the chart, through a lens of bent light. Only the pulsar can throw you that far: jump in the quiet between pulses.',
      reveals: 'choir',
    },
  },
  choir: {
    id: 'choir',
    name: 'The Choir',
    look: 'Light bends around a black hole like water around a stone. Behind it, a dying star. And all around you, faint and overlapping, voices: hundreds of beacons, singing.',
    arrive:
      'The Choir. Your three fragments bend as they pass the lens and drift out of tune. Focus each one and tune them into a chord (four, five, six), then sing.',
    starColor: '#ff6a4d',
    nebulaColor: '#ff3d7a',
    chart: [88, 24],
    bodies: [
      {
        id: 'lens',
        name: 'the lens',
        aliases: ['lens', 'black hole', 'hole'],
        kind: 'black-hole',
        scan: 'The lens bends your fragments out of tune. Focus each one, tune them to a four–five–six chord, then sing.',
        visual: { color: '#ff9a5c', radius: 3, position: [0, 0, 0] },
      },
      {
        id: 'ember',
        name: 'the dying star',
        aliases: ['ember', 'star', 'dying star'],
        kind: 'star',
        scan: 'The star is nearly out. The beacons have been singing to it for a very long time.',
        visual: { color: '#ff6a4d', radius: 5, position: [-26, 6, -50] },
      },
    ],
  },
};

export const SYSTEM_ORDER: readonly SystemId[] = [
  'halcyon',
  'vesper',
  'orrery',
  'choir',
];
export const FRAGMENT_ORDER: readonly FragmentId[] = [
  'halcyon',
  'vesper',
  'orrery',
];

/** Where each fragment lands after the lens detunes it. Deliberately not a 4:5:6 chord. */
export const CHOIR_DETUNED: Record<FragmentId, number> = {
  halcyon: 4.6,
  vesper: 4.9,
  orrery: 6.6,
};

export const INTRO = [
  'TERN // CARTOGRAPHER DRONE // SYSTEMS NOMINAL',
  'Thank you for your curiosity. It led you here.',
  'You wake at the edge of the charted dark, in the Halcyon system. A faint signal repeats somewhere in the static.',
  'Type `help` for commands, or tap a suggestion below the prompt.',
];

export const REPLAY_LINE =
  "The Choir's chord still echoes in your memory core. You've heard it before.";

export const ENDING = [
  'You sing. The three notes settle into a chord, and the Choir answers.',
  'They were cartographers, like you. Every drone that went silent out here kept singing its map home.',
  'Your chord is the last missing line. The chart completes itself.',
  'Pull back. The systems you charted burn in a shape you recognise: 4 0 4.',
  'Behind the lens, the dying star is still humming: one note lower than the rest, and sadder.',
  'Not lost. Just not found yet. (Type `restart` to fly again.)',
];

export const HELP = [
  'look: describe the system   scan <body>: fly to it and scan   go <body>: approach',
  'tune <freq> | tune up | tune down: adjust the scope   filter <low|mid|high|off>: cut a band   lock: lock a clear fragment',
  'jump <system>: jump to a charted system   focus <fragment>: pick a fragment (at the Choir)   sing: sing the chord',
  'chart | scope | hold: switch instruments   log: recap   hint: nudge   restart: start over   exit: back to the portfolio',
];

export const EXIT_LINE =
  'You turn the Tern toward home. Charting a course back to the portfolio…';

export const CURIOS: Record<CurioId, CurioDef> = {
  shard: {
    id: 'shard',
    name: 'Ring Shard',
    lore: "A splinter of Thessaly's ice that never melts. It still ticks, very softly.",
    model: 'prism',
    color: '#bfe6ff',
  },
  compass: {
    id: 'compass',
    name: "First Cartographer's Compass",
    lore: 'Brass, scratched, pointing home. Its owner charted this far and no further.',
    model: 'compass',
    color: '#d9a55a',
  },
  cog: {
    id: 'cog',
    name: 'Orrery Cog',
    lore: 'One tooth is worn smooth from turning for longer than stars have names.',
    model: 'gear',
    color: '#b9a8ff',
  },
  ember: {
    id: 'ember',
    name: 'Ember Seed',
    lore: 'The dying star gave you the last of its light. It is warm in your hold.',
    model: 'seed',
    color: '#ff8a5c',
  },
  holotape: {
    id: 'holotape',
    name: 'Episode 404 Holotape',
    lore: 'A recording of a page that was never supposed to exist. Labelled in a careful hand: "for the curious".',
    model: 'cassette',
    color: '#ffd84a',
  },
};

export const CURIO_ORDER: readonly CurioId[] = [
  'shard',
  'compass',
  'cog',
  'ember',
  'holotape',
];

export const SIDE_BEACONS: Record<
  SideBeaconId,
  { signal: SignalDef; found: string; lock: string }
> = {
  shard: {
    signal: { target: 1.7, harmonics: [1, 0.15, 0.05], noise: 0.2 },
    found:
      'Deep in the ice, a shard of glass ticks on a whisper-thin note, far below the beacon. It is on your scope.',
    lock: 'The shard rings once, clear, and comes loose in your grapple. The Ring Shard is in your hold.',
  },
  compass: {
    signal: {
      target: 2.4,
      harmonics: [1, 0.4, 0.2],
      noise: 0.3,
      interference: { freq: 7.4, amp: 0.9 },
    },
    found: "The old drone's log is on your scope, buried under Rime's hum.",
    lock: 'Log recovered. Last entry: "Charted to here. If you are reading this, keep going." Inside the hull, a brass compass. The First Cartographer\'s Compass is in your hold.',
  },
};

export const SIDE_TEXT = {
  shardTaken: 'The ice is silent now. You already have its shard.',
  nebulaQuiet:
    'Ionised gas, glowing faintly. The old drone drifts on, quiet now. You carry its compass.',
  cogGlare:
    'Something rattles loose in the machinery, but the pulse glare hides it. Wait for the quiet.',
  cogFound:
    'In the quiet between pulses, a loose cog tumbles free of the Orrery. You catch it. The Orrery Cog is in your hold.',
  cogTaken: 'The Orrery turns, a little smoother without its loose cog.',
  emberFound: [
    'You sing the dying star its own sad chord. It answers, faintly, and lets go of the last of its light.',
    'A small warm seed drifts into your grapple. The Ember Seed is in your hold.',
  ],
  emberTaken: 'The dying star is quiet now. You carry its last light.',
  answered:
    'The Choir has already answered. The dying star hums on, lower and sadder.',
  holotape: [
    'You thank the dark, and something thanks you back.',
    'A small holotape slides out of the console, labelled "Episode 404". The Episode 404 Holotape is in your hold.',
  ],
  holotapeAgain: 'You are welcome. Curiosity suits you.',
  allFound:
    "Five curios. Your hold is full, and the star chart marks a new place: the Cartographer's Rest.",
} as const;

/** Progressive hints per objective; `hint` walks down the list. */
export const HINTS: Record<string, readonly string[]> = {
  'find-halcyon': [
    'The signal is louder near Thessaly.',
    'Something is buried in the ice around Thessaly.',
    'Try `scan rings`.',
  ],
  'tune-halcyon': [
    'The scope shows the fragment against your tuning. Line the waves up.',
    'Use `tune up` and `tune down` until clarity passes 90%.',
    'Try `tune 4.2`, then `lock`.',
  ],
  'jump-vesper': ['Your chart has a new system on it.', 'Try `jump vesper`.'],
  'find-vesper': [
    'Rime is loud. Hollow is quiet.',
    'Quiet things hide beacons. Try `scan hollow`.',
  ],
  'filter-vesper': [
    "Rime's hum is drowning the fragment out.",
    "Rime's hum sits high on the band. Cut it with a filter.",
    'Try `filter high`, then tune.',
  ],
  'tune-vesper': [
    'Nudge the tuning until clarity passes 90%.',
    'Try `tune 4.8`, then `lock`.',
  ],
  'jump-orrery': [
    'A ring of machinery is on your chart.',
    'Try `jump orrery`.',
  ],
  'find-orrery': ['The Orrery was built to listen.', 'Try `scan orrery`.'],
  'tune-orrery': [
    'The note sits higher than the others.',
    'Try `tune 6`, then `lock`.',
  ],
  'jump-choir': [
    'The scope shows the pulsar beat. The shaded window is the quiet.',
    'Wait for QUIET on the scope, then jump.',
    'Have `jump choir` typed and press Enter when the scope says QUIET.',
  ],
  'chord-choir': [
    'Four, five, six. The lowest note is the four.',
    'Focus each fragment and tune it. If the lowest is 4.6, you want about 5.75 and 6.9.',
    'One solution: focus halcyon, tune 4; focus vesper, tune 5; focus orrery, tune 6. Then `sing`.',
  ],
  ended: ['The Choir is quiet now. Type `restart` to fly again.'],
};
