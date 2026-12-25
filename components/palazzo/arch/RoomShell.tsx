'use client';
import { useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { ROOM, bayTransform, type Bay } from '../layout';
import { chequer, flat, glow, gold, marble, travertinePlain } from '../shared/materials';
import { DOOR_ARCH, Mason, archBand, archWall, onVault, place, useGeos, vaultRib, type P2, type V3 } from './Door';

const HW = ROOM.W / 2, D = ROOM.DEPTH, SPRING = 5, RISE = ROOM.H - SPRING, SEG = 32;
const EYE_Y = 6.45, EYE_R = 0.95; // the oculus in the back wall
/** Vault profile from -x to +x. Walls are cut to this same polyline, so there is no crack along the curve. */
const profile: P2[] = Array.from({ length: SEG + 1 }, (_, i) => { const t = Math.PI * (1 - i / SEG); return [HW * Math.cos(t), SPRING + RISE * Math.sin(t)]; });

export function buildShell() {
  const floor = new Mason(), walls = new Mason(), vault = new Mason(), trim = new Mason(), gilt = new Mason(), light = new Mason();
  floor.quad([[-HW, 0, 0], [HW, 0, 0], [HW, 0, D], [-HW, 0, D]], [[-HW / 2, 0], [HW / 2, 0], [HW / 2, D / 2], [-HW / 2, D / 2]], [0, 1, 0]);

  walls.both = vault.both = true; // seen from inside, opaque from outside
  for (const s of [-1, 1]) walls.quad([[s * HW, 0, 0], [s * HW, 0, D], [s * HW, SPRING, D], [s * HW, SPRING, 0]], [[0, 0], [D / 4, 0], [D / 4, SPRING / 4], [0, SPRING / 4]], [-s, 0, 0]);
  archWall(walls, { x0: -HW, x1: HW, step: 2, y0: 0, top: profile, arches: [DOOR_ARCH], map: (x, y) => [x, y, 0], normal: () => [0, 0, 1] });
  archWall(walls, { x0: -HW, x1: HW, step: 14, y0: 0, top: SPRING, arches: [], map: (x, y) => [x, y, D], normal: () => [0, 0, -1] });
  archWall(vault, { x0: -HW, x1: HW, step: 14, y0: SPRING, top: profile, arches: [], map: (x, y) => [x, y, D], normal: () => [0, 0, -1] });
  const inward = ([x, y]: P2): V3 => { const a = -x / (HW * HW), b = -(y - SPRING) / (RISE * RISE), l = Math.hypot(a, b); return [a / l, b / l, 0]; };
  for (let i = 0; i < SEG; i++) {
    const p = profile[i], q = profile[i + 1], n = inward(p), k = inward(q);
    vault.quad([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], D], [p[0], p[1], D]], [[i / 4, 0], [(i + 1) / 4, 0], [(i + 1) / 4, D / 4], [i / 4, D / 4]], [n[0] + k[0], n[1] + k[1], 0], [n, k, k, n]);
  }

  // coffer ribs: seven across, five along
  const bay = D / 6, along = [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => t * Math.PI);
  for (let i = 0; i <= 6; i++) { const z = Math.min(D - 0.14, Math.max(0.14, i * bay)); vaultRib(trim, HW, RISE, SPRING, 0.13, z - 0.13, z + 0.13, SEG); }
  for (const t of along) trim.add(new THREE.BoxGeometry(0.2, 0.1, D), onVault(HW, RISE, SPRING, t, 0.04, D / 2));
  const cells = [0.1, ...along.slice(1).map((t, i) => (t + along[i]) / 2 / Math.PI), 0.9];
  for (let i = 0; i < 6; i++) for (const c of cells) gilt.add(new THREE.ConeGeometry(0.17, 0.09, 8), onVault(HW, RISE, SPRING, c * Math.PI, 0.045, (i + 0.5) * bay));

  // cornice and skirting; the front ones stop either side of the door surround
  for (const s of [-1, 1]) {
    for (const [h, d, y] of [[0.16, 0.24, 5], [0.14, 0.13, 4.85], [0.3, 0.07, 0.15], [0.05, 0.1, 0.325]]) {
      trim.box(d, h, D, s * (HW - d / 2), y, D / 2);
      const from = DOOR_ARCH.r + 0.36, w = HW - from; trim.box(w, h, d, s * (from + w / 2), y, d / 2);
    }
    gilt.box(0.03, 0.035, D, s * (HW - 0.145), 4.86, D / 2);
  }
  for (const [h, d, y] of [[0.16, 0.24, 5], [0.14, 0.13, 4.85], [0.3, 0.07, 0.15], [0.05, 0.1, 0.325]]) trim.box(ROOM.W, h, d, 0, y, D - d / 2);
  archBand(trim, DOOR_ARCH, 0.36, 0.1, 0, true);
  trim.box(0.42, 0.62, 0.17, 0, 5.8, 0.085);

  light.add(new THREE.CircleGeometry(EYE_R, 32), place(0, EYE_Y, D - 0.03, 0, Math.PI));
  trim.add(new THREE.TorusGeometry(EYE_R + 0.1, 0.13, 8, 36), place(0, EYE_Y, D - 0.03));
  gilt.add(new THREE.TorusGeometry(EYE_R - 0.04, 0.035, 6, 36), place(0, EYE_Y, D - 0.08)).add(new THREE.TorusGeometry(0.3, 0.025, 6, 20), place(0, EYE_Y, D - 0.06));
  for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; gilt.box(0.62, 0.035, 0.04, Math.cos(t) * 0.61, EYE_Y + Math.sin(t) * 0.61, D - 0.06, t); }
  return { floor: floor.build(), walls: walls.build(), vault: vault.build(), trim: trim.build(), gilt: gilt.build(), light: light.build() };
}

/** The empty room: put exhibits inside as children, in the room local frame (see layout.ts). Six draw calls. */
export default function RoomShell({ bay, lit, children }: { bay: Bay; lit: boolean; children?: ReactNode }) {
  const g = useGeos(buildShell);
  const tint = useMemo(() => `#${new THREE.Color(bay.accent).lerp(new THREE.Color('#e6d3a8'), 0.18).getHexString()}`, [bay.accent]);
  return (
    <group {...bayTransform(bay.bay)}>
      <mesh geometry={g.floor} material={chequer(1, 1, ...bay.floor)} />
      <mesh geometry={g.walls} material={travertinePlain()} />
      <mesh geometry={g.vault} material={flat(tint)} />
      <mesh geometry={g.trim} material={marble()} />
      <mesh geometry={g.gilt} material={gold()} />
      <mesh geometry={g.light} material={glow('#ffdf9f', 1)} />
      {lit && <pointLight position={[0, 5.4, 9]} color="#ffd9a3" intensity={75} distance={28} decay={1.7} />}
      {children}
    </group>
  );
}
