'use client';
// The Monoliths: seven split stones around a ring. Light climbs inside each one as the visitor nears it. Two constellations swim overhead.
import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { econet } from '@/content/story';
import sizes from '@/content/photo-sizes.json';
import type { Obstacle } from '../world';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import Label, { type Line } from '../shared/Label';
import Photo from '../shared/Photo';
import { holo } from '../shared/materials';
import { Hit, Kit, Stars, crystalMaterial, lightMaterial, lineMaterial, matter, mix, ramp, seeded, starMaterial, useClock, useKit, useKits, useOwn, useReduced, useVisitor, type V3 } from './kit-b';

/* ── The stones ── */
interface Stone { x: number; z: number; h: number; w: number; d: number; eye: number; open: number; twist: number; bow: number; color: string }
const STONES: Stone[] = [
  { x: 0, z: -9, h: 12, w: 1.2, d: 0.62, eye: 0.62, open: 0.62, twist: 0.12, bow: 0, color: '#ffd76a' }, // AI4I
  { x: 7.2, z: -4.5, h: 9.4, w: 0.95, d: 0.58, eye: 0.7, open: 0.4, twist: -0.4, bow: -0.35, color: '#58e1ff' }, // Econet, three stages
  { x: -7.2, z: -4.5, h: 9.8, w: 0.95, d: 0.58, eye: 0.68, open: 0.45, twist: 0.4, bow: 0.35, color: '#ff9a5c' }, // the cheque
  { x: -9, z: 2.8, h: 7.6, w: 0.95, d: 0.5, eye: 0.74, open: 0.36, twist: 0.3, bow: -0.3, color: '#7dffb0' }, // Cassava
  { x: 9, z: 2.8, h: 7.8, w: 0.95, d: 0.5, eye: 0.74, open: 0.36, twist: -0.3, bow: 0.3, color: '#b98cff' }, // ISEF
  { x: -5.6, z: 8.6, h: 5.4, w: 0.6, d: 0.42, eye: 0.66, open: 0.3, twist: -0.55, bow: 0.3, color: '#ffd76a' },
  { x: 5.6, z: 8.6, h: 5.4, w: 0.6, d: 0.42, eye: 0.66, open: 0.3, twist: 0.55, bow: -0.3, color: '#ffd76a' },
];
const facing = (s: Stone) => Math.atan2(-s.x, -s.z); // front towards the middle of the ring
const place = (i: number) => ({ position: [STONES[i].x, 0, STONES[i].z] as V3, rotation: [0, facing(STONES[i]), 0] as V3 });
const ALWAYS = 7; // light group that never dims

function drawStones(): { body: Kit; light: Kit } {
  const body = new Kit(), light = new Kit(), rnd = seeded(77);
  STONES.forEach((s, id) => {
    light.id = id;
    const warp = (x: number, y: number, z: number, t: number): V3 => { const a = s.twist * t, c = Math.cos(a), n = Math.sin(a); return [x * c + z * n + s.bow * Math.sin(Math.PI * t), y, z * c - x * n]; };
    const gap = (t: number) => 0.07 + s.open * Math.exp(-(((t - s.eye) / 0.085) ** 2)) + 0.12 * ramp(0.88, 1, t);
    const width = (t: number) => s.w * (1.06 - 0.5 * t) * (1 + 0.09 * Math.sin(t * 17 + id * 2)), deep = (t: number) => s.d * (1.1 - 0.55 * t);
    const place2 = (k: Kit, fn: () => void) => k.at([s.x, 0, s.z], [0, facing(s), 0], fn);
    place2(body, () => {
      for (const side of [-1, 1]) {
        const high = side > 0 ? s.h : s.h * 0.87, rings: V3[][] = [];
        for (let i = 0; i <= 20; i++) {
          const y = -0.3 + (i / 20) * (high + 0.3), t = Math.max(0, y / s.h), g = gap(t), w = width(t) * (i === 20 ? 0.45 : 1), d = deep(t) * (i === 20 ? 0.4 : i % 5 === 4 ? 0.86 : 1);
          const ring = ([[g, -0.6 * d], [g + 0.5 * w, -d], [g + w, -0.35 * d], [g + w, 0.35 * d], [g + 0.5 * w, d], [g, 0.6 * d]] as const).map(([x, z]) => warp(x * side, y, z, t));
          rings.push(side > 0 ? ring.reverse() : ring);
        }
        body.loft(rings, (_, y) => mix('#5b4250', id % 2 ? '#26305a' : '#34265c', y / s.h).lerp(new THREE.Color(s.color), 0.05 + 0.1 * ramp(0.75, 1, y / s.h)));
      }
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + id, r = s.w * 1.5 + rnd() * 0.5; body.add(new THREE.DodecahedronGeometry(0.16 + rnd() * 0.24, 0), '#4a3440', [Math.sin(a) * r, 0.05, Math.cos(a) * r * 0.75], [a, a * 2, 0]); }
    });
    place2(light, () => {
      const seam: V3[] = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * 0.86; seam.push(warp(0, t * s.h, 0, t)); }
      light.tube(seam, 0.055, s.color, 26, 4);
      // a seed of light held in the eye
      const e = warp(0, s.eye * s.h, 0, s.eye);
      light.add(new THREE.OctahedronGeometry(s.open * 0.62, 0), s.color, e, [0, 0.4, 0], [0.8, 1.5, 0.8]); light.torus(s.open * 1.02, 0.022, s.color, e, [0.35, 0.3, 0], 28, 4);
      // runes: strokes on a three by four grid, never a real script
      for (const side of [-1, 1]) for (let r = 0; r < 9; r++) {
        const t = 0.1 + r * 0.052, x = side * (gap(t) + width(t) * 0.5), u = s.w * 0.12;
        const p = warp(x, t * s.h, deep(t) + 0.035, t);
        light.at(p, [0, s.twist * t, 0], () => { for (let q = 0; q < 3; q++) { const up = rnd() < 0.5, long = u * (1 + Math.floor(rnd() * 2)); light.box(up ? 0.026 : long, up ? long * 1.4 : 0.026, 0.012, s.color, [(Math.floor(rnd() * 3) - 1) * u * 0.7, (Math.floor(rnd() * 3) - 1) * u * 0.8, 0]); } });
      }
      // ring on the ground and a beam leaving the crown
      light.torus(s.w * 1.75, 0.03, s.color, [0, 0.05, 0], [Math.PI / 2, 0, 0], 40, 4);
      const crown = warp(0, 0.86 * s.h, 0, 0.86);
      light.cyl(0.5, 0.1, 15, (_, y) => mix(s.color, '#000000', 0.62 + (y / 15 + 0.5) * 0.38), [crown[0], crown[1] + 7.5, crown[2]], undefined, 10, true);
    });
  });

  // crystal bed under the trophy
  body.at([0, 0, TROPHY_Z], [0, 0, 0], () => {
    const ring = (r: number, y: number, a0 = 0): V3[] => Array.from({ length: 6 }, (_, j): V3 => { const a = a0 + (j * Math.PI) / 3; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
    body.loft([ring(1.05, -0.1), ring(0.95, 0.16), ring(0.7, 0.24, 0.12), ring(0.6, 0.5, 0.25), ring(0.72, 0.58, 0.3)], '#3a2f5c');
  });
  light.id = ALWAYS;
  light.at([0, 0, TROPHY_Z], [0, 0, 0], () => { light.torus(0.6, 0.02, '#ffd76a', [0, 0.63, 0], [Math.PI / 2, 0, 0], 32, 4); light.torus(0.98, 0.03, '#7a5c1c', [0, 0.18, 0], [Math.PI / 2, 0, 0], 36, 4); light.cyl(0.95, 0.5, 1.5, (_, y) => mix('#5a4310', '#000000', y / 1.5 + 0.5), [0, 1.35, 0], undefined, 20, true); });
  // frame of light around the cheque, and the emitters below it
  light.at([STONES[2].x, 0, STONES[2].z], [0, facing(STONES[2]), 0], () => light.at(CHEQUE, [0, 0, 0], () => {
    for (const y of [-0.92, 0.92]) light.box(3.9, 0.02, 0.02, '#58e1ff', [0, y, 0]); for (const x of [-1.95, 1.95]) { light.box(0.02, 1.84, 0.02, '#58e1ff', [x, 0, 0]); light.box(0.3, 0.05, 0.05, '#bff4ff', [x * 0.93, 0.92, 0]); light.box(0.3, 0.05, 0.05, '#bff4ff', [x * 0.93, -0.92, 0]); }
    light.box(3.7, 0.3, 0.01, '#12308a', [0, 0.72, -0.02]); light.torus(0.5, 0.03, '#58e1ff', [0, -CHEQUE[1] + 0.05, 0], [Math.PI / 2, 0, 0], 28, 4);
  }));
  // brackets around the three stage tablets
  light.at([STONES[1].x, 0, STONES[1].z], [0, facing(STONES[1]), 0], () => TABLETS.forEach(({ p, yaw }) => light.at(p, [0, yaw, 0], () => {
    for (const x of [-0.72, 0.72]) light.box(0.025, 0.84, 0.025, '#58e1ff', [x, 0, 0]); light.box(0.5, 0.025, 0.025, '#58e1ff', [0, -0.5, 0]); light.torus(0.22, 0.02, '#2f8fb0', [0, -p[1] + 0.04, 0], [Math.PI / 2, 0, 0], 20, 4);
  })));
  // star chart on the ground, where one looks up at the swimmers
  light.id = 8;
  for (const r of [1.1, 1.5, 3.2]) light.torus(r, 0.018, '#3a5a8a', [0, 0.04, CHART_Z], [Math.PI / 2, 0, 0], 48, 3);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; light.box(0.02, 0.01, i % 3 ? 0.25 : 0.6, '#6f9fe0', [Math.sin(a) * 1.9, 0.04, CHART_Z + Math.cos(a) * 1.9], [0, a, 0]); }
  return { body, light };
}
const TROPHY_Z = -5, CHART_Z = 0.8;
const CHEQUE: V3 = [0, 2.15, 2.2];
const TABLETS: { p: V3; yaw: number }[] = [{ p: [-1.85, 1.65, 2.2], yaw: 0.35 }, { p: [0, 1.65, 2.6], yaw: 0 }, { p: [1.85, 1.65, 2.2], yaw: -0.35 }];

/* ── The POTRAZ AI4I trophy in crystal: slanted clear slab, a yellow and a blue column, a stepped clear base ── */
function drawTrophyGlass(k: Kit) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.27, 0.26], [0.27, 0.26], [0.37, 1.72], [-0.37, 1.44]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.07, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 1 });
  g.translate(0, 0, -0.035); k.add(g, '#8fd4f0');
  const step = (w0: number, w1: number, d0: number, d1: number, y: number, h: number) => { const ring = (w: number, d: number, yy: number): V3[] => [[-w, yy, d], [w, yy, d], [w, yy, -d], [-w, yy, -d]]; k.loft([ring(w0 / 2, d0 / 2, y), ring(w1 / 2, d1 / 2, y + h)], '#a8e0f5'); };
  step(1.1, 0.98, 0.5, 0.42, 0, 0.13); step(0.96, 0.92, 0.38, 0.36, 0.13, 0.13);
}
function drawTrophyGems(k: Kit) {
  const column = (x0: number, x1: number, h: number, cuts: [number, number, string][], slant: number) => {
    for (const [a, b, c] of cuts) {
      const g = new THREE.CylinderGeometry(0.062, 0.062, (b - a) * h, 12, 1), p = g.attributes.position, mid = ((a + b) / 2) * h;
      for (let i = 0; i < p.count; i++) { const top = b === 1 && p.getY(i) > 0, y = p.getY(i) + mid + (top ? p.getX(i) * slant : 0); p.setXYZ(i, p.getX(i) + x0 + (x1 - x0) * (y / h), y + 0.26, p.getZ(i)); }
      k.add(g, c);
    }
  };
  column(-0.335, -0.4, 0.98, [[0, 0.24, '#e9a90c'], [0.24, 0.5, '#f6c514'], [0.5, 0.56, '#8c7a10'], [0.56, 0.74, '#f0a714'], [0.74, 1, '#f7d32a']], 1.6);
  column(0.335, 0.42, 1.2, [[0, 0.1, '#2028c0'], [0.1, 0.28, '#3040ff'], [0.28, 0.33, '#121880'], [0.33, 0.46, '#3040ff'], [0.46, 0.51, '#121880'], [0.51, 1, '#2630e6']], -1.6);
  k.slab([[-0.27, 0.29], [-0.27, 0.42], [-0.335, 1.06], [-0.2, 0.98], [-0.12, 0.62], [-0.13, 0.29]], 0.012, '#1f7a2c');
  k.slab([[-0.13, 0.29], [-0.12, 0.62], [-0.2, 0.98], [-0.13, 0.92], [-0.03, 0.55], [-0.02, 0.29]], 0.012, '#b8900f');
  k.slab([[-0.02, 0.29], [-0.03, 0.55], [-0.13, 0.92], [-0.06, 0.8], [0.07, 0.44], [0.1, 0.29]], 0.012, '#a82a16');
  for (const z of [-0.05, 0.05]) { k.rod([-0.27, 0.27, z], [-0.38, 1.45, z], 0.006, '#e9fbff', 4); k.rod([0.27, 0.27, z], [0.385, 1.73, z], 0.006, '#e9fbff', 4); k.rod([-0.38, 1.45, z], [0.385, 1.73, z], 0.008, '#ffffff', 4); }
  for (const [w, d, y] of [[0.55, 0.25, 0.005], [0.49, 0.21, 0.13], [0.46, 0.18, 0.26]]) for (const s of [-1, 1]) { k.rod([-w, y, s * d], [w, y, s * d], 0.006, '#e9fbff', 4); k.rod([s * w, y, -d], [s * w, y, d], 0.006, '#e9fbff', 4); }
}
const ENGRAVING: Line[] = [
  { text: 'POTRAZ', size: 0.72, font: 'display', color: '#ffc94a', gap: 0 }, { text: 'Innovation Drive', size: 0.42, color: '#ffffff' },
  { text: 'AI4I', size: 1.75, font: 'display', color: '#ffffff', gap: 0 }, { text: 'Challenge 2026', size: 0.58, font: 'display', color: '#ffffff', gap: 0.5 },
  { text: 'CHAMPION', size: 0.8, font: 'display', color: '#c7b2ff', gap: 0.05 }, { text: '★ ★ ★ ★ ★', size: 0.6, color: '#ffc94a' },
  { text: 'For Outstanding Innovation and Excellence in Artificial Intelligence', size: 0.42, italic: true, color: '#ffffff', gap: 0.4 },
  { text: 'Nyanga, Zimbabwe', size: 0.42, color: '#ffc94a', gap: 0 }, { text: '31 July 2026', size: 0.42, color: '#ffc94a' },
];
function Trophy() {
  const clear = useKit(drawTrophyGlass), gems = useKit(drawTrophyGems), ref = useRef<THREE.Group>(null), reduced = useReduced();
  const own = useOwn(() => ({ gem: crystalMaterial(), slab: crystalMaterial({ opacity: 0.14 }) }));
  useFrame(({ clock }) => { const g = ref.current; if (!g || reduced) return; const t = clock.elapsedTime; g.rotation.y = Math.sin(t * 0.45) * 0.5; g.position.y = 0.82 + Math.sin(t * 0.9) * 0.05; });
  return (
    <group ref={ref} position={[0, 0.82, 0]} rotation={[0, 0.2, 0]} scale={1.6}>
      <mesh geometry={gems} material={own.gem} />
      <mesh geometry={clear} material={own.slab} renderOrder={-1} />
      <Label width={0.5} height={1.02} position={[0.01, 0.86, 0.064]} background={null} res={1100} lines={ENGRAVING} />
    </group>
  );
}

/* ── Three emblems circling the Econet stone: a lens for the claim checker, a spanner for the fixer, a talking market stall ── */
const ORBIT_R = 2.45;
function drawEmblems(k: Kit) {
  const on = (i: number, fn: () => void) => k.at([Math.sin((i * Math.PI * 2) / 3) * ORBIT_R, 0, Math.cos((i * Math.PI * 2) / 3) * ORBIT_R], [0, (i * Math.PI * 2) / 3, 0], fn);
  on(0, () => k.at([0, 0.1, 0], [0, 0, 0.6], () => {
    k.torus(0.4, 0.06, '#58e1ff', undefined, undefined, 24, 6); k.cyl(0.06, 0.075, 0.55, '#2f7fd0', [0, -0.72, 0], undefined, 6);
    k.at([0, 0, 0], [0, 0, -0.6], () => { k.box(0.09, 0.22, 0.05, '#7dffb0', [-0.1, -0.06, 0], [0, 0, 0.75]); k.box(0.09, 0.42, 0.05, '#7dffb0', [0.08, 0.02, 0], [0, 0, -0.6]); });
  }));
  on(1, () => k.at([0, 0, 0], [0, 0, -0.5], () => {
    k.slab([[-0.09, -0.6], [0.09, -0.6], [0.1, 0.28], [0.26, 0.4], [0.3, 0.64], [0.18, 0.84], [0.11, 0.8], [0.11, 0.52], [-0.11, 0.52], [-0.11, 0.8], [-0.18, 0.84], [-0.3, 0.64], [-0.26, 0.4], [-0.1, 0.28]], 0.12, '#ffd76a');
    k.torus(0.15, 0.07, '#ffb03c', [0, -0.7, 0], undefined, 14, 5); k.add(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 6), '#ff7a3c', [0, 0.72, 0], [Math.PI / 2, 0, 0]);
  }));
  on(2, () => {
    for (const x of [-0.45, 0.45]) k.box(0.05, 0.85, 0.05, '#b98cff', [x, -0.2, 0]); k.box(1, 0.16, 0.3, '#8a5cf0', [0, -0.42, 0]);
    for (let i = 0; i < 6; i++) k.box(0.19, 0.04, 0.5, i % 2 ? '#f4ecff' : '#ff6a8c', [-0.475 + i * 0.19, 0.27, 0.05], [0.35, 0, 0]);
    [0.14, 0.3, 0.46, 0.24, 0.38, 0.18].forEach((h, i) => k.box(0.06, h, 0.06, '#7dffb0', [-0.3 + i * 0.12, 0.72, 0])); // its voice
  });
}

/* ── The Swimming Elephants: two constellations. One wears a swimming ring, the other goggles. ── */
type Node = { p: V3; m?: [number, number, number, number]; s?: number };
function elephantNodes(): { n: Node[]; e: [number, number][] } {
  const n: Node[] = [], e: [number, number][] = [];
  const chain = (list: Node[], from?: number) => { let last = from ?? -1; const ids = list.map((q) => { const id = n.push(q) - 1; if (last >= 0) e.push([last, id]); last = id; return id; }); return ids; };
  const spine = chain([{ p: [-0.84, -0.02, 0], m: [0, 0.02, 0.12, 0] }, { p: [-0.52, 0.2, 0], s: 1.3 }, { p: [-0.3, 0.42, 0] }, { p: [0, 0.46, 0], s: 1.5 }, { p: [0.28, 0.42, 0] }, { p: [0.5, 0.58, 0], s: 1.6 }, { p: [0.71, 0.42, 0] },
    { p: [0.84, 0.18, 0], m: [0.01, 0.01, 0, 0] }, { p: [0.96, 0.12, 0], m: [0.02, 0.03, 0.02, 0.3] }, { p: [1.05, 0.24, 0], m: [0.03, 0.04, 0.04, 0.6] }, { p: [1.07, 0.45, 0], m: [0.05, 0.03, 0.06, 0.9] }, { p: [1.04, 0.64, 0], m: [0.07, 0.03, 0.08, 1.2] }, { p: [1.14, 0.78, 0], m: [0.09, 0.03, 0.1, 1.5], s: 1.5 }]);
  const under = chain([{ p: [0.66, 0.05, 0] }, { p: [0.4, -0.2, 0] }, { p: [0.02, -0.32, 0] }, { p: [-0.32, -0.27, 0] }, { p: [-0.55, -0.02, 0] }], spine[6]); e.push([under[4], spine[1]], [under[0], spine[7]]);
  for (const s of [-1, 1]) {
    const flank = chain([{ p: [-0.3, 0.08, 0.36 * s] }, { p: [0.12, 0.08, 0.38 * s] }]); e.push([spine[1], flank[0]], [spine[2], flank[0]], [spine[4], flank[1]]);
    const flap: [number, number, number, number] = [0.02, 0, 0.05 * s, 2];
    const ear = chain([{ p: [0.44, 0.5, 0.2 * s] }, { p: [0.2, 0.52, 0.42 * s], m: flap }, { p: [0.1, 0.22, 0.54 * s], m: flap }, { p: [0.26, -0.04, 0.44 * s], m: flap }, { p: [0.44, 0.16, 0.24 * s] }]); e.push([ear[4], ear[0]], [ear[0], spine[5]], [ear[0], ear[2]]);
    chain([{ p: [0.68, 0.12, 0.13 * s] }, { p: [0.86, 0.02, 0.18 * s] }, { p: [1, 0.1, 0.17 * s], s: 1.2 }]); n.push({ p: [0.71, 0.33, 0.14 * s], s: 2 });
    for (const [x, ph] of [[0.3, 0], [-0.32, Math.PI]] as const) {
      const f = ph + (s > 0 ? Math.PI : 0); // diagonal pairs paddle together
      const leg = chain([{ p: [x, -0.1, 0.24 * s] }, { p: [x + 0.04, -0.4, 0.23 * s], m: [0.08, 0.01, 0, f] }, { p: [x - 0.02, -0.68, 0.23 * s], m: [0.22, 0.05, 0, f - 0.5], s: 1.3 }]); e.push([flank[x > 0 ? 1 : 0], leg[0]], [under[x > 0 ? 1 : 3], leg[0]]);
    }
  }
  return { n, e };
}
const SWIM_R = 3, SWIM_Y = 6.3, BIG = 2.1;
function drawElephants() {
  const dots = new Stars(), lines = new Stars(), { n, e } = elephantNodes(), rnd = seeded(5);
  for (const s of [1, -1]) { // the second swims opposite, half a circle behind
    const color = s > 0 ? new THREE.Color('#ffd488') : new THREE.Color('#8fe4ff'), white = new THREE.Color('#ffffff'), red = new THREE.Color('#ff5a4a'), blue = new THREE.Color('#5a9cff');
    const at = (p: V3): V3 => [p[0] * BIG * s, p[1] * BIG, (p[2] * BIG + SWIM_R) * s];
    const go = (m: Node['m'] = [0, 0, 0, 0]): [number, number, number, number] => [m[0] * BIG * s, m[1] * BIG, m[2] * BIG * s, m[3] + (s > 0 ? 0 : 1)];
    for (const q of n) dots.add(at(q.p), color.clone().lerp(white, 0.45), 0.15 * (q.s ?? 1), go(q.m));
    for (const [a, b] of e) {
      const A = n[a], B = n[b], ma = A.m ?? [0, 0, 0, B.m?.[3] ?? 0], mb = B.m ?? [0, 0, 0, A.m?.[3] ?? 0];
      lines.add(at(A.p), color, 0, go(ma)); lines.add(at(B.p), color, 0, go(mb));
      const steps = Math.ceil(Math.hypot(A.p[0] - B.p[0], A.p[1] - B.p[1], A.p[2] - B.p[2]) / 0.05), j = () => (rnd() - 0.5) * 0.04;
      for (let i = 1; i < steps; i++) { const t = i / steps, L = (u: number, v: number) => u + (v - u) * t; dots.add(at([L(A.p[0], B.p[0]) + j(), L(A.p[1], B.p[1]) + j(), L(A.p[2], B.p[2]) + j()]), color.clone().multiplyScalar(0.5), 0.045, go([L(ma[0], mb[0]), L(ma[1], mb[1]), L(ma[2], mb[2]), L(ma[3], mb[3])])); }
    }
    for (let i = 0; i < 110; i++) { const a = rnd() * 6.283, h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h); dots.add(at([-0.06 + Math.cos(a) * r * 0.5, 0.07 + h * 0.36, Math.sin(a) * r * 0.36]), color.clone().multiplyScalar(0.3), 0.035); } // dust that fills the body
    if (s > 0) for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, c = Math.floor(i / 8) % 2 ? white : red; for (const [r, y] of [[0.6, 0.02], [0.5, 0.08]] as const) dots.add(at([-0.06 + Math.cos(a) * r, y, Math.sin(a) * r]), c, 0.085, go([0, 0.015, 0, a * 2])); }
    else for (const q of [-1, 1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; dots.add(at([0.73, 0.33 + Math.cos(a) * 0.075, q * 0.15 + Math.sin(a) * 0.07]), blue, 0.06); }
  }
  // the surface they swim in: a ripple drawn in the air
  const ripple = new THREE.Color('#3f78b8');
  for (const r of [2.2, SWIM_R + 0.9, 5.1]) for (let i = 0; i < 72; i++) for (const q of [i, i + 1]) { const a = (q / 72) * Math.PI * 2; lines.add([Math.cos(a) * r, 0.1, Math.sin(a) * r], ripple, 0, [0, 0.12, 0, a * 8 + r]); }
  return { dots: dots.build(), lines: lines.build() };
}
function Elephants() {
  const own = useOwn(() => ({ ...drawElephants(), dotMat: starMaterial(), lineMat: lineMaterial(0.55) })), ref = useRef<THREE.Group>(null), reduced = useReduced();
  useClock([own.dotMat, own.lineMat]);
  useFrame(({ clock }) => { const g = ref.current; if (!g || reduced) return; const t = clock.elapsedTime; g.rotation.y = t * 0.12; g.position.y = SWIM_Y + Math.sin(t * 0.7) * 0.18; });
  return <group ref={ref} position={[0, SWIM_Y, 0]} rotation={[0, 0.5, 0]}><points geometry={own.dots} material={own.dotMat} /><lineSegments geometry={own.lines} material={own.lineMat} /></group>;
}

const P = {
  trophy: { kicker: 'Champion', title: 'POTRAZ AI4I Challenge 2026', body: 'I won the POTRAZ AI4I Challenge on 31 July 2026 in Nyanga, Zimbabwe. The trophy is engraved “For Outstanding Innovation and Excellence in Artificial Intelligence”. This crystal is modelled on the real one, with its slanted top and its yellow and blue columns.', image: '/photos/ai4i-trophy.webp', credit: 'The real trophy' },
  cheque: { kicker: '3rd place, US$3,000', title: 'Econet E-Novate 2026', body: 'Our team, Swimming Elephants, took third place in the University Category of the Econet E-Novate Hackathon, and a cheque for three thousand United States dollars. The final was on 9 December 2026. We got there with MusikaAI, and afterwards I went back on stage to talk about it.', image: '/photos/econet-prize.webp', credit: 'Econet E-Novate Expo, 9 December 2026' },
  elephants: { kicker: 'The team', title: 'Swimming Elephants', body: 'Swimming Elephants is the team name written on the cheque, so here they are, swimming. We went through all three stages of Econet E-Novate 2026 together: Hallucination Hunt, Untouched and MusikaAI.' },
  cassava: { kicker: '3rd prize', title: 'Cassava AI Hackathon', body: 'I won third prize with a teammate at Deep Learning Indaba 2026 in Lagos, Nigeria. It was a week with Africa’s machine learning community, and I came home with a TPU Sprint badge as well.', image: '/photos/cassava-prize.webp', credit: 'Deep Learning Indaba 2026, Lagos' },
  isef: { kicker: 'Finalist for Zimbabwe', title: 'Regeneron ISEF 2023', body: 'I presented an AI last-minute flood forecasting and warning gadget at the world’s largest pre-college science fair. The gadget has its own site on this planet, called First Signal.', image: '/photos/isef-poster.webp', credit: 'Regeneron ISEF 2023' },
} satisfies Record<string, Panel>;
const STAGES: Panel[] = econet.stages.map((s) => ({ kicker: `Econet E-Novate 2026 · ${s.n}`, title: s.title, body: s.note, href: s.repo, hrefLabel: 'See the code' }));
const ratio = (n: 'cassava-prize' | 'isef-poster') => sizes[n].w / sizes[n].h;

export const obstacles: Obstacle[] = [...STONES.map((s): Obstacle => [s.x, s.z, s.w * 1.45]), [0, TROPHY_Z, 1.1]];

export default function Victories() {
  const root = useRef<THREE.Group>(null), orbit = useRef<THREE.Group>(null), reduced = useReduced(), visitor = useVisitor(root);
  const g = useKits(drawStones), emblems = useKit(drawEmblems);
  const own = useOwn(() => ({ light: lightMaterial({ base: 0.32, climb: 12, flow: 0.12 }), gem: crystalMaterial() }));
  useClock([own.light, own.gem]);
  useFrame(({ clock }, dt) => {
    const v = visitor(), lit = own.light.uniforms.uLit.value as number[], ease = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 2.2);
    STONES.forEach((s, i) => { lit[i] += (1 - ramp(4.2, 7.5, Math.hypot(v.x - s.x, v.z - s.z)) - lit[i]) * ease; });
    lit[ALWAYS] = 1; lit[8] += (1 - ramp(2, 5, Math.hypot(v.x, v.z - CHART_Z)) - lit[8]) * ease;
    if (orbit.current && !reduced) orbit.current.rotation.y = clock.elapsedTime * 0.3;
  });
  return (
    <group ref={root}>
      <mesh geometry={g.body} material={matter(true, 0.22)} />
      <mesh geometry={g.light} material={own.light} />

      <Exhibit id="victories/trophy" label="Read about the AI4I trophy" panel={P.trophy} radius={3} position={[0, 0, TROPHY_Z]}><Trophy /><Hit size={[1.6, 3.6, 1.2]} position={[0, 1.9, 0]} /></Exhibit>
      <Exhibit id="victories/elephants" label="Meet the Swimming Elephants" panel={P.elephants} radius={2.4} anchor={[0, 1.4, CHART_Z]}><Elephants /><Hit size={[10, 2.4, 10]} position={[0, SWIM_Y, 0]} /></Exhibit>

      <group {...place(1)}>
        <group ref={orbit} position={[0, 5.2, 0]}><mesh geometry={emblems} material={own.gem} /></group>
        <Label width={2.6} height={0.5} position={[0, 2.75, 2.3]} background={null} ink="#c9f4ff" lines={[{ text: 'Econet E-Novate 2026', size: 4.4, font: 'display', gap: 0.4 }, { text: 'three stages, three agents', size: 2.8 }]} />
        {STAGES.map((panel, i) => (
          <Exhibit key={panel.title} id={`victories/stage-${i + 1}`} label={`Open ${panel.title}`} panel={panel} radius={2.2} anchor={[0, 0, 0.3]} position={TABLETS[i].p} rotation={[0, TABLETS[i].yaw, 0]}>
            <Label width={1.36} height={0.78} background="#071a2c" lines={[{ text: econet.stages[i].n, size: 1.3, font: 'mono', color: '#58e1ff', gap: 0.7 }, { text: panel.title, size: 1.75, font: 'display' }]} />
          </Exhibit>
        ))}
      </group>

      <group {...place(2)}>
        <Exhibit id="victories/cheque" label="Read the cheque" panel={P.cheque} radius={3} position={CHEQUE} anchor={[0, -0.5, 0.6]}>
          <mesh material={holo('#2f8fff', 0.13)} position={[0, 0, -0.03]}><planeGeometry args={[3.9, 1.84]} /></mesh>
          <Label width={3.7} height={1.75} position={[0, 0, 0.02]} background={null} ink="#dff4ff" align="left" lines={[
            { text: 'Econet E-Novate Expo · Hackathon 2026', size: 0.85, font: 'display', gap: 1 }, { text: 'PAY TO THE ORDER OF', size: 0.55, font: 'mono', color: '#7fd8f5', gap: 0.1 },
            { text: 'Swimming Elephants', size: 1.6, italic: true, color: '#ffffff', gap: 0.35 }, { text: 'Three Thousand United States Dollars only', size: 0.7, gap: 0.6 }, { text: '3rd place · University Category', size: 0.62, color: '#7fd8f5', gap: 0 }]} />
          <Label width={1.15} height={0.36} position={[1.22, 0.3, 0.05]} background="#c8322a" ink="#ffffff" lines={[{ text: 'US$3,000', size: 6.4, font: 'display', gap: 0 }]} />
        </Exhibit>
      </group>

      {([[3, 'cassava', 'cassava-prize', 'Cassava AI Hackathon', '3rd prize · Lagos 2026'], [4, 'isef', 'isef-poster', 'Regeneron ISEF 2023', 'Finalist for Zimbabwe']] as const).map(([i, key, photo, title, note]) => (
        <group key={key} {...place(i)}>
          <Exhibit id={`victories/${key}`} label={`Read about ${title}`} panel={P[key]} radius={2.8} anchor={[0, 1.6, 1.2]}>
            <Photo src={`/photos/${photo}.webp`} aspect={ratio(photo)} maxW={1.9} maxH={1.95} color={STONES[i].color} position={[0, 2.35, 1.05]} />
            <Label width={2.1} height={0.46} position={[0, 1.02, 1.1]} background="#0a1022" lines={[{ text: title, size: 3.6, font: 'display', gap: 0.5 }, { text: note, size: 2.7, color: STONES[i].color, gap: 0 }]} />
          </Exhibit>
        </group>
      ))}
    </group>
  );
}
