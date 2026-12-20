import gsap from 'gsap';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { type BuiltSystem, buildSystem } from './build-system';
import { glowTexture, rand } from './textures';
import { SYSTEMS } from '../engine/content';

import type { GameEvent, SystemId } from '../engine/types';

export type Quality = 'high' | 'low';

export interface VoidSceneOptions {
  quality: Quality;
  reducedMotion: boolean;
  pulsarEpoch: () => number;
  onContextLost: () => void;
}

const HOME = new THREE.Vector3(0, 7, 36);
const BASE_FOV = 50;
const WARP_FOV = 115;
const WARP_STRETCH = 14;
const WARP_ARRIVAL = new THREE.Vector3(0, 4, 90);
const BLOOM = 0.95;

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

/** Polyline strokes for "404" in a 0–1 box per glyph; the ending constellation. */
const GLYPHS: Record<string, number[][][]> = {
  '4': [
    [
      [0.75, 0],
      [0.75, 1],
    ],
    [
      [0.75, 1],
      [0, 0.35],
      [1, 0.35],
    ],
  ],
  '0': [
    [
      [0.2, 0],
      [0.8, 0],
      [1, 0.2],
      [1, 0.8],
      [0.8, 1],
      [0.2, 1],
      [0, 0.8],
      [0, 0.2],
      [0.2, 0],
    ],
  ],
};

export class VoidScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 3000);
  private readonly composer: EffectComposer | null = null;
  private readonly bloom: UnrealBloomPass | null = null;
  private readonly starfield: THREE.Points;
  private readonly clock = new THREE.Clock();
  private readonly lookTarget = new THREE.Vector3();
  private readonly resizeObserver: ResizeObserver;
  private system: BuiltSystem | null = null;
  private constellation: THREE.Group | null = null;
  private frame = 0;
  private running = false;
  private tweens: gsap.core.Animation[] = [];
  private shake = 0;

  /** Returns null when WebGL is unavailable so the page can fall back to text and instruments. */
  static create(
    canvas: HTMLCanvasElement,
    options: VoidSceneOptions
  ): VoidScene | null {
    try {
      return new VoidScene(canvas, options);
    } catch {
      return null;
    }
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: VoidSceneOptions
  ) {
    const high = options.quality === 'high';
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: high,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, high ? 1.75 : 1)
    );
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.background = new THREE.Color('#03040a');
    this.camera.position.copy(HOME);

    if (high) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(
        new THREE.Vector2(1, 1),
        BLOOM,
        0.6,
        0.32
      );
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }

    this.starfield = this.buildStarfield(high ? 3200 : 1400);
    this.scene.add(this.starfield);

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.resize();
    this.start();
  }

  showSystem(id: SystemId) {
    gsap.killTweensOf([this.camera.position, this.lookTarget]);
    this.mountSystem(id);
  }

  /** Parks the camera mid-warp behind the boot overlay, ready for `enter()`. */
  holdForEntry() {
    if (this.options.reducedMotion) return;
    this.setStretch(WARP_FOV, WARP_STRETCH);
    this.camera.position.copy(WARP_ARRIVAL);
  }

  /** Drops out of warp into the current system. */
  enter() {
    if (this.options.reducedMotion) return;
    const stretch = { fov: WARP_FOV, z: WARP_STRETCH };
    this.tweens.push(
      gsap
        .timeline()
        .to(stretch, {
          fov: BASE_FOV,
          z: 1,
          duration: 1.8,
          ease: 'power3.out',
          onUpdate: () => this.setStretch(stretch.fov, stretch.z),
        })
        .to(
          this.camera.position,
          { x: HOME.x, y: HOME.y, z: HOME.z, duration: 3, ease: 'power3.out' },
          '<'
        )
    );
    this.bloomSpike(2.8, 0.1);
  }

  private setStretch(fov: number, z: number) {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.starfield.scale.set(1, 1, z);
  }

  private mountSystem(id: SystemId) {
    if (this.system) {
      this.scene.remove(this.system.group);
      this.system.dispose();
    }
    this.system = buildSystem(SYSTEMS[id], {
      particles: this.options.quality === 'high' ? 900 : 350,
      pulsarEpoch: this.options.pulsarEpoch,
    });
    this.scene.add(this.system.group);
    this.camera.position.copy(HOME);
    this.lookTarget.set(0, 0, 0);
  }

  play(event: GameEvent) {
    switch (event.type) {
      case 'arrive':
        this.showSystem(event.system);
        break;
      case 'look':
        this.orbit();
        break;
      case 'focus-body':
        this.flyToBody(event.body);
        break;
      case 'scan':
        this.flyToBody(event.body);
        this.pulse(event.body, event.found);
        break;
      case 'lock':
        this.bloomSpike(2.4);
        this.flyHome();
        break;
      case 'jump':
        this.warp(event.to);
        break;
      case 'jump-failed':
        this.shake = this.options.reducedMotion ? 0 : 1;
        break;
      case 'ending':
        this.finale();
        break;
      case 'curio':
        this.bloomSpike(1.8);
        break;
      case 'restart':
        this.clearConstellation();
        break;
    }
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.tweens.forEach((t) => t.kill());
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.system?.dispose();
    this.clearConstellation();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material as
        | THREE.Material
        | THREE.Material[]
        | undefined;
      (Array.isArray(material) ? material : material ? [material] : []).forEach(
        (m) => m.dispose()
      );
    });
    this.composer?.dispose();
    this.renderer.dispose();
  }

  private readonly handleContextLost = (event: Event) => {
    event.preventDefault();
    this.running = false;
    this.options.onContextLost();
  };

  private readonly handleVisibility = () => {
    if (document.hidden) {
      this.running = false;
      cancelAnimationFrame(this.frame);
    } else {
      this.start();
    }
  };

  private start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.render();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  private render() {
    const elapsed = this.options.reducedMotion
      ? 0
      : this.clock.getElapsedTime();
    this.system?.update(elapsed, performance.now());
    this.starfield.rotation.y = elapsed * 0.004;
    if (this.constellation)
      this.constellation.rotation.y = Math.sin(elapsed * 0.2) * 0.08;

    this.camera.lookAt(this.lookTarget);
    if (this.shake > 0) {
      this.camera.rotation.z += (Math.random() - 0.5) * 0.02 * this.shake;
      this.shake = Math.max(0, this.shake - 0.04);
    }
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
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

  private tween(target: object, vars: gsap.TweenVars) {
    if (this.options.reducedMotion) {
      const { duration: _d, ease: _e, onComplete, ...values } = vars;
      Object.assign(target, values);
      if (typeof onComplete === 'function') onComplete();
      return;
    }
    this.tweens.push(gsap.to(target, { overwrite: 'auto', ...vars }));
  }

  private flyTo(position: THREE.Vector3, look: THREE.Vector3, duration = 2.2) {
    this.tween(this.camera.position, {
      x: position.x,
      y: position.y,
      z: position.z,
      duration,
      ease: 'power3.inOut',
    });
    this.tween(this.lookTarget, {
      x: look.x,
      y: look.y,
      z: look.z,
      duration,
      ease: 'power3.inOut',
    });
  }

  private flyHome() {
    this.flyTo(HOME, new THREE.Vector3(0, 0, 0), 2.6);
  }

  private flyToBody(id: string) {
    const anchor = this.system?.anchors.get(id);
    if (!anchor) return;
    const { position, radius } = anchor;
    const offset = new THREE.Vector3(
      radius * 2.4,
      radius * 0.7,
      radius * 3.2
    ).add(new THREE.Vector3(0, 0, 4));
    this.flyTo(position.clone().add(offset), position);
  }

  private orbit() {
    const state = {
      angle: Math.atan2(this.camera.position.x, this.camera.position.z),
    };
    const radius = Math.hypot(this.camera.position.x, this.camera.position.z);
    const y = this.camera.position.y;
    this.tween(this.lookTarget, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.2,
      ease: 'power2.inOut',
    });
    this.tween(state, {
      angle: state.angle + Math.PI / 3,
      duration: 6,
      ease: 'sine.inOut',
      onUpdate: () =>
        this.camera.position.set(
          Math.sin(state.angle) * radius,
          y,
          Math.cos(state.angle) * radius
        ),
    });
  }

  private pulse(id: string, found: boolean) {
    const anchor = this.system?.anchors.get(id);
    if (!anchor || !this.system || this.options.reducedMotion) return;
    const color = found ? '#ffffff' : '#9fd8ff';
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 96),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.copy(anchor.position);
    ring.lookAt(this.camera.position);
    ring.scale.setScalar(anchor.radius);
    this.system.group.add(ring);
    const material = ring.material as THREE.MeshBasicMaterial;
    material.opacity = 0;
    this.tweens.push(
      gsap.to(ring.scale, {
        x: anchor.radius * 4,
        y: anchor.radius * 4,
        z: 1,
        duration: 1.6,
        delay: 1.2,
        ease: 'power2.out',
      }),
      gsap
        .timeline({
          delay: 1.2,
          onComplete: () => {
            ring.removeFromParent();
            ring.geometry.dispose();
            material.dispose();
          },
        })
        .to(material, { opacity: 1, duration: 0.2 })
        .to(material, { opacity: 0, duration: 1.4, ease: 'power2.in' })
    );
    if (found) this.bloomSpike(1.8, 2.2);
  }

  private bloomSpike(peak: number, delay = 0) {
    if (!this.bloom || this.options.reducedMotion) return;
    this.tweens.push(
      gsap
        .timeline({ delay })
        .to(this.bloom, { strength: peak, duration: 0.25 })
        .to(this.bloom, { strength: BLOOM, duration: 1.6, ease: 'power2.out' })
    );
  }

  private warp(to: SystemId) {
    if (this.options.reducedMotion) {
      this.showSystem(to);
      return;
    }
    const stretch = { fov: BASE_FOV, z: 1 };
    const apply = () => this.setStretch(stretch.fov, stretch.z);
    this.tweens.push(
      gsap
        .timeline()
        .to(stretch, {
          fov: WARP_FOV,
          z: WARP_STRETCH,
          duration: 0.9,
          ease: 'power3.in',
          onUpdate: apply,
        })
        .call(() => {
          this.mountSystem(to);
          this.camera.position.copy(WARP_ARRIVAL);
        })
        .to(stretch, {
          fov: BASE_FOV,
          z: 1,
          duration: 1.4,
          ease: 'power3.out',
          onUpdate: apply,
        })
        .to(
          this.camera.position,
          {
            x: HOME.x,
            y: HOME.y,
            z: HOME.z,
            duration: 2.4,
            ease: 'power3.out',
          },
          '<'
        )
    );
    this.bloomSpike(2.6, 0.8);
  }

  private finale() {
    this.clearConstellation();
    const group = new THREE.Group();
    const glow = glowTexture();
    const points: THREE.Vector3[] = [];
    const segments: THREE.Vector3[] = [];
    const glyphWidth = 34;
    const glyphHeight = 48;
    '404'.split('').forEach((char, gi) => {
      const ox = (gi - 1) * glyphWidth * 1.35 - glyphWidth / 2;
      for (const stroke of GLYPHS[char]) {
        const verts = stroke.map(
          ([x, y]) =>
            new THREE.Vector3(
              ox + x * glyphWidth,
              y * glyphHeight - glyphHeight / 2,
              0
            )
        );
        verts.forEach((v, i) => {
          points.push(v);
          if (i > 0) segments.push(verts[i - 1], v);
          if (i > 0) {
            for (let k = 1; k < 3; k++)
              points.push(
                verts[i - 1]
                  .clone()
                  .lerp(v, k / 3)
                  .add(new THREE.Vector3(0, 0, (rand(i * k + gi) - 0.5) * 3))
              );
          }
        });
      }
    });
    const starMaterial = new THREE.PointsMaterial({
      size: 7,
      map: glow,
      color: '#fff4e0',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lineMaterial = new THREE.LineBasicMaterial({
      color: '#9fd8ff',
      transparent: true,
      opacity: 0,
    });
    group.add(
      new THREE.Points(
        new THREE.BufferGeometry().setFromPoints(points),
        starMaterial
      ),
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(segments),
        lineMaterial
      )
    );
    group.position.set(0, 10, -60);
    group.userData.glow = glow;
    this.scene.add(group);
    this.constellation = group;

    const far = new THREE.Vector3(0, 18, 190);
    if (this.options.reducedMotion) {
      starMaterial.opacity = 1;
      lineMaterial.opacity = 0.35;
      this.camera.position.copy(far);
      this.lookTarget.copy(group.position);
      return;
    }
    this.flyTo(far, group.position, 7);
    this.tweens.push(
      gsap.to(starMaterial, { opacity: 1, duration: 3, delay: 2.5 }),
      gsap.to(lineMaterial, { opacity: 0.35, duration: 3, delay: 4 })
    );
    this.bloomSpike(2, 3);
  }

  private clearConstellation() {
    if (!this.constellation) return;
    this.constellation.removeFromParent();
    this.constellation.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose();
    });
    (this.constellation.userData.glow as THREE.Texture | undefined)?.dispose();
    this.constellation = null;
  }

  private buildStarfield(count: number) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const warm = new THREE.Color('#ffd9b0');
    const cool = new THREE.Color('#b8d4ff');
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
}
