'use client';
// Origins: a working diorama of the flood-warning gadget, the ISEF and Science Buskers photos, and the bench it was built on.
// Also exports the small sculpting kit that Victories and Life use (static props are merged into one mesh per material).
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import sizes from '@/content/photo-sizes.json';
import type { Obstacle } from '../layout';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import Picture from '../shared/Picture';
import TextPanel from '../shared/TextPanel';
import { glow, travertinePlain, wood } from '../shared/materials';

/* ───────────────────────── sculpting kit ───────────────────────── */

export type V3 = [number, number, number];

/** Collects coloured primitives and merges them into one geometry, so a whole room of props costs one draw call per material. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  get empty() { return this.parts.length === 0; }
  /** Everything added inside `fn` is placed relative to this transform. */
  at(p: V3, r: V3, fn: () => void, s = 1) {
    const saved = this.m.clone();
    this.m.multiply(matrix(p, r, s)); fn(); this.m.copy(saved);
  }
  /** `color` null keeps the geometry's own vertex colours. */
  add(geo: THREE.BufferGeometry, color: string | null, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(matrix(p, r, s)).applyMatrix4(this.m);
    const n = g.attributes.position.count;
    if (color !== null) {
      const c = new THREE.Color(color), a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    this.parts.push(g);
  }
  box(w: number, h: number, d: number, color: string, p?: V3, r?: V3) { this.add(new THREE.BoxGeometry(w, h, d), color, p, r); }
  cyl(top: number, bottom: number, h: number, color: string, p?: V3, r?: V3, seg = 14) { this.add(new THREE.CylinderGeometry(top, bottom, h, seg), color, p, r); }
  ball(rad: number, color: string, p?: V3, s?: number | V3, r?: V3, seg = 12) { this.add(new THREE.SphereGeometry(rad, seg, Math.max(5, Math.round(seg * 0.7))), color, p, r, s); }
  /** A straight rod between two points. */
  rod(a: V3, b: V3, rad: number, color: string, seg = 6) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rad, rad, len, seg); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.add(g, color, a);
  }
  /** A smooth tube through points; `end` scales the radius at the far end. */
  tube(pts: V3[], rad: number, color: string, seg = 16, end = 1, radial = 7) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, seg, rad, radial);
    if (end !== 1) {
      const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i <= seg; i++) {
        curve.getPointAt(i / seg, c); const k = 1 + (end - 1) * (i / seg);
        for (let j = 0; j <= radial; j++) { const n = i * (radial + 1) + j; v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(k).add(c); pos.setXYZ(n, v.x, v.y, v.z); }
      }
    }
    this.add(g, color);
  }
  /** A turned profile. List points up the outside first, then across and down the inside. */
  lathe(pts: [number, number][], color: string, p?: V3, seg = 40) { this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), color, p); }
  /** A flat outline given thickness, centred on z = 0. */
  slab(outline: [number, number][], depth: number, color: string, p?: V3, r?: V3, s?: number | V3) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2); this.add(g, color, p, r, s);
  }
  /** `tile` in metres re-projects the texture so stone and wood keep their grain size on every shape. */
  build(tile = 0) {
    const g = mergeGeometries(this.parts, false); this.parts = [];
    if (tile) {
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i += 3) {
        const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
        for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j); if (ny > nx && ny > nz) uv.setXY(j, x / tile, z / tile); else uv.setXY(j, (nx > nz ? z : x) / tile, y / tile); }
      }
    }
    return g;
  }
}
function matrix(p: V3, r: V3, s: number | V3) {
  const k = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), k);
}

let paintMat: THREE.MeshStandardMaterial | undefined, metalMat: THREE.MeshStandardMaterial | undefined;
/** Matte and metallic materials that take their colour from the vertices. Shared for the life of the page, like materials.ts. */
export const paint = () => (paintMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
export const metal = () => (metalMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45, emissive: '#3a2408', emissiveIntensity: 0.35 }));

const waters = new Map<string, THREE.MeshStandardMaterial>();
/** Rippled water. Scroll `map.offset` to make it flow. */
export function water(key: string, color: string, rx: number, ry: number, opacity = 0.86) {
  let m = waters.get(key);
  if (!m) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d')!; c.fillStyle = color; c.fillRect(0, 0, 256, 256);
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 256, y = rnd() * 256, l = 20 + rnd() * 60, b = 2 + rnd() * 4;
      c.strokeStyle = rnd() > 0.45 ? `rgba(232,246,244,${0.12 + rnd() * 0.4})` : `rgba(18,50,62,${0.12 + rnd() * 0.25})`; c.lineWidth = 1 + rnd() * 2.4;
      for (const ox of [-256, 0]) { c.beginPath(); c.moveTo(x + ox, y); c.quadraticCurveTo(x + ox + l / 2, y - b, x + ox + l, y); c.stroke(); } // wraps in x so the seam never shows
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    m = new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity, roughness: 0.22 }); waters.set(key, m);
  }
  return m;
}

export interface Buckets { paint: Kit; metal: Kit; stone: Kit; wood: Kit; glow: Kit }
/** Draws a room's fixed props once and merges them, one mesh per material used. `draw` must be a module-level function. */
export function Sculpture({ draw, stone, light = '#ffb560' }: { draw: (b: Buckets) => void; stone: THREE.Material; light?: string }) {
  const geo = useMemo(() => {
    const b: Buckets = { paint: new Kit(), metal: new Kit(), stone: new Kit(), wood: new Kit(), glow: new Kit() };
    draw(b);
    return (Object.keys(b) as (keyof Buckets)[]).filter((k) => !b[k].empty).map((k) => ({ k, g: b[k].build(k === 'stone' ? 3 : k === 'wood' ? 1.6 : 0) }));
  }, [draw]);
  useEffect(() => () => geo.forEach(({ g }) => g.dispose()), [geo]);
  const mats = { paint: paint(), metal: metal(), stone, wood: wood(), glow: glow(light) };
  return <>{geo.map(({ k, g }) => <mesh key={k} geometry={g} material={mats[k]} />)}</>;
}
/** One merged, vertex-coloured geometry for a part that moves. */
export function useKit(draw: (k: Kit) => void) {
  const geo = useMemo(() => { const k = new Kit(); draw(k); return k.build(); }, [draw]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}
export function useReduced() { return useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []); }
/** Invisible click target for props that live in the merged mesh: raycast, never drawn. */
export function Hit({ size, position }: { size: V3; position?: V3 }) { return <mesh visible={false} position={position}><boxGeometry args={size} /></mesh>; }

/** A framed photo with a handwritten caption under it. */
export function Photo({ id, name, caption, label, panel, position, rotation, maxW = 2.4, maxH = 2.2, plaque = true }: {
  id: string; name: keyof typeof sizes; caption: string; label: string; panel: Panel; position: V3; rotation: V3; maxW?: number; maxH?: number; plaque?: boolean;
}) {
  const { w, h } = sizes[name], aspect = w / h, high = Math.min(maxH, maxW / aspect);
  const full = useMemo(() => ({ image: `/photos/${name}.webp`, credit: caption, ...panel }), [name, caption, panel]);
  return (
    <Exhibit id={id} label={label} panel={full} radius={2.8} anchor={[0, 1.6 - position[1], 0.9]} position={position} rotation={rotation}>
      <Picture src={`/photos/${name}.webp`} aspect={aspect} maxW={maxW} maxH={maxH} />
      {plaque && <TextPanel width={1.9} height={0.28} position={[0, -high / 2 - 0.34, 0.04]} lines={[{ text: caption, size: 5.6, font: 'hand', gap: 0 }]} />}
    </Exhibit>
  );
}

export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rough = (x: number, z: number) => Math.sin(x * 3.1 + z * 1.7) * 0.5 + Math.sin(z * 4.1 - x * 2.3 + 1.3) * 0.3 + Math.sin(x * 6.7 + 2) * Math.sin(z * 5.9) * 0.2;
/** A round, faceted piece of landscape. `tint` picks each facet's colour from its centre. */
export function land(R: number, rings: number, segs: number, height: (x: number, z: number) => number, tint: (x: number, y: number, z: number) => string) {
  const g0 = new THREE.RingGeometry(0.001, R, segs, rings); g0.rotateX(-Math.PI / 2);
  const p0 = g0.attributes.position;
  for (let i = 0; i < p0.count; i++) p0.setY(i, height(p0.getX(i), p0.getZ(i)));
  const g = g0.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    c.set(tint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
    for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/* ───────────────────────── the river valley ───────────────────────── */

const CZ = 10, R = 2.75; // diorama centre and radius
const LOW = 0.72, MARK = 0.86, HIGH = 0.905; // water heights: normal, warning mark, flood
const DROP = -0.22; // the whole table is set low enough to look down into the river
const SAFE: [number, number] = [-1.4, -1.5]; // the knoll people walk to
const river = (x: number) => 0.35 * Math.sin(x * 1.25) + 0.1;
function ground(x: number, z: number) {
  const r = Math.hypot(x, z); if (r > R - 0.03) return 0.5;
  const d = z - river(x); let y = 0.6 + 0.34 * ss(0.2, 1.1, Math.abs(d));
  if (d > 0) y += ss(0.85, 2.1, d) * (0.8 + 0.4 * rough(x, z)) * ss(R, R - 0.7, r);
  else y += ss(0.7, 1.6, -d) * 0.02 * (1 + rough(x, z)) + 0.28 * Math.exp(-((x - SAFE[0]) ** 2 + (z - SAFE[1]) ** 2) / 0.16);
  return y;
}
const huts: [number, number, number][] = [[0.84, -1.12, 1.1], [1.26, -0.84, 0.95], [1.68, -1.16, 1.15], [1.2, -1.45, 1.2], [1.62, -1.68, 0.95], [0.76, -1.78, 1], [2.1, -0.74, 0.9]];
const TOWER: V3 = [-0.35, 0.88, 0.82];
const BEACON: V3 = [TOWER[0], 2.24, TOWER[2]];

function drawOrigins({ paint: k, metal: m, stone, wood: w, glow: g }: Buckets) {
  // drum and rim
  stone.lathe([[3, 0], [3, 0.12], [2.86, 0.18], [2.8, 0.26], [2.8, 0.52], [2.88, 0.6], [2.96, 0.64], [2.96, 0.73], [2.74, 0.73], [2.74, 0.38]], '#ffffff', [0, 0, CZ], 56);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; m.ball(0.045, '#b58a45', [Math.sin(a) * 2.8, 0.4, CZ + Math.cos(a) * 2.8], 1, undefined, 8); }

  k.at([0, DROP, CZ], [0, 0, 0], () => {
    k.add(land(R, 38, 92, ground, (x, y, z) => {
      const n = rough(x * 3, z * 3);
      if (y < 0.74) return n > 0 ? '#8a6a44' : '#7b5c3a';
      if (y < 0.88) return n > 0 ? '#c2a064' : '#b08f56';
      if (y < 1.12) return n > 0.25 ? '#a9a24e' : n > -0.2 ? '#8f9444' : '#7c863c';
      if (y < 1.5) return n > 0 ? '#647a3a' : '#566c34';
      return n > 0 ? '#8d8068' : '#75694f';
    }), null);
    // round thatched houses
    for (const [x, z, s] of huts) k.at([x, ground(x, z) - 0.02, z], [0, x * 2.1, 0], () => {
      k.cyl(0.13, 0.135, 0.17, '#c08556', [0, 0.085, 0]);
      k.cyl(0.136, 0.138, 0.045, '#f0dfbd', [0, 0.035, 0]);
      k.add(new THREE.ConeGeometry(0.215, 0.2, 14), '#b08a43', [0, 0.255, 0]);
      k.add(new THREE.ConeGeometry(0.12, 0.12, 14), '#8d6a2e', [0, 0.315, 0]);
      k.ball(0.02, '#5f4520', [0, 0.375, 0], 1, undefined, 6);
      k.box(0.06, 0.115, 0.02, '#4a2a18', [0, 0.06, -0.13]);
    }, s);
    // cattle kraal, maize rows, footbridge
    for (let i = 0; i < 13; i++) { const a = (i / 14) * Math.PI * 2, x = -0.75 + Math.cos(a) * 0.2, z = -1.12 + Math.sin(a) * 0.17; k.cyl(0.011, 0.014, 0.12, '#6b4a2c', [x, ground(x, z) + 0.05, z], undefined, 5); }
    for (const z of [-1.18, -1.06]) k.at([-0.75, ground(-0.75, z), z], [0, z * 9, 0], () => { k.box(0.11, 0.055, 0.05, '#7a4526', [0, 0.065, 0]); k.box(0.04, 0.04, 0.035, '#f0e2c8', [0.07, 0.09, 0]); for (const lx of [-0.04, 0.04]) k.box(0.014, 0.045, 0.04, '#5a3018', [lx, 0.02, 0]); });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const x = -0.4 + i * 0.13, z = -2.1 + j * 0.085; k.add(new THREE.ConeGeometry(0.03, 0.12, 4), (i + j) % 3 ? '#5f8a35' : '#83a043', [x, ground(x, z) + 0.05, z]); }
    k.at([-1.55, 0.95, river(-1.55)], [0, 0.12, 0], () => {
      for (let i = 0; i < 19; i++) k.box(0.2, 0.018, 0.075, i % 2 ? '#8a6238' : '#775230', [0, 0.05 * Math.cos((i - 9) / 6), (i - 9) * 0.095]);
      for (const x of [-0.1, 0.1]) { k.rod([x, 0.16, -0.85], [x, 0.16, 0.85], 0.009, '#5b3c20'); for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) k.cyl(0.011, 0.011, z === 0 ? 0.55 : 0.3, '#5b3c20', [x, z === 0 ? -0.1 : 0.02, z], undefined, 5); }
    });
    // flat-topped acacias near the river, darker trees up the hill
    for (const [x, z, s] of [[2.1, -0.1, 1], [-2.1, -0.95, 0.9], [-0.75, -2.15, 0.9], [2.1, -1.3, 0.9], [0.95, 1.62, 0.9], [-1.9, 0.95, 1]] as V3[]) k.at([x, ground(x, z) - 0.02, z], [0, x, 0], () => {
      k.tube([[0, 0, 0], [0.02, 0.14, 0], [0.09, 0.27, 0]], 0.02, '#6a4a30', 5, 0.6, 5); k.tube([[0.02, 0.13, 0], [-0.07, 0.25, 0.03]], 0.013, '#6a4a30', 3, 0.6, 5);
      k.add(new THREE.IcosahedronGeometry(0.2, 1), '#5c7a34', [0.03, 0.3, 0], undefined, [1, 0.27, 0.9]); k.add(new THREE.IcosahedronGeometry(0.13, 1), '#6f8c3c', [-0.05, 0.35, 0.03], undefined, [1, 0.26, 1]);
    }, s);
    for (let i = 0; i < 26; i++) { const a = 0.35 + (i / 26) * 2.4, r = 1.55 + ((i * 37) % 10) * 0.085, x = Math.cos(a) * r, z = Math.sin(a) * r + 0.12; if (z - river(x) < 0.95 || Math.abs(x - TOWER[0]) < 0.3) continue; const s = 0.7 + ((i * 13) % 7) * 0.08; k.add(new THREE.ConeGeometry(0.085 * s, 0.26 * s, 7), i % 2 ? '#3f5c2c' : '#4d6b31', [x, ground(x, z) + 0.12 * s, z]); }
    // rain cloud over the headwaters
    for (const [x, y, z, r, c] of [[0.9, 2.78, 1.45, 0.3, '#b9c0c4'], [1.24, 2.74, 1.4, 0.23, '#a5adb3'], [0.55, 2.73, 1.5, 0.24, '#aab2b7'], [0.8, 2.92, 1.5, 0.22, '#d3d6d5'], [1.08, 2.9, 1.42, 0.19, '#c8cccc']] as [number, number, number, number, string][]) k.add(new THREE.IcosahedronGeometry(r, 2), c, [x, y, z], undefined, [1.15, 0.72, 0.9]);
    // the gauge: a striped staff with the warning mark in red
    k.at([0.12, 0, river(0.12) - 0.3], [0, 0, 0], () => {
      k.box(0.075, 0.8, 0.03, '#f4ead2', [0, 0.92, 0]);
      for (let y = 0.6; y < 1.3; y += 0.08) k.box(0.045, 0.02, 0.034, '#2b3b45', [0.015, y, 0]);
      k.box(0.15, 0.035, 0.05, '#c2301e', [0, MARK, 0]); k.add(new THREE.ConeGeometry(0.05, 0.1, 4), '#c2301e', [0.13, MARK, 0], [0, 0, Math.PI / 2]);
    });
    // the sensor tower
    k.at(TOWER, [0, 0, 0], () => {
      const H = 1.24, leg = (sx: number, sz: number, y: number): V3 => { const q = 0.2 - 0.13 * (y / H); return [sx * q, y, sz * q]; };
      const cs: [number, number][] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
      cs.forEach(([a, b], i) => {
        const [c, d] = cs[(i + 1) % 4];
        k.rod(leg(a, b, -0.08), leg(a, b, H), 0.016, '#e9e2d0');
        for (const [y0, y1] of [[0, 0.44], [0.44, 0.84], [0.84, H]]) { k.rod(leg(a, b, y0), leg(c, d, y1), 0.008, '#c9c0aa', 5); k.rod(leg(c, d, y0), leg(a, b, y1), 0.008, '#c9c0aa', 5); k.rod(leg(a, b, y1), leg(c, d, y1), 0.01, i % 2 ? '#c2301e' : '#e9e2d0', 5); }
      });
      k.box(0.22, 0.03, 0.22, '#4d4a44', [0, H + 0.01, 0]);
      k.box(0.2, 0.24, 0.13, '#eef0ea', [0, 0.66, -0.13]); k.box(0.12, 0.07, 0.01, '#274c3a', [0, 0.71, -0.2]); k.box(0.03, 0.03, 0.012, '#e2a52c', [-0.04, 0.6, -0.2]); // electronics box
      k.at([0.24, 1.04, -0.04], [-0.75, 0, 0], () => { k.box(0.34, 0.02, 0.24, '#d8dcdc', [0, 0, 0], [Math.PI / 2, 0, 0]); for (const x of [-0.08, 0.08]) k.box(0.145, 0.215, 0.012, '#1f3f74', [x, 0, -0.012]); }); // solar panel
      k.rod([0, 0.5, 0], [0, 0.5, -0.86], 0.014, '#8b8778'); k.rod([0, 0.84, 0], [0, 0.5, -0.6], 0.006, '#8b8778');
      k.box(0.11, 0.08, 0.11, '#2f5e86', [0, 0.45, -0.84]); k.cyl(0.032, 0.045, 0.05, '#e8e8e2', [0, 0.39, -0.84]); // the sensor over the water
      k.tube([[0.03, 0.47, -0.8], [0.05, 0.38, -0.45], [0.03, 0.6, -0.16]], 0.007, '#c2301e', 10);
      k.rod([0.08, H, 0.08], [0.08, H + 0.42, 0.08], 0.006, '#4d4a44');
    });
  });
  m.cyl(0.05, 0.07, 0.05, '#8d6a35', [BEACON[0], BEACON[1] - 0.075 + DROP, CZ + BEACON[2]]);
  m.box(1.5, 0.05, 0.62, '#8d6a35', [0, 0.93 + DROP, CZ - 3.02], [-0.62, 0, 0]); // reading desk for the status board

  // the bench
  w.box(0.95, 0.09, 2.7, '#ffffff', [-6.35, 0.95, 4.4]);
  for (const z of [3.2, 5.6]) for (const x of [-6.7, -6]) w.box(0.1, 0.92, 0.1, '#ffffff', [x, 0.46, z]);
  w.box(0.75, 0.05, 2.4, '#ffffff', [-6.35, 0.3, 4.4]);
  k.at([-6.35, 1, 4.4], [0, Math.PI / 2, 0], () => { // now +z faces the visitor and +x runs towards the door
    k.box(1.5, 0.012, 0.78, '#3c6b58', [0, 0.004, 0]); // cutting mat
    // microcontroller
    k.at([-0.32, 0.06, 0.04], [0.16, 0.12, 0], () => {
      k.box(0.5, 0.025, 0.34, '#12678a'); k.box(0.12, 0.05, 0.1, '#c9ccd0', [-0.22, 0.035, -0.09]); k.box(0.1, 0.055, 0.08, '#20201f', [-0.22, 0.035, 0.1]);
      k.box(0.2, 0.03, 0.065, '#1c1c1e', [0.08, 0.028, 0.05]); k.box(0.05, 0.02, 0.05, '#1c1c1e', [-0.06, 0.022, -0.03]);
      for (const z of [-0.145, 0.145]) { k.box(0.32, 0.05, 0.035, '#171717', [0.06, 0.035, z]); for (let i = 0; i < 9; i++) k.box(0.012, 0.004, 0.012, '#d9b04a', [-0.07 + i * 0.033, 0.062, z]); }
      for (let i = 0; i < 7; i++) for (const z of [0.012, 0.09]) k.box(0.01, 0.012, 0.02, '#d5d5d5', [0 + i * 0.027, 0.018, z]);
      k.ball(0.016, '#e8492c', [0.19, 0.03, -0.06], 1, undefined, 7); k.ball(0.016, '#58c04a', [0.19, 0.03, -0.02], 1, undefined, 7);
    });
    // breadboard and jumper wires
    k.at([0.36, 0.04, 0.08], [0, -0.1, 0], () => { k.box(0.5, 0.05, 0.28, '#f3eee0'); k.box(0.48, 0.004, 0.02, '#c8c1ae', [0, 0.026, 0]); k.box(0.47, 0.004, 0.008, '#c2301e', [0, 0.026, 0.115]); k.box(0.47, 0.004, 0.008, '#2a5fa8', [0, 0.026, -0.115]); for (let i = 0; i < 14; i++) for (const z of [-0.07, -0.04, 0.04, 0.07]) k.box(0.01, 0.003, 0.01, '#5c564a', [-0.215 + i * 0.033, 0.026, z]); k.box(0.12, 0.035, 0.05, '#1c1c1e', [0.08, 0.04, 0]); k.cyl(0.03, 0.03, 0.08, '#2b4f8a', [-0.14, 0.06, 0.05]); });
    ['#c2301e', '#e0a21f', '#2d8a4e', '#2a5fa8', '#1f1f1f'].forEach((c, i) => k.tube([[-0.3 + i * 0.045, 0.13, i % 2 ? 0.19 : -0.09], [-0.12 + i * 0.05, 0.3 + (i % 3) * 0.05, 0.05], [0.12 + i * 0.05, 0.24, 0.08], [0.2 + i * 0.07, 0.07, i % 2 ? 0.13 : 0.02]], 0.009, c, 16));
    // soldering iron resting in its coil
    k.at([0.93, 0, -0.02], [0, -0.35, 0], () => {
      k.box(0.24, 0.04, 0.4, '#3a3d42', [0, 0.02, 0]); k.box(0.12, 0.035, 0.1, '#d9a53a', [0, 0.045, 0.13]);
      k.at([0, 0.17, -0.04], [-0.75, 0, 0], () => {
        const coil: V3[] = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 14; coil.push([Math.cos(a) * (0.05 + i * 0.0004), Math.sin(a) * (0.05 + i * 0.0004), -0.13 + i * 0.0043]); }
        k.tube(coil, 0.006, '#b9bdc0', 150, 1, 4);
        k.rod([0, 0, 0.16], [0, 0, -0.1], 0.013, '#d2d5d6'); k.cyl(0.036, 0.028, 0.26, '#1e6fa8', [0, 0, 0.3], [Math.PI / 2, 0, 0]); k.cyl(0.045, 0.045, 0.025, '#e0761f', [0, 0, 0.17], [Math.PI / 2, 0, 0]);
      });
      k.tube([[0, 0.02, 0.36], [0.08, 0.012, 0.36], [0.22, 0.012, 0.32], [0.24, 0.012, -0.2], [0.1, 0.012, -0.36]], 0.012, '#1c1c1e', 18);
    });
    // solder reel and multimeter
    k.at([-0.86, 0, 0.16], [0, 0.4, 0], () => { for (const y of [0.012, 0.118]) k.cyl(0.085, 0.085, 0.014, '#c2301e', [0, y, 0], undefined, 18); k.cyl(0.055, 0.055, 0.1, '#c5c9cc', [0, 0.065, 0], undefined, 18); k.tube([[0.05, 0.08, 0.03], [0.14, 0.05, 0.08], [0.2, 0.012, 0.02]], 0.005, '#c5c9cc', 8); });
    k.at([-0.92, 0.17, -0.18], [-0.25, 0.3, 0], () => { k.box(0.2, 0.34, 0.07, '#e3b01f'); k.box(0.15, 0.09, 0.012, '#b7c7a4', [0, 0.1, 0.037]); k.cyl(0.045, 0.045, 0.02, '#26262a', [0, -0.04, 0.04], [Math.PI / 2, 0, 0], 16); k.box(0.01, 0.04, 0.006, '#ffffff', [0, -0.03, 0.053]); });
    // bench lamp
    k.at([0.6, 0, -0.3], [0, 0, 0], () => { k.cyl(0.11, 0.12, 0.03, '#8f2f24', [0, 0.015, 0], undefined, 18); k.rod([0, 0.03, 0], [-0.1, 0.42, 0], 0.012, '#8f2f24'); k.rod([-0.1, 0.42, 0], [0, 0.74, 0.12], 0.012, '#8f2f24'); k.add(new THREE.CylinderGeometry(0.04, 0.13, 0.16, 18, 1, true), '#8f2f24', [0, 0.7, 0.2], [-0.5, 0, 0]); });
  });
  g.at([-6.35, 1, 4.4], [0, Math.PI / 2, 0], () => { g.ball(0.05, '#fff', [0.6, 0.67, -0.085]); g.at([0.93, 0, -0.02], [0, -0.35, 0], () => g.at([0, 0.17, -0.04], [-0.75, 0, 0], () => g.add(new THREE.ConeGeometry(0.013, 0.05, 8), '#fff', [0, 0, -0.125], [-Math.PI / 2, 0, 0]))); });

  // aloes in clay pots at the far corners
  for (const x of [-5.7, 5.7]) k.at([x, 0, 16.3], [0, x, 0], () => {
    k.lathe([[0.24, 0], [0.38, 0.32], [0.4, 0.5], [0.44, 0.52], [0.44, 0.62], [0.37, 0.62], [0.36, 0.54], [0.001, 0.54]], '#b5653a', undefined, 22);
    for (let i = 0; i < 18; i++) { const a = i * 2.4, t = 0.3 + (i % 6) * 0.17; k.at([0, 0.52, 0], [0, a, 0], () => k.tube([[0, 0, 0.04], [0, 0.4 * Math.cos(t * 0.6), 0.16 + t * 0.2], [0, 0.72 * Math.cos(t * 0.85), 0.24 + t * 0.62]], 0.055, i % 2 ? '#6d8a55' : '#7f9c62', 6, 0.08, 5)); }
    k.rod([0, 0.6, 0], [0.04, 1.5, 0], 0.018, '#7a6a3a'); for (let i = 0; i < 16; i++) k.at([0.03 + i * 0.001, 1.15 + i * 0.026, 0], [0, i * 2.2, 0], () => k.cyl(0.016, 0.022, 0.12, i > 9 ? '#e0761f' : '#d4492a', [0, 0, 0.045], [1.9, 0, 0], 5));
  });
}

const DRY = new THREE.Color('#58c07a'), RED = new THREE.Color('#ff2a12');
const CYCLE = 28, PEOPLE = 7, RINGS = 4;
/** The river's day: low, rising with the rain, flood, falling. */
const levelAt = (u: number) => LOW + (HIGH - LOW) * (ss(3, 14, u) - ss(19, 25, u));

function Valley() {
  const reduced = useReduced();
  const waterRef = useRef<THREE.Mesh>(null), rings = useRef<THREE.InstancedMesh>(null), folk = useRef<THREE.InstancedMesh>(null), rain = useRef<THREE.LineSegments>(null);
  const calm = useRef<THREE.Group>(null), alert = useRef<THREE.Group>(null);
  const flee = useRef(reduced ? 1 : 0);
  const own = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 0.42, x = 0.9 + Math.cos(a) * r * 1.2, z = 1.45 + Math.sin(a) * r * 0.7; for (let y = 1.75 + (i % 5) * 0.06; y < 2.7; y += 0.3) pts.push(x, y, z, x + 0.01, y - 0.12, z); }
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const body = new Kit(); body.cyl(0.018, 0.03, 0.08, '#ffffff', [0, 0.04, 0], undefined, 7); body.ball(0.021, '#4a2c1c', [0, 0.1, 0], 1, undefined, 7);
    return {
      rainGeo, folkGeo: body.build(), ringGeo: new THREE.RingGeometry(0.94, 1, 48),
      rainMat: new THREE.LineBasicMaterial({ color: '#8fb4c6', transparent: true, opacity: 0.7 }),
      ringMat: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      folkMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#f5e8d8', emissive: '#58c07a', emissiveIntensity: 1, roughness: 0.3 }),
      o: new THREE.Object3D(), q: new THREE.Quaternion(), c: new THREE.Color(),
    };
  }, []);
  useEffect(() => {
    const cloth = ['#c2301e', '#2a5fa8', '#e0a21f', '#7a3f8a', '#2d8a4e', '#d46a8a', '#f0e6d0'];
    for (let i = 0; i < PEOPLE; i++) folk.current?.setColorAt(i, own.c.set(cloth[i]));
    if (folk.current?.instanceColor) folk.current.instanceColor.needsUpdate = true;
    return () => { for (const k of ['rainGeo', 'folkGeo', 'ringGeo', 'rainMat', 'ringMat', 'folkMat', 'lamp'] as const) own[k].dispose(); };
  }, [own]);
  const river3 = water('river', '#4b8295', 2.2, 3.4);

  useFrame(({ clock, camera }, dt) => {
    const t = reduced ? 16.3 : clock.elapsedTime, u = t % CYCLE, level = levelAt(u), alarm = level > MARK;
    const { o, q, c, lamp } = own;
    if (waterRef.current) waterRef.current.position.y = level + (reduced ? 0 : Math.sin(t * 1.7) * 0.004);
    river3.map!.offset.x = -(t * (0.05)) % 1;
    if (rain.current) { rain.current.visible = !reduced && u > 1 && u < 14.5; rain.current.position.y = -((t * 1.5) % 0.3); }
    if (calm.current) calm.current.visible = !alarm;
    if (alert.current) alert.current.visible = alarm;
    // 1.4 flashes a second while warning, a slow green heartbeat otherwise
    lamp.emissive.copy(alarm ? RED : DRY);
    lamp.emissiveIntensity = reduced ? 1.8 : alarm ? (Math.sin(t * Math.PI * 2.8) > -0.2 ? 2.6 : 0.5) : 0.5 + 0.7 * Math.max(0, Math.sin(t * 2)) ** 4;
    const rm = rings.current;
    if (rm) {
      rm.visible = alarm;
      if (alarm && rm.parent) {
        rm.parent.getWorldQuaternion(q).invert().multiply(camera.quaternion);
        for (let i = 0; i < RINGS; i++) {
          const p = (t * 0.55 + i / RINGS) % 1;
          o.position.set(BEACON[0], BEACON[1], BEACON[2]); o.quaternion.copy(q); o.scale.setScalar(0.1 + p * 1.15); o.updateMatrix();
          rm.setMatrixAt(i, o.matrix); rm.setColorAt(i, c.copy(RED).multiplyScalar((1 - p) * (1 - p)));
        }
        rm.instanceMatrix.needsUpdate = true; if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
      }
    }
    // the village walks to high ground when the beacon goes red, and home again after
    if (!reduced) flee.current = Math.min(1, Math.max(0, flee.current + (alarm ? 1 : -1) * Math.min(dt, 0.1) * 0.2));
    if (folk.current) {
      for (let i = 0; i < PEOPLE; i++) {
        const e = ss(i * 0.06, 0.6 + i * 0.06, flee.current), a = i * 2.4, r = 0.05 + i * 0.022;
        const x = huts[i][0] - 0.05 + (SAFE[0] + Math.cos(a) * r - huts[i][0] + 0.05) * e, z = huts[i][1] - 0.22 + (SAFE[1] + Math.sin(a) * r - huts[i][1] + 0.22) * e;
        o.position.set(x, ground(x, z) + (e > 0 && e < 1 ? Math.abs(Math.sin(t * 9 + i)) * 0.015 : 0), z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); folk.current.setMatrixAt(i, o.matrix);
      }
      folk.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group position={[0, DROP, 0]}>
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, LOW, 0]} material={river3}><circleGeometry args={[R - 0.01, 56]} /></mesh>
      <mesh position={BEACON} material={own.lamp}><sphereGeometry args={[0.075, 16, 12]} /></mesh>
      <instancedMesh ref={rings} args={[own.ringGeo, own.ringMat, RINGS]} frustumCulled={false} visible={false} />
      <instancedMesh ref={folk} args={[own.folkGeo, own.folkMat, PEOPLE]} frustumCulled={false} />
      <lineSegments ref={rain} geometry={own.rainGeo} material={own.rainMat} />
      <group position={[0, 0.98, -3.04]} rotation={[0.95, Math.PI, 0]}>
        <group ref={calm}><TextPanel width={1.4} height={0.52} lines={[{ text: 'River level: normal', size: 3, font: 'display' }, { text: 'the tower is listening', size: 2.2, font: 'hand', color: '#4f7484' }]} /></group>
        <group ref={alert} visible={false}><TextPanel width={1.4} height={0.52} background="#a62a1a" ink="#fff3dc" lines={[{ text: 'Flood warning', size: 3.4, font: 'display' }, { text: 'move to high ground', size: 2.3, font: 'hand' }]} /></group>
      </group>
    </group>
  );
}

const P = {
  flood: { kicker: 'My first invention', title: 'AI flood forecasting & warning gadget', body: 'Before LLM tools, and before any formal computer-science class, I built an AI flood forecasting and warning gadget for rural communities. Sensors, telemetry and a deep-learning model work together to give people the last minutes they need. This model shows the idea: when the river passes the red mark, the beacon calls and the village walks to high ground.', href: '/#origins', hrefLabel: 'Read the story' },
  bench: { kicker: 'The workbench', title: 'Stubbornness and a soldering iron', body: 'There were no tutorials, just stubbornness and a soldering iron. The project set the pattern I still follow: find a problem that matters, learn whatever it takes, build the thing, then stand next to a poster and explain it to strangers.' },
  poster: { kicker: 'May 2023', title: 'Regeneron ISEF 2023', body: 'I was a finalist for Zimbabwe at the world’s largest pre-college science fair. I presented my last-minute flood forecasting and warning gadget, and this is me with the poster and the finalist certificate.' },
  booth: { kicker: 'Regeneron ISEF 2023', title: 'Explaining it to strangers', body: 'This is the booth, with the poster behind me and visitors asking questions. The stage keeps changing, from ISEF to Deep Learning Indaba in Lagos, but the habit doesn’t.' },
  flag: { kicker: 'Regeneron ISEF 2023', title: 'The Zimbabwean flag at the booth', body: 'We held up the flag in front of the flood-warning poster. A last-minute warning device built on deep learning had taken a schoolboy from rural Zimbabwe to ISEF.' },
  buskers: { kicker: 'July 2022', title: 'Africa Science Buskers Festival 2022', body: 'High-school science, on stage for the first time. I came away with certificates from the festival and a Junior Medical Academy award.' },
} satisfies Record<string, Panel>;

const LEFT: V3 = [0, -Math.PI / 2, 0], RIGHT: V3 = [0, Math.PI / 2, 0], BACK: V3 = [0, Math.PI, 0];

export const obstacles: Obstacle[] = [[0, CZ, 3.05], [-6.35, 3.5, 0.65], [-6.35, 4.4, 0.65], [-6.35, 5.3, 0.65], [-5.7, 16.3, 0.5], [5.7, 16.3, 0.5]];

export default function Origins() {
  return (
    <group>
      <Sculpture draw={drawOrigins} stone={travertinePlain()} light="#ffc37a" />
      <Exhibit id="origins/flood" label="See how the flood warning works" panel={P.flood} radius={4.7} anchor={[0, 1.4, 0]} position={[0, 0, CZ]}>
        <Valley /><Hit size={[4.4, 1.9, 4.4]} position={[0, 1.2, 0]} />
      </Exhibit>
      <Exhibit id="origins/bench" label="Look at the workbench" panel={P.bench} radius={2.4} anchor={[0.6, 1.4, 0]} position={[-6.35, 0, 4.4]}>
        <Hit size={[0.95, 1.1, 2.7]} position={[0, 1.15, 0]} />
        <TextPanel width={1.9} height={0.95} position={[-0.52, 2.55, 0]} rotation={RIGHT} background="#efe2c2" lines={[{ text: 'no tutorials,', size: 2.2, font: 'hand' }, { text: 'just stubbornness', size: 2.2, font: 'hand' }, { text: 'and a soldering iron', size: 2.2, font: 'hand', color: '#b5432a' }]} />
      </Exhibit>
      <Photo id="origins/isef-poster" name="isef-poster" label="ISEF 2023, finalist" caption="ISEF 2023 · finalist" panel={P.poster} position={[6.9, 2.45, 5]} rotation={LEFT} />
      <Photo id="origins/isef-booth" name="isef-booth" label="At the ISEF booth" caption="explaining it to strangers" panel={P.booth} position={[6.9, 2.45, 10]} rotation={LEFT} maxW={2.9} />
      <Photo id="origins/buskers" name="buskers-2022" label="Science Buskers 2022" caption="Science Buskers, 2022" panel={P.buskers} position={[-6.9, 2.45, 10]} rotation={RIGHT} />
      <Photo id="origins/isef-flag" name="isef-flag" label="The flag at ISEF" caption="Team Zimbabwe at ISEF" panel={P.flag} position={[0, 2.75, 17.9]} rotation={BACK} maxW={3.7} maxH={2.5} />
    </group>
  );
}
