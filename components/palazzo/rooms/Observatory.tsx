'use client';
// The Observatory: a brass armillary sphere with a lattice of space inside it that stretches at every tick of the pendulum below.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Obstacle } from '../layout';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { bronze, flat, glass, glow, gold, marble, wood } from '../shared/materials';

type V3 = [number, number, number];
const CZ = 9; // orrery, mid-room
const CY = 4.6; // height of the armillary sphere's centre; the room's lamp hangs inside it like a sun
const R = 2.15;
const TICK = 1.6; // seconds per tick
const TICKS = 7; // ticks before the lattice is wound back
const DIAL = 2.22; // clock face under the sphere
const SCOPE: V3 = [-3, 0, 15];
const LECTERN_X = 5.7;

export const obstacles: Obstacle[] = [
  [0, CZ, 2.4],
  [SCOPE[0], SCOPE[2], 0.75],
  ...[4, 8.5, 13].flatMap((z): Obstacle[] => [[LECTERN_X, z, 0.5], [-LECTERN_X, z, 0.5]]),
];

/* ---------- geometry helpers ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function put(g: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  return g;
}
/** Cylinder between two points; ra is the radius at a. */
function rod(a: V3, b: V3, ra: number, rb = ra, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}
/** Flat metal band standing in the XY plane, like the hoops of an armillary sphere. */
function hoop(r: number, wide: number, seg = 56) { return new THREE.TorusGeometry(r, 0.03, 4, seg).scale(1, 1, wide / 0.06); }
function merge(parts: THREE.BufferGeometry[]) {
  const flatParts = parts.map((p) => { const n = p.index ? p.toNonIndexed() : p; if (n !== p) p.dispose(); return n; });
  const out = mergeGeometries(flatParts)!;
  flatParts.forEach((p) => p.dispose());
  return out;
}
const lecterns = [4, 8.5, 13].flatMap((z) => [{ x: -LECTERN_X, z, ry: Math.PI / 2 }, { x: LECTERN_X, z, ry: -Math.PI / 2 }]);

function build() {
  // Vault and upper walls: painted lapis panels, set just behind the faces of the shell's cross ribs.
  const vault = (z0: number, z1: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 32, 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + 0.5) * Math.PI, z = z0 + (p.getY(i) + 0.5) * (z1 - z0);
      p.setXYZ(i, 6.9 * Math.cos(a), 5 + 2.9 * Math.sin(a), z);
      uv.setXY(i, z / 9, (a / Math.PI) * 1.2);
    }
    g.computeVertexNormals();
    return g;
  };
  const wall = (side: 1 | -1) => {
    const g = new THREE.PlaneGeometry(17, 1.1), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.9, uv.getY(i) * 0.14);
    return put(g, [side * 6.92, 4.4, 9.3], [0, (-side * Math.PI) / 2, 0]);
  };
  const lapis = merge([vault(0.8, 17.8), wall(1), wall(-1)]);

  const brass: THREE.BufferGeometry[] = [];
  // Gilt ribs and borders between the lapis panels
  for (const z of [0.8, 6, 12, 17.8]) {
    const pts = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return new THREE.Vector3(6.86 * Math.cos(a), 5 + 2.86 * Math.sin(a), z); });
    brass.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.06, 4));
  }
  for (const s of [-1, 1]) brass.push(put(new THREE.BoxGeometry(0.08, 0.09, 17), [s * 6.9, 3.82, 9.3]));

  // Orrery frame: horizon ring on four columns, fixed meridian, polar axis, and the clock below
  brass.push(put(hoop(R + 0.12, 0.3), [0, CY, CZ], [Math.PI / 2, 0, 0]));
  brass.push(put(hoop(R, 0.16), [0, CY, CZ]));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, x = Math.sin(a) * (R + 0.1), z = CZ + Math.cos(a) * (R + 0.1);
    brass.push(rod([x, 0.42, z], [x, CY - 0.1, z], 0.075, 0.05), put(new THREE.SphereGeometry(0.12, 10, 7), [x, 0.5, z]), put(new THREE.SphereGeometry(0.1, 10, 7), [x, 2.45, z]), put(new THREE.SphereGeometry(0.11, 10, 7), [x, CY + 0.12, z]));
    brass.push(rod([x, 2.45, z], [0, 2.45, CZ], 0.035, 0.035, 6));
  }
  brass.push(put(new THREE.TorusGeometry(0.34, 0.045, 6, 28), [0, DIAL, CZ - 0.22]));
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; brass.push(put(new THREE.BoxGeometry(0.018, i % 3 ? 0.05 : 0.09, 0.012), [Math.sin(a) * 0.255, DIAL + Math.cos(a) * 0.255, CZ - 0.265], [0, 0, -a])); }

  // Telescope, pointed at the oculus in the back wall
  const pivot = new THREE.Vector3(SCOPE[0], 2.05, SCOPE[2]), dir = new THREE.Vector3(0, 6.45, 18).sub(pivot).normalize();
  const at = (d: number): V3 => { const p = pivot.clone().addScaledVector(dir, d); return [p.x, p.y, p.z]; };
  const tube = (a: number, b: number, ra: number, rb = ra) => brass.push(rod(at(a), at(b), ra, rb, 16));
  tube(-0.75, 1.1, 0.15); tube(1.0, 2.15, 0.19); tube(2.1, 2.25, 0.23); tube(0.95, 1.05, 0.215); tube(-0.8, -0.7, 0.18); tube(-1.15, -0.75, 0.09); tube(-1.22, -1.13, 0.12); tube(-0.05, 0.05, 0.2);
  const off = (d: number): V3 => { const p = at(d); return [p[0], p[1] + 0.27, p[2]]; };
  brass.push(rod(off(-0.7), off(0.3), 0.035)); // finder
  brass.push(rod([SCOPE[0], 1.35, SCOPE[2]], [SCOPE[0], 2.05, SCOPE[2]], 0.07), put(new THREE.SphereGeometry(0.14, 12, 8), [SCOPE[0], 1.4, SCOPE[2]]));

  const timber: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3 + 0.4; timber.push(rod([SCOPE[0] + Math.sin(a) * 0.68, 0, SCOPE[2] + Math.cos(a) * 0.68], [SCOPE[0], 1.45, SCOPE[2]], 0.045, 0.06, 6)); }

  const stone: THREE.BufferGeometry[] = [
    put(new THREE.CylinderGeometry(2.42, 2.5, 0.16, 32), [0, 0.08, CZ]), put(new THREE.CylinderGeometry(2.28, 2.34, 0.26, 32), [0, 0.29, CZ]),
    put(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 28), [0, DIAL, CZ - 0.24], [Math.PI / 2, 0, 0]), // clock face
  ];

  // Six lecterns, each with a brass hoop that holds its emblem
  for (const l of lecterns) {
    const m = new THREE.Matrix4().makeRotationY(l.ry).setPosition(l.x, 0, l.z);
    const w = [put(new THREE.BoxGeometry(0.62, 0.1, 0.62), [0, 0.05, 0]), rod([0, 0.1, 0], [0, 1.0, 0], 0.17, 0.12, 8), put(new THREE.BoxGeometry(0.96, 0.05, 0.52), [0, 1.1, 0.1], [0.75, 0, 0])];
    const b = [put(new THREE.TorusGeometry(0.4, 0.025, 6, 32), [0, 1.98, -0.2]), rod([0, 0.95, -0.2], [0, 1.58, -0.2], 0.03), put(new THREE.SphereGeometry(0.055, 8, 6), [0, 2.44, -0.2]), put(new THREE.TorusGeometry(0.16, 0.03, 6, 16), [0, 0.92, 0], [Math.PI / 2, 0, 0])];
    timber.push(...w.map((g) => g.applyMatrix4(m))); brass.push(...b.map((g) => g.applyMatrix4(m)));
  }
  timber.push(rod([0, 0.4, CZ - 2.2], [0, 0.95, CZ - 2.2], 0.05), put(new THREE.BoxGeometry(1.5, 0.05, 0.6), [0, 0.98, CZ - 2.2], [-0.75, 0, 0]));

  // Moving hoops
  const outer = merge([hoop(R - 0.16, 0.13), put(hoop(R - 0.16, 0.13), [0, 0, 0], [0, Math.PI / 2, 0]), put(hoop(R - 0.16, 0.2), [0, 0, 0], [Math.PI / 2, 0, 0]),
    ...[-1, 1].map((s) => put(hoop((R - 0.16) * 0.917, 0.08), [0, s * (R - 0.16) * 0.399, 0], [Math.PI / 2, 0, 0])), rod([0, R, 0], [0, R - 0.24, 0], 0.05), rod([0, -R, 0], [0, -R + 0.24, 0], 0.05)]);
  const inner = merge([put(hoop(R - 0.34, 0.26), [0, 0, 0], [Math.PI / 2, 0, 0]), hoop(R - 0.34, 0.07), put(new THREE.SphereGeometry(0.13, 14, 10), [R - 0.34, 0, 0]), put(new THREE.SphereGeometry(0.08, 12, 8), [-(R - 0.34) * 0.6, 0, (R - 0.34) * 0.8])]);

  // Lattice of space: every integer point within two steps of the centre, joined to its neighbours
  const nodes: THREE.Vector3[] = [], struts: THREE.BufferGeometry[] = [];
  const inside = (x: number, y: number, z: number) => x * x + y * y + z * z <= 4.01;
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
    if (!inside(x, y, z)) continue;
    nodes.push(new THREE.Vector3(x, y, z));
    if (inside(x + 1, y, z)) struts.push(put(new THREE.BoxGeometry(1, 0.013, 0.013), [x + 0.5, y, z]));
    if (inside(x, y + 1, z)) struts.push(put(new THREE.BoxGeometry(0.013, 1, 0.013), [x, y + 0.5, z]));
    if (inside(x, y, z + 1)) struts.push(put(new THREE.BoxGeometry(0.013, 0.013, 1), [x, y, z + 0.5]));
  }
  // Origin at the pivot, so the mesh only has to rotate
  const pendulum = merge([rod([0, 0, 0], [0, -1.12, 0], 0.014, 0.014, 6), put(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24), [0, -1.18, 0], [Math.PI / 2, 0, 0]), put(new THREE.SphereGeometry(0.05, 8, 6), [0, 0, 0])]);
  const hand = put(new THREE.BoxGeometry(0.02, 0.24, 0.012), [0, 0.1, 0]);
  return { lapis, brass: merge(brass), timber: merge(timber), stone: merge(stone), outer, inner, lattice: merge(struts), nodes, pendulum, hand,
    dot: new THREE.SphereGeometry(1, 10, 8), cube: new THREE.BoxGeometry(1, 1, 1), star: new THREE.OctahedronGeometry(1, 0), jar: new THREE.CylinderGeometry(0.13, 0.13, 0.5, 18, 1, true) };
}

/** Night sky painted in gold on lapis. The Southern Cross is the one constellation drawn true; the rest are free. */
function paintSky() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
  const c = cv.getContext('2d')!; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#16244c'; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 40 + rnd() * 130, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rnd() > 0.5 ? 'rgba(52,84,150,.28)' : 'rgba(8,14,36,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 1100; i++) { c.fillStyle = `rgba(238,206,130,${0.15 + rnd() * 0.55})`; const r = 0.5 + rnd() * 1.3; c.beginPath(); c.arc(rnd() * 1024, rnd() * 1024, r, 0, 7); c.fill(); }
  const star = (x: number, y: number, r: number) => { c.fillStyle = '#f0cf86'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, q = k % 2 ? r * 0.3 : k % 4 ? r * 0.6 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
  const chain = (pts: [number, number][], links: [number, number][]) => { c.strokeStyle = 'rgba(224,184,104,.6)'; c.lineWidth = 1.6; for (const [a, b] of links) { c.beginPath(); c.moveTo(...pts[a]); c.lineTo(...pts[b]); c.stroke(); } pts.forEach(([x, y], i) => star(x, y, 8 + (i % 3) * 3)); };
  chain([[200, 250], [214, 420], [130, 330], [280, 312], [240, 366]], [[0, 1], [2, 3]]);
  for (let k = 0; k < 7; k++) { const ox = 90 + ((k * 330 + 420) % 860), oy = 120 + ((k * 270) % 780); const pts: [number, number][] = Array.from({ length: 5 }, (_, i) => [ox + i * 34 + rnd() * 20, oy + (rnd() - 0.5) * 120]); chain(pts, [[0, 1], [1, 2], [2, 3], [3, 4]]); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* ---------- motion ---------- */
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Whole ticks so far, with the step itself eased over the first part of each tick. */
const ticked = (t: number) => { const n = Math.floor(t / TICK); return n + ease((t / TICK - n) / 0.4); };
/** 0 → n over n ticks, then wound back to 0 during one more tick. */
const wound = (t: number, n: number) => { const k = ticked(t) % (n + 1); return k <= n ? k : n * (1 - (k - n)); };
const STILL = TICK * 4.9; // a good frozen moment
const noise = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

type Place = (i: number, t: number, o: THREE.Object3D) => void;
const dummy = new THREE.Object3D();
/** A few instances moved by one function: all six emblems are made of these. */
function Swarm({ n, geometry, material, place }: { n: number; geometry: THREE.BufferGeometry; material: THREE.Material; place: Place }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const still = useMemo(reduced, []);
  const draw = (t: number) => {
    const m = ref.current; if (!m) return;
    for (let i = 0; i < n; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); place(i, t, dummy); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
    m.instanceMatrix.needsUpdate = true;
  };
  useEffect(() => {
    if (ref.current) ref.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.6);
    draw(STILL);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(({ clock }) => { if (!still) draw(clock.elapsedTime); });
  return <instancedMesh ref={ref} args={[geometry, material, n]} />;
}

// 1: equal ticks multiply every gap by the same fraction
const p1: Place = (i, t, o) => { o.position.x = (i - 3) * 0.045 * Math.pow(1.17, wound(t, 6)); o.scale.setScalar(i === 3 ? 0.035 : 0.024); };
// 2: matter and empty space, and their sum under a power that varies
const p2: Place = (i, t, o) => {
  const a = 0.2, b = 0.26, p = 2 + Math.sin(t * 0.7), h = i === 0 ? a : i === 1 ? b : Math.pow(Math.pow(a, p) + Math.pow(b, p), 1 / p);
  o.position.set((i - 1) * 0.17, -0.24 + h / 2, 0); o.scale.set(0.09, h, 0.09);
};
// 3: each tick fills a fixed fraction of what is left
const p3: Place = (_, t, o) => { const y = 0.02 + 0.46 * (1 - Math.exp(-0.45 * wound(t, 7))); o.position.y = -0.24 + y / 2; o.scale.set(0.12, y, 0.12); };
// 4: noisy points redrawn around the same curve
const curve = (x: number) => 0.55 * x + 0.9 * x * x - 0.04;
const p4line: Place = (i, _, o) => { const x = -0.29 + (i + 0.5) * 0.058; o.position.set(x, curve(x), 0); o.rotation.z = Math.atan(0.55 + 1.8 * x); o.scale.set(0.068, 0.012, 0.012); };
const p4: Place = (i, t, o) => {
  const x = -0.28 + i * 0.043, k = Math.floor(t / TICK), e = ease((t / TICK - k) / 0.4), d = noise(i, k % 97) * (1 - e) + noise(i, (k + 1) % 97) * e;
  o.position.set(x, curve(x) + d * 0.09, 0.02); o.scale.setScalar(0.02);
};
// 5: the clock runs faster as the matter around it thins out. Phase is the integral of the changing speed.
const p5: Place = (i, t, o) => { const a = (i * Math.PI) / 6, r = 0.2 + 0.09 * Math.sin(t * 0.5); o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); o.scale.setScalar(0.026); };
const p5hand: Place = (_, t, o) => { const a = -(1.6 * t - 2.2 * Math.cos(t * 0.5)); o.position.set(Math.sin(-a) * 0.06, Math.cos(a) * 0.06, 0.03); o.rotation.z = a; o.scale.set(0.018, 0.15, 0.018); };
// 6: one bead with a faint pulse, lost in a crowd of ordinary matter
const crowd = (i: number, o: THREE.Object3D) => { const a = i * 2.39996, r = 0.066 * Math.sqrt(i + 0.4); o.position.set(Math.cos(a) * r, Math.sin(a) * r, noise(i, 3) * 0.05); };
const p6: Place = (i, t, o) => { crowd(i < 7 ? i : i + 1, o); o.position.y += Math.sin(t * 0.8 + i) * 0.008; o.scale.setScalar(0.036); };
const p6bead: Place = (_, t, o) => { crowd(7, o); o.scale.setScalar(0.034 + 0.012 * Math.max(0, Math.sin(t * 1.4))); };

interface Experiment { slug: string; numeral: string; title: string; kind: string; body: string }
const experiments: Experiment[] = [
  { slug: '01-empty-space', numeral: 'I', title: 'Equal ticks, equal stretches', kind: 'Theory', body: 'What follows if each tick of a clock stretches space by the same fraction? Under a few stated assumptions the growth has to be exponential. The argument fixes the shape but not the sign: growing, shrinking and standing still are all allowed, so a physical theory would still have to explain why space expands.' },
  { slug: '02-rate-composition', numeral: 'II', title: 'Combining expansion rates', kind: 'Observations', body: 'How should the expansion rates from matter and empty space combine? Standard cosmology adds their squares. I let the power vary and compared it with supernova and galaxy-survey distances. The free fit preferred a power a little below two, a small gain that the fourth experiment then puts under pressure.' },
  { slug: '03-proper-age', numeral: 'III', title: 'Expansion with age', kind: 'Observations', body: 'Could the effect grow gradually as the universe gets older? Here each tick fills a fixed fraction of the remaining gap to a maximum. The best fit is already almost fully saturated today, so the data do not ask for a slow build-up.' },
  { slug: '04-noise-and-stability', numeral: 'IV', title: 'Signal or chance?', kind: 'Simulations', body: 'How often can noise imitate the improvement found in experiment two? In 4,096 simulated datasets, about 4% did at least as well by chance, before counting the other models I tried. The simplest fluid version of the idea also turns out to be unstable, which is a substantial obstacle.' },
  { slug: '05-clock-multiplier', numeral: 'V', title: 'The clock multiplier', kind: 'Theory', body: 'Can a density-dependent clock replace dark energy on its own? This simple version cannot. It gets the order wrong, with acceleration first and slowing later, and it fits the observations far worse than the standard model.' },
  { slug: '06-density-response', numeral: 'VI', title: 'Hidden in matter', kind: 'Simulations', body: 'Could a weak clock response be mistaken for a change in the matter density? To first order, yes: the two look alike. The best fit put the extra response at zero, so there is no positive evidence for it here, though simulations show the test could miss a small real one.' },
];

function Emblem({ i, g }: { i: number; g: ReturnType<typeof build> }) {
  const blue = glow('#7fb2e6', 0.7), amber = glow('#f0b95a', 0.9);
  switch (i) {
    case 0: return <Swarm n={7} geometry={g.dot} material={amber} place={p1} />;
    case 1: return <Swarm n={3} geometry={g.cube} material={blue} place={p2} />;
    case 2: return <><mesh geometry={g.jar} material={glass()} /><Swarm n={1} geometry={g.cube} material={blue} place={p3} /></>;
    case 3: return <><Swarm n={10} geometry={g.cube} material={gold()} place={p4line} /><Swarm n={14} geometry={g.dot} material={blue} place={p4} /></>;
    case 4: return <><Swarm n={12} geometry={g.dot} material={blue} place={p5} /><Swarm n={1} geometry={g.cube} material={amber} place={p5hand} /></>;
    default: return <><Swarm n={22} geometry={g.dot} material={bronze()} place={p6} /><Swarm n={1} geometry={g.dot} material={amber} place={p6bead} /></>;
  }
}

const STARS = 130;
export default function Observatory() {
  const g = useMemo(build, []);
  const sky = useMemo(() => { const map = paintSky(); return new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4, roughness: 0.8, side: THREE.DoubleSide }); }, []);
  const starMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff' }), []);
  useEffect(() => () => {
    Object.values(g).forEach((v) => { if (v instanceof THREE.BufferGeometry) v.dispose(); });
    sky.map?.dispose(); sky.dispose(); starMat.dispose();
  }, [g, sky, starMat]);

  const still = useMemo(reduced, []);
  const outer = useRef<THREE.Mesh>(null), inner = useRef<THREE.Mesh>(null), lattice = useRef<THREE.Mesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null), pend = useRef<THREE.Mesh>(null), hand = useRef<THREE.Mesh>(null), stars = useRef<THREE.InstancedMesh>(null);
  const col = useMemo(() => new THREE.Color(), []);

  const pose = (t: number) => {
    // The lattice grows by the same fraction at each tick. The beads ride along but keep their own size.
    const s = 0.4 * Math.pow(1.105, wound(t, TICKS));
    lattice.current?.scale.setScalar(s);
    if (beads.current) {
      g.nodes.forEach((p, i) => { dummy.rotation.set(0, 0, 0); dummy.position.copy(p).multiplyScalar(s); dummy.scale.setScalar(i === (g.nodes.length - 1) / 2 ? 0.13 : 0.042); dummy.updateMatrix(); beads.current!.setMatrixAt(i, dummy.matrix); });
      beads.current.instanceMatrix.needsUpdate = true;
    }
    if (outer.current) outer.current.rotation.y = t * 0.06;
    if (inner.current) inner.current.rotation.y = -t * 0.11;
    if (pend.current) pend.current.rotation.z = 0.3 * Math.cos((Math.PI * t) / TICK); // a tick at each end of the swing
    if (hand.current) hand.current.rotation.z = -(ticked(t) % 12) * (Math.PI / 6);
    if (stars.current) {
      for (let i = 0; i < STARS; i++) { const k = 0.72 + 0.28 * Math.sin(t * (0.6 + (i % 7) * 0.22) + i * 1.7); stars.current.setColorAt(i, col.setRGB(k, k * 0.86, k * 0.58)); }
      if (stars.current.instanceColor) stars.current.instanceColor.needsUpdate = true;
    }
  };
  useEffect(() => {
    const m = stars.current;
    if (m) {
      let s = 23; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < STARS; i++) {
        const a = 0.08 + rnd() * (Math.PI - 0.16), z = 1.2 + rnd() * 16.2, x = 6.82 * Math.cos(a);
        dummy.position.set(x, 5 + 2.82 * Math.sin(a), z); dummy.rotation.set(0, 0, a); dummy.scale.setScalar(0.022 + rnd() * rnd() * 0.05); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
    }
    if (beads.current) beads.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    pose(STILL);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(({ clock }) => { if (!still) pose(clock.elapsedTime); });

  return (
    <group>
      <mesh geometry={g.lapis} material={sky} />
      <instancedMesh ref={stars} args={[g.star, starMat, STARS]} />
      <mesh geometry={g.brass} material={gold()} />
      <mesh geometry={g.timber} material={wood()} />
      <mesh geometry={g.stone} material={marble()} />

      <Exhibit id="observatory/orrery" label="Dimensional Dynamics · All 48 experiments" position={[0, 0, CZ]} anchor={[0, 1.4, -2.3]} radius={2.2} panel={{
        title: 'Does time stretch space?', kicker: 'Dimensional Dynamics · a physics side quest',
        body: 'What if the passage of time drives the expansion of empty space? The six interactive experiments here introduce a journal of 48 entries, from supernova distances to microwave lensing. It is an idea being tested, not a result: these are exploratory, AI-assisted notes awaiting independent review. Above you, the lattice stretches by the same fraction at every tick of the pendulum, which is where the first experiment begins.',
        href: '/dimentional-dynamics/', hrefLabel: 'Explore all 48 experiments',
      }}>
        <group position={[0, CY, 0]}>
          <group rotation={[0, 0, 0.41]}><mesh ref={outer} geometry={g.outer} material={bronze()} /></group>
          <group rotation={[0.41, 0, -0.35]}><mesh ref={inner} geometry={g.inner} material={gold()} /></group>
          <group rotation={[0.2, 0.5, 0]}>
            <mesh ref={lattice} geometry={g.lattice} material={glow('#6fa3dc', 0.8)} />
            <instancedMesh ref={beads} args={[g.dot, glow('#ffdf9a', 1.1), g.nodes.length]} />
          </group>
        </group>
        <mesh ref={pend} geometry={g.pendulum} material={gold()} position={[0, 2.4, 0]} />
        <group position={[0, DIAL, -0.28]} rotation={[0, Math.PI, 0]}><mesh ref={hand} geometry={g.hand} material={flat('#2a1a10')} /></group>
        <group position={[0, 1.004, -2.222]} rotation={[0, Math.PI, 0]}>
          <TextPanel width={1.4} height={0.5} rotation={[-Math.PI / 2 + 0.75, 0, 0]} lines={[{ text: 'Does time stretch space?', size: 2.9, font: 'display' }, { text: '48 journal entries · 6 interactive models', size: 1.6, italic: true }]} />
        </group>
      </Exhibit>

      <Exhibit id="observatory/telescope" label="Look at the data and methods" position={SCOPE} anchor={[0, 1.5, 0]} radius={2.2} panel={{
        title: 'Data and methods', kicker: 'Dimensional Dynamics',
        body: 'The experiments that meet observations use two public surveys: 1,590 supernova light-curve entries from Pantheon+ and 13 distance measurements from DESI DR2. They trace the history of expansion, but they cannot directly compare clocks in voids and in galaxies. A good fit alone cannot establish a physical cause.',
        href: '/dimentional-dynamics/method.html', hrefLabel: 'Read the methods',
      }}>
        <mesh visible={false} position={[0, 1.8, -0.2]}><boxGeometry args={[1.5, 3.2, 2]} /></mesh>
      </Exhibit>

      {experiments.map((e, i) => (
        <Exhibit key={e.slug} id={`observatory/${e.slug}`} label={`Experiment ${e.numeral}: ${e.title}`} position={[lecterns[i].x, 0, lecterns[i].z]} rotation={[0, lecterns[i].ry, 0]} anchor={[0, 1.4, 0.2]} radius={2.2}
          panel={{ title: e.title, kicker: `Experiment ${e.numeral} · ${e.kind}`, body: e.body, href: `/dimentional-dynamics/${e.slug}.html`, hrefLabel: 'Open the experiment' }}>
          <mesh visible={false} position={[0, 1.3, 0]}><boxGeometry args={[1, 2.5, 0.8]} /></mesh>
          <group position={[0, 1.98, -0.2]}><Emblem i={i} g={g} /></group>
          <TextPanel width={0.88} height={0.44} position={[0, 1.123, 0.121]} rotation={[-Math.PI / 2 + 0.75, 0, 0]} res={400} lines={[{ text: e.numeral, size: 2.4, font: 'display', color: '#8a5a1e' }, { text: e.title, size: 1.9, font: 'display' }]} />
        </Exhibit>
      ))}
    </group>
  );
}
