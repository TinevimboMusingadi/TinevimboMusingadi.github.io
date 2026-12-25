'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { latentia } from '@/content/story';
import type { Obstacle } from '../layout';
import Exhibit from '../shared/Exhibit';
import { bronze, flat, glass, glow, gold, wood } from '../shared/materials';
import { ball, bar, box, cyl, dye, flush, gear, join, lit, mix, painted, place, plain, Plaque, projectPanel, put, ring, ss, Swarm, tinted, useGeo, useMotion, type V3 } from './Research';

const ROOM_ID = 'engines';
const AMBER = new THREE.Color('#ffb53a'), EMBER = new THREE.Color('#7a2c08'), CYAN = new THREE.Color('#7fe0ff');
const CREAM = '#f0e2c0', BRASS = '#c9993f', RED = '#a83a28', DARK = '#3a2414';

// 1. The pod: 64 chips, 4 x 4 x 4. Each row is a closed loop through four chips, which is what makes it a torus.
const N = 4, GAP = 0.52, HALF = ((N - 1) * GAP) / 2, BEND = 0.09;
const LOOP = 4 * HALF + 2 * Math.PI * BEND, PER_LOOP = 2;
const loops: THREE.Matrix4[] = [];
for (let axis = 0; axis < 3; axis++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const a = i * GAP - HALF, b = j * GAP - HALF, m = new THREE.Matrix4();
  if (axis === 1) m.makeRotationZ(Math.PI / 2); else if (axis === 2) m.makeRotationY(Math.PI / 2);
  if (axis === 0) m.setPosition(0, a, b); else if (axis === 1) m.setPosition(a, 0, b); else m.setPosition(a, b, 0);
  loops.push(m.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 4)));
}
const v = new THREE.Vector3();
/** Point at distance d along a loop: out through the chips, round the bend, back beside them, round again. */
function loopPoint(d: number) {
  const straight = 2 * HALF, bend = Math.PI * BEND;
  if (d < straight) return v.set(d - HALF, 0, 0);
  if (d < straight + bend) { const a = (d - straight) / BEND; return v.set(HALF + Math.sin(a) * BEND, BEND - Math.cos(a) * BEND, 0); }
  if (d < 2 * straight + bend) return v.set(HALF - (d - straight - bend), 2 * BEND, 0);
  const a = (d - 2 * straight - bend) / BEND; return v.set(-HALF - Math.sin(a) * BEND, BEND + Math.cos(a) * BEND, 0);
}
function Pod() {
  const panel = useMemo(() => projectPanel('grpo-tpu', { code: true }), []);
  const plinth = useGeo(() => join([
    put(cyl(1.4, 1.5, 0.2, 8), [0, 0.1, 0]), put(cyl(1.15, 1.3, 0.4, 8), [0, 0.4, 0]), put(cyl(1.25, 1.15, 0.12, 8), [0, 0.66, 0]), put(ring(0.95, 0.04, 40), [0, 1.12, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 + Math.PI / 4; return bar([Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7], [Math.cos(a) * 0.95, 1.12, Math.sin(a) * 0.95], 0.035); }),
    bar([0, 0.7, 0], [0, 1.55, 0], 0.05, 10), bar([0, 0.7, 1.05], [0, 1.0, 1.12], 0.04),
  ]));
  const links = useGeo(() => {
    const half = Math.PI / 2, one = join([
      bar([-HALF, 0, 0], [HALF, 0, 0], 0.008, 4), bar([-HALF, 2 * BEND, 0], [HALF, 2 * BEND, 0], 0.008, 4),
      put(new THREE.TorusGeometry(BEND, 0.008, 4, 6, Math.PI), [HALF, BEND, 0], [0, 0, -half]), put(new THREE.TorusGeometry(BEND, 0.008, 4, 6, Math.PI), [-HALF, BEND, 0], [0, 0, half]),
    ]);
    const all = join(loops.map((m) => one.clone().applyMatrix4(m))); one.dispose(); return all;
  });
  const chipGeo = useGeo(() => box(0.21, 0.07, 0.21)), coreGeo = useGeo(() => box(0.15, 0.15, 0.15)), pulseGeo = useGeo(() => new THREE.OctahedronGeometry(0.026));
  const spin = useRef<THREE.Group>(null), chips = useRef<THREE.InstancedMesh>(null), cores = useRef<THREE.InstancedMesh>(null), pulses = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  useMotion(ROOM_ID, 2.4, (t) => {
    spin.current!.rotation.y = 0.5 + t * 0.12;
    for (let i = 0; i < 64; i++) {
      const x = (i % 4) * GAP - HALF, y = (Math.floor(i / 4) % 4) * GAP - HALF, z = Math.floor(i / 16) * GAP - HALF;
      if (!laid.current) { place(chips.current!, i, x, y, z); place(cores.current!, i, x, y, z); }
      const w = Math.max(0, Math.sin(t * 1.8 - Math.hypot(x, y, z) * 3.2)); // work spreads out from the middle, then every chip syncs
      dye(cores.current!, i, EMBER, AMBER, 0.25 + 0.75 * w * w);
    }
    if (!laid.current) flush(chips.current!);
    flush(cores.current!);
    loops.forEach((m, l) => { for (let k = 0; k < PER_LOOP; k++) {
      const p = loopPoint(((k / PER_LOOP + l * 0.137 + t * 0.16) % 1) * LOOP).applyMatrix4(m), i = l * PER_LOOP + k;
      place(pulses.current!, i, p.x, p.y, p.z); if (!laid.current) dye(pulses.current!, i, l % 3 ? AMBER : CYAN);
    } });
    flush(pulses.current!); laid.current = true;
  });
  return (
    <Exhibit id="engines/pod" label="Read about training on 64 chips" panel={panel} radius={3.4} position={[0, 0, 10]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={plinth} material={bronze()} />
      <group position={[0, 2.45, 0]}><group ref={spin}>
        <mesh geometry={links} material={gold()} />
        <Swarm at={chips} geo={chipGeo} mat={flat('#2e2620', 0.5)} count={64} reach={1.6} />
        <Swarm at={cores} geo={coreGeo} mat={lit()} count={64} reach={1.6} />
        <Swarm at={pulses} geo={pulseGeo} mat={lit()} count={loops.length * PER_LOOP} reach={1.8} />
      </group></group>
      <Plaque panel={panel} position={[0, 0.98, 1.2]} rotation={[-0.55, 0, 0]} width={0.9} />
    </Exhibit>
  );
}

// 2. Speculative decoding: marbles try every branch, then the check runs down the tree. Accepted ones turn gold, the rest fade.
const nodeAt = (n: number): V3 => {
  const d = Math.floor(Math.log2(n)); let x = 0;
  for (let k = 0; k < d; k++) x += ((n >> k) & 1 ? 1 : -1) * 1.2 / 2 ** (d - 1 - k);
  return [x, 3.6 - d * 0.76, 0.2];
};
const NODES = Array.from({ length: 16 }, (_, n) => nodeAt(Math.max(1, n)));
const DRAFTS = [[5, 3], [2, 2], [7, 3], [1, 1], [4, 3]]; // leaf reached, how many steps of it the check accepts
const MARBLE = new THREE.Color('#d6dde0'), TRACK = new THREE.Color('#9a6c3c'), BOARD = new THREE.Color('#3c2616'), GOLD = new THREE.Color('#ffc23a');
function MarbleRun() {
  const panel = useMemo(() => projectPanel('ssd-tpu'), []);
  const board = useGeo(() => join([put(box(4.9, 3.3, 0.1), [0, 2.4, 0]), put(box(5.1, 0.16, 0.34), [0, 4.1, 0.08]), put(box(5.1, 0.16, 0.5), [0, 0.72, 0.15]), ...[-1, 1].flatMap((s) => [put(box(0.16, 3.4, 0.3), [s * 2.5, 2.4, 0.08]), put(box(0.3, 0.7, 0.5), [s * 2.1, 0.35, 0.12])])]));
  const brass = useGeo(() => join([
    ...NODES.slice(1).map(([x, y]) => put(ring(0.1, 0.018, 16), [x, y, 0.12])), ...NODES.slice(8).map(([x, y]) => put(cyl(0.13, 0.08, 0.16, 12), [x, y - 0.2, 0.2])),
    bar([0, 3.6, 0.2], [0, 4.0, 0.2], 0.05, 10), put(cyl(0.22, 0.05, 0.2, 14), [0, 4.0, 0.2]),
  ]));
  const track = useGeo(() => box(0.05, 1, 0.05)), marble = useGeo(() => ball(0.085, 12));
  const tracks = useRef<THREE.InstancedMesh>(null), marbles = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  const laying = useMemo(() => NODES.slice(2).map((b, i) => { // one track for every node but the root
    const a = NODES[(i + 2) >> 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.atan2(dy, dx) + Math.PI / 2)), new THREE.Vector3(1, len, 1));
  }), []);
  useMotion(ROOM_ID, 5.4, (t) => {
    const T = 7.5, c = Math.floor(t / T), p = t - c * T, [leaf, kept] = DRAFTS[c % DRAFTS.length], end = 1 - ss(6.6, 7.3, p);
    const m = marbles.current!, r = tracks.current!;
    if (!laid.current) { laying.forEach((q, i) => r.setMatrixAt(i, q)); laid.current = true; }
    place(m, 0, 0, NODES[1][1], 0.2, 0, 0, 0, ss(0, 0.3, p) * end); dye(m, 0, GOLD);
    for (let n = 2; n < 16; n++) {
      const d = Math.floor(Math.log2(n)) - 1, i = n - 1, a = NODES[n >> 1], b = NODES[n];
      const roll = THREE.MathUtils.clamp((p - 0.5 - d * 0.9) / 0.85, 0, 1), fall = roll * roll;
      const check = ss(3.5 + d * 0.5, 3.9 + d * 0.5, p), ok = (8 + leaf) >> (2 - d) === n && d < kept;
      const size = roll > 0 ? (ok ? 1 + check * 0.3 : 1 - check * 0.95) * end : 0;
      place(m, i, mix(a[0], b[0], fall), mix(a[1], b[1], fall), 0.2, 0, 0, 0, size); dye(m, i, MARBLE, ok ? GOLD : BOARD, check);
      dye(r, n - 2, TRACK, ok ? GOLD : BOARD, check * end);
    }
    flush(m); flush(r);
  });
  return (
    <Exhibit id="engines/speculative" label="Read about speculative decoding" panel={panel} radius={3.6} anchor={[0, 1.4, 0.6]} position={[6.8, 0, 8.6]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh geometry={board} material={wood()} /><mesh geometry={brass} material={gold()} />
      <Swarm at={tracks} geo={track} mat={lit()} count={14} reach={2.8} center={[0, 2.5, 0.1]} />
      <Swarm at={marbles} geo={marble} mat={plain()} count={15} reach={2.8} center={[0, 2.5, 0.2]} />
      <Plaque panel={panel} position={[-1.6, 3.55, 0.07]} width={1.3} />
    </Exhibit>
  );
}

// 3. Keeper: a clockwork scribe. Three gears behind it for Keeper, Clerk and Analyst; an abacus that does the sums.
const GEARS: [number, number, number, number][] = [[0, 2.75, 0.62, 1], [0.94, 2.35, 0.36, -1], [-0.92, 2.4, 0.34, -1]]; // x, y, radius, direction
const RODS = 4, BEADS = 5;
function Keeper() {
  const panel = useMemo(() => projectPanel('keeper', { more: latentia.paragraphs[2] }), []);
  const desk = useGeo(() => join([
    put(box(2.1, 0.08, 0.95), [0, 1.0, 0.35]), put(box(0.5, 0.92, 0.8), [-0.7, 0.5, 0.35]), put(box(0.5, 0.92, 0.8), [0.7, 0.5, 0.35]), put(box(1.0, 0.5, 0.05), [0, 0.72, 0.68]),
    put(box(0.7, 0.55, 0.5), [0, 0.28, -0.55]), put(box(0.12, 2.5, 0.12), [-0.45, 1.25, -1.35]), put(box(0.12, 2.5, 0.12), [0.45, 1.25, -1.35]), put(box(2.3, 0.14, 0.12), [0, 2.35, -1.38]),
  ]));
  const fixed = useGeo(() => join([
    put(cyl(0.17, 0.36, 0.85, 14), [0, 0.98, -0.5], [0, 0, 0], '#7a2f24'), put(ring(0.18, 0.03, 18), [0, 1.4, -0.5], [Math.PI / 2, 0, 0], BRASS), put(cyl(0.05, 0.05, 0.14, 8), [0, 1.46, -0.5], [0, 0, 0], BRASS),
    put(ball(0.09), [0.24, 1.3, -0.46], [0, 0, 0], BRASS), put(ball(0.09), [-0.24, 1.3, -0.46], [0, 0, 0], BRASS), // shoulders
    tinted(bar([-0.24, 1.3, -0.46], [-0.4, 1.12, -0.15], 0.045), BRASS), tinted(bar([-0.4, 1.12, -0.15], [-0.24, 1.09, 0.18], 0.035), BRASS), put(ball(0.05), [-0.4, 1.12, -0.15], [0, 0, 0], BRASS),
    put(box(0.86, 0.04, 0.56), [0, 1.06, 0.3], [0, 0, 0], '#4a2a1a'), put(box(0.4, 0.03, 0.52), [-0.2, 1.09, 0.3], [0, 0, 0.05], CREAM), put(box(0.4, 0.03, 0.52), [0.2, 1.09, 0.3], [0, 0, -0.05], CREAM),
    ...Array.from({ length: 6 }, (_, i) => put(box(0.28, 0.004, 0.008), [-0.2, 1.108, 0.12 + i * 0.07], [0, 0, 0.05], DARK)), ...Array.from({ length: 4 }, (_, i) => put(box(0.28, 0.004, 0.008), [0.2, 1.108, 0.26 + i * 0.07], [0, 0, -0.05], DARK)),
    put(cyl(0.05, 0.06, 0.09, 12), [0.55, 1.08, 0.15], [0, 0, 0], '#22303a'), ...[0, 1, 2, 3].map((i) => put(cyl(0.05, 0.05, 0.018, 14), [0.72 + (i % 2) * 0.01, 1.05 + i * 0.019, 0.5], [0, 0, 0], BRASS)),
    put(box(0.04, 0.48, 0.06), [-0.98, 1.28, 0.4], [0, 0, 0], BRASS), put(box(0.04, 0.48, 0.06), [-0.5, 1.28, 0.4], [0, 0, 0], BRASS), put(box(0.52, 0.04, 0.07), [-0.74, 1.52, 0.4], [0, 0, 0], BRASS),
    ...Array.from({ length: RODS }, (_, r) => tinted(bar([-0.97, 1.13 + r * 0.1, 0.4], [-0.51, 1.13 + r * 0.1, 0.4], 0.006, 4), BRASS)),
  ]));
  const headGeo = useGeo(() => join([
    put(ball(0.17, 16), [0, 0.12, 0], [0, 0, 0], '#d0a04a', [0.92, 1.1, 1]), put(cyl(0.2, 0.2, 0.05, 18), [0, 0.22, 0], [0, 0, 0], '#7a2f24'), put(cyl(0.12, 0.17, 0.14, 18), [0, 0.3, 0], [0, 0, 0], '#7a2f24'),
    ...[-1, 1].flatMap((s) => [put(ring(0.045, 0.01, 14), [s * 0.06, 0.13, 0.16], [0, 0, 0], DARK), put(ball(0.022, 8), [s * 0.06, 0.13, 0.155], [0, 0, 0], '#fff2c0')]), put(box(0.09, 0.012, 0.02), [0, 0.03, 0.15], [0, 0, 0], DARK),
  ]));
  const armGeo = useGeo(() => join([ // origin at the right shoulder
    tinted(bar([0, 0, 0], [0.16, -0.12, 0.34], 0.045), BRASS), put(ball(0.052), [0.16, -0.12, 0.34], [0, 0, 0], BRASS), tinted(bar([0.16, -0.12, 0.34], [-0.03, -0.12, 0.68], 0.034), BRASS), put(ball(0.045), [-0.03, -0.12, 0.68], [0, 0, 0], BRASS),
    put(cyl(0.03, 0.003, 0.46, 5), [0.02, 0.02, 0.7], [0, 0, -0.35], '#f6efe0', [1, 1, 0.35]),
  ]));
  const cog = useGeo(() => gear(1, 16, 0.16)), beadGeo = useGeo(() => ball(0.036, 8));
  const head = useRef<THREE.Mesh>(null), arm = useRef<THREE.Group>(null), cogs = useRef<THREE.InstancedMesh>(null), beads = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  const slid = useMemo(() => new Float32Array(RODS * BEADS), []);
  useMotion(ROOM_ID, 137, (t) => {
    const line = (t / 2.6) % 1, stroke = line < 0.82 ? line / 0.82 : 1 - (line - 0.82) / 0.18, lift = line < 0.82 ? 0 : Math.sin(((line - 0.82) / 0.18) * Math.PI);
    arm.current!.rotation.set(-lift * 0.12 + (lift ? 0 : Math.sin(t * 19) * 0.008), mix(-0.2, 0.16, stroke), 0);
    head.current!.rotation.set(0.34 - lift * 0.15, mix(-0.12, 0.2, stroke), 0);
    GEARS.forEach(([x, y, r, d], i) => place(cogs.current!, i, x, y, -1.24 - i * 0.01, 0, 0, (d * t * 0.16) / r, r)); flush(cogs.current!);
    const count = Math.floor(t * 1.5), b = beads.current!;
    for (let r = 0; r < RODS; r++) { const digit = Math.floor(count / 6 ** r) % 6; for (let k = 0; k < BEADS; k++) {
      const i = r * BEADS + k, goal = k < digit ? 1 : 0; slid[i] = laid.current ? slid[i] + (goal - slid[i]) * 0.2 : goal;
      place(b, i, -0.55 - k * 0.055 - (1 - slid[i]) * 0.14, 1.13 + r * 0.1, 0.4);
    } }
    flush(b); laid.current = true;
  });
  return (
    <Exhibit id="engines/keeper" label="Meet Keeper" panel={panel} radius={3.2} anchor={[0, 1.4, 0.6]} position={[-5.3, 0, 5.4]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={desk} material={wood()} /><mesh geometry={fixed} material={painted()} />
      <mesh ref={head} geometry={headGeo} material={painted()} position={[0, 1.54, -0.48]} />
      <group ref={arm} position={[0.24, 1.3, -0.46]}><mesh geometry={armGeo} material={painted()} /></group>
      <Swarm at={cogs} geo={cog} mat={gold()} count={GEARS.length} reach={1.6} center={[0, 2.5, -1.25]} />
      <Swarm at={beads} geo={beadGeo} mat={flat('#b5432a')} count={RODS * BEADS} reach={0.5} center={[-0.74, 1.28, 0.4]} />
      <Plaque panel={panel} position={[0, 0.7, 0.8]} rotation={[-0.2, 0, 0]} />
    </Exhibit>
  );
}

// 4. MusikaAI: a buyer's agent and a seller's agent talk a price to the middle.
const TOP = 1.0;
function Market() {
  const panel = useMemo(() => projectPanel('musika'), []);
  const stall = useGeo(() => join([
    put(box(2.6, 0.1, 0.9), [0, TOP - 0.05, 0]), put(box(2.4, 0.86, 0.6), [0, 0.45, -0.1]), ...[-1, 1].flatMap((s) => [put(box(0.09, 2.9, 0.09), [s * 1.27, 1.45, -0.42]), put(box(0.09, 2.55, 0.09), [s * 1.27, 1.28, 0.42])]),
    put(box(2.4, 0.05, 0.3), [0, 1.95, -0.45]), ...[-0.8, 0, 0.8].map((x) => put(box(0.7, 0.16, 0.36), [x, 0.42, 0.42], [0.4, 0, 0])),
  ]));
  const wares = useGeo(() => join([
    ...Array.from({ length: 9 }, (_, i) => put(box(2.9 / 9, 0.03, 1.35), [(i - 4) * (2.9 / 9), 2.75, 0.02], [0.32, 0, 0], i % 2 ? CREAM : RED)), ...Array.from({ length: 9 }, (_, i) => put(cyl(2.9 / 18, 2.9 / 18, 0.03, 12), [(i - 4) * (2.9 / 9), 2.53, 0.67], [Math.PI / 2, 0, 0], i % 2 ? CREAM : RED)),
    ...Array.from({ length: 24 }, (_, i) => put(ball(0.075, 8), [(Math.floor(i / 8) - 1) * 0.8 + ((i % 4) - 1.5) * 0.155, 0.58 - Math.floor((i % 8) / 4) * 0.055, 0.38 + Math.floor((i % 8) / 4) * 0.14], [0, 0, 0], ['#d8782a', '#8a9a3a', '#b5432a'][Math.floor(i / 8)])),
    ...Array.from({ length: 7 }, (_, i) => put(cyl(0.05, 0.08, 0.2 + (i % 3) * 0.04, 10), [(i - 3) * 0.33, 2.08 + (i % 3) * 0.02, -0.45], [0, 0, 0], ['#4f7484', '#c9993f', '#7a4a34'][i % 3])),
    tinted(bar([-0.45, TOP + 0.1, 0.12], [0.45, TOP + 0.1, 0.12], 0.012), BRASS), tinted(bar([-0.45, TOP, 0.12], [-0.45, TOP + 0.12, 0.12], 0.018), BRASS), tinted(bar([0.45, TOP, 0.12], [0.45, TOP + 0.12, 0.12], 0.018), BRASS),
  ]));
  const doll = (coat: string, hat: string, tall: boolean) => join([ // stands at the origin and faces +x
    put(cyl(0.16, 0.18, 0.05, 14), [0, 0.025, 0], [0, 0, 0], DARK), put(cyl(0.08, 0.16, 0.36, 12), [0, 0.23, 0], [0, 0, 0], coat), put(ball(0.1, 12), [0, 0.5, 0], [0, 0, 0], '#d0a04a'),
    tall ? put(cyl(0.05, 0.09, 0.15, 12), [0, 0.63, 0], [0, 0, 0], hat) : put(cyl(0.15, 0.17, 0.035, 14), [0, 0.58, 0], [0, 0, 0], hat), put(ball(0.018, 6), [0.09, 0.53, 0.04], [0, 0, 0], DARK), put(ball(0.018, 6), [0.09, 0.53, -0.04], [0, 0, 0], DARK),
    tinted(bar([0.02, 0.37, 0.09], [0.2, 0.33, 0.12], 0.024), BRASS), tinted(bar([0.2, 0.33, 0.12], [0.26, 0.45, 0.12], 0.02), BRASS), tinted(bar([0.02, 0.37, -0.09], [0.12, 0.24, -0.14], 0.024), BRASS), put(ball(0.03, 8), [0.26, 0.46, 0.12], [0, 0, 0], BRASS),
    put(ring(0.05, 0.012, 10), [-0.13, 0.26, 0], [0, 0, 0], BRASS), // winding key
  ]);
  const sellerGeo = useGeo(() => doll('#4f7484', '#c9993f', false)), buyerGeo = useGeo(() => doll('#7a2f24', '#2f4a2a', true));
  const coinGeo = useGeo(() => put(cyl(0.085, 0.085, 0.022, 20), [0, 0, 0], [Math.PI / 2, 0, 0])), waveGeo = useGeo(() => ring(0.1, 0.007, 18));
  const seller = useRef<THREE.Mesh>(null), buyer = useRef<THREE.Mesh>(null), coin = useRef<THREE.Mesh>(null), waves = useRef<THREE.InstancedMesh>(null);
  useMotion(ROOM_ID, 2.1, (t) => {
    const T = 10.5, TURN = 1.4, ROUNDS = 5, p = t % T, k = Math.min(ROUNDS, Math.floor(p / TURN)), f = p / TURN - k, deal = ss(ROUNDS * TURN, ROUNDS * TURN + 0.7, p);
    const offer = (n: number) => (n >= ROUNDS ? 0 : (n % 2 ? 1 : -1) * 0.38 * (1 - n / ROUNDS)), who = k % 2 ? 1 : -1, say = k < ROUNDS ? Math.sin(Math.min(1, f) * Math.PI) : 0;
    coin.current!.position.set(mix(k ? offer(k - 1) : 0, offer(k), ss(0.2, 0.75, f)), TOP + 0.21 + Math.sin(deal * Math.PI) * 0.35, 0.12); coin.current!.rotation.y = deal * Math.PI * 4;
    const nod = deal * (1 - ss(9.4, 10.2, p)) * 0.22;
    seller.current!.rotation.set(0, 0, -(who < 0 ? say * 0.2 : -say * 0.07) - nod + Math.sin(t * 7) * 0.012);
    buyer.current!.rotation.set(0, Math.PI, -(who > 0 ? say * 0.2 : -say * 0.07) - nod + Math.sin(t * 7 + 1) * 0.012);
    for (let i = 0; i < 3; i++) { const u = (f * 1.6 + i / 3) % 1; place(waves.current!, i, who * mix(0.5, 0.05, u), TOP + 0.52, 0, 0, Math.PI / 2, 0, say * (0.4 + u * 0.9)); }
    flush(waves.current!);
  });
  return (
    <Exhibit id="engines/musika" label="Listen in at the market stall" panel={panel} radius={3.2} anchor={[0, 1.4, 0.5]} position={[-5.4, 0, 12.8]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={stall} material={wood()} /><mesh geometry={wares} material={painted()} />
      <mesh ref={seller} geometry={sellerGeo} material={painted()} position={[-0.72, TOP, 0]} /><mesh ref={buyer} geometry={buyerGeo} material={painted()} position={[0.72, TOP, 0]} />
      <mesh ref={coin} geometry={coinGeo} material={glow('#ffc23a', 0.8)} />
      <Swarm at={waves} geo={waveGeo} mat={glow('#ffd98a')} count={3} reach={0.8} center={[0, TOP + 0.5, 0]} />
      <Plaque panel={panel} position={[0, 2.2, 0.47]} width={1.2} />
    </Exhibit>
  );
}

// 5. Router-AI: a switchyard. Every bead leaves by the pipe that suits it.
const ENDS = [3.55, 2.85, 2.15, 1.45], IN_Y = 2.5, X0 = -2.9, X1 = 2.7, SWITCH = 0.25, FLOW = 20;
const ROUTES = ['#ffb53a', '#7fe0ff', '#ff6a3a', '#b8e07a'].map((c) => new THREE.Color(c)), SHADE = new THREE.Color('#2a1c12');
const pipeY = (lane: number, u: number) => mix(IN_Y, ENDS[lane], ss(SWITCH, 0.72, u));
class Pipe extends THREE.Curve<THREE.Vector3> {
  constructor(private lane: number) { super(); }
  getPoint(s: number, out = new THREE.Vector3()) { const u = mix(SWITCH + 0.02, 1, s); return out.set(mix(X0, X1, u), pipeY(this.lane, u), 0.32); }
}
const laneOf = (n: number) => (((n * n * 3 + n * 5 + 2) % 7) + (n % 3)) % 4;
function Router() {
  const panel = useMemo(() => projectPanel('router-ai'), []);
  const SX = mix(X0, X1, SWITCH);
  const board = useGeo(() => join([put(box(6.6, 2.9, 0.1), [0, 2.5, 0]), put(box(6.8, 0.16, 0.3), [0, 4.0, 0.08]), put(box(6.8, 0.16, 0.5), [0, 1.0, 0.15]), ...[-1, 1].flatMap((s) => [put(box(0.16, 3.0, 0.3), [s * 3.35, 2.5, 0.08]), put(box(0.3, 0.95, 0.5), [s * 2.9, 0.475, 0.12])])]));
  const brass = useGeo(() => join([
    put(ring(0.34, 0.03, 32), [SX, IN_Y, 0.32]), put(cyl(0.3, 0.3, 0.06, 28), [SX, IN_Y, 0.12], [Math.PI / 2, 0, 0]), put(cyl(0.11, 0.26, 0.3, 16), [X0, IN_Y, 0.32], [0, 0, Math.PI / 2]),
    ...ENDS.flatMap((y) => [put(ring(0.17, 0.03, 20), [X1 + 0.2, y, 0.3]), put(cyl(0.12, 0.12, 0.05, 14), [X1 - 0.04, y, 0.32], [0, 0, Math.PI / 2])]),
    ...ENDS.flatMap((_, l) => [0.5, 0.78].map((u) => put(ring(0.095, 0.014, 14), [mix(X0, X1, u), pipeY(l, u), 0.32], [0, Math.PI / 2, 0]))), ...[0.08, 0.17].map((u) => put(ring(0.095, 0.014, 14), [mix(X0, X1, u), IN_Y, 0.32], [0, Math.PI / 2, 0])),
  ]));
  const tubes = useGeo(() => join([bar([X0, IN_Y, 0.32], [SX - 0.3, IN_Y, 0.32], 0.085, 8), ...ENDS.map((_, l) => new THREE.TubeGeometry(new Pipe(l), 22, 0.085, 8))]));
  const leverGeo = useGeo(() => join([put(box(0.42, 0.06, 0.04), [0.12, 0, 0]), put(new THREE.ConeGeometry(0.07, 0.14, 8), [0.38, 0, 0], [0, 0, -Math.PI / 2]), put(cyl(0.07, 0.07, 0.1, 14), [0, 0, 0], [Math.PI / 2, 0, 0])]));
  const beadGeo = useGeo(() => ball(0.055, 10)), lampGeo = useGeo(() => put(cyl(0.15, 0.15, 0.06, 20), [0, 0, 0], [Math.PI / 2, 0, 0]));
  const lever = useRef<THREE.Mesh>(null), beads = useRef<THREE.InstancedMesh>(null), lamps = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  const heat = useMemo(() => new Float32Array(4), []);
  useMotion(ROOM_ID, 3.3, (t) => {
    let next = 1, aim = 0; heat.fill(0.12);
    for (let i = 0; i < FLOW; i++) {
      const s = i / FLOW + t * 0.07, trip = Math.floor(s), u = s - trip, lane = laneOf(trip * FLOW - i + FLOW * 50);
      place(beads.current!, i, mix(X0, X1, u), pipeY(lane, u), 0.32, 0, 0, 0, ss(0, 0.03, u)); dye(beads.current!, i, ROUTES[lane]);
      const wait = SWITCH + 0.03 - u; if (wait > 0 && wait < next) { next = wait; aim = Math.atan2(ENDS[lane] - IN_Y, 1.9); }
      heat[lane] = Math.max(heat[lane], ss(0.9, 1, u));
    }
    const g = lever.current!.rotation; g.z = laid.current ? g.z + (aim - g.z) * 0.18 : aim;
    for (let l = 0; l < 4; l++) { if (!laid.current) place(lamps.current!, l, X1 + 0.2, ENDS[l], 0.28); dye(lamps.current!, l, SHADE, ROUTES[l], heat[l]); }
    flush(beads.current!); flush(lamps.current!); laid.current = true;
  });
  return (
    <Exhibit id="engines/router" label="Read about the Router-AI gateway" panel={panel} radius={4.2} anchor={[0, 1.4, 0.8]} position={[0, 0, 17.6]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={board} material={wood()} /><mesh geometry={brass} material={gold()} />
      <Swarm at={beads} geo={beadGeo} mat={lit()} count={FLOW} reach={3.2} center={[0, 2.5, 0.3]} />
      <Swarm at={lamps} geo={lampGeo} mat={lit()} count={4} reach={1.4} center={[X1 + 0.2, 2.5, 0.3]} />
      <mesh ref={lever} geometry={leverGeo} material={gold()} position={[SX, IN_Y, 0.42]} />
      <mesh geometry={tubes} material={glass('#cfe6ea', 0.22)} />
      <Plaque panel={panel} position={[-2.1, 1.5, 0.07]} width={1.3} />
    </Exhibit>
  );
}

// A small forge and an anvil, for the glow.
function Forge() {
  const body = useGeo(() => join([
    put(box(1.3, 0.8, 1.5), [6.1, 0.4, 14.2]), put(box(1.4, 0.1, 1.6), [6.1, 0.85, 14.2]), put(cyl(0.22, 0.75, 0.9, 4), [6.3, 2.45, 14.2], [0, Math.PI / 4, 0]), put(cyl(0.18, 0.18, 1.6, 10), [6.3, 3.6, 14.2]),
    ...[-0.62, 0.62].flatMap((z) => [put(box(0.08, 1.2, 0.08), [6.65, 1.45, 14.2 + z])]), put(box(0.34, 0.14, 0.5), [5.1, 0.72, 14.2]), put(cyl(0.1, 0.18, 0.65, 10), [5.1, 0.33, 14.2]), put(new THREE.ConeGeometry(0.07, 0.24, 8), [5.1, 0.74, 14.55], [Math.PI / 2, 0, 0]),
  ]));
  const coals = useGeo(() => join(Array.from({ length: 22 }, (_, i) => put(new THREE.IcosahedronGeometry(0.1 + (i % 3) * 0.025), [6.1 + Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.94 + (i < 8 ? 0.07 : 0), 14.2 + Math.cos(i * 2.4) * 0.11 * Math.sqrt(i)], [i, i * 2, 0]))));
  return <><mesh geometry={body} material={bronze()} /><mesh geometry={coals} material={glow('#ff6a1a', 1.8)} /></>;
}

export const obstacles: Obstacle[] = [
  [0, 10, 1.55],
  ...[6.4, 7.5, 8.6, 9.7, 10.8].map((z): Obstacle => [7.0, z, 0.95]),
  [-5.4, 5.4, 1.35], [-5.5, 12.8, 1.4],
  ...[-3, -1.5, 0, 1.5, 3].map((x): Obstacle => [x, 18.2, 1.35]),
  [5.9, 14.2, 1.25],
];

export default function Engines() {
  return <><Forge /><Pod /><MarbleRun /><Keeper /><Market /><Router /></>;
}
