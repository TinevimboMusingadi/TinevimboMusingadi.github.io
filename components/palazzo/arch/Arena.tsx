'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ARENA_R, ROOM_R, STATUE_R, bayAngle, bayTransform, bays } from '../layout';
import { bronze, flat, glow, gold, marble, travertine, travertinePlain } from '../shared/materials';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { BRONZE, DOOR_ARCH, DOOR_LIP, GILT, Mason, archBand, archReveal, archWall, metals, place, reducedMotion, useGeos, type Arch, type P2, type V3 } from './Door';
import { ENTRANCE_ARCH, ENTRANCE_LIP } from './Entrance';

const TAU = Math.PI * 2, HALF = Math.PI / 8; // half a bay
const T1 = 8.4, T2 = 13.4, T3 = 17.2; // tops of the three tiers
const BACK = 19.3; // back of the upper niches: in front of the rooms, which start at r = 20
const PITCH = TAU / 32;
const PANEL_R = ARENA_R - 0.08; // flat painting niches, just clear of the curve they span

/* ------------------------------------------------------------------ the wall */

/** Sweep an (r, y) profile round the axis. Listed bottom to top it faces the arena. */
function ring(m: Mason, profile: P2[], a0 = 0, a1 = TAU, segs = 96) {
  let run = 0;
  for (let k = 1; k < profile.length; k++) {
    const [r0, y0] = profile[k - 1], [r1, y1] = profile[k], nr = -(y1 - y0), ny = r1 - r0, l = Math.hypot(nr, ny);
    for (let i = 0; i < segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs, b = a0 + ((a1 - a0) * (i + 1)) / segs, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
      const na: V3 = [(sa * nr) / l, ny / l, (ca * nr) / l], nb: V3 = [(sb * nr) / l, ny / l, (cb * nr) / l], ua = (a * ARENA_R) / 4, ub = (b * ARENA_R) / 4;
      m.quad([[sa * r0, y0, ca * r0], [sb * r0, y0, cb * r0], [sb * r1, y1, cb * r1], [sa * r1, y1, ca * r1]], [[ua, run / 4], [ub, run / 4], [ub, (run + l) / 4], [ua, (run + l) / 4]], na, [na, nb, nb, na]);
    }
    run += l;
  }
}
function column(h: number, r: number, seg: number) {
  const p: P2[] = [[1.32, 0], [1.32, 0.1], [1.12, 0.16], [1.22, 0.26], [1, 0.34], [1, h * 0.35], [0.86, h - 0.58], [0.98, h - 0.54], [0.86, h - 0.48], [0.94, h - 0.34], [1.3, h - 0.1]];
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x * r, y)), seg);
}

export function buildWall() {
  const wall = new Mason(), stone = new Mason(), trim = new Mason(), shade = new Mason(), niche = new Mason(), gilt = new Mason(), banner = new Mason(true);

  // Tier 1 is drawn bay by bay as a flat elevation pushed back on to the cylinder, so its openings match the straight-sided passages exactly.
  for (const [R, sign] of [[ARENA_R, -1], [ROOM_R, 1]] as const) for (let b = 0; b < 8; b++) {
    wall.turn(bayAngle(b)); const x = R * Math.sin(HALF);
    archWall(wall, { x0: -x, x1: x, step: 0.9, y0: 0, top: sign < 0 ? T1 - 0.7 : T1, arches: [b ? DOOR_ARCH : ENTRANCE_ARCH], map: (u, y) => [u, y, Math.sqrt(R * R - u * u)], normal: (u) => [(sign * u) / R, 0, sign * Math.sqrt(1 - (u * u) / (R * R))], u: (u) => R * Math.asin(u / R) });
  }
  wall.turn();
  const bent = (r: number) => (u: number, y: number): V3 => [Math.sin(u / ARENA_R) * r, y, Math.cos(u / ARENA_R) * r];
  const row = (y0: number, top: number, r: number, base: number, spring: number, seg: number) => {
    const arches: Arch[] = Array.from({ length: 32 }, (_, i) => ({ c: i * PITCH * ARENA_R, r, base, spring, seg }));
    archWall(wall, { x0: -(PITCH * ARENA_R) / 2, x1: (TAU - PITCH / 2) * ARENA_R, step: (PITCH * ARENA_R) / 4, y0, top, arches, map: bent(ARENA_R), normal: (u) => [-Math.sin(u / ARENA_R), 0, -Math.cos(u / ARENA_R)] });
    for (const a of arches) archReveal(stone, a, bent(ARENA_R), bent(BACK));
    ring(shade, [[BACK, y0], [BACK, top]], 0, TAU, 64);
  };
  row(T1, 12.75, 1.15, T1, 10.9, 10);
  row(T2, 16.5, 0.75, 14, 14.95, 8);

  // entablatures, attic top and the outer face
  ring(trim, [[18, 7.45], [17.72, 7.45], [17.72, 7.72], [17.66, 7.72], [17.66, 8.0], [17.4, 8.12], [17.4, 8.3], [17.32, T1], [18, T1], [BACK, T1 + 0.001]]);
  ring(trim, [[18, 12.6], [17.78, 12.6], [17.78, 12.85], [17.72, 12.85], [17.72, 13.05], [17.48, 13.16], [17.48, 13.32], [17.42, T2], [18, T2]]);
  ring(trim, [[18, 16.3], [17.8, 16.3], [17.8, 16.55], [17.74, 16.55], [17.74, 16.75], [17.4, 16.95], [17.4, 17.12], [17.34, T3], [ROOM_R, T3]]);
  ring(wall, [[ROOM_R, T3], [ROOM_R, T1]], 0, TAU, 64);
  ring(gilt, [[17.65, 7.82], [17.63, 7.82], [17.63, 7.88], [17.65, 7.88]]);

  const big = column(6.86, 0.33, 14), small = column(3.05, 0.2, 10);
  const baluster = new THREE.LatheGeometry([[0.07, 0], [0.05, 0.1], [0.095, 0.3], [0.045, 0.58], [0.075, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  for (let b = 0; b < 8; b++) {
    const a = bayAngle(b), arch = b ? DOOR_ARCH : ENTRANCE_ARCH, lip = b ? DOOR_LIP : ENTRANCE_LIP, w = b ? 0.4 : 0.3;
    trim.turn(a); archBand(trim, arch, w, lip, ARENA_R + 0.05);
    trim.box(0.5, b ? 0.66 : 0.5, 0.42, 0, arch.spring + arch.r + (b ? 0.27 : 0.2), lip + 0.13); // keystone
    if (b) trim.box(4.1, 1.24, 0.3, 0, 6.72, 17.85);
    const from = Math.asin((arch.r + w) / ARENA_R);
    for (const s of [-1, 1]) {
      const p = a + s * from, q = a + s * HALF;
      trim.turn(); ring(trim, [[17.82, 0], [17.82, 0.4], [17.9, 0.5], [18, 0.5]], Math.min(p, q), Math.max(p, q), 8);
      for (const u of [3.82, 4.8]) {
        trim.turn(a + (s * u) / ARENA_R);
        trim.box(0.9, 0.52, 0.8, 0, 0.26, 17.7).add(big, place(0, 0.52, 17.7)).box(0.9, 0.12, 0.8, 0, 7.4, 17.7);
        gilt.turn(a + (s * u) / ARENA_R).add(new THREE.TorusGeometry(0.31, 0.03, 5, 16), place(0, 6.86, 17.7, 0, 0, Math.PI / 2));
      }
    }
    // painting niche at the midway angle: a flat 3 x 3.6 m field in an aedicule
    const mid = a + HALF; niche.turn(mid); trim.turn(mid);
    niche.quad([[-1.5, 0.8, PANEL_R], [1.5, 0.8, PANEL_R], [1.5, 4.4, PANEL_R], [-1.5, 4.4, PANEL_R]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, -1]);
    for (const s of [-1, 1]) trim.box(0.16, 3.6, 0.32, s * 1.58, 2.6, 17.88);
    trim.box(3.5, 0.18, 0.44, 0, 0.71, 17.86).box(3.5, 0.24, 0.4, 0, 4.52, 17.86).box(3.7, 0.1, 0.52, 0, 4.69, 17.84);
    const rake = Math.atan2(0.75, 1.85); for (const s of [-1, 1]) trim.box(2.02, 0.13, 0.5, s * 0.93, 5.08, 17.84, -s * rake);
    trim.quad([[-1.7, 4.74, 17.72], [1.7, 4.74, 17.72], [0, 5.42, 17.72], [0, 5.42, 17.72]], [[0, 0], [1, 0], [0.5, 0.3], [0.5, 0.3]], [0, 0, -1]);
    gilt.turn(mid).add(new THREE.SphereGeometry(0.14, 10, 6), place(0, 4.99, 17.7));
  }
  for (let i = 0; i < 32; i++) {
    const pier = (i + 0.5) * PITCH; trim.turn(pier);
    trim.box(0.56, 0.95, 0.42, 0, T1 + 0.47, 17.8).add(small, place(0, T1 + 0.95, 17.78)).box(0.52, 0.2, 0.42, 0, 12.5, 17.8);
    trim.box(0.6, 2.9, 0.16, 0, 14.85, 17.92).box(0.76, 0.16, 0.26, 0, 16.2, 17.9).box(0.76, 0.2, 0.26, 0, 13.5, 17.9);
    trim.box(0.6, 0.5, 0.6, 0, T3 + 0.25, 17.9);
    gilt.turn(pier).add(new THREE.SphereGeometry(0.27, 10, 7), place(0, T3 + 0.76, 17.9));
    trim.turn(i * PITCH).box(2.3, 0.12, 0.26, 0, T1 + 0.94, 18.1).box(2.3, 0.14, 0.24, 0, T1 + 0.07, 18.1);
    for (let k = -2; k <= 2; k++) trim.add(baluster, place(k * 0.42, T1 + 0.14, 18.1));
  }

  // accent banners hang in the arch above each door: a gold-edged swallowtail with a lozenge
  for (const b of bays) {
    banner.turn(bayAngle(b.bay)); gilt.turn(bayAngle(b.bay));
    const W = 0.85, top = 12.3, rows = 10, len = 3.5, z = (y: number) => 17.5 + Math.sin((top - y) * 1.9) * 0.07 * Math.min(1, top - y);
    const strip = (x0: number, x1: number, lift: number, color: string, tail: (x: number) => number) => {
      banner.paint(color);
      for (let i = 0; i < rows; i++) {
        const y = (x: number, k: number) => top - ((len + tail(x)) * k) / rows, c = (x: number, k: number): V3 => [x, y(x, k), z(y(x, k)) - lift];
        banner.quad([c(x0, i), c(x1, i), c(x1, i + 1), c(x0, i + 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, -1]);
      }
    };
    const tail = (x: number) => (Math.abs(x) / W) * 0.55 - 0.3;
    strip(-W, 0, 0, b.accent, tail); strip(0, W, 0, b.accent, tail);
    strip(-W, -W + 0.09, 0.012, GILT, tail); strip(W - 0.09, W, 0.012, GILT, tail);
    banner.paint(GILT);
    for (const [cy, h] of [[11, 0.5], [9.9, 0.24]]) { const f = Math.min(z(cy - h), z(cy + h), z(cy)) - 0.03; banner.quad([[-h * 0.7, cy, f], [0, cy - h, f], [h * 0.7, cy, f], [0, cy + h, f]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, -1]); }
    gilt.add(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 8), place(0, top + 0.02, 17.5, Math.PI / 2));
    for (const s of [-1, 1]) gilt.add(new THREE.SphereGeometry(0.1, 8, 6), place(s * 1.08, top + 0.02, 17.5)).box(0.04, 0.04, 0.6, s * 0.95, top + 0.02, 17.78);
  }
  return { wall: wall.build(), stone: stone.build(), trim: trim.build(), shade: shade.build(), niche: niche.build(), gilt: gilt.build(), banner: banner.build() };
}

/* ------------------------------------------------------------------ the floor */

/** Inlaid marble, drawn from above: canvas right = +x, canvas down = +z (towards the entrance). */
function drawFloor() {
  const S = 2048, C = S / 2, k = C / ARENA_R; const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d')!; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cream = '#e9dcc0', sand = '#cdb387', rust = '#8e4630', lapis = '#3d5468', dark = '#4a3322', gilt = '#b98c3c';
  const disc = (r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(C, C, r * k, 0, TAU); c.fill(); };
  const circle = (r: number, w: number, color: string) => { c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.arc(C, C, r * k, 0, TAU); c.stroke(); };
  const at = (a: number, r: number): P2 => [C + Math.sin(a) * r * k, C + Math.cos(a) * r * k];
  const poly = (pts: P2[], fill: string) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  disc(18, sand); c.fillStyle = sand; c.fillRect(0, 0, S, S);
  // outer border of alternating wedges
  for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, b = ((i + 1) / 96) * TAU; poly([at(a, 17.6), at(b, 17.6), at(b, 16.7), at(a, 16.7)], i % 2 ? rust : cream); }
  circle(17.6, 0.1, dark); circle(16.7, 0.1, dark); circle(16.45, 0.12, gilt);
  // paving in rings of slabs, so there is scale underfoot
  for (let r = 9, j = 0; r < 16.3; r += 1.45, j++) {
    const n = Math.round((TAU * r) / 1.7 / 8) * 8;
    for (let i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * TAU, b = a + TAU / n, e = Math.min(16.35, r + 1.45); poly([at(a, r), at(b, r), at(b, e), at(a, e)], ['#d9c49a', '#d2ba8c', '#dfcca6', '#cbb082'][Math.floor(rnd() * 4)]); }
    circle(r, 0.03, 'rgba(74,51,34,.45)');
  }
  // eight rays, one to each bay
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8, w = 0.07;
    poly([at(a, 16.3), at(a + 0.42, 9.2), at(a, 7.6), at(a - 0.42, 9.2)], cream);
    poly([at(a, 16), at(a, 7.9), at(a - 0.34, 9.35)], i % 2 ? lapis : rust); poly([at(a, 16), at(a, 7.9), at(a + 0.34, 9.35)], i % 2 ? '#6d8494' : '#b57355');
    const [x, y] = at(a + TAU / 16, 13.4); c.fillStyle = cream; c.beginPath(); c.arc(x, y, 1.15 * k, 0, TAU); c.fill(); c.strokeStyle = dark; c.lineWidth = w * k; c.stroke();
    c.fillStyle = i % 2 ? rust : lapis; c.beginPath(); c.arc(x, y, 0.8 * k, 0, TAU); c.fill(); c.strokeStyle = gilt; c.stroke();
  }
  // Vitruvian square and circle, turned square to the visitor
  disc(9, cream); circle(9, 0.16, dark); circle(8.72, 0.08, gilt);
  const q = 6.25 * k; c.fillStyle = '#d8c090'; c.fillRect(C - q, C - q, q * 2, q * 2); c.strokeStyle = dark; c.lineWidth = 0.14 * k; c.strokeRect(C - q, C - q, q * 2, q * 2); c.strokeStyle = gilt; c.lineWidth = 0.06 * k; c.strokeRect(C - q + 0.22 * k, C - q + 0.22 * k, q * 2 - 0.44 * k, q * 2 - 0.44 * k);
  disc(6, '#efe4cc'); circle(6, 0.14, rust); circle(5.72, 0.05, dark);
  for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; poly([at(a - 0.008, 5.7), at(a + 0.008, 5.7), at(a + 0.008, i % 4 ? 5.45 : 5.2), at(a - 0.008, i % 4 ? 5.45 : 5.2)], dark); }
  // compass rose
  for (const [n, off, len, wide, a1, b1] of [[8, TAU / 16, 4.6, 0.2, gilt, '#e0c78c'], [4, TAU / 8, 5.05, 0.3, lapis, '#8a9ca8'], [4, 0, 5.6, 0.36, rust, '#d3a184']] as const)
    for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; poly([at(a, len), at(a - wide, 2.4), [C, C]], a1); poly([at(a, len), at(a + wide, 2.4), [C, C]], b1); }
  disc(2.75, dark); disc(2.62, sand);
  // veining and wear over everything
  for (let i = 0; i < 130; i++) { c.strokeStyle = `rgba(90,66,44,${0.05 + rnd() * 0.1})`; c.lineWidth = 0.8 + rnd() * 2; let x = rnd() * S, y = rnd() * S; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (rnd() - 0.4) * 110; y += (rnd() - 0.5) * 110; c.lineTo(x, y); } c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ------------------------------------------------------------------ the centrepiece */

const PLINTH = 2.1, FEET = 2.62, H = 3.6, CR = 2.2; // figure height = side of the square; CR = radius of the circle
const LAYERS = [[-1.8, 5], [-0.95, 4], [0, 3], [0.95, 4], [1.8, 5]] as const;
/** Network nodes, relative to the figure's feet. The middle layer sits on the body: navel, heart and head. */
const NODES: V3[][] = LAYERS.map(([x, n]) => (n === 3 ? [[0, 2.18, 0.2], [0, 2.75, 0.22], [0, 3.38, 0.24]] : Array.from({ length: n }, (_, i): V3 => [x, 0.35 + (2.9 * i) / (n - 1), -0.2])));

function limb(m: Mason, a: V3, b: V3, radii: number[], depth = 1) {
  const A = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(A), len = dir.length();
  const pts = [new THREE.Vector2(0, 0), ...radii.map((r, i) => new THREE.Vector2(r, (len * (i + 0.15)) / (radii.length - 0.7))), new THREE.Vector2(0, len)];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.add(new THREE.LatheGeometry(pts, 10), new THREE.Matrix4().makeScale(1, 1, depth).multiply(new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1))));
}
export function buildStatue() {
  const plinth = new Mason(), body = new Mason(), frame = new Mason(true), edges = new Mason(), ask = new Mason(), make = new Mason(), heart = new Mason();
  plinth.add(new THREE.LatheGeometry([[2.5, 0], [2.5, 0.2], [2.12, 0.2], [2.12, 0.4], [1.76, 0.4], [1.76, 0.6], [0, 0.6]].flatMap(([x, y]) => [new THREE.Vector2(x, y), new THREE.Vector2(x, y)]).slice(1, -1), 48));
  const oct = (r0: number, r1: number, h: number, y: number) => { const g = new THREE.CylinderGeometry(r1, r0, h, 8, 1).toNonIndexed(); g.computeVertexNormals(); plinth.add(g, place(0, y, 0, 0, Math.PI / 8)); };
  oct(1.52, 1.4, 0.16, 0.68); oct(1.28, 1.28, 1.14, 1.32); oct(1.32, 1.54, 0.12, 1.92); oct(1.54, 1.54, 0.12, 2.04);

  // the figure: feet at y = 0, one pair of arms level (the square), one raised (the circle)
  const sh = 2.92;
  body.add(new THREE.SphereGeometry(0.2, 16, 12), place(0, 3.36, 0.02).scale(new THREE.Vector3(0.82, 1.16, 0.95)));
  limb(body, [0, 2.9, 0], [0, 3.24, 0.01], [0.13, 0.1, 0.1]);
  limb(body, [0, 1.98, 0], [0, 3.08, 0], [0.27, 0.27, 0.33, 0.42, 0.4, 0.2], 0.58);
  limb(body, [0, 1.72, 0], [0, 2.2, 0], [0.24, 0.31, 0.27], 0.66);
  for (const s of [-1, 1]) {
    body.add(new THREE.SphereGeometry(0.16, 10, 8), place(s * 0.42, sh, 0)).add(new THREE.SphereGeometry(0.17, 10, 8), place(s * 0.18, 2.76, 0.12).scale(new THREE.Vector3(1.1, 0.8, 0.6)));
    for (const [ex, ey, hx, hy] of [[1.08, sh, 1.56, sh], [0.98, 3.24, 1.45, 3.5]]) {
      const tx = hy === sh ? 1.8 : 1.7, ty = hy === sh ? sh : 3.6;
      limb(body, [s * 0.36, sh, 0], [s * ex, ey, 0], [0.12, 0.13, 0.115, 0.08]); limb(body, [s * (ex - 0.04), ey, 0], [s * hx, hy, 0], [0.08, 0.095, 0.07, 0.05]);
      limb(body, [s * (hx - 0.03), hy, 0], [s * tx, ty, 0], [0.05, 0.075, 0.06, 0.03], 0.6);
    }
    for (const [kx, ky, ax, ay] of [[0.17, 1.0, 0.15, 0.12], [0.55, 1.08, 0.92, 0.34]]) {
      limb(body, [s * 0.16, 1.88, 0], [s * kx, ky, 0.02], [0.18, 0.2, 0.17, 0.12]); limb(body, [s * kx, ky + 0.05, 0.02], [s * ax, ay, 0], [0.12, 0.14, 0.1, 0.065]);
      limb(body, [s * ax, ay - 0.05, -0.08], [s * (ax + (ax > 0.5 ? 0.12 : 0.05)), ay - 0.09, 0.3], [0.08, 0.08, 0.06]);
    }
  }
  // circle and square, and the stem they stand on
  frame.paint(GILT).add(new THREE.TorusGeometry(CR, 0.055, 8, 72), place(0, CR, 0));
  for (const s of [-1, 1]) frame.box(0.08, H + 0.08, 0.08, s * (H / 2), H / 2, 0).box(H, 0.08, 0.08, 0, s < 0 ? 0 : H, 0);
  for (let i = 0; i < 32; i++) { const t = (i * TAU) / 32; frame.box(0.03, i % 4 ? 0.12 : 0.22, 0.04, Math.cos(t) * (CR - 0.08), CR + Math.sin(t) * (CR - 0.08), 0, t - Math.PI / 2); }
  frame.paint(BRONZE).add(new THREE.LatheGeometry([[0.62, PLINTH], [0.6, PLINTH + 0.08], [0.3, PLINTH + 0.18], [0.14, PLINTH + 0.34], [0.2, FEET - 0.03], [0, FEET]].map(([x, y]) => new THREE.Vector2(x, y)), 20), place(0, -FEET, 0));

  NODES.forEach((col, l) => {
    const into = l < 2 ? ask : l > 2 ? make : heart;
    col.forEach((p) => {
      into.add(new THREE.SphereGeometry(l === 2 ? 0.075 : 0.085, 10, 8), place(...p));
      if (l < 4) for (const e of NODES[l + 1]) {
        const A = new THREE.Vector3(...p), d = new THREE.Vector3(...e).sub(A), len = d.length(), mid = A.clone().addScaledVector(d, 0.5);
        edges.add(new THREE.CylinderGeometry(0.009, 0.009, len, 4, 1, true), new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
      }
    });
  });
  return { plinth: plinth.build(), body: body.build(), frame: frame.build(), edges: edges.build(), ask: ask.build(), make: make.build(), heart: heart.build() };
}
/** Armillary bands, centred on the origin. */
export function buildRings() {
  const meridian = new Mason(true), ecliptic = new Mason(true);
  const band = (m: Mason, r: number, w: number, t: number) => { // flat hoop round the y axis
    m.add(new THREE.LatheGeometry([[r, -w], [r + t, -w], [r + t, -w], [r + t, w], [r + t, w], [r, w], [r, w], [r, -w]].map(([x, y]) => new THREE.Vector2(x, y)), 72));
  };
  band(meridian.paint(BRONZE), 2.42, 0.05, 0.05); band(ecliptic.paint(BRONZE), 2.3, 0.075, 0.04);
  ecliptic.paint(GILT); for (let i = 0; i < 24; i++) { const t = (i * TAU) / 24; ecliptic.box(0.03, i % 2 ? 0.07 : 0.15, 0.02, Math.sin(t) * 2.345, 0, Math.cos(t) * 2.345, 0, t); }
  return { meridian: meridian.build(), ecliptic: ecliptic.build() };
}

const PULSES = 24;
/** Each pulse carries one signal from the left hand's layer to the right hand's, always by the same route. */
const ROUTES = Array.from({ length: PULSES }, (_, i) => NODES.map((col, l) => col[(i * (3 + l) + l * 7 + (i >> 2)) % col.length]));
const PANEL = {
  title: 'Two hands', kicker: 'Research and engineering',
  body: 'Most people choose a side. I write on both pages, and the ideas flow from one to the other. One hand asks what is happening inside a model and when it should think at all. The other hand builds the things that answer. The seven doors around you open on that work, and on the life around it.',
  href: '/', hrefLabel: 'Open the notebook',
};

function Centrepiece() {
  const g = useGeos(buildStatue), rings = useGeos(buildRings);
  const core = useRef<THREE.Group>(null), meridian = useRef<THREE.Group>(null), ecliptic = useRef<THREE.Group>(null), pulses = useRef<THREE.InstancedMesh>(null);
  const still = useRef(false), clock = useRef(0), m = useMemo(() => new THREE.Matrix4(), []);
  const pose = (t: number) => {
    if (core.current) core.current.rotation.y = Math.sin(t * 0.09) * 0.75; // sways rather than spins, so the figure never turns its back on the entrance
    if (meridian.current) meridian.current.rotation.y = 0.9 - t * 0.12;
    if (ecliptic.current) ecliptic.current.rotation.y = t * 0.17;
    const p = pulses.current; if (!p) return;
    for (let i = 0; i < PULSES; i++) {
      const x = ((t * 0.16 + i / PULSES) % 1) * 4, l = Math.min(3, Math.floor(x)), f = x - l, e = f * f * (3 - 2 * f), a = ROUTES[i][l], b = ROUTES[i][l + 1];
      m.makeTranslation(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e); p.setMatrixAt(i, m);
    }
    p.instanceMatrix.needsUpdate = true;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { still.current = reducedMotion(); pose(0); }, []);
  useFrame((_, dt) => { if (still.current) return; clock.current += Math.min(dt, 0.05); pose(clock.current); });
  const lines = [{ text: 'Two hands', size: 2, font: 'display' as const, gap: 0.5 }, { text: 'one asks,', size: 1.25, italic: true, gap: 0.1 }, { text: 'one builds', size: 1.25, italic: true }];
  return (
    <Exhibit id="arena/two-hands" label="Read about the two hands" panel={PANEL} radius={STATUE_R + 2.4}>
      <mesh geometry={g.plinth} material={marble()} />
      <TextPanel width={0.84} height={0.9} lines={lines} background="#e6d8ba" position={[0, 1.32, 1.2]} />
      <TextPanel width={0.84} height={0.9} lines={lines} background="#e6d8ba" position={[0, 1.32, -1.2]} rotation={[0, Math.PI, 0]} />
      <group ref={core} position={[0, FEET, 0]}>
        <mesh geometry={g.body} material={bronze()} />
        <mesh geometry={g.frame} material={metals()} />
        <mesh geometry={g.edges} material={glow('#e8b85a', 0.7)} />
        <mesh geometry={g.ask} material={glow('#5f9fc4', 1.3)} />
        <mesh geometry={g.make} material={glow('#e0643c', 1.3)} />
        <mesh geometry={g.heart} material={glow('#ffd98a', 1.8)} />
        <instancedMesh ref={pulses} args={[undefined, undefined, PULSES]} material={glow('#fff0c4', 2)} frustumCulled={false}>
          <sphereGeometry args={[0.036, 6, 5]} />
        </instancedMesh>
      </group>
      <group position={[0, FEET + CR, 0]}>
        <group ref={meridian}><mesh geometry={rings.meridian} material={metals()} rotation={[Math.PI / 2, 0, 0]} /></group>
        <group ref={ecliptic}><mesh geometry={rings.ecliptic} material={metals()} rotation={[0.41, 0, 0]} /></group>
      </group>
    </Exhibit>
  );
}

export default function Arena() {
  const g = useGeos(buildWall);
  const own = useMemo(() => {
    const map = drawFloor();
    const disc = new THREE.CircleGeometry(ARENA_R + 0.03, 128); disc.rotateX(-Math.PI / 2);
    return { map, disc, floor: new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }) };
  }, []);
  useEffect(() => () => { own.map.dispose(); own.disc.dispose(); own.floor.dispose(); own.cloth.dispose(); }, [own]);
  return (
    <group>
      <mesh geometry={own.disc} material={own.floor} />
      <mesh geometry={g.wall} material={travertine()} />
      <mesh geometry={g.stone} material={travertinePlain()} />
      <mesh geometry={g.trim} material={marble('#ead9b8')} />
      <mesh geometry={g.shade} material={flat('#96734a')} />
      <mesh geometry={g.niche} material={flat('#7c4030')} />
      <mesh geometry={g.gilt} material={gold()} />
      <mesh geometry={g.banner} material={own.cloth} />
      {bays.map((b) => (
        <group key={b.id} {...bayTransform(b.bay, 17.685)}>
          <TextPanel width={3.8} height={1.02} rotation={[0, Math.PI, 0]} position={[0, 6.72, 0]} background="#eadcbd" lines={[{ text: b.name, size: 4.4, font: 'display', gap: 0.1 }, { text: b.latin, size: 2.3, italic: true, color: '#7a5030' }]} />
        </group>
      ))}
      <Centrepiece />
    </group>
  );
}
