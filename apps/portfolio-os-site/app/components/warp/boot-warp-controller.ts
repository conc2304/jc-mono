import gsap from 'gsap';

import type {
  BootLayoutVariant,
  TorusFieldTransitionHandle,
} from '@jc/boot-loader';

export type WarpPhase =
  | 'idle'
  | 'fill'
  | 'tunnel'
  | 'lock'
  | 'jump'
  | 'hud'
  | 'done';

/** full = desktop cinematic, compact = tablet/mobile, reduced = prefers-reduced-motion. */
export type WarpMode = 'full' | 'compact' | 'reduced';

export const WARP_SEQUENCES: Record<WarpMode, readonly WarpPhase[]> = {
  full: ['fill', 'tunnel', 'lock', 'jump', 'hud', 'done'],
  compact: ['fill', 'jump', 'hud', 'done'],
  reduced: ['fill', 'hud', 'done'],
};

export const resolveWarpMode = (
  layout: BootLayoutVariant,
  reducedMotion: boolean
): WarpMode => {
  if (reducedMotion) return 'reduced';
  return layout === 'desktop' ? 'full' : 'compact';
};

/** HUD pieces in reveal order; matched against `data-warp-hud` values. */
export const HUD_ORDER = [
  'frame',
  'banner',
  'tiles',
  'controls',
  'social',
  'backdrop',
] as const;

export interface WarpStarfieldLike {
  rampIn(duration?: number): gsap.core.Timeline;
  holdWarp(): void;
  dropOut(duration?: number): gsap.core.Timeline;
  dispose(): void;
}

export interface BootWarpControllerDeps {
  mode: WarpMode;
  torus: TorusFieldTransitionHandle | null;
  bootRoot: HTMLElement | null;
  /** Fixed layer the torus canvas is portaled into for the fill. */
  torusHost: HTMLElement;
  /** Fixed layer under the page that holds the starfield canvas. */
  starfieldLayer: HTMLElement;
  flash: HTMLElement;
  createStarfield: (
    canvas: HTMLCanvasElement,
    background: string
  ) => WarpStarfieldLike | null;
  /** Sky color when the torus can't report its own background. */
  backdropColor: string;
  navigateHome: () => void;
  onPhase: (phase: WarpPhase) => void;
  /** Countdown beat (n…1), 0 for "lock", null to hide. */
  onCountdown: (value: number | null) => void;
  /** How long to hold the warp for the HUD before revealing anyway. */
  arrivalTimeoutMs?: number;
}

const TIMING = {
  full: { fill: 0.8, tunnel: 1.4, beat: 0.45, jump: 0.7 },
  compact: { fill: 0.5, jump: 0.6 },
  reduced: { fade: 0.35 },
} as const;

export class BootWarpController {
  phase: WarpPhase = 'idle';

  private master: gsap.core.Timeline | null = null;
  private arrivalTl: gsap.core.Timeline | null = null;
  private arrival: { container: HTMLElement; promise: Promise<void> } | null =
    null;
  private resolveArrival: (() => void) | null = null;
  private starfield: WarpStarfieldLike | null = null;
  private starfieldCanvas: HTMLCanvasElement | null = null;
  /** Panel decorations cloned onto the torus host for the fill. */
  private hostExtras: HTMLElement[] = [];
  private navigated = false;
  private skipped = false;
  private arrivalTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly deps: BootWarpControllerDeps) {}

  get mode(): WarpMode {
    return this.deps.mode;
  }

  start(): void {
    if (this.phase !== 'idle') return;
    const { mode } = this.deps;
    this.master = gsap.timeline();
    this.setPhase('fill');

    if (mode === 'reduced') {
      this.fadeBootRoot(TIMING.reduced.fade);
      this.master.call(() => this.navigate(), [], TIMING.reduced.fade);
      return;
    }

    const torus = this.deps.torus;
    const fill = mode === 'full' ? TIMING.full.fill : TIMING.compact.fill;
    const filled = this.fillScreen(fill);
    this.dismissBootPanels(fill * 0.85);
    this.raiseSky(filled ? fill : null, fill * 0.75);

    if (mode === 'full' && torus && filled) {
      const { tunnel } = TIMING.full;
      this.master
        .call(() => this.setPhase('tunnel'), [], fill)
        .add(torus.playTunnel(tunnel), fill);
      if (this.starfieldCanvas) {
        // Stars surface at the far end of the tunnel before the jump.
        this.master.to(
          this.starfieldCanvas,
          { opacity: 1, duration: tunnel * 0.8, ease: 'power1.in' },
          fill + tunnel * 0.3
        );
      }
      this.master
        .call(() => this.setPhase('lock'))
        .add(
          torus.playLockCountdown(3, {
            interval: TIMING.full.beat,
            onTick: (n) => this.deps.onCountdown(n),
          })
        );
      this.addJump(TIMING.full.jump, torus);
    } else {
      this.addJump(TIMING.compact.jump, null);
    }
  }

  /** Called by /home once the HUD is mounted under the overlay. */
  arrive(container: HTMLElement): Promise<void> {
    if (this.arrival?.container === container) return this.arrival.promise;

    if (this.phase === 'idle' || this.phase === 'done') {
      gsap.set(container, { opacity: 1 });
      return Promise.resolve();
    }

    const promise = new Promise<void>((resolve) => {
      this.resolveArrival = resolve;
    });
    this.arrival = { container, promise };
    if (this.navigated) this.revealHud(container);
    return promise;
  }

  skip(): void {
    if (this.phase === 'idle' || this.phase === 'done' || this.skipped) return;
    this.skipped = true;
    this.master?.kill();
    this.master = null;
    this.deps.onCountdown(null);
    gsap.set(this.deps.torusHost, { autoAlpha: 0 });
    gsap.set(this.deps.flash, { opacity: 0 });
    if (this.deps.bootRoot) gsap.set(this.deps.bootRoot, { opacity: 0 });

    if (this.arrivalTl) {
      this.arrivalTl.progress(1);
      return;
    }
    if (!this.navigated) this.navigate();
    else if (this.arrival) this.revealHud(this.arrival.container);
  }

  dispose(): void {
    this.master?.kill();
    this.arrivalTl?.kill();
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.disposeStarfield();
    this.deps.torus?.resetTransition();
    this.resolveArrival?.();
    this.resolveArrival = null;
  }

  private setPhase(phase: WarpPhase) {
    this.phase = phase;
    this.deps.onPhase(phase);
  }

  private fadeBootRoot(duration: number) {
    const { bootRoot } = this.deps;
    if (!bootRoot || !this.master) return;
    this.master.to(bootRoot, { opacity: 0, duration, ease: 'power2.out' }, 0);
  }

  /** The rest of the boot screen recedes while the torus expands over it. */
  private dismissBootPanels(duration: number) {
    const { bootRoot } = this.deps;
    if (!bootRoot || !this.master) return;
    this.master.to(
      bootRoot,
      {
        opacity: 0,
        scale: 0.94,
        filter: 'blur(4px)',
        transformOrigin: '50% 50%',
        duration,
        ease: 'power2.in',
      },
      0
    );
  }

  /**
   * Puts the starfield directly behind the torus, painted in the torus's own
   * background, so the tunnel and the warp read as one continuous space.
   * With a torus, the sky only appears once the torus covers the viewport, so
   * it never paints over the boot screen; without one it fades in instead.
   */
  private raiseSky(revealAt: number | null, fade: number) {
    const { starfieldLayer, torus } = this.deps;
    if (!this.master) return;
    const sky = torus?.getBackdropColor() ?? this.deps.backdropColor;
    gsap.set(starfieldLayer, { backgroundColor: sky, autoAlpha: 0 });
    this.ensureStarfield(sky);
    if (this.starfieldCanvas) gsap.set(this.starfieldCanvas, { opacity: 0 });
    if (revealAt !== null) {
      this.master.set(starfieldLayer, { autoAlpha: 1 }, revealAt);
      return;
    }
    this.master.fromTo(
      starfieldLayer,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: fade, ease: 'power2.out' },
      0
    );
  }

  /** Lifts the torus canvas out of its panel and grows it to the viewport. */
  private fillScreen(duration: number): boolean {
    const { torus, bootRoot, torusHost } = this.deps;
    const source = bootRoot?.querySelector<HTMLElement>('[data-boot-torus]');
    if (!torus || !source || !this.master) return false;

    const rect = source.getBoundingClientRect();
    gsap.set(torusHost, {
      autoAlpha: 1,
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      scale: 1,
    });
    torus.portalTo(torusHost);
    this.master.add(torus.playBackdrop(duration), 0);

    const scanLines = source
      .querySelector('.ScanLinesOverlay--component')
      ?.cloneNode(true);
    if (scanLines instanceof HTMLElement) {
      torusHost.appendChild(scanLines);
      this.hostExtras.push(scanLines);
      this.master.to(scanLines, { opacity: 0, duration, ease: 'power1.in' }, 0);
    }

    this.master.to(
      torusHost,
      {
        top: 0,
        left: 0,
        width: window.innerWidth,
        height: window.innerHeight,
        duration,
        ease: 'power3.inOut',
      },
      0
    );
    return true;
  }

  private addJump(duration: number, torus: TorusFieldTransitionHandle | null) {
    const master = this.master;
    if (!master) return;
    const { torusHost, flash } = this.deps;

    master.addLabel('jump').call(() => {
      this.setPhase('jump');
      this.deps.onCountdown(null);
      this.starfield?.rampIn(duration);
    });
    if (this.starfieldCanvas) {
      master.to(
        this.starfieldCanvas,
        { opacity: 1, duration: duration * 0.4 },
        'jump'
      );
    }
    if (torus && this.deps.mode === 'full') {
      master.add(torus.playJump(duration), 'jump');
    } else {
      master.to(torusHost, { scale: 1.6, duration, ease: 'power3.in' }, 'jump');
    }
    // The rings dissolve into the sky as the camera passes them; navigating
    // unmounts the torus, so wait until it's fully gone.
    master
      .to(
        torusHost,
        { autoAlpha: 0, duration: duration * 0.45, ease: 'power1.in' },
        `jump+=${duration * 0.5}`
      )
      .to(
        flash,
        { opacity: 0.45, duration: 0.15, ease: 'power2.out' },
        `jump+=${duration * 0.75}`
      )
      .call(() => this.navigate(), [], `jump+=${duration}`)
      .to(flash, { opacity: 0, duration: 0.5, ease: 'power2.in' });
  }

  private ensureStarfield(sky: string): WarpStarfieldLike | null {
    if (this.starfield) return this.starfield;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    this.deps.starfieldLayer.appendChild(canvas);
    this.starfieldCanvas = canvas;
    this.starfield = this.deps.createStarfield(canvas, sky);
    return this.starfield;
  }

  private navigate() {
    if (this.navigated) return;
    this.navigated = true;
    this.setPhase('hud');
    this.deps.navigateHome();
    if (this.arrival) {
      this.revealHud(this.arrival.container);
      return;
    }
    this.arrivalTimer = setTimeout(
      () => this.finish(),
      this.deps.arrivalTimeoutMs ?? 8000
    );
  }

  private revealHud(container: HTMLElement) {
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.arrivalTimer = null;
    this.arrivalTl?.kill();

    const quick = this.skipped || this.deps.mode === 'reduced';
    const tl = gsap.timeline({ onComplete: () => this.finish() });
    this.arrivalTl = tl;

    if (quick) {
      tl.fromTo(container, { opacity: 0 }, { opacity: 1, duration: 0.3 }).to(
        this.deps.starfieldLayer,
        { autoAlpha: 0, duration: 0.3 },
        0
      );
      return;
    }

    const pick = (name: (typeof HUD_ORDER)[number]) =>
      Array.from(
        container.querySelectorAll<HTMLElement>(`[data-warp-hud="${name}"]`)
      );
    const frame = pick('frame');
    const banner = pick('banner');
    const tiles = pick('tiles').flatMap(
      (el) => Array.from(el.children) as HTMLElement[]
    );
    const chrome = [...pick('controls'), ...pick('social')];
    const backdrop = pick('backdrop');
    const animated = [...frame, ...banner, ...tiles, ...chrome, ...backdrop];

    gsap.set(container, { opacity: 1 });
    gsap.set(animated, { transition: 'none' });
    const tileStagger = tiles.length ? Math.min(0.06, 0.6 / tiles.length) : 0;

    tl.from(frame, {
      opacity: 0,
      scaleY: 0.02,
      transformOrigin: '50% 50%',
      duration: 0.5,
      ease: 'power3.out',
    })
      .from(
        banner,
        { opacity: 0, y: -16, duration: 0.4, ease: 'power2.out' },
        '-=0.2'
      )
      .from(
        tiles,
        {
          opacity: 0,
          filter: 'brightness(3) blur(4px)',
          duration: 0.35,
          stagger: tileStagger,
          ease: 'power2.out',
        },
        '-=0.15'
      )
      .from(
        chrome,
        { opacity: 0, y: 12, duration: 0.35, stagger: 0.08 },
        '-=0.2'
      )
      // Hold the warp behind the frame and tiles, then settle into the desktop.
      .from(backdrop, { opacity: 0, duration: 0.7 }, 1)
      .to(
        this.deps.starfieldLayer,
        { autoAlpha: 0, duration: 0.8, ease: 'power2.inOut' },
        1.1
      )
      .set(tiles, { clearProps: 'opacity,filter,transition' })
      .set([...frame, ...banner, ...chrome], {
        clearProps: 'opacity,transform,transformOrigin,transition',
      })
      .set(backdrop, { clearProps: 'opacity,transition' });
    if (this.starfield) tl.add(this.starfield.dropOut(1.4), 0.4);
  }

  private finish() {
    if (this.phase === 'done') return;
    if (this.arrivalTimer) clearTimeout(this.arrivalTimer);
    this.arrivalTimer = null;
    gsap.set([this.deps.starfieldLayer, this.deps.torusHost], {
      autoAlpha: 0,
    });
    gsap.set(this.deps.flash, { opacity: 0 });
    if (this.arrival) {
      gsap.set(this.arrival.container, { clearProps: 'opacity' });
    }
    this.disposeStarfield();
    this.setPhase('done');
    this.resolveArrival?.();
    this.resolveArrival = null;
  }

  private disposeStarfield() {
    this.starfield?.dispose();
    this.starfield = null;
    this.starfieldCanvas?.remove();
    this.starfieldCanvas = null;
    this.hostExtras.forEach((el) => el.remove());
    this.hostExtras = [];
  }
}
