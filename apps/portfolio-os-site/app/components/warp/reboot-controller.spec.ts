import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { FakeTimeline, timelines } = vi.hoisted(() => {
  const timelines: InstanceType<typeof FakeTimeline>[] = [];
  class FakeTimeline {
    killed = false;
    private queued: Array<() => void> = [];
    private readonly onComplete?: () => void;
    constructor(vars?: { onComplete?: () => void }) {
      this.onComplete = vars?.onComplete;
      timelines.push(this);
    }
    to() {
      return this;
    }
    fromTo() {
      return this;
    }
    set() {
      return this;
    }
    call(fn: () => void) {
      this.queued.push(fn);
      return this;
    }
    kill() {
      this.killed = true;
      return this;
    }
    progress(value: number) {
      if (value === 1) this.flush();
      return this;
    }
    /** Runs queued callbacks in order, then completes. */
    flush() {
      if (this.killed) return;
      const queued = this.queued;
      this.queued = [];
      queued.forEach((fn) => fn());
      this.onComplete?.();
    }
  }
  return { FakeTimeline, timelines };
});

vi.mock('gsap', () => {
  const gsap = {
    timeline: (vars?: { onComplete?: () => void }) => new FakeTimeline(vars),
    set: vi.fn(),
  };
  return { default: gsap, gsap };
});

import {
  REBOOT_SEQUENCES,
  RebootController,
  type RebootPhase,
  shouldInterceptReboot,
} from './reboot-controller';

import type { WarpMode } from './boot-warp-controller';

const flushLatest = () => timelines[timelines.length - 1].flush();

const setup = (mode: WarpMode) => {
  const screen = document.createElement('div');
  screen.innerHTML =
    '<div data-warp-hud="banner"></div><div data-warp-hud="tiles"><div></div><div></div></div>';
  const phases: RebootPhase[] = [];
  const navigateBoot = vi.fn();
  const controller = new RebootController({
    mode,
    screen,
    backdrop: document.createElement('div'),
    blackout: document.createElement('div'),
    dot: document.createElement('div'),
    navigateBoot,
    onPhase: (phase) => phases.push(phase),
    arrivalTimeoutMs: 1000,
  });
  return { controller, phases, navigateBoot };
};

/** Drives shutdown and CRT-off through to the BIOS beat. */
const runToBios = (controller: RebootController) => {
  controller.start();
  controller.completeShutdown();
  flushLatest();
  flushLatest();
};

describe('RebootController', () => {
  beforeEach(() => {
    timelines.length = 0;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['full', 'compact'] as const)(
    'plays the %s sequence in order and navigates once',
    async (mode) => {
      const { controller, phases, navigateBoot } = setup(mode);
      runToBios(controller);
      expect(navigateBoot).toHaveBeenCalledTimes(1);
      expect(controller.phase).toBe('bios');

      const arrived = controller.arriveBoot(document.createElement('div'));
      flushLatest();
      expect(controller.phase).toBe('poweron');
      flushLatest();
      await arrived;

      expect(phases).toEqual(REBOOT_SEQUENCES[mode]);
      expect(navigateBoot).toHaveBeenCalledTimes(1);
    }
  );

  it('powers off only once the log and the fold-out are both done', () => {
    const { controller } = setup('full');
    controller.start();
    expect(controller.phase).toBe('shutdown');
    controller.completeShutdown();
    expect(controller.phase).toBe('shutdown');
    flushLatest();
    expect(controller.phase).toBe('off');
  });

  it('holds the BIOS until the boot screen arrives', () => {
    const { controller } = setup('full');
    runToBios(controller);
    flushLatest();
    expect(controller.phase).toBe('bios');
    controller.arriveBoot(document.createElement('div'));
    expect(controller.phase).toBe('poweron');
  });

  it('fades straight through in reduced mode', async () => {
    const { controller, phases, navigateBoot } = setup('reduced');
    controller.start();
    flushLatest();
    expect(navigateBoot).toHaveBeenCalledTimes(1);
    const arrived = controller.arriveBoot(document.createElement('div'));
    flushLatest();
    await arrived;
    expect(phases).toEqual(REBOOT_SEQUENCES.reduced);
  });

  it.each(['shutdown', 'off', 'bios'] as const)(
    'skips from %s to a quick power-on',
    async (from) => {
      const { controller, navigateBoot } = setup('full');
      controller.start();
      if (from !== 'shutdown') {
        controller.completeShutdown();
        flushLatest();
      }
      if (from === 'bios') flushLatest();
      expect(controller.phase).toBe(from);

      controller.skip();
      expect(navigateBoot).toHaveBeenCalledTimes(1);
      const arrived = controller.arriveBoot(document.createElement('div'));
      expect(controller.phase).toBe('poweron');
      flushLatest();
      await arrived;
      expect(controller.phase).toBe('done');
      expect(navigateBoot).toHaveBeenCalledTimes(1);
    }
  );

  it('skipping the power-on completes it', () => {
    const { controller } = setup('full');
    runToBios(controller);
    flushLatest();
    controller.arriveBoot(document.createElement('div'));
    expect(controller.phase).toBe('poweron');
    controller.skip();
    expect(controller.phase).toBe('done');
  });

  it('finishes on its own if the boot screen never arrives', () => {
    const { controller } = setup('full');
    runToBios(controller);
    vi.advanceTimersByTime(1000);
    expect(controller.phase).toBe('done');
  });

  it('dispose kills timelines and resolves a pending arrival', async () => {
    const { controller } = setup('full');
    runToBios(controller);
    flushLatest();
    const arrived = controller.arriveBoot(document.createElement('div'));
    controller.dispose();
    await arrived;
    expect(timelines.every((t) => t.killed)).toBe(true);
  });
});

describe('shouldInterceptReboot', () => {
  const home = { pathname: '/home/projects' };

  it('intercepts navigation from the desktop to the boot screen', () => {
    expect(shouldInterceptReboot(home, { pathname: '/' }, false)).toBe(true);
  });

  it('lets the reboot navigation itself through', () => {
    expect(
      shouldInterceptReboot(
        home,
        { pathname: '/', state: { reboot: true } },
        false
      )
    ).toBe(false);
  });

  it('ignores other routes and an in-flight reboot', () => {
    expect(shouldInterceptReboot(home, { pathname: '/home' }, false)).toBe(
      false
    );
    expect(
      shouldInterceptReboot({ pathname: '/' }, { pathname: '/' }, false)
    ).toBe(false);
    expect(shouldInterceptReboot(home, { pathname: '/' }, true)).toBe(false);
  });
});
