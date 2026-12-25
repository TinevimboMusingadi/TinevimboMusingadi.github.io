'use client';
// Victories: a triumphal hall around the real AI4I glass trophy, the Swimming Elephants and their cheque, and the three Econet stages.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { econet } from '@/content/story';
import type { Obstacle } from '../layout';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { glass, marble } from '../shared/materials';
import { Hit, Kit, Photo, Sculpture, metal, useKit, useReduced, water, type Buckets, type V3 } from './Origins';

const TROPHY_Z = 7.8, POOL_Z = 13.6, POOL_Y = 0.5;
const PLINTHS: { z: number; h: number }[] = [{ z: 2.6, h: 0.95 }, { z: 6.6, h: 1.1 }, { z: 9.4, h: 1.25 }];
const PLINTH_X = 4.2;
const LEFT: V3 = [0, -Math.PI / 2, 0], RIGHT: V3 = [0, Math.PI / 2, 0], BACK: V3 = [0, Math.PI, 0];

/** Two laurel branches meeting at a red bow. Faces +z, centred on its own origin. */
function wreath(m: Kit, r: number) {
  for (const side of [-1, 1]) {
    const stem: V3[] = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + side * (0.08 + i * 0.255); stem.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    m.tube(stem, r * 0.022, '#8a6426', 14, 0.5, 5);
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI / 2 + side * (0.2 + i * 0.198), dir = a + (side * Math.PI) / 2;
      for (const out of [-1, 1]) {
        const lean = dir + side * out * -0.55, l = r * (0.36 - i * 0.008);
        m.add(new THREE.OctahedronGeometry(1, 1), i % 2 ? '#d3a548' : '#bf8d34', [Math.cos(a) * r + (Math.cos(lean) * l) / 2, Math.sin(a) * r + (Math.sin(lean) * l) / 2, 0.02 + (out > 0 ? 0.02 : 0)], [out * 0.35, 0, lean], [l / 2, l * 0.16, l * 0.05]);
      }
    }
  }
  m.ball(r * 0.09, '#a3271b', [0, -r, 0.04], undefined, undefined, 8);
  for (const s of [-1, 1]) { m.ball(r * 0.15, '#b5301f', [s * r * 0.17, -r + 0.01, 0.03], [1, 0.55, 0.35], [0, 0, s * 0.35], 8); m.box(r * 0.11, r * 0.42, 0.012, '#a3271b', [s * r * 0.11, -r * 1.24, 0.02], [0, 0, s * 0.3]); }
}

function drawHall({ paint: k, metal: m, stone }: Buckets) {
  // pedestal under the trophy: a stepped base and a turned marble drum
  stone.lathe([[1.05, 0], [1.05, 0.14], [0.9, 0.16], [0.9, 0.28], [0.7, 0.36], [0.62, 0.44], [0.6, 0.92], [0.68, 1], [0.76, 1.04], [0.76, 1.14], [0.001, 1.14]], '#fff', [0, 0, TROPHY_Z], 40);
  for (const y of [0.42, 0.96]) m.add(new THREE.TorusGeometry(0.635, 0.022, 7, 40), '#c9993f', [0, y, TROPHY_Z], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) m.at([0, 0.69, TROPHY_Z], [0, (i / 5) * Math.PI * 2 + Math.PI, 0], () => m.at([0, 0, 0.62], [0, 0, 0], () => star(m, 0.09)));

  // three plinths, each a little higher than the last
  for (const { z, h } of PLINTHS) {
    stone.box(0.86, 0.12, 0.86, '#fff', [PLINTH_X, 0.06, z]); stone.box(0.68, h - 0.2, 0.68, '#fff', [PLINTH_X, 0.1 + (h - 0.2) / 2, z]); stone.box(0.82, 0.1, 0.82, '#fff', [PLINTH_X, h - 0.05, z]);
    m.box(0.72, 0.025, 0.72, '#c9993f', [PLINTH_X, h - 0.115, z]);
  }
  // I: the magnifier over a page of claims
  k.at([PLINTH_X, PLINTHS[0].h, PLINTHS[0].z], LEFT, () => {
    k.at([-0.04, 0.34, -0.06], [-0.18, 0, 0], () => {
      k.box(0.46, 0.62, 0.025, '#f6edd6');
      for (let i = 0; i < 6; i++) { k.box(0.27 - (i % 3) * 0.04, 0.022, 0.006, '#6b5a48', [-0.03 - (i % 3) * 0.02, 0.23 - i * 0.09, 0.014]); k.box(0.045, 0.045, 0.006, i % 3 === 1 ? '#c2301e' : '#3f8a4a', [0.17, 0.23 - i * 0.09, 0.014]); }
    });
  });
  m.at([PLINTH_X, PLINTHS[0].h, PLINTHS[0].z], LEFT, () => m.at([0.06, 0.42, 0.13], [-0.1, 0, 0.5], () => {
    m.add(new THREE.TorusGeometry(0.17, 0.025, 9, 32), '#d3a548'); m.cyl(0.024, 0.024, 0.07, '#d3a548', [0, -0.22, 0]); m.cyl(0.034, 0.028, 0.26, '#5a2a18', [0, -0.37, 0]); m.ball(0.036, '#d3a548', [0, -0.5, 0], undefined, undefined, 8);
  }));
  // II: a spanner that has just caught a bug
  m.at([PLINTH_X, PLINTHS[1].h, PLINTHS[1].z], LEFT, () => {
    m.at([0.02, 0.42, 0], [0, 0, -0.5], () => {
      m.slab([[-0.045, -0.3], [0.045, -0.3], [0.05, 0.14], [0.13, 0.2], [0.15, 0.32], [0.09, 0.42], [0.055, 0.4], [0.055, 0.26], [-0.055, 0.26], [-0.055, 0.4], [-0.09, 0.42], [-0.15, 0.32], [-0.13, 0.2], [-0.05, 0.14]], 0.06, '#c6cbd0');
      m.add(new THREE.TorusGeometry(0.075, 0.036, 8, 22), '#c6cbd0', [0, -0.36, 0]); m.box(0.035, 0.3, 0.07, '#9aa1a8', [0, -0.08, 0]);
    });
    m.add(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 6), '#c9993f', [-0.2, 0.05, 0.16]); m.cyl(0.055, 0.055, 0.095, '#3a2a16', [-0.2, 0.052, 0.16]);
  });
  k.at([PLINTH_X, PLINTHS[1].h, PLINTHS[1].z], LEFT, () => k.at([0.2, 0.075, 0.2], [0, -0.7, 0], () => {
    k.ball(0.085, '#c2301e', undefined, [1.25, 0.8, 1]); k.ball(0.045, '#1c1715', [0.11, 0, 0]); k.box(0.2, 0.008, 0.012, '#1c1715', [-0.01, 0.068, 0]);
    for (const [x, z] of [[0.03, 0.04], [-0.05, 0.045], [0.03, -0.04], [-0.05, -0.045]]) k.ball(0.015, '#1c1715', [x, 0.06, z], undefined, undefined, 6);
    for (const s of [-1, 1]) for (const x of [-0.06, 0, 0.06]) k.rod([x, 0, s * 0.06], [x * 1.5, -0.07, s * 0.14], 0.008, '#1c1715', 4);
  }));
  // III: MusikaAI, a market stall (the voice wave above it moves, see VoiceWave)
  k.at([PLINTH_X, PLINTHS[2].h, PLINTHS[2].z], LEFT, () => {
    for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) k.rod([x, 0, z], [x, z > 0 ? 0.5 : 0.6, z], 0.014, '#7a5030');
    k.box(0.64, 0.03, 0.34, '#9a6a3c', [0, 0.2, 0.04]); k.box(0.62, 0.17, 0.02, '#7a5030', [0, 0.11, 0.2]);
    for (let i = 0; i < 8; i++) { const x = -0.315 + i * 0.09, c = i % 2 ? '#f6ecd6' : '#c2301e'; k.box(0.09, 0.016, 0.56, c, [x, 0.565, 0.02], [0.22, 0, 0]); k.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12, 1, false, -Math.PI / 2, Math.PI), c, [x, 0.5, 0.295], [Math.PI / 2, 0, 0]); }
    ([['#e0761f', -0.2], ['#6f9a3a', 0], ['#c2301e', 0.2]] as [string, number][]).forEach(([c, x]) => { k.box(0.17, 0.05, 0.15, '#b98a4e', [x, 0.24, 0.1]); for (let i = 0; i < 7; i++) k.ball(0.03, c, [x + ((i % 3) - 1) * 0.048, 0.28 + (i === 6 ? 0.035 : 0), 0.06 + Math.floor(i / 3) * 0.05], undefined, undefined, 7); });
  });

  // pool for the elephants
  stone.lathe([[2.1, 0], [2.1, 0.1], [1.95, 0.13], [1.95, 0.42], [2.06, 0.48], [2.06, 0.6], [1.78, 0.6], [1.78, 0.08]], '#fff', [0, 0, POOL_Z], 52);
  k.add(new THREE.CircleGeometry(1.8, 40), '#2c5f74', [0, 0.1, POOL_Z], [-Math.PI / 2, 0, 0]);
  m.add(new THREE.TorusGeometry(1.96, 0.02, 6, 60), '#c9993f', [0, 0.28, POOL_Z], [Math.PI / 2, 0, 0]);

  // the cheque's board, bands and gilt brackets
  k.at([0, 3.45, 17.82], BACK, () => { k.box(5.4, 2.5, 0.14, '#fbfaf4'); k.box(5.402, 0.56, 0.146, '#1d2fb4', [0, 0.97, 0]); k.box(5.402, 0.34, 0.146, '#1d2fb4', [0, -1.08, 0]); k.box(2.3, 0.02, 0.006, '#55586a', [1.25, -0.62, 0.073]); k.tube([[0.95, -0.55, 0.075], [1, -0.38, 0.075], [1.06, -0.58, 0.075], [1.15, -0.42, 0.075], [1.3, -0.56, 0.075], [1.7, -0.48, 0.075]], 0.012, '#23338f', 20, 0.6, 4); });
  m.at([0, 3.45, 17.82], BACK, () => { for (const x of [-1.8, 1.8]) { m.box(0.16, 0.34, 0.24, '#c9993f', [x, -1.34, 0]); m.ball(0.09, '#d3a548', [x, -1.54, 0.04]); } m.at([0, 1.78, 0.02], [0, 0, 0], () => wreath(m, 0.42)); });

  // laurels over the winners' photographs, red banners between them
  for (const [side, z] of [[1, 4.6], [1, 12.6], [-1, 4.6], [-1, 11.2]] as const) m.at([side * 6.9, 4.5, z], side > 0 ? LEFT : RIGHT, () => wreath(m, 0.36));
  for (const [side, z] of [[1, 8.6], [1, 15.8], [-1, 7.9], [-1, 14.8]] as const) {
    k.at([side * 6.93, 4.4, z], side > 0 ? LEFT : RIGHT, () => { k.slab([[-0.45, 0], [-0.45, -2.9], [0, -2.5], [0.45, -2.9], [0.45, 0]], 0.02, '#8f2f24'); for (const x of [-0.39, 0.39]) k.box(0.03, 2.6, 0.026, '#d3a548', [x, -1.3, 0]); });
    m.at([side * 6.93, 4.4, z], side > 0 ? LEFT : RIGHT, () => { m.cyl(0.03, 0.03, 1.1, '#c9993f', [0, 0, 0.02], [0, 0, Math.PI / 2]); for (const x of [-0.57, 0.57]) m.ball(0.055, '#d3a548', [x, 0, 0.02], undefined, undefined, 8); m.at([0, -1.1, 0.02], [0, 0, 0], () => star(m, 0.24)); });
  }
}
function star(k: Kit, r: number, color = '#d3a548', p?: V3) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  k.slab(pts, r * 0.25, color, p);
}

/* ── The POTRAZ AI4I trophy: a clear slab with a slanted top, a yellow and a blue glass column, a clear stepped base ── */
function drawGlass(k: Kit) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.27, 0.26], [0.27, 0.26], [0.37, 1.72], [-0.37, 1.44]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.07, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 1 });
  g.translate(0, 0, -0.035); k.add(g, '#fff');
  const step = (w0: number, w1: number, d0: number, d1: number, y: number, h: number) => { const b = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, h, 4, 1).toNonIndexed(); b.rotateY(Math.PI / 4); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (top ? w1 : w0), p.getY(i), p.getZ(i) * (top ? d1 : d0)); } b.computeVertexNormals(); k.add(b, '#fff', [0, y + h / 2, 0]); };
  step(1.1, 0.98, 0.5, 0.42, 0, 0.13); step(0.96, 0.92, 0.38, 0.36, 0.13, 0.13);
}
function drawGems(k: Kit) {
  // columns, cut at a slant, with the darker bands of the real one
  const column = (x0: number, x1: number, h: number, cuts: [number, number, string][], slant: number) => {
    for (const [a, b, c] of cuts) {
      const g = new THREE.CylinderGeometry(0.062, 0.062, (b - a) * h, 18, 1).toNonIndexed(), p = g.attributes.position, mid = ((a + b) / 2) * h;
      for (let i = 0; i < p.count; i++) { const top = b === 1 && p.getY(i) > 0, y = p.getY(i) + mid + (top ? p.getX(i) * slant : 0); p.setXYZ(i, p.getX(i) + x0 + (x1 - x0) * (y / h), y + 0.26, p.getZ(i)); }
      g.computeVertexNormals(); k.add(g, c);
    }
  };
  column(-0.335, -0.4, 0.98, [[0, 0.24, '#e9a90c'], [0.24, 0.5, '#f6c514'], [0.5, 0.56, '#9c8a10'], [0.56, 0.74, '#f0a714'], [0.74, 1, '#f7d32a']], 1.6);
  column(0.335, 0.42, 1.2, [[0, 0.1, '#1a1fa8'], [0.1, 0.28, '#2430e0'], [0.28, 0.33, '#0d1160'], [0.33, 0.46, '#2430e0'], [0.46, 0.51, '#0d1160'], [0.51, 1, '#1c25c4']], -1.6);
  // the green, gold and red ribbon inside the slab
  k.slab([[-0.27, 0.29], [-0.27, 0.42], [-0.335, 1.06], [-0.2, 0.98], [-0.12, 0.62], [-0.13, 0.29]], 0.012, '#2f9a3c', [0, 0, 0]);
  k.slab([[-0.13, 0.29], [-0.12, 0.62], [-0.2, 0.98], [-0.13, 0.92], [-0.03, 0.55], [-0.02, 0.29]], 0.012, '#f0c01c', [0, 0, 0]);
  k.slab([[-0.02, 0.29], [-0.03, 0.55], [-0.13, 0.92], [-0.06, 0.8], [0.07, 0.44], [0.1, 0.29]], 0.012, '#d2371f', [0, 0, 0]);
  // bright cut edges, so the clear glass reads from across the hall
  for (const z of [-0.05, 0.05]) { k.rod([-0.27, 0.27, z], [-0.38, 1.45, z], 0.006, '#e9fbff', 4); k.rod([0.27, 0.27, z], [0.385, 1.73, z], 0.006, '#e9fbff', 4); k.rod([-0.38, 1.45, z], [0.385, 1.73, z], 0.008, '#ffffff', 4); }
  for (const [w, d, y] of [[0.55, 0.25, 0.005], [0.49, 0.21, 0.13], [0.46, 0.18, 0.26]]) for (const s of [-1, 1]) { k.rod([-w, y, s * d], [w, y, s * d], 0.006, '#e9fbff', 4); k.rod([s * w, y, -d], [s * w, y, d], 0.006, '#e9fbff', 4); }
}
const ENGRAVING = [
  { text: 'POTRAZ', size: 0.72, font: 'display' as const, color: '#c98f14', gap: 0 }, { text: 'Innovation Drive', size: 0.42, color: '#ffffff' },
  { text: 'AI4I', size: 1.75, font: 'display' as const, color: '#ffffff', gap: 0 }, { text: 'Challenge 2026', size: 0.58, font: 'display' as const, color: '#ffffff', gap: 0.5 },
  { text: 'CHAMPION', size: 0.8, font: 'display' as const, color: '#b39bff', gap: 0.05 }, { text: '★ ★ ★ ★ ★', size: 0.6, color: '#e0a21f' },
  { text: 'For Outstanding Innovation and Excellence in Artificial Intelligence', size: 0.42, italic: true, color: '#ffffff', gap: 0.4 },
  { text: 'Nyanga, Zimbabwe', size: 0.42, color: '#e0a21f', gap: 0 }, { text: '31 July 2026', size: 0.42, color: '#e0a21f' },
];
function Trophy() {
  const clear = useKit(drawGlass), gems = useKit(drawGems), ref = useRef<THREE.Group>(null), reduced = useReduced();
  useFrame((_, dt) => { if (!reduced && ref.current) ref.current.rotation.y += Math.min(dt, 0.1) * 0.28; });
  return (
    <group ref={ref} position={[0, 1.14, 0]} rotation={[0, Math.PI - 0.3, 0]} scale={1.1}>
      <mesh geometry={gems} material={metal()} />
      <mesh geometry={clear} material={glass('#1f4152', 0.74)} renderOrder={-1} />
      <TextPanel width={0.5} height={1.02} position={[0.01, 0.86, 0.062]} background={null} res={900} lines={ENGRAVING} />
      <TextPanel width={0.5} height={1.02} position={[0, 0.86, -0.062]} rotation={BACK} background={null} res={900} lines={ENGRAVING} />
    </group>
  );
}

/* ── The Swimming Elephants ── */
function elephant(k: Kit, dressed: boolean) { // faces +x, water surface at y = 0
  const B = '#a07440', D = '#7d5830', L = '#b98a50';
  k.ball(0.4, B, [0, 0.06, 0], [1.3, 0.92, 0.9], undefined, 20); k.ball(0.27, B, [0.5, 0.26, 0], [1, 1.02, 0.94], undefined, 18); k.ball(0.17, L, [0.53, 0.43, 0], [1, 0.7, 1.05], undefined, 14);
  for (const s of [-1, 1]) {
    k.ball(0.26, D, [0.36, 0.28, s * 0.3], [0.8, 1, 0.13], [s * 0.35, s * -0.75, 0], 16); k.ball(0.2, L, [0.375, 0.28, s * 0.315], [0.8, 1, 0.12], [s * 0.35, s * -0.75, 0], 14);
    k.ball(0.036, '#17100a', [0.715, 0.33, s * 0.135], undefined, undefined, 10); k.ball(0.012, '#fff6e0', [0.742, 0.345, s * 0.14], undefined, undefined, 6);
    k.tube([[0.66, 0.13, s * 0.12], [0.82, 0.06, s * 0.17], [0.96, 0.14, s * 0.16]], 0.034, '#f6ecd2', 9, 0.25);
  }
  k.tube([[0.66, 0.2, 0], [0.86, 0.12, 0], [1, 0.2, 0], [1.03, 0.42, 0], [0.99, 0.62, 0], [1.08, 0.76, 0]], 0.095, B, 26, 0.5, 9);
  k.tube([[0.56, 0.02, 0], [0.7, 0.02, 0], [0.76, 0.07, 0]], 0.06, D, 6, 0.4);
  k.tube([[-0.5, 0.16, 0], [-0.62, 0.22, 0.01], [-0.73, 0.14, 0.03], [-0.77, 0.03, 0.05]], 0.022, D, 10, 0.7, 5); k.ball(0.035, '#3a2412', [-0.77, 0.01, 0.05], undefined, undefined, 6);
  if (dressed) for (let i = 0; i < 10; i++) k.at([-0.08, 0.05, 0], [0, (i / 10) * Math.PI * 2, 0], () => k.add(new THREE.TorusGeometry(0.5, 0.095, 8, 5, Math.PI / 5), i % 2 ? '#f8efe0' : '#d2371f', undefined, [Math.PI / 2, 0, 0])); // a swimming ring
  else { for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.06, 0.018, 7, 16), '#2f7fc4', [0.735, 0.335, s * 0.14], [0, Math.PI / 2 - s * 0.5, 0]); } k.rod([0.77, 0.35, -0.09], [0.77, 0.35, 0.09], 0.012, '#2f7fc4'); k.add(new THREE.TorusGeometry(0.265, 0.014, 5, 28), '#1d2f5a', [0.5, 0.32, 0], [Math.PI / 2, 0.06, 0]); } // goggles
}
const SWIM_R = 0.98;
function drawPair(k: Kit) { k.at([0, 0, SWIM_R], [0, 0, 0], () => elephant(k, true)); k.at([0, 0, -SWIM_R], [0, Math.PI, 0], () => elephant(k, false)); }
function drawLeg(k: Kit) { k.cyl(0.105, 0.115, 0.34, '#8d6536', [0, -0.15, 0], undefined, 12); for (const z of [-0.055, 0, 0.055]) k.ball(0.026, '#f0e2c2', [0.1, -0.29, z], undefined, undefined, 6); }
const HIPS: [number, number][] = [[0.3, 0.2], [0.3, -0.2], [-0.32, 0.2], [-0.32, -0.2]];
const DROPS = 20;

function Elephants() {
  const pair = useKit(drawPair), leg = useKit(drawLeg), reduced = useReduced();
  const swim = useRef<THREE.Group>(null), rock = useRef<THREE.Group>(null), legs = useRef<THREE.InstancedMesh>(null), drops = useRef<THREE.InstancedMesh>(null);
  const own = useMemo(() => ({
    o: new THREE.Object3D(), drop: new THREE.IcosahedronGeometry(0.026, 0),
    legMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.45, emissive: '#3a2408', emissiveIntensity: 0.35 }),
    dropMat: new THREE.MeshStandardMaterial({ color: '#d7eef2', emissive: '#6fa5b2', emissiveIntensity: 0.4, roughness: 0.2 }),
  }), []);
  useEffect(() => () => { own.drop.dispose(); own.legMat.dispose(); own.dropMat.dispose(); }, [own]);
  const pool = water('pool', '#5b9fb0', 2, 2, 0.72);
  useFrame(({ clock }) => {
    const t = reduced ? 1.3 : clock.elapsedTime, { o } = own;
    if (swim.current) swim.current.rotation.y = t * 0.22;
    if (rock.current) { rock.current.rotation.x = Math.sin(t * 1.5) * 0.045; rock.current.position.y = POOL_Y + 0.02; }
    pool.map!.offset.set((t * 0.02) % 1, Math.sin(t * 0.4) * 0.04);
    for (let e = 0; e < 2; e++) {
      const s = e ? -1 : 1;
      for (let i = 0; i < 4; i++) { // diagonal pairs paddle together
        const a = Math.sin(t * 3 + (i === 1 || i === 2 ? Math.PI : 0) + e);
        o.position.set(s * (HIPS[i][0] + a * 0.06), -0.12, s * (SWIM_R + HIPS[i][1])); o.rotation.set(0, e ? Math.PI : 0, a * 0.65, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); legs.current?.setMatrixAt(e * 4 + i, o.matrix);
      }
      for (let i = 0; i < DROPS / 2; i++) { // a little fountain from each trunk
        const p = (t * 0.8 + (i * 2) / DROPS + e * 0.3) % 1, w = ((i * 7) % 5) / 5 - 0.4;
        o.position.set(s * (1.08 + p * 0.28), 0.78 + p * 0.75 - p * p * 1.5, s * (SWIM_R - p * (0.42 + w * 0.2))); o.rotation.set(0, 0, 0); o.scale.setScalar(0.6 + p * 0.7); o.updateMatrix(); drops.current?.setMatrixAt(e * (DROPS / 2) + i, o.matrix);
      }
    }
    if (legs.current) legs.current.instanceMatrix.needsUpdate = true;
    if (drops.current) drops.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <group ref={swim}>
        <group ref={rock} position={[0, POOL_Y, 0]}>
          <mesh geometry={pair} material={metal()} />
          <instancedMesh ref={legs} args={[leg, own.legMat, 8]} frustumCulled={false} />
          <instancedMesh ref={drops} args={[own.drop, own.dropMat, DROPS]} frustumCulled={false} />
        </group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, POOL_Y, 0]} material={pool}><circleGeometry args={[1.79, 44]} /></mesh>
      <Hit size={[3.2, 1.3, 3.2]} position={[0, 0.7, 0]} />
    </group>
  );
}

const BARS = 9;
/** The stall speaks: sound bars above the awning. */
function VoiceWave() {
  const ref = useRef<THREE.InstancedMesh>(null), reduced = useReduced();
  const own = useMemo(() => ({ o: new THREE.Object3D(), geo: new THREE.CapsuleGeometry(0.016, 0.1, 3, 8), mat: new THREE.MeshStandardMaterial({ color: '#4fb0c8', emissive: '#2f9ab5', emissiveIntensity: 1 }) }), []);
  useEffect(() => () => { own.geo.dispose(); own.mat.dispose(); }, [own]);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return; const t = reduced ? 0.8 : clock.elapsedTime;
    for (let i = 0; i < BARS; i++) { const mid = 1 - Math.abs(i - (BARS - 1) / 2) / BARS; own.o.position.set((i - (BARS - 1) / 2) * 0.055, 0.84, 0.02); own.o.scale.set(1, 0.35 + mid * 1.5 * (0.35 + 0.65 * Math.abs(Math.sin(t * 2.6 + i * 1.1) * Math.sin(t * 1.3 + i * 0.5))), 1); own.o.updateMatrix(); m.setMatrixAt(i, own.o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[own.geo, own.mat, BARS]} frustumCulled={false} />;
}

const P = {
  trophy: { kicker: 'Champion', title: 'POTRAZ AI4I Challenge 2026', body: 'I won the POTRAZ AI4I Challenge on 31 July 2026 in Nyanga, Zimbabwe. The trophy is engraved “For Outstanding Innovation and Excellence in Artificial Intelligence”. This is a model of the real one, with its yellow and blue glass columns.', image: '/photos/ai4i-trophy.webp', credit: 'The real trophy' },
  cheque: { kicker: '3rd place, US$3,000', title: 'Econet E-Novate 2026', body: 'Our team, Swimming Elephants, took third place in the University Category of the Econet E-Novate Hackathon, and this cheque for three thousand United States dollars. The final was on 9 December 2026, and our entry was MusikaAI.', image: '/photos/econet-prize.webp', credit: 'Econet E-Novate Expo, 9 December 2026' },
  elephants: { kicker: 'The team', title: 'Swimming Elephants', body: 'Swimming Elephants is the team name written on the cheque. We went through all three stages of Econet E-Novate 2026 together: Hallucination Hunt, Untouched and MusikaAI.' },
  econet: { kicker: '3rd place, US$3,000', title: 'Econet E-Novate 2026', body: 'This is the moment the cheque was handed over, in the University Category. We reached the final with MusikaAI, a voice-powered store where AI agents negotiate on behalf of humans. Afterwards I went back on stage to talk about it.' },
  ai4i: { kicker: 'Champion', title: 'POTRAZ AI4I Challenge 2026', body: 'This photo is from the POTRAZ AI4I Challenge stage. I was named Champion in Nyanga on 31 July 2026, for outstanding innovation and excellence in AI.' },
  cassava: { kicker: '3rd prize', title: 'Cassava AI Hackathon', body: 'I won third prize with a teammate at Deep Learning Indaba 2026 in Lagos, Nigeria. It was a week with Africa’s machine learning community, and I came home with a TPU Sprint badge as well.' },
  isef: { kicker: 'Finalist for Zimbabwe', title: 'Regeneron ISEF 2023', body: 'I presented an AI last-minute flood forecasting and warning gadget at the world’s largest pre-college science fair. You can see the gadget at work in the Origins room.' },
} satisfies Record<string, Panel>;
const STAGES: Panel[] = econet.stages.map((s) => ({ kicker: `Econet E-Novate 2026 · ${s.n}`, title: s.title, body: s.note, href: s.repo, hrefLabel: 'See the code' }));

export const obstacles: Obstacle[] = [[0, TROPHY_Z, 1.1], [0, POOL_Z, 2.1], ...PLINTHS.map(({ z }): Obstacle => [PLINTH_X, z, 0.55])];

export default function Victories() {
  return (
    <group>
      <Sculpture draw={drawHall} stone={marble()} />
      <Exhibit id="victories/trophy" label="Read about the AI4I trophy" panel={P.trophy} radius={3} position={[0, 0, TROPHY_Z]}>
        <Trophy /><Hit size={[1.3, 3, 1.3]} position={[0, 1.5, 0]} />
      </Exhibit>
      <Exhibit id="victories/elephants" label="Meet the Swimming Elephants" panel={P.elephants} radius={3.4} position={[0, 0, POOL_Z]}><Elephants /></Exhibit>
      <Exhibit id="victories/cheque" label="Read the cheque" panel={P.cheque} radius={3} anchor={[0, -1.85, 1.2]} position={[0, 3.45, 17.82]} rotation={BACK}>
        <TextPanel width={5.1} height={0.46} position={[0, 0.97, 0.08]} background="#1d2fb4" ink="#ffffff" lines={[{ text: 'Econet E-Novate Expo · Hackathon 2026', size: 6, font: 'display', gap: 0 }]} />
        <TextPanel width={3.3} height={1.5} position={[-0.9, -0.08, 0.08]} background="#fbfaf4" ink="#26305e" align="left" lines={[{ text: 'PAY TO THE ORDER OF', size: 0.75, gap: 0 }, { text: 'Swimming Elephants', size: 2.9, font: 'hand', color: '#23338f', gap: 0.2 }, { text: 'Three Thousand United States Dollars only', size: 1.05, gap: 0.5 }, { text: 'University Category, Hackathon 2026', size: 0.85, gap: 0 }]} />
        <TextPanel width={1.65} height={0.5} position={[1.7, 0.16, 0.08]} background="#d9362a" ink="#ffffff" lines={[{ text: 'US$3,000', size: 7, font: 'display', gap: 0 }]} />
        <Hit size={[5.4, 2.5, 0.12]} />
      </Exhibit>
      {STAGES.map((panel, i) => (
        <Exhibit key={panel.title} id={`victories/stage-${i + 1}`} label={`Open ${panel.title}`} panel={panel} radius={2.4} position={[PLINTH_X, 0, PLINTHS[i].z]} rotation={LEFT}>
          <Hit size={[0.85, PLINTHS[i].h + 0.9, 0.85]} position={[0, (PLINTHS[i].h + 0.9) / 2, 0]} />
          <TextPanel width={0.62} height={0.42} position={[0, PLINTHS[i].h - 0.38, 0.35]} res={512} background="#f3e9d2" lines={[{ text: econet.stages[i].n, size: 1.9, color: '#8f2f24' }, { text: panel.title, size: 2.3, font: 'display', gap: 0 }]} />
          {i === 2 && <group position={[0, PLINTHS[i].h, 0]}><VoiceWave /></group>}
        </Exhibit>
      ))}
      <Photo id="victories/econet" name="econet-prize" label="Econet E-Novate 2026" caption="Econet E-Novate · 3rd place" panel={P.econet} position={[6.9, 2.6, 4.6]} rotation={LEFT} maxW={2.9} />
      <Photo id="victories/ai4i" name="ai4i-stage" label="AI4I Challenge, Champion" caption="POTRAZ AI4I · Champion" panel={P.ai4i} position={[6.9, 2.6, 12.6]} rotation={LEFT} maxH={2.4} />
      <Photo id="victories/cassava" name="cassava-prize" label="Cassava AI Hackathon" caption="Cassava AI Hackathon · 3rd prize" panel={P.cassava} position={[-6.9, 2.6, 4.6]} rotation={RIGHT} maxH={2.4} />
      <Photo id="victories/isef" name="isef-poster" label="Regeneron ISEF 2023" caption="Regeneron ISEF 2023 · finalist" panel={P.isef} position={[-6.9, 2.6, 11.2]} rotation={RIGHT} maxH={2.4} />
    </group>
  );
}
