'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { projects, themeLabels } from '@/content/projects';
import type { Obstacle, RoomId } from '../layout';
import { getState, type Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { bronze, flat, glass, glow, gold, wood } from '../shared/materials';

/* ---------- Machine-building kit (also used by Engines.tsx) ---------- */
export type V3 = [number, number, number];
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cyl = (top: number, bottom: number, h: number, seg = 16) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const ball = (r: number, seg = 10) => new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7)));
export const ring = (r: number, tube: number, seg = 28, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 5, seg, arc);
const UP = new THREE.Vector3(0, 1, 0);
/** A round bar from a to b. */
export function bar(a: V3, b: V3, r: number, seg = 6) {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())).translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2);
}
/** Scale, rotate, move and (for `painted()` meshes) colour one part. */
export function put(g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], color?: string, s: V3 = [1, 1, 1]) {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
  return color ? tinted(g, color) : g;
}
export function tinted(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
/** Merge parts into one draw call and free the pieces. Colour either every part or none. */
export function join(parts: THREE.BufferGeometry[]) {
  for (const g of parts) if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  const out = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return out;
}
/** A spoked gear in the xy plane (its axle is z), radius about 1.1 r. */
export function gear(r: number, teeth = 14, thick = 0.08) {
  const parts = [put(ring(r * 0.9, r * 0.11, teeth * 2), [0, 0, 0], [0, 0, 0], undefined, [1, 1, thick / (r * 0.22)]), put(cyl(r * 0.2, r * 0.2, thick * 1.5, 10), [0, 0, 0], [Math.PI / 2, 0, 0])];
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; parts.push(put(box(r * 0.2, (r * 2.6) / teeth, thick), [Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03, 0], [0, 0, a])); }
  for (let i = 0; i < 3; i++) parts.push(put(box(r * 1.8, r * 0.1, thick * 0.7), [0, 0, 0], [0, 0, (i * Math.PI) / 3]));
  return join(parts);
}
export function useGeo(make: () => THREE.BufferGeometry) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, []);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}
let paint: THREE.MeshStandardMaterial | undefined, lamp: THREE.MeshBasicMaterial | undefined;
/** Vertex-coloured parts. */
export const painted = () => (paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }));
/** Self-lit, coloured per instance. */
export const lit = () => (lamp ??= new THREE.MeshBasicMaterial());
export const plain = () => flat('#ffffff', 0.5);

const ob = new THREE.Object3D(), col = new THREE.Color(), col2 = new THREE.Color();
export function place(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
  ob.position.set(x, y, z); ob.rotation.set(rx, ry, rz); ob.scale.setScalar(Math.max(s, 0.0001)); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix);
}
/** Colour an instance: mix a to b by k, then multiply by gain. */
export function dye(m: THREE.InstancedMesh, i: number, a: THREE.Color, b: THREE.Color = a, k = 0, gain = 1) { m.setColorAt(i, col.copy(a).lerp(col2.copy(b), k).multiplyScalar(gain)); }
export function flush(m: THREE.InstancedMesh) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
export const ss = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
export const mix = THREE.MathUtils.lerp;
export type Swarmed = RefObject<THREE.InstancedMesh | null>;
const noHit = () => {};
/** Many copies in one draw call. `reach` is the radius the copies stay within (for culling). */
export function Swarm({ at, geo, mat, count, reach, center = [0, 0, 0] }: { at: Swarmed; geo: THREE.BufferGeometry; mat: THREE.Material; count: number; reach: number; center?: V3 }) {
  const [x, y, z] = center;
  useLayoutEffect(() => { if (at.current) at.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), reach); }, [at, x, y, z, reach]);
  return <instancedMesh ref={at} args={[geo, mat, count]} raycast={noHit} />;
}
/** Runs fn(time) while the room can be seen; poses once at `still` seconds for visitors who prefer reduced motion. */
export function useMotion(room: RoomId, still: number, fn: (t: number) => void) {
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const posed = useRef(false);
  useFrame(({ clock }) => {
    const s = getState();
    if (posed.current && (reduced || (s.place !== room && !s.open.has(room)))) return;
    posed.current = true; fn(reduced ? still : clock.elapsedTime);
  });
}
const sentences = (s: string) => s.split(/(?<=[.?!]) +(?=[A-Z])/);
/** Reading panel for a project, in the site's own words. `more` replaces the end of the summary; `code` links the repo instead of the first link. */
export function projectPanel(slug: string, { more, code }: { more?: string; code?: boolean } = {}): Panel {
  const p = projects.find((q) => q.slug === slug);
  if (!p) throw new Error(`No project "${slug}" in content/projects.ts`);
  const tail = more ? sentences(more) : [];
  const body = [...sentences(`${p.novelty} ${p.summary}`).slice(0, 4 - tail.length), ...tail].join(' ');
  const link = code ? undefined : p.links?.[0];
  const href = link?.href ?? (p.repo ? `https://github.com/TinevimboMusingadi/${p.repo}` : undefined);
  return { title: p.title, kicker: [themeLabels[p.themes[0]], p.privateNote].filter(Boolean).join(' · '), body, href, hrefLabel: href && (link?.label ?? 'Code') };
}
export function Plaque({ panel, width = 1.1, ...rest }: { panel: Panel; width?: number; position: V3; rotation?: V3 }) {
  return <TextPanel width={width} height={width * 0.38} res={640} lines={[{ text: panel.title, size: 2.5, font: 'display' }, { text: panel.kicker ?? '', size: 1.4, italic: true, color: '#8a4a2a' }]} {...rest} />;
}

/* ---------- The study ---------- */
const ROOM_ID = 'research';
const RED = new THREE.Color('#c0482c'), GOLD = new THREE.Color('#ffc04a'), BLUE = new THREE.Color('#4f86a0');

// 1. A balance that weighs each question: spark (answer now) or hourglass (think first).
const PIVOT = 3.1, ARM = 1.85, DISH = 1.25;
const VERDICTS = [-1, 1, -1, -1, 1]; // -1 = fast pan, 1 = slow pan
function Balance() {
  const panel = useMemo(() => projectPanel('kwtfs'), []);
  const base = useGeo(() => join([put(cyl(0.95, 1.05, 0.22, 24), [0, 0.11, 0]), put(cyl(0.7, 0.78, 0.2, 24), [0, 0.32, 0]), put(cyl(0.3, 0.55, 0.3, 24), [0, 0.57, 0])]));
  const post = useGeo(() => join([
    put(cyl(0.06, 0.13, PIVOT - 0.7, 14), [0, (PIVOT + 0.7) / 2, 0]), put(ball(0.13, 14), [0, 1.0, 0]), put(ball(0.11, 14), [0, 2.2, 0]),
    put(cyl(0.02, 0.09, 0.4, 10), [0, PIVOT + 0.3, 0]), put(ball(0.07), [0, PIVOT + 0.52, 0]), put(ring(0.98, 0.025, 36), [0, 0.23, 0], [Math.PI / 2, 0, 0]),
    put(ring(0.55, 0.018, 20, 1.2), [0, PIVOT, 0.1], [0, 0, -Math.PI / 2 - 0.6]),
  ]));
  const beam = useGeo(() => join([
    put(cyl(0.025, 0.07, ARM, 8), [ARM / 2, 0, 0], [0, 0, -Math.PI / 2]), put(cyl(0.025, 0.07, ARM, 8), [-ARM / 2, 0, 0], [0, 0, Math.PI / 2]),
    put(ring(0.17, 0.035, 24)), put(cyl(0.09, 0.09, 0.16, 14), [0, 0, 0], [Math.PI / 2, 0, 0]), put(cyl(0.022, 0.003, 0.52, 6), [0, -0.28, 0.1]),
    put(ball(0.055), [ARM, 0, 0]), put(ball(0.055), [-ARM, 0, 0]),
  ]));
  const pan = useGeo(() => join([
    ...[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + Math.PI / 6; return bar([0, 0, 0], [Math.cos(a) * 0.5, -DISH + 0.05, Math.sin(a) * 0.5], 0.009, 4); }),
    put(cyl(0.52, 0.3, 0.1, 24), [0, -DISH, 0]), put(ring(0.52, 0.02, 28), [0, -DISH + 0.05, 0], [Math.PI / 2, 0, 0]),
  ]));
  const sparkGeo = useGeo(() => join([[0.06, 0.3, 0.06], [0.3, 0.06, 0.06], [0.06, 0.06, 0.3], [0.13, 0.13, 0.13]].map((s) => put(new THREE.OctahedronGeometry(1), [0, 0, 0], [0, 0, 0], undefined, s as V3))));
  const hourGeo = useGeo(() => join([
    put(cyl(0.2, 0.2, 0.04, 16), [0, 0.29, 0], [0, 0, 0], '#c9993f'), put(cyl(0.2, 0.2, 0.04, 16), [0, -0.29, 0], [0, 0, 0], '#c9993f'),
    ...[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.5; return tinted(bar([Math.cos(a) * 0.17, -0.28, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 0.28, Math.sin(a) * 0.17], 0.014), '#8a5a2a'); }),
    put(new THREE.ConeGeometry(0.11, 0.15, 14), [0, -0.19, 0], [0, 0, 0], '#e2b45c'), put(new THREE.ConeGeometry(0.08, 0.12, 14), [0, 0.09, 0], [Math.PI, 0, 0], '#e2b45c'),
  ]));
  const bulbs = useGeo(() => join([put(cyl(0.02, 0.15, 0.27, 16), [0, -0.135, 0]), put(cyl(0.15, 0.02, 0.27, 16), [0, 0.135, 0])]));
  const coin = useGeo(() => join([put(cyl(0.17, 0.17, 0.035, 24), [0, 0, 0], [Math.PI / 2, 0, 0]), ring(0.17, 0.02, 24)]));
  const beamRef = useRef<THREE.Mesh>(null), pans = useRef<THREE.InstancedMesh>(null), spark = useRef<THREE.Mesh>(null), hour = useRef<THREE.Group>(null), token = useRef<THREE.Group>(null);
  useMotion(ROOM_ID, 4.5, (t) => {
    const T = 8, n = Math.floor(t / T), p = t - n * T, side = VERDICTS[n % VERDICTS.length];
    const weight = ss(2.1, 3.1, p) * (1 - ss(6.2, 7.4, p));
    const a = -side * weight * (0.17 + Math.sin((p - 2.1) * 5) * 0.03 * Math.exp(-Math.max(0, p - 2.1)));
    const dx = Math.cos(a) * ARM, dy = Math.sin(a) * ARM;
    beamRef.current!.rotation.z = a;
    const m = pans.current!;
    place(m, 0, -dx, PIVOT - dy, 0); place(m, 1, dx, PIVOT + dy, 0); flush(m);
    const fast = side < 0 ? weight : 0, slow = side > 0 ? weight : 0;
    const s = spark.current!; s.position.set(-dx, PIVOT - dy - DISH + 0.4, -0.05); s.rotation.y = t * 2.2; s.scale.setScalar(0.75 + fast * 0.5 + Math.sin(t * 9) * (0.05 + fast * 0.1));
    const h = hour.current!; h.position.set(dx, PIVOT + dy - DISH + 0.4, -0.05); h.rotation.x = Math.PI * ss(3.2, 4.8, p) * (side > 0 ? 1 : 0); h.scale.setScalar(1 + slow * 0.12);
    const q = token.current!, fall = ss(0.9, 2.2, p);
    q.position.set(mix(0, side * dx, fall), mix(PIVOT + 1.1, PIVOT + side * dy - DISH + 0.24, fall * fall), 0.32);
    q.scale.setScalar(Math.max(0.001, ss(0, 0.6, p) * (1 - ss(5.8, 6.4, p)))); q.rotation.y = Math.sin(t * 1.7) * 0.35;
  });
  return (
    <Exhibit id="research/kwtfs" label="Read about thinking fast or slow" panel={panel} radius={3.4} position={[0, 0, 10.5]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={base} material={wood()} /><mesh geometry={post} material={gold()} />
      <mesh ref={beamRef} geometry={beam} material={gold()} position={[0, PIVOT, 0]} />
      <Swarm at={pans} geo={pan} mat={gold()} count={2} reach={3} center={[0, 2.4, 0]} />
      <mesh ref={spark} geometry={sparkGeo} material={glow('#ffb03a')} />
      <group ref={hour}><mesh geometry={hourGeo} material={painted()} /><mesh geometry={bulbs} material={glass()} /></group>
      <group ref={token}><mesh geometry={coin} material={gold()} /><TextPanel width={0.24} height={0.24} res={512} background={null} lines={[{ text: '?', size: 8, font: 'display' }]} position={[0, 0, 0.022]} /></group>
      <Plaque panel={panel} position={[0, 1.55, 0.18]} />
    </Exhibit>
  );
}

// 2. A wall of weights. The lens finds one that is out of line and it is drawn into place.
const COLS = 40, ROWS = 16, CELL = 0.175, MID = 2.65;
const EDITS = [[6, 11], [15, 4], [23, 12], [34, 9], [29, 3], [11, 7], [19, 9]];
const editAt = new Map(EDITS.map(([c, r], k) => [r * COLS + c, k]));
const cx = (c: number) => (c - (COLS - 1) / 2) * CELL, cy = (r: number) => MID + (r - (ROWS - 1) / 2) * CELL;
const WOODS = ['#8a6038', '#a3764a', '#74502e', '#b58a5a'].map((c) => new THREE.Color(c));
function Weights() {
  const panel = useMemo(() => projectPanel('weight-space-programming'), []);
  const W = COLS * CELL + 0.1, H = ROWS * CELL + 0.1;
  const frame = useGeo(() => join([
    put(box(W + 0.4, H + 0.4, 0.1), [0, MID, -0.06]), put(box(W + 0.4, 0.18, 0.42), [0, MID + H / 2 + 0.09, 0.15]), put(box(W + 0.4, 0.18, 0.42), [0, MID - H / 2 - 0.09, 0.15]),
    put(box(0.18, H, 0.42), [W / 2 + 0.09, MID, 0.15]), put(box(0.18, H, 0.42), [-W / 2 - 0.09, MID, 0.15]),
    ...[-3, -1, 1, 3].map((x) => put(box(0.22, MID - H / 2 - 0.1, 0.4), [x, (MID - H / 2 - 0.1) / 2, 0.1])),
  ]));
  const cube = useGeo(() => box(CELL * 0.88, CELL * 0.88, 0.3));
  const railGeo = useGeo(() => join([bar([0, MID - H / 2 - 0.1, 0], [0, MID + H / 2 + 0.1, 0], 0.025), put(box(0.16, 0.14, 0.5), [0, MID + H / 2 + 0.1, -0.2]), put(box(0.16, 0.14, 0.5), [0, MID - H / 2 - 0.1, -0.2])]));
  const lensGeo = useGeo(() => join([put(ring(0.36, 0.035, 32)), put(ring(0.42, 0.012, 32)), put(box(0.12, 0.2, 0.1), [0.44, 0, 0]), bar([0.44, 0, 0], [0.62, 0, 0], 0.03)]));
  const disc = useGeo(() => put(cyl(0.35, 0.35, 0.03, 28), [0, 0, 0], [Math.PI / 2, 0, 0]));
  const cubes = useRef<THREE.InstancedMesh>(null), rail = useRef<THREE.Mesh>(null), lens = useRef<THREE.Group>(null);
  useMotion(ROOM_ID, 8.6, (t) => {
    const n = EDITS.length, q = (t / 2.8) % (n + 1), k = Math.floor(q), f = q - k, m = cubes.current!;
    const from = EDITS[(k + n - 1) % n], to = EDITS[k % n], go = k === n ? 0 : ss(0, 0.5, f); // the last slot rests while the wall resets
    const lx = mix(cx(from[0]), cx(to[0]), go), ly = mix(cy(from[1]), cy(to[1]), go);
    rail.current!.position.x = lx + 0.62; lens.current!.position.set(lx, ly, 0.8);
    const first = !m.instanceColor;
    if (first) for (let i = 0; i < COLS * ROWS; i++) place(m, i, cx(i % COLS), cy(Math.floor(i / COLS)), 0);
    const arr = m.instanceMatrix.array;
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = i % COLS, r = (i - c) / COLS, e = editAt.get(i);
      const wave = Math.sin(c * 0.42 + t * 0.9) * Math.cos(r * 0.55 - t * 0.6) * 0.055;
      const near = 1 - ss(0.2, 0.42, Math.hypot(cx(c) - lx, cy(r) - ly));
      if (e === undefined) { arr[i * 16 + 14] = 0.12 + wave; dye(m, i, WOODS[(c * 7 + r * 13) % 4], GOLD, near * 0.35, 1 + near * 0.4); continue; }
      const done = k === n ? 1 - ss(0.2, 0.9, f) : e < k ? 1 : e === k ? ss(0.55, 0.9, f) : 0;
      arr[i * 16 + 14] = 0.12 + mix(0.3, wave, done); dye(m, i, RED, GOLD, done);
    }
    flush(m);
  });
  return (
    <Exhibit id="research/weights" label="Read about weight-space programming" panel={panel} radius={4.2} anchor={[0, 1.4, 0.9]} position={[0, 0, 17.6]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={frame} material={wood()} />
      <Swarm at={cubes} geo={cube} mat={plain()} count={COLS * ROWS} reach={4.1} center={[0, MID, 0.2]} />
      <mesh ref={rail} geometry={railGeo} material={gold()} position={[0, 0, 0.8]} />
      <group ref={lens}><mesh geometry={lensGeo} material={gold()} /><mesh geometry={disc} material={glass('#cfe6ea', 0.25)} /></group>
      <Plaque panel={panel} position={[0, 0.86, 0.5]} rotation={[-0.45, 0, 0]} />
    </Exhibit>
  );
}

// 3. Eight ships leave together; every lane is steered by its own angle in the same pass.
const LANES = 8, LANE = 0.66, RUN = 1.7;
const ANGLES = [-0.42, 0.18, 0.36, -0.12, 0.5, -0.3, 0.06, -0.52];
const SEA_POS: V3 = [0, 1.0, 0.65], SEA_ROT: V3 = [-0.9, 0, 0];
function Ships() {
  const panel = useMemo(() => projectPanel('steering-tpu'), []);
  const W = LANES * LANE;
  const table = useGeo(() => join([
    put(box(W + 0.24, 0.12, 1.75), [0, 0.86, -0.05]), ...[-1, 1].flatMap((s) => [put(box(0.14, 0.82, 0.14), [s * (W / 2 - 0.05), 0.41, 0.65]), put(box(0.14, 1.9, 0.14), [s * (W / 2 - 0.05), 0.95, -0.75])]),
    put(box(W, 0.1, 0.1), [0, 0.3, 0.65]), put(box(W, 0.1, 0.1), [0, 0.3, -0.75]), put(box(W + 0.2, 0.12, 0.14), [0, 1.95, -0.8]),
  ]));
  const sea = useGeo(() => join([
    put(box(W, RUN + 0.35, 0.05), [0, RUN / 2, -0.03], [0, 0, 0], '#35606e'),
    ...Array.from({ length: LANES + 1 }, (_, i) => put(box(0.03, RUN + 0.35, 0.07), [(i - LANES / 2) * LANE, RUN / 2, 0], [0, 0, 0], '#c9993f')),
    ...Array.from({ length: LANES }, (_, i) => put(cyl(0.12, 0.12, 0.02, 18), [(i - (LANES - 1) / 2) * LANE, 0, 0.01], [Math.PI / 2, 0, 0], '#f0e2c0')),
    ...Array.from({ length: 5 }, (_, i) => put(box(W, 0.008, 0.01), [0, 0.35 + i * 0.3, 0], [0, 0, 0], '#7fa6ac')),
  ]));
  const shipGeo = useGeo(() => join([
    put(ball(1, 10), [0, 0, 0.03], [0, 0, 0], '#7a4a26', [0.065, 0.17, 0.045]), put(cyl(0.008, 0.008, 0.26, 5), [0, 0, 0.16], [Math.PI / 2, 0, 0], '#3a2412'),
    put(new THREE.ConeGeometry(0.1, 0.2, 4), [0, 0.02, 0.18], [Math.PI / 2, Math.PI / 4, 0], '#f4ead2', [1, 1, 1]), put(box(0.004, 0.08, 0.04), [0, -0.03, 0.3], [0, 0, 0], '#b5432a'),
  ]));
  const needle = useGeo(() => join([put(new THREE.ConeGeometry(0.022, 0.13, 6), [0, 0.045, 0]), put(cyl(0.02, 0.02, 0.03, 8), [0, 0, 0], [Math.PI / 2, 0, 0])]));
  const ships = useRef<THREE.InstancedMesh>(null), needles = useRef<THREE.InstancedMesh>(null);
  useMotion(ROOM_ID, 3.6, (t) => {
    const T = 6.5, n = Math.floor(t / T), p = t - n * T, s = ss(0.8, 4.8, p), size = ss(0, 0.5, p) * (1 - ss(5.7, 6.3, p)), turn = ss(0.2, 0.9, p);
    for (let i = 0; i < LANES; i++) {
      const a = ANGLES[(i + n) % LANES], a0 = ANGLES[(i + n + LANES - 1) % LANES], x = (i - (LANES - 1) / 2) * LANE;
      place(needles.current!, i, x, 0, 0.035, 0, 0, -mix(a0, a, turn));
      // a gentle curve that ends on the lane's own heading
      place(ships.current!, i, x + Math.tan(a) * 0.36 * s * s, 0.24 + s * (RUN - 0.38), 0.02 + Math.sin(t * 3 + i) * 0.008, 0, Math.sin(t * 2 + i) * 0.06, -a * s, size);
    }
    flush(ships.current!); flush(needles.current!);
  });
  return (
    <Exhibit id="research/steering" label="Read about batched steering" panel={panel} radius={3.6} anchor={[0, 1.4, 0.8]} position={[6.1, 0, 7.5]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh geometry={table} material={wood()} />
      <group position={SEA_POS} rotation={SEA_ROT}>
        <mesh geometry={sea} material={painted()} />
        <Swarm at={ships} geo={shipGeo} mat={painted()} count={LANES} reach={3.2} center={[0, RUN / 2, 0]} />
        <Swarm at={needles} geo={needle} mat={flat('#b5432a')} count={LANES} reach={3} />
      </group>
      <Plaque panel={panel} position={[0, 0.62, 0.84]} rotation={[-0.3, 0, 0]} width={1.2} />
    </Exhibit>
  );
}

// 4. A world small enough to hold: tiles, a traveller, and the rules turning underneath.
const TILES: [number, number, number][] = [];
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) <= 4.5) TILES.push([i, j, Math.sin(i * 1.3 + 1) * Math.cos(j * 1.1) * 0.5 + 0.5]);
const WALK: [number, number][] = [];
for (let k = -2; k < 2; k++) WALK.push([k, -2]); for (let k = -2; k < 2; k++) WALK.push([2, k]); for (let k = 2; k > -2; k--) WALK.push([k, 2]); for (let k = 2; k > -2; k--) WALK.push([-2, k]);
const TILE = 0.14, GROUND = 1.88;
const LAND = ['#4f86a0', '#7f9450', '#a89a58', '#c08a4a'].map((c) => new THREE.Color(c));
const COGS: [number, number, number, number][] = [[-0.12, 0, 0.3, 1], [0.27, 0.1, 0.17, -1], [0.12, -0.3, 0.13, -1]]; // x, z, radius, direction
function Globe() {
  const panel = useMemo(() => projectPanel('lm-world-model'), []);
  const stand = useGeo(() => join([
    put(cyl(0.62, 0.75, 0.14, 20), [0, 0.07, 0]), put(cyl(0.2, 0.34, 0.24, 14), [0, 0.26, 0]), put(cyl(0.5, 0.24, 0.12, 20), [0, 0.44, 0]),
    ...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.785; return bar([Math.cos(a) * 0.44, 0.48, Math.sin(a) * 0.44], [Math.cos(a) * 0.68, 0.88, Math.sin(a) * 0.68], 0.03); }),
  ]));
  const brass = useGeo(() => join([
    put(ring(0.93, 0.028, 44), [0, 1.95, 0]), put(ring(0.93, 0.02, 44), [0, 1.95, 0], [Math.PI / 2, 0, 0]), put(ball(0.06), [0, 2.93, 0]),
    bar([0, 1.08, 0], [0, 1.8, 0], 0.02), put(cyl(0.68, 0.68, 0.02, 28), [0, 1.8, 0]),
  ]));
  const tile = useGeo(() => box(TILE * 0.92, 0.14, TILE * 0.92)), cog = useGeo(() => gear(1, 12, 0.25)), shell = useGeo(() => ball(0.86, 28)), dot = useGeo(() => ball(0.05, 10));
  const tiles = useRef<THREE.InstancedMesh>(null), cogs = useRef<THREE.InstancedMesh>(null), walker = useRef<THREE.Mesh>(null);
  useMotion(ROOM_ID, 2.3, (t) => {
    const q = (t * 0.9) % WALK.length, k = Math.floor(q), f = ss(0.15, 0.75, q - k), a = WALK[k], b = WALK[(k + 1) % WALK.length];
    const wx = mix(a[0], b[0], f), wz = mix(a[1], b[1], f), m = tiles.current!;
    TILES.forEach(([i, j, h], n) => {
      const near = 1 - ss(0, 1.5, Math.hypot(i - wx, j - wz));
      place(m, n, i * TILE, GROUND + h * 0.12 - near * h * 0.05, j * TILE); dye(m, n, LAND[Math.min(3, Math.floor(h * 4))], GOLD, near * 0.7);
    });
    flush(m);
    walker.current!.position.set(wx * TILE, GROUND + 0.2 + Math.sin(f * Math.PI) * 0.09, wz * TILE);
    COGS.forEach(([x, z, r, d], n) => place(cogs.current!, n, x, 1.52, z, Math.PI / 2, 0, (d * t * 0.15) / r, r)); flush(cogs.current!);
  });
  return (
    <Exhibit id="research/world-model" label="Read about world models" panel={panel} position={[-5.2, 0, 5.6]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={stand} material={wood()} />
      {/* tipped towards the visitor, like a real globe, so the top of the little world shows */}
      <group position={[0, 1.5, 0]} rotation={[0.3, 0, 0]}><group position={[0, -1.95, 0]}>
      <mesh geometry={brass} material={gold()} />
      <Swarm at={tiles} geo={tile} mat={plain()} count={TILES.length} reach={0.9} center={[0, 1.9, 0]} />
      <Swarm at={cogs} geo={cog} mat={bronze()} count={COGS.length} reach={0.7} center={[0, 1.5, 0]} />
      <mesh ref={walker} geometry={dot} material={glow('#ff8a3a')} />
      <mesh geometry={shell} material={glass('#bfe0e6', 0.16)} position={[0, 1.95, 0]} />
      </group></group>
      <Plaque panel={panel} width={0.9} position={[0, 0.36, 0.76]} rotation={[-0.5, 0, 0]} />
    </Exhibit>
  );
}

// 5. Three ways of thinking on one turntable; the beads keep the colour of the mode that made them.
const MODES = [RED, BLUE, GOLD], BEADS = 14, HOLD = 3.6, FLOW = 0.075;
function ModeSwitch() {
  const panel = useMemo(() => projectPanel('mode-switch'), []);
  const cabinet = useGeo(() => join([put(box(2.1, 0.1, 1.2), [0, 0.95, 0]), put(box(1.8, 0.8, 0.9), [0, 0.5, 0]), put(box(2.0, 0.12, 1.1), [0, 0.06, 0])]));
  const brass = useGeo(() => join([put(cyl(0.72, 0.76, 0.08, 32), [0, 1.04, -0.1]), bar([-1, 1.12, 0.52], [1, 1.12, 0.52], 0.012), put(ball(0.05), [-1, 1.12, 0.52]), put(ball(0.05), [1, 1.12, 0.52]), bar([-0.97, 1, 0.52], [-0.97, 1.12, 0.52], 0.02), bar([0.97, 1, 0.52], [0.97, 1.12, 0.52], 0.02)]));
  const wheel = useGeo(() => {
    const seat = (k: number): V3 => [Math.sin((k * Math.PI * 2) / 3) * 0.44, 0.42, Math.cos((k * Math.PI * 2) / 3) * 0.44];
    const [a, b, c] = [seat(0), seat(1), seat(2)];
    return join([
      put(cyl(0.66, 0.66, 0.05, 32), [0, 0.02, 0], [0, 0, 0], '#8a5a2a'), put(cyl(0.05, 0.07, 0.8, 10), [0, 0.4, 0], [0, 0, 0], '#c9993f'), put(ball(0.09), [0, 0.84, 0], [0, 0, 0], '#c9993f'),
      ...[a, b, c].map((p) => put(cyl(0.05, 0.1, 0.2, 10), [p[0], 0.12, p[2]], [0, 0, 0], '#c9993f')),
      put(new THREE.TorusKnotGeometry(0.12, 0.035, 56, 6), a, [0, 0, 0], '#c0482c'), put(box(0.27, 0.27, 0.27), b, [0, 0.4, 0], '#4f86a0'),
      ...[0, 1, 2].map((i) => put(box(0.1, 0.1 * (i + 1), 0.24), [c[0] + (i - 1) * 0.1, c[1] - 0.17 + 0.05 * (i + 1), c[2]], [0, 0, 0], '#e8b04a')),
    ]);
  });
  const beadGeo = useGeo(() => ball(0.05, 10));
  const turn = useRef<THREE.Mesh>(null), beads = useRef<THREE.InstancedMesh>(null);
  useMotion(ROOM_ID, 14, (t) => {
    const n = Math.floor(t / HOLD), f = t / HOLD - n;
    turn.current!.rotation.y = -((n - 1 + ss(0, 0.28, f)) * Math.PI * 2) / 3;
    for (let i = 0; i < BEADS; i++) {
      const u = (i / BEADS + t * FLOW) % 1, born = Math.floor((t - u / FLOW) / HOLD);
      place(beads.current!, i, mix(-0.93, 0.93, u), 1.12, 0.52, 0, 0, 0, ss(0, 0.04, u) * (1 - ss(0.96, 1, u))); dye(beads.current!, i, MODES[((born % 3) + 3) % 3]);
    }
    flush(beads.current!);
  });
  return (
    <Exhibit id="research/mode-switch" label="Read about mode-switching models" panel={panel} position={[-5.5, 0, 13.3]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={cabinet} material={wood()} /><mesh geometry={brass} material={gold()} />
      <mesh ref={turn} geometry={wheel} material={painted()} position={[0, 1.09, -0.1]} />
      <Swarm at={beads} geo={beadGeo} mat={plain()} count={BEADS} reach={1.1} center={[0, 1.12, 0.52]} />
      <Plaque panel={panel} position={[0, 0.55, 0.47]} />
    </Exhibit>
  );
}

// A reading desk with books, and a rug under the balance.
function Study() {
  const desk = useGeo(() => join([
    put(box(0.9, 0.08, 1.9), [5.9, 0.82, 14.2]), ...[-0.85, 0.85].flatMap((z) => [put(box(0.8, 0.78, 0.08), [5.9, 0.39, 14.2 + z])]), put(box(0.1, 0.3, 1.6), [6.2, 0.6, 14.2]),
    put(cyl(0.24, 0.2, 0.06, 14), [5.0, 0.5, 14.2]), ...[0, 1, 2].map((i) => bar([5 + Math.cos(i * 2.1) * 0.24, 0, 14.2 + Math.sin(i * 2.1) * 0.24], [5 + Math.cos(i * 2.1) * 0.12, 0.48, 14.2 + Math.sin(i * 2.1) * 0.12], 0.025)),
  ]));
  const soft = useGeo(() => join([
    put(cyl(2.9, 2.9, 0.012, 40), [0, 0.008, 10.5], [0, 0, 0], '#6a2c22'), put(cyl(2.6, 2.6, 0.012, 40), [0, 0.014, 10.5], [0, 0, 0], '#a8823a'), put(cyl(2.5, 2.5, 0.012, 40), [0, 0.02, 10.5], [0, 0, 0], '#4a2520'),
    ...['#7a2f24', '#2f4a4a', '#8a6a34'].map((c, i) => put(box(0.34 - i * 0.03, 0.07, 0.46), [6.0, 0.9 + i * 0.07, 13.6], [0, i * 0.25, 0], c)),
    ...['#4a5a2a', '#7a2f24', '#2f4a6d', '#a8823a', '#5a3a4a'].map((c, i) => put(box(0.3, 0.4 + (i % 3) * 0.05, 0.075), [6.15, 1.06 + (i % 3) * 0.025, 14.75 + i * 0.08], [0, 0, 0], c)),
    put(box(0.34, 0.02, 0.24), [5.75, 0.9, 14.07], [0.12, 0, 0], '#f3e9d2'), put(box(0.34, 0.02, 0.24), [5.75, 0.9, 14.31], [-0.12, 0, 0], '#f3e9d2'),
  ]));
  return <><mesh geometry={desk} material={wood()} /><mesh geometry={soft} material={painted()} /></>;
}

export const obstacles: Obstacle[] = [
  [0, 10.5, 1.15], [-1.85, 10.5, 0.7], [1.85, 10.5, 0.7],
  ...[-3.2, -1.6, 0, 1.6, 3.2].map((x): Obstacle => [x, 18.2, 1.5]),
  ...[5.2, 6.35, 7.5, 8.65, 9.8].map((z): Obstacle => [6.4, z, 1.15]),
  [-5.2, 5.6, 1.1], [-5.6, 13.3, 1.25], [5.8, 14.2, 1.15],
];

export default function Research() {
  return <><Study /><Balance /><Weights /><Ships /><Globe /><ModeSwitch /></>;
}
