'use client';
// The outside of the Colosseo: ring facade, triumphal portal, plaza, avenue and the hills beyond.
// Everything is generated once by buildExterior() as a list of pieces; a piece is one draw call (merged or instanced).
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ENTRANCE, FACADE, PLAZA_R, type Obstacle } from '../layout';
import { bronze, flat, glow, gold, marble, travertine, travertinePlain } from '../shared/materials';
import TextPanel from '../shared/TextPanel';

const BAYS = 54, STEP = (Math.PI * 2) / BAYS; // bay 0 faces +z; angles run from +z towards +x
const R = FACADE.OUTER, RI = FACADE.INNER + 0.1;
const FACE = R * Math.cos(STEP / 2); // the ring is a polygon: distance to the middle of a bay
const BAY_W = 2 * R * Math.sin(STEP / 2);
// Storey heights: panel from, panel to, entablature to.
const S1 = [0, 6.9, 8.1], S2 = [8.1, 13.8, 15], S3 = [15, 20.5, 21.7], ATTIC = [21.7, 26.1, FACADE.H];
const DEPTH3 = 2.78; // third-storey arches go right through the wall and show the sky
const P0 = 1.5 * STEP, P1 = Math.PI * 2 - P0; // the portal replaces bays -1, 0 and 1 on the two lower storeys
// The ruin, on the visitor's right: the attic breaks off first, then the third storey, and both return round the back.
const ATTIC_BREAK = [3, 17], S3_BREAK = [5, 14]; // first and last bay of each gap

type Geo = THREE.BufferGeometry;
type P2 = [number, number];
function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- geometry helpers: all output is non-indexed with position, normal, uv (1 uv = 4 m) ---------- */

/** Sweep a [radius, height] profile round the y axis: crisp mouldings, smooth or faceted round the axis. Going up the profile faces outwards. */
function revolve(profile: P2[], segs: number, a0 = 0, a1 = Math.PI * 2, faceted = false, caps = false): Geo {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  let len = 0;
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    const l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-6) continue;
    const nr = (y1 - y0) / l, ny = -(r1 - r0) / l, rm = Math.max(r0, r1);
    for (let i = 0; i < segs; i++) {
      const p = a0 + ((a1 - a0) * i) / segs, q = a0 + ((a1 - a0) * (i + 1)) / segs, m = (p + q) / 2;
      const put = (a: number, r: number, y: number, v: number) => {
        const n = faceted ? m : a;
        pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(Math.sin(n) * nr, ny, Math.cos(n) * nr); uv.push((a * rm) / 4, v / 4);
      };
      if (r0 > 1e-6) { put(p, r0, y0, len); put(q, r0, y0, len); put(q, r1, y1, len + l); }
      if (r1 > 1e-6) { put(p, r0, y0, len); put(q, r1, y1, len + l); put(p, r1, y1, len + l); }
    }
    len += l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (!caps) return g;
  const shape = () => new THREE.ShapeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))));
  const start = tidy(shape()).rotateY(a0 - Math.PI / 2), end = flip(tidy(shape())).rotateY(a1 - Math.PI / 2);
  return merge([g, start, end]);
}
/** Non-indexed, flat-shaded, uv projected along the dominant axis so stone keeps its scale on every face. */
function tidy(src: Geo): Geo {
  const g = src.index ? src.toNonIndexed() : src;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    uv[i * 2] = (x > y && x > z ? p.getZ(i) : p.getX(i)) / 4; uv[i * 2 + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) / 4;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
function flip(g: Geo): Geo {
  for (const k of ['position', 'normal', 'uv']) {
    const a = g.attributes[k] as THREE.BufferAttribute, s = a.itemSize, d = a.array;
    for (let t = 0; t < a.count; t += 3) for (let c = 0; c < s; c++) { const i = (t + 1) * s + c, j = (t + 2) * s + c, x = d[i]; d[i] = d[j]; d[j] = x; }
    if (k === 'normal') for (let i = 0; i < d.length; i++) d[i] = -d[i];
  }
  return g;
}
function merge(list: Geo[]): Geo {
  const flatList = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = mergeGeometries(flatList); if (!out) throw new Error('Exterior: geometry attributes do not match');
  for (const g of list) g.dispose();
  return out;
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  tidy(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
/** Box whose back is buried in a wall. */
const slab = (...b: Parameters<typeof box>) => dropFaces(box(...b), (_x, _y, nz) => nz < -0.9);
/** Box standing on y = 0 of its own frame, turned and moved. */
const block = (w: number, h: number, d: number, m: THREE.Matrix4) => tidy(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)).applyMatrix4(m);

function dropFaces(g: Geo, drop: (nx: number, ny: number, nz: number, x: number) => boolean): Geo {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, P: number[] = [], N: number[] = [], U: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if (drop(n.getX(i), n.getY(i), n.getZ(i), p.getX(i))) continue;
    for (let k = i; k < i + 3; k++) { P.push(p.getX(k), p.getY(k), p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); U.push(u.getX(k), u.getY(k)); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.dispose(); return o;
}
/** Wall with a round-headed opening. Front face at z = 0, base at y = 0. A sill of 0 cuts the wall down to the ground. */
function archWall(w: number, h: number, half: number, sill: number, spring: number, depth: number, segs = 8): Geo {
  const s = new THREE.Shape();
  if (sill > 0) {
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    const o = new THREE.Path(); o.moveTo(-half, sill); o.lineTo(half, sill); o.lineTo(half, spring); o.absarc(0, spring, half, 0, Math.PI, false); o.closePath(); s.holes.push(o);
  } else {
    s.moveTo(-w / 2, 0); s.lineTo(-half, 0); s.lineTo(-half, spring); s.absarc(0, spring, half, Math.PI, 0, true); s.lineTo(half, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  }
  return tidy(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: segs }).translate(0, 0, -depth));
}
/** Moulded band round the head of an arch, standing d proud of z = 0. */
const archivolt = (r0: number, r1: number, spring: number, d: number, segs: number) =>
  revolve(segs > 12 ? [[r1, 0], [r1, d], [(r0 + r1) / 2, d], [(r0 + r1) / 2, d * 0.55], [r0, d * 0.55], [r0, 0]] : [[r1, 0], [r1, d], [r0, d], [r0, 0]], segs, Math.PI / 2, Math.PI * 1.5).rotateX(Math.PI / 2).translate(0, spring, 0);
const keystone = (y0: number, y1: number, w: number, d: number) => {
  const s = new THREE.Shape(); s.moveTo(-w * 0.36, y0); s.lineTo(w * 0.36, y0); s.lineTo(w * 0.6, y1); s.lineTo(-w * 0.6, y1); s.closePath();
  return dropFaces(tidy(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })), (_x, _y, nz) => nz < -0.9);
};

/* ---------- architectural members ---------- */

const HALF: [number, number] = [-Math.PI / 2, Math.PI / 2];
/** Engaged half columns, centred on the wall face. h is the full height with capital. */
function column(order: 'doric' | 'ionic' | 'corinthian', h: number, r: number, segs: number, range: [number, number] = HALF, pedestal = 0): Geo {
  const cap = order === 'corinthian' ? r * 2.5 : r * 1.3, t = r * 0.84, b = pedestal, neck = h - cap;
  const parts: Geo[] = [];
  const shaft: P2[] = [[r * 1.3, b], [r * 1.3, b + r * 0.35], [r * 1.1, b + r * 0.55], [r, b + r * 0.75], ...(segs > 8 ? [[r * 0.98, b + (neck - b) * 0.4] as P2] : []), [t, neck], [t * 1.14, neck], [t * 1.14, neck + r * 0.14]];
  const ab = h - r * 0.32;
  if (order === 'doric') shaft.push([t, neck + r * 0.2], [t, ab - r * 0.4], [r * 1.2, ab]);
  else if (order === 'ionic') shaft.push([r * 1.05, ab]);
  else shaft.push([t * 0.95, neck + r * 0.2], [t * 1.08, ab - r * 0.7], [r * 1.35, ab]);
  parts.push(revolve(shaft, segs, range[0], range[1]));
  parts.push(slab(-r * 1.32, r * 1.32, ab, h, -0.05, r * 1.32));
  if (order === 'ionic') for (const x of [-1, 1]) {
    parts.push(revolve([[r * 0.52, 0], [r * 0.52, r * 1.28], [0, r * 1.36]], 7).rotateX(Math.PI / 2).translate(x * r * 1.06, ab - r * 0.42, 0));
  }
  if (order === 'corinthian') for (const [n, y, rr, tall] of [[4, neck + r * 0.15, 0.95, 1], [3, neck + r * 0.85, 1.05, 1.05]] as const) for (let i = 0; i < n; i++) {
    // Acanthus, reduced to a leaf that leans out and catches the light.
    const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / n;
    parts.push(tidy(new THREE.ConeGeometry(r * 0.34, r * tall, 3, 1, true)).rotateX(0.34).translate(0, y + (r * tall) / 2, r * rr).rotateY(a));
  }
  if (pedestal) parts.push(slab(-r * 1.32, r * 1.32, 0, pedestal, -0.05, r * 1.32), slab(-r * 1.42, r * 1.42, pedestal - 0.22, pedestal - 0.02, -0.05, r * 1.42));
  return merge(parts);
}
const entablature = (y0: number, y1: number, out: number): P2[] => {
  const h = y1 - y0;
  return [[R, y0], [R + 0.42, y0], [R + 0.42, y0 + h * 0.3], [R + 0.34, y0 + h * 0.34], [R + 0.34, y0 + h * 0.62], [R + out * 0.55, y0 + h * 0.74], [R + out * 0.9, y0 + h * 0.82], [R + out, y0 + h * 0.88], [R + out, y1], [RI, y1], [RI, y0]];
};
/** A robed figure on a plinth, about 3 m, facing +z. */
function statue(): Geo {
  const robe = revolve([[0.46, 0.32], [0.4, 0.9], [0.3, 1.55], [0.37, 2.0], [0.33, 2.24], [0.11, 2.36], [0.1, 2.5]], 9);
  const p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)); const k = y < 1.6 ? 1 + 0.13 * Math.sin(a * 5 + y) : 1; p.setXYZ(i, p.getX(i) * k + (y < 1.5 ? 0 : 0.03), y, p.getZ(i) * k * 0.78); }
  const limb = (r0: number, r1: number, l: number, m: THREE.Matrix4) => tidy(new THREE.CylinderGeometry(r1, r0, l, 5, 1).translate(0, l / 2, 0)).applyMatrix4(m);
  const at = (x: number, y: number, z: number, rx: number, rz: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1));
  return merge([
    box(-0.52, 0.52, 0, 0.32, -0.45, 0.45), tidy(robe),
    revolve([[0, 2.42], [0.13, 2.48], [0.17, 2.64], [0.13, 2.82], [0, 2.88]], 7),
    limb(0.11, 0.09, 0.62, at(-0.34, 2.14, 0, 0.3, 2.75)), limb(0.09, 0.07, 0.55, at(-0.57, 1.58, 0.17, 1.9, 0.2)), // arm holding a book
    limb(0.11, 0.09, 0.6, at(0.34, 2.12, 0, 0.35, -2.1)), limb(0.08, 0.06, 0.62, at(0.84, 1.85, 0.12, 0.25, 0.12)), // arm on a staff
    limb(0.03, 0.03, 2.7, at(0.92, 0.32, 0.26, 0, 0)), box(-0.72, -0.34, 1.42, 1.86, 0.5, 0.62),
  ]);
}
const urn = () => revolve([[0.4, 0], [0.4, 0.2], [0.16, 0.34], [0.16, 0.5], [0.5, 0.95], [0.54, 1.25], [0.3, 1.55], [0.44, 1.7], [0.4, 1.78], [0, 1.95]], 7);

/* ---------- landscape ---------- */

function paint(g: Geo, color: string, jitter = 0, rnd?: () => number): Geo {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(color);
  for (let i = 0; i < n; i += 3) { const k = rnd ? 1 + (rnd() - 0.5) * jitter : 1; for (let j = i; j < Math.min(n, i + 3); j++) { c[j * 3] = col.r * k; c[j * 3 + 1] = col.g * k; c[j * 3 + 2] = col.b * k; } }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ground height outside the plaza: flat near it, then low rolling hills. */
function ground(x: number, z: number) {
  const r = Math.hypot(x, z), a = Math.atan2(x, z);
  return -0.06 + smooth(92, 290, r) * (13 + 6 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 7 + 2.4) + 3 * Math.sin(a * 13 + r * 0.03));
}
function terrain(): Geo {
  const rings = [79.6, 92, 115, 145, 180, 220, 262, 305, 345, 385], N = 72, pos: number[] = [], col: number[] = [], idx: number[] = [], uv: number[] = [];
  const rnd = rng(77), a = new THREE.Color('#a8904f'), b = new THREE.Color('#7c7a42'), c = new THREE.Color();
  rings.forEach((r, j) => { for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2, x = Math.sin(t) * r, z = Math.cos(t) * r;
    pos.push(x, ground(x, z), z); uv.push(0, 0);
    c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(t * 9 + j * 1.7) * Math.cos(j * 2.1 + t * 4)).multiplyScalar(i === N ? 1 : 0.94 + rnd() * 0.12); col.push(c.r, c.g, c.b);
    if (j && i) { const p = (N + 1) * j + i; idx.push(p - N - 2, p - 1, p, p - N - 2, p, p - N - 1); }
  } });
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g.toNonIndexed();
}
/** A Tuscan hill town with a cathedral, and on the other side the conical tower of Great Zimbabwe. */
function skyline(): Geo {
  const rnd = rng(23), parts: Geo[] = [];
  const add = (g: Geo, color: string, x: number, y: number, z: number, rot = 0) => parts.push(paint(g.rotateY(rot).translate(x, y, z), color, 0.12, rnd));
  const roof = (w: number, h: number, sides = 4) => tidy(new THREE.ConeGeometry(w, h, sides, 1, true).rotateY(Math.PI / 4).translate(0, h / 2, 0));
  const walls = ['#d9bd8c', '#cfa977', '#e2cda2', '#c79a6c'], tile = '#a8583a';
  const town: P2 = [-172, -118], side = Math.atan2(town[0], town[1] - 68) + Math.PI / 2; // spread across the view from the avenue
  const spot = (u: number, v: number): [number, number, number] => { const x = town[0] + Math.sin(side) * u + Math.cos(side) * v, z = town[1] + Math.cos(side) * u - Math.sin(side) * v; return [x, ground(x, z) - 2, z]; };
  for (let i = 0; i < 24; i++) {
    const u = (rnd() - 0.5) * 84, [x, y, z] = spot(u, (rnd() - 0.5) * 34), w = 5 + rnd() * 5, h = 7 + rnd() * 6 + 5 * (1 - Math.abs(u) / 42), rot = side + (rnd() - 0.5) * 0.5;
    add(box(-w / 2, w / 2, 0, h, -w / 2, w / 2), walls[i % 4], x, y, z, rot); add(roof(w * 0.78, 2.6), tile, x, y + h, z, rot);
  }
  for (const [u, h] of [[-24, 27], [21, 33], [33, 23]]) { const [x, y, z] = spot(u, 0); add(box(-2, 2, 0, h, -2, 2), walls[1], x, y, z, side); add(box(-2.5, 2.5, h, h + 1.4, -2.5, 2.5), walls[2], x, y, z, side); if (u !== 33) add(roof(2.6, 5), tile, x, y + h + 1.4, z, side); }
  { const [x, y, z] = spot(3, -4);
    add(revolve([[9, 0], [9, 18], [9.8, 18], [9.8, 19]], 8, 0, Math.PI * 2, true), walls[2], x, y, z);
    add(revolve([[9.8, 19], [9.2, 22.5], [7.4, 26.5], [4.4, 29.8], [1.5, 31.4]], 8, 0, Math.PI * 2, true), tile, x, y, z);
    add(revolve([[1.6, 31], [1.6, 34], [0, 37]], 6, 0, Math.PI * 2, true), walls[2], x, y, z); }
  const gz: P2 = [104, -128], gy = ground(...gz) - 1;
  add(revolve([[6.4, 0], [5.4, 9], [4.3, 18], [3.7, 20], [0, 20.6]], 14), '#8f8674', gz[0], gy, gz[1]);
  add(revolve([[25, -3], [24.2, 8.5], [22.2, 8.5], [21.6, -3]], 20, -0.9, 2.1, false, true), '#9a8f79', gz[0] - 4, gy, gz[1] - 4);
  return merge(parts);
}
/** One weathered boulder: a sphere pushed towards a cube, then dented. */
function boulder(): Geo {
  const g = new THREE.SphereGeometry(1, 10, 7), p = g.attributes.position, s = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.72);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(x * 4 + 1) * Math.cos(z * 3.4) + 0.05 * Math.sin(y * 5 + x * 2); p.setXYZ(i, s(x) * k, s(y) * k, s(z) * k); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
/** x, y, z, half sizes, turn, tilt: whalebacks at the bottom, the balancing stacks on top. */
type Rock = [number, number, number, number, number, number, number, number];
const KOPJE_A: Rock[] = [
  [0, 1, 0, 17, 6, 13, 0.3, 0], [-13, 0, 5, 10, 5, 9, 1.1, 0.08], [14, 0, -3, 11, 6, 8, 2, -0.06], [4, 9, 1, 8, 5, 7, 0.7, 0.05],
  [2, 17.6, 1, 4.2, 4.6, 3.8, 0.2, 0.06], [2.7, 24.6, 1.2, 6.2, 2.8, 4.6, 1, -0.09], [1.7, 29.6, 0.8, 2.7, 2.5, 2.4, 0.4, 0.1],
  [-11, 8.6, 3, 3.6, 4.4, 3.2, 0.9, -0.05], [-10.4, 15.6, 3, 4.9, 2.9, 3.7, 1.7, 0.12], [15, 9.2, -2, 4, 3.6, 3.4, 0.1, 0.1], [21, 1.5, 8, 3.4, 3, 3, 0.8, 0.2],
];
const KOPJE_B: Rock[] = [
  [0, 1, 0, 14, 7, 11, 0.9, 0], [11, 0, 4, 9, 5, 8, 0.2, 0.05], [-1, 11.6, 0, 3.3, 5, 3, 0.5, -0.05], [4.6, 11, 1.6, 2.6, 4.2, 2.6, 0.1, 0.08],
  [1.5, 18.8, 0.6, 7.4, 2.9, 4.8, 0.15, 0.05], [0.4, 23.6, 0.4, 3.1, 2.2, 2.7, 1.2, -0.12], [-12, 1, -3, 5, 4.6, 4.6, 0.6, 0.1],
];
const KOPJES: { at: P2; s: number; turn: number; rocks: Rock[] }[] = [
  { at: [128, -52], s: 1, turn: 0.4, rocks: KOPJE_A }, { at: [-116, -14], s: 0.92, turn: 0.9, rocks: KOPJE_B }, { at: [-92, 116], s: 0.85, turn: 2.6, rocks: KOPJE_A },
];
/** Flat-crowned savanna tree. */
function acacia(rnd: () => number): Geo {
  const parts = [paint(revolve([[0.32, 0], [0.18, 3.6]], 5), '#6b4a2e')];
  for (const [x, y, z, r, c] of [[0, 4.4, 0, 2.7, '#6d7337'], [1.7, 3.9, 0.7, 1.8, '#7c7c3c'], [-1.5, 4, -0.7, 2, '#5f6a33']] as const) parts.push(paint(revolve([[r * 0.45, -0.45], [r, 0], [r * 0.62, 0.62], [0, 0.85]], 7).translate(x, y, z), c, 0.2, rnd));
  return merge(parts);
}
const cypress = (rnd: () => number) => merge([paint(revolve([[0.2, 0], [0.17, 0.9]], 5), '#5f4128'), paint(revolve([[0.25, 0.7], [0.92, 1.7], [1, 3.2], [0.78, 5.6], [0.38, 8], [0, 9.6]], 7, 0, Math.PI * 2, true), '#4c5a2e', 0.32, rnd)]);
const lampPost = () => merge([
  revolve([[0.34, 0], [0.34, 0.3], [0.2, 0.42], [0.09, 0.7], [0.07, 3], [0.16, 3.1], [0.16, 3.2], [0.05, 3.3]], 7),
  box(-0.75, 0.75, 3.24, 3.32, -0.04, 0.04), box(-0.04, 0.04, 3.2, 3.9, -0.04, 0.04),
]);

/* ---------- plaza paving ---------- */

/** One sector tile of flagstones with mipmapped joints; the big radial pattern comes from vertex colours. */
function pavingTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d')!, rnd = rng(5);
  c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 2; k++) { const x = (k * 128 + (row % 2) * 64) % 256, v = 214 + Math.floor(rnd() * 40); c.fillStyle = `rgb(${v},${v - 4},${v - 12})`; for (const dx of [0, -256]) c.fillRect(x + dx, row * 64, 128, 64); }
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(80,56,34,${0.03 + rnd() * 0.09})`; c.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 14, 1 + rnd() * 4); }
  c.strokeStyle = 'rgba(66,46,28,.62)'; c.lineWidth = 3;
  for (let row = 0; row < 4; row++) { c.beginPath(); c.moveTo(0, row * 64 + 1); c.lineTo(256, row * 64 + 1); c.stroke(); for (let k = 0; k < 2; k++) { const x = (k * 128 + (row % 2) * 64) % 256; c.beginPath(); c.moveTo(x + 1, row * 64); c.lineTo(x + 1, row * 64 + 64); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function paving(): Geo {
  const pos: number[] = [], uv: number[] = [], col: number[] = [];
  const quad = (pts: [number, number, number][], uvs: P2[], color: THREE.Color) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...pts[k]); uv.push(...uvs[k]); col.push(color.r, color.g, color.b); } };
  const cream = new THREE.Color('#dcc59b'), clay = new THREE.Color('#b9835d'), pale = new THREE.Color('#ead9b6'), dark = new THREE.Color('#8f6547'), c = new THREE.Color();
  const N = BAYS * 2, rings = [43, 44.6, 50, 51, 58, 59, 67, 68, 76, 80];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, r0 = rings[j], r1 = rings[j + 1];
    if (j === 0 || j === 8) c.copy(dark);
    else if (j % 2 === 0) c.copy(pale); // concentric courses
    else c.copy((Math.floor(i / 2) + (j - 1) / 2) % 3 === 0 ? clay : cream); // rays that step sideways ring by ring
    quad([[Math.sin(a) * r0, 0, Math.cos(a) * r0], [Math.sin(b) * r0, 0, Math.cos(b) * r0], [Math.sin(b) * r1, 0, Math.cos(b) * r1], [Math.sin(a) * r1, 0, Math.cos(a) * r1]].reverse() as [number, number, number][],
      [[i, r1 / 3], [i + 1, r1 / 3], [i + 1, r0 / 3], [i, r0 / 3]], c);
  }
  // The avenue: a pale carpet of stone with clay borders, a finger's width above the plaza.
  const strip = (x0: number, x1: number, color: THREE.Color, y: number) => { for (let z = 43.05; z < 76; z += 4.7) { const z1 = Math.min(76, z + 4.7); quad([[x0, y, z], [x0, y, z1], [x1, y, z1], [x1, y, z]], [[z / 3, x0 / 3], [z1 / 3, x0 / 3], [z1 / 3, x1 / 3], [z / 3, x1 / 3]], color); } };
  strip(-3.4, 3.4, pale, 0.03); strip(-4, -3.4, clay, 0.03); strip(3.4, 4, clay, 0.03);
  for (let z = 48; z < 74; z += 6.5) { // diamonds down the middle
    const p = (x: number, dz: number): [number, number, number] => [x, 0.05, z + dz];
    quad([p(-1.5, 0), p(0, 1.5), p(1.5, 0), p(0, -1.5)], [[0, 0], [0.8, 0], [0.8, 0.8], [0, 0.8]], clay); quad([p(-0.8, 0), p(0, 0.8), p(0.8, 0), p(0, -0.8)].map(([x, , q]) => [x, 0.065, q] as [number, number, number]), [[0, 0], [0.4, 0], [0.4, 0.4], [0, 0.4]], cream);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/* ---------- assembly ---------- */

type Mat = 'blocks' | 'stone' | 'marble' | 'gold' | 'bronze' | 'tint' | 'lamp' | 'painted' | 'paving' | 'under';
interface Spot { m: THREE.Matrix4; c?: THREE.Color }
export interface Piece { name: string; geo: Geo; mat: Mat; spots?: Spot[] }

const AVENUE_Z = [47.5, 52, 56.5], LAMP_Z = [47, 52, 57], OBELISKS: P2[] = [[-21, 50], [21, 50]];
/** Free-standing things on the plaza, in WORLD coordinates (not room-local), for anyone who wants to block walking through them. */
export const plazaObstacles: Obstacle[] = [
  ...AVENUE_Z.flatMap((z) => [[-8.5, z, 0.6], [8.5, z, 0.6]] as Obstacle[]), ...LAMP_Z.flatMap((z) => [[-5, z, 0.35], [5, z, 0.35]] as Obstacle[]),
  ...OBELISKS.map(([x, z]) => [x, z, 1.7] as Obstacle),
];
const BANNERS = [-9, -7, -5, -3, 3, 5, 7, 9].filter((b) => b < S3_BREAK[0]);

export function buildExterior(): Piece[] {
  const rnd = rng(1234), pieces: Piece[] = [], blocks: Geo[] = [], stone: Geo[] = [], gilt: Geo[] = [];
  const mat4 = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  /** On the ring: angle a, radius r, facing outwards. */
  const ring = (a: number, r: number, y: number, s = 1, sy = s, sz = s) => mat4(Math.sin(a) * r, y, Math.cos(a) * r, a, s, sy, sz);
  /** Travertine never matches from block to block; lower courses have collected more dust. */
  const tone = (k = 1) => { const v = k * (0.9 + rnd() * 0.16); return new THREE.Color(v, v * (0.955 + rnd() * 0.04), v * (0.88 + rnd() * 0.07)); };
  const lower = Array.from({ length: BAYS - 3 }, (_, i) => i + 2), all = Array.from({ length: BAYS }, (_, i) => i);
  const has3 = (b: number) => b < S3_BREAK[0] || b > S3_BREAK[1], hasA = (b: number) => b < ATTIC_BREAK[0] || b > ATTIC_BREAK[1];
  const bays3 = all.filter(has3), baysA = all.filter(hasA);
  const noBack = (g: Geo) => dropFaces(g, (nx, _ny, nz, x) => nz < -0.9 || (Math.abs(nx) > 0.9 && Math.abs(x) > BAY_W / 2 - 0.05));

  // 1. Wall bays.
  const w = BAY_W + 0.02;
  pieces.push({ name: 'storey 1', mat: 'blocks', spots: lower.map((b) => ({ m: ring(b * STEP, FACE, S1[0]), c: tone(0.92) })), geo: merge([
    noBack(archWall(w, S1[1], 1.45, 0.45, 3.95, 1)), archivolt(1.45, 1.82, 3.95, 0.16, 8), keystone(5.25, 6.1, 0.55, 0.3),
    slab(-2.5, -1.4, 3.75, 3.97, -0.1, 0.14), slab(1.4, 2.5, 3.75, 3.97, -0.1, 0.14), slab(-2.5, 2.5, 0, 0.45, 0, 0.16) ]) });
  pieces.push({ name: 'storey 2', mat: 'blocks', spots: lower.map((b) => ({ m: ring(b * STEP, FACE, S2[0]), c: tone(0.97) })), geo: merge([
    noBack(archWall(w, S2[1] - S2[0], 1.4, 0.9, 3.45, 1.4)), archivolt(1.4, 1.74, 3.45, 0.14, 8), keystone(4.72, 5.4, 0.5, 0.26),
    slab(-2.5, -1.35, 3.27, 3.47, -0.1, 0.12), slab(1.35, 2.5, 3.27, 3.47, -0.1, 0.12), slab(-1.75, 1.75, 0.76, 0.92, -0.1, 0.24) ]) });
  pieces.push({ name: 'storey 3', mat: 'blocks', spots: bays3.map((b) => ({ m: ring(b * STEP, FACE, S3[0]), c: tone(1.02) })), geo: merge([
    archWall(w, S3[1] - S3[0], 1.4, 0.5, 3.35, DEPTH3), archivolt(1.4, 1.74, 3.35, 0.14, 8), keystone(4.62, 5.25, 0.5, 0.26),
    slab(-2.5, -1.35, 3.17, 3.37, -0.1, 0.12), slab(1.35, 2.5, 3.17, 3.37, -0.1, 0.12) ]) });
  const hA = ATTIC[1] - ATTIC[0], win = new THREE.Shape(); win.moveTo(-w / 2, 0); win.lineTo(w / 2, 0); win.lineTo(w / 2, hA); win.lineTo(-w / 2, hA); win.closePath();
  const pane = new THREE.Path(); pane.moveTo(-0.6, 1.25); pane.lineTo(0.6, 1.25); pane.lineTo(0.6, 2.95); pane.lineTo(-0.6, 2.95); pane.closePath(); win.holes.push(pane);
  pieces.push({ name: 'attic', mat: 'blocks', spots: baysA.map((b) => ({ m: ring(b * STEP, FACE, ATTIC[0]), c: tone(1.03) })), geo: merge([
    noBack(tidy(new THREE.ExtrudeGeometry(win, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.6))),
    slab(-0.85, 0.85, 0.98, 1.22, 0, 0.2), slab(-0.95, 0.95, 2.98, 3.24, 0, 0.26), slab(-2.52, -2.14, 0, hA, 0, 0.2), slab(2.14, 2.52, 0, hA, 0, 0.2),
    ...[-1.6, -0.55, 0.55, 1.6].map((x) => slab(x - 0.16, x + 0.16, hA - 0.42, hA, 0, 0.46)) ]) });
  // Shadowed backs of the niches and windows, one plane each.
  const shade = (hex: string) => new THREE.Color(hex);
  pieces.push({ name: 'niche backs', mat: 'tint', geo: tidy(new THREE.PlaneGeometry(1, 1)), spots: [
    ...lower.map((b) => ({ m: ring(b * STEP, FACE - 0.98, 2.9, 3.2, 5.4, 1), c: shade('#33241a') })), ...lower.map((b) => ({ m: ring(b * STEP, FACE - 1.38, S2[0] + 2.8, 3.1, 4.5, 1), c: shade('#6a4a33') })),
    ...baysA.map((b) => ({ m: ring(b * STEP, FACE - 0.58, ATTIC[0] + 2.1, 1.5, 2, 1), c: shade('#33241a') })) ] });

  // 2. The three orders.
  const edges = Array.from({ length: BAYS - 2 }, (_, i) => i + 1); // column e stands between bays e and e + 1
  const LONE = [6, 7, 10, 12]; // third-storey columns still standing in the ruin
  pieces.push({ name: 'doric', mat: 'stone', geo: column('doric', S1[1], 0.42, 7), spots: edges.map((e) => ({ m: ring((e + 0.5) * STEP, R, 0), c: tone(0.97) })) });
  pieces.push({ name: 'ionic', mat: 'stone', geo: column('ionic', S2[1] - S2[0], 0.37, 6, HALF, 0.85), spots: edges.map((e) => ({ m: ring((e + 0.5) * STEP, R, S2[0]), c: tone(1.02) })) });
  const at3 = [0, ...edges, BAYS - 1].filter((e) => has3(e % BAYS) || has3((e + 1) % BAYS));
  pieces.push({ name: 'corinthian', mat: 'stone', geo: column('corinthian', S3[1] - S3[0], 0.35, 6, HALF, 0.6), spots: [
    ...at3.map((e) => ({ m: ring((e + 0.5) * STEP, R, S3[0]), c: tone(1.05) })),
    ...LONE.flatMap((e) => [0, Math.PI].map((t) => ({ m: ring((e + 0.5) * STEP, R - 0.1, S3[0]).multiply(new THREE.Matrix4().makeRotationY(t)), c: tone(1.02) }))) ] });

  // 3. Entablatures, cornices and the plain inner wall.
  const lo3 = (S3_BREAK[1] + 0.5) * STEP, hi3 = Math.PI * 2 + (S3_BREAK[0] - 0.5) * STEP, loA = (ATTIC_BREAK[1] + 0.5) * STEP, hiA = Math.PI * 2 + (ATTIC_BREAK[0] - 0.5) * STEP;
  const span = (a: number, b: number) => Math.round((b - a) / STEP);
  stone.push(revolve(entablature(S1[1], S1[2], 0.85), span(P0, P1), P0, P1, true, true), revolve(entablature(S2[1], S2[2], 0.95), span(P0, P1), P0, P1, true, true));
  stone.push(revolve(entablature(S3[1], S3[2], 1.05), span(lo3, hi3), lo3, hi3, true, true), revolve(entablature(ATTIC[1], ATTIC[2], 1.3), span(loA, hiA), loA, hiA, true, true));
  const gap = Math.asin(3.45 / RI);
  blocks.push(revolve([[RI, S2[1]], [RI, 0]], BAYS, gap, Math.PI * 2 - gap, true), revolve([[RI, ATTIC[1]], [RI, ATTIC[0]]], span(loA, hiA), loA, hiA, true));

  // 4. The broken rim: torn wall ends, stumps along the ledge, and green things that moved in.
  const tear: Geo[] = [], tr = rng(88);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { // courses step down from -x to +x
    const h = Math.max(0.35, 5.2 * Math.pow(1 - i / 6, 1.25) + (tr() - 0.5) * 0.9 - k * 0.5);
    tear.push(block(0.9 + tr() * 0.12, h, 1.32, mat4(-2.08 + i * 0.83, 0, -0.75 - k * 1.25, (tr() - 0.5) * 0.1)));
  }
  const torn = (b: number, y: number, back: boolean, sy = 1): Spot => ({ m: ring(b * STEP, FACE, y, 1, sy, 1).multiply(back ? new THREE.Matrix4().makeTranslation(0, 0, -2.75).multiply(new THREE.Matrix4().makeRotationY(Math.PI)) : new THREE.Matrix4()), c: tone(0.98) });
  const stumps = all.filter((b) => !has3(b) && b !== S3_BREAK[0] && b !== S3_BREAK[1]);
  pieces.push({ name: 'ruin', mat: 'blocks', geo: merge(tear), spots: [
    torn(ATTIC_BREAK[0], ATTIC[0], false, 0.78), torn(S3_BREAK[0], S3[0], false), torn(S3_BREAK[1], S3[0], true), torn(ATTIC_BREAK[1], ATTIC[0], true, 0.78),
    ...stumps.map((b) => torn(b, S3[0], b % 2 === 0, 0.16 + rnd() * 0.3)), torn(ATTIC_BREAK[0] + 1, ATTIC[0], false, 0.2) ] });
  const greens = ['#6f7a3a', '#5d6b33', '#84853f'], shrubs: Spot[] = [];
  for (let i = 0; i < 34; i++) {
    const b = S3_BREAK[0] - 0.4 + rnd() * (S3_BREAK[1] - S3_BREAK[0] + 0.6), hang = rnd() > 0.6, s = 0.35 + rnd() * 0.55;
    shrubs.push({ m: ring(b * STEP, hang ? R + 0.85 : 41 + rnd() * 2, hang ? S2[2] - 0.35 : S2[2] + 0.3 + rnd() * 0.7, s, hang ? s * 1.7 : s * 0.8, s), c: shade(greens[i % 3]) });
  }
  for (let i = 0; i < 5; i++) shrubs.push({ m: ring((ATTIC_BREAK[0] + rnd() * 1.4) * STEP, 42.6, ATTIC[0] + 0.4 + rnd() * 0.5, 0.5 + rnd() * 0.3), c: shade(greens[i % 3]) });
  pieces.push({ name: 'shrubs', mat: 'tint', geo: tidy(new THREE.IcosahedronGeometry(1, 0)), spots: shrubs });

  // 5. The portal: a triumphal front over bays -1, 0 and 1. The opening stays clear for the corridor and gate.
  const PZ = 42.7, HW = 7.25, half = ENTRANCE.W / 2 + 0.01, spring = ENTRANCE.H - ENTRANCE.W / 2;
  blocks.push(archWall(HW * 2, S2[2] - 0.1, half, 0, spring, PZ - FACADE.INNER, 20).translate(0, 0, PZ));
  stone.push(archivolt(half, 3.55, spring, 0.24, 20).translate(0, 0, PZ), keystone(6.9, 8, 0.8, 0.5).translate(0, 0, PZ), box(-3.72, -half, spring - 0.3, spring, PZ, PZ + 0.2), box(half, 3.72, spring - 0.3, spring, PZ, PZ + 0.2));
  const giant = (x: number, z: number, r: number) => stone.push(column('corinthian', 12, r, 12, HALF, 1.7).translate(x, 0, z));
  for (const s of [-1, 1]) { giant(s * 4.5, PZ, 0.5); giant(s * 6.4, PZ - 0.1, 0.42); }
  for (const [hw, y0, y1, z] of [[7.35, 12, 12.35, 43.5], [7.4, 12.35, 12.75, 43.58], [7.3, 12.75, 14.05, 43.45], [7.5, 14.05, 14.3, 43.75], [7.75, 14.3, 14.62, 44.1], [7.95, 14.62, 15, 44.4]] as const) stone.push(box(-hw, hw, y0, y1, 42, z));
  for (let x = -7.2; x <= 7.21; x += 0.6) stone.push(box(x - 0.14, x + 0.14, 14.06, 14.3, 43.7, 43.98)); // dentils
  const apex = 18.9, tri = new THREE.Shape(); tri.moveTo(-7.6, 0); tri.lineTo(7.6, 0); tri.lineTo(0, apex - 15.25); tri.closePath();
  stone.push(tidy(new THREE.ExtrudeGeometry(tri, { depth: 0.95, bevelEnabled: false }).translate(0, 15, 42.95)));
  const slope = Math.atan2(apex - 15, 7.95), rake = Math.hypot(apex - 15, 7.95) + 0.12;
  for (const s of [-1, 1]) for (const [t, z, y] of [[0.3, 44.15, 0], [0.24, 44.45, 0.28]]) { // raking cornice, two steps
    stone.push(tidy(new THREE.BoxGeometry(rake, t, z - 42.95)).translate(-rake / 2 + 0.12, t / 2 + y, (z + 42.95) / 2).rotateZ(slope).applyMatrix4(new THREE.Matrix4().makeTranslation(0, apex - 0.35, 0)));
    if (s === 1) { const g = stone.pop()!; g.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); stone.push(flip(g)); }
  }
  stone.push(box(-0.6, 0.6, apex - 0.1, apex + 0.5, 43.1, 44.3), box(-7.9, -6.9, 15, 15.75, 43.1, 44.3), box(6.9, 7.9, 15, 15.75, 43.1, 44.3));
  stone.push(box(-3.55, 3.55, 8.45, 8.62, PZ, PZ + 0.28), box(-3.55, 3.55, 10.05, 10.22, PZ, PZ + 0.28), box(-3.55, -3.4, 8.62, 10.05, PZ, PZ + 0.22), box(3.4, 3.55, 8.62, 10.05, PZ, PZ + 0.22)); // frame of the motto
  // A gilded sun in the tympanum and a compass rose over the motto.
  const star = (r0: number, r1: number, n: number, d: number) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r0 : r1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return tidy(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })); };
  const hoop = (r0: number, r1: number, d: number, seg = 24) => revolve([[r1, 0], [r1, d], [r0, d], [r0, 0]], seg).rotateX(Math.PI / 2);
  gilt.push(star(0.62, 1.15, 16, 0.12).translate(0, 16.45, 43.9), revolve([[0.62, 0.12], [0.5, 0.3], [0, 0.38]], 16).rotateX(Math.PI / 2).translate(0, 16.45, 43.9));
  gilt.push(hoop(0.62, 0.74, 0.14).translate(0, 11.1, PZ), star(0.14, 0.6, 8, 0.1).translate(0, 11.1, PZ));

  // 6. Plaza furniture that can be merged: parapet round the edge, obelisks with gilded tips.
  const pr = PLAZA_R + 0.6;
  stone.push(revolve([[pr + 0.35, 0], [pr + 0.22, 0.2], [pr + 0.22, 0.82], [pr + 0.36, 0.82], [pr + 0.36, 1], [pr - 0.36, 1], [pr - 0.36, 0.82], [pr - 0.22, 0.82], [pr - 0.22, 0.2], [pr - 0.35, 0]], 60));
  for (const [x, z] of OBELISKS) {
    stone.push(box(x - 1.5, x + 1.5, 0, 0.35, z - 1.5, z + 1.5), box(x - 1.05, x + 1.05, 0.35, 2.1, z - 1.05, z + 1.05), box(x - 1.2, x + 1.2, 2.1, 2.35, z - 1.2, z + 1.2));
    stone.push(revolve([[0.98, 2.35], [0.62, 11.6]], 4, Math.PI / 4, Math.PI * 2.25, true).translate(x, 0, z));
    gilt.push(revolve([[0.64, 11.6], [0, 12.7]], 4, Math.PI / 4, Math.PI * 2.25, true).translate(x, 0, z));
  }
  pieces.push({ name: 'masonry', mat: 'blocks', geo: merge(blocks) }, { name: 'mouldings', mat: 'stone', geo: merge(stone) });

  // 7. Sculpture: figures in every third second-storey arch, urns between; more against the sky.
  const figures: Spot[] = [], urns: Spot[] = [];
  for (const b of lower) { if (b % 3 === 0) figures.push({ m: ring(b * STEP, FACE - 0.62, S2[0] + 0.9, 1.12), c: tone(1.02) }); else if (b % 3 === 1) urns.push({ m: ring(b * STEP, FACE - 0.55, S2[0] + 0.92, 1.05), c: tone(0.98) }); }
  figures.push({ m: mat4(0, apex + 0.5, 43.7, 0, 1.05) }, { m: mat4(-7.4, 15.75, 43.7, -0.25, 0.85) }, { m: mat4(7.4, 15.75, 43.7, 0.25, 0.85) });
  for (const e of [0, ...edges, BAYS - 1]) if (hasA(e) && hasA((e + 1) % BAYS) && e % 2 === 0) urns.push({ m: ring((e + 0.5) * STEP, R + 0.55, ATTIC[2], 0.9), c: tone(1) });
  pieces.push({ name: 'statues', mat: 'marble', geo: statue(), spots: figures.map((f) => ({ m: f.m, c: f.c ?? tone(1.04) })) }, { name: 'urns', mat: 'stone', geo: urn(), spots: urns });

  // 8. Banners hang from gilded rods in front of the third-storey arches. The cloth is modelled on both sides.
  const cloth = (back: boolean) => {
    const g = new THREE.PlaneGeometry(1.7, 6.4, 2, 6).translate(0, -3.2, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y < -6 ? (Math.abs(x) < 0.1 ? -5.6 : -6.6) : y, Math.sin(y * 1.3 + x) * 0.09 - Math.abs(x) * 0.08); }
    g.computeVertexNormals(); const o = g.toNonIndexed(); return back ? flip(o) : o;
  };
  const cloths = BANNERS.map((b) => ring(b * STEP, FACE + 0.72, S3[1] - 0.15));
  pieces.push({ name: 'banners', mat: 'tint', geo: merge([cloth(false), cloth(true)]), spots: cloths.map((m, i) => ({ m, c: shade(i % 2 ? '#2f4a7d' : '#b5432a') })) });
  const emblem = merge([
    revolve([[0.05, -1.05], [0.05, 1.05]], 6).rotateZ(Math.PI / 2), ...[-1.08, 1.08].map((x) => tidy(new THREE.OctahedronGeometry(0.13)).translate(x, 0, 0)),
    box(-0.8, -0.72, -5.2, -0.1, 0.1, 0.13), box(0.72, 0.8, -5.2, -0.1, 0.1, 0.13), hoop(0.42, 0.5, 0.04, 16).translate(0, -2.1, 0.14), star(0.13, 0.4, 6, 0.04).translate(0, -2.1, 0.14),
    box(-0.9, -0.84, -0.03, 0.03, -0.75, 0), box(0.84, 0.9, -0.03, 0.03, -0.75, 0) ]);
  pieces.push({ name: 'banner gilding', mat: 'gold', geo: emblem, spots: cloths.map((m) => ({ m })) }, { name: 'gilding', mat: 'gold', geo: merge(gilt) });

  // 9. Ground, avenue and planting.
  pieces.push({ name: 'inner ground', mat: 'under', geo: tidy(new THREE.CircleGeometry(43.05, 54).rotateX(-Math.PI / 2).translate(0, -0.02, 0)) }, { name: 'paving', mat: 'paving', geo: paving() });
  pieces.push({ name: 'land', mat: 'painted', geo: merge([terrain(), skyline()]) });
  const trees: Spot[] = AVENUE_Z.flatMap((z) => [-8.5, 8.5].map((x) => ({ m: mat4(x, 0, z, rnd() * 6, 0.72, 0.62 + rnd() * 0.08, 0.72) })));
  for (let i = 0; i < 26; i++) { const a = 0.28 + (i / 25) * (Math.PI * 2 - 0.56), r = 82 + rnd() * 2.5; trees.push({ m: mat4(Math.sin(a) * r, -0.1, Math.cos(a) * r, rnd() * 6, 1.05 + rnd() * 0.25, 0.95 + rnd() * 0.45, 1.05 + rnd() * 0.25) }); }
  for (let i = 0; i < 14; i++) { const x = -172 + (rnd() - 0.5) * 110, z = -96 + (rnd() - 0.5) * 60; trees.push({ m: mat4(x, ground(x, z) - 0.3, z, rnd() * 6, 1.4, 1.3 + rnd() * 0.6, 1.4) }); }
  const wild = rng(404); pieces.push({ name: 'cypresses', mat: 'painted', geo: cypress(wild), spots: trees });
  const rocks: Spot[] = [], granite = ['#a79885', '#b3a088', '#998d80', '#b08f74'], savanna: Spot[] = [];
  for (const k of KOPJES) {
    const base = mat4(k.at[0], ground(...k.at), k.at[1], k.turn, k.s);
    k.rocks.forEach(([x, y, z, sx, sy, sz, ry, rz], i) => rocks.push({ m: base.clone().multiply(mat4(x, y, z, ry, sx, sy, sz, 0, rz)), c: shade(granite[i % 4]) }));
    for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, d = 21 + rnd() * 17, x = k.at[0] + Math.sin(a) * d, z = k.at[1] + Math.cos(a) * d; if (Math.hypot(x, z) > 86) savanna.push({ m: mat4(x, ground(x, z) - 0.15, z, rnd() * 6, 1 + rnd() * 0.6) }); }
  }
  pieces.push({ name: 'kopjes', mat: 'tint', geo: boulder(), spots: rocks }, { name: 'acacias', mat: 'painted', geo: acacia(wild), spots: savanna });
  const lamps = LAMP_Z.flatMap((z) => [-5, 5].map((x) => ({ m: mat4(x, 0, z) })));
  pieces.push({ name: 'lamp posts', mat: 'bronze', geo: lampPost(), spots: lamps });
  const globe = () => revolve([[0, -0.16], [0.11, -0.115], [0.16, 0], [0.11, 0.115], [0, 0.16]], 8);
  pieces.push({ name: 'lamp globes', mat: 'lamp', geo: merge([globe().translate(-0.7, 3.5, 0), globe().translate(0.7, 3.5, 0), globe().translate(0, 4.05, 0)]), spots: lamps });
  return pieces;
}

/* ---------- component ---------- */

const sway = { m: new THREE.Matrix4(), t: new THREE.Matrix4() };

function assemble() {
  const pieces = buildExterior(), root = new THREE.Group();
  const tex = pavingTexture();
  const own = { painted: new THREE.MeshLambertMaterial({ vertexColors: true }), paving: new THREE.MeshLambertMaterial({ vertexColors: true, map: tex }) };
  const mats: Record<Mat, () => THREE.Material> = {
    blocks: () => travertine(), stone: travertinePlain, marble: () => marble(), gold, bronze, tint: () => flat('#ffffff'), lamp: () => glow('#ffd79a', 1.1), under: () => flat('#b89a6c'), painted: () => own.painted, paving: () => own.paving,
  };
  const instanced: THREE.InstancedMesh[] = []; let banners: THREE.InstancedMesh | null = null, gilding: THREE.InstancedMesh | null = null; let rest: THREE.Matrix4[] = [];
  for (const p of pieces) {
    let mesh: THREE.Mesh;
    if (p.spots) {
      const im = new THREE.InstancedMesh(p.geo, mats[p.mat](), p.spots.length); mesh = im; instanced.push(im);
      p.spots.forEach((s, i) => { im.setMatrixAt(i, s.m); if (s.c) im.setColorAt(i, s.c); });
      if (p.name === 'banners') { banners = im; rest = p.spots.map((s) => s.m); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
      if (p.name === 'banner gilding') { gilding = im; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    } else mesh = new THREE.Mesh(p.geo, mats[p.mat]());
    mesh.name = p.name; mesh.matrixAutoUpdate = false; mesh.raycast = () => {}; root.add(mesh);
  }
  const wave = (t: number) => {
    if (!banners || !gilding) return;
    for (let i = 0; i < rest.length; i++) {
      sway.m.multiplyMatrices(rest[i], sway.t.makeRotationX(-0.02 + Math.sin(t * 0.9 + i * 1.3) * 0.022 + Math.sin(t * 2.1 + i) * 0.008));
      banners.setMatrixAt(i, sway.m); gilding.setMatrixAt(i, sway.m);
    }
    banners.instanceMatrix.needsUpdate = gilding.instanceMatrix.needsUpdate = true;
  };
  const dispose = () => { for (const p of pieces) p.geo.dispose(); for (const m of instanced) m.dispose(); own.painted.dispose(); own.paving.dispose(); tex.dispose(); };
  return { root, wave, dispose };
}

export default function Exterior() {
  const scene = useMemo(assemble, []);
  const still = useRef(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)'); const set = () => { still.current = q.matches; };
    set(); q.addEventListener('change', set); return () => q.removeEventListener('change', set);
  }, []);
  useEffect(() => () => scene.dispose(), [scene]);
  useFrame(({ clock }) => { if (!still.current) scene.wave(clock.elapsedTime); });
  return (
    <group>
      <primitive object={scene.root} dispose={null} />
      <TextPanel width={13.2} height={1.2} position={[0, 13.4, 43.47]} background="#dcc79e" ink="#4a3019" lines={[{ text: 'TINEVIMBO MUSINGADI', size: 7, font: 'display', gap: 0 }]} />
      <TextPanel width={6.8} height={1.43} position={[0, 9.335, 42.75]} background="#dcc79e" ink="#7d2f1f" lines={[{ text: 'INGEGNO · RICERCA · ARTE', size: 3.6, font: 'display', gap: 0 }]} />
    </group>
  );
}
