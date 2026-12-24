import gsap from 'gsap';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type Quality = 'high' | 'low';

export const BASE_FOV = 50;
export const WARP_FOV = 115;
export const WARP_STRETCH = 14;

export const pickQuality = (): Quality => {
  if (typeof navigator === 'undefined') return 'high';
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const cores = navigator.hardwareConcurrency;
  return (memory !== undefined && memory <= 4) ||
    (cores !== undefined && cores <= 4)
    ? 'low'
    : 'high';
};

/** Seeded pseudo-random in [0, 1). */
const rand = (seed: number) => {
  const x = Math.sin(seed * 9301.13 + 49297.7) * 233280.1;
  return x - Math.floor(x);
};

const DARK_SKY_STARS = { cool: '#b8d4ff', warm: '#ffd9b0' };
const LIGHT_SKY_STARS = { cool: '#1f4f9c', warm: '#8a4b26' };

export function buildWarpStarfield(
  count: number,
  palette: { cool: string; warm: string } = DARK_SKY_STARS
): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color(palette.warm);
  const cool = new THREE.Color(palette.cool);
  for (let i = 0; i < count; i++) {
    const u = rand(i * 1.7) * 2 - 1;
    const theta = rand(i * 2.9) * Math.PI * 2;
    const r = 500 + rand(i * 4.3) * 900;
    const s = Math.sqrt(1 - u * u);
    positions.set(
      [r * s * Math.cos(theta), r * u, r * s * Math.sin(theta)],
      i * 3
    );
    const c = cool
      .clone()
      .lerp(warm, rand(i * 6.1))
      .multiplyScalar(0.55 + rand(i * 8.3) * 0.6);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 2.2,
    vertexColors: true,
    sizeAttenuation: false,
    depthWrite: false,
  });
  return new THREE.Points(geometry, material);
}

/** Widens the lens and stretches the starfield along z to read as warp streaks. */
export function applyWarpStretch(
  camera: THREE.PerspectiveCamera,
  starfield: THREE.Object3D,
  fov: number,
  z: number
): void {
  camera.fov = fov;
  camera.updateProjectionMatrix();
  starfield.scale.set(1, 1, z);
}

export interface WarpStarfieldSceneOptions {
  quality: Quality;
  background?: THREE.ColorRepresentation;
}

/**
 * Standalone warp starfield used by the boot → /home transition. Lives in a
 * root-level canvas so it survives the route change.
 */
export class WarpStarfieldScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 3000);
  private readonly composer: EffectComposer | null = null;
  private readonly bloom: UnrealBloomPass | null = null;
  private readonly starfield: THREE.Points;
  private readonly resizeObserver: ResizeObserver;
  private readonly stretch = { fov: BASE_FOV, z: 1, spin: 0 };
  private tweens: gsap.core.Animation[] = [];
  private frame = 0;
  private running = false;

  static create(
    canvas: HTMLCanvasElement,
    options: WarpStarfieldSceneOptions
  ): WarpStarfieldScene | null {
    try {
      return new WarpStarfieldScene(canvas, options);
    } catch {
      return null;
    }
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    options: WarpStarfieldSceneOptions
  ) {
    const high = options.quality === 'high';
    const background = new THREE.Color(options.background ?? '#03040a');
    // Bloom on a light sky washes the whole frame out, so light skies get dark stars instead.
    const lightSky = background.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: high,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, high ? 1.75 : 1)
    );
    // No tone mapping so the sky renders as the exact backdrop hex it continues from.
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene.background = background;
    this.camera.position.set(0, 0, 0);
    this.camera.lookAt(0, 0, -1);

    if (high && !lightSky) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(
        new THREE.Vector2(1, 1),
        0.95,
        0.6,
        0.32
      );
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }

    this.starfield = buildWarpStarfield(
      high ? 3200 : 1400,
      lightSky ? LIGHT_SKY_STARS : DARK_SKY_STARS
    );
    this.scene.add(this.starfield);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.resize();
    this.start();
  }

  /** Accelerates from cruise into full warp. */
  rampIn(duration = 0.7): gsap.core.Timeline {
    const tl = gsap.timeline().to(this.stretch, {
      fov: WARP_FOV,
      z: WARP_STRETCH,
      duration,
      ease: 'power3.in',
      onUpdate: this.applyStretch,
    });
    if (this.bloom) {
      tl.to(this.bloom, { strength: 2.4, duration: duration * 0.6 }, '<');
    }
    this.tweens.push(tl);
    return tl;
  }

  /** Jumps straight to full warp without easing (reduced paths, skip). */
  holdWarp(): void {
    this.stretch.fov = WARP_FOV;
    this.stretch.z = WARP_STRETCH;
    this.applyStretch();
  }

  /** Eases out of warp back to a still starfield. */
  dropOut(duration = 1.4): gsap.core.Timeline {
    const tl = gsap.timeline().to(this.stretch, {
      fov: BASE_FOV,
      z: 1,
      duration,
      ease: 'power3.out',
      onUpdate: this.applyStretch,
    });
    if (this.bloom) {
      tl.to(this.bloom, { strength: 0.95, duration, ease: 'power2.out' }, '<');
    }
    this.tweens.push(tl);
    return tl;
  }

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.tweens.forEach((t) => t.kill());
    this.tweens = [];
    this.resizeObserver.disconnect();
    this.starfield.geometry.dispose();
    (this.starfield.material as THREE.Material).dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private readonly applyStretch = () => {
    applyWarpStretch(
      this.camera,
      this.starfield,
      this.stretch.fov,
      this.stretch.z
    );
  };

  private start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.starfield.rotation.z += 0.0015;
      if (this.composer) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.bloom?.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
