'use client';
// First Signal: a beacon mast the survivors built from scrap. Liquid rises in the channel at its foot; past the red mark the beacon
// turns red and calls. It is my flood-warning gadget, told again on another planet.
import { useRef } from 'react';
import * as THREE from 'three';
import sizes from '@/content/photo-sizes.json';
import type { Obstacle } from '../world';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import Photo from '../shared/Photo';
import { C, glass, holo, once } from '../shared/materials';
import { ball, beam, box, Build, cyl, dye, facets, flush, Hit, ico, lit, mix, Near, paint, place, Plaque, plaqueStand, ring, rng, row, shaft, Solid, ss, Swarm, useBuild, useGeo, useMotion, useReduced, type V3 } from './kit-a';

const ID = 'origins', RUST = '#8a4a2e', CYAN = new THREE.Color(C.plasma), RED = new THREE.Color('#ff2a12'), OFF = new THREE.Color('#10242e');
const MZ = -3.4, TOP = 14; // the mast
const CZ = -0.6, LEN = 7.8, FLOOR = 0.14, LOW = 0.32, MARK = 0.9, HIGH = 1.06; // the channel and its liquid
const CYCLE = 26, LAMPS = 20, WAVES = 5;
const levelAt = (u: number) => LOW + (HIGH - LOW) * (ss(2, 13, u) - ss(18, 24, u));

const legR = (y: number) => 1.65 * Math.pow(1 - Math.min(y, TOP) / TOP, 0.85) + 0.24;
const leg = (i: number, y: number): V3 => { const a = (i * Math.PI * 2) / 3; return [Math.sin(a) * legR(y), y, MZ + Math.cos(a) * legR(y)]; };

function draw(b: Build) {
  const r = rng(77), metals = [C.hull, C.hullDark, RUST, '#9aa4b4', C.hullDark];
  // three legs of mismatched bars, spliced where one ran out
  const ys = [0, 2.3, 4.5, 6.5, 8.4, 10.1, 11.6, 12.9, TOP];
  for (let k = 0; k < ys.length - 1; k++) for (let i = 0; i < 3; i++) {
    const a = leg(i, ys[k]), c = leg(i, ys[k + 1]), n = leg(i + 1, ys[k + 1]), n0 = leg(i + 1, ys[k]);
    b.rod(a, c, 0.085 - k * 0.005, metals[(k * 2 + i) % 5], 0, 6);
    b.add(cyl(0.12, 0.12, 0.26, 6), RUST, 0, c);
    b.rod(c, n, 0.04, metals[(k + i) % 5]); if (r() > 0.2) b.rod(a, n, 0.03, metals[(k + i * 2) % 5]); if (r() > 0.55) b.rod(n0, c, 0.03, RUST);
  }
  for (let i = 0; i < 3; i++) { const p = leg(i, 0); b.add(facets(cyl(0.3, 0.5, 0.35, 6)), '#6a4a4a', 0, [p[0], 0.15, p[2]]); }
  // hull plates bolted on for wind bracing, some still scorched
  for (const [y, i, w, h, c] of [[3.4, 1, 1.5, 1.1, C.hull], [5.4, 2, 1.1, 1.3, '#8b93a3'], [7.4, 1, 0.9, 0.9, RUST], [9.3, 2, 0.7, 0.8, C.hull]] as [number, number, number, number, string][]) {
    const p = leg(i, y), side = i === 1 ? 1 : -1; b.add(box(w, h, 0.06), c, 0, [p[0] * 0.8, y, p[2] + 0.35], [0.06, side * 0.55, side * 0.12]);
  }
  // salvaged dish, solar wing, crooked aerials
  b.at([-1.15, 8.2, MZ + 0.3], [0.9, -0.5, 0], () => { b.add(new THREE.SphereGeometry(1.25, 18, 5, 0, Math.PI * 2, 0, 0.85), '#b9c2d0', 0, [0, 1.2, 0], [Math.PI, 0, 0]); b.rod([0, 0, 0], [0, 1.15, 0], 0.03, C.hullDark); b.add(ball(0.09, 6), C.plasma, 2, [0, 1.2, 0]); });
  b.at([1.65, 6.4, MZ - 0.1], [0.5, 0.25, -0.18], () => { b.add(box(2.3, 0.05, 1.1), '#152a5e', 0.25); for (let i = 0; i < 6; i++) b.add(box(0.02, 0.06, 1.1), C.hull, 0, [i * 0.45 - 1.12, 0.01, 0]); b.add(box(2.3, 0.06, 0.02), C.hull, 0, [0, 0.01, 0]); });
  b.rod([0.2, TOP, MZ], [0.55, TOP + 2.6, MZ - 0.1], 0.025, C.hull); b.rod([-0.2, TOP, MZ], [-0.5, TOP + 1.7, MZ], 0.02, C.hull); b.rod([-0.78, TOP + 1.35, MZ], [-0.05, TOP + 1.55, MZ], 0.015, C.hull);
  // beacon cage
  b.add(cyl(0.5, 0.35, 0.18, 10), C.hullDark, 0, [0, TOP + 0.1, MZ]);
  for (const y of [0.35, 1.15]) b.add(ring(0.72, 0.03, 20, Math.PI * 2, 4), C.hullDark, 0, [0, TOP + y, MZ], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = i * 1.257; b.rod([Math.sin(a) * 0.72, TOP + 0.15, MZ + Math.cos(a) * 0.72], [Math.sin(a) * 0.72, TOP + 1.2, MZ + Math.cos(a) * 0.72], 0.025, RUST); }
  for (const x of [-5.2, 5.2]) { b.rod([0, 10.1, MZ], [x, 0.1, -9.2], 0.012, '#9aa4b4', 0, 3); b.add(facets(ico(0.35), 0.12), C.rock, 0, [x, 0.1, -9.2]); }

  // the channel: a length of coolant duct cut open, glass on the near side
  b.at([0, 0, CZ], [0, 0, 0], () => {
    b.add(box(LEN + 0.3, 0.14, 1.6), C.hullDark, 0, [0, 0.07, 0]); b.add(box(LEN + 0.3, 1.25, 0.1), '#8b93a3', 0, [0, 0.62, -0.75]);
    for (const x of [-1, 1]) b.add(box(0.12, 1.25, 1.6), RUST, 0, [x * (LEN / 2 + 0.1), 0.62, 0]);
    for (let i = 0; i < 6; i++) b.add(box(0.09, 1.25, 0.1), C.hullDark, 0, [(i - 2.5) * 1.56, 0.62, 0.75]);
    b.add(box(LEN + 0.3, 0.07, 0.14), C.hull, 0, [0, 1.24, 0.75]); b.add(box(LEN + 0.3, 0.07, 0.14), C.hull, 0, [0, 1.24, -0.75]);
    // cracked tank feeding it, drain valve at the far end
    b.add(cyl(0.5, 0.5, 1.9, 14), C.hull, 0, [-4.5, 0.95, 0]); b.add(ball(0.5, 14), C.hull, 0, [-4.5, 1.9, 0]); b.add(cyl(0.52, 0.52, 0.16, 14), C.ember, 0.5, [-4.5, 1.3, 0]);
    b.tube([[-4.1, 1.75, 0], [-3.7, 1.8, 0], [-3.55, 1.45, 0], [-3.55, 0.3, 0]], 0.07, C.plasma, 1.3, 12); b.add(ring(0.13, 0.05, 12), C.hullDark, 0, [-4.02, 1.75, 0], [0, Math.PI / 2, 0]);
    b.add(ring(0.24, 0.035, 16), C.ember, 0.6, [4.25, 0.75, 0], [0, Math.PI / 2, 0]); b.rod([4, 0.75, 0], [4.25, 0.75, 0], 0.05, C.hullDark);
    // gauge
    b.add(box(0.26, 1.5, 0.05), '#0d1730', 0, [0, 0.95, 0.83]);
    for (let y = 0.3; y < 1.65; y += 0.1) b.add(box(Math.round(y * 10) % 5 ? 0.09 : 0.17, 0.018, 0.02), '#dff4ff', 1, [-0.02, y, 0.86]);
    b.add(box(LEN, 0.03, 0.02), '#ff2a12', 1.8, [0, MARK, 0.81]); b.add(new THREE.ConeGeometry(0.09, 0.16, 4), '#ff2a12', 2, [0.2, MARK, 0.86], [0, 0, Math.PI / 2]);
  });
  // sensor on its boom, watching the surface
  b.rod(leg(0, 2.9), [0.95, 2.75, CZ], 0.05, C.hull); b.rod(leg(0, 4.2), [0.95, 2.8, CZ], 0.015, RUST); b.add(box(0.34, 0.22, 0.34), C.hullDark, 0, [0.95, 2.68, CZ]); b.add(cyl(0.09, 0.15, 0.14, 10), C.plasma, 1.6, [0.95, 2.52, CZ]);
  // status screen behind the channel
  for (const x of [-3.35, -1.65]) b.rod([x, 0, -1.55], [x, 2.6, -1.55], 0.05, C.hullDark);
  b.add(box(2.2, 0.9, 0.08), C.hullDark, 0, [-2.5, 2.2, -1.5]);
  b.at([2.75, 0, -1.5], [0, 0, 0], () => plaqueStand(b, [0, 2.1, 0], C.plasma, 1.9, 0));

  for (const [x, z, yaw, half] of FRAMES) b.at([x, 0, z], [0, yaw, 0], () => {
    for (const s of [-1, 1]) { b.rod([s * half * 0.75, 0, -0.35], [s * half * 0.75, 3.35, -0.1], 0.06, s > 0 ? RUST : C.hullDark, 0, 6); b.rod([s * half * 0.75, 0, 0.35], [s * half * 0.75, 1.1, -0.2], 0.035, C.hull); }
    b.rod([-half * 0.95, 3.3, -0.12], [half * 0.95, 3.38, -0.12], 0.05, C.hull); b.rod([-half * 0.75, 0.9, -0.24], [half * 0.75, 0.86, -0.24], 0.04, RUST);
  });

  // the workbench: a cargo door on two crates
  b.at([BENCH[0], 0, BENCH[1]], [0, BENCH[2], 0], () => {
    b.add(box(2.6, 0.1, 1), C.hull, 0, [0, 1, 0], [0, 0, 0.015]); b.add(box(0.7, 0.95, 0.8), RUST, 0, [-0.85, 0.47, 0]); b.add(box(0.7, 0.95, 0.8), C.hullDark, 0, [0.85, 0.47, 0]); b.add(box(0.5, 0.04, 0.02), C.ember, 1.4, [0.85, 0.7, 0.41]);
    b.add(box(0.7, 0.03, 0.48), '#0f5a4c', 0.15, [-0.2, 1.08, 0.08], [0, 0.15, 0]); b.add(box(0.2, 0.07, 0.2), '#15151c', 0, [-0.2, 1.12, 0.08]); for (let i = 0; i < 6; i++) b.add(box(0.05, 0.05, 0.05), [C.plasma, C.gold, C.ember][i % 3], 1.5, [-0.45 + i * 0.1, 1.12, 0.24 - (i % 2) * 0.32]);
    for (let i = 0; i < 4; i++) b.tube([[0.05 + i * 0.03, 1.1, 0.1], [0.2, 1.3 + i * 0.04, 0.02], [0.45 + i * 0.05, 1.08, -0.1]], 0.012, [C.ember, C.gold, C.plasma, '#e8e8f0'][i], 0.3, 8, 3);
    b.add(ring(0.09, 0.02, 14), '#9aa4b4', 0, [0.85, 1.14, 0.05], [0, 0.5, 0]); b.rod([0.72, 1.2, 0.3], [0.98, 1.12, -0.2], 0.03, '#2a4f8a'); b.rod([0.72, 1.2, 0.3], [0.63, 1.225, 0.47], 0.014, '#ff6a1a', 2.5); // soldering iron, still hot
    b.add(cyl(0.16, 0.16, 0.3, 12), C.hullDark, 0, [-0.95, 1.2, -0.1]); for (let i = 0; i < 4; i++) b.rod([-0.95, 1.2, -0.1], [-1.05 + i * 0.07, 1.62, -0.15], 0.014, '#9aa4b4');
    for (const x of [-0.95, 0.95]) b.rod([x, 1, -0.42], [x, 2.6, -0.42], 0.035, C.hullDark); b.add(box(2.1, 0.86, 0.05), C.hullDark, 0, [0, 2.15, -0.42]);
  });
  // debris that nobody has found a use for yet
  for (let i = 0; i < 9; i++) { const a = 2.1 + i * 0.27, d = 8.7 + r() * 2.4; b.add(i % 3 ? facets(ico(0.2 + r() * 0.2), 0.15) : box(0.6, 0.06, 0.4), i % 3 ? C.rock : metals[i % 5], 0, [Math.sin(a) * d, 0.08, Math.cos(a) * d], [r(), r() * 6, r() * 0.5]); }
}

const FRAMES: [number, number, number, number][] = [[7.3, 1.9, -0.95, 1.15], [-7.3, 1.9, 0.95, 1.4], [7.1, -4.6, -0.6, 1.15]]; // x, z, yaw, half width
const BENCH: V3 = [-7.1, -4.6, 0.6]; // x, z, yaw

const liquid = () => once('origins-liquid', () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uHot: { value: 0 } },
  vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform float uT, uHot; varying vec3 vP; varying vec3 vN;
    void main(){
      vec2 q = vN.y > .5 ? vP.xz : vec2(vP.x, vP.y * .7);
      float w = sin(q.x*2.2 - uT*1.7 + sin(q.y*6. + q.x*1.1)*1.3) * sin(q.x*.9 - uT*.8 - q.y*7. + 1.);
      float line = smoothstep(.72, 1., w) + smoothstep(.0, 1., w)*.25;
      float edge = vN.y > .5 ? .12 : smoothstep(.93, 1., vP.y + .5);
      vec3 cold = mix(vec3(.004,.07,.13), vec3(.05,.72,1.), clamp(line*.7 + edge + .16, 0., 1.));
      vec3 hot = mix(vec3(.09,.01,.03), vec3(1.,.2,.08), clamp(line*.7 + edge + .16, 0., 1.));
      gl_FragColor = vec4(mix(cold, hot, uHot*.55), 1.);
      #include <colorspace_fragment>
    }`,
}));
const lampMat = () => once('origins-beacon', () => new THREE.MeshBasicMaterial({ color: C.plasma, toneMapped: false, fog: false }));

function Beacon() {
  const reduced = useReduced();
  const body = useBuild(draw);
  const pool = useGeo(() => box(LEN, 1, 1.4)), pane = useGeo(() => box(LEN, 1.1, 0.03)), bulb = useGeo(() => ico(0.52, 2));
  const wave = useGeo(() => new THREE.CylinderGeometry(1, 1, 1, 56, 1, true)), bar = useGeo(() => box(0.4, 0.2, 0.1)), ping = useGeo(() => new THREE.CylinderGeometry(0.06, 0.42, 1, 16, 1, true).translate(0, -0.5, 0));
  const column = useGeo(() => new THREE.CylinderGeometry(1.1, 0.35, 34, 14, 1, true).translate(0, 17, 0));
  const poolRef = useRef<THREE.Mesh>(null), pingRef = useRef<THREE.Mesh>(null), waves = useRef<THREE.InstancedMesh>(null), lamps = useRef<THREE.InstancedMesh>(null), calm = useRef<THREE.Group>(null), alert = useRef<THREE.Group>(null);
  const phase = useRef(0.13), hot = useRef(0), laid = useRef(false);
  useMotion(ID, 1e4, 14.2, (t, dt) => {
    const u = t % CYCLE, level = levelAt(u), alarm = level > MARK;
    hot.current = reduced ? 1 : hot.current + ((alarm ? 1 : 0) - hot.current) * Math.min(1, dt * 6);
    const h = hot.current, flash = reduced || !alarm ? 1 : 0.72 + 0.28 * Math.sin(t * Math.PI * 2.4); // about 1.2 pulses a second, never a strobe
    poolRef.current!.scale.y = level - FLOOR; poolRef.current!.position.y = (level + FLOOR) / 2;
    liquid().uniforms.uT.value = t % 1000; liquid().uniforms.uHot.value = h;
    pingRef.current!.scale.y = 2.45 - level;
    lampMat().color.copy(CYAN).lerp(RED, h).multiplyScalar(flash); (shaft('origins', C.plasma, 0.42).uniforms.uColor.value as THREE.Color).copy(CYAN).lerp(RED, h);
    calm.current!.visible = !alarm; alert.current!.visible = alarm;
    phase.current += dt * mix(0.16, 0.34, h);
    const w = waves.current!;
    for (let i = 0; i < WAVES; i++) { const p = (phase.current + i / WAVES) % 1, s = 0.8 + p * 11; place(w, i, 0, TOP + 0.75, MZ, 0, 0, 0, [s, 0.16 + p * 0.5, s]); dye(w, i, CYAN, RED, h, (1 - p) * (1 - p) * 0.85); }
    flush(w);
    // the lamps up the front leg repeat the gauge, so the level can be read from the ship
    const l = lamps.current!, full = ((level - LOW) / (HIGH - LOW)) * LAMPS;
    for (let i = 0; i < LAMPS; i++) {
      if (!laid.current) { const p = leg(0, 3.4 + i * 0.5); place(l, i, p[0], p[1], p[2] + 0.16); }
      dye(l, i, OFF, i >= Math.round(((MARK - LOW) / (HIGH - LOW)) * LAMPS) ? RED : CYAN, ss(i - 0.3, i + 0.7, full + 0.5));
    }
    flush(l); laid.current = true;
  });
  return (
    <>
      <Solid geo={body} mat={paint()} />
      <Solid at={poolRef} geo={pool} mat={liquid()} position={[0, 0.3, CZ]} />
      <Solid geo={bulb} mat={lampMat()} position={[0, TOP + 0.75, MZ]} />
      <Solid geo={column} mat={shaft('origins', C.plasma, 0.42)} position={[0, TOP + 0.9, MZ]} />
      <Swarm at={waves} geo={wave} mat={beam()} count={WAVES} reach={12.5} center={[0, TOP + 0.75, MZ]} />
      <Swarm at={lamps} geo={bar} mat={lit()} count={LAMPS} reach={6} center={[0, 8.2, MZ + 0.8]} />
      <Near id={ID}>
        <Solid geo={pane} mat={glass()} position={[0, 0.66, CZ + 0.75]} />
        <Solid at={pingRef} geo={ping} mat={holo(C.plasma, 0.16)} position={[0.95, 2.45, CZ]} />
        <group position={[-2.5, 2.2, -1.45]}>
          <group ref={calm}><Label width={2.1} height={0.8} res={360} lines={[{ text: 'Level normal', size: 2.8, font: 'display' }, { text: 'the beacon is listening', size: 1.6, font: 'mono', color: C.plasma }]} /></group>
          <group ref={alert} visible={false}><Label width={2.1} height={0.8} res={360} background="#7a1208" ink="#fff1e4" lines={[{ text: 'Flood warning', size: 2.8, font: 'display' }, { text: 'move to high ground', size: 1.7, font: 'mono' }]} /></group>
        </group>
        <Plaque title="First Signal" sub="my flood-warning gadget, ISEF 2023" color={C.plasma} position={[2.75, 2.1, -1.46]} w={1.9} tilt={0} />
      </Near>
    </>
  );
}

const P = {
  flood: { kicker: 'My first invention', title: 'AI flood forecasting & warning gadget', body: 'Before LLM tools, and before any formal computer-science class, I built an AI flood forecasting and warning gadget for rural communities. Sensors, telemetry and a deep-learning model work together to give people the last minutes they need. This beacon retells the idea: when the liquid passes the red mark, the mast turns red and calls everyone to high ground.', href: '/#origins', hrefLabel: 'Read the story' },
  bench: { kicker: 'The workbench', title: 'Stubbornness and a soldering iron', body: 'There were no tutorials, just stubbornness and a soldering iron. The project set the pattern I still follow: find a problem that matters, learn whatever it takes, build the thing, then stand next to a poster and explain it to strangers.' },
  poster: { kicker: 'May 2023', title: 'Regeneron ISEF 2023', body: 'I was a finalist for Zimbabwe at the world’s largest pre-college science fair. I presented my last-minute flood forecasting and warning gadget, and this is me with the poster and the finalist certificate.', image: '/photos/isef-poster.webp' },
  flag: { kicker: 'Regeneron ISEF 2023', title: 'The Zimbabwean flag at the booth', body: 'We held up the flag in front of the flood-warning poster. A last-minute warning device built on deep learning had taken a schoolboy from rural Zimbabwe to ISEF.', image: '/photos/isef-flag.webp' },
  buskers: { kicker: 'July 2022', title: 'Africa Science Buskers Festival 2022', body: 'High-school science, on stage for the first time. I came away with certificates from the festival and a Junior Medical Academy award.', image: '/photos/buskers-2022.webp' },
} satisfies Record<string, Panel>;

const SHOTS = [
  { name: 'isef-poster', label: 'ISEF 2023, finalist', caption: 'ISEF 2023 · finalist', panel: P.poster },
  { name: 'isef-flag', label: 'The flag at ISEF', caption: 'Team Zimbabwe at ISEF', panel: P.flag },
  { name: 'buskers-2022', label: 'Science Buskers 2022', caption: 'Science Buskers, 2022', panel: P.buskers },
] as const;

export const obstacles: Obstacle[] = [
  ...row(0, CZ, 0, [-4.3, -2.6, -0.9, 0.9, 2.6, 4.3], 0.95), [0, MZ, 1.9],
  ...FRAMES.flatMap(([x, z, yaw]) => row(x, z, yaw, [-0.7, 0.7], 0.6)), ...row(BENCH[0], BENCH[1], BENCH[2], [-0.8, 0.8], 0.8),
];

export default function Origins() {
  return (
    <group>
      <Beacon />
      <Exhibit id="origins/flood" label="See how the flood warning works" panel={P.flood} radius={4.2} anchor={[0, 1.4, 1]}>
        <Hit size={[LEN, 2.4, 1.6]} position={[0, 1.2, CZ]} />
      </Exhibit>
      <Exhibit id="origins/bench" label="Look at the workbench" panel={P.bench} radius={3} anchor={[0, 1.4, 0.8]} position={[BENCH[0], 0, BENCH[1]]} rotation={[0, BENCH[2], 0]}>
        <Hit size={[2.6, 1.6, 1]} position={[0, 0.8, 0]} />
        <Near id={ID}><Label width={2} height={0.76} res={360} position={[0, 2.15, -0.38]} lines={[{ text: 'No tutorials,', size: 2.1 }, { text: 'just stubbornness and a soldering iron', size: 2.1, color: C.ember }]} /></Near>
      </Exhibit>
      {SHOTS.map(({ name, label, caption, panel }, i) => {
        const [x, z, yaw, half] = FRAMES[i], { w, h } = sizes[name];
        return (
          <Exhibit key={name} id={`origins/${name}`} label={label} panel={{ credit: caption, ...panel }} radius={3.2} anchor={[0, 1.5, 0.8]} position={[x, 0, z]} rotation={[0, yaw, 0]}>
            <Near id={ID}>
              <Photo src={`/photos/${name}.webp`} aspect={w / h} maxW={half * 2} maxH={2} color={C.plasma} position={[0, 2.25, 0.02]} />
              <Label width={1.9} height={0.24} res={420} background={null} position={[0, 1.04, 0.04]} lines={[{ text: caption, size: 6, font: 'mono', gap: 0 }]} />
            </Near>
          </Exhibit>
        );
      })}
    </group>
  );
}
