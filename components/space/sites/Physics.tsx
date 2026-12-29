'use client';
// Gravity Field: orbits, a black hole, pendulums and light clocks that all follow the real equations (physics/sim.ts), around the six
// Dimensional Dynamics experiments. Everything that moves is one of two instanced meshes, so the whole site stays near 21 draw calls.
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cue, pose } from '../store';
import { GRAVITY, sites, type Obstacle } from '../world';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import { C, facet, glow, holo, once } from '../shared/materials';
import { B_CRIT, fate, gamma, orbitStep, pendulumPeriod, traceRay, type Fate, type Probe } from '../physics/sim';

type V3 = [number, number, number];
interface Station { x: number; z: number; yaw: number }
const GRID = { x: 0, y: 2.35, z: -4.2 };
const TABLE = { x: -7.4, y: 1, z: 3, r: 2.5 };
const HOLE: Station & { y: number; rs: number } = { x: 7.4, z: 3, yaw: -0.42, y: 2.75, rs: 0.15 };
const PEND: Station = { x: -7.6, z: -6, yaw: 0.5 };
const CLOCK: Station = { x: 7.6, z: -6, yaw: -0.5 };
const consoles: Station[] = [-90, -54, -18, 18, 54, 90].map((d) => { const a = (d * Math.PI) / 180; return { x: GRID.x + Math.sin(a) * 4.2, z: GRID.z + Math.cos(a) * 4.2, yaw: a * 0.75 }; });
const ROCKS = 15, ROCK_R = 5.6, ROCK_Y = 10;

export const obstacles: Obstacle[] = [
  [GRID.x, GRID.z, 1.6], [TABLE.x, TABLE.z, TABLE.r + 0.1], [HOLE.x, HOLE.z, 1.1], [PEND.x, PEND.z, 1.6], [CLOCK.x, CLOCK.z, 1.6],
  ...consoles.map((c): Obstacle => [c.x, c.z, 0.45]),
];

/* ---------- physics settings ---------- */
const GM = 1.895, R0 = 1.2, STAR = 0.22, V_CIRC = Math.sqrt(GM / R0); // a circular orbit at R0 takes 6 s
const SPEEDS = [1.12, 1.02, 0.8, 1.5, 0.35, 0.9]; // launch speeds, in units of the circular speed
const PROBES = 3, SEGS = 160, LIFE = 10, PROBE_COLORS = [C.plasma, C.gold, C.lichen];
const IMPACTS = [1, 2, 2.55, 2.65, 3, 3.6, 4.6, 6, 8].flatMap((b) => [b, -b]);
const RAY_N = 80, FAR = 14, LIGHT = 5, WAVE = 26; // LIGHT: rs per second on display
const LEN = 1.6, SWING = 0.24, T_HERE = pendulumPeriod(LEN, GRAVITY, SWING), T_EARTH = pendulumPeriod(LEN, 9.81, SWING);
const BETA = 0.8, GAMMA = gamma(BETA), CH = 0.55, CC = 0.8, T_MOVE = (GAMMA * 2 * CH) / CC, LANE = BETA * CC * T_MOVE * 2; // the moving clock ticks twice per crossing
const REST_Y = 1.75, MOVE_Y = 2.65;

/* ---------- geometry ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function put(g: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) { return g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...pos)); }
const at = (g: THREE.BufferGeometry, s: Station) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x, 0, s.z));
function paint(g: THREE.BufferGeometry, color: string, k = 1) {
  const c = new THREE.Color(color).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function rod(a: V3, b: V3, r: number, seg = 6) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg), m = A.addScaledVector(d, 0.5);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(m.x, m.y, m.z);
}
const merge = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; l.forEach((x) => x.dispose()); return g; };
const box = (w: number, h: number, d: number, pos: V3, rot?: V3) => put(new THREE.BoxGeometry(w, h, d), pos, rot);
const ring = (r: number, t: number, seg = 40) => new THREE.TorusGeometry(r, t, 4, seg);
const FLAT: V3 = [Math.PI / 2, 0, 0];

function build() {
  const metal: THREE.BufferGeometry[] = [], light: THREE.BufferGeometry[] = [];
  const m = (g: THREE.BufferGeometry, c: string = C.hullDark) => { metal.push(paint(g, c)); }, l = (g: THREE.BufferGeometry, c: string, k = 1) => { light.push(paint(g, c, k)); };
  // grid of space: plinth, rim, and the floating ring that ties the rocks together
  m(put(new THREE.CylinderGeometry(1.35, 1.6, 0.35, 24), [GRID.x, 0.175, GRID.z])); l(put(ring(1.4, 0.03), [GRID.x, 0.37, GRID.z], FLAT), C.lichen);
  l(put(ring(4.2, 0.025, 56), [GRID.x, 0.03, GRID.z], FLAT), C.lichen, 0.6); l(put(ring(ROCK_R, 0.09, 56), [GRID.x, ROCK_Y, GRID.z], FLAT), C.lichen);
  // orbit table
  m(put(new THREE.CylinderGeometry(TABLE.r, TABLE.r - 0.1, 0.12, 40), [TABLE.x, TABLE.y - 0.08, TABLE.z]), '#141a2c'); m(put(new THREE.CylinderGeometry(0.5, 0.95, TABLE.y - 0.12, 12), [TABLE.x, (TABLE.y - 0.12) / 2, TABLE.z]));
  l(put(ring(TABLE.r, 0.035, 56), [TABLE.x, TABLE.y - 0.02, TABLE.z], FLAT), C.lichen); for (const r of [0.6, R0, 1.8]) l(put(ring(r, r === R0 ? 0.01 : 0.006, 48), [TABLE.x, TABLE.y - 0.018, TABLE.z], FLAT), C.plasma, r === R0 ? 0.45 : 0.22);
  l(put(new THREE.SphereGeometry(STAR, 20, 14), [TABLE.x, TABLE.y + 0.02, TABLE.z]), '#ffcf7a', 1.5); m(rod([TABLE.x - 1, 0, TABLE.z - 2.42], [TABLE.x - 1, 1.75, TABLE.z - 2.42], 0.06));
  // black hole: a sphere that gives no light at all, its photon sphere at 1.5 rs, and marks at the critical impact parameter
  const hole = (g: THREE.BufferGeometry, c: string, k?: number) => l(at(g, HOLE), c, k);
  hole(put(new THREE.SphereGeometry(HOLE.rs, 24, 16), [0, HOLE.y, 0]), '#000000'); hole(put(ring(HOLE.rs * 1.5, 0.006, 48), [0, HOLE.y, 0]), C.gold, 0.9);
  for (const s of [-1, 1]) hole(box(0.3, 0.014, 0.014, [-FAR * HOLE.rs - 0.18, HOLE.y + s * B_CRIT * HOLE.rs, 0]), C.gold, 1.2);
  m(at(put(new THREE.CylinderGeometry(0.7, 1.05, 0.5, 20), [0, 0.25, 0]), HOLE)); hole(put(ring(0.72, 0.03), [0, 0.51, 0], FLAT), C.ember);
  // pendulum frame
  for (const x of [-1.5, 1.5]) { m(at(rod([x, 0, 0], [x, 3.2, 0], 0.08), PEND)); l(at(box(0.05, 2.6, 0.02, [x, 1.6, 0.085]), PEND), C.lichen, 0.7); }
  m(at(box(3.3, 0.16, 0.2, [0, 3.2, 0]), PEND)); m(at(box(3.3, 0.1, 1.1, [0, 0.05, 0]), PEND));
  // light clocks: dark board, resting mirrors, and the zigzag the moving clock's light must follow
  m(at(box(3.4, 2.3, 0.08, [0, 2.4, -0.12]), CLOCK), '#0c1122'); m(at(box(3.4, 1.3, 0.3, [0, 0.65, -0.12]), CLOCK));
  for (const y of [REST_Y, REST_Y + CH]) l(at(box(0.5, 0.03, 0.12, [-1.15, y, 0]), CLOCK), C.lichen);
  for (let i = 0; i < 4; i++) { const w = LANE / 4; l(at(box(Math.hypot(w, CH), 0.008, 0.008, [-LANE / 2 + (i + 0.5) * w, MOVE_Y + CH / 2, -0.05], [0, 0, (i % 2 ? -1 : 1) * Math.atan2(CH, w)]), CLOCK), C.gold, 0.35); }
  // consoles
  for (const c of consoles) {
    m(at(put(new THREE.CylinderGeometry(0.16, 0.3, 1, 8), [0, 0.5, 0]), c)); m(at(box(1.06, 0.07, 0.6, [0, 1.13, 0.08], [0.7, 0, 0]), c));
    l(at(put(ring(0.42, 0.018, 32), [0, 1.95, -0.2]), c), C.lichen, 0.9); m(at(rod([0, 0.95, -0.2], [0, 1.53, -0.2], 0.03), c));
  }
  const struts: THREE.BufferGeometry[] = [], nodes: THREE.Vector3[] = [], inside = (x: number, y: number, z: number) => x * x + y * y + z * z <= 4.01;
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
    if (!inside(x, y, z)) continue; nodes.push(new THREE.Vector3(x, y, z));
    if (inside(x + 1, y, z)) struts.push(box(1, 0.014, 0.014, [x + 0.5, y, z])); if (inside(x, y + 1, z)) struts.push(box(0.014, 1, 0.014, [x, y + 0.5, z])); if (inside(x, y, z + 1)) struts.push(box(0.014, 0.014, 1, [x, y, z + 0.5]));
  }
  // rocks, each with a crystal growing from its underside
  const rock = new THREE.IcosahedronGeometry(1, 1), q = rock.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 0.86 + 0.2 * Math.sin(x * 4.7 + z * 2.1) * Math.cos(y * 3.9 + x); q.setXYZ(i, x * k, y * k * (y < 0 ? 1.15 : 0.6), z * k); }
  rock.computeVertexNormals();
  const crystal = merge([put(new THREE.ConeGeometry(0.24, 1.2, 5), [0, -1.35, 0], [Math.PI, 0, 0]), put(new THREE.ConeGeometry(0.15, 0.8, 5), [0.32, -1.1, 0.1], [Math.PI, 0, 0.4]), put(new THREE.ConeGeometry(0.13, 0.7, 5), [-0.28, -1.1, -0.12], [Math.PI, 0, -0.4])]);
  return { metal: merge(metal), light: merge(light), lattice: merge(struts), nodes, rock, crystal, dot: new THREE.IcosahedronGeometry(1, 1), cube: new THREE.BoxGeometry(1, 1, 1), beam: put(new THREE.CylinderGeometry(1.5, 0.3, 5.4, 16, 1, true), [GRID.x, 6.9, GRID.z]) };
}
/** All light paths as one ribbon mesh in the display's own plane, in metres. */
function buildRays() {
  const rays = IMPACTS.map((b) => traceRay(b, FAR, RAY_N)), pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (const r of rays) {
    c.set(r.captured ? C.ember : C.plasma).multiplyScalar(r.captured ? 0.55 : 0.4);
    for (let i = 0; i < RAY_N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(RAY_N - 1, i + 1), dx = r.pts[b * 2] - r.pts[a * 2], dy = r.pts[b * 2 + 1] - r.pts[a * 2 + 1], d = Math.hypot(dx, dy) || 1, k = pos.length / 3;
      for (const s of [-1, 1]) { pos.push(r.pts[i * 2] * HOLE.rs - (dy / d) * 0.008 * s, r.pts[i * 2 + 1] * HOLE.rs + (dx / d) * 0.008 * s, 0); col.push(c.r, c.g, c.b); }
      if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return { rays, geo: g };
}
function buildTrail() {
  const n = PROBES * SEGS, g = new THREE.BufferGeometry(), idx: number[] = [], col = new Float32Array(n * 12), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const k = i * 4; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); c.set(PROBE_COLORS[Math.floor(i / SEGS)]); for (let j = 0; j < 4; j++) c.toArray(col, (k + j) * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('birth', new THREE.BufferAttribute(new Float32Array(n * 4).fill(-1e4), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), TABLE.r + 0.2); return g;
}
const metalMat = () => once('gf-metal', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 }));
const lightMat = () => once('gf-light', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
const moverMat = () => once('gf-mover', () => new THREE.MeshBasicMaterial({ toneMapped: false }));
const rayMat = () => once('gf-ray', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
const trailMat = () => once('gf-trail', () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { now: { value: 0 } },
  vertexShader: 'attribute vec3 color; attribute float birth; uniform float now; varying vec3 vC; void main() { float a = clamp(1.0 - (now - birth) / ' + LIFE.toFixed(1) + ', 0.0, 1.0); vC = color * a * a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}',
}));

/* ---------- movers: every small moving sphere and box on the site ---------- */
const TICK = 1.6, STILL = TICK * 4.9;
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const ticked = (t: number) => { const n = Math.floor(t / TICK); return n + ease((t / TICK - n) / 0.4); };
/** 0 to n over n ticks, then back to 0 during one more. */
const wound = (t: number, n: number) => { const k = ticked(t) % (n + 1); return k <= n ? k : n * (1 - (k - n)); };
const noise = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const curve = (x: number) => 0.55 * x + 0.9 * x * x - 0.04;
const tri = (p: number) => 1 - Math.abs(2 * (p - Math.floor(p)) - 1);
const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
/** Writes instances in order, in a station's frame. The first pass also sets colours. */
class Pen {
  i = 0; private c = new THREE.Color();
  constructor(private mesh: THREE.InstancedMesh, private first: boolean) {}
  put(s: Station | null, x: number, y: number, z: number, sx: number, color: string, sy = sx, sz = sx, roll = 0) {
    if (this.i >= this.mesh.count) return;
    const c = s ? Math.cos(s.yaw) : 1, n = s ? Math.sin(s.yaw) : 0;
    O.position.set((s?.x ?? 0) + x * c + z * n, y, (s?.z ?? 0) - x * n + z * c); O.rotation.set(0, s?.yaw ?? 0, roll); O.scale.set(sx, sy, sz); O.updateMatrix();
    this.mesh.setMatrixAt(this.i, O.matrix); if (this.first) this.mesh.setColorAt(this.i, this.c.set(color)); this.i++;
  }
}
const DOTS = 33 + PROBES + IMPACTS.length * 2 + 2 + 2 + 16 + 7 + 14 + 12 + 23, BOXES = 2 + 2 + 3 + 1 + 10 + 1;
const EY = 1.95, EZ = -0.2, BLUE = '#7fb2e6', AMBER = '#f0b95a';

function emblems(dot: Pen, cube: Pen, t: number) {
  const [a, b, c, d, e, f] = consoles;
  // 1: equal ticks multiply every gap by the same fraction
  for (let i = 0; i < 7; i++) dot.put(a, (i - 3) * 0.045 * Math.pow(1.17, wound(t, 6)), EY, EZ, i === 3 ? 0.035 : 0.024, AMBER);
  // 2: two rates and their sum under a power that varies
  const p = 2 + Math.sin(t * 0.7), hs = [0.2, 0.26, Math.pow(Math.pow(0.2, p) + Math.pow(0.26, p), 1 / p)]; hs.forEach((h, i) => cube.put(b, (i - 1) * 0.17, EY - 0.24 + h / 2, EZ, 0.09, BLUE, h, 0.09));
  // 3: each tick fills a fixed fraction of what is left
  const y = 0.02 + 0.46 * (1 - Math.exp(-0.45 * wound(t, 7))); cube.put(c, 0, EY - 0.24 + y / 2, EZ, 0.13, BLUE, y, 0.13);
  // 4: noisy points redrawn around the same curve
  for (let i = 0; i < 10; i++) { const x = -0.29 + (i + 0.5) * 0.058; cube.put(d, x, EY + curve(x), EZ, 0.068, AMBER, 0.012, 0.012, Math.atan(0.55 + 1.8 * x)); }
  const k = Math.floor(t / TICK), q = ease((t / TICK - k) / 0.4); for (let i = 0; i < 14; i++) { const x = -0.28 + i * 0.043; dot.put(d, x, EY + curve(x) + (noise(i, k % 97) * (1 - q) + noise(i, (k + 1) % 97) * q) * 0.09, EZ + 0.02, 0.02, BLUE); }
  // 5: the clock runs faster as the matter around it thins out; the hand's angle is the integral of that rate
  const r = 0.2 + 0.09 * Math.sin(t * 0.5), h = -(1.6 * t - 2.2 * Math.cos(t * 0.5)); for (let i = 0; i < 12; i++) dot.put(e, Math.cos((i * Math.PI) / 6) * r, EY + Math.sin((i * Math.PI) / 6) * r, EZ, 0.026, BLUE);
  cube.put(e, -Math.sin(h) * 0.06, EY + Math.cos(h) * 0.06, EZ + 0.03, 0.018, AMBER, 0.15, 0.018, h);
  // 6: one bead with a faint pulse, lost in a crowd of ordinary matter
  for (let i = 0; i < 23; i++) { const w = i * 2.39996, s = 0.066 * Math.sqrt(i + 0.4), odd = i === 7; dot.put(f, Math.cos(w) * s, EY + Math.sin(w) * s + (odd ? 0 : Math.sin(t * 0.8 + i) * 0.008), EZ + noise(i, 3) * 0.05, odd ? 0.034 + 0.012 * Math.max(0, Math.sin(t * 1.4)) : 0.034, odd ? AMBER : '#8d6a5c'); }
}

/* ---------- words ---------- */
interface Experiment { slug: string; numeral: string; title: string; kind: string; body: string }
const experiments: Experiment[] = [
  { slug: '01-empty-space', numeral: 'I', title: 'Equal ticks, equal stretches', kind: 'Theory', body: 'What follows if each tick of a clock stretches space by the same fraction? Under a few stated assumptions the growth has to be exponential. The argument fixes the shape but not the sign: growing, shrinking and standing still are all allowed, so a physical theory would still have to explain why space expands.' },
  { slug: '02-rate-composition', numeral: 'II', title: 'Combining expansion rates', kind: 'Observations', body: 'How should the expansion rates from matter and empty space combine? Standard cosmology adds their squares. I let the power vary and compared it with supernova and galaxy-survey distances. The free fit preferred a power a little below two, a small gain that the fourth experiment then puts under pressure.' },
  { slug: '03-proper-age', numeral: 'III', title: 'Expansion with age', kind: 'Observations', body: 'Could the effect grow gradually as the universe gets older? Here each tick fills a fixed fraction of the remaining gap to a maximum. The best fit is already almost fully saturated today, so the data do not ask for a slow build-up.' },
  { slug: '04-noise-and-stability', numeral: 'IV', title: 'Signal or chance?', kind: 'Simulations', body: 'How often can noise imitate the improvement found in experiment two? In 4,096 simulated datasets, about 4% did at least as well by chance, before counting the other models I tried. The simplest fluid version of the idea also turns out to be unstable, which is a substantial obstacle.' },
  { slug: '05-clock-multiplier', numeral: 'V', title: 'The clock multiplier', kind: 'Theory', body: 'Can a density-dependent clock replace dark energy on its own? This simple version cannot. It gets the order wrong, with acceleration first and slowing later, and it fits the observations far worse than the standard model.' },
  { slug: '06-density-response', numeral: 'VI', title: 'Hidden in matter', kind: 'Simulations', body: 'Could a weak clock response be mistaken for a change in the matter density? To first order, yes: the two look alike. The best fit put the extra response at zero, so there is no positive evidence for it here, though simulations show the test could miss a small real one.' },
];
interface Launch { n: number; speed: number; fate: Fate; e: number; period: number }
const FATE: Record<Fate, (l: Launch) => [string, string, string]> = {
  circle: (l) => ['NEARLY A CIRCLE', C.gold, `Eccentricity ${l.e.toFixed(2)}, one lap every ${l.period.toFixed(1)} s`],
  ellipse: (l) => ['ELLIPSE', C.plasma, `Eccentricity ${l.e.toFixed(2)}, one lap every ${l.period.toFixed(1)} s`],
  escape: () => ['ESCAPE', C.lichen, 'Faster than 1.41 times circular speed, so it never comes back'],
  crash: () => ['CRASH', C.ember, 'Too slow: its path runs into the star'],
};

/* ---------- the site ---------- */
interface Slot { p: Probe; live: boolean; seg: number; since: number; lx: number; ly: number }
const here = sites.find((s) => s.id === 'physics')!;
const DT = 1 / 240, STAMP = LIFE / SEGS;

export default function Physics() {
  const g = useMemo(build, []), light = useMemo(buildRays, []), trail = useMemo(buildTrail, []);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const dots = useRef<THREE.InstancedMesh>(null), boxes = useRef<THREE.InstancedMesh>(null), rocks = useRef<THREE.InstancedMesh>(null), crystals = useRef<THREE.InstancedMesh>(null), lattice = useRef<THREE.Mesh>(null);
  const orbit = useRef({ slots: Array.from({ length: PROBES }, (): Slot => ({ p: { x: 9, y: 0, vx: 0, vy: 0 }, live: false, seg: 0, since: 0, lx: 0, ly: 0 })), n: 0, clock: 0, acc: 0 });
  const [last, setLast] = useState<Launch | null>(null);
  useEffect(() => () => { Object.values(g).forEach((v) => { if (v instanceof THREE.BufferGeometry) v.dispose(); }); light.geo.dispose(); trail.dispose(); }, [g, light, trail]);

  const stamp = (i: number, s: Slot, birth: number) => { // lay one piece of ribbon from the last stamped point to here
    const pos = trail.attributes.position as THREE.BufferAttribute, b = trail.attributes.birth as THREE.BufferAttribute, k = (i * SEGS + s.seg) * 4, dx = s.p.x - s.lx, dy = s.p.y - s.ly, d = Math.hypot(dx, dy) || 1, ox = (-dy / d) * 0.018, oy = (dx / d) * 0.018;
    pos.setXYZ(k, s.lx - ox, 0, s.ly - oy); pos.setXYZ(k + 1, s.lx + ox, 0, s.ly + oy); pos.setXYZ(k + 2, s.p.x - ox, 0, s.p.y - oy); pos.setXYZ(k + 3, s.p.x + ox, 0, s.p.y + oy);
    for (let j = 0; j < 4; j++) b.setX(k + j, birth); pos.needsUpdate = b.needsUpdate = true;
    s.seg = (s.seg + 1) % SEGS; s.lx = s.p.x; s.ly = s.p.y; s.since = 0;
  };
  const advance = (dt: number, loud: boolean) => {
    const o = orbit.current; o.acc += dt;
    while (o.acc >= DT) {
      o.acc -= DT; o.clock += DT;
      for (let i = 0; i < PROBES; i++) {
        const s = o.slots[i]; if (!s.live) continue;
        orbitStep(s.p, GM, DT); s.since += DT; const r2 = s.p.x * s.p.x + s.p.y * s.p.y, crash = r2 < STAR * STAR, gone = r2 > (TABLE.r - 0.05) ** 2;
        if (s.since >= STAMP || crash || gone) stamp(i, s, still ? 0 : o.clock);
        if (crash || gone) { s.live = false; if (crash && loud) cue('bump', 0.7); }
      }
    }
  };
  const launch = (loud: boolean) => {
    const o = orbit.current, i = o.n % PROBES, s = o.slots[i], speed = SPEEDS[o.n % SPEEDS.length], a = o.n * 0.9 + 2.2, v = speed * V_CIRC, c = Math.cos(a), n = Math.sin(a);
    s.p = { x: R0 * c, y: R0 * n, vx: -v * n, vy: v * c }; s.live = true; s.lx = s.p.x; s.ly = s.p.y; s.since = 0; s.seg = 0;
    const b = trail.attributes.birth as THREE.BufferAttribute; for (let k = i * SEGS * 4; k < (i + 1) * SEGS * 4; k++) b.setX(k, -1e4); b.needsUpdate = true;
    o.n++; const f = fate(s.p, GM, STAR); setLast({ n: o.n, speed, fate: f.fate, e: f.e, period: f.period });
    if (loud) cue('launch', 0.5);
    if (still) { const others = o.slots.filter((q) => q !== s && q.live); others.forEach((q) => { q.live = false; }); advance(9.6, false); others.forEach((q) => { q.live = true; }); draw(STILL, false); } // no motion wanted: show the finished path at once
  };

  const draw = (t: number, first: boolean) => {
    const D = dots.current, B = boxes.current; if (!D || !B) return;
    const dot = penFor(pens, 0, D, first), cube = penFor(pens, 1, B, first);
    const grow = 0.52 * Math.pow(1.07, wound(t, 7)); lattice.current?.scale.setScalar(grow); // every tick stretches the grid by the same fraction, and the beads keep their own size
    for (const p of g.nodes) dot.put(null, GRID.x + p.x * grow, GRID.y + p.y * grow, GRID.z + p.z * grow, p.lengthSq() ? 0.045 : 0.13, p.lengthSq() ? '#d9ffe9' : C.gold);
    orbit.current.slots.forEach((s, i) => dot.put(null, TABLE.x + s.p.x, TABLE.y + 0.03, TABLE.z + s.p.y, s.live ? 0.07 : 0, PROBE_COLORS[i]));
    light.rays.forEach((r) => { for (let w = 0; w < 2; w++) {
      const q = (t * LIGHT + w * WAVE) % (WAVE * 2); let x = 0, y = 0, k = 0;
      if (q < r.duration) { const f = (q / r.duration) * (RAY_N - 1), i = Math.min(RAY_N - 2, Math.floor(f)), u = f - i; x = r.pts[i * 2] * (1 - u) + r.pts[i * 2 + 2] * u; y = r.pts[i * 2 + 1] * (1 - u) + r.pts[i * 2 + 3] * u; k = 0.034 * Math.sqrt(Math.max(0, 1 - 1 / Math.max(1, Math.hypot(x, y)))); }
      dot.put(HOLE, x * HOLE.rs, HOLE.y + y * HOLE.rs, 0, k, r.captured ? '#ffb48a' : '#d8f7ff');
    } });
    for (const [x, T, color] of [[-0.72, T_HERE, C.lichen], [0.72, T_EARTH, C.plasma]] as const) {
      const a = SWING * Math.cos((2 * Math.PI * t) / T), sx = Math.sin(a), cy = Math.cos(a);
      cube.put(PEND, x + (sx * LEN) / 2, 3.12 - (cy * LEN) / 2, 0, 0.022, '#c9ced8', LEN, 0.022, a); dot.put(PEND, x + sx * LEN, 3.12 - cy * LEN, 0, 0.14, color);
    }
    const n = (t / T_MOVE) % 6, x = -LANE / 2 + ((n % 2) / 2) * LANE; // 6 ticks of the moving clock last exactly 10 of the resting one
    dot.put(CLOCK, -1.15, REST_Y + tri(n * GAMMA) * CH, 0, 0.05, '#ffffff'); dot.put(CLOCK, x, MOVE_Y + tri(n) * CH, 0, 0.05, '#ffffff');
    for (const y of [0, CH]) cube.put(CLOCK, x, MOVE_Y + y, 0, 0.5, C.gold, 0.03, 0.12);
    for (let i = 0; i < 10; i++) dot.put(CLOCK, -0.55 + i * 0.2, REST_Y + CH / 2, 0, i < Math.floor(n * GAMMA) ? 0.055 : 0.02, C.lichen);
    for (let i = 0; i < 6; i++) dot.put(CLOCK, -0.55 + i * 0.2, MOVE_Y - 0.17, 0, i < Math.floor(n) ? 0.055 : 0.02, C.gold);
    emblems(dot, cube, t);
    for (const m of [D, B]) { m.instanceMatrix.needsUpdate = true; if (first && m.instanceColor) m.instanceColor.needsUpdate = true; }
  };
  const pens = useRef<(Pen | null)[]>([null, null]);

  const drift = (t: number) => {
    const R = rocks.current, K = crystals.current; if (!R || !K) return;
    for (let i = 0; i < ROCKS; i++) {
      const mid = i === ROCKS - 1, a = (i / (ROCKS - 1)) * Math.PI * 2 + t * 0.04, r = mid ? 0 : ROCK_R + noise(i, 1) * 0.5;
      O.position.set(GRID.x + Math.sin(a) * r, ROCK_Y + (mid ? 1.6 : noise(i, 2) * 0.5) + Math.sin(t * (0.5 + (i % 4) * 0.09) + i * 1.9) * 0.4, GRID.z + Math.cos(a) * r);
      O.rotation.set(noise(i, 4) * 0.2, i * 2.1 + t * 0.07, noise(i, 5) * 0.2); O.scale.setScalar(mid ? 1.9 : 0.75 + (noise(i, 6) + 1) * 0.3); O.updateMatrix(); R.setMatrixAt(i, O.matrix); K.setMatrixAt(i, O.matrix);
    }
    R.instanceMatrix.needsUpdate = K.instanceMatrix.needsUpdate = true;
  };

  useEffect(() => {
    const all = new THREE.Sphere(new THREE.Vector3(0, 2, -1), 12), high = new THREE.Sphere(new THREE.Vector3(GRID.x, ROCK_Y, GRID.z), ROCK_R + 4);
    if (dots.current) dots.current.boundingSphere = all; if (boxes.current) boxes.current.boundingSphere = all.clone(); if (rocks.current) rocks.current.boundingSphere = high; if (crystals.current) crystals.current.boundingSphere = high.clone();
    trailMat().uniforms.now.value = 0; pens.current = [null, null];
    if (orbit.current.n === 0) launch(false);
    draw(STILL, true); drift(STILL);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(({ clock }, raw) => {
    if (still) return;
    drift(clock.elapsedTime);
    if ((pose.x - here.x) ** 2 + (pose.z - here.z) ** 2 > 2300) return; // too far away to see the small things move
    advance(Math.min(raw, 0.1), true); trailMat().uniforms.now.value = orbit.current.clock; draw(clock.elapsedTime, false);
  });

  const words = last && FATE[last.fate](last);
  return (
    <group>
      <mesh geometry={g.metal} material={metalMat()} />
      <mesh geometry={g.light} material={lightMat()} />
      <instancedMesh ref={dots} args={[g.dot, moverMat(), DOTS]} />
      <instancedMesh ref={boxes} args={[g.cube, moverMat(), BOXES]} />
      <instancedMesh ref={rocks} args={[g.rock, facet(C.rock), ROCKS]} />
      <instancedMesh ref={crystals} args={[g.crystal, glow(C.lichen, 1.8), ROCKS]} />
      <mesh geometry={g.beam} material={holo(C.lichen, 0.07)} />
      <Label width={5.4} height={1.1} position={[0, 5.1, GRID.z + 1.2]} background={null} lines={[{ text: 'GRAVITY FIELD', size: 5, font: 'display', color: C.lichen }, { text: 'Real equations. Press, watch, throw things.', size: 2 }]} />

      <Exhibit id="physics/grid" label="Dimensional Dynamics · All 48 experiments" position={[GRID.x, 0, GRID.z]} anchor={[0, 1.4, 1.6]} radius={2.4} panel={{
        title: 'Does time stretch space?', kicker: 'Dimensional Dynamics · a physics side quest',
        body: 'What if the passage of time drives the expansion of empty space? The six interactive experiments here introduce a journal of 48 entries, from supernova distances to microwave lensing. It is an idea being tested, not a result: these are exploratory, AI-assisted notes awaiting independent review. The grid in front of you stretches by the same fraction at every tick, which is where the first experiment begins, and then winds back to start again.',
        href: '/dimentional-dynamics/', hrefLabel: 'Explore all 48 experiments',
      }}>
        <mesh ref={lattice} geometry={g.lattice} material={glow('#4fae86', 0.9)} position={[0, GRID.y, 0]} />
      </Exhibit>
      {experiments.map((e, i) => (
        <Exhibit key={e.slug} id={`physics/${e.slug}`} label={`Experiment ${e.numeral}: ${e.title}`} position={[consoles[i].x, 0, consoles[i].z]} rotation={[0, consoles[i].yaw, 0]} anchor={[0, 1.4, 0.2]} radius={2.2}
          panel={{ title: e.title, kicker: `Experiment ${e.numeral} · ${e.kind} · an idea under test`, body: e.body, href: `/dimentional-dynamics/${e.slug}.html`, hrefLabel: 'Open the experiment' }}>
          <mesh visible={false} position={[0, 1.3, 0]}><boxGeometry args={[1.1, 2.5, 0.8]} /></mesh>
          <Label width={1} height={0.52} position={[0, 1.163, 0.106]} rotation={[-Math.PI / 2 + 0.7, 0, 0]} res={400} lines={[{ text: e.numeral, size: 2.4, font: 'display', color: C.lichen }, { text: e.title, size: 1.7 }]} />
        </Exhibit>
      ))}

      <Exhibit id="physics/orbit" label="Launch a probe" onUse={() => launch(true)} position={[TABLE.x, 0, TABLE.z]} anchor={[0, 1, 0]} radius={4.4}>
        <mesh visible={false} position={[0, 0.9, 0]}><cylinderGeometry args={[TABLE.r, TABLE.r, 0.4, 16]} /></mesh>
        <mesh geometry={trail} material={trailMat()} position={[0, TABLE.y + 0.012, 0]} />
        <Label width={2.6} height={1.1} position={[-1, 2.1, -2.35]} rotation={[0, 0.5, 0]} lines={last && words
          ? [{ text: `Probe ${last.n}: ${last.speed.toFixed(2)} times circular speed`, size: 1.3 }, { text: words[0], size: 2.3, font: 'display', color: words[1] }, { text: words[2], size: 1.2 }]
          : [{ text: 'Orbit table', size: 2.3, font: 'display' }]} />
      </Exhibit>

      <Exhibit id="physics/black-hole" label="Read about light and black holes" position={[HOLE.x, 0, HOLE.z]} rotation={[0, HOLE.yaw, 0]} anchor={[0, 1.4, 0.6]} radius={3} panel={{
        title: 'How a black hole bends light', kicker: 'Gravity Field · Schwarzschild black hole',
        image: '/space/real/black-hole.webp', credit: 'Picture: a simulated black hole and its disc, NASA’s Goddard Space Flight Center / Jeremy Schnittman',
        body: 'Each line is the path of a light ray near a black hole that does not spin, calculated from general relativity. Aim closer to the centre than 2.6 times the horizon radius (the gold marks on the left) and the ray falls in. Aim a little wider and it can swing right around before it escapes; far out, it hardly bends. The moving dots keep the time of a distant clock, which is why they seem to freeze as they near the horizon.',
      }}>
        <mesh geometry={light.geo} material={rayMat()} position={[0, HOLE.y, 0]} />
        <Label width={2.4} height={0.8} position={[0, 1, 0.95]} rotation={[-0.25, 0, 0]} lines={[{ text: 'LIGHT NEAR A BLACK HOLE', size: 1.7, font: 'display', color: C.ember }, { text: 'Orange rays fall in. Blue rays escape.', size: 1.4 }, { text: 'The limit: 2.598 horizon radii off centre', size: 1.2, color: C.gold }]} />
      </Exhibit>

      <Exhibit id="physics/pendulums" label="Read about the pendulums" position={[PEND.x, 0, PEND.z]} rotation={[0, PEND.yaw, 0]} anchor={[0, 1.4, 0.8]} radius={3} panel={{
        title: 'Measuring gravity with a string', kicker: 'Gravity Field · two pendulums',
        body: `Both pendulums are ${LEN} m long. The green one swings under this planet's gravity, ${GRAVITY} metres per second squared, and takes ${T_HERE.toFixed(1)} seconds to go there and back. The blue one is a simulation of the same pendulum on Earth, at 9.81, and takes ${T_EARTH.toFixed(1)} seconds. The mass of the bob makes no difference, so a string, a stone and a watch are enough to measure gravity.`,
      }}>
        <mesh visible={false} position={[0, 1.7, 0]}><boxGeometry args={[3.2, 3.2, 0.5]} /></mesh>
        <Label width={2.5} height={0.8} position={[0, 0.75, 0.6]} rotation={[-0.25, 0, 0]} lines={[{ text: 'SAME STRING, TWO WORLDS', size: 1.7, font: 'display' }, { text: `This planet, ${GRAVITY} m/s²: ${T_HERE.toFixed(2)} s`, size: 1.5, color: C.lichen }, { text: `Earth, 9.81 m/s²: ${T_EARTH.toFixed(2)} s`, size: 1.5, color: C.plasma }]} />
      </Exhibit>

      <Exhibit id="physics/light-clocks" label="Read about time dilation" position={[CLOCK.x, 0, CLOCK.z]} rotation={[0, CLOCK.yaw, 0]} anchor={[0, 1.4, 0.8]} radius={3} panel={{
        title: 'Why moving clocks run slow', kicker: 'Gravity Field · special relativity',
        body: 'Each clock ticks when a pulse of light has bounced up and back between two mirrors. The upper clock moves past at 80% of the speed of light, so its pulse has to follow a longer, slanted path. Light has the same speed for everyone, so each of its ticks takes 1.67 times as long: count 6 of its ticks against 10 of the clock at rest. Someone riding with it would notice nothing odd, and would say that ours is the slow one.',
      }}>
        <mesh visible={false} position={[0, 1.9, -0.1]}><boxGeometry args={[3.4, 3.4, 0.5]} /></mesh>
        <Label width={2.6} height={0.8} position={[0, 0.8, 0.08]} lines={[{ text: 'TWO LIGHT CLOCKS', size: 1.8, font: 'display' }, { text: 'Gold moves at 0.8 c: 6 ticks', size: 1.5, color: C.gold }, { text: 'Green is at rest: 10 ticks', size: 1.5, color: C.lichen }]} />
      </Exhibit>
    </group>
  );
}
/** Reuse the two pens instead of making new ones every frame. */
function penFor(pens: React.RefObject<(Pen | null)[]>, i: number, mesh: THREE.InstancedMesh, first: boolean) {
  const p = !first && pens.current[i] ? pens.current[i]! : (pens.current[i] = new Pen(mesh, first)); p.i = 0; return p;
}
