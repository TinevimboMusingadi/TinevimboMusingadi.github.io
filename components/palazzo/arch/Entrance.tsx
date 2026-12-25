'use client';
import { useRef } from 'react';
import * as THREE from 'three';
import { ARENA_R, ENTRANCE, FACADE, GATE_Z } from '../layout';
import { toggleDoor, usePalazzo } from '../store';
import { chequer, glow, marble, travertine } from '../shared/materials';
import Exhibit from '../shared/Exhibit';
import { BRONZE, GILT, Mason, archBand, archReveal, metals, onVault, passageFloor, place, useGeos, useSwing, vaultRib, type Arch, type V3 } from './Door';

const R = ENTRANCE.W / 2, SPRING = ENTRANCE.H - R, END = FACADE.OUTER + 0.5, SKIN = 0.45;
export const ENTRANCE_ARCH: Arch = { c: 0, r: R, base: 0, spring: SPRING, seg: 24 };
/** Where the corridor lining and its surround begin, just proud of the arena wall. */
export const ENTRANCE_LIP = ARENA_R - 0.4;
const PIERS = [20.4, 23.8, 27.2, 30.6, 34, 37.4];
const HINGE = 2.74, LEAF_H = SPRING - 0.08;

function gateLeaf(side: 1 | -1) {
  const m = new Mason(true), w = HINGE - 0.015, x = (v: number) => -side * v;
  m.paint(BRONZE);
  for (const v of [0.06, w - 0.06]) m.box(0.12, LEAF_H, 0.09, x(v), LEAF_H / 2 + 0.03, 0);
  for (const y of [0.12, 1.42, 1.7, LEAF_H - 0.05]) m.box(w, 0.13, 0.085, x(w / 2), y, 0);
  m.box(w - 0.1, 1.3, 0.04, x(w / 2), 0.75, 0); // solid lower half, open bars above
  for (let i = 1; i < 14; i++) m.add(new THREE.CylinderGeometry(0.022, 0.022, LEAF_H - 1.75, 6, 1, true), place(x((w * i) / 14), (LEAF_H + 1.75) / 2, 0));
  m.paint(GILT);
  for (const c of [0.27, 0.73]) for (const s of [-1, 1]) {
    m.add(new THREE.TorusGeometry(0.4, 0.03, 6, 28), place(x(w * c), 0.77, s * 0.03));
    for (let k = 0; k < 4; k++) m.box(0.78, 0.03, 0.03, x(w * c), 0.77, s * 0.03, (k * Math.PI) / 4);
    m.add(new THREE.SphereGeometry(0.1, 10, 6), place(x(w * c), 0.77, s * 0.04));
  }
  for (let i = 1; i < 14; i++) m.add(new THREE.OctahedronGeometry(0.055), place(x((w * i) / 14), i % 2 ? 2.7 : 3.1, 0).scale(new THREE.Vector3(0.8, 1.7, 0.8)));
  for (const s of [-1, 1]) m.add(new THREE.TorusGeometry(0.13, 0.022, 6, 18), place(x(w - 0.14), 1.44, s * 0.08)).add(new THREE.SphereGeometry(0.06, 8, 6), place(x(w - 0.14), 1.57, s * 0.05));
  return m.build();
}

export function buildEntrance() {
  const floor = new Mason(), stone = new Mason(), trim = new Mason(), metal = new Mason(true), lamps = new Mason(), tymp = new Mason(true);
  const L = END - ENTRANCE_LIP, mid = (END + ENTRANCE_LIP) / 2;
  const z = (d: number) => (x: number, y: number): V3 => [x, y, d];
  passageFloor(floor, R, END, 0.01, 2);
  archReveal(stone, ENTRANCE_ARCH, z(ENTRANCE_LIP), z(END), true);
  // outer skin: same profile, offset, facing away from the corridor
  archBand(stone, ENTRANCE_ARCH, SKIN, END, ARENA_R + 0.6);

  // pilasters, skirting, impost
  for (const s of [-1, 1]) {
    for (const [h, d, y] of [[0.4, 0.08, 0.2], [0.06, 0.12, 0.43], [0.16, 0.16, SPRING - 0.02], [0.1, 0.09, SPRING - 0.15]]) {
      trim.box(d, h, L - 0.02, s * (R - d / 2), y, mid);
    }
    for (const p of PIERS) {
      trim.box(0.18, SPRING, 0.6, s * (R - 0.09), SPRING / 2, p).box(0.26, 0.5, 0.74, s * (R - 0.13), 0.25, p).box(0.26, 0.2, 0.74, s * (R - 0.13), SPRING - 0.06, p).box(0.22, 0.1, 0.66, s * (R - 0.11), SPRING - 0.3, p);
      metal.paint(BRONZE).box(0.05, 0.5, 0.16, s * (R - 0.2), 2.6, p).box(0.26, 0.04, 0.04, s * (R - 0.33), 2.66, p);
      metal.add(new THREE.CylinderGeometry(0.13, 0.05, 0.12, 10), place(s * (R - 0.44), 2.72, p));
      metal.paint(GILT).add(new THREE.ConeGeometry(0.1, 0.14, 8), place(s * (R - 0.44), 3.1, p));
      lamps.add(new THREE.SphereGeometry(0.14, 12, 8), place(s * (R - 0.44), 2.9, p));
    }
  }
  // coffered vault: ribs over every pilaster and halfway between, seven long ribs, a gilt rosette in each coffer
  const step = 1.7, ribs: number[] = []; for (let p = PIERS[0] - step; p < END - 0.3; p += step) ribs.push(p);
  ribs.forEach((p, i) => { const h = i % 2 ? 0.3 : 0.13; vaultRib(trim, R, R, SPRING, i % 2 ? 0.17 : 0.12, p - h, p + h, 24); });
  for (let k = 1; k <= 7; k++) trim.add(new THREE.BoxGeometry(0.16, 0.1, L - 0.05), onVault(R, R, SPRING, (k * Math.PI) / 8, 0.05, mid));
  metal.paint(GILT);
  for (let i = 0; i + 1 < ribs.length; i++) for (let k = 0; k < 8; k++) metal.add(new THREE.ConeGeometry(0.13, 0.08, 6), onVault(R, R, SPRING, ((k + 0.5) * Math.PI) / 8, 0.04, (ribs[i] + ribs[i + 1]) / 2));

  // gate frame and the fixed sunburst above it
  tymp.paint(BRONZE);
  for (const s of [-1, 1]) tymp.box(R - HINGE - 0.06, SPRING, 0.2, s * (R - (R - HINGE - 0.06) / 2), SPRING / 2, 0);
  tymp.box(R * 2, 0.22, 0.2, 0, SPRING + 0.08, 0).add(new THREE.TorusGeometry(R - 0.12, 0.1, 6, 32, Math.PI), place(0, SPRING, 0)).add(new THREE.TorusGeometry(1.7, 0.05, 6, 28, Math.PI), place(0, SPRING + 0.1, 0));
  for (let i = 1; i < 20; i++) { const t = (Math.PI * i) / 20; tymp.box(2.15, 0.04, 0.04, Math.cos(t) * 1.75, SPRING + 0.1 + Math.sin(t) * 1.7, 0, t); }
  tymp.paint(GILT).add(new THREE.SphereGeometry(0.7, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), place(0, SPRING + 0.18, 0).scale(new THREE.Vector3(1, 1, 0.22)));
  for (let i = 1; i < 20; i++) { const t = (Math.PI * i) / 20; tymp.add(new THREE.OctahedronGeometry(0.08), place(Math.cos(t) * 1.7, SPRING + 0.1 + Math.sin(t) * 1.7, 0)); }
  return { floor: floor.build(), stone: stone.build(), trim: trim.build(), metal: metal.build(), lamps: lamps.build(), tymp: tymp.build(), plus: gateLeaf(1), minus: gateLeaf(-1) };
}

export default function Entrance() {
  const g = useGeos(buildEntrance);
  const open = usePalazzo((s) => s.open.has('gate'));
  const plus = useRef<THREE.Group>(null), minus = useRef<THREE.Group>(null);
  useSwing('gate', plus, minus, (-88 * Math.PI) / 180, 3); // negative: the leaves swing in, towards the arena
  return (
    <group>
      <mesh geometry={g.floor} material={chequer()} />
      <mesh geometry={g.stone} material={travertine()} />
      <mesh geometry={g.trim} material={marble()} />
      <mesh geometry={g.metal} material={metals()} />
      <mesh geometry={g.lamps} material={glow('#ffcf87', 1.6)} />
      <Exhibit id="gate" label={open ? 'Close the bronze gate' : 'Open the bronze gate'} radius={6} position={[0, 0, GATE_Z]} onUse={() => toggleDoor('gate')}>
        <mesh geometry={g.tymp} material={metals()} />
        <group ref={plus} position={[HINGE, 0, 0]}><mesh geometry={g.plus} material={metals()} /></group>
        <group ref={minus} position={[-HINGE, 0, 0]}><mesh geometry={g.minus} material={metals()} /></group>
      </Exhibit>
    </group>
  );
}
