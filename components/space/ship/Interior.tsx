'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import { C, glow, once } from '../shared/materials';
import { padY, SHIP, sites, terrain, type Obstacle } from '../world';
import { pose, setState } from '../store';
import { site } from '@/content/site';
import { latentia } from '@/content/story';
import { projects } from '@/content/projects';
import { arc, box, CANOPY, clock, drop, hullR, lean, lit, merge, paint, place, skinY, surf, tube } from './parts';
import { calm } from './fx';

const PI = Math.PI, D = SHIP.DECK_Y, W = 9.7, WALL = 5, HALL = 1.95, HALL_TOP = 4.5;
const DOOR = Math.asin(HALL / W), WIN = CANOPY.half, SILL = 2.2;
const ceil = (r: number) => WALL + 1.3 * (1 - (r / W) ** 2);
// The star map is a true scale model of the crash site, 1.75 cm to the metre, aligned with the world outside.
const MAP = { x: 0, z: -0.8, y: D + 1, r: 1.95, k: 0.0175, lift: 0.035 };
const star = (s: (typeof sites)[number]): [number, number, number] => [MAP.x + s.x * MAP.k, MAP.y + 0.72 + padY(s) * MAP.lift, MAP.z + s.z * MAP.k];

const SEATS = [[-1.75, -6], [1.75, -6]] as const;
const KEEPER = [3.7, D + 1.75, 4.4] as const, LOG = [-3.6, 4.6] as const;
const deskTh = [-0.42, -0.21, 0, 0.21, 0.42];
export const obstacles: Obstacle[] = [
  [MAP.x, MAP.z, MAP.r + 0.1], ...SEATS.map(([x, z]): Obstacle => [x, z, 0.6]),
  ...deskTh.map((a): Obstacle => [Math.sin(a) * 9, -Math.cos(a) * 9, 1]),
  [-8.7, -1.3, 1.1], [-8.7, 0.1, 1.1], [-8.7, 1.5, 1.1], // bunks
  [8.8, -1.4, 0.9], [8.8, 0, 0.9], [8.8, 1.4, 0.9], // growing wall
  ...[0.42, 0.62, -0.42, -0.62].map((a): Obstacle => [Math.sin(a) * 9.3, Math.cos(a) * 9.3, 0.7]), // lockers
  [LOG[0], LOG[1], 0.45], [KEEPER[0], KEEPER[2], 0.5],
];

export function build() {
  const PANEL = '#b9bfcc', DARK = '#3a4154', FLOOR = '#6b7285', RIB = '#e2dccf', EMBER = '#c8653a';
  const s: THREE.BufferGeometry[] = [], solid = (g: THREE.BufferGeometry, c: Parameters<typeof paint>[1]) => s.push(paint(g, c, { flat: true }));
  // deck, walls, ceiling. The wedge around -z stays open up to the canopy in the hull.
  solid(arc([[0, D], [3, D], [6, D], [W, D]], 0, PI * 2, 40), (_, v) => (v > 0.66 ? '#525a6e' : FLOOR));
  solid(surf(1, 1, (u, v, o) => o.set((u - 0.5) * 2 * HALL, D, 9.3 + v * 7.2)), FLOOR);
  const wall: [number, number][] = [[W, D], [W, D + 0.9], [W, 3.9], [W, WALL]], tint = (_: number, v: number) => (v < 0.33 ? DARK : v > 0.67 ? '#8f97aa' : PANEL);
  solid(arc(wall, DOOR, PI - WIN, 20), tint); solid(arc(wall, PI + WIN, PI * 2 - DOOR, 20), tint);
  solid(arc([[W, D], [W, SILL]], PI - WIN, PI + WIN, 8), DARK);
  solid(arc([[W, HALL_TOP], [W, WALL]], -DOOR, DOOR, 3), DARK);
  const dome = (r0: number, r1: number, a: number, b: number, n: number) => solid(arc([0, 1, 2, 3].map((i): [number, number] => { const r = r0 + ((r1 - r0) * i) / 3; return [r, ceil(r)]; }), a, b, n), (_, v) => (v > 0.7 ? '#8f97aa' : PANEL));
  dome(0, CANOPY.r, 0, PI * 2, 28); dome(CANOPY.r, W, PI + WIN - PI * 2, PI - WIN, 36);
  // canopy well: floor, cheeks and head wall between the cabin and the hull
  solid(surf(8, 2, (u, v, o) => { const th = PI + (u * 2 - 1) * (WIN + 0.012), r = W + (hullR(th) - W) * v, x = Math.sin(th) * r, z = Math.cos(th) * r; o.set(x, SILL + (3 + lean(x, z) - SILL) * v, z); }), DARK);
  for (const th of [PI - WIN, PI + WIN]) {
    const R = hullR(th), top = (r: number) => skinY(r, th) + lean(Math.sin(th) * r, Math.cos(th) * r) - 0.03;
    solid(surf(6, 1, (u, v, o) => { const r = CANOPY.r + (W - CANOPY.r) * u; o.set(Math.sin(th) * r, v ? top(r) : ceil(r), Math.cos(th) * r); }), '#7d8598');
    solid(surf(8, 1, (u, v, o) => { const r = W + (R - W) * Math.sin((u * PI) / 2), k = (r - W) / (R - W), x = Math.sin(th) * r, z = Math.cos(th) * r; o.set(x, v ? top(r) : SILL + (3 + lean(x, z) - SILL) * k - 0.02, z); }), '#7d8598');
  }
  solid(surf(6, 1, (u, v, o) => { const th = PI - WIN + u * 2 * WIN, x = Math.sin(th) * CANOPY.r, z = Math.cos(th) * CANOPY.r; o.set(x, v ? skinY(CANOPY.r, th) + lean(x, z) : ceil(CANOPY.r), z); }), '#7d8598');
  // hall
  for (const x of [-HALL, HALL]) solid(surf(6, 3, (u, v, o) => o.set(x, D + v * (HALL_TOP - D), 9.4 + u * 7.7)), (_, v) => (v < 0.33 ? DARK : PANEL));
  solid(surf(6, 1, (u, v, o) => o.set((v - 0.5) * 2 * HALL, HALL_TOP, 9.4 + u * 7.7)), '#8f97aa');
  // ribs
  for (const a of [0.5, 1, 1.75, 2.35]) for (const th of [a, -a]) s.push(tube([D, 2.6, 4.2, WALL - 0.15].map((y): [number, number, number] => [Math.sin(th) * (W - 0.12), y, Math.cos(th) * (W - 0.12)]).concat([7.5, 5, 2.6].map((r): [number, number, number] => [Math.sin(th) * r, ceil(r) - 0.1, Math.cos(th) * r])), 0.13, RIB, 12, 5));
  for (const z of [11, 13.2, 15.4]) for (const x of [-HALL + 0.04, HALL - 0.04]) s.push(box(0.14, 3.3, 0.22, x, D + 1.65, z, RIB));
  // things the crash shook loose
  s.push(tube([[2.4, 5.9, 2.2], [2.9, 4.6, 2.5], [3.5, 4.3, 2.4], [4.2, 5.7, 1.8]], 0.035, EMBER, 14, 4), tube([[-4, 5.9, -1], [-4.5, 4.7, -0.7], [-5.4, 5.6, -0.2]], 0.03, '#20242f', 12, 4), box(1.1, 0.05, 0.8, 5.2, D + 0.12, 5.4, PANEL, 0.7, 0.16));

  // map table
  const lathe = (p: [number, number][], x: number, z: number, c: string, n = 28) => solid(place(arc(p, 0, PI * 2, n), x, 0, z), c);
  lathe([[1.5, D], [0.9, D + 0.35], [1.1, D + 0.6], [MAP.r, D + 0.82], [MAP.r, D + 0.94], [MAP.r - 0.12, D + 0.95], [0, D + 0.95]], MAP.x, MAP.z, '#2b3143', 36);
  // flight desk along the window
  solid(arc([[8.35, D], [8.35, D + 0.55], [8.15, D + 0.72], [9.1, D + 0.98], [W, D + 1]], PI - 0.52, PI + 0.52, 16), (_, v) => (v > 0.45 && v < 0.8 ? '#1b2030' : '#535c72'));
  // flight seats, facing the window
  for (const [x, z] of SEATS) { const H = '#d9cdb8'; s.push(box(0.8, 0.16, 0.8, x, D + 0.55, z, EMBER), box(0.76, 1.15, 0.16, x, D + 1.15, z + 0.42, EMBER, 0, 0.16), box(0.42, 0.26, 0.15, x, D + 1.84, z + 0.53, H, 0, 0.16), box(0.1, 0.1, 0.7, x - 0.46, D + 0.86, z, H), box(0.1, 0.1, 0.7, x + 0.46, D + 0.86, z, H), box(0.3, 0.5, 0.3, x, D + 0.25, z, DARK), box(0.8, 0.06, 0.8, x, D + 0.03, z, DARK)); }
  // two bunks with rumpled blankets
  for (const [y, blanket] of [[D + 0.5, '#2f6f86'], [D + 1.95, '#8a4a63']] as const) {
    s.push(box(1.5, 0.12, 4, -8.75, y, 0.1, DARK), box(1.2, 0.16, 3.7, -8.7, y + 0.14, 0.1, '#d8d2c6'), box(1.26, 0.12, 2.3, -8.68, y + 0.25, 0.75, blanket, 0.03, 0.02), box(0.7, 0.16, 0.5, -8.7, y + 0.3, -1.4, '#f2ece0', 0.14));
  }
  s.push(box(1.5, 3.1, 0.12, -8.75, D + 1.55, -1.95, PANEL), box(1.5, 3.1, 0.12, -8.75, D + 1.55, 2.15, PANEL), box(0.06, 1.9, 0.06, -7.98, D + 0.95, 1.7, RIB), box(0.06, 1.9, 0.06, -7.98, D + 0.95, 1.2, RIB), ...[0.4, 0.8, 1.2, 1.6].map((y) => box(0.05, 0.05, 0.5, -7.98, D + y, 1.45, RIB)));
  // growing wall: three trays of real-looking greens
  let r = 9; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rand();
  for (let t = 0; t < 3; t++) {
    const y = D + 0.45 + t * 0.95; s.push(box(0.8, 0.22, 4, 8.85, y, 0, '#d8d2c6'), box(0.7, 0.05, 3.9, 8.84, y + 0.11, 0, '#2b1d1a'));
    for (let i = 0; i < 26; i++) {
      const z = -1.85 + (i / 25) * 3.7, x = 8.6 + rand() * 0.4, h = 0.22 + rand() * 0.36, c = ['#4f9a52', '#76b85a', '#3f7f58', '#a3c46a'][Math.floor(rand() * 4)];
      for (let k = 0; k < 3; k++) s.push(paint(place(new THREE.ConeGeometry(0.07 + rand() * 0.05, h, 4, 1, true), x + (k - 1) * 0.05, y + 0.12 + h / 2, z + (k - 1) * 0.04, (rand() - 0.5) * 1, rand() * 3, (rand() - 0.5) * 1), c));
      if (i % 6 === 2) s.push(paint(place(new THREE.IcosahedronGeometry(0.055, 0), x - 0.1, y + 0.3, z), '#ff6a4a'));
    }
  }
  s.push(box(0.9, 3.1, 0.1, 8.9, D + 1.55, -2.05, DARK), box(0.9, 3.1, 0.1, 8.9, D + 1.55, 2.05, DARK));
  // log lectern, and lockers either side of the door
  s.push(box(0.16, 1.05, 0.16, LOG[0], D + 0.52, LOG[1] - 0.05, DARK), box(0.6, 0.06, 0.5, LOG[0], D + 0.03, LOG[1], DARK), box(1.62, 1.12, 0.08, LOG[0], D + 1.55, LOG[1] - 0.06, '#535c72', 0.35, -0.12));
  for (const a of [0.42, 0.62, -0.42, -0.62]) s.push(box(1.5, 2.3, 0.5, Math.sin(a) * 9.3, D + 1.15, Math.cos(a) * 9.3, a > 0 ? '#8f97aa' : '#9a8f86', a));

  // light strips
  const g: THREE.BufferGeometry[] = [], strip = (q: THREE.BufferGeometry, c: string, gain = 1.2) => g.push(paint(q, c, { gain }));
  strip(arc([[W - 0.05, 3.93], [W - 0.09, 3.86]], DOOR, PI - WIN, 28), '#ffc98a', 1.3); strip(arc([[W - 0.05, 3.93], [W - 0.09, 3.86]], PI + WIN, PI * 2 - DOOR, 28), '#ffc98a', 1.3);
  strip(arc([[6.6, D + 0.012], [6.7, D + 0.012]], 0, PI * 2, 48), C.plasma, 0.8); strip(arc([[2.7, ceil(2.7) - 0.03], [2.95, ceil(2.95) - 0.03]], 0, PI * 2, 32), '#fff0d8', 1.4);
  strip(place(arc([[MAP.r + 0.01, D + 0.85], [MAP.r + 0.01, D + 0.91]], 0, PI * 2, 40), MAP.x, 0, MAP.z), C.plasma, 1.5);
  for (const x of [-1.86, 1.86]) g.push(box(0.03, 0.05, 7, x, D + 0.06, 13, C.plasma, 0, 0, 0, 1));
  for (let i = 0; i < 4; i++) g.push(box(1.4, 0.03, 0.16, 0, HALL_TOP - 0.02, 10.4 + i * 1.8, i === 2 ? '#40352a' : '#fff0d8', 0, 0, 0, 1.2));
  for (const y of [1.35, 2.3, 3.25]) g.push(box(0.12, 0.04, 3.8, 8.6, D + y, 0, '#c88cff', 0, 0, 0, 1.6));
  for (const y of [1.7, 3.05]) g.push(box(0.04, 0.05, 0.7, -9.3, D + y, -1.3, '#ffb45e', 0, 0, 0, 1.6));

  // blinking consoles: uv counts lamp cells
  const k: THREE.BufferGeometry[] = [], cells = (q: THREE.BufferGeometry, w: number, h: number, o: number) => { const uv = q.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w + o * 37, uv.getY(i) * h); const n = q.index ? q.toNonIndexed() : q; if (n !== q) q.dispose(); k.push(n); };
  cells(arc([[8.3, D + 0.77], [9, D + 0.97]], PI - 0.5, PI + 0.5, 16), 60, 6, 1);
  cells(place(new THREE.PlaneGeometry(2.4, 0.9), Math.sin(2.02) * 9.5, 3, Math.cos(2.02) * 9.5, 0, 2.02 + PI), 18, 7, 2);
  cells(place(new THREE.PlaneGeometry(2.4, 0.9), Math.sin(-2.02) * 9.5, 3, Math.cos(-2.02) * 9.5, 0, -2.02 + PI), 18, 7, 3);
  cells(place(new THREE.PlaneGeometry(1.2, 0.5), -1.89, 2.8, 14.3, 0, PI / 2), 10, 4, 4);

  // hologram: stalks, range rings and the ship herself on the map
  const h: THREE.BufferGeometry[] = sites.map((q) => { const [x, y, z] = star(q), y0 = MAP.y + padY(q) * MAP.lift; return paint(place(new THREE.CylinderGeometry(0.008, 0.02, y - y0, 5, 1, true), x, (y + y0) / 2, z), q.color, { gain: 0.8 }); });
  for (const q of sites) { const [x, , z] = star(q); h.push(paint(place(new THREE.RingGeometry(0.17, 0.2, 24).rotateX(-PI / 2), x, MAP.y + padY(q) * MAP.lift + 0.02, z), q.color, { gain: 0.9 })); }
  for (const q of [40, 80, 110]) h.push(paint(place(new THREE.RingGeometry(q * MAP.k - 0.006, q * MAP.k + 0.006, 56).rotateX(-PI / 2), MAP.x, MAP.y + 0.05, MAP.z), C.plasma, { gain: 0.35 }));
  h.push(paint(place(new THREE.ConeGeometry(0.1, 0.34, 4).rotateX(PI / 2), MAP.x, MAP.y + 0.12, MAP.z), '#ffb070', { gain: 1.3 }));

  const map = surf(64, 64, (u, v, o) => { const x = (u - 0.5) * 220, z = (v - 0.5) * 220, q = Math.hypot(x, z); o.set(MAP.x + x * MAP.k, MAP.y + (q < 112 ? terrain(x, z) : 0) * MAP.lift, MAP.z + z * MAP.k); });
  return { shell: merge(s), strips: merge(g), consoles: merge(k), holo: merge(h), map };
}

const shellMat = () => once('nyInside', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.1, emissive: '#1c2030', emissiveIntensity: 0.6 }));
const stripMat = () => once('nyStrip', () => { const m = (lit() as THREE.MeshBasicMaterial).clone(); m.side = THREE.DoubleSide; return m; });
const holoMat = () => once('nyHolo', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
const consoleMat = () => once('nyConsole', () => new THREE.ShaderMaterial({
  uniforms: { uT: clock }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
    void main() { vec2 c = floor(vU), f = abs(fract(vU) - .5); float a = h(c), b = h(c + 7.), on = step(.42, h(c + floor(uT * (.4 + b * 2.) + a * 9.))), m = smoothstep(.36, .3, max(f.x, f.y * 1.15)) * step(.3, b);
      vec3 k = a < .55 ? vec3(.2, .78, 1.) : a < .8 ? vec3(1., .55, .2) : a < .92 ? vec3(.45, 1., .65) : vec3(1., .2, .16);
      gl_FragColor = vec4(vec3(.012, .02, .045) + k * m * (.1 + on * .9), 1.);
      #include <colorspace_fragment>
    }`,
}));
/** Relief of the real terrain with contour lines and a slow scanning ring. */
const mapMat = () => once('nyMap', () => new THREE.ShaderMaterial({
  uniforms: { uT: clock }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vU; varying float vH; void main() { vU = (uv - .5) * 220.; vH = (position.y - 2.2) / .035; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 vU; varying float vH; void main() { float r = length(vU); if (r > 111.) discard;
      vec2 g = abs(fract(vU / 11.) - .5); float grid = smoothstep(.47, .5, max(g.x, g.y)), line = smoothstep(.36, .5, abs(fract(vH * .9) - .5)), scan = smoothstep(9., 0., abs(r - fract(uT * .12) * 120.));
      vec3 c = mix(vec3(.12, .3, .75), vec3(.35, .95, 1.), clamp(vH * .12 + .5, 0., 1.));
      gl_FragColor = vec4(c * (.07 + grid * .12 + line * .32 + scan * .3) * smoothstep(111., 96., r), 1.);
      #include <colorspace_fragment>
    }`,
}));

const starGeo = { make: () => new THREE.IcosahedronGeometry(0.13, 1) };
function StarMap() {
  const geo = useMemo(starGeo.make, []); useEffect(() => () => geo.dispose(), [geo]);
  const stars = useRef<(THREE.Mesh | null)[]>([]), still = useRef(false);
  useEffect(() => { still.current = calm(); }, []);
  useFrame(() => { if (still.current || Math.hypot(pose.x, pose.z) > 20) return; stars.current.forEach((m, i) => m?.scale.setScalar(1 + Math.sin(clock.value * 1.6 + i * 1.9) * 0.14)); });
  return (
    <>
      {sites.map((s, i) => (
        <Exhibit key={s.id} id={`ship/star-${s.id}`} label={`Travel to ${s.name}: ${s.blurb}`} radius={2.5} anchor={[0, 0, 0]} position={star(s)} onUse={() => setState({ travel: s.id })}>
          <mesh ref={(m) => { stars.current[i] = m; }} geometry={geo} material={glow(s.color, 2.2)} />
        </Exhibit>
      ))}
      <Label width={2} height={0.42} position={[MAP.x, D + 0.5, MAP.z + MAP.r + 0.03]} background="#0a1022" lines={[{ text: 'STAR MAP', size: 3.4, font: 'display', color: C.plasma, gap: 0.5 }, { text: 'Walk up to a star to travel there', size: 2.3, gap: 0 }]} />
    </>
  );
}

/** A lens in a gimbal, with three beads for the three agents of the real Keeper. */
function KeeperDrone() {
  const root = useRef<THREE.Group>(null), beads = useRef<THREE.Mesh>(null), still = useRef(false);
  useEffect(() => { still.current = calm(); }, []);
  const geo = useMemo(() => {
    const W1 = '#e9e4d8', D1 = '#2b3143';
    const body = merge([
      paint(new THREE.SphereGeometry(0.25, 20, 12).scale(1, 0.82, 0.72), W1), paint(place(new THREE.TorusGeometry(0.19, 0.035, 6, 24), 0, 0, 0.12), D1), paint(place(new THREE.CircleGeometry(0.17, 20), 0, 0, 0.172), '#0a0f1e'),
      paint(new THREE.TorusGeometry(0.38, 0.022, 6, 36).rotateX(PI / 2), '#c8653a'), box(0.3, 0.03, 0.05, 0.25, 0, 0, D1), box(0.3, 0.03, 0.05, -0.25, 0, 0, D1),
      paint(place(new THREE.ConeGeometry(0.12, 0.24, 10, 1, true), 0, -0.27, 0, PI), D1), box(0.02, 0.24, 0.1, 0, 0.27, -0.06, '#c8653a', 0, -0.3),
    ]);
    const eye = merge([paint(place(new THREE.CircleGeometry(0.07, 16), 0.02, 0.02, 0.18), C.plasma, { gain: 2 }), paint(place(new THREE.RingGeometry(0.115, 0.13, 24), 0, 0, 0.18), C.plasma, { gain: 1 }), paint(place(new THREE.CircleGeometry(0.1, 12), 0, -0.36, 0, PI / 2), '#ffb45e', { gain: 1.4 })]);
    const orbit = merge([C.plasma, C.gold, C.lichen].map((c, i) => paint(place(new THREE.IcosahedronGeometry(0.05, 1), Math.sin((i * PI * 2) / 3) * 0.52, 0, Math.cos((i * PI * 2) / 3) * 0.52), c, { gain: 1.4 })));
    return { body, eye, orbit };
  }, []);
  useEffect(() => () => drop(geo), [geo]);
  useFrame((_, raw) => {
    const g = root.current; if (!g) return;
    const dx = pose.x - KEEPER[0], dz = pose.z - KEEPER[2], d = Math.hypot(dx, dz); if (d > 26) return;
    const dt = Math.min(raw, 0.1), ease = still.current ? 1 : 1 - Math.exp(-3.5 * dt), t = clock.value;
    let turn = Math.atan2(dx, dz) - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    g.rotation.order = 'YXZ'; g.rotation.y += turn * ease; g.rotation.x += (-Math.atan2(pose.y + 1.6 - KEEPER[1], Math.max(d, 0.6)) - g.rotation.x) * ease;
    if (still.current) return;
    g.position.y = Math.sin(t * 1.3) * 0.07; g.rotation.z = Math.sin(t * 0.9) * 0.07 - turn * 0.12;
    if (beads.current) { beads.current.rotation.y = t * 0.8; beads.current.rotation.z = Math.sin(t * 0.5) * 0.3; }
  });
  const real = projects.find((p) => p.slug === 'keeper');
  return (
    <Exhibit id="ship/keeper" label="Talk to Keeper" position={[...KEEPER]} anchor={[0, 0, 0]} radius={3.2} panel={{
      kicker: 'Ship’s assistant', title: 'Keeper',
      body: `This drone is fiction, but its name comes from something I built. The real Keeper is an AI financial analyst for people who cannot afford one, and the first product of my startup, Latentia. The three lights around it stand for its three agents: Keeper orchestrates, Clerk ingests and books, Analyst verifies. ${real?.novelty ?? ''} ${latentia.paragraphs[2]}`,
      href: site.links.keeper, hrefLabel: 'Try the real Keeper',
    }}>
      <group ref={root}>
        <mesh geometry={geo.body} material={shellMat()} /><mesh geometry={geo.eye} material={stripMat()} /><mesh ref={beads} geometry={geo.orbit} material={stripMat()} />
      </group>
    </Exhibit>
  );
}

export default function Interior() {
  const g = useMemo(build, []); useEffect(() => () => drop(g), [g]);
  return (
    <group>
      <pointLight color="#ffdcb0" intensity={34} distance={19} decay={1.6} position={[0, 4.9, 1.2]} />
      <mesh geometry={g.shell} material={shellMat()} />
      <mesh geometry={g.strips} material={stripMat()} />
      <mesh geometry={g.consoles} material={consoleMat()} />
      <mesh geometry={g.map} material={mapMat()} renderOrder={1} />
      <mesh geometry={g.holo} material={holoMat()} renderOrder={2} />
      <StarMap />
      <KeeperDrone />
      <Exhibit id="ship/log" label="Read the captain’s log" position={[LOG[0], D + 1.55, LOG[1]]} rotation={[0, 0.35, 0]} anchor={[0, 0, 0]} radius={3} panel={{
        kicker: 'Captain’s log', title: `I am ${site.name}`,
        body: `I am a researcher-engineer from ${site.location}. I move between research and engineering: reasoning models, interpretability, weight-space programming and TPU systems on one side, agents and products like Keeper on the other. This ship is called Nyenyedzi, the Shona word for star. She is a story, but what you will find at the seven sites around her is my real work and life.`,
        href: '/', hrefLabel: 'Read my story',
      }}>
        <Label width={1.5} height={1} rotation={[-0.12, 0, 0]} lines={[{ text: 'CAPTAIN’S LOG', size: 0.9, font: 'display', color: C.gold, gap: 0.6 }, { text: site.name, size: 1.15, font: 'display', gap: 0.5 }, { text: site.tagline, size: 0.78, gap: 0 }]} />
      </Exhibit>
    </group>
  );
}
