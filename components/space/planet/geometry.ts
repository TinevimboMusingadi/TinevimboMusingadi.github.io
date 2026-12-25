// Meshes for the planet: the ground, the horizon and the unit shapes that get instanced.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAD_R, sites, terrain, WORLD_R } from '../world';
import { nacelle, plates, rng, trailAt, trails, trenchX } from './layout';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sat = (t: number) => Math.max(0, Math.min(1, t));
const step = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x: number, z: number) => { const s = Math.sin(x * 41.3 + z * 289.1) * 24634.6345; return s - Math.floor(s); };
function noise(x: number, z: number) { const i = Math.floor(x), j = Math.floor(z), u = step(0, 1, x - i), v = step(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
type RGB = [number, number, number];
const rgb = (c: string): RGB => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
const lerp = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const EDGE = 176;
function axis(extra: number[]) {
  const a: number[] = [], n = Math.round((WORLD_R + 1) * 2 / 1.72);
  for (let i = 0; i <= n; i++) a.push(-(WORLD_R + 1) + ((WORLD_R + 1) * 2 * i) / n);
  for (let r = WORLD_R + 5; r <= EDGE + 4; r += 4.8) a.push(r, -r);
  return [...a.filter((v) => extra.every((e) => Math.abs(v - e) > 0.7)), ...extra].sort((p, q) => p - q);
}
/** Distance to the nearest trail, looked up from a 1 m grid stamped along the trails: much cheaper than measuring at every vertex. */
function trailRaster() {
  const N = 260, H = N / 2, f = new Float32Array(N * N).fill(9);
  for (const t of trails) for (let d = 0; d < t.pts[t.pts.length - 1].d; d += 0.8) { const p = trailAt(t, d), i = Math.round(p.x + H), j = Math.round(p.z + H); for (let b = j - 3; b <= j + 3; b++) for (let a = i - 3; a <= i + 3; a++) f[b * N + a] = Math.min(f[b * N + a], Math.hypot(a - H - p.x, b - H - p.z)); }
  return (x: number, z: number) => f[Math.round(z + H) * N + Math.round(x + H)];
}
/** The ground. Columns bend with the skid trench and double up along the foot of its lips, where the height jumps. */
export function groundGeometry() {
  const us = axis([-1, 1].flatMap((k) => [7.98, 8.02, 9, 10, 11.2, 12.6, 14].map((d) => d * k))), vs = axis([]), W = us.length;
  const pos: number[] = [], col: number[] = [], heat: number[] = [], uv: number[] = [], idx: number[] = [];
  const RUST = rgb('#8a4632'), PLUM = rgb('#4c2b48'), OCHRE = rgb('#a8643f'), BASALT = rgb('#231d2a'), CHAR = rgb('#0f0b0e'), LICHEN = rgb('#4d7a5c'), WORN = rgb('#b57a5a');
  for (const v of vs) { const shift = trenchX(v); for (const u of us) { const x = u + shift * (1 - step(14, 44, Math.abs(u))); pos.push(x, terrain(x, v), v); uv.push(x / 7, v / 7); } }
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    if (Math.hypot((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) > EDGE) continue;
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1, h = (k: number) => pos[k * 3 + 1];
    if (Math.abs(h(a) - h(d)) < Math.abs(h(b) - h(c))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nor = g.getAttribute('normal'), worn = trailRaster();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2], r = Math.hypot(x, z), ny = nor.getY(i / 3);
    const slope = ny > 0.05 ? Math.sqrt(Math.max(0, 1 - ny * ny)) / ny : 0;
    let c = lerp(PLUM, RUST, step(0.3, 0.7, noise(x * 0.035, z * 0.035) * 0.75 + noise(x * 0.17, z * 0.17) * 0.25));
    c = lerp(c, OCHRE, step(0.55, 0.9, noise(x * 0.06 + 40, z * 0.06)) * 0.6);
    c = lerp(c, LICHEN, step(0.62, 0.85, noise(x * 0.1, z * 0.1 + 60)) * step(0.35, 0.6, noise(x * 0.5, z * 0.5)) * 0.5 * (1 - step(100, 125, r)));
    c = lerp(c, BASALT, step(0.28, 0.75, slope) * 0.9);
    if (r < WORLD_R) c = lerp(c, WORN, (1 - step(0.6, 2.4, worn(x, z))) * 0.4);
    for (const s of sites) { const d = Math.hypot(x - s.x, z - s.z); if (d < PAD_R + 3) c = lerp(c, WORN, (1 - step(PAD_R - 2, PAD_R + 3, d)) * 0.25); }
    const d = Math.abs(x - trenchX(z)), run = step(12, 20, -z) * (1 - step(88, 106, -z));
    const burn = Math.max(run * (1 - step(6, 15, d + noise(x * 0.4, z * 0.4) * 5)), (1 - step(17, 27, r + noise(x * 0.3, z * 0.3) * 6)) * 0.75);
    c = lerp(c, CHAR, burn * 0.92);
    const shade = 0.86 + hash(x, z) * 0.28; col.push(c[0] * shade, c[1] * shade, c[2] * shade);
    heat.push(run * (1 - step(3.5, 9, d)) * (0.45 + 0.55 * noise(x * 0.2, z * 0.2)) * mix(1, 0.35, sat((-z - 20) / 80)) + (1 - step(17, 22, r)) * 0.3);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aHeat', new THREE.Float32BufferAttribute(heat, 1)); return g;
}

/** Three rows of mesas and needles fading into the haze, lower in the direction the ship came from. */
export function horizonGeometry() {
  const N = 168, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const strip = (r0: number, y0: (i: number) => number, c0: RGB, r1: number, y1: (i: number) => number, c1: RGB) => {
    const o = pos.length / 3;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = i % N; pos.push(s * r0, y0(k), c * r0, s * r1, y1(k), c * r1); col.push(...c0, ...c1); if (i < N) { const q = o + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  };
  strip(166, () => 3, rgb('#1c1420'), 216, () => 17, rgb('#33202f'));
  const rows: [number, number, number, string, string][] = [[216, 27, 22, '#33202f', '#1d1524'], [268, 36, 34, '#513246', '#2f2136'], [334, 46, 50, '#77485a', '#48324e']];
  rows.forEach(([r, base, amp, low, high], n) => {
    const top = (i: number) => {
      const a = (i / N) * Math.PI * 2, x = Math.sin(a) * (4 + n), z = Math.cos(a) * (4 + n), m = noise(x + n * 17, z + 9);
      const mesa = Math.round(m * 4) / 4, needle = hash(i, n) > 0.9 ? 0.4 * hash(i + 3, n) : 0;
      const gap = 1 - 0.5 * Math.exp(-(((Math.PI - a) / 0.3) ** 2)); // a = PI looks along -z
      return (base + amp * (mix(m, mesa, 0.75) - 0.3 + needle) + hash(i, n + 5) * 4) * gap;
    };
    strip(r, () => 2, rgb(low), r, top, rgb(high));
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

/** Hexagonal prism from y 0 to 1 with a slightly domed top, or a pointed tip. */
export function prism(tip: number) {
  const pos: number[] = [], p = (i: number, r: number) => [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * r, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * r];
  const y = 1 - tip, foot = tip > 0.1 ? 0.75 : 1;
  for (let i = 0; i < 6; i++) { const [ax, az] = p(i, 1), [bx, bz] = p(i + 1, 1), q = foot; pos.push(ax * q, 0, az * q, ax, y, az, bx, y, bz, ax * q, 0, az * q, bx, y, bz, bx * q, 0, bz * q, ax, y, az, 0, 1, 0, bx, y, bz); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

/** A lump of rock about 1 m in radius. block > 0 pushes it towards a rounded cube, the way granite weathers. */
export function boulder(detail: number, rough: number, block: number, seed: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3);
  const p = g.getAttribute('position'), r = rng(seed), f = (v: number) => Math.sign(v) * Math.abs(v) ** (1 - block);
  for (let i = 0; i < p.count; i++) { const k = 1 - rough / 2 + r() * rough; p.setXYZ(i, f(p.getX(i)) * k, f(p.getY(i)) * k, f(p.getZ(i)) * k); }
  g.computeVertexNormals(); return g;
}

/** Natural arch, half-span 1 along x, about 1 high; thicker and rougher at the feet. */
export function archGeometry() {
  const N = 22, M = 8, pos: number[] = [], idx: number[] = [], r = rng(77);
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI, c = Math.cos(t), s = Math.sin(t), foot = Math.abs(c) ** 3, w = 0.13 + 0.12 * foot + r() * 0.035;
    for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, k = w * (0.82 + r() * 0.36), out = Math.cos(a) * k; pos.push(c * (1 + out), Math.max(-0.02, s * (0.88 + out)) + (i === 0 || i === N ? -0.05 : 0), Math.sin(a) * k * 1.15); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// PLANTS share one material: colour runs from dark stem to bright tip and aGlow says how much each part shines
class Leaf {
  pos: number[] = []; col: number[] = []; glow: number[] = [];
  tri(...v: [number, number, number, number][]) { for (const [x, y, z, g] of v) { this.pos.push(x, y, z); this.glow.push(g); const k = 0.1 + 0.9 * g; this.col.push(k, k, k); } }
  quad(a: [number, number, number, number], b: [number, number, number, number], c: [number, number, number, number], d: [number, number, number, number]) { this.tri(a, b, c); this.tri(b, d, c); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.glow, 1)); g.computeVertexNormals(); return g; }
}
const ring = (i: number, n: number, r: number, y: number, g: number): [number, number, number, number] => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r, g];
/** Umbrella plant: thin stem, domed cap with a bright rim, glowing threads hanging below. */
export function parasolGeometry() {
  const l = new Leaf(), n = 9;
  for (let i = 0; i < 5; i++) { l.quad(ring(i, 5, 0.075, 0, 0), ring(i, 5, 0.03, 0.85, 0.3), ring(i + 1, 5, 0.075, 0, 0), ring(i + 1, 5, 0.03, 0.85, 0.3)); }
  for (let i = 0; i < n; i++) {
    l.tri([0, 1, 0, 0.18], ring(i + 1, n, 0.3, 0.94, 0.25), ring(i, n, 0.3, 0.94, 0.25));
    l.quad(ring(i, n, 0.3, 0.94, 0.25), ring(i + 1, n, 0.3, 0.94, 0.25), ring(i, n, 0.56, 0.78, 1), ring(i + 1, n, 0.56, 0.78, 1));
    l.tri(ring(i, n, 0.56, 0.78, 0.9), ring(i + 1, n, 0.56, 0.78, 0.9), [0, 0.84, 0, 0.35]);
    const a = ring(i, n, 0.44, 0.8, 0.7), b = ring(i + 0.18, n, 0.44, 0.8, 0.7); l.tri(a, b, ring(i + 0.1, n, 0.42, i % 2 ? 0.42 : 0.58, 1));
  }
  return l.done();
}
/** Lantern fern: arching ribbons round a stalk that carries one bright bulb. */
export function fernGeometry() {
  const l = new Leaf(), SEG = 4;
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + (f % 2) * 0.25, c = Math.cos(a), s = Math.sin(a), long = f % 2 ? 0.75 : 0.95;
    const at = (t: number, side: number): [number, number, number, number] => { const r = t * long, y = Math.sin(t * 2.3) * 0.62, w = 0.085 * Math.sin(0.35 + t * 2.7) * side; return [c * r - s * w, y, s * r + c * w, t * t * 0.9]; };
    for (let i = 0; i < SEG; i++) l.quad(at(i / SEG, -1), at((i + 1) / SEG, -1), at(i / SEG, 1), at((i + 1) / SEG, 1));
  }
  for (let i = 0; i < 3; i++) l.quad(ring(i, 3, 0.03, 0, 0), ring(i, 3, 0.012, 1, 0.4), ring(i + 1, 3, 0.03, 0, 0), ring(i + 1, 3, 0.012, 1, 0.4));
  for (let i = 0; i < 4; i++) { l.tri([0, 1.2, 0, 1], ring(i + 1, 4, 0.09, 1.07, 1), ring(i, 4, 0.09, 1.07, 1)); l.tri([0, 0.95, 0, 1], ring(i, 4, 0.09, 1.07, 1), ring(i + 1, 4, 0.09, 1.07, 1)); }
  return l.done();
}
export function tuftGeometry() {
  const l = new Leaf();
  for (let i = 0; i < 6; i++) { const a = i * 1.05, c = Math.cos(a), s = Math.sin(a), k = 0.7 + (i % 3) * 0.25; l.tri([c * 0.05 - s * 0.05, 0, s * 0.05 + c * 0.05, 0.05], [c * 0.05 + s * 0.05, 0, s * 0.05 - c * 0.05, 0.05], [c * 0.36 * k, k, s * 0.36 * k, 1]); }
  return l.done();
}

// WRECKAGE, merged in world space into three meshes: painted hull, dark structure, and metal still hot
const paint = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number) => { const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), ONE));
const join = (list: THREE.BufferGeometry[]) => { const flat = list.map((g) => { if (!g.index) return g; const n = g.toNonIndexed(); g.dispose(); return n; }), out = mergeGeometries(flat); flat.forEach((g) => g.dispose()); return out; };
export function wreckGeometry() {
  const r = rng(909), hull: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], hot: THREE.BufferGeometry[] = [];
  const bare = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); return g; };
  plates.forEach((s, n) => {
    const g = new THREE.PlaneGeometry(s.w, s.h, 3, 3), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), rim = Math.abs(x) > s.w * 0.45 || Math.abs(y) > s.h * 0.45 ? 0.16 * s.w : 0; p.setXYZ(i, x + (r() - 0.5) * rim, y + (r() - 0.5) * rim, s.bend * x * x / s.w + (r() - 0.5) * 0.04); }
    g.computeVertexNormals(); paint(g, (x, y) => 0.3 + 0.7 * step(-0.5, 0.3, y / s.h + x / s.w * 0.4));
    const y = terrain(s.x, s.z) + Math.sin(s.tilt) * s.h * 0.42 + 0.05; hull.push(place(g, s.x, y, s.z, s.tilt - Math.PI / 2, s.ry));
    if (s.w > 1.8) { // ribs left on the back of the big pieces
      for (const k of [-0.28, 0.24]) { const b = new THREE.BoxGeometry(0.09, s.h * 1.12, 0.14); b.translate(k * s.w, 0.1, -0.1 + s.bend * k * k * s.w); dark.push(bare(place(b, s.x, y, s.z, s.tilt - Math.PI / 2, s.ry))); }
      if (n % 4 === 0) { const e = new THREE.BoxGeometry(s.w * 0.7, 0.05, 0.05); e.translate(0, -s.h * 0.47, 0.02); hot.push(bare(place(e, s.x, y, s.z, s.tilt - Math.PI / 2, s.ry))); }
    }
  });
  // struts stuck in the trench and its lips
  for (let i = 0; i < 16; i++) { const z = -26 - i * 4.3, x = trenchX(z) + (r() - 0.5) * 11, h = 1 + r() * 2.2, g = new THREE.BoxGeometry(0.12, h, 0.12); dark.push(bare(place(g, x, terrain(x, z) + h * 0.3, z, r() * 1.4 - 0.7, r() * 6, r() * 1.4 - 0.7))); }
  // cables trailing over the ground
  for (let i = 0; i < 6; i++) {
    const z = -24 - i * 11, x = trenchX(z) + (i % 2 ? 6 : -6), a = r() * 6, pts: THREE.Vector3[] = [];
    for (let k = 0; k < 5; k++) { const px = x + Math.sin(a + k * 0.5) * k * 1.1, pz = z + Math.cos(a + k * 0.5) * k * 1.1; pts.push(new THREE.Vector3(px, terrain(px, pz) + (k === 1 ? 0.6 : 0.06), pz)); }
    dark.push(bare(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.05, 4)));
  }
  // the engine: shell, torn rim, glowing throat, fan and broken mounting struts. Built along +z, then laid in place
  const { len, r: R0 } = nacelle, laid = (g: THREE.BufferGeometry) => place(g, nacelle.x, nacelle.y, nacelle.z, 0.12, nacelle.yaw, 0.5);
  const lathe = (pts: [number, number][], n = 16) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n); g.rotateX(Math.PI / 2); return g; };
  const shell = lathe([[R0 * 0.62, -len / 2], [R0 * 0.8, -len * 0.42], [R0 * 0.98, -len * 0.2], [R0, len * 0.12], [R0 * 0.94, len * 0.34], [R0 * 0.86, len / 2]]), sp = shell.getAttribute('position');
  for (let i = 0; i < sp.count; i++) if (sp.getZ(i) < -len * 0.4) { const k = Math.round((Math.atan2(sp.getY(i), sp.getX(i)) / Math.PI) * 8) & 15; sp.setZ(i, sp.getZ(i) + (hash(k, 3) - 0.3) * 2.2); }
  shell.computeVertexNormals(); hull.push(laid(paint(shell, (_x, _y, z) => 0.25 + 0.75 * step(-len * 0.45, len * 0.1, z))));
  dark.push(laid(bare(lathe([[R0 * 0.86, len / 2], [R0 * 0.72, len * 0.49], [R0 * 0.66, len * 0.3], [R0 * 0.3, len * 0.22]]))));
  for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(0.34, R0 * 0.56, 0.05); b.rotateY(0.6); b.translate(0, R0 * 0.4, len * 0.33); b.rotateZ((i / 9) * Math.PI * 2); dark.push(laid(bare(b))); }
  for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(0.4, 3, 0.7); b.rotateZ(s * 0.35); b.translate(s * 1.1, R0 + 0.7, -0.6 + s); dark.push(laid(bare(b))); }
  hot.push(laid(bare(new THREE.TorusGeometry(R0 * 0.69, 0.09, 4, 18).translate(0, 0, len * 0.47))), laid(bare(new THREE.CircleGeometry(R0 * 0.32, 12).translate(0, 0, len * 0.235))), laid(bare(new THREE.CircleGeometry(R0 * 0.5, 12).rotateY(Math.PI).translate(0, 0, -len * 0.36))));
  return { hull: join(hull), dark: join(dark), hot: join(hot) };
}
