import gsap from 'gsap';

import type { WarpMode } from './boot-warp-controller';

export type RebootPhase =
  | 'idle'
  | 'shutdown'
  | 'off'
  | 'bios'
  | 'poweron'
  | 'done';

export const REBOOT_SEQUENCES: Record<WarpMode, readonly RebootPhase[]> = {
  full: ['shutdown', 'off', 'bios', 'poweron', 'done'],
  compact: ['shutdown', 'off', 'bios', 'poweron', 'done'],
  reduced: ['shutdown', 'poweron', 'done'],
};

export interface RebootLocationState {
  reboot?: boolean;
}

interface PathLike {
  pathname: string;
  state?: unknown;
}

/** Navigations from the desktop back to the boot screen play the reboot. */
export const shouldInterceptReboot = (
  current: PathLike,
  next: PathLike,
  running: boolean
): boolean =>
  !running &&
  current.pathname.startsWith('/home') &&
  next.pathname === '/' &&
  !(next.state as RebootLocationState | null)?.reboot;

export interface RebootControllerDeps {
  mode: WarpMode;
  /** The /home container that collapses like a CRT. */
  screen: HTMLElement | null;
  /** Fixed black layer under the page, revealed around the collapsing screen. */
  backdrop: HTMLElement;
  /** Black layer above everything for the off and BIOS beats. */
  blackout: HTMLElement;
  /** Phosphor dot left behind when the screen collapses. */
  dot: HTMLElement;
  navigateBoot: () => void;
  onPhase: (phase: RebootPhase) => void;
  /** How long to wait for the boot screen before revealing anyway. */
  arrivalTimeoutMs?: number;
}

const TIMING = {
  full: { shutdownMin: 1, shutdownMax: 2.6, black: 0.3, bios: 0.9 },
  compact: { shutdownMin: 0.6, shutdownMax: 1.6, black: 0.2, bios: 0.4 },
  crt: { collapseY: 0.25, collapseX: 0.12, dot: 0.25 },
  powerOn: { expandX: 0.15, expandY: 0.3, flicker: 0.05 },
  reduced: { fade: 0.3 },
} as const;

const DIM = 'saturate(0.3) brightness(0.7)';
const FLARE = 'saturate(0.3) brightness(3)';

export class RebootController {
  phase: RebootPhase = 'idle';

  private timelines: gsap.core.Animation[] = [];
  private logDone = false;
  private foldDone = false;
  private biosElapsed = false;
  private navigated = false;
  private skipped = false;
  private bootRoot: HTMLElement | null = null;
  private arrival: Promise<void> | null = null;
  private resolveArrival: (() => void) | null = null;
  private arrivalTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly deps: RebootControllerDeps) {}

  get mode(): WarpMode {
    return this.deps.mode;
  }

  get running(): boolean {
    return this.phase !== 'idle' && this.phase !== 'done';
  }

  start(): void {
    if (this.phase !== 'idle') return;
    this.setPhase('shutdown');
    const { mode, screen } = this.deps;

    if (mode === 'reduced') {
      const tl = this.track(gsap.timeline());
      if (screen) {
        tl.to(screen, { opacity: 0, duration: TIMING.reduced.fade });
      }
      tl.call(() => {
        this.biosElapsed = true;
        this.navigate();
      });
      return;
    }

    const { shutdownMin, shutdownMax } = TIMING[mode];
    const tl = this.track(gsap.timeline());
    if (screen) {
      const pick = (name: string) =>
        Array.from(
          screen.querySelectorAll<HTMLElement>(`[data-warp-hud="${name}"]`)
        );
      const chrome = [...pick('controls'), ...pick('social')];
      // Tiles carry React-managed transforms, so they only fade.
      const tiles = pick('tiles').flatMap(
        (el) => Array.from(el.children) as HTMLElement[]
      );
      const banner = pick('banner');

      tl.fromTo(
        screen,
        { filter: 'saturate(1) brightness(1)' },
        { filter: DIM, duration: shutdownMin, ease: 'power1.in' },
        0
      )
        .to(chrome, { opacity: 0, y: 12, duration: 0.3, stagger: 0.06 }, 0.1)
        .to(
          [...tiles].reverse(),
          {
            opacity: 0,
            duration: 0.25,
            stagger: tiles.length ? Math.min(0.06, 0.5 / tiles.length) : 0,
          },
          0.25
        )
        .to(banner, { opacity: 0, y: -12, duration: 0.3 }, shutdownMin - 0.3);
    }
    tl.call(
      () => {
        this.foldDone = true;
        this.maybePowerOff();
      },
      [],
      shutdownMin
    ).call(() => this.completeShutdown(), [], shutdownMax);
  }

  /** The shutdown log finished typing. */
  completeShutdown(): void {
    this.logDone = true;
    this.maybePowerOff();
  }

  /** Called by the boot screen once it has mounted under the blackout. */
  arriveBoot(bootRoot: HTMLElement): Promise<void> {
    if (!this.running) {
      gsap.set(bootRoot, { opacity: 1 });
      return Promise.resolve();
    }
    if (this.bootRoot === bootRoot && this.arrival) return this.arrival;
    this.bootRoot = bootRoot;
    this.arrival = new Promise<void>((resolve) => {
      this.resolveArrival = resolve;
    });
    this.maybePowerOn();
    return this.arrival;
  }

  skip(): void {
    if (!this.running || this.skipped) return;
    this.skipped = true;
    if (this.phase === 'poweron') {
      this.timelines.forEach((t) => t.progress(1));
      return;
    }
    this.killTimelines();
    gsap.set([this.deps.blackout, this.deps.backdrop], { autoAlpha: 1 });
    gsap.set(this.deps.dot, { autoAlpha: 0 });
    this.biosElapsed = true;
    if (!this.navigated) this.navigate();
    else this.maybePowerOn();
  }

  dispose(): void {
    this.killTimelines();
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.arrivalTimer = null;
    this.hideLayers();
    this.resolveArrival?.();
    this.resolveArrival = null;
  }

  private setPhase(phase: RebootPhase) {
    this.phase = phase;
    this.deps.onPhase(phase);
  }

  private track<T extends gsap.core.Animation>(tl: T): T {
    this.timelines.push(tl);
    return tl;
  }

  private killTimelines() {
    this.timelines.forEach((t) => t.kill());
    this.timelines = [];
  }

  private maybePowerOff() {
    if (this.phase !== 'shutdown' || !this.logDone || !this.foldDone) return;
    this.powerOff();
  }

  /** Collapses the desktop to a line, then a dot, then darkness. */
  private powerOff() {
    const mode = this.deps.mode as Exclude<WarpMode, 'reduced'>;
    const { screen, backdrop, blackout, dot } = this.deps;
    const { collapseY, collapseX, dot: dotFade } = TIMING.crt;
    this.setPhase('off');

    const tl = this.track(gsap.timeline());
    tl.set(backdrop, { autoAlpha: 1 });
    if (screen) {
      tl.to(screen, {
        scaleY: 0.006,
        filter: FLARE,
        transformOrigin: '50% 50%',
        duration: collapseY,
        ease: 'power3.in',
      }).to(screen, { scaleX: 0, duration: collapseX, ease: 'power2.in' });
    }
    tl.set(blackout, { autoAlpha: 1 })
      .fromTo(
        dot,
        { autoAlpha: 1, scale: 1 },
        {
          autoAlpha: 0,
          scale: 0,
          duration: dotFade,
          ease: 'power2.in',
          immediateRender: false,
        }
      )
      .call(() => this.navigate())
      .call(() => this.enterBios(), [], `+=${TIMING[mode].black}`);
  }

  private navigate() {
    if (this.navigated) return;
    this.navigated = true;
    this.deps.navigateBoot();
    this.arrivalTimer = setTimeout(
      () => this.finish(),
      this.deps.arrivalTimeoutMs ?? 6000
    );
  }

  private enterBios() {
    this.setPhase('bios');
    const mode = this.deps.mode as Exclude<WarpMode, 'reduced'>;
    this.track(gsap.timeline()).call(
      () => {
        this.biosElapsed = true;
        this.maybePowerOn();
      },
      [],
      TIMING[mode].bios
    );
  }

  private maybePowerOn() {
    if (!this.bootRoot || !this.biosElapsed) return;
    if (this.phase === 'poweron' || this.phase === 'done') return;
    this.powerOn(this.bootRoot);
  }

  /** Expands the boot screen out of a thin line, like a CRT warming up. */
  private powerOn(bootRoot: HTMLElement) {
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.arrivalTimer = null;
    this.killTimelines();
    this.setPhase('poweron');
    const { blackout, backdrop, dot } = this.deps;
    const tl = this.track(gsap.timeline({ onComplete: () => this.finish() }));
    gsap.set(dot, { autoAlpha: 0 });

    if (this.skipped || this.deps.mode === 'reduced') {
      tl.fromTo(
        bootRoot,
        { opacity: 0 },
        { opacity: 1, duration: TIMING.reduced.fade }
      )
        .to(blackout, { autoAlpha: 0, duration: TIMING.reduced.fade }, 0)
        .set(backdrop, { autoAlpha: 0 })
        .set(bootRoot, { clearProps: 'opacity' });
      return;
    }

    const { expandX, expandY, flicker } = TIMING.powerOn;
    tl.set(bootRoot, {
      opacity: 1,
      scaleX: 0.2,
      scaleY: 0.006,
      filter: 'brightness(3)',
      transformOrigin: '50% 50%',
    })
      .to(blackout, { autoAlpha: 0, duration: 0.15 }, 0)
      .to(bootRoot, { scaleX: 1, duration: expandX, ease: 'power2.out' }, 0)
      .to(bootRoot, {
        scaleY: 1,
        filter: 'brightness(1)',
        duration: expandY,
        ease: 'power3.out',
      })
      .to(bootRoot, {
        opacity: 0.6,
        duration: flicker,
        yoyo: true,
        repeat: 3,
      })
      .set(backdrop, { autoAlpha: 0 })
      .set(bootRoot, {
        clearProps: 'opacity,transform,transformOrigin,filter',
      });
  }

  private finish() {
    if (this.phase === 'done') return;
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.arrivalTimer = null;
    this.hideLayers();
    if (this.bootRoot) gsap.set(this.bootRoot, { clearProps: 'opacity' });
    this.setPhase('done');
    this.resolveArrival?.();
    this.resolveArrival = null;
  }

  private hideLayers() {
    gsap.set([this.deps.blackout, this.deps.backdrop, this.deps.dot], {
      autoAlpha: 0,
    });
  }
}
