'use client';
// The Ejected Core: the reactor was thrown clear in the crash and lies half-buried in its own crater, still running.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { latentia } from '@/content/story';
import type { Obstacle } from '../world';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import { C, glass } from '../shared/materials';
import { ball, beam, box, Build, cyl, dye, facets, flush, Hit, ico, lit, mix, Near, paint, place, Plaque, plaqueStand, projectPanel, ring, rng, row, shaft, Solid, ss, Swarm, useBuild, useGeo, useMotion, type V3 } from './kit-a';

const ID = 'engines', AMBER = new THREE.Color('#ffb53a'), EMBER = new THREE.Color('#7a2c08'), CYAN = new THREE.Color(C.plasma), GOLD = new THREE.Color('#ffc23a'), WHITE = new THREE.Color('#ffffff'), GREEN = new THREE.Color(C.lichen), DARK = new THREE.Color('#151a2a'), HULL = new THREE.Color('#d8dde8');
const CORE: V3 = [0, 3.1, -3.2], TILT: V3 = [0.12, 0, 0.2];
// where each machine stands: x, z, yaw
const KEEPER: V3 = [-7.4, 3.6, 0.95], TREE: V3 = [7.5, 3.75, -0.95], MARKET: V3 = [-8.3, -4.2, 0.7], SPLIT: V3 = [8.2, -4.4, -0.7];
const spot = ([x, z, yaw]: V3) => ({ position: [x, 0, z] as V3, rotation: [0, yaw, 0] as V3 });

/* ---------- the core: 64 chips, each row of four closed into a loop ---------- */
const N = 4, GAP = 0.78, HALF = ((N - 1) * GAP) / 2, BEND = 0.12, LOOP = 4 * HALF + 2 * Math.PI * BEND, PER = 2;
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
  const line = 2 * HALF, bend = Math.PI * BEND;
  if (d < line) return v.set(d - HALF, 0, 0);
  if (d < line + bend) { const a = (d - line) / BEND; return v.set(HALF + Math.sin(a) * BEND, BEND - Math.cos(a) * BEND, 0); }
  if (d < 2 * line + bend) return v.set(HALF - (d - line - bend), 2 * BEND, 0);
  const a = (d - 2 * line - bend) / BEND; return v.set(-HALF - Math.sin(a) * BEND, BEND + Math.cos(a) * BEND, 0);
}
function Reactor() {
  const panel = useMemo(() => projectPanel('grpo-tpu', { code: true, more: 'The 4 x 4 x 4 lattice here is a sculpture of those 64 chips, not a wiring diagram.' }), []);
  const links = useBuild((b) => {
    for (const m of loops) {
      const add = (g: THREE.BufferGeometry) => b.add(g.applyMatrix4(m), C.ember, 0.25);
      for (const y of [0, 2 * BEND]) add(new THREE.CylinderGeometry(0.011, 0.011, 2 * HALF, 3, 1, true).rotateZ(Math.PI / 2).translate(0, y, 0));
      for (const s of [-1, 1]) add(new THREE.TorusGeometry(BEND, 0.011, 3, 5, Math.PI).rotateZ((-s * Math.PI) / 2).translate(s * HALF, BEND, 0));
    }
  });
  const chip = useBuild((b) => { b.add(box(0.34, 0.07, 0.34), '#3a4256', 0.12); b.add(box(0.2, 0.2, 0.2), '#ffffff', 1.5); });
  const pulse = useGeo(() => new THREE.OctahedronGeometry(0.045));
  const hoop = useBuild((b) => { b.add(ring(1, 0.028, 48, Math.PI * 2, 4), '#ffffff'); b.add(ring(0.965, 0.008, 48, Math.PI * 2, 3), C.ember, 2.2); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.add(box(0.09, 0.14, 0.12), '#8b93a3', 0, [Math.cos(a), Math.sin(a), 0], [0, 0, a]); } });
  const column = useGeo(() => new THREE.CylinderGeometry(3.2, 1.3, 30, 18, 1, true).translate(0, 15, 0));
  const spin = useRef<THREE.Group>(null), chips = useRef<THREE.InstancedMesh>(null), pulses = useRef<THREE.InstancedMesh>(null), hoops = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  useMotion(ID, 130, 2.4, (t) => {
    spin.current!.rotation.y = 0.5 + t * 0.1;
    const m = chips.current!, q = pulses.current!, h = hoops.current!;
    for (let i = 0; i < 64; i++) {
      const x = (i % 4) * GAP - HALF, y = (Math.floor(i / 4) % 4) * GAP - HALF, z = Math.floor(i / 16) * GAP - HALF;
      if (!laid.current) place(m, i, x, y, z);
      const w = Math.max(0, Math.sin(t * 1.7 - Math.hypot(x, y, z) * 2.2)); dye(m, i, EMBER, AMBER, 0.2 + 0.8 * w * w); // work spreads from the middle, then every chip syncs
    }
    flush(m);
    for (let l = 0; l < loops.length; l++) for (let k = 0; k < PER; k++) {
      const p = loopPoint(((k / PER + l * 0.137 + t * 0.15) % 1) * LOOP).applyMatrix4(loops[l]), i = l * PER + k;
      place(q, i, p.x, p.y, p.z); if (!laid.current) dye(q, i, l % 3 ? AMBER : CYAN, WHITE, 0.25);
    }
    flush(q);
    place(h, 0, 0, 0, 0, t * 0.31, 0.4, 0, 2.62); place(h, 1, 0, 0, 0, 0.8, t * 0.23, 0, 2.85); place(h, 2, 0, 0, 0, Math.PI / 2 + Math.sin(t * 0.2) * 0.3, t * -0.17, 0, 3.08);
    if (!laid.current) for (let i = 0; i < 3; i++) dye(h, i, HULL);
    flush(h); laid.current = true;
  });
  return (
    <Exhibit id="engines/core" label="Read about training on 64 chips" panel={panel} radius={3.8} anchor={[0, -1.7, 4.6]} position={CORE}>
      <Hit size={[5.4, 5, 5.4]} />
      <group rotation={TILT}>
        <group ref={spin}><Solid geo={links} mat={paint()} /><Swarm at={chips} geo={chip} mat={paint()} count={64} reach={2.4} /><Swarm at={pulses} geo={pulse} mat={lit()} count={loops.length * PER} reach={2.5} /></group>
        <Swarm at={hoops} geo={hoop} mat={paint()} count={3} reach={3.4} />
      </group>
      <Solid geo={column} mat={shaft('engines', C.ember, 0.34)} position={[0, -2.4, 0]} />
      <Near id={ID}><Plaque title={panel.title} sub="64 chips, still running" color={C.ember} position={[0, -1.75, 4.05]} w={1.7} tilt={-0.35} /></Near>
    </Exhibit>
  );
}

/* ---------- speculative decoding: plasma guesses every branch, the check keeps a few ---------- */
const nodeAt = (n: number): V3 => { const d = Math.floor(Math.log2(n)); let x = 0; for (let k = 0; k < d; k++) x += ((n >> k) & 1 ? 1 : -1) * (0.98 / 2 ** (d - 1 - k)); return [x, 1.55 + d * 0.66, d % 2 ? 0.12 : 0]; };
const NODES = Array.from({ length: 16 }, (_, n) => nodeAt(Math.max(1, n)));
const DRAFTS = [[5, 3], [2, 2], [7, 3], [1, 1], [4, 3]]; // leaf aimed for, how many of its steps the check accepts
const CUTS = 3, TUBES = 14 * CUTS; // each branch is three short tubes, so it can bend and flicker
const UPV = new THREE.Vector3(0, 1, 0), pa = new THREE.Vector3(), pb = new THREE.Vector3(), quat = new THREE.Quaternion(), mat = new THREE.Matrix4(), size3 = new THREE.Vector3();
const onBranch = (n: number, u: number, t: number, out: THREE.Vector3) => { const a = NODES[n >> 1], b = NODES[n], k = Math.sin(u * Math.PI); return out.set(mix(a[0], b[0], u * u * (3 - 2 * u)) + k * 0.05 * Math.sin(t * 7 + n * 2), mix(a[1], b[1], u), mix(a[2], b[2], u) + k * 0.06 * Math.sin(t * 5 + n)); };
function Speculation() {
  const panel = useMemo(() => projectPanel('ssd-tpu'), []);
  const tube = useGeo(() => new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true)), bead = useGeo(() => ico(0.1, 1));
  const tubes = useRef<THREE.InstancedMesh>(null), beads = useRef<THREE.InstancedMesh>(null);
  useMotion(ID, 45, 5.4, (t) => {
    const T = 7.5, c = Math.floor(t / T), p = t - c * T, [leaf, kept] = DRAFTS[c % DRAFTS.length], end = 1 - ss(6.6, 7.3, p), m = tubes.current!, q = beads.current!;
    place(q, 0, 0, NODES[1][1], 0, 0, 0, 0, 1.3); dye(q, 0, GOLD);
    for (let n = 2; n < 16; n++) {
      const d = Math.floor(Math.log2(n)) - 1, grow = ss(0.4 + d * 0.8, 1.2 + d * 0.8, p), check = ss(3.3 + d * 0.5, 3.7 + d * 0.5, p), ok = (8 + leaf) >> (2 - d) === n && d < kept;
      const power = grow * end * (ok ? 1 + check * 0.3 : 1 - check * 0.88);
      for (let k = 0; k < CUTS; k++) {
        onBranch(n, k / CUTS, t, pa); onBranch(n, (k + 1) / CUTS, t, pb).sub(pa); const len = pb.length(), i = (n - 2) * CUTS + k;
        quat.setFromUnitVectors(UPV, pb.normalize()); pa.addScaledVector(pb, len / 2); m.setMatrixAt(i, mat.compose(pa, quat, size3.set(1, len * 1.03, 1))); dye(m, i, CYAN, GOLD, ok ? check : 0, 0.06 + power * ss(k / CUTS - 0.1, (k + 1) / CUTS, grow));
      }
      const b = NODES[n]; place(q, n - 1, b[0], b[1], b[2], 0, t, 0, 0.35 + power * 0.75); dye(q, n - 1, CYAN, GOLD, ok ? check : 0, 0.15 + power * 0.85);
    }
    flush(m); flush(q);
  });
  return (
    <Exhibit id="engines/speculative" label="Read about speculative decoding" panel={panel} radius={3.6} anchor={[0, 1.4, 0.8]} {...spot(TREE)}>
      <Hit size={[3.8, 3.4, 0.8]} position={[0, 1.9, 0]} />
      <Near id={ID}>
        <Swarm at={tubes} geo={tube} mat={beam()} count={TUBES} reach={2.4} center={[0, 2.5, 0]} /><Swarm at={beads} geo={bead} mat={lit()} count={15} reach={2.4} center={[0, 2.5, 0]} />
        <Plaque title={panel.title} sub="gold = accepted" color={C.gold} position={[0, 1.02, 0.75]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- Keeper: a ledger that shows its sums ---------- */
const LINES = 4, CELLS = 9;
function Keeper() {
  const panel = useMemo(() => projectPanel('keeper', { more: latentia.paragraphs[2] }), []);
  const cell = useGeo(() => box(0.17, 0.09, 0.03)), cells = useRef<THREE.InstancedMesh>(null);
  useMotion(ID, 40, 9, (t) => {
    const p = (t % 12) / 9, m = cells.current!; // figures are worked out one by one; a line turns green once it has been verified
    for (let l = 0; l < LINES; l++) for (let c = 0; c < CELLS; c++) {
      const i = l * CELLS + c, at = (l + (c / CELLS) * 0.8) / LINES, on = ss(at, at + 0.03, p) * (1 - ss(1.25, 1.32, p)), ok = ss((l + 0.88) / LINES, (l + 0.98) / LINES, p);
      place(m, i, (c - (CELLS - 1) / 2) * 0.215, 0.15 - l * 0.13, 0.03); dye(m, i, DARK, c === CELLS - 1 ? GREEN : AMBER, on * (c === CELLS - 1 ? ok : 1 - ok * 0.45));
    }
    flush(m);
  });
  return (
    <Exhibit id="engines/keeper" label="Meet Keeper" panel={panel} radius={3.3} anchor={[0, 1.4, 0.9]} {...spot(KEEPER)}>
      <Hit size={[2.7, 3, 1.2]} position={[0, 1.6, 0]} />
      <Near id={ID}>
        <group position={[0, 1.2, 0.52]} rotation={[-0.6, 0, 0]}><Swarm at={cells} geo={cell} mat={lit()} count={LINES * CELLS} reach={1.2} /></group>
        <Label width={2.4} height={1.3} res={400} position={[0, 2.35, 0.09]} align="left" background="#0b1620" lines={[
          { text: 'Keeper', size: 1.7, font: 'display', color: C.gold }, { text: 'Numbers are computed, not generated.', size: 0.92, gap: 0.5 },
          { text: 'We didn’t raise the funding to scale it.', size: 0.8, font: 'mono', color: '#ffb48a' }, { text: 'It is still live, still answering.', size: 0.8, font: 'mono', color: C.lichen },
        ]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- MusikaAI: two trading drones talk a price to the middle ---------- */
const DECK = 2.15;
function Market() {
  const panel = useMemo(() => projectPanel('musika'), []);
  const drone = useBuild((b) => { // faces +x
    b.add(ball(0.24, 14), '#ffffff', 0.08, [0, 0, 0], [0, 0, 0], [1.15, 0.85, 1]); b.add(ring(0.25, 0.03, 18), '#5a6272', 0, [0, 0, 0], [Math.PI / 2, 0, 0], [1.15, 1, 1]);
    b.add(ball(0.1, 10), '#101522', 0, [0.21, 0.03, 0]); b.add(ball(0.055, 8), '#ffffff', 2.4, [0.29, 0.03, 0]);
    for (const s of [-1, 1]) { b.rod([0, 0.05, s * 0.2], [0, 0.14, s * 0.46], 0.025, '#5a6272'); b.add(ring(0.17, 0.028, 18), '#ffffff', 0, [0, 0.16, s * 0.52], [Math.PI / 2, 0, 0]); b.add(cyl(0.05, 0.02, 0.12, 6), '#ffffff', 1.8, [0, 0.1, s * 0.52]); b.rod([0.08, -0.18, s * 0.1], [0.32, -0.3, s * 0.06], 0.018, '#8b93a3'); }
    b.rod([-0.12, 0.18, 0], [-0.22, 0.46, 0], 0.012, '#8b93a3'); b.add(ball(0.03, 6), '#ffffff', 2, [-0.22, 0.47, 0]);
  });
  const coin = useBuild((b) => { b.add(cyl(0.13, 0.13, 0.03, 20), C.gold, 0.8, [0, 0, 0], [Math.PI / 2, 0, 0]); b.add(ring(0.15, 0.02, 22), C.gold, 1.6); }), wave = useGeo(() => ring(0.12, 0.008, 20, Math.PI * 2, 4).rotateY(Math.PI / 2));
  const drones = useRef<THREE.InstancedMesh>(null), coinRef = useRef<THREE.Mesh>(null), waves = useRef<THREE.InstancedMesh>(null);
  const teal = useMemo(() => new THREE.Color('#5fd8d0'), []), coral = useMemo(() => new THREE.Color('#ff9a62'), []);
  useMotion(ID, 45, 2.1, (t) => {
    const TURN = 1.4, ROUNDS = 5, p = t % 10.5, k = Math.min(ROUNDS, Math.floor(p / TURN)), f = p / TURN - k, deal = ss(ROUNDS * TURN, ROUNDS * TURN + 0.8, p);
    const offer = (n: number) => (n >= ROUNDS ? 0 : (n % 2 ? 1 : -1) * 0.42 * (1 - n / ROUNDS)), who = k % 2 ? 1 : -1, say = k < ROUNDS ? Math.sin(Math.min(1, f) * Math.PI) : 0; // each offer is nearer the middle than the last
    coinRef.current!.position.set(mix(k ? offer(k - 1) : 0, offer(k), ss(0.2, 0.75, f)), DECK + Math.sin(deal * Math.PI) * 0.4, 0); coinRef.current!.rotation.y = deal * Math.PI * 4;
    const d = drones.current!, nod = deal * (1 - ss(9.4, 10.2, p)) * 0.25;
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, talk = who === s ? say : -say * 0.3; place(d, i, s * (1.12 - talk * 0.14), DECK + 0.12 + Math.sin(t * 1.6 + i * 2) * 0.07, 0, 0, i ? Math.PI : 0, -talk * 0.22 - nod, 1.15); dye(d, i, i ? coral : teal); }
    flush(d);
    const w = waves.current!; for (let i = 0; i < 3; i++) { const u = (f * 1.6 + i / 3) % 1; place(w, i, who * mix(0.72, 0.08, u), DECK + 0.14, 0, 0, 0, 0, 0.5 + u * 1.3); dye(w, i, who > 0 ? coral : teal, teal, 0, say * (1 - u)); }
    flush(w);
  });
  return (
    <Exhibit id="engines/musika" label="Listen to the drones haggle" panel={panel} radius={3.2} anchor={[0, 1.4, 0.8]} {...spot(MARKET)}>
      <Hit size={[3, 2.6, 1.2]} position={[0, 1.5, 0]} />
      <Near id={ID}>
        <Swarm at={drones} geo={drone} mat={paint()} count={2} reach={2} center={[0, DECK, 0]} /><Solid at={coinRef} geo={coin} mat={paint()} /><Swarm at={waves} geo={wave} mat={beam()} count={3} reach={1.2} center={[0, DECK, 0]} />
        <Plaque title={panel.title} sub="Econet final, 3rd place" color={C.gold} position={[0, 1.06, 0.8]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- Router-AI: a beam splitter that sends each packet where it fits ---------- */
const ENDS = [3.3, 2.75, 2.2, 1.65], IN: V3 = [-2, 2.45, 0], PRISM = -0.7, OUT = 1.8, FLOW = 18;
const ROUTES = [C.ember, C.plasma, C.violet, C.lichen], ROUTE = ROUTES.map((c) => new THREE.Color(c));
const laneOf = (n: number) => (((n * n * 3 + n * 5 + 2) % 7) + (n % 3)) % 4;
function Router() {
  const panel = useMemo(() => projectPanel('router-ai'), []);
  const packet = useGeo(() => new THREE.OctahedronGeometry(0.075)), prism = useGeo(() => new THREE.CylinderGeometry(0.48, 0.48, 0.5, 3).rotateX(Math.PI / 2));
  const packets = useRef<THREE.InstancedMesh>(null), heat = useMemo(() => new Float32Array(4), []);
  useMotion(ID, 40, 3.3, (t) => {
    const m = packets.current!, turn = (PRISM - IN[0]) / (OUT - IN[0]); heat.fill(0.12);
    for (let i = 0; i < FLOW; i++) {
      const s = i / FLOW + t * 0.11, trip = Math.floor(s), u = s - trip, lane = laneOf(trip * FLOW - i + FLOW * 50), past = u > turn;
      place(m, i, mix(IN[0], OUT, u), past ? mix(IN[1], ENDS[lane], (u - turn) / (1 - turn)) : IN[1], 0, t * 2, t * 3, 0, ss(0, 0.04, u)); dye(m, i, WHITE, ROUTE[lane], ss(turn - 0.03, turn + 0.03, u));
      heat[lane] = Math.max(heat[lane], ss(0.88, 1, u));
    }
    for (let l = 0; l < 4; l++) { place(m, FLOW + l, OUT + 0.16, ENDS[l], 0, 0, 0, 0, 2.1); dye(m, FLOW + l, DARK, ROUTE[l], heat[l]); }
    flush(m);
  });
  return (
    <Exhibit id="engines/router" label="Read about the Router-AI gateway" panel={panel} radius={3.6} anchor={[0, 1.4, 0.8]} {...spot(SPLIT)}>
      <Hit size={[4.2, 3.4, 0.8]} position={[0, 1.9, 0]} />
      <Near id={ID}>
        <Swarm at={packets} geo={packet} mat={lit()} count={FLOW + 4} reach={2.6} center={[0, 2.4, 0]} /><Solid geo={prism} mat={glass('#e4f4ff', 0.3)} position={[PRISM, IN[1], 0]} />
        <Plaque title={panel.title} sub="right model, right request" color={C.lichen} position={[0, 1.02, 0.75]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- crater, casing and stands ---------- */
const RIM = 3.95, SPINE: V3 = [3.4, 0, -10.2];
function draw(b: Build) {
  const r = rng(303), at = ([x, z, yaw]: V3, fn: () => void) => b.at([x, 0, z], [0, yaw, 0], fn);
  b.at([CORE[0], 0, CORE[2]], [0, 0, 0], () => {
    // thrown-up soil, lowest at the front where people stand
    const soil = facets(new THREE.LatheGeometry([[2.5, 0.03], [3.1, 0.12], [3.65, 0.62], [4, 0.5], [4.7, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 36), 0.05); b.add(soil, C.dust, 0);
    b.add(new THREE.CircleGeometry(2.7, 24).rotateX(-Math.PI / 2), '#ff5a1e', 0.75, [0, 0.05, 0]); // glassed, still-hot ground
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, front = Math.max(0, Math.cos(a)) ** 3, s = (0.34 + r() * 0.36) * (1 - front * 0.45); b.add(facets(ico(s, 1), 0.14), i % 3 ? C.rock : '#6e4848', 0, [Math.sin(a) * (RIM - 0.1 + r() * 0.3), 0.4 - front * 0.12, Math.cos(a) * (RIM - 0.1 + r() * 0.3)], [r() * 3, r() * 3, 0], [1, 0.8, 1]); }
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 2.75 + r() * 0.7; b.add(ico(0.05 + r() * 0.07), '#ff7a2a', 2, [Math.sin(a) * d, 0.2 + (d - 2.7) * 0.6, Math.cos(a) * d]); }
    b.at([0, CORE[1], 0], TILT, () => {
      b.add(new THREE.SphereGeometry(3.5, 24, 5, 0, Math.PI * 2, 2.42, 0.72), '#6a7284'); b.add(ring(3.5 * Math.sin(2.42), 0.09, 32), C.hull, 0, [0, 3.5 * Math.cos(2.42), 0], [Math.PI / 2, 0, 0]); // the half of the casing still in the ground
      // five ribs torn off at different heights
      [2.2, 1.15, 2.6, 0.75, 1.9].forEach((arc, i) => { b.at([0, 0, 0], [0, 0.63 + i * 1.257, 0], () => { b.add(ring(3.5, 0.13, 16, arc + 0.8), i % 2 ? C.hull : '#8b93a3', 0, [0, 0, 0], [0, 0, -0.85]); const e = arc - 0.05; b.add(ico(0.17), C.ember, 1.8, [Math.cos(e) * 3.5, Math.sin(e) * 3.5, 0]); }); });
    });
    b.at([0, 0, 4.05], [0, 0, 0], () => plaqueStand(b, [0, 1.35, 0], C.ember, 1.7, -0.35));
  });
  // fuel spine torn out with the core, still leaning over it
  b.at(SPINE, [0.22, 0.3, 0.24], () => {
    const H = 10.5, S = 6, c = (i: number, y: number): V3 => [Math.sin(i * 2.094) * 0.55, y, Math.cos(i * 2.094) * 0.55];
    for (let i = 0; i < 3; i++) { b.rod(c(i, -0.6), c(i, H - i * 0.8), 0.08, i ? '#8b93a3' : C.hull, 0, 6); for (let k = 0; k < S; k++) { b.rod(c(i, (k * H) / 7), c(i + 1, ((k + 1) * H) / 7), 0.035, C.hullDark); b.rod(c(i, ((k + 1) * H) / 7), c(i + 1, ((k + 1) * H) / 7), 0.04, C.hullDark); } }
    b.rod([0, 0, 0], [0, H - 1.2, 0], 0.14, C.ember, 1.3, 8); for (let k = 1; k < 7; k++) b.add(cyl(0.3, 0.3, 0.12, 10), C.hull, 0, [0, k * 1.35, 0]);
    b.at([0, H - 0.6, 0], [0.25, 0, -0.2], () => { b.add(new THREE.CylinderGeometry(1.25, 0.45, 1.7, 16, 1, true), '#8b93a3', 0, [0, 0.4, 0]); b.add(ring(1.25, 0.07, 24), C.hull, 0, [0, 1.25, 0], [Math.PI / 2, 0, 0]); b.add(new THREE.CircleGeometry(0.6, 14).rotateX(-Math.PI / 2), C.ember, 1.6, [0, 0, 0]); });
  });
  at(TREE, () => {
    b.add(cyl(0.45, 0.7, 0.5, 8), C.hullDark, 0, [0, 0.25, 0]); b.add(cyl(0.12, 0.35, 0.9, 8), C.hull, 0, [0, 0.95, 0]); b.add(ring(0.2, 0.03, 18), C.gold, 1.6, [0, 1.42, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { b.tube([[s * 0.5, 0.1, -0.2], [s * 1.9, 0.6, -0.25], [s * 2.1, 2.4, -0.2], [s * 1.9, 3.75, -0.1]], 0.05, C.hull, 0, 14); } b.tube([[-1.9, 3.75, -0.1], [0, 4, -0.1], [1.9, 3.75, -0.1]], 0.05, C.hull, 0, 10);
    for (let i = 8; i < 16; i++) { const [x, y] = NODES[i]; b.add(ring(0.13, 0.014, 14, Math.PI * 2, 3), C.hull, 0, [x, y, 0.12]); }
    plaqueStand(b, [0, 1.02, 0.75], C.gold);
  });
  at(KEEPER, () => {
    b.add(box(2.5, 0.95, 0.9), C.hullDark, 0, [0, 0.47, 0.1]); b.at([0, 1.17, 0.48], [-0.6, 0, 0], () => { b.add(box(2.3, 0.75, 0.06), '#0b1620'); b.add(box(2.5, 0.05, 0.1), C.hull, 0, [0, 0.38, 0]); b.add(box(2.5, 0.05, 0.1), C.hull, 0, [0, -0.38, 0]); });
    b.add(box(2.62, 1.52, 0.12), C.hull, 0, [0, 2.35, 0]); b.add(box(0.5, 0.9, 0.2), C.hullDark, 0, [0, 1.35, -0.1]); b.add(box(2.4, 0.03, 0.03), C.gold, 1.8, [0, 1.65, 0.08]); b.add(ico(0.05), C.lichen, 2.4, [1.12, 2.92, 0.1]); // the live light
    [C.gold, C.plasma, C.lichen].forEach((c, i) => { b.add(cyl(0.1, 0.13, 0.35, 8), C.hullDark, 0, [(i - 1) * 0.7, 3.28, 0]); b.add(ball(0.09, 8), c, 1.8, [(i - 1) * 0.7, 3.5, 0]); }); // Keeper, Clerk, Analyst
  });
  at(MARKET, () => {
    b.add(cyl(1.3, 1.45, 0.18, 10), C.hullDark, 0, [0, 0.09, 0]); b.add(cyl(0.35, 0.55, 0.7, 8), C.hull, 0, [0, 0.5, 0]); b.add(cyl(0.7, 0.35, 0.2, 12), C.hull, 0, [0, 0.95, 0]); b.add(ring(0.62, 0.025, 28), C.gold, 1.8, [0, 1.07, 0], [Math.PI / 2, 0, 0]);
    for (const [s, c] of [[-1, '#5fd8d0'], [1, '#ff9a62']] as [number, string][]) { b.add(cyl(0.26, 0.32, 0.4, 8), C.hullDark, 0, [s * 1.12, 0.36, 0]); b.add(ring(0.24, 0.022, 20), c, 1.8, [s * 1.12, 0.57, 0], [Math.PI / 2, 0, 0]); }
    b.rod([-0.45, 1.6, 0], [0.45, 1.6, 0], 0.012, C.gold, 1); for (let i = 0; i < 7; i++) b.add(box(0.012, i === 3 ? 0.16 : 0.07, 0.012), C.gold, i === 3 ? 2.2 : 0.8, [(i - 3) * 0.15, 1.6, 0]); b.rod([0, 1.05, 0], [0, 1.55, 0], 0.012, C.gold, 0.5);
    plaqueStand(b, [0, 1.06, 0.8], C.gold);
  });
  at(SPLIT, () => {
    b.rod([PRISM, 0, -0.15], [PRISM, 1.95, -0.1], 0.07, C.hullDark, 0, 8); b.add(cyl(0.3, 0.45, 0.2, 8), C.hullDark, 0, [PRISM, 0.1, -0.15]); b.add(ring(0.58, 0.035, 30), C.hull, 0, [PRISM, IN[1], 0]);
    b.rod([IN[0] - 0.15, 0, 0], [IN[0] - 0.15, IN[1], 0], 0.06, C.hullDark, 0, 8); b.add(cyl(0.1, 0.2, 0.5, 12), C.hull, 0, [IN[0] - 0.2, IN[1], 0], [0, 0, -Math.PI / 2]); b.rod([IN[0], IN[1], 0], [PRISM, IN[1], 0], 0.014, '#ffffff', 1.2, 4);
    b.rod([OUT + 0.4, 0, 0], [OUT + 0.4, 3.55, 0], 0.08, C.hullDark, 0, 8);
    ENDS.forEach((y, l) => { b.rod([PRISM, IN[1], 0], [OUT, y, 0], 0.014, ROUTES[l], 1.2, 4); b.add(ring(0.2, 0.03, 18), C.hull, 0, [OUT + 0.16, y, 0], [0, Math.PI / 2, 0]); b.add(box(0.2, 0.1, 0.1), C.hullDark, 0, [OUT + 0.32, y, 0]); });
    plaqueStand(b, [0, 1.02, 0.75], C.lichen);
  });
}
function Fixed() { return <Solid geo={useBuild(draw)} mat={paint()} />; }

export const obstacles: Obstacle[] = [
  [CORE[0], CORE[2], 4.35], [SPINE[0], SPINE[2], 0.9], ...row(TREE[0], TREE[1], TREE[2], [-1.5, 0, 1.5], 0.75), ...row(KEEPER[0], KEEPER[1], KEEPER[2], [-0.7, 0.7], 0.85),
  [MARKET[0], MARKET[1], 1.45], ...row(SPLIT[0], SPLIT[1], SPLIT[2], [-1.6, 0, 1.6], 0.7),
];

export default function Engines() {
  return <><Fixed /><Reactor /><Speculation /><Keeper /><Market /><Router /></>;
}
