'use client';
// The Thinking Reef: a neural organism whose pulses travel outward as thoughts, and five instruments for studying how models think.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Obstacle } from '../world';
import Exhibit from '../shared/Exhibit';
import { C, glass, holo, once } from '../shared/materials';
import { ball, beam, box, Build, cyl, dye, facets, flush, Hit, ico, lit, mix, Near, paint, place, Plaque, plaqueStand, projectPanel, ring, rng, row, Solid, ss, Swarm, useBuild, useGeo, useMotion, type V3 } from './kit-a';

const ID = 'research', VIOLET = new THREE.Color(C.violet), GOLD = new THREE.Color('#ffc04a'), CYAN = new THREE.Color(C.plasma), RED = new THREE.Color('#ff4a36'), DIM = new THREE.Color('#1c1430'), BLACK = new THREE.Color('#000000');
const CORAL: V3 = [0, 0, -2.6];
// where each instrument stands: x, z, yaw
const THINK: V3 = [-7, 3.1, 0.95], EDIT: V3 = [7, 3.1, -0.95], STEER: V3 = [-6.4, -5.6, 0.55], WORLD: V3 = [6.4, -5.6, -0.55], LENS: V3 = [-2.5, 1.5, 0];
const spot = ([x, z, yaw]: V3) => ({ position: [x, 0, z] as V3, rotation: [0, yaw, 0] as V3 });

/* ---------- the organism ---------- */
// aDist = metres of branch from the root, aStem = which limb, aNode = 1 on nodes, aHue = the hidden feature only the lens can show.
function growCoral() {
  const pos: number[] = [], nor: number[] = [], dist: number[] = [], stem: number[] = [], node: number[] = [], hue: number[] = [], idx: number[] = [];
  const r = rng(4242), SIDES = 5, a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), ref = new THREE.Vector3(0.31, 0.2, 0.93);
  const vert = (p: THREE.Vector3, q: THREE.Vector3, d: number, s: number, k: number, h: number) => { pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); dist.push(d); stem.push(s); node.push(k); hue.push(h); };
  const bud = (p: THREE.Vector3, size: number, detail: number, d: number, s: number) => {
    const g = ico(size, detail), gp = g.attributes.position, h = r(), base = pos.length / 3;
    for (let i = 0; i < gp.count; i++) { n.fromBufferAttribute(gp, i); a.copy(n).add(p); vert(a, n.normalize(), d, s, 1, h); idx.push(base + i); }
    g.dispose();
  };
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number, d: number, s: number) => {
    const p = from.clone(), way = dir.clone(), bend = new THREE.Vector3(r() - 0.5, r() * 0.5, r() - 0.5).multiplyScalar(0.55), PARTS = 3, h = r();
    for (let k = 0; k <= PARTS; k++) {
      const R = rad * (1 - (k / PARTS) * 0.38), base = pos.length / 3;
      a.crossVectors(way, ref).normalize(); b.crossVectors(way, a).normalize();
      for (let i = 0; i < SIDES; i++) { const t = (i / SIDES) * Math.PI * 2; n.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); vert(p.clone().addScaledVector(n, R), n, d + (k / PARTS) * len, s, 0, h); }
      if (k < PARTS) {
        for (let i = 0; i < SIDES; i++) { const j = (i + 1) % SIDES, e = base + SIDES; idx.push(base + i, base + j, e + i, base + j, e + j, e + i); }
        p.addScaledVector(way, len / PARTS); way.addScaledVector(bend, 1 / PARTS).normalize();
      }
    }
    if (depth === 0) return bud(p, 0.13 + r() * 0.09, 1, d + len, s);
    if (r() > 0.3) bud(p, rad * 1.15, 0, d + len, s);
    const spin = r() * 6.28;
    for (let c = 0; c < 2; c++) {
      a.crossVectors(way, ref).normalize(); b.crossVectors(way, a).normalize();
      const t = spin + c * Math.PI, open = 0.42 + r() * 0.35;
      const next = way.clone().addScaledVector(a, Math.cos(t) * open).addScaledVector(b, Math.sin(t) * open); next.y += 0.12; next.normalize();
      grow(p.clone(), next, len * (0.68 + r() * 0.16), rad * 0.62, depth - 1, d + len, s);
    }
  };
  for (let s = 0; s < 5; s++) { const t = (s / 5) * Math.PI * 2 + 0.4; grow(new THREE.Vector3(Math.sin(t) * 0.45, -0.2, Math.cos(t) * 0.45), new THREE.Vector3(Math.sin(t) * 0.34, 1, Math.cos(t) * 0.34).normalize(), 2.7 + r() * 0.6, 0.34, 4, 0, s / 5); }
  // young polyps round the foot
  for (let i = 0; i < 12; i++) { const t = i * 2.4, d = 0.8 + (i % 4) * 0.16; grow(new THREE.Vector3(Math.sin(t) * d, -0.05, Math.cos(t) * d), new THREE.Vector3(Math.sin(t) * 0.4, 1, Math.cos(t) * 0.4).normalize(), 0.3 + r() * 0.45, 0.07, 0, 3 + r() * 4, r()); }
  const g = new THREE.BufferGeometry(), set = (k: string, v: number[], size: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, size));
  set('position', pos, 3); set('normal', nor, 3); set('aDist', dist, 1); set('aStem', stem, 1); set('aNode', node, 1); set('aHue', hue, 1); g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
const coralMat = () => once('research-coral', () => new THREE.ShaderMaterial({
  fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uMode: { value: new THREE.Vector3(1, 0, 0) }, uLens: { value: new THREE.Vector3(0, -99, 0) }, uAxis: { value: new THREE.Vector3(0, 0, 1) }, uR: { value: 0.9 } }]),
  vertexShader: `attribute float aDist, aStem, aNode, aHue; varying vec4 vA; varying vec3 vN, vW;
    #include <fog_pars_vertex>
    void main(){ vA = vec4(aDist, aStem, aNode, aHue); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uT, uR; uniform vec3 uMode, uLens, uAxis; varying vec4 vA; varying vec3 vN, vW;
    #include <fog_pars_fragment>
    void main(){
      vec3 n = normalize(vN), ray = vW - cameraPosition, v = normalize(-ray);
      // three ways of thinking: creative wanders, formal runs smoothly, step by step moves in stages
      float d = vA.x + uMode.x * sin(vA.w * 40. + uT * .7) * .9; d = mix(d, floor(d * 1.3) / 1.3, uMode.z);
      float p = fract(uT * .2 - d * .11 + vA.y * 1.7), pulse = pow(1. - p, 9.);
      vec3 mood = uMode.x * vec3(1.,.22,.62) + uMode.y * vec3(.12,.72,1.) + uMode.z * vec3(1.,.62,.12);
      float rim = pow(1. - abs(dot(n, v)), 2.);
      vec3 c = vec3(.07,.03,.15) * (.75 + .5 * n.y) + vec3(.3,.13,.75) * rim * .7 + vA.z * vec3(.32,.14,.62) * (.55 + .45 * n.y);
      c += mood * pulse * (.75 + vA.z * 1.1);
      // whatever is seen through the lens shows its hidden feature colour
      float t = dot(uLens - cameraPosition, uAxis) / dot(ray, uAxis);
      if (t > 0. && t < 1. && distance(cameraPosition + ray * t, uLens) < uR) {
        vec3 f = .5 + .5 * cos(6.283 * (floor(vA.w * 6.) / 6. + vec3(0.,.33,.67)));
        c = f * (vA.z * (.75 + .35 * n.y) + .1 + rim * .25) + pulse * .25;
      }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
}));
function Coral() {
  const geo = useGeo(growCoral), panel = useMemo(() => projectPanel('mode-switch'), []);
  useMotion(ID, 1e4, 11, (t) => {
    const u = coralMat().uniforms, m = u.uMode.value as THREE.Vector3; u.uT.value = t % 1000;
    const q = (t / 9) % 3, k = Math.floor(q), go = ss(0.88, 1, q - k), w = [0, 0, 0]; w[k] = 1 - go; w[(k + 1) % 3] = go; m.set(w[0], w[1], w[2]);
  });
  return (
    <Exhibit id="research/mode-switch" label="Watch the reef change how it thinks" panel={panel} radius={3.4} anchor={[0, 1.4, 1.2]} position={CORAL}>
      <Solid geo={geo} mat={coralMat()} /><Hit size={[2.2, 3, 2.2]} position={[0, 1.5, 0]} />
      <Near id={ID}><Plaque title={panel.title} sub="creative · formal · step by step" color={C.violet} position={[1.15, 1.2, 1.55]} w={1.35} /></Near>
    </Exhibit>
  );
}

/* ---------- 1. fast or slow ---------- */
const QUICK = 12, LONG = 66, Y0 = 1.65;
const maze = new THREE.CatmullRomCurve3(([[-1.8, Y0, 0], [-1.85, 2.5, 0.1], [-1.4, 3.3, 0], [-0.95, 2.5, -0.15], [-0.75, 2.1, 0], [-0.4, 2.7, 0.15], [-0.35, 3.4, 0], [0.15, 3.3, -0.15], [0.15, 2.4, 0], [0.55, 2.1, 0.15], [0.85, 2.8, 0], [1.1, 3.4, -0.1], [1.6, 3, 0], [1.75, 2.3, 0.1], [1.8, Y0, 0]] as V3[]).map((p) => new THREE.Vector3(...p)));
const mazePts = maze.getSpacedPoints(LONG - 1);
const ASKED = [0, 1, 0, 0, 1]; // 0 = answer at once, 1 = think it through
function Thinking() {
  const panel = useMemo(() => projectPanel('kwtfs'), []);
  const bead = useGeo(() => ico(0.055)), beads = useRef<THREE.InstancedMesh>(null), laid = useRef(false);
  useMotion(ID, 40, 3.2, (t) => {
    const T = 7, n = Math.floor(t / T), p = t - n * T, slow = ASKED[n % ASKED.length], m = beads.current!, ends = QUICK + LONG;
    const run = slow ? (p - 1.2) / 3.9 : (p - 1.2) / 0.7, out = 1 - ss(6, 6.8, p);
    for (let i = 0; i < ends; i++) {
      const fast = i < QUICK, u = fast ? i / (QUICK - 1) : (i - QUICK) / (LONG - 1);
      if (!laid.current) { if (fast) place(m, i, mix(-1.8, 1.8, u), Y0, 0, 0, 0, 0, 1.1); else { const q = mazePts[i - QUICK]; place(m, i, q.x, q.y, q.z); } }
      const behind = run - u, on = fast === !slow && behind >= 0 ? (0.3 + 0.7 * Math.exp(-behind * (fast ? 3 : 14))) * out : 0;
      dye(m, i, DIM, fast ? GOLD : VIOLET, on, 1 + on * 0.4);
    }
    // the question lands on the left, the answer lights up on the right
    const ask = ss(0, 0.5, p) * (1 - ss(1.3, 2, p)), done = ss(0.98, 1.04, run) * out;
    place(m, ends, -1.8, Y0, 0, 0, t, 0, 3 + ask * 1.4); dye(m, ends, DIM, slow ? VIOLET : GOLD, 0.25 + ask * 0.75);
    place(m, ends + 1, 1.8, Y0, 0, 0, t, 0, 3 + done * 1.6); dye(m, ends + 1, DIM, slow ? VIOLET : GOLD, 0.15 + done * 0.85);
    flush(m); laid.current = true;
  });
  return (
    <Exhibit id="research/kwtfs" label="Read about thinking fast or slow" panel={panel} radius={3.6} anchor={[0, 1.4, 0.7]} {...spot(THINK)}>
      <Hit size={[4, 3.4, 0.6]} position={[0, 1.8, 0]} />
      <Near id={ID}>
        <Swarm at={beads} geo={bead} mat={lit()} count={QUICK + LONG + 2} reach={2.6} center={[0, 2.4, 0]} />
        <Plaque title={panel.title} sub="one spark, two paths" color={C.gold} position={[0, 1.08, 0.5]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- 2. weight-space programming ---------- */
const N = 6, GAP = 0.34, HALF = ((N - 1) * GAP) / 2, CUBES = N ** 3, MID = 2.45;
const BAD = new Set([7, 31, 44, 58, 73, 90, 101, 118, 133, 149, 162, 177, 190, 205]);
const TINTS = ['#2f3f86', '#3a5aa8', '#4a3f9a', '#2a6a9c'].map((c) => new THREE.Color(c));
function Lattice() {
  const panel = useMemo(() => projectPanel('weight-space-programming'), []);
  const cube = useGeo(() => box(0.17, 0.17, 0.17)), sheet = useGeo(() => new THREE.PlaneGeometry(2.3, 2.3).rotateY(Math.PI / 2));
  const cubes = useRef<THREE.InstancedMesh>(null), scan = useRef<THREE.Mesh>(null), turn = useRef<THREE.Group>(null);
  useMotion(ID, 40, 3, (t) => {
    const p = t % 11, x = p < 5.5 ? mix(-1.25, 1.25, p / 5.5) : mix(1.25, -1.25, ss(7, 10, p)), slip = ss(9.6, 10.8, p), m = cubes.current!;
    turn.current!.rotation.y = 0.5 + t * 0.09; scan.current!.position.x = x;
    for (let i = 0; i < CUBES; i++) {
      const cx = (i % N) * GAP - HALF, cy = (Math.floor(i / N) % N) * GAP - HALF, cz = Math.floor(i / N / N) * GAP - HALF, near = Math.exp(-((cx - x) ** 2) * 28);
      const off = BAD.has(i) ? (p < 5.5 ? 1 - ss(-0.05, 0.2, x - cx) : slip) : 0; // a wrong weight stays out of line until the beam has rewritten it
      place(m, i, cx + off * 0.09, cy + off * 0.1, cz + off * 0.07, off * 0.7, off * 0.7, 0, 0.8 + near * 0.35 + off * 0.3);
      dye(m, i, off > 0.02 ? RED : TINTS[(i * 7) % 4], off > 0.02 ? GOLD : CYAN, off > 0.02 ? 1 - off : near * 0.8);
    }
    flush(m);
  });
  return (
    <Exhibit id="research/weights" label="Read about weight-space programming" panel={panel} radius={3.6} anchor={[0, 1.4, 1]} {...spot(EDIT)}>
      <Hit size={[2.2, 3.4, 2]} position={[0, 1.8, 0]} />
      <Near id={ID}>
        <group ref={turn} position={[0, MID, 0]}><Swarm at={cubes} geo={cube} mat={lit()} count={CUBES} reach={1.9} /><Solid at={scan} geo={sheet} mat={holo(C.plasma, 0.2)} /></group>
        <Plaque title={panel.title} sub="reading and editing weights" color={C.plasma} position={[0, 1.02, 1.12]} />
      </Near>
    </Exhibit>
  );
}

/* ---------- 3. batched steering ---------- */
const COLS = 6, ROWS = 3, FLOCK = COLS * ROWS;
function Flock() {
  const panel = useMemo(() => projectPanel('steering-tpu'), []);
  const craft = useBuild((b) => { // nose along +y, trail behind
    b.add(new THREE.ConeGeometry(0.055, 0.3, 4), '#e8f2ff', 0.5, [0, 0.1, 0]); b.add(box(0.26, 0.07, 0.015), '#ffffff', 0.7, [0, 0, 0]); b.add(box(0.015, 0.09, 0.12), '#ffffff', 0.5, [0, -0.01, 0.05]);
    b.add(new THREE.ConeGeometry(0.028, 0.5, 4), '#ffffff', 2.4, [0, -0.3, 0], [Math.PI, 0, 0]);
  });
  const ships = useRef<THREE.InstancedMesh>(null);
  useMotion(ID, 60, 3.3, (t) => {
    const T = 6.5, n = Math.floor(t / T), p = t - n * T, s = ss(0.7, 5, p), size = ss(0, 0.5, p) * (1 - ss(5.2, 6, p)), m = ships.current!, L = 4.4;
    for (let i = 0; i < FLOCK; i++) {
      const c = i % COLS, k = Math.floor(i / COLS), a = Math.sin((i + 1) * 2.17 + n * 1.3) * 1.25 + 0.001, b = -0.15 - k * 0.28; // every craft has its own angle, all in the same pass
      const x = (c - (COLS - 1) / 2) * 0.34 + (L / a) * (1 - Math.cos(a * s)), y = (L / a) * Math.sin(a * s); // constant steering bends a path into an arc
      place(m, i, x, 1.35 + y * Math.cos(b), -0.05 - k * 0.3 + y * Math.sin(b), b, 0, -a * s, size * (1.4 + s * 0.6)); dye(m, i, CYAN, VIOLET, (a + 1.25) / 2.5);
    }
    flush(m);
  });
  return (
    <Exhibit id="research/steering" label="Read about batched steering" panel={panel} radius={3.4} anchor={[0, 1.4, 0.8]} {...spot(STEER)}>
      <Hit size={[2.4, 1.6, 1.4]} position={[0, 0.9, 0]} /><Swarm at={ships} geo={craft} mat={paint()} count={FLOCK} reach={5.5} center={[0, 3.2, -0.6]} />
      <Near id={ID}><Plaque title={panel.title} sub="every row steers its own way" color={C.plasma} position={[0, 1.02, 0.85]} /></Near>
    </Exhibit>
  );
}

/* ---------- 4. world models ---------- */
const MOONS: [number, number, number, number][] = [[0.66, 0.35, 0.09, 0.72], [0.86, -0.5, 0.065, 0.45]]; // orbit radius, tilt, size, angle per step
const moonAt = (i: number, a: number, out: THREE.Vector3) => { const [R, tilt] = MOONS[i]; return out.set(Math.cos(a) * R, Math.sin(a) * R * Math.sin(tilt), Math.sin(a) * R * Math.cos(tilt)); };
const v = new THREE.Vector3();
function World() {
  const panel = useMemo(() => projectPanel('lm-world-model', { more: 'In this model the pale ghost is a guess at the next step, and a red one is a guess that missed.' }), []);
  const planet = useGeo(() => {
    const g = facets(ico(0.4, 3)), p = g.attributes.position, c = new THREE.Color(), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) * 6, y = p.getY(i) * 6, z = p.getZ(i) * 6, h = Math.sin(x * 1.3 + y) + Math.sin(y * 1.7 - z) + Math.sin(z * 1.1 + x * 0.6); c.set(Math.abs(y) > 2.05 ? '#dfe8ff' : h > 0.9 ? '#c98a5a' : h > 0.2 ? '#6f9a6a' : '#2f5aa8'); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(p.count).fill(0.35), 1)); return g;
  });
  const shell = useGeo(() => ball(1.05, 22)), dot = useGeo(() => ico(1, 1));
  const spin = useRef<THREE.Mesh>(null), moons = useRef<THREE.InstancedMesh>(null), ghosts = useRef<THREE.InstancedMesh>(null);
  useMotion(ID, 40, 2.6, (t) => {
    const T = 1.9, k = Math.floor(t / T), f = t / T - k, move = ss(0.5, 0.95, f), m = moons.current!, g = ghosts.current!;
    spin.current!.rotation.y = t * 0.15;
    MOONS.forEach(([, , size, step], i) => {
      moonAt(i, (k + move) * step, v); place(m, i, v.x, v.y, v.z, 0, 0, 0, size); dye(m, i, i ? CYAN : GOLD);
      const miss = (k + i * 2) % 5 === 3 ? 0.4 : 0; // now and then the guess is wrong
      moonAt(i, (k + 1) * step + miss, v); place(g, i, v.x, v.y, v.z, 0, 0, 0, size * (1.9 - 0.5 * ss(0.05, 0.4, f)));
      dye(g, i, miss ? RED : VIOLET, BLACK, 1 - ss(0.05, 0.3, f) * (1 - ss(0.9, 1, f)), 0.75);
    });
    flush(m); flush(g);
  });
  return (
    <Exhibit id="research/world-model" label="Read about world models" panel={panel} radius={3.2} anchor={[0, 1.4, 0.8]} {...spot(WORLD)}>
      <Hit size={[2, 3, 2]} position={[0, 1.6, 0]} />
      <group position={[0, 2.3, 0]}>
        <Solid at={spin} geo={planet} mat={paint()} rotation={[0.2, 0, 0.35]} />
        <Near id={ID}><Swarm at={moons} geo={dot} mat={lit()} count={2} reach={1} /><Swarm at={ghosts} geo={dot} mat={beam()} count={2} reach={1.1} /></Near>
        <Solid geo={shell} mat={glass(C.plasma, 0.14)} />
      </group>
      <Near id={ID}><Plaque title={panel.title} sub="one step ahead, as a ghost" color={C.lichen} position={[0, 0.98, 1.05]} /></Near>
    </Exhibit>
  );
}

/* ---------- 5. the lens ---------- */
const LR = 0.9, LY = 2.15;
function Lens() {
  const panel = useMemo(() => projectPanel('j-neurons', { more: 'Hold this lens between you and the reef and its nodes show the features they were hiding.' }), []);
  const frame = useBuild((b) => {
    b.add(ring(LR + 0.05, 0.05, 32), C.hull); b.add(ring(LR + 0.13, 0.014, 40, Math.PI * 2, 4), C.plasma, 1.8);
    for (let i = 0; i < 12; i++) b.add(box(0.03, 0.1, 0.06), C.gold, 1, [Math.sin(i * 0.5236) * (LR + 0.13), Math.cos(i * 0.5236) * (LR + 0.13), 0], [0, 0, -i * 0.5236]);
    b.rod([0, -LR - 0.05, 0], [0, -LR - 0.42, 0], 0.04, C.hull); b.add(cyl(0.09, 0.09, 0.16), C.hullDark, 0, [0, -LR - 0.45, 0], [Math.PI / 2, 0, 0]);
  });
  const pane = useGeo(() => new THREE.CircleGeometry(LR, 36)), head = useRef<THREE.Group>(null);
  useMotion(ID, 1e4, 4, (t) => {
    const g = head.current!, u = coralMat().uniforms; g.position.x = 0.45 + Math.sin(t * 0.35) * 0.42;
    g.updateWorldMatrix(true, false); (u.uLens.value as THREE.Vector3).setFromMatrixPosition(g.matrixWorld); (u.uAxis.value as THREE.Vector3).setFromMatrixColumn(g.matrixWorld, 2).normalize(); u.uR.value = g.parent!.visible ? LR : 0;
  });
  return (
    <Exhibit id="research/lens" label="Look through the interpretability lens" panel={panel} radius={3} anchor={[0.4, 1.5, 0.6]} {...spot(LENS)}>
      <Hit size={[2.4, 2.4, 0.4]} position={[0.4, 1.9, 0]} />
      <Near id={ID}>
        <group ref={head} position={[0.45, LY, 0]}><Solid geo={frame} mat={paint()} /><Solid geo={pane} mat={holo('#9fdcff', 0.05)} /></group>
        <Plaque title={panel.title} sub="look through it at the reef" color={C.plasma} position={[0.45, 0.98, 0.35]} w={1.3} tilt={-0.4} />
      </Near>
    </Exhibit>
  );
}

/* ---------- everything that stands still ---------- */
const OUTCROPS: V3[] = [[-10.4, -1.6, 0.9], [-3, -10.3, 1], [2.6, -10.6, 0.8], [10.5, -1.4, 0.95]]; // x, z, size
function draw(b: Build) {
  const r = rng(91), at = ([x, z, yaw]: V3, fn: () => void) => b.at([x, 0, z], [0, yaw, 0], fn);
  // living rock under the reef
  b.at(CORAL, [0, 0, 0], () => { for (let i = 0; i < 11; i++) { const a = i * 0.571; b.add(facets(ico(0.42 + r() * 0.2), 0.16), i % 2 ? '#4a3560' : '#3a2b52', 0, [Math.sin(a) * 1.15, 0.02, Math.cos(a) * 1.15], [r() * 3, r() * 3, 0], [1.2, 0.75, 1.2]); } plaqueStand(b, [1.15, 1.2, 1.55], C.violet, 1.35); });
  for (const [x, z, s] of OUTCROPS) b.at([x, 0, z], [0, x, 0], () => { b.add(facets(ico(0.7), 0.18), '#3f2f58', 0, [0, 0.05, 0], [0, 0, 0], [1, 0.6, 1]); for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.8 + r() * 1.1; b.add(new THREE.ConeGeometry(0.13, h, 5), '#5a3f8a', 0.12, [Math.sin(a) * 0.35, h / 2, Math.cos(a) * 0.35], [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]); b.add(ico(0.09), i % 2 ? C.violet : C.plasma, 1.6, [Math.sin(a) * (0.35 + h * 0.17), h, Math.cos(a) * (0.35 + h * 0.17)]); } }, s);
  at(THINK, () => {
    for (const s of [-1, 1]) { b.rod([s * 2.05, 0, -0.1], [s * 2.05, 3.55, -0.1], 0.06, C.hull, 0, 6); b.add(cyl(0.2, 0.3, 0.2, 8), C.hullDark, 0, [s * 2.05, 0.1, -0.1]); b.rod([s * 2.05, Y0, -0.1], [s * 1.8, Y0, 0], 0.03, C.hullDark); b.add(ring(0.27, 0.025, 20), C.hull, 0, [s * 1.8, Y0, 0]); }
    b.rod([-2.05, 3.55, -0.1], [2.05, 3.55, -0.1], 0.05, C.hull, 0, 6); b.rod([-1.8, Y0, 0], [1.8, Y0, 0], 0.018, C.gold, 0.35);
    b.add(new THREE.TubeGeometry(maze, 64, 0.018, 4), C.violet, 0.35); plaqueStand(b, [0, 1.08, 0.5], C.gold);
  });
  at(EDIT, () => { b.add(cyl(0.95, 1.1, 0.3, 8), C.hullDark, 0, [0, 0.15, 0]); b.add(cyl(0.55, 0.85, 0.35, 8), C.hull, 0, [0, 0.47, 0]); b.add(ring(0.6, 0.03, 28), C.plasma, 2, [0, 0.66, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; b.tube([[Math.sin(a) * 0.95, 0.2, Math.cos(a) * 0.95], [Math.sin(a) * 1.45, 1.2, Math.cos(a) * 1.45], [Math.sin(a) * 1.35, 2, Math.cos(a) * 1.35]], 0.04, C.hull, 0, 8); b.add(ico(0.07), C.plasma, 2, [Math.sin(a) * 1.35, 2.02, Math.cos(a) * 1.35]); } plaqueStand(b, [0, 1.02, 1.12], C.plasma); });
  at(STEER, () => {
    b.add(box(2.4, 0.5, 1.3), C.hullDark, 0, [0, 0.25, -0.35]); b.add(box(2.2, 0.35, 1.1), C.hull, 0, [0, 0.65, -0.35]);
    for (let i = 0; i < FLOCK; i++) { const x = ((i % COLS) - (COLS - 1) / 2) * 0.34, z = -0.05 - Math.floor(i / COLS) * 0.3; b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 8, 1, true), C.hullDark, 0, [x, 0.95, z]); b.add(ring(0.1, 0.014, 8, Math.PI * 2, 3), C.plasma, 1.6, [x, 1.1, z], [Math.PI / 2, 0, 0]); }
    plaqueStand(b, [0, 1.02, 0.85], C.plasma);
  });
  at(WORLD, () => { b.add(cyl(0.7, 0.9, 0.25, 10), C.hullDark, 0, [0, 0.12, 0]); b.add(cyl(0.16, 0.4, 0.75, 8), C.hull, 0, [0, 0.6, 0]); b.add(cyl(0.55, 0.16, 0.25, 12), C.hull, 0, [0, 1.12, 0]); b.add(ring(0.55, 0.03, 24), C.lichen, 1.6, [0, 1.25, 0], [Math.PI / 2, 0, 0]); b.add(ring(1.12, 0.025, 40), C.hull, 0, [0, 2.3, 0], [Math.PI / 2, 0, 0]); b.add(ring(1.12, 0.03, 26, Math.PI), C.hull, 0, [0, 2.3, 0], [0, Math.PI / 2, Math.PI]); plaqueStand(b, [0, 0.98, 1.05], C.lichen); });
  at(LENS, () => { for (const s of [-0.35, 1.25]) { b.rod([s, 0, 0], [s, LY - LR - 0.45, 0], 0.045, C.hullDark, 0, 6); b.add(cyl(0.12, 0.2, 0.12, 8), C.hullDark, 0, [s, 0.06, 0]); } b.rod([-0.45, LY - LR - 0.45, 0], [1.35, LY - LR - 0.45, 0], 0.035, C.hull); b.at([0.45, 0, 0], [0, 0, 0], () => plaqueStand(b, [0, 0.98, 0.35], C.plasma, 1.3, -0.4)); });
}
function Fixed() { return <Solid geo={useBuild(draw)} mat={paint()} />; }

export const obstacles: Obstacle[] = [
  [CORAL[0], CORAL[2], 1.75], ...row(THINK[0], THINK[1], THINK[2], [-1.7, 0, 1.7], 0.75), [EDIT[0], EDIT[1], 1.35], ...row(STEER[0], STEER[1], STEER[2], [-0.7, 0.7], 1),
  [WORLD[0], WORLD[1], 1.15], ...row(LENS[0], LENS[1], LENS[2], [-0.2, 1.1], 0.45), ...OUTCROPS.map(([x, z, s]): Obstacle => [x, z, s * 0.8]),
];

export default function Research() {
  return <><Fixed /><Coral /><Thinking /><Lattice /><Flock /><World /><Lens /></>;
}
