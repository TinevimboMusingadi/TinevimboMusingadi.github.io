'use client';
// The Library: walls of books, a three-sided display of the YouTube channels I learn from, and the reading desk.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { channels, readingDesk, shelves, type Channel } from '@/content/library';
import type { Obstacle } from '../layout';
import { usePalazzo } from '../store';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { glow, gold, wood } from '../shared/materials';

type V3 = [number, number, number];
const ISLE_Z = 8.6; // three-sided channel display
const DESK_Z = 13.7;
const DESK_TOP = 0.98;
const GLOBE: V3 = [4, 0, 5];
const PILE: V3 = [-4, 0, 5];
const LADDER_Z = 11.4;

export const obstacles: Obstacle[] = [
  [0, ISLE_Z, 1.55],
  [-1.1, DESK_Z, 0.72], [0, DESK_Z, 0.72], [1.1, DESK_Z, 0.72],
  [0, DESK_Z + 1.35, 0.6], // armchair, tucked in behind the desk
  [GLOBE[0], GLOBE[2], 0.6],
  [PILE[0], PILE[2], 0.45],
  [5.95, LADDER_Z, 0.45],
];

/* ---------- geometry helpers ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function put(g: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  return g;
}
function rod(a: V3, b: V3, ra: number, rb = ra, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}
/** Box whose wood grain runs along the longest side of each face, at a constant scale. */
function plank(w: number, h: number, d: number, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [fu, fv] = faces[i >> 2], u = (uv.getX(i) * fu) / 1.4, v = (uv.getY(i) * fv) / 1.4;
    if (fu > fv) uv.setXY(i, v, u); else uv.setXY(i, u, v);
  }
  return put(g, pos, rot);
}
/** Paint a part, for meshes that use vertex colours. */
function tint(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
function merge(parts: THREE.BufferGeometry[]) {
  const flatParts = parts.map((p) => { const n = p.index ? p.toNonIndexed() : p; if (n !== p) p.dispose(); return n; });
  const out = mergeGeometries(flatParts)!;
  flatParts.forEach((p) => p.dispose());
  return out;
}
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- bookcases ---------- */
const DEEP = 0.5;
const ROW = 0.59;
interface Case { x: number; z: number; ry: number; bays: number; bayW: number; rows: number }
// Local frame of a case: books face +z, the back board touches the wall.
const cases: Case[] = [
  { x: 6.97, z: 9.1, ry: -Math.PI / 2, bays: 8, bayW: 1.95, rows: 7 },
  { x: -6.97, z: 9.1, ry: Math.PI / 2, bays: 8, bayW: 1.95, rows: 7 },
  { x: 0, z: 17.95, ry: Math.PI, bays: 3, bayW: 1.95, rows: 8 }, // taller centre, just below the oculus
  { x: 4.85, z: 17.95, ry: Math.PI, bays: 2, bayW: 1.68, rows: 7 },
  { x: -4.85, z: 17.95, ry: Math.PI, bays: 2, bayW: 1.68, rows: 7 },
];
const caseMatrix = (c: Case) => new THREE.Matrix4().makeRotationY(c.ry).setPosition(c.x, 0, c.z);
const FOOT = 0.32;
const leather = ['#a4553a', '#7c3a2a', '#5f6e3c', '#3f5f78', '#8a6a3c', '#b98a4a', '#6a4458', '#94683f', '#4c5f52', '#c2a274', '#7a4a2c', '#8f3f34'];

function layBooks() {
  const m: THREE.Matrix4[] = [], c: THREE.Color[] = [], rnd = seeded(41), o = new THREE.Object3D();
  for (const k of cases) {
    const world = caseMatrix(k), W = k.bays * k.bayW;
    for (let r = 0; r < k.rows; r++) for (let b = 0; b < k.bays; b++) {
      let x = -W / 2 + b * k.bayW + 0.06; const end = x + k.bayW - 0.12, y = FOOT + r * ROW + 0.035;
      let run = 0, hue = leather[Math.floor(rnd() * leather.length)], tall = 0.42; // books come in small matching sets
      while (x < end - 0.08) {
        if (run-- <= 0) { run = 2 + Math.floor(rnd() * 5); hue = leather[Math.floor(rnd() * leather.length)]; tall = 0.34 + rnd() * 0.15; if (rnd() < 0.12) x += 0.1 + rnd() * 0.14; }
        const w = Math.min(0.085 + rnd() * 0.075, end - x); if (w < 0.05) break;
        const d = 0.27 + rnd() * 0.07, h = tall + rnd() * 0.02, lean = rnd() < 0.05 ? 0.09 : 0;
        o.position.set(x + w / 2, y, DEEP - 0.06 - d / 2 - rnd() * 0.03); o.rotation.set(0, 0, lean); o.scale.set(w - 0.006, h, d); o.updateMatrix();
        m.push(new THREE.Matrix4().multiplyMatrices(world, o.matrix));
        const col = new THREE.Color(hue); col.offsetHSL(0, 0, (rnd() - 0.5) * 0.07); c.push(col);
        x += w + lean * 0.4;
      }
    }
  }
  return { m, c };
}
/** Unit book standing on y=0, spine towards +z. Back and bottom are never seen, so they are left out. */
function bookGeometry() {
  const g = new THREE.BufferGeometry(); const P: number[] = [], N: number[] = [], U: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3, n: V3, spine: boolean) => {
    for (const [p, u] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]] as [V3, [number, number]][]) { P.push(...p); N.push(...n); U.push(u[0], spine ? 0.1 + u[1] * 0.9 : 0.02 + u[1] * 0.04); }
  };
  const h = 0.5;
  quad([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1], true);
  quad([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h], [0, 1, 0], false);
  quad([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0], false);
  quad([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0], false);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
/** Raised bands, a label and rounded shading for every spine; the instance colour supplies the leather. */
function spineTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#5a5a5a'); g.addColorStop(0.3, '#c8c4bc'); g.addColorStop(0.7, '#bdb8ae'); g.addColorStop(1, '#505050');
  c.fillStyle = g; c.fillRect(0, 0, 64, 230);
  c.fillStyle = '#8e8a84'; c.fillRect(0, 230, 64, 26); // plain strip for the covers and page tops
  for (const y of [14, 62, 112, 162, 212]) { c.fillStyle = '#fff3c8'; c.fillRect(3, y, 58, 4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(3, y + 4, 58, 3); }
  c.fillStyle = 'rgba(30,14,8,.45)'; c.fillRect(8, 72, 48, 34); c.fillStyle = '#fff3c8'; c.fillRect(15, 81, 34, 3); c.fillRect(20, 90, 24, 3);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- channel display ---------- */
const order: Channel['shelf'][] = ['frontier', 'builders', 'wonder'];
const FACE = [Math.PI, Math.PI / 3, -Math.PI / 3]; // the first shelf greets the door
const IN = 0.78; // centre to face
const BW = 0.5, BH = 0.72, BD = 0.12, BY = 1.41;
const TILT = -0.13;
const volumes = order.flatMap((s, f) => {
  const list = channels.filter((c) => c.shelf === s), gap = Math.min(0.62, 2.3 / list.length);
  return list.map((c, i) => ({ c, f, x: (i - (list.length - 1) / 2) * gap, id: `library/${c.handle.slice(1).toLowerCase()}` }));
});

function build() {
  const timber: THREE.BufferGeometry[] = [], gilt: THREE.BufferGeometry[] = [], soft: THREE.BufferGeometry[] = [];
  for (const k of cases) {
    const m = caseMatrix(k), W = k.bays * k.bayW, top = FOOT + k.rows * ROW;
    const t = [plank(W + 0.1, top, 0.04, [0, top / 2, 0.02]), plank(W + 0.16, FOOT, DEEP + 0.03, [0, FOOT / 2, DEEP / 2]), plank(W + 0.16, 0.16, DEEP + 0.05, [0, top + 0.08, DEEP / 2])];
    for (let r = 0; r < k.rows; r++) t.push(plank(W, 0.035, DEEP - 0.03, [0, FOOT + r * ROW + 0.0175, DEEP / 2]));
    for (let b = 0; b <= k.bays; b++) t.push(plank(0.1, top - FOOT, DEEP, [-W / 2 + b * k.bayW, (top + FOOT) / 2, DEEP / 2]));
    const g = [put(new THREE.BoxGeometry(W + 0.18, 0.035, 0.03), [0, top + 0.13, DEEP + 0.035]), put(new THREE.BoxGeometry(W + 0.16, 0.02, 0.02), [0, FOOT - 0.03, DEEP + 0.02])];
    for (let b = 0; b <= k.bays; b++) g.push(put(new THREE.SphereGeometry(0.045, 8, 6), [-W / 2 + b * k.bayW, top - 0.1, DEEP + 0.01]));
    timber.push(...t.map((p) => p.applyMatrix4(m))); gilt.push(...g.map((p) => p.applyMatrix4(m)));
  }

  // Ladder on its rail, along the visitor's left wall
  const lean = (y: number): number => 5.75 + (y / 4.1) * 0.62;
  for (const s of [-0.24, 0.24]) timber.push(rod([lean(0), 0.1, LADDER_Z + s], [lean(4.3), 4.3, LADDER_Z + s], 0.032, 0.032, 6));
  for (let y = 0.42; y < 4.2; y += 0.34) timber.push(rod([lean(y), y, LADDER_Z - 0.24], [lean(y), y, LADDER_Z + 0.24], 0.02, 0.02, 6));
  gilt.push(rod([6.4, 4.05, 1.5], [6.4, 4.05, 16.7], 0.022, 0.022, 6));
  for (const s of [-0.24, 0.24]) gilt.push(put(new THREE.TorusGeometry(0.07, 0.025, 6, 14), [lean(0), 0.095, LADDER_Z + s], [0, 0, 0]));

  // Three-sided island: cabinet, reading ledges, backing, crown
  const tri = (inr: number, h: number, y: number) => put(new THREE.CylinderGeometry(inr * 2, inr * 2, h, 3), [0, y, ISLE_Z]);
  timber.push(tri(0.68, 0.94, 0.47), tri(IN, 0.08, 0.98), tri(0.6, 1.1, 1.55), tri(0.72, 0.32, 2.24));
  gilt.push(tri(0.75, 0.04, 2.42), tri(0.72, 0.03, 0.05), put(new THREE.CylinderGeometry(0.05, 0.2, 0.3, 12), [0, 2.58, ISLE_Z]), put(new THREE.CylinderGeometry(0.17, 0.06, 0.1, 14), [0, 2.76, ISLE_Z]));
  for (const a of FACE) {
    const m = new THREE.Matrix4().makeRotationY(a).setPosition(0, 0, ISLE_Z);
    timber.push(plank(2.45, 0.06, 0.34, [0, 1.01, IN + 0.05]).applyMatrix4(m));
    gilt.push(put(new THREE.BoxGeometry(2.45, 0.035, 0.03), [0, 1.055, IN + 0.21]).applyMatrix4(m));
  }

  // Desk and armchair. The desk's readers' side faces the door, so visitors can lean in.
  timber.push(plank(3.1, 0.08, 1.1, [0, DESK_TOP - 0.04, DESK_Z]), plank(2.8, 0.14, 0.9, [0, DESK_TOP - 0.15, DESK_Z]));
  for (const x of [-1.35, 1.35]) {
    timber.push(plank(0.14, 0.1, 0.96, [x, 0.07, DESK_Z]));
    for (const z of [-0.36, 0.36]) timber.push(rod([x, 0.1, DESK_Z + z], [x, 0.8, DESK_Z + z], 0.075, 0.055, 8), put(new THREE.SphereGeometry(0.095, 8, 6), [x, 0.45, DESK_Z + z]));
  }
  timber.push(rod([-1.35, 0.28, DESK_Z], [1.35, 0.28, DESK_Z], 0.035));
  for (const x of [-0.98, 0, 0.98]) timber.push(plank(x ? 0.6 : 0.96, 0.05, 0.5, [x, DESK_TOP + 0.16, DESK_Z - 0.16], [-0.5, 0, 0]));
  const cz = DESK_Z + 1.4;
  for (const x of [-0.42, 0.42]) { timber.push(plank(0.09, 0.62, 0.09, [x, 0.31, cz - 0.33]), plank(0.09, 1.45, 0.09, [x, 0.72, cz + 0.36]), plank(0.12, 0.06, 0.78, [x, 0.65, cz])); gilt.push(put(new THREE.SphereGeometry(0.06, 8, 6), [x, 1.5, cz + 0.36])); }
  const hide = '#7b2f22';
  soft.push(tint(put(new THREE.BoxGeometry(0.78, 0.16, 0.74), [0, 0.45, cz]), hide), tint(put(new THREE.BoxGeometry(0.76, 0.82, 0.12), [0, 0.98, cz + 0.36], [0.08, 0, 0]), hide), tint(put(new THREE.SphereGeometry(0.36, 14, 8).scale(1, 0.22, 0.9), [0, 0.53, cz]), '#8d3a2a'));

  // On the desk: the open book under the middle panel, loose papers, candle, inkwell and quill
  const cover = [tint(put(new THREE.BoxGeometry(0.9, 0.02, 0.46), [0, 0.035, 0]), '#3d2415'), tint(put(new THREE.BoxGeometry(0.84, 0.045, 0.42), [0, 0.06, 0]), '#e9dcbc')];
  const rest = new THREE.Matrix4().makeRotationX(-0.5).setPosition(0, DESK_TOP + 0.16, DESK_Z - 0.16);
  soft.push(...cover.map((p) => p.applyMatrix4(rest)));
  soft.push(tint(put(new THREE.BoxGeometry(0.34, 0.012, 0.44), [0.62, DESK_TOP + 0.008, DESK_Z + 0.3], [0, 0.3, 0]), '#e8d9b4'), tint(put(new THREE.BoxGeometry(0.34, 0.01, 0.44), [0.55, DESK_TOP + 0.02, DESK_Z + 0.28], [0, -0.15, 0]), '#efe3c4'));
  soft.push(tint(put(new THREE.CylinderGeometry(0.035, 0.04, 0.3, 10), [-0.55, DESK_TOP + 0.21, DESK_Z + 0.32]), '#f1e6c8'));
  gilt.push(put(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 16), [-0.55, DESK_TOP + 0.015, DESK_Z + 0.32]), put(new THREE.CylinderGeometry(0.06, 0.03, 0.05, 10), [-0.55, DESK_TOP + 0.05, DESK_Z + 0.32]));
  soft.push(tint(put(new THREE.CylinderGeometry(0.045, 0.075, 0.1, 10), [1.05, DESK_TOP + 0.05, DESK_Z + 0.34]), '#1d2633'));
  soft.push(tint(rod([1.05, DESK_TOP + 0.05, DESK_Z + 0.34], [1.18, DESK_TOP + 0.46, DESK_Z + 0.28], 0.004, 0.007, 5), '#f4ecd6'));
  soft.push(tint(put(new THREE.SphereGeometry(0.17, 8, 8).scale(0.28, 1, 0.06), [1.155, DESK_TOP + 0.36, DESK_Z + 0.292], [0, 0, -0.3]), '#f7f0de'));

  // Globe stand
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; timber.push(rod([GLOBE[0] + Math.sin(a) * 0.45, 0.03, GLOBE[2] + Math.cos(a) * 0.45], [GLOBE[0], 0.55, GLOBE[2]], 0.045, 0.055, 6)); }
  timber.push(rod([GLOBE[0], 0.5, GLOBE[2]], [GLOBE[0], 0.7, GLOBE[2]], 0.07, 0.04));
  gilt.push(put(new THREE.TorusGeometry(0.59, 0.022, 6, 40), [GLOBE[0], 1.28, GLOBE[2]], [0, 0.6, 0]), put(new THREE.TorusGeometry(0.6, 0.03, 4, 40), [GLOBE[0], 1.28, GLOBE[2]], [Math.PI / 2, 0, 0]));

  // Books left on the floor, and two rugs
  const rnd = seeded(9);
  let y = 0;
  for (let i = 0; i < 9; i++) { const h = 0.07 + rnd() * 0.06, w = 0.62 - i * 0.025, turn = (rnd() - 0.5) * 0.7; soft.push(tint(put(new THREE.BoxGeometry(w, h, w * 0.72), [PILE[0], y + h / 2, PILE[2]], [0, turn, 0]), leather[(i * 5) % leather.length]), tint(put(new THREE.BoxGeometry(w * 0.97, h * 0.7, w * 0.74), [PILE[0], y + h / 2, PILE[2]], [0, turn, 0]), '#e6d8b6')); y += h; }
  const disc = (r: number, h: number, c: string) => tint(put(new THREE.CylinderGeometry(r, r, h, 40), [0, h / 2, ISLE_Z]), c);
  soft.push(disc(2.75, 0.008, '#b88a44'), disc(2.62, 0.013, '#5e1f1a'), disc(2.2, 0.018, '#b88a44'), disc(2.14, 0.023, '#24385a'));
  const mat = (w: number, d: number, h: number, c: string) => tint(put(new THREE.BoxGeometry(w, h, d), [0, h / 2, DESK_Z + 0.5]), c);
  soft.push(mat(4.6, 3.3, 0.008, '#b88a44'), mat(4.4, 3.1, 0.013, '#5e1f1a'), mat(3.7, 2.4, 0.018, '#7c3626'));

  // Gilt border for a cover, sharing the matrices of the channel books
  const f = BD / 2 + 0.004;
  const border = merge([[0, BH / 2 - 0.022, BW, 0.03], [0, -BH / 2 + 0.022, BW, 0.03], [BW / 2 - 0.018, 0, 0.022, BH], [-BW / 2 + 0.018, 0, 0.022, BH]].map(([x, yy, w, h]) => put(new THREE.BoxGeometry(w, h, 0.012), [x, yy, f])));
  return { timber: merge(timber), gilt: merge(gilt), soft: merge(soft), border, volume: new THREE.BoxGeometry(BW, BH, BD), book: bookGeometry(), globe: new THREE.SphereGeometry(0.54, 28, 18), flame: new THREE.SphereGeometry(0.03, 8, 8).scale(1, 2.2, 1), lamp: new THREE.SphereGeometry(0.15, 14, 10) };
}

/** A parchment globe with loosely drawn continents. */
function paintGlobe() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d')!;
  c.fillStyle = '#7f9a94'; c.fillRect(0, 0, 1024, 512);
  const X = (lon: number) => ((lon + 180) / 360) * 1024, Y = (lat: number) => ((90 - lat) / 180) * 512;
  c.strokeStyle = 'rgba(60,40,20,.22)'; c.lineWidth = 1;
  for (let lon = -180; lon < 180; lon += 30) { c.beginPath(); c.moveTo(X(lon), 0); c.lineTo(X(lon), 512); c.stroke(); }
  for (let lat = -60; lat <= 60; lat += 30) { c.beginPath(); c.moveTo(0, Y(lat)); c.lineTo(1024, Y(lat)); c.stroke(); }
  const lands: [string, number[]][] = [
    ['#c9a25e', [-17, 15, -16, 28, -6, 35, 10, 37, 20, 32, 32, 31, 43, 12, 51, 12, 40, -3, 40, -15, 35, -24, 32, -29, 26, -34, 18, -34, 12, -17, 13, -5, 9, 4, -8, 4]], // Africa
    ['#b98f58', [-10, 37, -9, 44, 0, 49, 8, 55, 6, 62, 25, 71, 45, 67, 70, 73, 105, 77, 140, 72, 178, 67, 160, 60, 142, 54, 130, 42, 121, 38, 121, 28, 108, 20, 106, 10, 100, 14, 95, 17, 88, 22, 80, 13, 77, 8, 72, 20, 60, 25, 57, 18, 45, 13, 35, 29, 36, 36, 26, 38, 22, 37, 14, 45, 3, 42]],
    ['#a98a50', [-165, 65, -155, 71, -120, 70, -85, 68, -78, 60, -62, 57, -55, 50, -70, 43, -76, 35, -81, 26, -90, 30, -97, 26, -95, 18, -84, 11, -78, 8, -105, 20, -117, 32, -124, 42, -130, 54, -150, 59]],
    ['#bd8d52', [-78, 8, -62, 10, -50, 0, -35, -7, -40, -22, -56, -36, -66, -46, -70, -54, -74, -45, -71, -20, -81, -5]],
    ['#c69a5c', [114, -22, 122, -18, 131, -12, 136, -13, 142, -11, 153, -27, 148, -38, 135, -34, 116, -34]],
    ['#cdb68a', [-50, 60, -42, 60, -20, 70, -20, 82, -55, 82, -68, 77]],
    ['#c9a25e', [44, -16, 50, -15, 47, -25, 44, -24]],
    ['#d8c8a2', [-180, -72, 180, -72, 180, -90, -180, -90]],
  ];
  for (const [col, p] of lands) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(X(p[i]), Y(p[i + 1])); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#4a301a'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const faceMatrix = FACE.map((a) => new THREE.Matrix4().makeRotationY(a));
const scratch = new THREE.Matrix4();

/** The eleven channels. One instanced mesh draws the bodies, one the gilding; the lettering rides in each Exhibit. */
function ChannelBooks({ volume, border, bodyMat }: { volume: THREE.BufferGeometry; border: THREE.BufferGeometry; bodyMat: THREE.Material }) {
  const focusId = usePalazzo((s) => s.focus?.id ?? null);
  const bodies = useRef<THREE.InstancedMesh>(null), edges = useRef<THREE.InstancedMesh>(null);
  const covers = useRef<(THREE.Group | null)[]>([]);
  const out = useRef<number[]>(volumes.map(() => 0));
  const still = useMemo(reduced, []);

  const place = (i: number) => {
    const g = covers.current[i], b = bodies.current, e = edges.current; if (!g || !b || !e) return;
    const k = out.current[i], s = k * k * (3 - 2 * k);
    g.position.set(volumes[i].x, BY + 0.07 * s, IN + 0.045 + 0.3 * s);
    g.rotation.set(TILT * (1 - s), 0, 0);
    g.scale.setScalar(1 + 0.08 * s);
    g.updateMatrix();
    scratch.multiplyMatrices(faceMatrix[volumes[i].f], g.matrix);
    b.setMatrixAt(i, scratch); e.setMatrixAt(i, scratch);
    b.instanceMatrix.needsUpdate = e.instanceMatrix.needsUpdate = true;
  };
  useEffect(() => {
    const c = new THREE.Color(), sphere = new THREE.Sphere(new THREE.Vector3(0, BY, 0), 2);
    volumes.forEach((v, i) => { place(i); bodies.current?.setColorAt(i, c.set(v.c.spine)); });
    if (bodies.current) { bodies.current.boundingSphere = sphere; if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true; }
    if (edges.current) edges.current.boundingSphere = sphere;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, dt) => {
    for (let i = 0; i < volumes.length; i++) {
      const goal = volumes[i].id === focusId ? 1 : 0, now = out.current[i];
      if (now === goal) continue;
      const step = still ? 1 : Math.min(dt, 0.05) * 2.4;
      out.current[i] = goal > now ? Math.min(goal, now + step) : Math.max(goal, now - step);
      place(i);
    }
  });

  return (
    <group position={[0, 0, ISLE_Z]}>
      <instancedMesh ref={bodies} args={[volume, bodyMat, volumes.length]} />
      <instancedMesh ref={edges} args={[border, gold(), volumes.length]} />
      {order.map((s, f) => (
        <group key={s} rotation={[0, FACE[f], 0]}>
          <TextPanel width={1.7} height={0.27} position={[0, 2.24, 0.728]} background="#e9d9b4" res={420} lines={[{ text: shelves[s].title, size: 6.2, font: 'display' }]} />
        </group>
      ))}
      {volumes.map(({ c, f, x, id }, i) => (
        <Exhibit key={id} id={id} label={`Open ${c.name}`} rotation={[0, FACE[f], 0]} anchor={[x, 1.45, IN + 0.15]} radius={2.2} panel={{
          title: c.name, kicker: `${shelves[c.shelf].title} · YouTube channel`,
          body: `${c.why} I keep it on the shelf called ${shelves[c.shelf].title}: ${shelves[c.shelf].note.charAt(0).toLowerCase()}${shelves[c.shelf].note.slice(1)}. The channel belongs to its own makers; this is only a pointer to their work.`,
          href: c.url, hrefLabel: `Watch ${c.handle} on YouTube`,
        }}>
          <group ref={(g) => { covers.current[i] = g; }}>
            <mesh visible={false}><boxGeometry args={[BW, BH, BD]} /></mesh>
            <TextPanel width={BW - 0.07} height={BH - 0.09} position={[0, 0, BD / 2 + 0.003]} background={c.spine} ink="#f4e3b4" res={640} lines={[{ text: c.name, size: 1.15, font: 'display', gap: 0.8 }, { text: c.handle, size: 0.56, italic: true }]} />
          </group>
        </Exhibit>
      ))}
    </group>
  );
}

const deskSpots = [{ x: 0.98, w: 0.46 }, { x: -0.98, w: 0.46 }, { x: 0, w: 0.8 }]; // papers either side, the open book in the middle

export default function Library() {
  const g = useMemo(build, []);
  const stock = useMemo(layBooks, []);
  const mats = useMemo(() => {
    const spine = spineTexture(), world = paintGlobe();
    return {
      books: new THREE.MeshStandardMaterial({ map: spine, roughness: 0.7 }),
      soft: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      cover: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      globe: new THREE.MeshStandardMaterial({ map: world, roughness: 0.55 }),
    };
  }, []);
  useEffect(() => () => {
    Object.values(g).forEach((x) => x.dispose());
    Object.values(mats).forEach((m) => { m.map?.dispose(); m.dispose(); });
  }, [g, mats]);

  const wall = useRef<THREE.InstancedMesh>(null), globe = useRef<THREE.Mesh>(null), flame = useRef<THREE.Mesh>(null);
  const still = useMemo(reduced, []);
  useEffect(() => {
    const m = wall.current; if (!m) return;
    stock.m.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, stock.c[i]); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [stock]);
  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime;
    if (globe.current) globe.current.rotation.y = t * 0.08;
    if (flame.current) { const k = Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04; flame.current.scale.set(1 - k, 1 + k * 1.6, 1 - k); flame.current.rotation.z = Math.sin(t * 3.1) * 0.06; }
  });

  return (
    <group>
      <mesh geometry={g.timber} material={wood()} />
      <mesh geometry={g.gilt} material={gold()} />
      <mesh geometry={g.soft} material={mats.soft} />
      <instancedMesh ref={wall} args={[g.book, mats.books, stock.m.length]} />
      <group position={[GLOBE[0], 1.28, GLOBE[2]]} rotation={[0, 0, 0.41]}><mesh ref={globe} geometry={g.globe} material={mats.globe} /></group>
      <mesh geometry={g.lamp} material={glow('#ffcf80', 1.3)} position={[0, 2.92, ISLE_Z]} />
      <mesh ref={flame} geometry={g.flame} material={glow('#ffc35a', 2)} position={[-0.55, DESK_TOP + 0.42, DESK_Z + 0.32]} />

      <ChannelBooks volume={g.volume} border={g.border} bodyMat={mats.cover} />

      {readingDesk.map((d, i) => (
        <Exhibit key={d.href} id={`library/desk-${i + 1}`} label={`Read: ${d.title}`} position={[deskSpots[i].x, DESK_TOP + 0.16, DESK_Z - 0.16]} rotation={[0, Math.PI, 0]} anchor={[0, 0.2, 0]} radius={2.2} panel={{
          title: d.title, kicker: 'On the reading desk', body: `By ${d.by}. ${d.note}`, href: d.href, hrefLabel: 'Open the source',
        }}>
          <mesh visible={false} position={[0, 0.05, 0]}><boxGeometry args={[deskSpots[i].w + 0.1, 0.4, 0.55]} /></mesh>
          <group rotation={[-Math.PI / 2 + 0.5, 0, 0]}>
            <TextPanel width={deskSpots[i].w} height={0.42} position={[0, 0, i === 2 ? 0.086 : 0.03]} res={700} background="#f1e6c9" lines={[{ text: d.title, size: 1.25, font: 'display', gap: 0.7 }, { text: d.by, size: 0.75, italic: true }]} />
          </group>
        </Exhibit>
      ))}
    </group>
  );
}
