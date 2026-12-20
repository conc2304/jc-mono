import * as THREE from 'three';

import { CURIOS } from '../engine/content';

import type { CurioId, CurioModel } from '../engine/types';

const SPIN = 0.7;

const metal = (color: string, roughness = 0.35) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness });

const buildPrism = (color: string) => {
  const group = new THREE.Group();
  const geometry = new THREE.OctahedronGeometry(1, 0);
  geometry.scale(0.7, 1.4, 0.7);
  group.add(
    new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.7,
        roughness: 0.05,
        metalness: 0.1,
      })
    )
  );
  group.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.8,
      })
    )
  );
  group.rotation.z = 0.25;
  return group;
};

const buildCompass = (color: string) => {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 48), metal(color))
  );
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.08, 12, 48),
    metal('#f0c980', 0.25)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.11;
  group.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 48),
    new THREE.MeshStandardMaterial({ color: '#f3e7cf', roughness: 0.8 })
  );
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.115;
  group.add(face);
  const needle = new THREE.Group();
  const north = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.75, 4),
    new THREE.MeshStandardMaterial({ color: '#d8453b' })
  );
  north.position.z = -0.37;
  north.rotation.x = -Math.PI / 2;
  const south = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.75, 4),
    new THREE.MeshStandardMaterial({ color: '#2b2f3a' })
  );
  south.position.z = 0.37;
  south.rotation.x = Math.PI / 2;
  needle.add(north, south);
  needle.position.y = 0.16;
  needle.rotation.y = 0.5;
  group.add(needle);
  group.rotation.x = 0.95;
  return group;
};

const buildGear = (color: string) => {
  const teeth = 10;
  const outer = 1;
  const inner = 0.78;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? outer : inner;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.28, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geometry.center();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, metal(color, 0.4)));
  group.rotation.x = 0.35;
  return group;
};

const buildSeed = (color: string) => {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 32, 24),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    })
  );
  core.scale.set(0.85, 1.15, 0.85);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 24, 16),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(core, glow);
  return group;
};

const buildCassette = (color: string) => {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(2, 1.25, 0.28),
      new THREE.MeshStandardMaterial({ color: '#1c1f2b', roughness: 0.6 })
    )
  );
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.42),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.15,
    })
  );
  label.position.set(0, 0.32, 0.145);
  group.add(label);
  [-0.45, 0.45].forEach((x) => {
    const reel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.3, 24),
      new THREE.MeshStandardMaterial({ color: '#e8ecff', roughness: 0.5 })
    );
    reel.rotation.x = Math.PI / 2;
    reel.position.set(x, -0.15, 0);
    group.add(reel);
  });
  group.rotation.x = 0.2;
  return group;
};

const BUILDERS: Record<CurioModel, (color: string) => THREE.Group> = {
  prism: buildPrism,
  compass: buildCompass,
  gear: buildGear,
  seed: buildSeed,
  cassette: buildCassette,
};

interface Slot {
  element: HTMLElement;
  scene: THREE.Scene;
  spinner: THREE.Group;
}

/** One WebGL context drawing every curio into its own slot via scissored viewports. */
export class CurioStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  private readonly clock = new THREE.Clock();
  private slots: Slot[] = [];
  private frame = 0;

  static create(
    canvas: HTMLCanvasElement,
    reducedMotion: boolean
  ): CurioStage | null {
    try {
      return new CurioStage(canvas, reducedMotion);
    } catch {
      return null;
    }
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reducedMotion: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setScissorTest(true);
    this.camera.position.set(0, 0, 5);
    this.tick();
  }

  setSlots(slots: Array<{ id: CurioId; element: HTMLElement }>) {
    this.disposeSlots();
    this.slots = slots.map(({ id, element }) => {
      const def = CURIOS[id];
      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight('#8f98c0', 0.9));
      const key = new THREE.DirectionalLight('#ffffff', 2.2);
      key.position.set(3, 4, 5);
      const rim = new THREE.PointLight(def.color, 8, 12);
      rim.position.set(-3, -1, 2);
      scene.add(key, rim);
      const spinner = new THREE.Group();
      spinner.add(BUILDERS[def.model](def.color));
      scene.add(spinner);
      return { element, scene, spinner };
    });
    if (this.reducedMotion) this.render(0);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.disposeSlots();
    this.renderer.dispose();
  }

  private disposeSlots() {
    this.slots.forEach(({ scene }) =>
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as
          | THREE.Material
          | THREE.Material[]
          | undefined;
        (Array.isArray(material)
          ? material
          : material
          ? [material]
          : []
        ).forEach((m) => m.dispose());
      })
    );
    this.slots = [];
  }

  private readonly tick = () => {
    this.frame = requestAnimationFrame(this.tick);
    this.render(this.reducedMotion ? 0 : this.clock.getDelta());
  };

  private render(delta: number) {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const size = this.renderer.getSize(new THREE.Vector2());
    if (size.x !== width || size.y !== height)
      this.renderer.setSize(width, height, false);
    this.renderer.setScissor(0, 0, width, height);
    this.renderer.clear();

    const bounds = this.canvas.getBoundingClientRect();
    for (const slot of this.slots) {
      const rect = slot.element.getBoundingClientRect();
      const x = rect.left - bounds.left;
      const y = bounds.bottom - rect.bottom;
      if (rect.width <= 0 || rect.height <= 0) continue;
      slot.spinner.rotation.y += delta * SPIN;
      this.camera.aspect = rect.width / rect.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setViewport(x, y, rect.width, rect.height);
      this.renderer.setScissor(x, y, rect.width, rect.height);
      this.renderer.render(slot.scene, this.camera);
    }
  }
}
