'use client';
// A bay's door and the passage it sits in, plus the small masonry kit shared by the four architecture files.
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ARENA_R, DOOR, ROOM_R, bays, bayTransform, type RoomId } from '../layout';
import { getState, toggleDoor, usePalazzo } from '../store';
import { marble, travertinePlain, wood } from '../shared/materials';
import Exhibit from '../shared/Exhibit';

/* ------------------------------------------------------------------ masonry kit */

export type V3 = [number, number, number];
export type P2 = [number, number];

/** Collects quads and transformed primitives into one geometry. Every quad is told which way it must face, so winding can't go wrong. */
export class Mason {
  private p: number[] = []; private n: number[] = []; private t: number[] = []; private c: number[] = [];
  private frame = new THREE.Matrix4(); private q = new THREE.Matrix4(); private nm = new THREE.Matrix3();
  private v = new THREE.Vector3(); private col = new THREE.Color('#ffffff');
  /** Also emit every quad facing the other way (thin walls that must be opaque from both sides). */
  both = false;
  constructor(private coloured = false) {}
  /** Following pieces are drawn in a frame turned by `angle` about the building's axis (no argument: world frame). */
  turn(angle = 0) { this.frame.makeRotationY(angle); return this; }
  paint(color: string) { this.col.set(color); return this; }
  private push(p: V3, n: V3, uv: P2) {
    this.v.set(...p).applyMatrix4(this.frame); this.p.push(this.v.x, this.v.y, this.v.z);
    this.v.set(...n).transformDirection(this.frame); this.n.push(this.v.x, this.v.y, this.v.z);
    this.t.push(uv[0], uv[1]);
    if (this.coloured) this.c.push(this.col.r, this.col.g, this.col.b);
  }
  /** Corners in loop order. `face` is roughly the direction the visible side points. */
  quad(pts: [V3, V3, V3, V3], uv: [P2, P2, P2, P2], face: V3, normals?: [V3, V3, V3, V3]) {
    const [a, b, c, d] = pts;
    // the diagonals' cross product also works when two corners coincide
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let n: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const len = Math.hypot(...n); if (len < 1e-9) return;
    const s = n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0 ? -1 : 1;
    n = [(n[0] / len) * s, (n[1] / len) * s, (n[2] / len) * s];
    const emit = (order: number[], sign: number) => {
      for (const i of order) { const m = normals ? normals[i] : n; this.push(pts[i], [m[0] * sign, m[1] * sign, m[2] * sign], uv[i]); }
    };
    const fwd = [0, 1, 2, 0, 2, 3], back = [0, 2, 1, 0, 3, 2];
    emit(s > 0 ? fwd : back, 1);
    if (this.both) emit(s > 0 ? back : fwd, -1);
  }
  add(g: THREE.BufferGeometry, m?: THREE.Matrix4) {
    this.q.copy(this.frame); if (m) this.q.multiply(m);
    this.nm.getNormalMatrix(this.q);
    const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, I = g.index, count = I ? I.count : P.count;
    for (let k = 0; k < count; k++) {
      const i = I ? I.getX(k) : k;
      this.v.fromBufferAttribute(P, i).applyMatrix4(this.q); this.p.push(this.v.x, this.v.y, this.v.z);
      this.v.fromBufferAttribute(N, i).applyMatrix3(this.nm).normalize(); this.n.push(this.v.x, this.v.y, this.v.z);
      this.t.push(T.getX(i), T.getY(i));
      if (this.coloured) this.c.push(this.col.r, this.col.g, this.col.b);
    }
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, rz = 0, ry = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), place(x, y, z, rz, ry));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    if (this.coloured) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
export function place(x: number, y: number, z: number, rz = 0, ry = 0, rx = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
}
/** Build geometries once per mounted component and free them with it. */
export function useGeos<T extends Record<string, THREE.BufferGeometry>>(build: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geos = useMemo(build, []);
  useEffect(() => () => { Object.values(geos).forEach((g) => g.dispose()); }, [geos]);
  return geos;
}

/** A round-headed opening in an (x, y) elevation. */
export interface Arch { c: number; r: number; base: number; spring: number; seg: number }
/** The one door profile: arena wall, passage lining and room front wall all use these same points. */
export const DOOR_ARCH: Arch = { c: 0, r: DOOR.W / 2, base: 0, spring: DOOR.H - DOOR.W / 2, seg: 20 };
/** Distance from the building's axis at which the door surround (and so the passage lining) begins. */
export const DOOR_LIP = ARENA_R - 0.3;

const headPoints = (a: Arch, r = a.r): P2[] => Array.from({ length: a.seg + 1 }, (_, i) => {
  const t = (Math.PI * i) / a.seg; return [a.c - r * Math.cos(t), a.spring + r * Math.sin(t)];
});
export const archOutline = (a: Arch, r = a.r): P2[] => [[a.c - r, a.base], ...headPoints(a, r), [a.c + r, a.base]];
function heightAt(pts: P2[], x: number) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return x1 - x0 < 1e-9 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}
/** A wall drawn from an elevation with arched holes, then bent by `map`. `top` is a height, or a curve running left to right. */
export function archWall(m: Mason, o: { x0: number; x1: number; step: number; y0: number; top: number | P2[]; arches: Arch[]; map: (x: number, y: number) => V3; normal: (x: number) => V3; u?: (x: number) => number }) {
  const cuts: number[] = []; const n = Math.max(1, Math.round((o.x1 - o.x0) / o.step));
  for (let i = 0; i <= n; i++) cuts.push(o.x0 + ((o.x1 - o.x0) * i) / n);
  const heads = o.arches.map((a) => headPoints(a));
  heads.forEach((h) => h.forEach((p) => cuts.push(p[0])));
  if (typeof o.top !== 'number') o.top.forEach((p) => cuts.push(p[0]));
  cuts.sort((a, b) => a - b);
  const u = o.u ?? ((x: number) => x); const topAt = (x: number) => (typeof o.top === 'number' ? o.top : heightAt(o.top, x));
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i]; if (b - a < 1e-6) continue;
    const mid = (a + b) / 2, k = o.arches.findIndex((h) => Math.abs(mid - h.c) < h.r);
    const strip = (la: number, lb: number, ta: number, tb: number) => m.quad(
      [o.map(a, la), o.map(b, lb), o.map(b, tb), o.map(a, ta)],
      [[u(a) / 4, la / 4], [u(b) / 4, lb / 4], [u(b) / 4, tb / 4], [u(a) / 4, ta / 4]],
      o.normal(mid), [o.normal(a), o.normal(b), o.normal(b), o.normal(a)]);
    if (k < 0) strip(o.y0, o.y0, topAt(a), topAt(b));
    else {
      strip(heightAt(heads[k], a), heightAt(heads[k], b), topAt(a), topAt(b));
      if (o.arches[k].base > o.y0) strip(o.y0, o.y0, o.arches[k].base, o.arches[k].base);
    }
  }
}
/** The inside surface of an opening, between two depths. `smooth` only for unbent (flat) elevations. */
export function archReveal(m: Mason, a: Arch, from: (x: number, y: number) => V3, to: (x: number, y: number) => V3, smooth = false) {
  const pts = archOutline(a), hub = from(a.c, a.spring); let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0);
    const A = from(x0, y0), B = from(x1, y1), C = to(x1, y1), D = to(x0, y0), depth = Math.hypot(D[0] - A[0], D[2] - A[2]) / 4;
    const jamb = i === 1 || i === pts.length - 1;
    const nr = (x: number, y: number): V3 => (jamb ? [x < a.c ? 1 : -1, 0, 0] : [(a.c - x) / a.r, (a.spring - y) / a.r, 0]);
    m.quad([A, B, C, D], [[0, run / 4], [0, (run + l) / 4], [depth, (run + l) / 4], [depth, run / 4]],
      [hub[0] - (A[0] + B[0]) / 2, hub[1] - (A[1] + B[1]) / 2, hub[2] - (A[2] + B[2]) / 2],
      smooth ? [nr(x0, y0), nr(x1, y1), nr(x1, y1), nr(x0, y0)] : undefined);
    run += l;
  }
}
/** A flat moulding `w` wide round an opening, its face at z = front and its outer edge returning to z = back. */
export function archBand(m: Mason, a: Arch, w: number, front: number, back: number, inner = false) {
  const I = archOutline(a), O = archOutline(a, a.r + w), face: V3 = [0, 0, Math.sign(front - back)]; let run = 0;
  for (let i = 1; i < I.length; i++) {
    const [ax, ay] = I[i - 1], [bx, by] = I[i], [cx, cy] = O[i], [dx, dy] = O[i - 1];
    const out: V3 = [(cx + dx) / 2 - a.c, i === 1 || i === I.length - 1 ? 0 : (cy + dy) / 2 - a.spring, 0], l = Math.hypot(cx - dx, cy - dy);
    const uv: [P2, P2, P2, P2] = [[0, run], [0, run + l], [w, run + l], [w, run]];
    m.quad([[ax, ay, front], [bx, by, front], [cx, cy, front], [dx, dy, front]], uv, face);
    m.quad([[dx, dy, front], [cx, cy, front], [cx, cy, back], [dx, dy, back]], uv, out);
    if (inner) m.quad([[ax, ay, front], [bx, by, front], [bx, by, back], [ax, ay, back]], uv, [-out[0], -out[1], 0]);
    run += l;
  }
}
/** Floor of a passage: it starts exactly on the arena floor's rim, so the two never overlap. `origin` = the local frame's distance from the axis. */
export function passageFloor(m: Mason, half: number, zEnd: number, y: number, tile: number, origin = 0) {
  const n = 12, rim = (x: number) => Math.sqrt(ARENA_R * ARENA_R - x * x) - origin;
  for (let i = 0; i < n; i++) {
    const a = -half + (2 * half * i) / n, b = -half + (2 * half * (i + 1)) / n;
    m.quad([[a, y, rim(a)], [b, y, rim(b)], [b, y, zEnd], [a, y, zEnd]], [[a / tile, rim(a) / tile], [b / tile, rim(b) / tile], [b / tile, zEnd / tile], [a / tile, zEnd / tile]], [0, 1, 0]);
  }
}
/** An inward-projecting rib following a (half-elliptical) vault from side to side. */
export function vaultRib(m: Mason, rx: number, ry: number, y: number, proj: number, z0: number, z1: number, seg: number) {
  const at = (i: number, d: number): V3 => {
    const t = (Math.PI * i) / seg, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(c / rx, s / ry);
    return [rx * c - (d * c) / rx / l, y + ry * s - (d * s) / ry / l, 0];
  };
  const w = Math.abs(z1 - z0);
  for (let i = 0; i < seg; i++) {
    const a = at(i, proj), b = at(i + 1, proj), A = at(i, -0.02), B = at(i + 1, -0.02), into: V3 = [a[0] - A[0], a[1] - A[1], 0];
    const z = (p: V3, k: number): V3 => [p[0], p[1], k]; const uv: [P2, P2, P2, P2] = [[i / 4, 0], [(i + 1) / 4, 0], [(i + 1) / 4, w], [i / 4, w]];
    m.quad([z(a, z0), z(b, z0), z(b, z1), z(a, z1)], uv, into);
    m.quad([z(a, z0), z(b, z0), z(B, z0), z(A, z0)], uv, [0, 0, Math.sign(z0 - z1)]);
    m.quad([z(a, z1), z(b, z1), z(B, z1), z(A, z1)], uv, [0, 0, Math.sign(z1 - z0)]);
  }
}
/** Transform that sits something on a vault at parameter t (0 = +x springing, PI = -x), its local +y pointing into the room. */
export function onVault(rx: number, ry: number, y: number, t: number, lift: number, z: number) {
  const c = Math.cos(t), s = Math.sin(t), l = Math.hypot(c / rx, s / ry), nx = -c / rx / l, ny = -s / ry / l;
  return place(rx * c + nx * lift, y + ry * s + ny * lift, z, Math.atan2(ny, nx) - Math.PI / 2);
}

export const GILT = '#d3a347', BRONZE = '#7a5a34';
let metal: THREE.MeshStandardMaterial | null = null;
/** Vertex-coloured metal, cached for the whole building like shared/materials: gilt and bronze parts share one draw call. */
export const metals = () => (metal ??= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.38, emissive: '#3a2408', emissiveIntensity: 0.4 }));

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Double-leaf swing. `plus` hinges at +x, `minus` at -x; a positive angle carries the free edges towards +z. */
export function useSwing(id: string, plus: RefObject<THREE.Group | null>, minus: RefObject<THREE.Group | null>, angle: number, seconds = 2.4) {
  const t = useRef(-1); const still = useRef(false);
  useEffect(() => { still.current = reducedMotion(); }, []);
  useFrame((_, dt) => {
    const goal = getState().open.has(id) ? 1 : 0;
    if (t.current === goal) return;
    if (t.current < 0 || still.current) t.current = goal; // first frame, or no motion wanted
    else t.current = goal ? Math.min(1, t.current + Math.min(dt, 0.05) / seconds) : Math.max(0, t.current - Math.min(dt, 0.05) / seconds);
    if (plus.current) plus.current.rotation.y = angle * heavy(Math.min(1, t.current * 1.08));
    if (minus.current) minus.current.rotation.y = -angle * heavy(Math.max(0, t.current * 1.08 - 0.08)); // the second leaf follows a beat later
  });
}
const heavy = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

/* ------------------------------------------------------------------ the door */

const HINGE = 1.78, LEAF_H = DOOR_ARCH.spring - 0.06, SWING = (97 * Math.PI) / 180;
const PASS = 19; // the leaves hang here; the group's origin

/** One leaf, hinge edge at x = 0, running towards x = side * -1. */
function leaf(side: 1 | -1) {
  const w = HINGE - 0.012, x = (v: number) => -side * v, boards = new Mason(), trim = new Mason(true);
  boards.box(w, LEAF_H, 0.06, x(w / 2), LEAF_H / 2 + 0.006, 0);
  if (side < 0) boards.box(0.09, LEAF_H, 0.03, w + 0.012, LEAF_H / 2 + 0.006, -0.06); // cover strip over the meeting edges
  const panels: [number, number][] = [[0.22, 0.8], [1.2, 1.1], [2.48, 0.86]]; // bottom, height
  for (const [y, h] of panels) {
    const pw = w - 0.44, cy = y + h / 2;
    boards.box(pw - 0.16, h - 0.16, 0.1, x(w / 2), cy, 0);
    trim.paint(GILT);
    for (const s of [-1, 1]) trim.box(pw, 0.035, 0.085, x(w / 2), cy + (s * h) / 2, 0).box(0.035, h, 0.085, x(w / 2) + (s * pw) / 2, cy, 0);
    trim.add(new THREE.OctahedronGeometry(0.15), place(x(w / 2), cy, 0).scale(new THREE.Vector3(1, 1.35, 0.5)));
  }
  trim.paint(BRONZE);
  for (const y of [0.12, 1.11, 2.4, 3.42]) {
    trim.box(w * 0.92, 0.07, 0.078, x(w * 0.46), y, 0);
    for (let i = 0; i < 6; i++) trim.add(new THREE.OctahedronGeometry(0.03), place(x(0.12 + i * 0.29), y, 0).scale(new THREE.Vector3(1, 1, 2)));
  }
  for (const s of [-1, 1]) { // ring pulls on both faces
    trim.add(new THREE.SphereGeometry(0.075, 10, 6), place(x(w - 0.13), 1.36, s * 0.045));
    trim.add(new THREE.TorusGeometry(0.12, 0.02, 6, 18), place(x(w - 0.13), 1.24, s * 0.085));
  }
  return { boards: boards.build(), trim: trim.build() };
}

export function buildDoor() {
  const stone = new Mason(), floor = new Mason(), frame = new Mason(), gilt = new Mason(true);
  const z = (r: number) => (x: number, y: number): V3 => [x, y, r - PASS];
  archReveal(stone, DOOR_ARCH, z(DOOR_LIP), z(ROOM_R), true);
  passageFloor(floor, DOOR_ARCH.r, ROOM_R - PASS, 0.004, 2, PASS);
  // fixed frame and tympanum: a leaf with a round head could not swing inside a round-headed vault, so the leaves stop at the springing
  const R = DOOR_ARCH.r, S = DOOR_ARCH.spring;
  for (const s of [-1, 1]) frame.box(R - HINGE - 0.05, S, 0.16, s * (HINGE + 0.05 + (R - HINGE - 0.05) / 2), S / 2, -0.03);
  frame.box(R * 2, 0.2, 0.2, 0, S + 0.08, 0).box(R * 2, 0.16, 0.05, 0, S - 0.06, -0.085);
  for (const s of [-1, 1]) frame.box(0.16, S, 0.05, s * (HINGE + 0.02), S / 2, -0.085); // stops: the leaves close against these, so no light shows
  for (const s of [0, Math.PI]) frame.add(new THREE.CircleGeometry(R + 0.01, 24, 0, Math.PI), place(0, S, s ? -0.05 : 0.05, 0, s));
  for (const s of [-1, 1]) {
    const f = s * 0.06; gilt.paint(GILT);
    gilt.add(new THREE.TorusGeometry(1.84, 0.05, 5, 28, Math.PI), place(0, S + 0.1, f)).add(new THREE.TorusGeometry(0.5, 0.045, 5, 16, Math.PI), place(0, S + 0.18, f));
    for (let i = 1; i < 12; i++) { const t = (Math.PI * i) / 12, r = 1.17; gilt.box(i % 2 ? 0.92 : 1.16, i % 2 ? 0.03 : 0.06, 0.04, Math.cos(t) * r, S + 0.18 + Math.sin(t) * (r - 0.08), f, t); }
    gilt.add(new THREE.SphereGeometry(0.24, 14, 8), place(0, S + 0.34, f).scale(new THREE.Vector3(1, 1, 0.35)));
    gilt.box(R * 2 - 0.1, 0.04, 0.03, 0, S + 0.13, s * 0.105);
  }
  const plus = leaf(1), minus = leaf(-1);
  return { stone: stone.build(), floor: floor.build(), frame: frame.build(), gilt: gilt.build(), plusBoards: plus.boards, plusTrim: plus.trim, minusBoards: minus.boards, minusTrim: minus.trim };
}

export default function Door({ id, bay }: { id: RoomId; bay: number }) {
  const g = useGeos(buildDoor);
  const open = usePalazzo((s) => s.open.has(id));
  const plus = useRef<THREE.Group>(null), minus = useRef<THREE.Group>(null);
  useSwing(id, plus, minus, SWING);
  const name = bays.find((b) => b.id === id)?.name ?? id;
  return (
    <group {...bayTransform(bay, PASS)}>
      <mesh geometry={g.stone} material={travertinePlain()} />
      <mesh geometry={g.floor} material={marble()} />
      <Exhibit id={`door/${id}`} label={open ? 'Close the door' : `Open the door to ${name}`} radius={4.5} onUse={() => toggleDoor(id)}>
        <mesh geometry={g.frame} material={wood()} />
        <mesh geometry={g.gilt} material={metals()} />
        <group ref={plus} position={[HINGE, 0, 0]}>
          <mesh geometry={g.plusBoards} material={wood()} />
          <mesh geometry={g.plusTrim} material={metals()} />
        </group>
        <group ref={minus} position={[-HINGE, 0, 0]}>
          <mesh geometry={g.minusBoards} material={wood()} />
          <mesh geometry={g.minusTrim} material={metals()} />
        </group>
      </Exhibit>
    </group>
  );
}
