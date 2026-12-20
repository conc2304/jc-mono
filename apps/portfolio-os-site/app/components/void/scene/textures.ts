import * as THREE from 'three';

const canvas = (width: number, height: number) => {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { el, ctx };
};

/** Soft round falloff used for glows, nebula puffs and stars. */
export const glowTexture = () => {
  const { el, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(el);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/** Seeded pseudo-random in [0, 1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 9301.13 + 49297.7) * 233280.1;
  return x - Math.floor(x);
};

/** Latitude storm bands for gas giants. */
export const bandTexture = (base: string, seed = 1) => {
  const { el, ctx } = canvas(512, 256);
  const color = new THREE.Color(base);
  for (let y = 0; y < 256; y++) {
    const t = y / 256;
    const wave =
      Math.sin(t * 22 + rand(seed) * 6) * 0.5 +
      Math.sin(t * 57 + rand(seed + 1) * 6) * 0.25 +
      (rand(seed + y * 0.37) - 0.5) * 0.15;
    const c = color.clone().offsetHSL(wave * 0.03, wave * 0.08, wave * 0.14);
    ctx.fillStyle = `#${c.getHexString()}`;
    ctx.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 26; i++) {
    const x = rand(seed + i * 3.1) * 512;
    const y = 30 + rand(seed + i * 7.7) * 196;
    const w = 20 + rand(seed + i) * 70;
    ctx.fillStyle = `rgba(255,255,255,${0.03 + rand(seed + i * 2) * 0.05})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(el);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
};

/** 1D radial profile for rings and accretion disks (u = inner → outer). */
export const radialStripTexture = (
  stops: Array<[number, number]>,
  seed = 3,
  grain = 0.35
) => {
  const { el, ctx } = canvas(512, 4);
  for (let x = 0; x < 512; x++) {
    const t = x / 511;
    let alpha = 0;
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, a0] = stops[i];
      const [t1, a1] = stops[i + 1];
      if (t >= t0 && t <= t1)
        alpha = a0 + ((t - t0) / (t1 - t0 || 1)) * (a1 - a0);
    }
    alpha *= 1 - grain + rand(seed + Math.floor(x / 3)) * grain;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, 0, 1, 4);
  }
  const texture = new THREE.CanvasTexture(el);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/** RingGeometry with u running radially so a strip texture maps to bands. */
export const radialRing = (inner: number, outer: number, segments = 160) => {
  const geometry = new THREE.RingGeometry(inner, outer, segments, 1);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
  }
  return geometry;
};
