import * as THREE from 'three';

import {
  bandTexture,
  glowTexture,
  radialRing,
  radialStripTexture,
  rand,
} from './textures';
import { pulsarPhase } from '../engine/signal';

import type { BodyDef, SystemDef } from '../engine/types';

export interface BuiltSystem {
  group: THREE.Group;
  /** Where the camera should look for each body, and how big it is. */
  anchors: Map<string, { position: THREE.Vector3; radius: number }>;
  update: (elapsed: number, now: number) => void;
  dispose: () => void;
}

export interface BuildOptions {
  particles: number;
  pulsarEpoch: () => number;
}

const additive = (
  map: THREE.Texture,
  color: THREE.ColorRepresentation,
  opacity = 1
) =>
  new THREE.SpriteMaterial({
    map,
    color,
    opacity,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

export const buildSystem = (
  system: SystemDef,
  options: BuildOptions
): BuiltSystem => {
  const group = new THREE.Group();
  const anchors: BuiltSystem['anchors'] = new Map();
  const updaters: Array<(elapsed: number, now: number) => void> = [];
  const glow = glowTexture();
  const disposables: Array<{ dispose: () => void }> = [glow];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const star = system.bodies.find(
    (b) => b.kind === 'star' || b.kind === 'pulsar'
  );
  // Starless systems are lit from over the camera's shoulder so moons don't silhouette.
  const starPos = new THREE.Vector3(...(star?.visual.position ?? [26, 18, 44]));
  const key = new THREE.PointLight(system.starColor, star ? 900 : 1600, 0, 1.6);
  key.position.copy(starPos);
  group.add(
    key,
    new THREE.AmbientLight('#2a3050', 1.1),
    new THREE.HemisphereLight(system.nebulaColor, '#05060c', 0.35)
  );

  group.add(buildNebula(system, glow, options.particles, track));

  for (const body of system.bodies) {
    const position = new THREE.Vector3(...body.visual.position);
    anchors.set(body.id, { position, radius: body.visual.radius });
    const built = buildBody(body, system, glow, track, options);
    if (!built) continue;
    built.object.position.copy(position);
    group.add(built.object);
    if (built.update) updaters.push(built.update);
  }

  return {
    group,
    anchors,
    update: (elapsed, now) => updaters.forEach((fn) => fn(elapsed, now)),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
};

type Track = <T extends { dispose: () => void }>(item: T) => T;

const buildNebula = (
  system: SystemDef,
  glow: THREE.Texture,
  count: number,
  track: Track
) => {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const base = new THREE.Color(system.nebulaColor);
  const alt = new THREE.Color(system.starColor);
  for (let i = 0; i < count; i++) {
    const theta = rand(i * 1.3) * Math.PI * 2;
    const r = 30 + Math.pow(rand(i * 2.1), 0.6) * 140;
    positions.set(
      [
        Math.cos(theta) * r,
        (rand(i * 3.7) - 0.5) * 50,
        -40 + Math.sin(theta) * r * 0.6 - rand(i) * 80,
      ],
      i * 3
    );
    const c = base.clone().lerp(alt, rand(i * 5.3) * 0.45);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = track(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = track(
    new THREE.PointsMaterial({
      size: 26,
      map: glow,
      vertexColors: true,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  return new THREE.Points(geometry, material);
};

const buildBody = (
  body: BodyDef,
  system: SystemDef,
  glow: THREE.Texture,
  track: Track,
  options: BuildOptions
): {
  object: THREE.Object3D;
  update?: (elapsed: number, now: number) => void;
} | null => {
  const { color, radius } = body.visual;
  switch (body.kind) {
    case 'star': {
      const object = new THREE.Group();
      const halo = new THREE.Sprite(track(additive(glow, color, 0.9)));
      halo.scale.setScalar(radius * 7);
      object.add(
        new THREE.Mesh(
          track(new THREE.SphereGeometry(radius, 48, 32)),
          track(new THREE.MeshBasicMaterial({ color }))
        ),
        halo
      );
      return {
        object,
        update: (t) =>
          halo.scale.setScalar(radius * (7 + Math.sin(t * 0.6) * 0.25)),
      };
    }
    case 'gas-giant': {
      const map = track(bandTexture(color, radius));
      const mesh = new THREE.Mesh(
        track(new THREE.SphereGeometry(radius, 64, 48)),
        track(
          new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 })
        )
      );
      mesh.rotation.z = 0.32;
      return { object: mesh, update: (t) => (mesh.rotation.y = t * 0.04) };
    }
    case 'ring': {
      const map = track(
        radialStripTexture([
          [0, 0],
          [0.08, 0.7],
          [0.35, 0.45],
          [0.42, 0.08],
          [0.5, 0.75],
          [0.85, 0.5],
          [1, 0],
        ])
      );
      const mesh = new THREE.Mesh(
        track(radialRing(radius * 0.62, radius)),
        track(
          new THREE.MeshBasicMaterial({
            map,
            color,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            opacity: 0.85,
          })
        )
      );
      mesh.rotation.set(-Math.PI / 2 + 0.38, 0, 0.32);
      return {
        object: mesh,
        update: (t) => (mesh.rotation.z = 0.32 + t * 0.01),
      };
    }
    case 'moon': {
      const mesh = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(radius, 4)),
        track(
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.95,
            metalness: 0.05,
          })
        )
      );
      const origin = new THREE.Vector3(...body.visual.position);
      const phase = rand(radius * 13);
      return {
        object: mesh,
        update: (t) => {
          mesh.position.set(
            origin.x,
            origin.y + Math.sin(t * 0.3 + phase * 6) * 0.6,
            origin.z
          );
          mesh.rotation.y = t * 0.05;
        },
      };
    }
    case 'nebula':
      return null;
    case 'pulsar': {
      const object = new THREE.Group();
      const core = new THREE.Mesh(
        track(new THREE.SphereGeometry(radius, 32, 16)),
        track(new THREE.MeshBasicMaterial({ color }))
      );
      const flare = new THREE.Sprite(track(additive(glow, color, 1)));
      const beams = new THREE.Group();
      const beamMaterial = track(
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.25,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const beamGeometry = track(new THREE.ConeGeometry(2.2, 70, 24, 1, true));
      for (const dir of [1, -1]) {
        const beam = new THREE.Mesh(beamGeometry, beamMaterial);
        beam.position.y = dir * 35;
        beam.rotation.z = dir === 1 ? Math.PI : 0;
        beams.add(beam);
      }
      beams.rotation.z = 0.5;
      object.add(core, flare, beams);
      return {
        object,
        update: (_t, now) => {
          const phase = pulsarPhase(now, options.pulsarEpoch());
          const pulse = Math.exp(-phase * 9);
          flare.scale.setScalar(radius * (4 + pulse * 12));
          flare.material.opacity = 0.55 + pulse * 0.45;
          beamMaterial.opacity = 0.06 + pulse * 0.3;
          beams.rotation.y = phase * Math.PI * 2;
        },
      };
    }
    case 'structure': {
      const object = new THREE.Group();
      const material = track(
        new THREE.MeshStandardMaterial({
          color,
          metalness: 0.85,
          roughness: 0.35,
          emissive: system.nebulaColor,
          emissiveIntensity: 0.08,
        })
      );
      const scales = [1, 0.78, 0.58, 0.4];
      const tilts = scales.map(
        (_, i) => [rand(i * 4.1) * Math.PI, rand(i * 6.3) * Math.PI] as const
      );
      const rings = scales.map((scale, i) => {
        const ring = new THREE.Mesh(
          track(
            new THREE.TorusGeometry(radius * scale, 0.12 + i * 0.03, 12, 160)
          ),
          material
        );
        object.add(ring);
        return ring;
      });
      const nodeMaterial = track(additive(glow, system.nebulaColor, 0.8));
      for (let i = 0; i < 14; i++) {
        const node = new THREE.Sprite(nodeMaterial);
        const angle = rand(i * 9.9) * Math.PI * 2;
        const r = radius * scales[i % scales.length];
        node.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
        node.scale.setScalar(0.9);
        rings[i % rings.length].add(node);
      }
      return {
        object,
        update: (t) =>
          rings.forEach((ring, i) => {
            ring.rotation.x = tilts[i][0] + t * 0.05 * (i + 1);
            ring.rotation.y = tilts[i][1] + t * 0.065 * (i % 2 ? -1 : 1);
          }),
      };
    }
    case 'black-hole': {
      const object = new THREE.Group();
      const horizon = new THREE.Mesh(
        track(new THREE.SphereGeometry(radius, 48, 32)),
        track(new THREE.MeshBasicMaterial({ color: '#000000' }))
      );
      const diskMap = track(
        radialStripTexture(
          [
            [0, 0],
            [0.05, 1],
            [0.3, 0.7],
            [0.7, 0.25],
            [1, 0],
          ],
          11,
          0.5
        )
      );
      const diskMaterial = track(
        new THREE.MeshBasicMaterial({
          map: diskMap,
          color,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const disk = new THREE.Mesh(
        track(radialRing(radius * 1.25, radius * 4.2, 200)),
        diskMaterial
      );
      disk.rotation.x = -Math.PI / 2 + 0.22;
      // The far side of the disk, lensed up and over the horizon.
      const lensed = new THREE.Mesh(
        track(radialRing(radius * 1.08, radius * 1.5, 200)),
        track(
          new THREE.MeshBasicMaterial({
            map: diskMap,
            color,
            transparent: true,
            opacity: 0.22,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      lensed.position.z = -radius * 0.2;
      const photon = new THREE.Mesh(
        track(new THREE.TorusGeometry(radius * 1.04, 0.06, 8, 160)),
        track(new THREE.MeshBasicMaterial({ color: '#fff1d6' }))
      );
      object.add(horizon, disk, lensed, photon);
      return {
        object,
        update: (t) => {
          disk.rotation.z = t * 0.12;
          lensed.rotation.z = -t * 0.12;
        },
      };
    }
  }
};
