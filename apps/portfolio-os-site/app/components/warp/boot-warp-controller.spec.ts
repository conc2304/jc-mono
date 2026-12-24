import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { FakeTimeline, timelines } = vi.hoisted(() => {
  const timelines: InstanceType<typeof FakeTimeline>[] = [];
  class FakeTimeline {
    killed = false;
    sets: Array<{ target: unknown; vars: object; position?: unknown }> = [];
    private queued: Array<() => void> = [];
    private readonly onComplete?: () => void;
    constructor(vars?: { onComplete?: () => void }) {
      this.onComplete = vars?.onComplete;
      timelines.push(this);
    }
    to() {
      return this;
    }
    from() {
      return this;
    }
    fromTo() {
      return this;
    }
    set(target: unknown, vars: object, position?: unknown) {
      this.sets.push({ target, vars, position });
      return this;
    }
    add() {
      return this;
    }
    addLabel() {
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
  BootWarpController,
  type BootWarpControllerDeps,
  resolveWarpMode,
  type WarpMode,
  type WarpPhase,
} from './boot-warp-controller';

const makeTorus = () => {
  let onTick: ((n: number) => void) | undefined;
  return {
    getBackdropColor: vi.fn(() => '#f5f7fa'),
    playBackdrop: vi.fn(() => new FakeTimeline()),
    playTunnel: vi.fn(() => new FakeTimeline()),
    playLockCountdown: vi.fn(
      (_count?: number, options?: { onTick?: (n: number) => void }) => {
        onTick = options?.onTick;
        return new FakeTimeline();
      }
    ),
    playJump: vi.fn(() => new FakeTimeline()),
    settleTunnel: vi.fn(),
    portalTo: vi.fn(() => null),
    resetTransition: vi.fn(),
    tick: (n: number) => onTick?.(n),
  };
};

const makeStarfield = () => ({
  rampIn: vi.fn(() => new FakeTimeline()),
  holdWarp: vi.fn(),
  dropOut: vi.fn(() => new FakeTimeline()),
  dispose: vi.fn(),
});

const setup = (mode: WarpMode, withTorus = true) => {
  const bootRoot = document.createElement('div');
  bootRoot.innerHTML = '<div data-boot-torus></div>';
  const torus = withTorus ? makeTorus() : null;
  const starfield = makeStarfield();
  const phases: WarpPhase[] = [];
  const deps: BootWarpControllerDeps = {
    mode,
    torus: torus as unknown as BootWarpControllerDeps['torus'],
    bootRoot,
    torusHost: document.createElement('div'),
    starfieldLayer: document.createElement('div'),
    flash: document.createElement('div'),
    createStarfield: vi.fn(() => starfield),
    backdropColor: '#101014',
    navigateHome: vi.fn(),
    onPhase: (phase) => phases.push(phase),
    onCountdown: vi.fn(),
  };
  const controller = new BootWarpController(deps);
  return { controller, deps, torus, starfield, phases };
};

const master = () => timelines[0];
const latest = () => timelines[timelines.length - 1];

beforeEach(() => {
  timelines.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('resolveWarpMode', () => {
  it('maps layouts and reduced motion to modes', () => {
    expect(resolveWarpMode('desktop', false)).toBe('full');
    expect(resolveWarpMode('tablet', false)).toBe('compact');
    expect(resolveWarpMode('mobile', false)).toBe('compact');
    expect(resolveWarpMode('desktop', true)).toBe('reduced');
  });
});

describe('BootWarpController', () => {
  it('runs the full desktop sequence and assembles the HUD', async () => {
    const { controller, deps, torus, starfield, phases } = setup('full');
    controller.start();

    expect(torus?.portalTo).toHaveBeenCalledWith(deps.torusHost);
    expect(torus?.playBackdrop).toHaveBeenCalled();
    // The sky is built up front in the torus's own color, not swapped in at the jump.
    expect(deps.createStarfield).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      '#f5f7fa'
    );
    expect(torus?.playTunnel).toHaveBeenCalled();
    expect(torus?.playLockCountdown).toHaveBeenCalledWith(
      3,
      expect.objectContaining({ interval: expect.any(Number) })
    );
    expect(torus?.playJump).toHaveBeenCalled();

    torus?.tick(3);
    expect(deps.onCountdown).toHaveBeenCalledWith(3);

    master().flush();
    expect(phases).toEqual(['fill', 'tunnel', 'lock', 'jump', 'hud']);
    expect(deps.navigateHome).toHaveBeenCalledTimes(1);
    expect(starfield.rampIn).toHaveBeenCalled();
    expect(deps.onCountdown).toHaveBeenLastCalledWith(null);

    const home = document.createElement('div');
    const arrivalIndex = timelines.length;
    const arrived = controller.arrive(home);
    expect(starfield.dropOut).toHaveBeenCalled();
    timelines[arrivalIndex].flush();
    await arrived;

    expect(phases[phases.length - 1]).toBe('done');
    expect(starfield.dispose).toHaveBeenCalled();
  });

  it('keeps the sky hidden until the torus has filled the screen', () => {
    const { controller, deps } = setup('full');
    controller.start();

    const reveal = master().sets.find(
      (s) =>
        s.target === deps.starfieldLayer &&
        (s.vars as { autoAlpha?: number }).autoAlpha === 1
    );
    expect(reveal?.position).toBeGreaterThan(0);
  });

  it('skips the tunnel and countdown on compact layouts', () => {
    const { controller, deps, torus, phases } = setup('compact');
    controller.start();
    master().flush();

    expect(torus?.playTunnel).not.toHaveBeenCalled();
    expect(torus?.playLockCountdown).not.toHaveBeenCalled();
    expect(phases).toEqual(['fill', 'jump', 'hud']);
    expect(deps.navigateHome).toHaveBeenCalledTimes(1);
  });

  it('falls back to the compact path when the torus is not mounted', () => {
    const { controller, deps, phases } = setup('full', false);
    controller.start();
    master().flush();
    expect(phases).toEqual(['fill', 'jump', 'hud']);
    expect(deps.createStarfield).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      '#101014'
    );
  });

  it('uses a plain fade with no starfield under reduced motion', async () => {
    const { controller, deps, torus, phases } = setup('reduced');
    controller.start();
    master().flush();

    expect(deps.createStarfield).not.toHaveBeenCalled();
    expect(torus?.portalTo).not.toHaveBeenCalled();
    expect(deps.navigateHome).toHaveBeenCalledTimes(1);

    const arrived = controller.arrive(document.createElement('div'));
    latest().flush();
    await arrived;
    expect(phases).toEqual(['fill', 'hud', 'done']);
  });

  it('skips straight to /home and a quick reveal', async () => {
    const { controller, deps, phases } = setup('full');
    controller.start();
    controller.skip();

    expect(master().killed).toBe(true);
    expect(deps.navigateHome).toHaveBeenCalledTimes(1);
    expect(deps.onCountdown).toHaveBeenLastCalledWith(null);
    expect(phases).toEqual(['fill', 'hud']);

    const arrived = controller.arrive(document.createElement('div'));
    latest().flush();
    await arrived;
    expect(phases[phases.length - 1]).toBe('done');
  });

  it('finishes a skip that lands mid-assembly', async () => {
    const { controller, phases } = setup('full');
    controller.start();
    master().flush();
    const arrived = controller.arrive(document.createElement('div'));

    controller.skip();
    await arrived;
    expect(phases[phases.length - 1]).toBe('done');
  });

  it('reveals anyway when the HUD never reports in', () => {
    vi.useFakeTimers();
    const { controller, deps, phases } = setup('compact');
    deps.arrivalTimeoutMs = 1000;
    controller.start();
    master().flush();
    expect(phases[phases.length - 1]).toBe('hud');

    vi.advanceTimersByTime(1000);
    expect(phases[phases.length - 1]).toBe('done');
  });

  it('resolves arrivals immediately when no warp is running', async () => {
    const { controller, phases } = setup('full');
    await controller.arrive(document.createElement('div'));
    expect(phases).toEqual([]);
  });

  it('ignores a second start while running', () => {
    const { controller, phases } = setup('full');
    controller.start();
    controller.start();
    expect(phases).toEqual(['fill']);
  });
});
