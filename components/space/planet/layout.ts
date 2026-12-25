// Where everything on the planet stands. Pure data in world coordinates, no three.js: usable from physics and testable in Node.
import { PAD_R, sites, siteToWorld, START, terrain, WORLD_R, type Obstacle, type Site } from '../world';

export interface Item { x: number; y: number; z: number; sx: number; sy: number; sz: number; rx?: number; ry?: number; rz?: number; color: string }
export const rng = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** Middle of the skid trench at this z (same curve as world.ts). */
export const trenchX = (z: number) => -Math.sin(z * 0.03) * 3;

/** Trail from the foot of the ramp to the edge of a pad: a straight line, wrapped round the hull where it would cut through the ship. */
export interface Trail { site: Site; pts: { x: number; z: number; d: number }[] }
const SHIP_SKIRT = 23.8;
export const trails: Trail[] = sites.map((site) => {
  const end = siteToWorld(site, 0, PAD_R + 0.5), pts: Trail['pts'] = []; let d = 0;
  for (let i = 0; i <= 80; i++) {
    let x = (end.x * i) / 80, z = 25 + ((end.z - 25) * i) / 80; const r = Math.hypot(x, z);
    if (r < SHIP_SKIRT) { x *= SHIP_SKIRT / r; z *= SHIP_SKIRT / r; }
    const p = pts[pts.length - 1]; if (p) d += Math.hypot(x - p.x, z - p.z);
    pts.push({ x, z, d });
  }
  return { site, pts };
});
export function trailAt(t: Trail, d: number) {
  let i = 1; while (i < t.pts.length - 1 && t.pts[i].d < d) i++;
  const a = t.pts[i - 1], b = t.pts[i], k = (d - a.d) / (b.d - a.d || 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
}
const toSeg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
/** Distance to the nearest marked trail. */
export function trailDist(x: number, z: number) {
  let m = Infinity;
  for (const t of trails) for (let i = 1; i < t.pts.length; i += 4) { const a = t.pts[i - 1], b = t.pts[Math.min(i + 3, t.pts.length - 1)]; m = Math.min(m, toSeg(x, z, a.x, a.z, b.x, b.z)); }
  return m;
}
/** Every line people naturally walk: the trails, straight out from the hull to each pad, and from the wake-up spot to the ramp. */
export function laneDist(x: number, z: number) {
  let m = Math.min(trailDist(x, z), toSeg(x, z, START.x, START.z, 0, 23) - 2);
  for (const s of sites) m = Math.min(m, toSeg(x, z, 0, 0, s.x, s.z));
  return m;
}

const inTrench = (x: number, z: number, pad: number) => z < -8 && z > -108 && Math.abs(x - trenchX(z)) < pad;
const taken: Obstacle[] = [];
const free = (x: number, z: number, rad: number, gap = 1.6, trench = 14) =>
  Math.hypot(x, z) - rad > 26.5 && Math.hypot(x - START.x, z - START.z) > rad + 7 && !inTrench(x, z, trench + rad)
  && sites.every((s) => Math.hypot(x - s.x, z - s.z) > PAD_R + rad + 0.8) && taken.every((o) => Math.hypot(x - o[0], z - o[1]) > o[2] + rad + gap)
  && laneDist(x, z) > rad + 1.8; // the dearest test last
const block = (x: number, z: number, r: number) => { taken.push([x, z, r]); };
const R = rng(4242);
const span = (a: number, b: number) => a + (b - a) * R();
const pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)];
/** Find a free spot in a ring, or null after a fair number of tries. */
function spot(rad: number, r0: number, r1: number) {
  for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(span(r0 * r0, r1 * r1)), x = Math.sin(a) * r, z = Math.cos(a) * r; if (free(x, z, rad)) return { x, z }; }
  return null;
}
/** The colour of the nearest site, so the ground hints at what is close by. */
const tone = (x: number, z: number, other: string) => { let best = other, m = 34; for (const s of sites) { const d = Math.hypot(x - s.x, z - s.z); if (d < m) { m = d; best = s.color; } } return best; };

// The torn-off engine, lying on the left lip of the trench
export const nacelle = { x: -10.5, z: -46, yaw: 0.35, len: 12, r: 2.7, y: 0 };
nacelle.y = terrain(nacelle.x, nacelle.z) + 1.7;
for (const k of [-4.4, -1.5, 1.5, 4.4]) block(nacelle.x + Math.sin(nacelle.yaw) * k, nacelle.z + Math.cos(nacelle.yaw) * k, 2.9);

// ARCHES. Two stand over trails like gates, the rest are landmarks.
export const arches: Item[] = [];
function arch(x: number, z: number, yaw: number, half: number, h: number, thick: number) {
  const lx = Math.cos(yaw) * half, lz = -Math.sin(yaw) * half;
  const y = Math.min(terrain(x + lx, z + lz), terrain(x - lx, z - lz)) - 0.8;
  arches.push({ x, y, z, sx: half, sy: h, sz: thick, ry: yaw, color: pick(['#6b4048', '#5b3d44', '#74463f']) });
  for (const k of [-1, 1]) block(x + lx * k, z + lz * k, Math.max(half, thick) * 0.27 + 0.3);
}
for (const [id, d, half, h] of [['origins', 36, 9, 11], ['engines', 60, 9, 12]] as const) { const p = trailAt(trails.find((t) => t.site.id === id)!, d); arch(p.x, p.z, Math.atan2(p.dx, p.dz), half, h, 8); }
arch(-98, 34, 1.3, 14, 22, 13); arch(94, -56, -0.9, 13, 19, 12); arch(4, 103, 0.15, 12, 16, 11);

// KOPJES: balancing granite, as at Epworth outside Harare
export const granite: Item[] = [];
const STACK = [[0, 1.4, 0, 3.2, 2.5, 2.8], [3.5, 1, 1, 2.2, 1.9, 2.1], [-3.1, 0.9, 1.4, 2.1, 1.8, 1.9], [0.6, 0.8, -3.2, 2.3, 1.8, 1.9], [0.2, 4.7, 0, 1.4, 1.1, 1.3], [-0.3, 6.6, 0.1, 2.6, 1.15, 2.05], [0.5, 8.45, 0, 1, 0.9, 0.95], [0.1, 10, 0.1, 2, 0.85, 1.55], [3.6, 3.7, 1, 1, 1, 1], [3.9, 5.3, 0.9, 1.7, 0.8, 1.4]];
for (const [x, z, yaw, k] of [[-33, 62, 0.5, 1], [88, 14, 2.6, 1.2]]) {
  const y = terrain(x, z), c = Math.cos(yaw), n = Math.sin(yaw);
  STACK.forEach(([a, b, d, sx, sy, sz], i) => granite.push({ x: x + (a * c + d * n) * k, y: y + b * k, z: z + (d * c - a * n) * k, sx: sx * k, sy: sy * k, sz: sz * k, ry: yaw + i * 1.7 * (i > 3 ? 0.15 : 1), rz: i > 4 ? (i % 2 ? 0.06 : -0.07) : 0, color: ['#a88676', '#96776d', '#b3917c'][i % 3] }));
  block(x, z, 5.6 * k);
}

// BASALT COLUMNS: hexagonal joints in cooled lava, tallest in the middle of each cluster
export const columns: Item[] = [];
function basalt(x: number, z: number, rad: number, n: number, hMax: number, lean = 0) {
  const spots: [number, number][] = [], w = rad * Math.sqrt(3), ry = R() * 3;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) spots.push([w * (i + j / 2), rad * 1.5 * j]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const reach = Math.hypot(...spots[n - 1]) + rad, c = Math.cos(ry), s = Math.sin(ry);
  for (const [a, b] of spots.slice(0, n)) {
    const px = x + a * c + b * s, pz = z + b * c - a * s, f = Math.hypot(a, b) / reach, h = Math.max(0.5, hMax * (1 - f * f * 0.85) * span(0.62, 1));
    const y = terrain(px, pz) - 1.2; columns.push({ x: px, y, z: pz, sx: rad * 0.985, sy: h + 1.2, sz: rad * 0.985, ry, rx: lean, color: pick(['#4a3d4c', '#3f3646', '#54434a', '#463a4d']) });
  }
  return reach;
}
for (let i = 0; i < 11; i++) { const p = spot(3.6, 34, 104); if (p) { basalt(p.x, p.z, span(0.62, 0.85), 14, span(4, 10)); block(p.x, p.z, 3.5); } }
// giants in the cliffs, broken by a gap where the ship came in
for (let i = 0; i < 17; i++) { const a = ((i + 0.5) / 17) * Math.PI * 2 + span(-0.12, 0.12), r = span(132, 158); if (Math.abs(Math.sin(a) * r) < 26 && Math.cos(a) < 0) continue; basalt(Math.sin(a) * r, Math.cos(a) * r, span(2.6, 4), 11, span(16, 40)); }

// CRYSTALS
export const crystals: Item[] = [];
for (let i = 0; i < 15; i++) {
  const p = spot(2, 30, 110); if (!p) continue;
  const color = tone(p.x, p.z, pick(['#58e1ff', '#b98cff', '#8f7bff'])), k = span(0.7, 1.5), y = terrain(p.x, p.z);
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4 + R(), t = j ? span(0.25, 0.75) : 0.06, r = j ? span(0.5, 1.2) * k : 0, h = (j ? span(1, 2.6) : span(3.4, 5)) * k, w = h * span(0.11, 0.16);
    crystals.push({ x: p.x + Math.sin(a) * r, y: y - 0.3, z: p.z + Math.cos(a) * r, sx: w, sy: h, sz: w, rx: Math.cos(a) * t, rz: -Math.sin(a) * t, ry: 0, color });
  }
  block(p.x, p.z, 1.5 * k);
}

// PARASOLS: tall umbrella plants in groves, lit from under the cap
export const parasols: Item[] = [], ferns: Item[] = [], tufts: Item[] = [];
const GLOWS = ['#58e1ff', '#7dffb0', '#b98cff', '#ff8fd0'];
for (let g = 0; g < 17; g++) {
  const c = spot(3, 32, 106); if (!c) continue; const hue = pick(GLOWS);
  for (let j = 0; j < 4; j++) {
    const x = c.x + span(-5, 5), z = c.z + span(-5, 5), k = span(1.6, 4.2); if (!free(x, z, 0.5)) continue;
    parasols.push({ x, y: terrain(x, z) - 0.1, z, sx: k * 0.8, sy: k, sz: k * 0.8, ry: R() * 6, color: j % 3 ? hue : tone(x, z, hue) }); block(x, z, 0.4);
  }
}
// FERNS and TUFTS: soft enough to walk through, but kept off the trails
for (let i = 0; i < 400 && ferns.length < 84; i++) { const a = R() * 6.283, r = Math.sqrt(span(28 * 28, 112 * 112)), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z, 0.7, 0.1, 12)) continue; const k = span(0.8, 1.9); ferns.push({ x, y: terrain(x, z) - 0.05, z, sx: k, sy: k, sz: k, ry: R() * 6, color: tone(x, z, pick(GLOWS)) }); }
for (let i = 0; i < 2600 && tufts.length < 520; i++) {
  const t = pick(trails), p = trailAt(t, span(6, t.pts[80].d)), o = span(2.2, 11) * (R() < 0.5 ? -1 : 1), x = p.x + p.dz * o, z = p.z - p.dx * o;
  if (!free(x, z, 0.15, 0, 9)) continue; const k = span(0.3, 0.75); tufts.push({ x, y: terrain(x, z) - 0.03, z, sx: k, sy: k * span(0.8, 1.5), sz: k, ry: R() * 6, color: tone(x, z, pick(GLOWS)) });
}

// BOULDERS and stones
export const rocks: Item[] = [];
const ROCK = ['#6d4248', '#5b3d44', '#7a4a42', '#4b3a4a'];
for (let i = 0; i < 34; i++) { const k = span(1, 2.8), p = spot(k * 1.1, 29, 114); if (!p) continue; rocks.push({ x: p.x, y: terrain(p.x, p.z) + k * 0.15, z: p.z, sx: k * span(0.85, 1.2), sy: k * span(0.6, 1), sz: k, rx: R(), ry: R() * 6, rz: R() * 0.5, color: pick(ROCK) }); block(p.x, p.z, k * 1.05); }
for (let i = 0; i < 300 && rocks.length < 84; i++) { const a = R() * 6.283, r = span(28, 112), x = Math.sin(a) * r, z = Math.cos(a) * r, k = span(0.15, 0.5); if (free(x, z, k, 0, 0)) rocks.push({ x, y: terrain(x, z), z, sx: k * 1.2, sy: k * 0.7, sz: k, rx: R(), ry: R() * 6, color: pick(ROCK) }); }

// WRECKAGE lying around; the pieces that stand up get in the way, the flat ones do not
export interface Scrap { x: number; z: number; w: number; h: number; ry: number; tilt: number; bend: number }
export const plates: Scrap[] = [];
for (let i = 0; i < 260 && plates.length < 30; i++) {
  const near = plates.length < 8, big = !near && plates.length % 2 === 0, z = near ? span(-24, 24) : span(-98, -24), x = near ? span(-25, 25) : trenchX(z) + span(3, 13) * (R() < 0.5 ? -1 : 1), w = near ? span(0.4, 0.9) : big ? span(2, 3.6) : span(0.7, 1.6), r = Math.hypot(x, z);
  if (r < 19.5 || (big && r - w / 2 < 26.5) || laneDist(x, z) < w / 2 + 1.8 || taken.some((o) => Math.hypot(x - o[0], z - o[1]) < o[2] + w / 2 + 1.6) || sites.some((s) => Math.hypot(x - s.x, z - s.z) < PAD_R + 2)) continue;
  plates.push({ x, z, w, h: w * span(0.6, 1.5), ry: R() * 6, tilt: big ? span(0.7, 1.35) : span(0.02, 0.25), bend: span(-0.5, 0.5) });
  if (big) block(x, z, w * 0.5);
}

// BEACONS, on alternate sides of each trail
export interface Beacon { x: number; y: number; z: number; d: number; color: string }
export const beacons: Beacon[] = trails.flatMap((t, k) => {
  const out: Beacon[] = [], end = t.pts[t.pts.length - 1].d;
  for (let d = 4 + k * 0.7, i = k; d < end - 1; d += 6, i++) { const p = trailAt(t, d), o = i % 2 ? 1.9 : -1.9, x = p.x + p.dz * o, z = p.z - p.dx * o; if (Math.hypot(x, z) > 19 && Math.hypot(x, z - 23) > 3) out.push({ x, y: terrain(x, z), z, d, color: t.site.color }); }
  return out;
});

// MIST in the hollows
export const mist: { x: number; y: number; z: number; s: number }[] = [];
for (let i = 0; i < 24; i++) { let b = { x: 0, y: 99, z: 0 }; for (let j = 0; j < 14; j++) { const a = ((i + R()) / 24) * 6.283, r = span(40, 112), x = Math.sin(a) * r, z = Math.cos(a) * r, y = terrain(x, z); if (y < b.y && !inTrench(x, z, 8)) b = { x, y, z }; } if (b.y < 90) mist.push({ ...b, s: span(9, 17) }); }

export const obstacles: Obstacle[] = taken.filter((o) => Math.hypot(o[0], o[1]) - o[2] < WORLD_R + 2);
