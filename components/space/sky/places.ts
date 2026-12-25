// Where things hang in the sky, and the textures drawn on the CPU. Azimuth in degrees: 0 looks along -z, positive turns right (+x).
import * as THREE from 'three';
const RAD = Math.PI / 180;
type V3 = [number, number, number];
export const R = 400;
/** Horizon colour in display space, shared by the dome and scene.fog. */
export const HORIZON = '#4d3352';
export function toward(az: number, el: number): V3 { const a = az * RAD, e = el * RAD; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; }
export const SUN = toward(-92, 16);
/** az, el: centre. roll: degrees anticlockwise. half: angular half-size of ONE unit of the shader's plane, in degrees. */
export const GIANT_AT = { az: 25, el: 21, roll: 20, unit: 15, size: [2.33, 1.12] as const, tilt: 15 };
export const HOLE_AT = { az: -13, el: 23.5, roll: -13, unit: 1.02, size: [10, 6.2] as const, tilt: 9 };
export const MOON_AT = { az: -47, el: 30, roll: 0, unit: 2.5 };
/** The small moon circles the giant in its ring plane: orbit in giant radii, seconds for one lap. */
export const SHEPHERD = { orbit: 2.62, period: 150, unit: 0.85, start: 2.2 };
/** Pole of the Milky Way's great circle. */
export const BAND = (() => { const v = new THREE.Vector3(...toward(-48, 4)).cross(new THREE.Vector3(...toward(12, 52))).normalize(); return [v.x, v.y, v.z] as V3; })();

/** Matrix of a square facing the visitor: x right, y up (after roll), z towards the visitor. Its local unit is R * tan(unit). */
export function facing(at: { az: number; el: number; roll: number }) {
  const d = new THREE.Vector3(...toward(at.az, at.el)), a = at.az * RAD, right = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), up = right.clone().cross(d);
  const c = Math.cos(at.roll * RAD), s = Math.sin(at.roll * RAD), x = right.clone().multiplyScalar(c).addScaledVector(up, s), y = up.clone().multiplyScalar(c).addScaledVector(right, -s);
  return new THREE.Matrix4().makeBasis(x, y, d.clone().negate()).setPosition(d.multiplyScalar(R));
}
/** Sun direction as seen in such a square's own axes. */
export function sunIn(m: THREE.Matrix4) { return new THREE.Vector3(...SUN).applyMatrix3(new THREE.Matrix3().setFromMatrix4(m).transpose()).normalize(); }
export const reach = (unit: number) => R * Math.tan(unit * RAD);
export const tiltOf = (deg: number) => new THREE.Vector2(Math.cos(deg * RAD), Math.sin(deg * RAD));

export const random = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, x: number) => smooth(Math.max(0, Math.min(1, (x - a) / (b - a))));

/** Tiling grain. R: soft fractal noise. G: cratered ground. */
export function grainPixels(n = 256) {
  const px = new Uint8Array(n * n * 4), sum = new Float32Array(n * n), rnd = random(77); let amp = 0.5;
  for (let cells = 4; cells <= 64; cells *= 2) {
    const g = Float32Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < n; y++) { const fy = (y / n) * cells, iy = Math.floor(fy), v = smooth(fy - iy), a = iy * cells, b = ((iy + 1) % cells) * cells;
      for (let x = 0; x < n; x++) { const fx = (x / n) * cells, ix = Math.floor(fx), u = smooth(fx - ix), jx = (ix + 1) % cells; sum[y * n + x] += amp * lerp(lerp(g[a + ix], g[a + jx], u), lerp(g[b + ix], g[b + jx], u), v); } }
    amp /= 2;
  }
  const land = Float32Array.from(sum);
  for (let i = 0; i < 90; i++) {
    const cx = rnd() * n, cy = rnd() * n, r = 3 + 20 * rnd() ** 4, e = Math.ceil(r * 1.5);
    for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) { const d = Math.hypot(x, y) / r; if (d > 1.5) continue; const k = ((Math.floor(cy + y) + n) % n) * n + ((Math.floor(cx + x) + n) % n); land[k] += d < 1 ? lerp(-0.2, 0.16, d ** 4) : 0.16 * (1 - step(1, 1.5, d)); }
  }
  for (let i = 0; i < n * n; i++) { px[i * 4] = Math.max(0, Math.min(255, (sum[i] - 0.12) * 330)); px[i * 4 + 1] = Math.max(0, Math.min(255, land[i] * 255)); px[i * 4 + 3] = 255; }
  return px;
}
/** Ring colour and thickness from 1.2 to 2.3 giant radii: a dusty inner ring, a bright one, a clear gap, and an outer one with a thin division. */
export function ringPixels(n = 1024) {
  const px = new Uint8Array(n * 4), rnd = random(5), f = Float32Array.from({ length: 220 }, rnd), c = Float32Array.from({ length: 34 }, rnd);
  const at = (a: Float32Array, t: number) => { const x = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return lerp(a[i], a[i + 1], x - i); };
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), r = 1.2 + 1.1 * t, a1 = at(f, t), b1 = at(c, t);
    let a = 0.26 * step(1.24, 1.3, r) * (1 - step(1.5, 1.53, r)) + 0.92 * step(1.5, 1.54, r) * (1 - step(1.93, 1.945, r)) + 0.66 * step(2.0, 2.015, r) * (1 - step(2.23, 2.26, r));
    a *= (0.5 + 0.5 * a1) * (0.62 + 0.5 * b1) * (1 - 0.9 * step(2.165, 2.17, r) * (1 - step(2.18, 2.185, r)));
    const w = 0.66 + 0.3 * b1 + 0.12 * (a1 - 0.5);
    px[i * 4] = 255 * Math.min(1, w * 1.05); px[i * 4 + 1] = 255 * w * lerp(0.8, 0.92, b1); px[i * 4 + 2] = 255 * w * lerp(0.74, 0.98, t); px[i * 4 + 3] = 255 * Math.min(1, a);
  }
  return px;
}
/** Star positions, tints and [size in px, twinkle phase, twinkle speed]. A third of them crowd the Milky Way. */
export function starField(count = 2300) {
  const pos = new Float32Array(count * 3), tint = new Float32Array(count * 3), star = new Float32Array(count * 3), rnd = random(4242), pole = new THREE.Vector3(...BAND), v = new THREE.Vector3();
  const hues = [[0.68, 0.78, 1], [0.84, 0.9, 1], [1, 0.98, 0.94], [1, 0.88, 0.7], [1, 0.72, 0.52]];
  for (let i = 0; i < count; i++) {
    do { const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, k = Math.sqrt(1 - y * y); v.set(k * Math.cos(a), y, k * Math.sin(a)); if (i % 3 === 0) v.addScaledVector(pole, -v.dot(pole) * (0.72 + 0.28 * rnd())).normalize(); } while (v.y < 0.03);
    const m = rnd() ** 5, h = hues[Math.floor(rnd() * hues.length)], big = i % 77 === 0, b = big ? 1 : 0.3 + 0.7 * rnd() ** 2;
    v.multiplyScalar(R).toArray(pos, i * 3);
    for (let j = 0; j < 3; j++) tint[i * 3 + j] = h[j] * b;
    star[i * 3] = big ? 10 + rnd() * 8 : 1.7 + m * 2; star[i * 3 + 1] = rnd() * 6.28; star[i * 3 + 2] = 0.7 + rnd() * 3.2;
  }
  return { pos, tint, star };
}
