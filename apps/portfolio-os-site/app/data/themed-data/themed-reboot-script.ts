import { BootMessage } from '@jc/boot-loader';

export interface RebootScript {
  /** Typed out over the dimming desktop before the screen powers off. */
  shutdown: BootMessage[];
  bios: {
    title: string;
    /** Revealed one per tick after the memory test. */
    lines: string[];
    memoryKb: number;
  };
}

const DEFAULT_BIOS: RebootScript['bios'] = {
  title: 'JC-OS BIOS v2.6',
  lines: [
    'Detecting drives ...... JC-ARCHIVE OK',
    'Boot device: /dev/portfolio',
    'Loading boot sector ...',
  ],
  memoryKb: 655360,
};

export const DefaultRebootScript: RebootScript = {
  shutdown: [
    '> Saving desktop layout...',
    '> Stopping window manager...',
    '> Unmounting /home...',
    '> Syncing disks...',
    '> System halted.',
  ],
  bios: DEFAULT_BIOS,
};

// key is id of theme
export const ThemedRebootScripts: Record<string, Partial<RebootScript>> = {
  'developer-terminal': {
    shutdown: [
      '$ sudo shutdown -r now',
      '> Stopping portfolio.service...',
      ['> Unmounting /home...', 'tiles saved, probably'],
      '> Syncing disks...',
      '> reboot: Restarting system',
    ],
  },
  'neon-cyberpunk': {
    shutdown: [
      '> Jacking out of the grid...',
      '> Flushing neural cache...',
      ['> Unmounting /home...', 'ghosts left behind'],
      '> Severing uplink...',
      '> System halted.',
    ],
    bios: { ...DEFAULT_BIOS, title: 'NEURO-BIOS 2077 rev.C' },
  },
  'blade-runner': {
    shutdown: [
      '> Retiring active processes...',
      '> Archiving memories...',
      ['> Unmounting /home...', 'like tears in rain'],
      '> System halted.',
    ],
    bios: { ...DEFAULT_BIOS, title: 'TYRELL BIOS NEXUS-6' },
  },
  'signal-404': {
    shutdown: [
      '> Losing signal...',
      '> Folding holographic layers...',
      ['> Unmounting /home...', 'the signal remembers'],
      '> Carrier lost.',
    ],
    bios: {
      ...DEFAULT_BIOS,
      title: 'SIGNAL-BIOS // 404 EDITION',
      lines: [
        'Scanning frequencies ...... FOUND',
        'Boot device: /dev/signal',
        'Reacquiring carrier ...',
      ],
    },
  },
};

export const getRebootScript = (themeId = ''): RebootScript => ({
  ...DefaultRebootScript,
  ...ThemedRebootScripts[themeId],
});
